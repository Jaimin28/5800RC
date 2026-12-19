(() => {
  'use strict';
  const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const escapeHTML = (value) => {
    const el = document.createElement('span');
    el.textContent = value;
    return el.innerHTML;
  };
  document.documentElement.classList.add('js');

  const SHEET_CLOSE_MS = 520;
  const TOAST_MS = 3200;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  /* ---------- Reveal on scroll ---------- */

  const revealer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              entry.target.classList.add('is-in');
              revealer.unobserve(entry.target);
            }
          },
          { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
        )
      : null;

  function observeReveals(scope = document) {
    scope
      .querySelectorAll('[data-reveal]:not(.is-in)')
      .forEach((el) => (revealer ? revealer.observe(el) : el.classList.add('is-in')));
  }
  let toastTimer;
  function toast(message, withBagLink = false) {
    const el = document.querySelector('[data-toast]');
    el.innerHTML = `${icon('check')}<span>${escapeHTML(message)}</span>${withBagLink ? '<button type="button" class="toast__link" data-open="cart">View bag</button>' : ''}`;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), TOAST_MS);
  }

  /* ---------- Sheets (cart, search, menu) ---------- */

  function openSheet(id) {
    const dialog = document.getElementById(id);
    if (!dialog || dialog.open) return;
    document.querySelectorAll('dialog[open]').forEach((d) => closeSheet(d, true));
    if (id === 'search')
      document.getElementById('search-input').dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-toast]').classList.remove('is-on');
    dialog.showModal();
    document.body.classList.add('is-locked');
    requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add('is-open')));
    if (id === 'search') setTimeout(() => document.getElementById('search-input').focus(), 60);
  }

  function closeSheet(dialog, instant = false) {
    if (!dialog?.open) return;
    dialog.classList.remove('is-open');
    const finish = () => {
      dialog.close();
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('is-locked');
    };
    if (instant || reducedMotion.matches) finish();
    else setTimeout(finish, SHEET_CLOSE_MS);
  }

  const dlg = document.getElementById('contact');
  const reduce = reducedMotion.matches;
  function confetti() {
    if (reduce) return;
    const box = dlg.querySelector('.rc-confetti');
    const colors = ['#ffd23f', '#ff5436', '#bfe958', '#0a2a1e'];
    box.innerHTML = '';
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
      const r = 110 + Math.random() * 120;
      const el = document.createElement('i');
      el.style.setProperty('--c', colors[i % colors.length]);
      el.style.setProperty('--x', Math.cos(a) * r + 'px');
      el.style.setProperty('--y', Math.sin(a) * r + 40 + 'px');
      el.style.setProperty('--r', Math.random() * 720 - 360 + 'deg');
      box.append(el);
    }
  }

  function contact() {
    openSheet('contact');
    if (dlg.querySelector('[data-contact-success]')) {
      dlg.querySelector('.rc-modal__card').classList.add('is-sent');
      confetti();
      dlg.querySelector('.rc-success button').focus();
    }
  }
  document.addEventListener(
    'cancel',
    (e) => {
      if (e.target.matches('dialog[open]')) {
        e.preventDefault();
        closeSheet(e.target);
      }
    },
    true,
  );
  document.addEventListener('click', (e) => {
    const target = e.target;
    const opener = target.closest('[data-open]');
    if (opener) openSheet(opener.dataset.open);
    if (target.closest('[data-contact], a[href="#contact"]')) {
      e.preventDefault();
      contact();
    }
    const dialog = target.closest('dialog');
    if (
      dialog &&
      (target === dialog ||
        target.matches('[data-rc-backdrop]') ||
        target.closest('[data-close],[data-rc-close],.menu-links a,.mini,[data-close-link]'))
    )
      closeSheet(dialog);
  });
  if (dlg.querySelector('[data-contact-success],[data-contact-errors]') || location.hash === '#contact')
    contact();
  const current = location.pathname.replace(/\/$/, '');
  document.querySelectorAll('.nav a, .menu-links a').forEach((link) => {
    if (!link.hash && link.pathname.replace(/\/$/, '') === current) link.setAttribute('aria-current', 'page');
  });
  const onScroll = () => document.querySelector('[data-header]')?.classList.toggle('is-solid', scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  observeReveals();
  document.addEventListener('shopify:section:load', () => {
    observeReveals();
    onScroll();
  });
  window.RC = { icon, toast, openSheet, closeSheet, observeReveals, reducedMotion };
})();
