const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  assert = require('assert/strict');
const { render, products, packaging } = require('./render.cjs');
async function setup(b, w = 390, h = 844) {
  let p = await b.newPage({ viewport: { width: w, height: h }, isMobile: w < 600, hasTouch: w < 600 });
  fs.mkdirSync('test-results', { recursive: true });
  const errors = [];
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log('page error', e.message);
  });
  await p.route('http://theme.test/**', async (r) => {
    let u = new URL(r.request().url());
    if (u.pathname.startsWith('/assets/'))
      return r.fulfill({ path: path.resolve('assets', path.basename(u.pathname)) });
    if (u.pathname === '/favicon.ico') return r.fulfill({ status: 204 });
    try {
      await r.fulfill({ contentType: 'text/html; charset=utf-8', body: await render(u.href) });
    } catch (e) {
      console.log(e.message, e.context);
      await r.abort();
    }
  });
  const wait = (n) => p.waitForTimeout(n);
  const shot = async (n) => {
    await p.evaluate(() => document.fonts.ready);
    await wait(1150);
    await p.screenshot({ path: path.resolve('test-results', n + w + '.jpg'), quality: 86 });
  };
  const go = async (s) => {
    await p.goto('http://theme.test' + s);
    await wait(200);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w);
  };
  return { p, wait, shot, go, errors };
}
module.exports = { setup };
if (require.main === module)
  (async () => {
    const b = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' });
    try {
      await Promise.all(
        [390, 1440].map(async (w) => {
          const { p, shot, go, errors, wait } = await setup(b, w, w === 390 ? 844 : 900);
          await go('/collections/popcorn');
          await shot('shop');
          await p.click('[value="Sweet"]');
          await p.click('[value="Vegan"]');
          assert.equal(await p.locator('.card').count(), 1);
          assert.match(await p.locator('.card').innerText(), /Dark Chocolate/i);
          await p.click('[data-open=search]');
          await p.fill('#search-input', 'truffle');
          await p.click('[data-suggestions] a');
          await p.waitForSelector('.pdp');
          await shot('pdp');
          await p.click('.size-opt:nth-of-type(3)');
          await p.click('[data-step="1"]');
          assert.match(await p.innerText('[data-buy-price]'), /1,098/);
          await p.click('[data-shot="1"]');
          await wait(250);
          assert.match(await p.getAttribute('[data-main-shot] img', 'src'), /detail.webp/);
          await p.click('footer [data-contact]');
          await wait(500);
          assert(await p.locator('#contact[open]').count());
          await p.keyboard.press('Escape');
          assert.deepEqual(errors, []);
          console.log('PASS catalogue', w);
        }),
      );
    } finally {
      await b.close();
    }
  })().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
