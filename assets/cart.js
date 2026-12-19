(() => {
  'use strict';
  const { toast, icon, reducedMotion, money } = RC;
  const { root, threshold, logo, shop } = document.body.dataset;
  const escapeHTML = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c],
    );
  const panels = () => [...document.querySelectorAll('[data-cart-panel]')];
  let groups = [],
    busy = false,
    loaded = false,
    giftOrder,
    inFlight;

  function markAdded(button) {
    if (button?.classList.contains('is-added')) return;
    if (!button || !button.matches('.card__add, .hero__add')) return;
    const original = button.innerHTML;
    button.classList.add('is-added');
    button.innerHTML = button.matches('.card__add') ? `${icon('check')}<span>Added</span>` : icon('check');
    setTimeout(() => {
      button.classList.remove('is-added');
      button.innerHTML = original;
    }, 1400);
  }

  function flyToBag(imageSrc, source) {
    if (!source || reducedMotion.matches || !source.animate) return;
    const from = source.getBoundingClientRect();
    const to = document.querySelector('.bag-btn').getBoundingClientRect();
    const flyer = document.createElement('div');
    flyer.className = 'flyer';
    flyer.innerHTML = `<img src="${escapeHTML(imageSrc)}" alt="">`;
    flyer.style.left = from.left + from.width / 2 - 28 + 'px';
    flyer.style.top = from.top + from.height / 2 - 28 + 'px';
    document.body.append(flyer);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    flyer.animate(
      [
        { transform: 'translate(0,0) scale(0.4)', opacity: 0 },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 90}px) scale(1)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0.6 },
      ],
      { duration: 700, easing: 'cubic-bezier(.5,0,.3,1)' },
    ).onfinish = () => flyer.remove();
  }

  // Gift slots have distinct private properties so duplicate flavours remain separate lines.
  function groupLines(items) {
    const buckets = new Map();
    for (const line of items) {
      const group = line.properties?._rc_group;
      const key = group ? 'gift:' + group : line.key;
      if (!buckets.has(key)) buckets.set(key, { lines: [], gift: !!group });
      buckets.get(key).lines.push(line);
    }
    return [...buckets.values()].map((group) => {
      const box = group.lines.find((line) => line.properties?._rc_slot === 'box');
      const primary = box || group.lines[0];
      const qty = primary.quantity;
      const slots = Number(box?.properties?._rc_size);
      const complete =
        !group.gift ||
        (box &&
          [3, 6, 9].includes(slots) &&
          group.lines.length === slots + 1 &&
          group.lines.every((line) => line.quantity === qty));
      const total = group.lines.reduce((sum, line) => sum + line.final_line_price, 0);
      return { ...group, primary, qty, slots, complete, total };
    });
  }

  function thumb(line) {
    const image = line.image || line.featured_image?.url;
    if (image) return image;
    const art = document.querySelector('#cart-art').content;
    const entry = [...art.querySelectorAll('[data-handle]')].find((el) => el.dataset.handle === line.handle);
    return entry?.querySelector('img')?.src || logo;
  }

  function giftIcon(slots, ribbon) {
    const color =
      { Gold: '#c99a3c', Saffron: '#dc7a2a', Blush: '#dc9a8c', Ivory: '#efe2c6' }[ribbon] || '#c99a3c';
    return `<span class="cart-line__gift"><span class="tray tray--${slots}" style="--ribbon:${color}">
    <span class="tray__base"><span class="tray__slots">${'<span class="tray__slot is-filled"></span>'.repeat(slots)}</span></span><span class="tray__lid">
      <span class="tray__band tray__band--v"></span><span class="tray__band tray__band--h"></span>
      <svg class="tray__bow" viewBox="0 0 120 84" aria-hidden="true">
    <path d="M56 46 40 82l10-4 6 6 4-36Z"/><path d="M64 46l16 36-10-4-6 6-4-36Z"/>
    <path d="M60 42C42 10 6 10 12 34c4 16 30 14 48 8Z"/><path d="M60 42c18-32 54-32 48-8-4 16-30 14-48 8Z"/>
    <circle cx="60" cy="42" r="9"/></svg>
      <img class="tray__seal" src="${escapeHTML(logo)}" alt="">
    </span></span></span>`;
  }

  function cartLine({ primary: line, total, qty, slots, gift, complete }, index) {
    const props = line.properties || {};
    const title = escapeHTML(gift ? props.Box || 'Gift box' : line.product_title);
    const url = escapeHTML(line.url);
    const note = props.Message
      ? `<p class="cart-line__note">“${escapeHTML(props.Message)}”${props.To ? ' · to ' + escapeHTML(props.To) : ''}</p>`
      : '';
    const media = gift
      ? giftIcon(complete ? slots : 3, props.Ribbon)
      : `<a href="${url}" data-close-link tabindex="-1"><span class="photo photo--pack"><img src="${escapeHTML(thumb(line))}" alt=""></span></a>`;
    const meta = gift
      ? `${slots} × 100g · ${escapeHTML(props.Ribbon)} ribbon`
      : [escapeHTML(line.variant_title), money(line.final_price)].filter(Boolean).join(' · ');
    return `<li class="cart-line" data-cart-index="${index}">${media}
    <div><h3>${gift ? title : `<a href="${url}" data-close-link>${title}</a>`}</h3>
      <p class="cart-line__meta">${complete ? meta : 'Incomplete gift. Remove and rebuild this box.'}</p>${note}
      <div class="stepper">
        <button type="button" data-delta="-1" aria-label="Decrease ${title}" ${!complete || qty <= 1 ? 'disabled' : ''}>${icon('minus')}</button>
        <output>${qty}</output>
        <button type="button" data-delta="1" aria-label="Increase ${title}" ${!complete || qty >= 20 ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
    </div>
    <div class="cart-line__side"><span>${money(total)}</span>
      <button class="cart-line__remove" type="button" data-delta="0">Remove</button>
    </div>
  </li>`;
  }

  function render(cart) {
    groups = groupLines(cart.items);
    giftOrder ??= { on: cart.attributes?.Gift === 'Yes', message: cart.attributes?.['Gift message'] || '' };
    if (!groups.length) giftOrder = { on: false, message: '' };
    const count = groups.reduce((sum, group) => sum + group.qty, 0);
    const badge = document.querySelector('[data-bag-count]');
    badge.textContent = count;
    badge.classList.toggle('has-items', count > 0);
    badge.closest('button').setAttribute('aria-label', `Open bag, ${count} items`);
    const remaining = Math.max(0, Number(threshold) - cart.total_price);
    const progress = threshold > 0 ? Math.min(100, (cart.total_price / threshold) * 100) : 100;
    const meter = remaining
      ? icon('truck') + ' You’re ' + money(remaining) + ' away from free shipping'
      : icon('check') + ' You’ve unlocked free shipping';
    for (const panel of panels()) {
      const page = panel.classList.contains('cart-page');
      const scroll = panel.querySelector('.cart-lines')?.scrollTop || 0;
      const heading = page
        ? '<h1>Your bag</h1>'
        : `<h2 id="cart-title">Your bag<sup>${count}</sup></h2><button class="icon-btn" type="button" data-close aria-label="Close bag">${icon('close')}</button>`;
      const title = `<div class="cart-head">${heading}</div><p class="cart-error" role="alert" hidden></p>`;
      if (!count) {
        panel.innerHTML =
          title +
          `<div class="cart-empty"><img src="${escapeHTML(logo)}" alt="">
        <h3>Your bag is <em>empty.</em></h3><p>A little crunch would go a long way.</p>
        <a class="btn" href="${escapeHTML(shop)}" data-close-link>Find a snack ${icon('arrow')}</a></div>`;
        continue;
      }
      panel.innerHTML =
        title +
        `<div class="ship-meter"><p>${meter}</p><div class="ship-meter__bar"><span style="--p:${progress}%"></span></div></div>
      <ul class="cart-lines">${groups.map(cartLine).join('')}</ul>
      <form class="cart-foot" method="post" action="${escapeHTML(root)}cart">
        <div class="cart-total"><span>Subtotal</span><strong>${money(cart.total_price)}</strong></div>
        <div class="gift-order${giftOrder.on ? ' is-on' : ''}">
          <label class="gift-order__toggle"><input type="checkbox" data-gift-order ${giftOrder.on ? 'checked' : ''}>
            <span class="gift-order__switch"></span><span><strong>${icon('gift')} Send this order as a gift</strong>
            <small>Prices stay off the packing slip</small></span></label>
          <div class="gift-order__note">
            <textarea aria-label="Gift message" rows="2" maxlength="160" placeholder="Add a message for the card" data-gift-message ${giftOrder.on ? '' : 'disabled'}>${escapeHTML(giftOrder.message)}</textarea>
          </div>
        </div>
        <input type="hidden" name="attributes[Gift]" value="${giftOrder.on ? 'Yes' : ''}">
        <input type="hidden" name="attributes[Gift message]" value="${giftOrder.on ? escapeHTML(giftOrder.message) : ''}">
        <button class="btn btn--block" type="submit" name="checkout" data-checkout ${groups.every((g) => g.complete) ? '' : 'disabled'}>Checkout ${icon('arrow')}</button>
        <small>Taxes included. Shipping calculated at checkout.</small>
      </form>`;
      panel.querySelector('.cart-lines').scrollTop = scroll;
    }
    loaded = true;
  }

  async function request(endpoint, body) {
    const response = await fetch(root + 'cart' + endpoint + '.js', {
      method: body ? 'POST' : 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    if (!response.ok || result.status >= 400)
      throw new Error(result.description || result.message || 'Cart unavailable');
    return result;
  }

  function report(error) {
    const alert =
      document.querySelector('dialog[open] .cart-error') || document.querySelector('.cart-page .cart-error');
    if (alert) {
      alert.hidden = false;
      alert.textContent = error.message;
    } else toast(error.message);
  }

  async function run(action) {
    if (busy) {
      toast('Please wait for your bag to update.');
      return false;
    }
    busy = true;
    panels().forEach((panel) => panel.setAttribute('aria-busy', 'true'));
    try {
      await action();
      return true;
    } catch (error) {
      try {
        render(await request(''));
      } catch {
        loaded = false;
        for (const panel of panels()) {
          if (!panel.classList.contains('cart-page'))
            panel.innerHTML = `<div class="cart-empty"><h2 id="cart-title">Your bag</h2><a href="${escapeHTML(root)}cart" class="btn">View bag</a><button data-close>Close</button></div>`;
        }
      }
      report(error);
      return false;
    } finally {
      busy = false;
      panels().forEach((panel) => panel.removeAttribute('aria-busy'));
    }
  }

  function refresh() {
    if (busy) return;
    inFlight = run(async () => render(await request('')));
  }

  async function add(items, source) {
    if (inFlight) {
      await inFlight;
      inFlight = null;
    }
    return run(async () => {
      await request('/add', { items });
      const cart = await request('');
      render(cart);
      const added = cart.items.find((line) => line.variant_id === items[0].id);
      if (added) flyToBag(thumb(added), source);
      markAdded(source);
      const badge = document.querySelector('[data-bag-count]');
      badge.classList.remove('bump');
      void badge.offsetWidth;
      badge.classList.add('bump');
      toast(
        items[0].properties?.Box
          ? 'Gift box added'
          : items.length > 1
            ? 'Tasting flight added'
            : (added?.product_title || 'Snack') + ' added',
        true,
      );
    });
  }
  RC.add = add;

  document.addEventListener('click', (e) => {
    const addButton = e.target.closest('[data-add],[data-add-many]');
    if (addButton) {
      const ids = (addButton.dataset.addMany || addButton.dataset.add).split(',');
      add(
        ids.map((id) => ({ id: Number(id), quantity: 1 })),
        addButton,
      );
      return;
    }
    if (e.target.closest('[data-open="cart"]') && !loaded) refresh();
    const step = e.target.closest('[data-cart-index] [data-delta]');
    if (!step) return;
    const index = step.closest('[data-cart-index]').dataset.cartIndex;
    const group = groups[index];
    const delta = Number(step.dataset.delta);
    if (!group || busy) return;
    const panel = step.closest('[data-cart-panel]');
    run(async () => {
      if (delta > 0) {
        // Adding a unit checks available stock for every component.
        const items = group.lines.map((line) => ({
          id: line.variant_id,
          quantity: 1,
          properties: line.properties || {},
        }));
        await request('/add', { items });
        render(await request(''));
      } else {
        const updates = Object.fromEntries(
          group.lines.map((line) => [line.key, delta ? line.quantity - 1 : 0]),
        );
        render(await request('/update', { updates }));
      }
      const focus =
        panel.querySelector(`[data-cart-index="${index}"] [data-delta="${delta}"]:enabled`) ||
        panel.querySelector('[data-close], a');
      focus?.focus({ preventScroll: true });
    });
  });

  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-gift-order]')) giftOrder.on = e.target.checked;
    else if (e.target.matches('[data-gift-message]')) giftOrder.message = e.target.value;
    else return;
    for (const panel of panels()) {
      const form = panel.querySelector('.cart-foot');
      if (!form) continue;
      form.querySelector('[data-gift-order]').checked = giftOrder.on;
      form.querySelector('.gift-order').classList.toggle('is-on', giftOrder.on);
      const note = form.querySelector('[data-gift-message]');
      note.disabled = !giftOrder.on;
      if (note !== e.target) note.value = giftOrder.message;
      form.elements['attributes[Gift]'].value = giftOrder.on ? 'Yes' : '';
      form.elements['attributes[Gift message]'].value = giftOrder.on ? giftOrder.message : '';
    }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.matches('.cart-foot') && (busy || !loaded || groups.some((g) => !g.complete)))
      e.preventDefault();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refresh();
  });
  document.addEventListener('shopify:section:load', refresh);
  if (document.querySelector('.cart-page') || Number(document.querySelector('[data-bag-count]').textContent))
    refresh();
  else render({ items: [], total_price: 0 });
})();
