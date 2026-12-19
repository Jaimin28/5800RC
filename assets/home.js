/* 5800 RC "Pop" motion layer. Enhances the home page after the app renders it.
   Everything here is cosmetic: remove this script and the site still works. */
(() => {
  'use strict';
  const main = document.getElementById('main');
  if (!main) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Headline words climb out of a mask one by one.
  function splitWords(el) {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) {
              frag.append(' ');
              return;
            }
            const w = document.createElement('span');
            w.className = 'w';
            const s = document.createElement('span');
            s.textContent = t;
            s.style.setProperty('--i', i++);
            w.append(s);
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    el.classList.add('is-split');
  }

  const BADGE = `<a class="hero__badge" href="${document.body.dataset.shop}" aria-label="Shop our small-batch snacks">
    <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
      <defs><path id="rc-ring" d="M60 60 m-47 0 a47 47 0 1 1 94 0 a47 47 0 1 1 -94 0"/></defs>
      <text><textPath href="#rc-ring" textLength="292" lengthAdjust="spacing">Small batch • Made in India • Fresh daily •</textPath></text>
    </svg>
    <span class="hub"><svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg></span>
  </a>`;

  function enhanceHero(hero) {
    if (hero.dataset.enhanced) return;
    hero.dataset.enhanced = '1';
    const h1 = hero.querySelector('.h1');
    if (h1 && !reduce) splitWords(h1);
    const stage = hero.querySelector('.hero__stage');
    if (!stage) return;
    stage.insertAdjacentHTML('afterbegin', BADGE);
    // Only show a specific date when the merchant supplied a verified batch.
    const ticket = document.createElement('p');
    ticket.className = 'hero__ticket';
    for (const [tag, value] of [
      ['span', 'Small batch'],
      ['b', hero.dataset.batch ? 'Nº ' + hero.dataset.batch : '5800 RC'],
      ['span', hero.dataset.packed ? 'Packed ' + hero.dataset.packed : 'Made in India'],
    ]) {
      const line = document.createElement(tag);
      line.textContent = value;
      ticket.append(line);
    }
    ticket.lastElementChild.className = 'hero__ticket-date';
    stage.prepend(ticket);
    if (!finePointer || reduce) return;
    const media = stage.querySelector('.hero__media');
    let frame = 0;
    hero.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        media.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
        media.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
      });
    });
    hero.addEventListener('pointerleave', () => {
      media.style.setProperty('--ry', '0deg');
      media.style.setProperty('--rx', '0deg');
    });
  }

  // The trust strip becomes a looping tape: four copies, slide by one quarter.
  function loopTape(tape) {
    const list = tape.querySelector('.trust__list');
    if (!list || list.dataset.loop || reduce) return;
    list.dataset.loop = '1';
    const items = [...list.children];
    for (let n = 0; n < 3; n++) {
      items.forEach((li) => {
        const c = li.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.dataset.clone = '';
        list.append(c);
      });
    }
    tape.classList.add('is-looping');
  }

  function apply() {
    const hero = main.querySelector('.hero');
    if (hero) enhanceHero(hero);
    const tape = main.querySelector('.trust');
    if (tape) loopTape(tape);
  }

  new MutationObserver(apply).observe(main, { childList: true });
  apply();
})();
(() => {
  const { icon } = RC;
  const SWIPE_MIN_PX = 40;
  function initHero(root) {
    const slides = [...root.querySelectorAll('.hero__slide')];
    const caption = root.querySelector('[data-hero-caption]');
    const count = root.querySelector('[data-hero-count]');
    let index = 0;
    const show = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const active = k === index;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
        s.tabIndex = active ? 0 : -1;
      });
      const frame = root.querySelectorAll('[data-caption]')[index];
      if (frame) caption.replaceChildren(frame.content.cloneNode(true));
      count.textContent = `${index + 1} / ${slides.length}`;
    };
    root.addEventListener('click', (e) => {
      const step = e.target.closest('[data-hero-step]');
      if (step) show(index + +step.dataset.heroStep);
    });
    show(0);
  }

  function selectIn(buttons, active, attr = 'aria-selected') {
    buttons.forEach((b) => b.setAttribute(attr, String(b === active)));
  }
  function swapContent(el, html) {
    el.classList.add('is-swapping');
    setTimeout(
      () => {
        el.innerHTML = html;
        el.classList.remove('is-swapping');
        RC.observeReveals(el);
      },
      RC.reducedMotion.matches ? 0 : 160,
    );
  }

  function initTabs(root, attr, render) {
    const target = root.querySelector(`[data-${attr}-grid], [data-${attr}-board]`);
    const tabs = [...root.querySelectorAll(`[data-${attr}]`)];
    root.addEventListener('click', (e) => {
      const tab = e.target.closest(`[data-${attr}]`);
      if (!tab || tab.getAttribute('aria-selected') === 'true') return;
      selectIn(tabs, tab);
      swapContent(target, render(tab.dataset[attr]));
    });
  }

  // Reviews advance on their own while visible. The progress line on the active tab is a CSS
  // animation; when it ends we move on. Hover, focus, the pause button or reduced motion stop it.
  function initReviews(root) {
    const slides = [...root.querySelectorAll('[data-review-slide]')];
    const tabs = [...root.querySelectorAll('[data-review-tab]')];
    const toggle = root.querySelector('[data-review-toggle]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let userPaused = reduced;
    let hovering = false;
    let visible = false;

    const sync = () => {
      root.classList.toggle('is-paused', userPaused || hovering || !visible);
      root.classList.toggle('is-stopped', userPaused);
      toggle.innerHTML = icon(userPaused ? 'play' : 'pause');
      toggle.setAttribute('aria-label', userPaused ? 'Play reviews' : 'Pause reviews');
    };
    const show = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const active = k === index;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
        s.querySelectorAll('a, button').forEach((el) => {
          el.tabIndex = active ? 0 : -1;
        });
      });
      tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === index)));
    };

    root.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-review-tab]');
      if (tab) {
        show(+tab.dataset.reviewTab);
        return;
      }
      if (e.target.closest('[data-review-toggle]')) {
        userPaused = !userPaused;
        sync();
      }
    });
    root.addEventListener('animationend', (e) => {
      if (!reduced && e.target.closest('.review-tab__bar')) show(index + 1);
    });
    root.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') {
        hovering = true;
        sync();
      }
    });
    root.addEventListener('pointerleave', () => {
      hovering = false;
      sync();
    });
    root.addEventListener('focusin', () => {
      hovering = true;
      sync();
    });
    root.addEventListener('focusout', (e) => {
      if (!root.contains(e.relatedTarget)) {
        hovering = false;
        sync();
      }
    });

    // Swipe between reviews on touch screens.
    let startX = null;
    root.addEventListener(
      'touchstart',
      (e) => {
        startX = e.touches[0].clientX;
      },
      { passive: true },
    );
    root.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > SWIPE_MIN_PX) show(index + (dx < 0 ? 1 : -1));
    });

    const watcher = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.3 },
    );
    show(0);
    watcher.observe(root);
    sync();
    return () => watcher.disconnect();
  }
  function setup(scope) {
    const hero = scope.querySelector('[data-hero]');
    if (hero) initHero(hero);
    const best = scope.querySelector('.bestsellers');
    if (best) {
      const all = best.querySelector('[data-best-grid]').innerHTML;
      initTabs(best, 'best', (key) =>
        key === 'all' ? all : best.querySelector(`[data-category-grid="${key}"]`).innerHTML,
      );
    }
    const flights = scope.querySelector('.flights');
    if (flights)
      initTabs(flights, 'flight', (key) => flights.querySelector(`[data-board="${key}"]`).innerHTML);
    const reviews = scope.querySelector('[data-reviews]');
    if (reviews)
      reviews
        .closest('.shopify-section')
        .addEventListener('shopify:section:unload', initReviews(reviews), { once: true });
  }
  setup(document);
  document.addEventListener('shopify:section:load', (e) => setup(e.target));
})();
