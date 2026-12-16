/**
 * app-shell.js — B2C "native app" behaviour below 768px (loaded on demand by ui.js).
 * Bottom tab bar · back button · add-to-home-screen banner (mock) ·
 * travellers popover as bottom sheet · swipeable card rows. Layout lives in layouts/app-shell.css.
 */
(function (TCV) {
  'use strict';
  const { paths, store, ui } = TCV;
  const mq = window.matchMedia('(max-width: 767px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const path = location.pathname.replace(/\/+$/, '');
  const is = (re) => re.test(path);
  const isHome = is(/\/b2c(\/index\.html)?$/) || is(/\/b2c\/index\.html$/);
  const NO_TAB = /\/(checkout|payment|payment-status|login|register|forgot-password|reset-password|voucher|invoice|trip-summary)\.html$/;

  const TABS = [
    { id: 'home', label: 'Home', icon: 'house', href: 'b2c/index.html', on: () => isHome },
    { id: 'explore', label: 'Explore', icon: 'compass', href: 'b2c/packages.html', on: () => is(/\/b2c\/(packages|package|destinations|destination|hotels|hotel|flights|build-your-trip|enquiry|contact)\.html$/) },
    { id: 'trips', label: 'Trips', icon: 'briefcase', href: 'b2c/account/trips.html', on: () => is(/\/account\/(trips|trip|quote)\.html$/) },
    { id: 'wallet', label: 'Wallet', icon: 'wallet', href: 'b2c/account/wallet.html', on: () => is(/\/account\/wallet\.html$/) },
    { id: 'account', label: 'Account', icon: 'user', href: 'b2c/account/profile.html', on: () => is(/\/account\/(profile|wishlist)\.html$/) },
  ];

  function tabbar() {
    if (document.querySelector('.app-tabbar')) return;
    document.body.classList.toggle('is-app-home', isHome);
    if (NO_TAB.test(path)) document.body.classList.add('no-tabbar');
    const nav = document.createElement('nav');
    nav.className = 'app-tabbar';
    nav.setAttribute('aria-label', 'App navigation');
    nav.innerHTML = TABS.map((t) => `<a href="${paths.url(t.href)}"${t.on() ? ' aria-current="page"' : ''}>${ui.icon(t.icon)}<span>${t.label}</span></a>`).join('');
    document.body.appendChild(nav);
  }

  function back() {
    const inner = document.querySelector('.site-header__inner');
    if (!inner || isHome || inner.querySelector('.app-back')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'app-back';
    b.setAttribute('aria-label', 'Go back');
    b.innerHTML = ui.icon('chevron-left');
    b.addEventListener('click', () => {
      if (history.length > 1 && document.referrer.startsWith(location.origin)) history.back();
      else location.href = paths.url('b2c/index.html');
    });
    inner.insertBefore(b, inner.firstChild);
  }

  function a2hs() {
    if (!isHome || store.get('a2hs')) return;
    const el = document.createElement('div');
    el.className = 'app-a2hs';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Add to home screen');
    el.innerHTML = `<img src="${paths.url('logo.png')}" alt="" width="44" height="44"><div><strong>Add 24 Carat to your home screen</strong>Open trips and wallet in one tap.</div><button class="btn btn--accent btn--sm" type="button" data-add>Add</button><button class="icon-btn" type="button" data-x aria-label="Dismiss">${ui.icon('x')}</button>`;
    document.body.appendChild(el);
    const close = () => { el.classList.remove('is-open'); store.set('a2hs', 1); setTimeout(() => el.remove(), 500); };
    el.querySelector('[data-add]').addEventListener('click', () => { ui.toast('Added to home screen (demo)', { type: 'success' }); close(); });
    el.querySelector('[data-x]').addEventListener('click', close);
    setTimeout(() => el.classList.add('is-open'), reduce ? 4000 : 5200);
  }

  /** The travellers popover is a bottom sheet on phones — give it a backdrop that closes it. */
  function paxSheet() {
    const pop = document.querySelector('[data-pax-pop]'), toggle = document.querySelector('[data-pax-toggle]');
    if (!pop || !toggle) return;
    let bd = null;
    new MutationObserver(() => {
      const open = !pop.hidden && mq.matches;
      if (open && !bd) { bd = document.createElement('div'); bd.className = 'pax-backdrop'; bd.addEventListener('click', () => toggle.click()); document.body.appendChild(bd); }
      else if (!open && bd) { bd.remove(); bd = null; }
    }).observe(pop, { attributes: true, attributeFilter: ['hidden'] });
  }

  /** Grids that should swipe sideways on phones. */
  function snap() {
    document.querySelectorAll('[data-snap], .why__grid .why-card, .tag-grid').forEach((el) => {
      const row = el.matches('.why-card') ? el.parentElement : el;
      row.classList.add('snap-row');
    });
  }

  function init() {
    tabbar();
    back();
    if (mq.matches) a2hs();
    paxSheet();
    snap();
  }
  TCV.appShell = { init };
  init();
})(window.TCV);
