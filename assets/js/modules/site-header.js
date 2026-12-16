/**
 * site-header.js — B2C chrome: sticky/transparent header, data-driven mega menus,
 * search overlay (press "/"), mobile drawer nav, wishlist count, guest/user state.
 * Data: destinations, tags, packages, hotels  (API: GET /api/v1/menu could replace these later)
 */
(function (TCV) {
  'use strict';
  const { fmt, ui } = TCV;
  const icon = (n, c = '') => ui.icon(n, c);
  const url = (p) => TCV.paths.url(p);
  const img = (base, w = 400) => `${url(base)}-${w}.webp`;
  const e = fmt.escape;
  const reduced = () => TCV.motion?.reduced || !window.gsap;

  const REGIONS = {
    India: ['North India', 'South India', 'West India', 'East & North-East India', 'Islands'],
    International: ['Southeast Asia', 'Middle East', 'South Asia', 'Europe'],
  };
  const HOTEL_CITIES = [['Goa', 'Beach resorts & villas'], ['Dubai', 'City & Marina hotels'], ['Bali', 'Private pool villas'], ['Jaipur', 'Heritage havelis'], ['Manali', 'Mountain-view stays'], ['Maldives', 'Water villas']];
  const ROUTES = [['Mumbai', 'Dubai', 'BOM', 'DXB', 14850], ['Delhi', 'Bali', 'DEL', 'DPS', 27300], ['Mumbai', 'Bangkok', 'BOM', 'BKK', 13990], ['Ahmedabad', 'Singapore', 'AMD', 'SIN', 18450], ['Delhi', 'Srinagar', 'DEL', 'SXR', 5640], ['Bengaluru', 'Goa', 'BLR', 'GOX', 3420]];

  /* ---------------- Mega menu markup ---------------- */
  function megaDestinations(dest) {
    const col = (title, regions) => `<div class="mega__col" data-mega-anim><p class="mega__heading">${title}</p>${regions.map((r) => {
      const list = dest.filter((d) => d.region === r);
      return list.length ? `<p class="mega__sub">${r}</p><ul role="list">${list.map((d) => `<li><a class="mega__link" href="${url('b2c/destination.html?id=' + d.slug)}">${e(d.name)}<span>from ${fmt.inr(d.startingPrice)}</span></a></li>`).join('')}</ul>` : '';
    }).join('')}</div>`;
    const featured = dest.filter((d) => d.featured).slice(0, 3);
    return `${col('India', REGIONS.India)}${col('International', REGIONS.International)}
      <div class="mega__tiles" data-mega-anim>${featured.map((d) => `<a class="mega-tile" href="${url('b2c/destination.html?id=' + d.slug)}"><img src="${img(d.image)}" width="400" height="300" alt="" loading="lazy"><span class="mega-tile__label"><strong>${e(d.name)}</strong>${e(d.tagline)}</span></a>`).join('')}
      <a class="mega__all" href="${url('b2c/destinations.html')}">All ${dest.length} destinations ${icon('arrow-right', 'icon--sm')}</a></div>`;
  }

  function megaPackages(tags, dest, pkgs) {
    const fd = pkgs.find((p) => p.tags.includes('FD') && p.departures.some((d) => d.seatsLeft > 0));
    const next = fd?.departures.find((d) => d.seatsLeft > 0);
    const popular = dest.filter((d) => d.featured).slice(0, 6);
    return `<div class="mega__col" data-mega-anim><p class="mega__heading">By theme</p><ul role="list" class="mega__tags">${tags.map((t) => `<li><a class="mega__tag" href="${url('b2c/packages.html?tag=' + t.code)}">${icon(t.icon)}<span>${e(t.name)}<small>${pkgs.filter((p) => p.tags.includes(t.code)).length} packages</small></span></a></li>`).join('')}</ul></div>
      <div class="mega__col mega__col--wide" data-mega-anim><p class="mega__heading">By destination</p><div class="mega__dest-grid">${popular.map((d) => `<a class="mega-mini" href="${url('b2c/packages.html?destination=' + d.slug)}"><img src="${img(d.image)}" width="400" height="300" alt="" loading="lazy"><span><strong>${e(d.name)}</strong>${pkgs.filter((p) => p.destinationId === d.id).length || 1} packages</span></a>`).join('')}</div>
      <a class="mega__all" href="${url('b2c/packages.html')}">Browse all ${pkgs.length} packages ${icon('arrow-right', 'icon--sm')}</a></div>
      ${fd ? `<a class="mega-promo" data-mega-anim href="${url('b2c/package.html?id=' + fd.slug)}"><img src="${img(fd.image)}" width="400" height="300" alt="" loading="lazy"><span class="badge badge--gold">Fixed Departure · ${fmt.date(next.dateOffset, { short: true })}</span><strong>${e(fd.title)}</strong><span>${fd.nights}N/${fd.days}D · only ${next.seatsLeft} seats left</span><span class="mega-promo__price">${fmt.inr(fd.priceFrom)} <small>per person</small></span></a>` : ''}`;
  }

  function megaHotels(hotels) {
    return `<div class="mega__col" data-mega-anim><p class="mega__heading">Popular hotel destinations</p><ul role="list" class="mega__list2">${HOTEL_CITIES.map(([c, s]) => `<li><a class="mega__link" href="${url('b2c/hotels.html?city=' + encodeURIComponent(c))}">${icon('hotel', 'icon--sm')}${c}<span>${s}</span></a></li>`).join('')}</ul></div>
      <div class="mega__col" data-mega-anim><p class="mega__heading">Guest favourites</p>${hotels.slice(0, 3).map((h) => `<a class="mega-row" href="${url('b2c/hotel.html?id=' + h.slug)}"><img src="${img(h.image)}" width="96" height="72" alt="" loading="lazy"><span><strong>${e(h.name)}</strong>${e(h.city)} · ${h.stars}★ · from ${fmt.inr(h.priceFrom)}</span></a>`).join('')}</div>`;
  }

  function megaFlights() {
    return `<div class="mega__col" data-mega-anim><p class="mega__heading">Popular routes this month</p><ul role="list" class="mega__routes">${ROUTES.map(([a, b, ac, bc, fare]) => `<li><a class="mega-route" href="${url(`b2c/flights.html?from=${ac}&to=${bc}`)}"><span><strong>${ac}</strong>${a}</span>${icon('plane', 'icon--sm')}<span><strong>${bc}</strong>${b}</span><span class="mega-route__fare">from ${fmt.inr(fare)}</span></a></li>`).join('')}</ul></div>
      <div class="mega__col mega__note" data-mega-anim>${icon('shield-check', 'icon--lg')}<p><strong>Fare re-check before you pay</strong>We confirm the live fare with the airline before payment, so there are no surprises at the airport.</p><a class="btn btn--sm btn--outline" href="${url('b2c/flights.html')}">Search flights</a></div>`;
  }

  /* ---------------- Mega menu behaviour ---------------- */
  function initMega(header) {
    const items = [...header.querySelectorAll('[data-mega-item]')];
    let openItem = null, timer;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const open = (item) => {
      if (openItem === item) return;
      close();
      openItem = item;
      const link = item.querySelector('.site-nav__link'), panel = item.querySelector('.mega');
      item.classList.add('is-open');
      header.classList.add('has-mega');
      link.setAttribute('aria-expanded', 'true');
      if (!reduced()) {
        gsap.fromTo(panel, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' });
        gsap.fromTo(panel.querySelectorAll('[data-mega-anim], [data-mega-anim] li, .mega-tile, .mega-mini'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.025, ease: 'power2.out', delay: 0.05 });
      }
    };
    const close = () => {
      if (!openItem) return;
      const item = openItem;
      openItem = null;
      item.classList.remove('is-open');
      header.classList.remove('has-mega');
      item.querySelector('.site-nav__link').setAttribute('aria-expanded', 'false');
      if (!reduced()) gsap.set(item.querySelector('.mega'), { clearProps: 'all' });
    };

    items.forEach((item) => {
      const link = item.querySelector('.site-nav__link');
      if (fine) {
        item.addEventListener('pointerenter', () => { clearTimeout(timer); timer = setTimeout(() => open(item), openItem ? 0 : 90); });
        item.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(close, 160); });
      }
      link.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowDown' || ev.key === ' ') { ev.preventDefault(); open(item); item.querySelector('.mega a')?.focus(); }
      });
      item.addEventListener('focusout', (ev) => { if (!item.contains(ev.relatedTarget)) close(); });
      // touch / non-hover: first tap opens, second tap follows the link
      link.addEventListener('click', (ev) => { if (!fine && openItem !== item) { ev.preventDefault(); open(item); } });
    });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && openItem) { const l = openItem.querySelector('.site-nav__link'); close(); l.focus(); } });
    document.addEventListener('click', (ev) => { if (openItem && !openItem.contains(ev.target)) close(); });
    window.addEventListener('scroll', () => { if (openItem && !fine) close(); }, { passive: true });
  }

  /* ---------------- Sticky / transparent — show only on scroll-up ---------------- */
  function initSticky(header) {
    const transparent = document.body.dataset.header === 'transparent';
    if (transparent) document.body.classList.add('has-transparent-header');

    let lastY = window.scrollY || 0;
    let ticking = false;
    const DELTA = 8;   // ignore tiny jitter
    const HIDE_AFTER = 96; // keep header while near the top

    const paint = () => {
      ticking = false;
      const y = window.scrollY || 0;
      const goingDown = y > lastY + DELTA;
      const goingUp = y < lastY - DELTA;

      header.classList.toggle('is-scrolled', y > 40);
      header.classList.toggle('is-transparent', transparent && y <= 40);

      // Always visible at top, with mega open, or while scrolling up.
      // Hide only when the user scrolls down past HIDE_AFTER.
      if (header.classList.contains('has-mega') || y <= HIDE_AFTER) {
        header.classList.remove('is-hidden');
      } else if (goingDown) {
        header.classList.add('is-hidden');
      } else if (goingUp) {
        header.classList.remove('is-hidden');
      }

      lastY = y;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(paint);
    };

    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    // Lenis drives smooth scroll — also listen so direction updates stay in sync
    const bindLenis = () => {
      const lenis = TCV.motion?.lenis;
      if (lenis && !lenis.__tcvHeaderBound) {
        lenis.__tcvHeaderBound = true;
        lenis.on('scroll', onScroll);
      }
    };
    bindLenis();
    // motion.init may run just after this — retry once on next frame
    requestAnimationFrame(bindLenis);
  }

  /* ---------------- Search overlay ---------------- */
  function initSearch(data) {
    const ov = document.getElementById('site-search');
    if (!ov) return;
    const input = ov.querySelector('[data-search-input]');
    const results = ov.querySelector('[data-search-results]');
    const popular = ov.querySelector('[data-search-popular]');
    let release = null;
    const POPULAR = [
      ['Bali honeymoon', 'heart'],
      ['Kashmir', 'mountain'],
      ['Dubai family', 'users'],
      ['Fixed departure', 'calendar'],
      ['Europe', 'globe'],
      ['Weekend getaways', 'plane'],
    ];
    const typeClass = (t) => (t === 'Package' ? 'search-hit__type--package' : t === 'Theme' ? 'search-hit__type--theme' : '');
    const idle = () => {
      results.innerHTML = `<p class="search-overlay__hint">${icon('compass', 'icon--sm')} Start typing a destination, package or mood — or pick a popular search above.</p>`;
    };
    popular.innerHTML = `<p class="search-overlay__popular-label">Popular searches</p><div class="search-overlay__chips">${POPULAR.map(([p, ico]) => `<button class="search-overlay__chip" type="button" data-q="${e(p)}">${icon(ico)}${e(p)}</button>`).join('')}</div>`;

    const index = [
      ...data.dest.map((d) => ({ type: 'Destination', title: d.name, sub: `${d.country} · from ${fmt.inr(d.startingPrice)}`, img: d.image, href: 'b2c/destination.html?id=' + d.slug, text: `${d.name} ${d.country} ${d.region} ${d.tagline}` })),
      ...data.pkgs.map((p) => ({ type: 'Package', title: p.title, sub: `${p.nights}N/${p.days}D · ${fmt.inr(p.priceFrom)}`, img: p.image, href: 'b2c/package.html?id=' + p.slug, text: `${p.title} ${p.destination} ${p.cities.join(' ')} ${p.tags.join(' ')} ${p.tags.map((t) => data.tags.find((x) => x.code === t)?.name).join(' ')}` })),
      ...data.tags.map((t) => ({ type: 'Theme', title: t.name, sub: t.description, icon: t.icon, href: 'b2c/packages.html?tag=' + t.code, text: `${t.name} ${t.code} ${t.description}` })),
    ];
    const hitHtml = (h) => `<li><a class="search-hit" href="${url(h.href)}"><span class="search-hit__media">${h.img ? `<img src="${img(h.img)}" width="72" height="56" alt="" loading="lazy">` : `<span class="search-hit__icon">${icon(h.icon)}</span>`}</span><span class="search-hit__body"><strong>${e(h.title)}</strong><small>${e(h.sub)}</small></span><span class="search-hit__type ${typeClass(h.type)}">${h.type}</span></a></li>`;
    const run = (q) => {
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) { idle(); return; }
      const hits = index.filter((r) => words.every((w) => r.text.toLowerCase().includes(w))).slice(0, 8);
      results.innerHTML = hits.length
        ? `<ul role="list">${hits.map(hitHtml).join('')}</ul>`
        : `<div class="search-overlay__empty"><div class="empty__icon">${icon('compass', 'icon--lg')}</div><h3>No matches for “${e(q)}”</h3><p>Tell us where you want to go — our experts will craft it for you.</p><a class="btn btn--accent btn--sm" href="${url('b2c/enquiry.html')}">Send a custom enquiry</a></div>`;
    };
    idle();
    input.addEventListener('input', () => run(input.value));
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); results.querySelector('a')?.focus(); }
      if (ev.key === 'Enter') { const first = results.querySelector('a'); if (first) first.click(); }
    });
    results.addEventListener('keydown', (ev) => {
      const links = [...results.querySelectorAll('a')], i = links.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); links[i + 1]?.focus(); }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); (links[i - 1] || input).focus(); }
    });
    popular.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-q]');
      if (!b) return;
      input.value = b.dataset.q;
      run(b.dataset.q);
      input.focus();
    });

    const openS = () => {
      ov.hidden = false;
      ui.lockScroll(true);
      requestAnimationFrame(() => ov.classList.add('is-open'));
      release = ui.trap(ov, closeS);
      setTimeout(() => input.focus(), 80);
      if (!reduced()) gsap.fromTo(ov.querySelectorAll('.search-overlay__chip'), { y: 10, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.03, duration: 0.4, delay: 0.12, ease: 'power3.out' });
    };
    const closeS = () => {
      ov.classList.remove('is-open');
      ui.lockScroll(false);
      release?.(); release = null;
      setTimeout(() => { ov.hidden = true; input.value = ''; idle(); }, 320);
    };
    document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', openS));
    ov.querySelectorAll('[data-search-close]').forEach((b) => b.addEventListener('click', closeS));
    document.addEventListener('keydown', (ev) => {
      if (ev.key === '/' && ov.hidden && !/input|textarea|select/i.test(document.activeElement.tagName)) { ev.preventDefault(); openS(); }
    });
    TCV.openSearch = openS;
  }

  /* ---------------- Mobile drawer nav ---------------- */
  function drawerNav(data) {
    const nav = document.querySelector('[data-drawer-nav]');
    if (!nav) return;
    const sec = (id, title, ico, body) => `<div class="accordion__item"><h2><button class="accordion__trigger" type="button" aria-expanded="false" aria-controls="dn-${id}"><span class="cluster">${icon(ico)}${title}</span>${icon('chevron-down')}</button></h2><div class="accordion__panel" id="dn-${id}" role="region"><div class="accordion__inner"><ul role="list" class="drawer-list">${body}</ul></div></div></div>`;
    const li = (href, label, extra = '') => `<li><a href="${url(href)}">${label}${extra ? `<span>${extra}</span>` : ''}</a></li>`;
    nav.innerHTML = sec('dest', 'Destinations', 'map-pin', data.dest.map((d) => li('b2c/destination.html?id=' + d.slug, e(d.name), fmt.inr(d.startingPrice))).join('') + li('b2c/destinations.html', '<strong>All destinations</strong>'))
      + sec('pkg', 'Packages', 'package', data.tags.map((t) => li('b2c/packages.html?tag=' + t.code, e(t.name))).join('') + li('b2c/packages.html', '<strong>All packages</strong>'))
      + sec('htl', 'Hotels', 'hotel', HOTEL_CITIES.map(([c]) => li('b2c/hotels.html?city=' + encodeURIComponent(c), c)).join(''))
      + sec('flt', 'Flights', 'plane', ROUTES.map(([a, b, ac, bc, f]) => li(`b2c/flights.html?from=${ac}&to=${bc}`, `${a} → ${b}`, fmt.inr(f))).join(''));
    ui.bind(nav.parentElement);
  }

  /* ---------------- Session + wishlist ---------------- */
  function paintState() {
    const s = TCV.auth?.session('b2c');
    document.querySelectorAll('[data-guest-only]').forEach((el) => (el.hidden = !!s));
    document.querySelectorAll('[data-user-only]').forEach((el) => (el.hidden = !s));
    const n = (TCV.store.get('wishlist', []) || []).length;
    document.querySelectorAll('[data-wishlist-count]').forEach((el) => { el.hidden = !n; el.textContent = n; });
  }

  TCV.siteHeader = {
    async init() {
      const header = document.querySelector('[data-site-header]');
      if (!header) return;
      initSticky(header);
      paintState();
      TCV.store.on('wishlist', paintState);
      TCV.store.on('session', paintState);
      const [dest, tags, pkgs, hotels] = (await Promise.all(['destinations', 'tags', 'packages', 'hotels'].map((n) => TCV.api.get(n, {}, { delay: false })))).map((r) => r.data);
      const fill = (key, html) => { const b = header.querySelector(`[data-mega="${key}"] [data-mega-body]`); if (b) b.innerHTML = html; };
      fill('destinations', megaDestinations(dest));
      fill('packages', megaPackages(tags, dest, pkgs));
      fill('hotels', megaHotels(hotels));
      fill('flights', megaFlights());
      initMega(header);
      initSearch({ dest, tags, pkgs });
      drawerNav({ dest, tags });
    },
  };
  TCV.ready(() => TCV.siteHeader.init());
})(window.TCV);

/* Newsletter (footer + home band). API: POST /api/v1/newsletter */
document.addEventListener('tcv:submit', async (ev) => {
  const form = ev.target;
  if (!form.matches('[data-newsletter]')) return;
  const btn = form.querySelector('[type="submit"]');
  await TCV.ui.busy(btn, () => TCV.api.create('subscribers', { id: 'NL-' + Date.now().toString().slice(-6), email: ev.detail.data.email, source: TCV.paths.current() }));
  form.reset();
  TCV.ui.toast('You’re on the list! Look out for our next travel letter.', { type: 'success', title: 'Subscribed' });
});

/* Footer route plane — rides the SVG path via getPointAtLength (CSS offset-path drifts off the dashed line). */
(function footerPlane() {
  const DURATION = 16000;
  let raf = 0;
  const place = (plane, path, t) => {
    const len = path.getTotalLength();
    const d = Math.max(0, Math.min(1, t)) * len;
    const p = path.getPointAtLength(d);
    const look = path.getPointAtLength(Math.min(len, d + Math.max(1, len * 0.002)));
    const angle = Math.atan2(look.y - p.y, look.x - p.x) * (180 / Math.PI);
    plane.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${angle})`);
  };
  const start = () => {
    const path = document.getElementById('footer-route');
    const plane = document.querySelector('.site-footer__plane');
    if (!path || !plane) return;
    cancelAnimationFrame(raf);
    if (TCV.motion?.reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(plane, path, 0.45);
      return;
    }
    const t0 = performance.now();
    const tick = (now) => {
      place(plane, path, ((now - t0) % DURATION) / DURATION);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  TCV.ready(start);
})();
