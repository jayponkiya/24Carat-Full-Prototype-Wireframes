/**
 * promo.js — promo lightbox driven by content.json → promoLightbox (+ CRM overrides, Phase 8).
 * Frequency: "once-per-session" | "always" | "once". Page match via <body data-nav>.
 * Add ?promo to any URL to force it during a client demo.
 */
TCV.ready(async ({ api, ui, fmt, store, paths }) => {
  const el = document.querySelector('[data-promo]');
  if (!el) return;
  const { data } = await api.get('content', {}, { delay: false });
  const p = { ...data.promoLightbox, ...(store.get('content_overrides')?.promoLightbox || {}) };
  const force = new URLSearchParams(location.search).has('promo');
  const page = document.body.dataset.nav;
  if (!force) {
    if (!p.enabled || (p.pages && !p.pages.includes(page)) || (p.startsOffset ?? 0) > 0 || (p.endsOffset ?? 30) < 0) return;
    if (store.get('promo_dismissed_forever')) return;
    if (p.frequency === 'once-per-session' && store.session.get('promo_seen')) return;
    if (p.frequency === 'once' && store.get('promo_seen_once')) return;
  }
  const icon = ui.icon, e = fmt.escape;
  const end = fmt.toDate(p.endsOffset ?? 30);
  el.hidden = false;
  el.innerHTML = `<div class="modal__dialog">
    <button class="icon-btn promo__close" type="button" data-modal-close aria-label="Close offer">${icon('x')}</button>
    <div class="promo__media"><img src="${paths.url(p.image)}-800.webp" width="800" height="600" alt="" loading="lazy"></div>
    <div class="promo__body">
      <span class="badge badge--gold">${e(p.badge || 'Special offer')}</span>
      <h2 class="h2" id="promo-title">${e(p.title)}</h2>
      <p class="text-muted">${e(p.text)}</p>
      <div class="promo__timer" aria-label="Offer ends ${fmt.date(end)}" data-promo-timer></div>
      ${p.code ? `<p class="text-sm">Use code <strong class="coupon coupon--light">${e(p.code)}</strong> at checkout.</p>` : ''}
      <div class="cluster"><a class="btn btn--accent" href="${paths.url(p.cta.href)}" data-promo-cta>${e(p.cta.label)} ${icon('arrow-right')}</a><button class="btn btn--ghost btn--sm" type="button" data-promo-never>Don’t show again</button></div>
    </div></div>`;
  const timer = el.querySelector('[data-promo-timer]');
  const tick = () => {
    const ms = Math.max(0, end - Date.now());
    const parts = [['days', 864e5], ['hrs', 36e5], ['min', 6e4], ['sec', 1e3]];
    let rest = ms;
    timer.innerHTML = parts.map(([l, u]) => { const v = Math.floor(rest / u); rest -= v * u; return `<div><strong>${String(v).padStart(2, '0')}</strong><span>${l}</span></div>`; }).join('');
  };
  tick();
  const iv = setInterval(tick, 1000);
  ui.bind(el);
  el.querySelector('[data-promo-never]').addEventListener('click', () => { store.set('promo_dismissed_forever', true); ui.closeModal(el); ui.toast('Okay — we won’t show this offer again.'); });
  el.querySelector('[data-promo-cta]').addEventListener('click', () => ui.closeModal(el));
  el.addEventListener('tcv:close', () => clearInterval(iv));
  setTimeout(() => {
    if (document.querySelector('.modal.is-open, .search-overlay.is-open')) return; // never stack on top of another dialog
    store.session.set('promo_seen', true);
    store.set('promo_seen_once', true);
    ui.openModal(el);
  }, force ? 600 : p.delayMs || 2500);
});
