/**
 * ui.js — accessible UI primitives, auto-initialised from data attributes.
 *   Toast:     TCV.ui.toast('Saved', { type:'success', title:'Done' })   ·  <button data-toast="Exported (demo)">
 *   Modal:     <button data-modal-open="id">  ·  <div class="modal" id="id"> … [data-modal-close]
 *              TCV.ui.confirm({ title, message, confirmText, danger }) → Promise<boolean>
 *   Drawer:    <button data-drawer-open="id">  ·  <aside class="drawer" id="id">
 *   Tabs:      <div class="tabs" data-tabs> [role=tablist] [role=tab][aria-controls] [role=tabpanel]
 *   Accordion: <div class="accordion" data-accordion> .accordion__trigger + .accordion__panel
 *   Dropdown:  <div class="dropdown" data-dropdown> [data-dropdown-toggle] .dropdown__menu
 *   Tooltip:   [data-tooltip="text"]
 *   Forms:     <form data-validate> — inline errors; emits "tcv:submit" with detail { data, form }
 */
(function (TCV) {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  /* ---------- Toast ---------- */
  function toast(message, { type = 'info', title = '', timeout = 3800, html = false } = {}) {
    let region = $('.toast-region');
    if (!region) {
      region = document.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const icons = { success: 'circle-check', error: 'circle-x', warning: 'triangle-alert', info: 'info' };
    const t = document.createElement('div');
    t.className = `toast toast--${type}`;
    t.innerHTML = `${icon(icons[type] || 'info')}<div>${title ? `<div class="toast__title">${TCV.fmt.escape(title)}</div>` : ''}<div class="toast__msg">${html ? message : TCV.fmt.escape(message)}</div></div>
      <button class="toast__close" type="button" aria-label="Dismiss">${icon('x', 'icon--sm')}</button>`;
    const close = () => { t.classList.add('is-leaving'); setTimeout(() => t.remove(), 260); };
    t.querySelector('.toast__close').addEventListener('click', close);
    region.appendChild(t);
    if (timeout) setTimeout(close, timeout);
    return close;
  }

  /* ---------- Focus trap shared by modal + drawer ---------- */
  const stack = [];
  function trap(container, onClose) {
    const prev = document.activeElement;
    const keyHandler = (e) => {
      if (stack[stack.length - 1]?.container !== container) return;
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const f = $$(FOCUSABLE, container).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keyHandler);
    stack.push({ container });
    setTimeout(() => ($(FOCUSABLE.replace(/,/g, ':not(.modal__close),'), container) || container).focus(), 60);
    return () => { document.removeEventListener('keydown', keyHandler); stack.pop(); prev?.focus?.(); };
  }

  function overlay(cls = '') {
    const o = document.createElement('div');
    o.className = `overlay ${cls}`;
    document.body.appendChild(o);
    requestAnimationFrame(() => o.classList.add('is-open'));
    return o;
  }
  const lockScroll = (on) => { document.documentElement.classList.toggle('no-scroll', on); TCV.motion?.lenis?.[on ? 'stop' : 'start']?.(); };

  /* ---------- Modal ---------- */
  const open = new Map();
  function openModal(idOrEl) {
    const m = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
    if (!m || open.has(m)) return;
    const o = overlay();
    const close = () => closeModal(m);
    o.addEventListener('click', close);
    m.addEventListener('click', (e) => { if (e.target === m) close(); });
    m.setAttribute('role', m.getAttribute('role') || 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.classList.add('is-open');
    lockScroll(true);
    open.set(m, { o, release: trap(m, close) });
    m.dispatchEvent(new CustomEvent('tcv:open'));
  }
  function closeModal(idOrEl) {
    const m = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
    const st = open.get(m);
    if (!st) return;
    m.classList.remove('is-open');
    st.o.classList.remove('is-open');
    setTimeout(() => st.o.remove(), 400);
    st.release();
    open.delete(m);
    if (!open.size) lockScroll(false);
    m.dispatchEvent(new CustomEvent('tcv:close'));
    if (m.dataset.ephemeral) setTimeout(() => m.remove(), 400);
  }

  /** Build a modal on the fly. Returns the element. */
  function modal({ title = '', body = '', foot = '', size = '', id = 'm' + Date.now() } = {}) {
    const m = document.createElement('div');
    m.className = `modal ${size ? 'modal--' + size : ''}`;
    m.id = id;
    m.dataset.ephemeral = '1';
    m.setAttribute('aria-labelledby', id + '-t');
    m.innerHTML = `<div class="modal__dialog"><div class="modal__head"><h2 class="modal__title" id="${id}-t">${title}</h2>
      <button class="icon-btn modal__close" type="button" data-modal-close aria-label="Close">${icon('x')}</button></div>
      <div class="modal__body">${body}</div>${foot ? `<div class="modal__foot">${foot}</div>` : ''}</div>`;
    document.body.appendChild(m);
    bind(m);
    openModal(m);
    return m;
  }

  function confirm({ title = 'Are you sure?', message = '', confirmText = 'Confirm', cancelText = 'Cancel', danger = false } = {}) {
    return new Promise((resolve) => {
      let result = false;
      const m = modal({
        title, size: 'sm',
        body: `<p class="text-muted">${message}</p>`,
        foot: `<button class="btn btn--ghost" data-modal-close type="button">${cancelText}</button>
               <button class="btn ${danger ? 'btn--danger' : ''}" data-confirm type="button">${confirmText}</button>`,
      });
      m.querySelector('[data-confirm]').addEventListener('click', () => { result = true; closeModal(m); });
      m.addEventListener('tcv:close', () => resolve(result), { once: true });
    });
  }

  /* ---------- Drawer ---------- */
  function openDrawer(id) {
    const d = typeof id === 'string' ? document.getElementById(id) : id;
    if (!d || open.has(d)) return;
    const o = overlay('overlay--drawer');
    const close = () => closeDrawer(d);
    o.addEventListener('click', close);
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.classList.add('is-open');
    lockScroll(true);
    open.set(d, { o, release: trap(d, close) });
  }
  const closeDrawer = (id) => closeModal(id); // same teardown

  /* ---------- Tabs ---------- */
  function initTabs(root) {
    const tabs = $$('[role="tab"]', root).filter((t) => t.closest('[data-tabs]') === root);
    const select = (tab, focus = false) => {
      // Several tabs may share one panel (home Featured destinations). Hide a panel
      // only when none of the selected tabs point at it.
      const shown = new Set();
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        if (on) shown.add(t.getAttribute('aria-controls'));
      });
      const ids = new Set(tabs.map((t) => t.getAttribute('aria-controls')).filter(Boolean));
      ids.forEach((id) => {
        const p = document.getElementById(id);
        if (p) p.hidden = !shown.has(id);
      });
      if (focus) tab.focus();
      root.dispatchEvent(new CustomEvent('tcv:tab', { detail: { tab: tab.dataset.tab || tab.id } }));
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (dir) { e.preventDefault(); select(tabs[(i + dir + tabs.length) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
    const initial = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    if (initial) select(initial);
  }

  /* ---------- Accordion ---------- */
  function initAccordion(root) {
    const single = root.dataset.accordion === 'single';
    $$('.accordion__trigger', root).forEach((btn) => {
      const panel = document.getElementById(btn.getAttribute('aria-controls')) || btn.closest('.accordion__item').querySelector('.accordion__panel');
      const set = (on) => {
        btn.setAttribute('aria-expanded', on);
        panel.style.height = on ? panel.scrollHeight + 'px' : panel.scrollHeight + 'px';
        requestAnimationFrame(() => { panel.style.height = on ? panel.scrollHeight + 'px' : '0px'; });
        if (on) panel.addEventListener('transitionend', () => { if (btn.getAttribute('aria-expanded') === 'true') panel.style.height = 'auto'; }, { once: true });
      };
      if (btn.getAttribute('aria-expanded') === 'true') panel.style.height = 'auto';
      btn.addEventListener('click', () => {
        const on = btn.getAttribute('aria-expanded') !== 'true';
        if (single && on) $$('.accordion__trigger[aria-expanded="true"]', root).forEach((o) => o !== btn && o.click());
        set(on);
      });
    });
  }

  /* ---------- Dropdown ---------- */
  function initDropdown(root) {
    const btn = $('[data-dropdown-toggle]', root);
    const items = () => $$('.dropdown__item', root);
    const set = (on) => { root.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', on); };
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', (e) => { e.stopPropagation(); set(!root.classList.contains('is-open')); if (root.classList.contains('is-open')) items()[0]?.focus(); });
    root.addEventListener('keydown', (e) => {
      const list = items(), i = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { set(false); btn.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length]?.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length]?.focus(); }
    });
    document.addEventListener('click', (e) => { if (!root.contains(e.target)) set(false); });
  }

  /* ---------- Tooltip ---------- */
  let tip;
  function showTip(e) {
    const el = e.currentTarget;
    if (!tip) { tip = document.createElement('div'); tip.className = 'tooltip'; tip.setAttribute('role', 'tooltip'); tip.id = 'tcv-tip'; document.body.appendChild(tip); }
    tip.textContent = el.dataset.tooltip;
    el.setAttribute('aria-describedby', 'tcv-tip');
    const r = el.getBoundingClientRect();
    tip.style.left = Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2) + 'px';
    tip.style.top = r.top - tip.offsetHeight - 8 + 'px';
    tip.classList.add('is-visible');
  }
  const hideTip = () => tip?.classList.remove('is-visible');

  /* ---------- Form validation ---------- */
  const RULES = {
    required: (v, el) => (el.type === 'checkbox' ? el.checked : v.trim() !== '') || 'This field is required.',
    email: (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Enter a valid email address.',
    phone: (v) => !v || /^(\+?91[\s-]?)?[6-9]\d{4}\s?\d{5}$/.test(v.trim()) || 'Enter a valid 10-digit Indian mobile number.',
    minlength: (v, el) => !v || v.length >= +el.getAttribute('minlength') || `Use at least ${el.getAttribute('minlength')} characters.`,
    match: (v, el) => v === el.form.elements[el.dataset.match]?.value || 'Values do not match.',
    pan: (v) => !v || /^[A-Z]{5}\d{4}[A-Z]$/i.test(v) || 'Enter a valid PAN (e.g. ABCDE1234F).',
    pattern: (v, el) => !v || new RegExp('^(?:' + el.getAttribute('pattern') + ')$').test(v.trim()) || el.dataset.msg || 'Please check this value.',
    strong: (v) => !v || (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v)) || 'Use 8+ characters with letters and at least one number.',
    future: (v) => !v || new Date(v) > new Date() || 'Choose a future date.',
    past: (v) => !v || new Date(v) < new Date() || 'Choose a past date.',
    gst: (v) => !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(v) || 'Enter a valid 15-character GSTIN.',
  };
  function validateField(el) {
    const field = el.closest('.field');
    const v = el.value || '';
    let msg = true;
    const checks = [];
    if (el.required) checks.push('required');
    if (el.type === 'email') checks.push('email');
    if (el.type === 'tel') checks.push('phone');
    if (el.hasAttribute('minlength')) checks.push('minlength');
    if (el.hasAttribute('pattern')) checks.push('pattern');
    if (el.dataset.match) checks.push('match');
    if (el.dataset.rule) checks.push(...el.dataset.rule.split(' '));
    for (const c of checks) { msg = RULES[c] ? RULES[c](v, el) : true; if (msg !== true) { if (c === 'required' && el.dataset.msg) msg = el.dataset.msg; break; } }
    const ok = msg === true;
    el.setAttribute('aria-invalid', !ok);
    if (field) {
      field.classList.toggle('is-invalid', !ok);
      let err = $('.field__error', field);
      if (!err) { err = document.createElement('div'); err.className = 'field__error'; err.id = (el.id || el.name) + '-err'; field.appendChild(err); }
      err.innerHTML = ok ? '' : icon('circle-alert', 'icon--sm') + msg;
      if (!ok) el.setAttribute('aria-describedby', err.id);
    }
    return ok;
  }
  function initForm(form) {
    form.noValidate = true;
    const fields = () => $$('input,select,textarea', form).filter((el) => el.type !== 'hidden' && !el.disabled);
    fields().forEach((el) => {
      el.addEventListener('blur', () => validateField(el));
      el.addEventListener('input', () => el.closest('.field')?.classList.contains('is-invalid') && validateField(el));
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = fields().filter((el) => !validateField(el));
      if (bad.length) { bad[0].focus(); toast('Please fix the highlighted fields.', { type: 'error' }); return; }
      const data = Object.fromEntries(new FormData(form).entries());
      form.dispatchEvent(new CustomEvent('tcv:submit', { detail: { data, form } }));
    });
  }
  /** Show a spinner on a button while an async fn runs. */
  async function busy(btn, fn) {
    btn?.classList.add('is-loading');
    btn?.setAttribute('aria-busy', 'true');
    try { return await fn(); } finally { btn?.classList.remove('is-loading'); btn?.removeAttribute('aria-busy'); }
  }

  /* ---------- Pagination + skeleton helpers ---------- */
  function pagination(el, { page, pages }, onPage) {
    if (pages <= 1) { el.innerHTML = ''; return; }
    const nums = [];
    for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
    el.innerHTML = `<nav class="pagination" aria-label="Pagination">
      <button class="pagination__btn" type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous page">${icon('chevron-left', 'icon--sm')}</button>
      ${nums.map((n) => (n === '…' ? '<span class="pagination__btn" aria-hidden="true">…</span>' : `<button class="pagination__btn" type="button" data-page="${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`)).join('')}
      <button class="pagination__btn" type="button" data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Next page">${icon('chevron-right', 'icon--sm')}</button></nav>`;
    $$('[data-page]', el).forEach((b) => b.addEventListener('click', () => onPage(+b.dataset.page)));
  }
  function skeleton(el, count = 3, type = 'card') {
    const card = '<div class="card"><div class="skeleton skeleton--media" style="border-radius:0"></div><div class="card__body"><div class="skeleton skeleton--title"></div><div class="skeleton skeleton--text"></div><div class="skeleton skeleton--text" style="width:70%"></div></div></div>';
    const row = '<div class="cluster" style="padding:12px 0"><div class="skeleton skeleton--circle" style="width:40px;height:40px"></div><div style="flex:1"><div class="skeleton skeleton--text" style="width:40%"></div><div class="skeleton skeleton--text" style="width:70%"></div></div></div>';
    el.setAttribute('aria-busy', 'true');
    el.innerHTML = Array(count).fill(type === 'row' ? row : card).join('');
  }

  /* ---------- Bind everything inside a scope ---------- */
  function bind(scope = document) {
    $$('[data-modal-open]', scope).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openModal(b.dataset.modalOpen); }));
    $$('[data-modal-close]', scope).forEach((b) => b.addEventListener('click', () => closeModal(b.closest('.modal, .drawer'))));
    $$('[data-drawer-open]', scope).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openDrawer(b.dataset.drawerOpen); }));
    $$('[data-drawer-close]', scope).forEach((b) => b.addEventListener('click', () => closeDrawer(b.closest('.drawer'))));
    $$('[data-tabs]', scope).forEach(initTabs);
    $$('[data-accordion]', scope).forEach(initAccordion);
    $$('[data-dropdown]', scope).forEach(initDropdown);
    $$('[data-tooltip]', scope).forEach((el) => { el.addEventListener('mouseenter', showTip); el.addEventListener('focus', showTip); el.addEventListener('mouseleave', hideTip); el.addEventListener('blur', hideTip); });
    $$('form[data-validate]', scope).forEach(initForm);
    $$('[data-toast]', scope).forEach((b) => b.addEventListener('click', () => toast(b.dataset.toast, { type: b.dataset.toastType || 'success' })));
    $$('[data-stepper]', scope).forEach((w) => {
      const out = $('output', w), min = +(w.dataset.min ?? 0), max = +(w.dataset.max ?? 99);
      const input = $('input[type="hidden"]', w);
      const set = (n) => { n = Math.min(max, Math.max(min, n)); out.textContent = n; if (input) input.value = n; w.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: n })); };
      $$('button', w).forEach((b) => b.addEventListener('click', () => set(+out.textContent + (+b.dataset.step || 0))));
    });
    $$('[data-password-toggle]', scope).forEach((b) => b.addEventListener('click', () => {
      const input = b.closest('.input-group').querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', show);
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      b.innerHTML = icon(show ? 'eye-off' : 'eye');
    }));
    $$('[data-reset-demo]', scope).forEach((b) => b.addEventListener('click', async (e) => {
      e.preventDefault();
      if (await confirm({ title: 'Reset demo data?', message: 'This clears logins, wishlist, carts, drafts and every record created during this demo on this browser.', confirmText: 'Reset data', danger: true })) {
        TCV.store.reset();
        toast('Demo data reset. Reloading…', { type: 'success' });
        setTimeout(() => location.reload(), 700);
      }
    }));
    $$('[data-sidebar-toggle]', scope).forEach((b) => b.addEventListener('click', () => {
      const app = b.closest('.app') || $('.app');
      if (!app) return;
      if (window.matchMedia('(max-width: 1023px)').matches) app.classList.toggle('is-nav-open');
      else TCV.store.set('sidebar_collapsed', app.classList.toggle('is-collapsed'));
    }));
    $$('[data-date]', scope).forEach((el) => {
      if (!window.flatpickr || el._flatpickr) return;
      window.flatpickr(el, { dateFormat: 'Y-m-d', altInput: true, altFormat: 'j M Y', minDate: el.dataset.date === 'future' ? 'today' : null, mode: el.dataset.mode || 'single', disableMobile: true });
    });
  }

  function restoreShell() {
    const app = $('.app');
    if (app && TCV.store.get('sidebar_collapsed')) app.classList.add('is-collapsed');
  }

  function demoRibbon() {
    if ($('.demo-ribbon')) return;
    const r = document.createElement('div');
    r.className = 'demo-ribbon';
    r.textContent = 'Demo mode';
    r.setAttribute('aria-hidden', 'true');
    document.body.appendChild(r);
    if (document.body.dataset.app === 'b2c' && !TCV.appShell && !document.querySelector('script[data-app-shell]')) {
      const sh = document.createElement('script');
      sh.src = TCV.paths.url('assets/js/modules/app-shell.js');
      sh.dataset.appShell = '1';
      document.head.appendChild(sh);
    }
    if (document.body.dataset.noGuide !== undefined || $('.demo-guide-btn')) return;
    const g = document.createElement('button');
    g.type = 'button';
    g.className = 'demo-guide-btn';
    g.setAttribute('aria-label', 'Open demo guide');
    g.innerHTML = icon('compass', 'icon--sm') + '<span>Demo guide</span>';
    g.addEventListener('click', () => {
      if (TCV.demoGuide) return TCV.demoGuide.open();
      const sc = document.createElement('script');
      sc.src = TCV.paths.url('assets/js/core/demo-guide.js');
      sc.onload = () => TCV.demoGuide.open();
      document.head.appendChild(sc);
    });
    document.body.appendChild(g);
  }

  TCV.ui = {
    $, $$, icon, toast, modal, confirm, openModal, closeModal, openDrawer, closeDrawer, trap, lockScroll,
    validateField, busy, pagination, skeleton, bind,
    init(scope = document) { bind(scope); restoreShell(); demoRibbon(); },
  };
})(window.TCV);
