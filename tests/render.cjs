const { Liquid } = require('liquidjs'),
  fs = require('fs'),
  path = require('path');
// Use artificial fixtures unless a developer supplies their private reference copy.
const data =
  !process.env.RC_SYNTHETIC && fs.existsSync(path.join(__dirname, 'local-catalogue.json'))
    ? require('./local-catalogue.json')
    : require('./fixtures.cjs');
const read = (p) => fs.readFileSync(p, 'utf8'),
  json = (p) => JSON.parse(read(p));
const defaults = (settings) => Object.fromEntries((settings || []).map((s) => [s.id, s.default ?? null]));
const products = data.products.map((p) => {
  const variants = p.variants.map((v) => ({
    ...v,
    title: v.size,
    available: true,
    price: v.price * 100,
    compare_at_price: v.compare_at_price ? v.compare_at_price * 100 : null,
  }));
  const meta = {
    category: p.category,
    short_type: p.short_type,
    short_title: p.artwork.lines.join(' '),
    rating: p.rating,
    nutrition: p.nutrition,
    ingredients: p.ingredients,
    badges: p.badges,
    ...data.tasting[p.handle],
  };
  return {
    ...p,
    variants,
    object_type: 'product',
    available: true,
    metafields: { custom: { pop: { value: meta } } },
    type: p.product_type,
    images: [],
    selected_or_first_available_variant: variants[0],
    url: '/products/' + p.handle,
  };
});
const packaging = {
  id: 8765,
  handle: 'gift-packaging',
  title: 'Gift packaging',
  tags: ['rc-packaging'],
  variants: ['Trio', 'Half Dozen', 'Grand'].map((title, i) => ({
    id: 9000 + i,
    title,
    price: [9900, 14900, 19900][i],
    available: true,
  })),
};
const all_products = Object.fromEntries([...products, packaging].map((p) => [p.handle, p]));
const collections = Object.fromEntries(
  ['all', 'popcorn', 'roasted', 'protein'].map((handle) => {
    let items = products.filter((p) => handle === 'all' || p.category === handle);
    return [
      handle,
      { handle, title: handle, products: items, products_count: items.length, url: '/collections/' + handle },
    ];
  }),
);
collections.bestsellers = {
  handle: 'bestsellers',
  products: [...products].sort((a, b) => b.rating - a.rating).slice(0, 8),
};
const settings = {
  ...defaults(json('config/settings_schema.json')[1].settings),
  snacks: collections.all,
  packaging,
};
const engine = new Liquid({
  root: path.resolve('snippets'),
  extname: '.liquid',
  cache: true,
  strictFilters: true,
  jsTruthy: false,
});
for (const [name, f] of Object.entries({
  asset_url: (x) => '/assets/' + x,
  stylesheet_tag: (x) => '<link rel="stylesheet" href="' + x + '">',
  structured_data: () => '{}',
  money_without_trailing_zeros: (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(
      n / 100,
    ),
  t: () => 'Skip to content',
  default_errors: () => '',
  placeholder_svg_tag: () => '<svg></svg>',
  default_pagination: () => '',
  image_url: (x) => x,
  image_tag: (x) => '<img src="' + x + '">',
}))
  engine.registerFilter(name, f);
const prepare = (html) =>
  html
    .replace(/{% schema %}[\s\S]*?{% endschema %}/g, '')
    .replace(/{% (?:end)?paginate.*?%}/g, '')
    .replace(
      /{% form '([^']+)'(.*?)%}/g,
      (_, type, args) =>
        '<form method="post" action="' +
        (type === 'product' ? '/cart/add' : '/contact') +
        '" ' +
        args.replace(/(id|class): '([^']+)'/g, '$1="$2"').replace(/,|product/g, '') +
        '>',
    )
    .replace(/{% endform %}/g, '</form>')
    .replace(/{% render block %}/g, '');
async function render(url, cart = { item_count: 0 }, custom = {}) {
  const u = new URL(url, 'http://localhost'),
    [, route, key] = u.pathname.split('/');
  const type =
    {
      '': 'index',
      pages: key === 'gifting' ? 'page.gifting' : 'page',
      products: 'product',
      collections: key ? 'collection' : 'list-collections',
      cart: 'cart',
      search: 'search',
    }[route] || '404';
  const ctx = {
    settings,
    template: { suffix: type.split('.')[1] },
    shop: { name: '5800 RC', currency: 'INR' },
    cart,
    collections,
    all_products,
    product: all_products[key],
    collection: collections[key],
    request: { locale: { iso_code: 'en-IN' }, page_type: type.split('.')[0] },
    routes: {
      root_url: '/',
      search_url: '/search',
      all_products_collection_url: '/collections/all',
      cart_url: '/cart',
      cart_add_url: '/cart/add',
    },
    page_title: '5800 RC',
    page: { title: 'Gifting' },
    ...custom,
  };
  const q = u.searchParams.get('q') || '';
  let results = products.filter((p) =>
    [p.title, p.ingredients, ...p.tags].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  ctx.search = { results, results_count: results.length, terms: q };
  ctx.predictive_search = { performed: true, resources: { products: results } };
  async function section(id, config = { type: id }) {
    let html = read('sections/' + config.type + '.liquid');
    let schema = JSON.parse(html.split('{% schema %}')[1].split('{% endschema %}')[0]);
    let section = {
      id,
      settings: { ...defaults(schema.settings), ...config.settings },
      blocks: (config.block_order || []).map((k) => config.blocks[k]),
    };
    if (config.type === 'reviews' && !custom.empty)
      section.blocks = data.reviews.map(([quote, name, city, index]) => ({
        type: 'review',
        settings: { quote: quote.slice(1, -1), name, city, product: products[index] },
      }));
    for (let block of section.blocks) {
      let spec = schema.blocks?.find((b) => b.type === block.type);
      block.settings = { ...defaults(spec?.settings), ...block.settings };
    }
    return (
      '<div id="shopify-section-' +
      id +
      '" class="shopify-section ' +
      (schema.class || '') +
      '">' +
      (await engine.parseAndRender(prepare(html), { ...ctx, section })) +
      '</div>'
    );
  }
  if (u.pathname === '/search/suggest') return section('predictive-search');
  const template = json('templates/' + type + '.json');
  let sections = await Promise.all(template.order.map((id) => section(id, template.sections[id])));
  const layout = prepare(
    read('layout/theme.liquid').replace("{% render 'contact' %}", read('snippets/contact.liquid')),
  ).replace(/{% section '(\w+)' %}/g, '{{ $1 }}');
  return engine.parseAndRender(layout, {
    ...ctx,
    header: await section('header'),
    footer: await section('footer'),
    content_for_layout: sections.join('\n'),
  });
}
module.exports = { render, products, packaging, collections, all_products, settings };
