(() => {
  'use strict';
  const currency = document.body.dataset.currency;
  const money = (cents) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(cents / 100);
  RC.money = money;

  function initShop(main) {
    const section = main.querySelector('.shop');
    if (!section) return;
    const products = [...section.querySelectorAll('.card')].map((el) => ({
      el,
      price: Number(el.dataset.price),
      rating: Number(el.dataset.rating),
      tags: JSON.parse(el.dataset.tags),
    }));
    const grid = section.querySelector('[data-shop-grid]');
    const count = section.querySelector('[data-count]');
    const empty = section.querySelector('[data-empty]');
    const sort = section.querySelector('[data-sort]');
    const bar = section.querySelector('[data-filter-bar]');

    const selected = (group) =>
      [...section.querySelectorAll(`[data-filter="${group}"][aria-pressed="true"]`)].map((b) => b.value);
    const sorters = {
      featured: () => 0,
      rating: (a, b) => b.rating - a.rating,
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
    };

    function update(animate = true) {
      const flavours = selected('flavour');
      const diets = selected('diet');
      const list = products
        .filter((p) => !flavours.length || flavours.some((f) => p.tags.includes(f)))
        .filter((p) => diets.every((d) => p.tags.includes(d)))
        .sort(sorters[sort.value]);

      count.textContent = list.length + (list.length === 1 ? ' snack' : ' snacks');
      empty.hidden = list.length > 0;
      grid.replaceChildren(...list.map((p) => p.el));
      if (animate && !RC.reducedMotion.matches)
        grid.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 220 });
      RC.observeReveals(grid);
    }

    section.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-filter]');
      if (chip) {
        chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
        update();
      }
      if (e.target.closest('[data-clear]')) {
        section.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
        update();
      }
    });
    sort.addEventListener('change', () => update());

    const stuck = new IntersectionObserver(
      ([entry]) => bar.classList.toggle('is-stuck', entry.intersectionRatio < 1),
      {
        threshold: [1],
        rootMargin: `-${parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) + 1}px 0px 0px 0px`,
      },
    );
    stuck.observe(bar);
    update(false);
    return () => stuck.disconnect();
  }

  function initProduct(main) {
    const root = main.querySelector('.pdp');
    if (!root) return () => {};

    const mainShot = root.querySelector('[data-main-shot]');
    const thumbs = [...root.querySelectorAll('.thumb')];
    const qtyOut = root.querySelector('[data-qty] output');
    const minus = root.querySelector('[data-step="-1"]');
    const bar = main.querySelector('[data-buy-bar]');
    let qty = 1;

    const variant = () => root.querySelector('input[name="id"]:checked');
    const refresh = () => {
      const v = variant();
      if (!v || v.disabled) return;
      root
        .querySelector('[data-price]')
        .replaceChildren(root.querySelector(`[data-price-for="${v.value}"]`).content.cloneNode(true));
      root.querySelector('[data-buy-price]').textContent = money(Number(v.dataset.price) * qty);
      main.querySelector('[data-bar-meta]').textContent =
        v.dataset.name + ' · ' + money(Number(v.dataset.price));
      root.querySelector('[name=quantity]').value = qty;
      const url = new URL(location.href);
      url.searchParams.set('variant', v.value);
      history.replaceState(null, '', url);
      root.querySelector('[data-step="1"]').disabled = qty >= 20;
      qtyOut.textContent = qty;
      minus.disabled = qty <= 1;
    };

    root.addEventListener('click', (e) => {
      const t = e.target.closest('.thumb');
      if (t) {
        thumbs.forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
        mainShot.classList.add('is-swapping');
        setTimeout(
          () => {
            mainShot.replaceChildren(
              root.querySelector(`[data-full="${t.dataset.shot}"]`).content.cloneNode(true),
            );
            mainShot.classList.remove('is-swapping');
          },
          RC.reducedMotion.matches ? 0 : 160,
        );
      }
      const step = e.target.closest('[data-step]');
      if (step) {
        qty = Math.max(1, Math.min(20, qty + +step.dataset.step));
        refresh();
      }
    });
    root.addEventListener('change', refresh);
    root.querySelector('form').addEventListener('submit', (e) => {
      if (!RC.add) return;
      e.preventDefault();
      const choice = variant();
      if (choice && !choice.disabled) RC.add([{ id: Number(choice.value), quantity: qty }], e.submitter);
    });
    const buy = root.querySelector('[data-buy]');
    const watcher = new IntersectionObserver(([entry]) => {
      const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      bar.classList.toggle('is-on', show);
      bar.setAttribute('aria-hidden', String(!show));
      bar.querySelector('button').tabIndex = show ? 0 : -1;
    });
    watcher.observe(buy);
    return () => watcher.disconnect();
  }
  function setup(scope) {
    for (const section of scope.matches('.shopify-section')
      ? [scope]
      : scope.querySelectorAll('.shopify-section')) {
      const cleanups = [initShop(section), initProduct(section)];
      section.addEventListener('shopify:section:unload', () => cleanups.forEach((fn) => fn?.()), {
        once: true,
      });
    }
  }
  setup(document.getElementById('main'));
  document.addEventListener('shopify:section:load', (event) => setup(event.target));

  let pending, timer;
  document.addEventListener('input', (event) => {
    if (!event.target.matches('#search-input')) return;
    const box = document.querySelector('[data-search-results]');
    const q = event.target.value.trim();
    pending?.abort();
    clearTimeout(timer);
    if (!box.dataset.initial) box.dataset.initial = box.innerHTML;
    if (!q) {
      box.innerHTML = box.dataset.initial;
      return;
    }
    const controller = new AbortController();
    pending = controller;
    timer = setTimeout(async () => {
      const params = new URLSearchParams({
        q,
        'resources[type]': 'product',
        section_id: 'predictive-search',
      });
      try {
        const response = await fetch(document.body.dataset.root + 'search/suggest?' + params, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Search unavailable');
        const result = new DOMParser()
          .parseFromString(await response.text(), 'text/html')
          .querySelector('[data-suggestions]');
        if (!result) throw new Error('Missing search section');
        if (controller.signal.aborted) return;
        if (result.querySelector('.mini')) box.replaceChildren(result);
        else box.textContent = 'No snacks found for “' + q + '”. Try a flavour or ingredient.';
      } catch (error) {
        if (!controller.signal.aborted) box.textContent = 'Press Enter to search all products.';
      }
    }, 180);
  });
})();
