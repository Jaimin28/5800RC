(() => {
  'use strict';
  const { money, icon, toast } = RC;
  const SHOP = { logo: document.body.dataset.logo };
  const GIFT_NOTE_MAX = 160;
  const escapeHTML = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const RIBBONS = {
    gold: { label: 'Gold', color: '#c99a3c' },
    saffron: { label: 'Saffron', color: '#dc7a2a' },
    blush: { label: 'Blush', color: '#dc9a8c' },
    ivory: { label: 'Ivory', color: '#efe2c6' },
  };

  const GIFT_PERKS = [
    ['Hand-tied ribbon', 'Four colours, tied by hand in our kitchen.'],
    ['Printed note card', 'Your words, printed on thick card stock.'],
    ['No prices inside', 'The packing slip never shows what you spent.'],
    ['Ships in 48 hours', 'Packed fresh and sent from Ahmedabad.'],
  ];

  const OCCASIONS = [
    { word: 'Diwali', line: 'Light up the festive table.', hamper: 'festive', tint: 'popcorn' },
    { word: 'Birthdays', line: 'A box they’ll actually finish.', hamper: 'crowd', tint: 'protein' },
    { word: 'Thank you', line: 'Three packs say it better.', hamper: 'crowd', tint: 'roasted' },
    { word: 'Corporate', line: '25 boxes or more, with your logo.', hamper: null, tint: 'popcorn' },
  ];

  function setup(host) {
    const config = host.querySelector('[data-gift-config]').content;
    const entries = (selector) => [...config.querySelectorAll(selector)].map((node) => node.dataset);
    const packages = entries('[data-package]');
    const box = (name, slots, variantTitle) => {
      const variant = packages.find((entry) => entry.package === variantTitle);
      return {
        name,
        slots,
        id: Number(variant?.id),
        available: variant?.available === 'true',
        fee: Number(variant?.price || 0),
      };
    };
    const GIFT_BOXES = {
      trio: box('The Trio', 3, 'Trio'),
      half: box('Half Dozen', 6, 'Half Dozen'),
      grand: box('The Grand', 9, 'Grand'),
    };
    const products = [...config.querySelectorAll('[data-snack]')].map((node) => ({
      handle: node.dataset.snack,
      title: node.dataset.title,
      available: node.dataset.available === 'true',
      id: Number(node.dataset.id),
      price: Number(node.dataset.price),
      image: node.querySelector('img')?.getAttribute('src') || SHOP.logo,
    }));
    const byHandle = (h) => products.find((p) => p.handle === h);
    const tinSrc = (p) => escapeHTML(p.image);
    const HAMPERS = entries('[data-hamper]')
      .map((h) => ({
        ...h,
        key: h.hamper,
        items: h.items.split(',').map((handle) => handle.trim()),
      }))
      .filter((h) => h.items.length === GIFT_BOXES[h.box].slots && h.items.every(byHandle));
    const canBuy = (gift) =>
      GIFT_BOXES[gift.box].available && gift.items.every((handle) => byHandle(handle)?.available);
    const giftTotal = (gift) =>
      GIFT_BOXES[gift.box].fee + gift.items.reduce((sum, h) => sum + byHandle(h).price, 0);
    const hamperByKey = (key) => HAMPERS.find((h) => h.key === key);
    const hamperGift = (h) => ({
      name: h.name,
      box: h.box,
      ribbon: h.ribbon,
      items: [...h.items],
      to: '',
      from: '',
      note: '',
    });

    async function addGift(gift, source) {
      const box = GIFT_BOXES[gift.box];
      if (!canBuy(gift) || gift.items.length !== box.slots) {
        toast('This box is currently unavailable.');
        return false;
      }
      const group = crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
      const details = {
        _rc_group: group,
        _rc_slot: 'box',
        _rc_size: String(box.slots),
        Box: gift.name,
        Ribbon: RIBBONS[gift.ribbon].label,
      };
      if (gift.to) details.To = gift.to;
      if (gift.from) details.From = gift.from;
      if (gift.note) details.Message = gift.note;
      const items = [{ id: box.id, quantity: 1, properties: details }];
      gift.items.forEach((handle, index) =>
        items.push({
          id: byHandle(handle).id,
          quantity: 1,
          properties: { _rc_group: group, _rc_slot: String(index + 1), 'Gift box': gift.name },
        }),
      );
      return RC.add(items, source);
    }

    function giftBow() {
      return `<svg class="tray__bow" viewBox="0 0 120 84" aria-hidden="true">
    <path d="M56 46 40 82l10-4 6 6 4-36Z"/><path d="M64 46l16 36-10-4-6 6-4-36Z"/>
    <path d="M60 42C42 10 6 10 12 34c4 16 30 14 48 8Z"/><path d="M60 42c18-32 54-32 48-8-4 16-30 14-48 8Z"/>
    <circle cx="60" cy="42" r="9"/></svg>`;
    }

    // Top-down gift tray: round tins of each snack under a ribboned lid that lifts off.
    function giftTray({
      box,
      items,
      ribbon,
      open = false,
      thumb = false,
      removable = false,
      dropped = -1,
      extra = '',
    }) {
      const { slots } = GIFT_BOXES[box];
      const tins = Array.from({ length: slots }, (_, i) => {
        const handle = items[i];
        if (!handle) return `<span class="tray__slot" aria-hidden="true"></span>`;
        const p = byHandle(handle);
        const tin = `<span class="tray__tin${i === dropped ? ' is-dropped' : ''}" style="--i:${i}"><img src="${tinSrc(p, thumb)}" alt="" loading="lazy" decoding="async"></span>`;
        return removable
          ? `<button class="tray__slot is-filled" type="button" data-unpick="${i}" aria-label="Remove ${escapeHTML(p.title)} from the box">${tin}</button>`
          : `<span class="tray__slot is-filled" role="img" aria-label="${escapeHTML(p.title)}">${tin}</span>`;
      }).join('');
      return `<div class="tray tray--${slots}${open ? ' is-open' : ''}" style="--ribbon:${RIBBONS[ribbon].color}" ${extra}>
    <div class="tray__base"><div class="tray__slots">${tins}</div></div>
    <div class="tray__lid" aria-hidden="true">
      <span class="tray__band tray__band--v"></span><span class="tray__band tray__band--h"></span>
      ${giftBow()}<img class="tray__seal" src="${SHOP.logo}" alt="">
    </div>
  </div>`;
    }

    /* ---------- Gifting page ---------- */

    function hamperCard(h) {
      const box = GIFT_BOXES[h.box];
      const names = h.items.map((handle) => byHandle(handle).title).join(' · ');
      return `<article class="hamper" data-reveal>
    <div class="hamper__stage">${giftTray({ ...h, thumb: true })}</div>
    <div class="hamper__body">
      <p class="hamper__meta">${box.slots} × 100g packs · ${RIBBONS[h.ribbon].label} ribbon</p>
      <h3>${escapeHTML(h.name)}</h3>
      <p>${escapeHTML(h.line)}</p>
      <p class="hamper__names">${escapeHTML(names)}</p>
      <div class="hamper__buy">
        <strong>${money(giftTotal(h))}</strong>
        <button class="btn" type="button" data-hamper-add="${h.key}" ${canBuy(h) ? '' : 'disabled'}>${canBuy(h) ? 'Add to bag' : 'Unavailable'} ${icon('plus')}</button>
        <button class="link-arrow" type="button" data-hamper-edit="${h.key}">Customise ${icon('arrow')}</button>
      </div>
    </div>
  </article>`;
    }

    function hydrate() {
      const perks = GIFT_PERKS.map(
        ([t, b]) => `<li>${icon('check')}<strong>${t}</strong><span>${b}</span></li>`,
      ).join('');
      const occasions = OCCASIONS.map(
        (o) => `<li>
    <button class="occasion" type="button" data-category="${o.tint}" ${o.hamper ? `data-hamper-edit="${o.hamper}"` : 'data-corporate'}>
      <span class="occasion__word">${o.word}</span><span>${o.line}</span>${icon('arrow')}</button></li>`,
      ).join('');
      const sample = HAMPERS.find((h) => h.box === 'half') || {
        box: 'half',
        ribbon: 'saffron',
        items: products.slice(0, 6).map((p) => p.handle),
      };
      host.querySelector('[data-gift-stage]').outerHTML = giftTray({ ...sample, open: true });
      host.querySelector('[data-gift-perks]').innerHTML = perks;
      host.querySelector('[data-hampers]').innerHTML =
        HAMPERS.map(hamperCard).join('') || '<p>Ready-made hampers are currently unavailable.</p>';
      host.querySelector('[data-occasions]').innerHTML = occasions;
      RC.observeReveals(host);
    }

    function builderMarkup(state, dropped) {
      const box = GIFT_BOXES[state.box];
      const full = state.items.length >= box.slots;
      const sizes = Object.entries(GIFT_BOXES)
        .map(
          ([
            key,
            b,
          ]) => `<button class="size-pill" type="button" aria-pressed="${key === state.box}" data-box="${key}" ${b.available ? '' : 'disabled'}>
      <strong>${b.slots}</strong><span>${b.name}</span></button>`,
        )
        .join('');
      const picks = products
        .map((p) => {
          const n = state.items.filter((h) => h === p.handle).length;
          return `<li><button class="pick" type="button" data-pick="${p.handle}" ${full || !p.available ? 'disabled' : ''} aria-label="Add ${escapeHTML(p.title)} to the box">
      <img src="${tinSrc(p, true)}" alt="" loading="lazy"><span><strong>${escapeHTML(p.title)}</strong><small>${money(p.price)} · 100g</small></span>
      ${n ? `<b class="pick__count">×${n}</b>` : icon('plus')}</button></li>`;
        })
        .join('');
      const ribbons = Object.entries(RIBBONS)
        .map(
          ([key, r]) =>
            `<button class="swatch" type="button" style="--swatch:${r.color}" aria-pressed="${key === state.ribbon}" data-ribbon="${key}" aria-label="${r.label} ribbon"><span></span>${r.label}</button>`,
        )
        .join('');
      const missing = box.slots - state.items.length;
      const total = giftTotal(state);
      return `<div class="builder__stage">
      ${giftTray({ ...state, open: true, removable: true, dropped, extra: 'data-builder-tray' })}
      <div class="note-card" data-note-preview>${notePreview(state)}</div>
      <div class="builder__summary">
        <p><span>${state.items.length} of ${box.slots} snacks</span><span>${money(total - box.fee)}</span></p>
        <p><span>${box.name} box, ribbon &amp; card</span><span>${money(box.fee)}</span></p>
        <p class="builder__total"><span>Total</span><strong>${money(total)}</strong></p>
        <button class="btn btn--block" type="button" data-gift-add ${missing || !canBuy(state) ? 'disabled' : ''}>${!canBuy(state) ? 'Unavailable' : missing ? `Add ${missing} more ${missing === 1 ? 'snack' : 'snacks'}` : `Add gift box to bag ${icon('plus')}`}</button>
      </div>
    </div>
    <ol class="builder__steps">
      <li><h3><span>1</span>Choose a size</h3><div class="size-pills">${sizes}</div></li>
      <li><h3><span>2</span>Add snacks <small>${state.items.length}/${box.slots}</small></h3><ul class="pick-list">${picks}</ul></li>
      <li><h3><span>3</span>Pick a ribbon</h3><div class="swatches">${ribbons}</div></li>
      <li><h3><span>4</span>Write a note</h3>
        <div class="note-fields">
          <label><span>To</span><input type="text" maxlength="40" value="${escapeHTML(state.to)}" data-note="to" placeholder="Their name"></label>
          <label><span>From</span><input type="text" maxlength="40" value="${escapeHTML(state.from)}" data-note="from" placeholder="Your name"></label>
          <label class="note-fields__msg"><span>Message <small data-note-count>${state.note.length}/${GIFT_NOTE_MAX}</small></span>
            <textarea rows="3" maxlength="${GIFT_NOTE_MAX}" data-note="note" placeholder="Write something they’ll keep">${escapeHTML(state.note)}</textarea></label>
        </div></li>
    </ol>`;
    }

    function notePreview(state) {
      return `<span>${state.to ? `To ${escapeHTML(state.to)},` : 'To someone lovely,'}</span>
    <p>${state.note ? escapeHTML(state.note) : 'Your message will be printed here.'}</p>
    <span>— ${state.from ? escapeHTML(state.from) : 'You'}</span>`;
    }

    function initGifting(main, preselect) {
      const root = main.querySelector('[data-builder]');
      const state = {
        box: GIFT_BOXES.half.available
          ? 'half'
          : Object.keys(GIFT_BOXES).find((key) => GIFT_BOXES[key].available) || 'half',
        items: preselect && byHandle(preselect)?.available ? [preselect] : [],
        ribbon: 'gold',
        to: '',
        from: '',
        note: '',
      };
      const paint = (dropped = -1) => {
        root.innerHTML = builderMarkup(state, dropped);
      };
      paint();

      const loadHamper = (key) => {
        const h = hamperByKey(key);
        if (!h) {
          toast('This hamper is currently unavailable.');
          return;
        }
        Object.assign(state, { box: h.box, ribbon: h.ribbon, items: [...h.items] });
        paint();
        document
          .getElementById('builder')
          .scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            block: 'start',
          });
      };

      // main outlives this view, so its listeners are removed on cleanup.
      const listeners = new AbortController();
      main.addEventListener(
        'click',
        (e) => {
          const t = e.target;
          if (t.closest('[data-corporate]')) {
            RC.openSheet('contact');
            document.getElementById('rc-t3').checked = true;
            return;
          }
          const addHamper = t.closest('[data-hamper-add]');
          if (addHamper) {
            addGift(hamperGift(hamperByKey(addHamper.dataset.hamperAdd)), addHamper);
            return;
          }
          const edit = t.closest('[data-hamper-edit]');
          if (edit) {
            loadHamper(edit.dataset.hamperEdit);
            return;
          }
          const box = t.closest('[data-box]');
          if (box) {
            const slots = GIFT_BOXES[box.dataset.box].slots;
            if (state.items.length > slots) toast(`We kept your first ${slots} snacks`);
            state.box = box.dataset.box;
            state.items = state.items.slice(0, slots);
            paint();
            return;
          }
          const pick = t.closest('[data-pick]');
          if (pick && state.items.length < GIFT_BOXES[state.box].slots) {
            state.items.push(pick.dataset.pick);
            paint(state.items.length - 1);
            root.querySelector(`[data-pick="${pick.dataset.pick}"]`)?.focus({ preventScroll: true });
            return;
          }
          const unpick = t.closest('[data-unpick]');
          if (unpick) {
            state.items.splice(+unpick.dataset.unpick, 1);
            paint();
            return;
          }
          const ribbon = t.closest('[data-ribbon]');
          if (ribbon) {
            state.ribbon = ribbon.dataset.ribbon;
            root
              .querySelectorAll('[data-ribbon]')
              .forEach((b) => b.setAttribute('aria-pressed', String(b === ribbon)));
            root
              .querySelector('[data-builder-tray]')
              .style.setProperty('--ribbon', RIBBONS[state.ribbon].color);
            return;
          }
          const add = t.closest('[data-gift-add]');
          if (add && !add.disabled) packAndAdd(add);
        },
        { signal: listeners.signal },
      );

      main.addEventListener(
        'input',
        (e) => {
          const field = e.target.closest('[data-note]');
          if (!field) return;
          state[field.dataset.note] = field.value;
          root.querySelector('[data-note-preview]').innerHTML = notePreview(state);
          root.querySelector('[data-note-count]').textContent = `${state.note.length}/${GIFT_NOTE_MAX}`;
        },
        { signal: listeners.signal },
      );

      async function packAndAdd(button) {
        const tray = root.querySelector('[data-builder-tray]');
        tray.classList.remove('is-open');
        root.inert = true;
        button.disabled = true;
        const gift = { ...state, name: GIFT_BOXES[state.box].name + ' gift box', items: [...state.items] };
        try {
          const [added] = await Promise.all([
            addGift(gift, tray),
            new Promise((done) => setTimeout(done, RC.reducedMotion.matches ? 0 : 600)),
          ]);
          if (added) Object.assign(state, { items: [], to: '', from: '', note: '' });
        } finally {
          root.inert = false;
          paint();
        }
      }
      return () => listeners.abort();
    }

    hydrate();
    const picked = new URLSearchParams(location.search).get('add');
    const cleanup = initGifting(host, picked);
    if (picked || location.hash === '#builder')
      requestAnimationFrame(() => host.querySelector('#builder').scrollIntoView());
    host.closest('.shopify-section').addEventListener('shopify:section:unload', cleanup, { once: true });
  }

  document.querySelectorAll('[data-gifting]').forEach(setup);
  document.addEventListener('shopify:section:load', (event) => {
    const host = event.target.querySelector('[data-gifting]');
    if (host) setup(host);
  });
})();
