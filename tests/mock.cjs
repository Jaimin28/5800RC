const { products, packaging } = require('./render.cjs');
module.exports = function store() {
  const items = [];
  const cart = () => ({
    items,
    total_price: items.reduce((s, l) => s + l.final_line_price, 0),
    item_count: items.reduce((s, l) => s + l.quantity, 0),
  });
  const api = (path, body) => {
    if (path.endsWith('/add.js')) {
      for (const { id, quantity, properties = {} } of body.items) {
        const p = [...products, packaging].find((p) => p.variants.some((v) => v.id == id));
        if (!p) throw new Error('No such variant ' + id);
        const v = p.variants.find((v) => v.id == id);
        const key = id + ':' + Buffer.from(JSON.stringify(properties)).toString('hex');
        let l = items.find((l) => l.key === key);
        if (!l) {
          l = {
            key,
            variant_id: id,
            properties,
            product_title: p.title,
            variant_title: v.title,
            quantity: 0,
            handle: p.handle,
            url: p.url,
            final_price: v.price,
          };
          items.unshift(l);
        }
        l.quantity += quantity;
        l.final_line_price = l.final_price * l.quantity;
      }
    } else if (path.endsWith('/update.js')) {
      for (const [key, q] of Object.entries(body.updates)) {
        const i = items.findIndex((l) => l.key === key);
        if (i === -1) throw Error('invalid key');
        if (!q) items.splice(i, 1);
        else {
          items[i].quantity = q;
          items[i].final_line_price = items[i].final_price * q;
        }
      }
    }
    return cart();
  };
  return { items, api, cart };
};
