// Synthetic variant prices and ratings are strictly for local tests.
const handles = [
  'truffle-parmesan-popcorn',
  'smoked-caramel-sea-salt-popcorn',
  'jalapeno-cheddar-kick-popcorn',
  'dark-chocolate-drizzle-popcorn',
  'himalayan-pink-salt-makhana',
  'peri-peri-roasted-chickpeas',
  'cracked-pepper-roasted-almonds',
  'masala-roasted-cashew-mix',
  'cheese-herb-protein-puffs',
  'peri-peri-soy-protein-crisps',
  'peanut-butter-protein-clusters',
  'cocoa-almond-protein-bites',
];
const products = handles.map((handle, i) => {
  const title = handle.replace(/-/g, ' ').replace(/(^| )\w/g, (s) => s.toUpperCase());
  const category = ['popcorn', 'roasted', 'protein'][Math.floor(i / 4)];
  const tags = i === 3 ? ['Sweet', 'Vegan'] : ['Savoury', 'Vegetarian'];
  const prices = [149, [329, 299, 279][i] || 299, 549];
  return {
    id: 100 + i,
    title,
    handle,
    category,
    tags,
    short_type: category,
    product_type: category,
    artwork: { lines: [title] },
    rating: 4.5,
    description: 'Sample product',
    badges: [],
    variants: ['40g', '100g', '200g'].map((size, n) => ({ id: 1000 + i * 3 + n, size, price: prices[n] })),
  };
});
module.exports = {
  products,
  tasting: {},
  reviews: [
    ['“Preview A”', 'Sample A', '', 0],
    ['“Preview B”', 'Sample B', '', 1],
  ],
};
