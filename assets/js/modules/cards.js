/**
 * cards.js — JSON → card HTML using the /components templates (one source of markup).
 *   await TCV.cards.render(el, 'package', rows)   // 'package' | 'destination' | 'review' | 'hotel' | 'kpi'
 * Wishlist hearts ([data-wishlist]) persist to tcv_wishlist.
 */
(function (TCV) {
  'use strict';
  const { fmt } = TCV;
  const e = fmt.escape;
  const icon = (n, c = '') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
  const page = (p) => TCV.paths.url(p);

  const mappers = {
    package: (p) => ({
      id: p.id, image: p.image, alt: `${p.title} — ${p.destination}`, title: e(p.title), destination: e(p.destination),
      duration: `${p.nights}N / ${p.days}D`, rating: p.rating, reviews: fmt.num(p.reviewCount), cities: e(p.cities.join(' · ')),
      price: fmt.inr(p.priceFrom), mrp: p.originalPrice > p.priceFrom ? fmt.inr(p.originalPrice) : '', basis: 'per person',
      href: page(`b2c/package.html?id=${p.slug}`),
      fav: (TCV.store.get('wishlist', []) || []).includes(p.id),
      badges: [p.tags.includes('FD') ? '<span class="badge badge--gold">Fixed Departure</span>' : '', p.originalPrice > p.priceFrom ? `<span class="badge badge--solid">Save ${fmt.inr(p.originalPrice - p.priceFrom)}</span>` : ''].join(''),
    }),
    destination: (d) => ({ id: d.id, tile: d.tile, alt: `${d.name} — ${d.tagline}`, name: e(d.name), tagline: e(d.tagline), price: fmt.inr(d.startingPrice), href: page(`b2c/destination.html?id=${d.slug}`) }),
    review: (r) => ({
      author: e(r.author), avatar: r.avatar, tripType: e(r.tripType), date: fmt.date(r.dateOffset), rating: r.rating, text: e(r.text),
      stars: Array.from({ length: 5 }, (_, i) => icon('star', i < r.rating ? '' : 'is-empty')).join(''),
    }),
    hotel: (h) => ({
      id: h.id, image: h.image, alt: h.name, name: e(h.name), city: e(h.city),
      stars: h.stars, starsLabel: `${h.stars}★`, rating: h.rating, reviews: fmt.num(h.reviewCount),
      amenities: e((h.amenities || []).slice(0, 3).join(' · ')),
      amenityChips: (h.amenities || []).slice(0, 3).map((a) => `<li>${e(a)}</li>`).join(''),
      price: fmt.inr(h.priceFrom), href: page(`b2c/hotel.html?id=${h.slug}`),
    }),
    kpi: (k) => ({ ...k, iconClass: k.tone ? 'kpi__icon--' + k.tone : '', trendDir: k.dir || (k.trend?.startsWith('-') ? 'down' : 'up'), trendHidden: k.trend || k.trendLabel ? '' : ' hidden', display: (k.prefix || '') + fmt.num(k.value) + (k.suffix || '') }),
  };
  const templates = { package: 'package-card', destination: 'destination-tile', review: 'review-card', hotel: 'hotel-card', kpi: 'kpi-card' };

  async function html(type, rows) {
    const tpl = await TCV.include.partial(templates[type]);
    return rows.map((r) => TCV.include.render(tpl, { root: TCV.paths.root, ...mappers[type](r) })).join('');
  }
  async function render(el, type, rows) {
    el.innerHTML = await html(type, rows);
    el.removeAttribute('aria-busy');
    TCV.motion?.refresh(el);
  }

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-wishlist]');
    if (!b) return;
    ev.preventDefault();
    const on = TCV.store.toggleIn('wishlist', b.dataset.wishlist);
    b.setAttribute('aria-pressed', on);
    if (window.gsap && !TCV.motion?.reduced) gsap.fromTo(b, { scale: 0.7 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    TCV.ui.toast(on ? 'Saved to your wishlist.' : 'Removed from wishlist.', { type: on ? 'success' : 'info' });
  });

  TCV.cards = { html, render, mappers };
})(window.TCV);
