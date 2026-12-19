const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { render, products, settings } = require('./render.cjs');

(async () => {
  for (const file of fs.readdirSync('assets').filter((f) => f.endsWith('.js'))) {
    new vm.Script(fs.readFileSync('assets/' + file, 'utf8'), { filename: file });
  }
  const routes = [
    '/',
    '/collections',
    '/collections/all',
    '/collections/popcorn',
    '/collections/roasted',
    '/collections/protein',
    '/pages/gifting',
    '/cart',
    '/404',
    '/search?q=caramel',
    ...products.map((p) => p.url),
  ];
  for (const url of routes) {
    const html = await render(url);
    assert.match(html, /<h1[ >]/, url);
    assert.doesNotMatch(html, /href="#\/|data:image\/webp;base64|\$\{/, url);
    for (const [, file] of html.matchAll(/(?:href|src)="\/assets\/([^"]+)"/g))
      assert(fs.existsSync('assets/' + file), file);
  }
  const empty = await render(
    '/',
    { item_count: 0 },
    {
      empty: true,
      all_products: {},
      collections: {},
      settings: { ...settings, packaging: null, snacks: null },
    },
  );
  assert.doesNotMatch(empty, /data-add="/);
  assert.doesNotMatch(empty, /data-review-slide/);
  const item = products[0];
  const variants = item.variants.map((v) => ({ ...v, available: false }));
  const sold = await render(item.url, undefined, {
    product: { ...item, variants, selected_or_first_available_variant: variants[0] },
  });
  assert.match(sold, /data-add-pdp[^>]*disabled/);
  console.log(
    'Validated ' +
      routes.length +
      ' Liquid fixture routes, assets, empty catalogue and unavailable variants.',
  );
})().catch((e) => {
  console.error(e.message.slice(0, 500));
  process.exitCode = 1;
});
