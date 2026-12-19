const { chromium } = require('playwright'),
  { setup } = require('./test.cjs'),
  assert = require('node:assert/strict');
(async () => {
  let b = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' });
  try {
    await Promise.all(
      [390, 1440].map(async (w) => {
        const { p, wait, go, shot, errors } = await setup(b, w, w === 390 ? 844 : 900);
        await go('/');
        await wait(800);
        await shot('home');
        assert.equal(await p.locator('main > .shopify-section').count(), 9);
        await p.click('[data-hero-step="1"]');
        assert.match(await p.innerText('[data-hero-caption]'), /Pink Salt/);
        await p.click('[data-best=roasted]');
        await wait(400);
        assert.equal(await p.locator('[data-best-grid] .card').count(), 4);
        await p.click('[data-flight="3"]');
        await wait(400);
        assert.match(await p.innerText('[data-flight-board]'), /₹447/);
        await p.click('[data-review-tab="1"]');
        await p.click('details summary >> nth=0');
        assert.deepEqual(errors, []);
        console.log('PASS home', w);
      }),
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
