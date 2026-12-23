// Local rendering only. Never forwards forms, order details or payments to a store.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { render, all_products } = require('./render.cjs');
const { cart, api } = require('./mock.cjs')();
const port = Number(process.env.PORT || 5800);
const bindAddress = process.env.RC_CONTAINER === '1' ? '0.0.0.0' : '127.0.0.1';
const allowedHosts = new Set(['127.0.0.1:' + port, 'localhost:' + port]);
const types = {
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.js': 'text/javascript',
  '.css': 'text/css',
};
const server = http.createServer(async (req, res) => {
  const send = (status, body, mime = 'text/plain') => {
    res.writeHead(status, {
      'Content-Type': mime,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(body);
  };
  try {
    const origin = 'http://' + req.headers.host;
    if (!allowedHosts.has(req.headers.host) || (req.headers.origin && req.headers.origin !== origin))
      return send(403, 'Local preview only');
    const url = new URL(req.url, origin),
      route = url.pathname;
    if (route.startsWith('/assets/')) {
      const name = path.basename(route),
        type = types[path.extname(name)];
      if (!type || !fs.existsSync('assets/' + name)) return send(404, 'Asset unavailable');
      return send(200, fs.readFileSync('assets/' + name), type);
    }
    if (route === '/favicon.ico') return send(204, '');
    if (route === '/cart.js' || route === '/cart/add.js' || route === '/cart/update.js') {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 65536) return send(413, 'Invalid request');
      }
      if (route != '/cart.js' && req.method !== 'POST') return send(405, 'POST required');
      return send(200, JSON.stringify(api(route, body ? JSON.parse(body) : {})), 'application/json');
    }
    if (req.method !== 'GET')
      return send(
        200,
        'Local preview only. Nothing was sent, saved or charged. Use Back to return to the storefront.',
      );
    const product = route.split('/')[2];
    const variant = url.searchParams.get('variant');
    const ctx = {};
    if (route.startsWith('/products/') && all_products[product] && variant) {
      const item = all_products[product];
      const selected = item.variants.find((v) => String(v.id) === variant);
      if (selected)
        ctx.product = { ...item, selected_variant: selected, selected_or_first_available_variant: selected };
    }
    const html = await render(url.href, cart(), ctx);
    const script = `<script>
      document.title = "Local preview — " + document.title;
      document.addEventListener("submit", function (e) {
        if (!e.target.matches(".newsletter,.cart-foot,#RcContact")) return;
        e.preventDefault();
        const message = e.target.matches(".cart-foot") ? "Local preview. Shopify checkout requires a connected store. No order was placed." : "Local preview. No message or subscription was sent.";
        window.alert(message);
      });
    </script>`;
    return send(200, html.replace('</body>', script + '</body>'), 'text/html; charset=utf-8');
  } catch (e) {
    console.error(e.message);
    return send(500, 'Preview failed. Check the local console.');
  }
});
server.listen(port, bindAddress, () => console.log('Local preview at http://127.0.0.1:' + port));
