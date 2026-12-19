const { chromium } = require('playwright'),
  { setup } = require('./test.cjs'),
  assert = require('node:assert/strict');
const store = require('./mock.cjs');
(async () => {
  let b = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' });
  try {
    await Promise.all(
      [390, 1440].map(async (w) => {
        const { p, wait, go, shot, errors } = await setup(b, w, w === 390 ? 844 : 900);
        const { cart, api, items } = store();
        let fail = false;
        await p.route(/theme\.test\/cart(\/add|\/update)?\.js$/, (r) =>
          fail && r.request().method() === 'POST'
            ? r.fulfill({ status: 422, json: { description: 'Sold out' } })
            : r.fulfill({ json: api(r.request().url(), r.request().postDataJSON()) }),
        );
        await p.route('**/products/*', (r) => r.fallback());
        const open = async () => {
          await p.click('header [data-open=cart]');
          await wait(550);
        };
        const close = async () => {
          await p.click('#cart [data-close]');
          await wait(580);
        };
        const step = async (n) => {
          await p
            .locator('#cart [data-delta="' + n + '"]')
            .first()
            .click();
          await wait(250);
        };
        if (process.argv.includes('gifts')) {
          await go('/pages/gifting');
          await shot('gifting');
          await p.locator('[data-box]').first().click();
          for (let i = 0; i < 3; i++) await p.locator('[data-pick]').nth(i).click();
          await p.locator('[data-ribbon]').last().click();
          await p.fill('[data-note=to]', 'Sample');
          await p.fill('[data-note=note]', '<b>Happy Diwali</b>');
          await p.click('[data-gift-add]');
          await wait(950);
          await open();
          assert.equal(items.length, 4);
          assert.equal(cart().total_price, 100600);
          assert.equal(await p.locator('#cart .cart-line').count(), 1);
          await shot('giftbag');
          assert.equal(await p.locator('.cart-line__note b').count(), 0);
          await step(1);
          assert.equal(cart().total_price, 201200);
          await step(-1);
          assert.equal(cart().total_price, 100600);
          await step(0);
          assert.equal(items.length, 0);
          await close();
          await p.locator('[data-hamper-add]').nth(2).click();
          await wait(400);
          assert.equal(items.length, 10);
          await open();
          await step(0);
          await close();
          await go('/pages/gifting?add=truffle-parmesan-popcorn');
          await wait(500);
          assert.match(await p.innerText('.builder__summary'), /add 5 more snacks/i);
          await p.click('[data-corporate]');
          await wait(450);
          assert.equal(await p.locator('#contact[open]').count(), 1);
          console.log('PASS gifts', w);
        } else {
          await go('/products/truffle-parmesan-popcorn');
          await p.click('.size-opt:nth-of-type(3)');
          await p.click('#ProductForm [data-add-pdp]');
          await wait(250);
          await open();
          assert.equal(cart().total_price, 54900);
          assert.match(await p.innerText('#cart'), /₹250/);
          await step(1);
          assert.match(await p.innerText('#cart'), /1,098/);
          await p.click('#cart .gift-order__toggle');
          await p.fill('#cart [data-gift-message]', 'Note');
          await step(-1);
          assert.equal(await p.inputValue('#cart [data-gift-message]'), 'Note');
          await step(0);
          assert.equal(cart().item_count, 0);
          await close();
          await go('/');
          await p.click('[data-flight="3"]');
          await wait(350);
          await p.click('[data-add-many]');
          await wait(500);
          await open();
          assert.equal(cart().total_price, 44700);
          assert.equal(await p.locator('#cart .cart-line').count(), 3);
          await step(0);
          assert.equal(cart().total_price, 29800);
          fail = true;
          await step(1);
          assert.match(await p.innerText('#cart .cart-error'), /Sold out/);
          assert.equal(cart().total_price, 29800);
          await close();
          console.log('PASS cart', w);
        }
        assert.deepEqual(errors, []);
      }),
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
