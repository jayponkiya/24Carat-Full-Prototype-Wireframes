/**
 * Home page — hero slider, quick search, destinations, fixed departures, themes, offers,
 * hotels, Google reviews, gallery, enquiry → CRM lead.
 */
TCV.ready(async ({ api, cards, ui, fmt, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const icon = ui.icon;
  const e = fmt.escape;
  const img = (base, w) => `${paths.url(base)}-${w}.webp`;
  const reduced = TCV.motion.reduced || !window.gsap;

  // Skeletons while the (simulated) API responds
  ui.skeleton($('[data-dest-grid]'), 4);
  ui.skeleton($('[data-hotels]'), 3);

  const [contentRes, destRes, tagRes, pkgRes, hotelRes, revRes] = await Promise.all([
    api.get('content'),       // API: GET /api/v1/content/home
    api.get('destinations'),  // API: GET /api/v1/destinations
    api.get('tags'),          // API: GET /api/v1/tags
    api.get('packages'),      // API: GET /api/v1/packages
    api.get('hotels', { sort: 'rating', order: 'desc', perPage: 12 }), // API: GET /api/v1/hotels?sort=-rating&per_page=12
    api.get('reviews'),       // API: GET /api/v1/reviews (Google Places proxy later)
  ]);
  // CRM › Website content edits (Phase 8) override the JSON
  const content = { ...contentRes.data, home: { ...contentRes.data.home, ...(store.get('content_overrides')?.home || {}) } };
  const home = content.home;
  const dest = destRes.data, tags = tagRes.data, pkgs = pkgRes.data;

  $$('[data-cms]').forEach((el) => { if (home[el.dataset.cms]) el.textContent = home[el.dataset.cms]; });
  (home.sectionsHidden || []).forEach((k) => { const sec = $(`section[aria-labelledby="${k}"]`); if (sec) sec.hidden = true; }); // CRM › Website content › Home sections

  /* ---------------- Hero slider ---------------- */
  (function hero() {
    const wrap = $('[data-hero-slides]');
    const slides = (home.slides || []).filter((s, i) => !i || !s.hidden);
    slides.slice(1).forEach((s) => wrap.insertAdjacentHTML('beforeend', `<div class="swiper-slide hero__slide"><img class="hero__img" src="${img(s.image, 1920)}" srcset="${img(s.image, 960)} 960w, ${img(s.image, 1920)} 1920w" sizes="100vw" width="1920" height="1080" alt="${e(s.place)}" loading="lazy" decoding="async"></div>`));
    const DELAY = 6500;
    document.documentElement.style.setProperty('--hero-delay', DELAY + 'ms');
    const dots = $('[data-hero-dots]');
    dots.innerHTML = slides.map((s, i) => `<button class="hero__dot" type="button" aria-label="Show ${e(s.place)}" data-i="${i}"><span></span></button>`).join('');
    const place = $('[data-hero-place]');
    const paint = (i) => {
      const s = slides[i];
      if (!s) return;
      $('[data-hero-place-name]').textContent = s.place;
      $('[data-hero-place-cap]').textContent = `${s.caption} · from ${fmt.inr(s.priceFrom)}`;
      place.href = paths.url('b2c/destination.html?id=' + s.destination);
      $$('.hero__dot', dots).forEach((d, j) => { d.classList.toggle('is-active', j === i); d.classList.toggle('is-done', j < i); d.setAttribute('aria-current', j === i); });
      if (!reduced) {
        gsap.fromTo(place, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' });
        const im = $$('.hero__img')[sw ? sw.activeIndex : 0];
        if (im) gsap.fromTo(im, { scale: 1.14 }, { scale: 1, duration: DELAY / 1000 + 1.5, ease: 'none' });
      }
    };
    let sw = null;
    if (window.Swiper && slides.length > 1) {
      sw = new Swiper('[data-hero-slider]', {
        effect: 'fade', fadeEffect: { crossFade: true }, speed: 1200, allowTouchMove: true,
        autoplay: reduced ? false : { delay: DELAY, disableOnInteraction: false, pauseOnMouseEnter: false },
        a11y: { enabled: true, containerRoleDescriptionMessage: 'carousel', slideRole: 'group' },
        on: { slideChange: (s) => paint(s.activeIndex) },
      });
      dots.addEventListener('click', (ev) => { const d = ev.target.closest('[data-i]'); if (d) sw.slideTo(+d.dataset.i); });
    }
    paint(0);
    if (!reduced) gsap.to('.hero__content', { yPercent: 18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  })();

  /* ---------------- Quick search ---------------- */
  (function quickSearch() {
    const sel = $('[data-qs-dest]');
    const group = (type, label) => `<optgroup label="${label}">${dest.filter((d) => d.type === type).map((d) => `<option value="${d.slug}">${e(d.name)}</option>`).join('')}</optgroup>`;
    sel.insertAdjacentHTML('beforeend', group('domestic', 'India') + group('international', 'International'));
    $('[data-enq-dest]').insertAdjacentHTML('beforeend', dest.map((d) => `<option>${e(d.name)}</option>`).join(''));
    $('[data-qs-cities]').innerHTML = [...new Set(hotelRes.data.map((h) => h.city.split(',').pop().trim()).concat(['Goa', 'Dubai', 'Bali', 'Jaipur', 'Manali', 'Singapore']))].map((c) => `<option value="${e(c)}">`).join('');

    const tagWrap = $('[data-qs-tags]');
    tagWrap.innerHTML = tags.map((t) => `<button class="chip ${t.code === 'FD' ? 'chip--gold' : ''}" type="button" aria-pressed="false" data-tag="${t.code}">${icon(t.icon, 'icon--sm')}${e(t.name)}</button>`).join('');
    tagWrap.addEventListener('click', (ev) => {
      const c = ev.target.closest('[data-tag]');
      if (!c) return;
      const on = c.getAttribute('aria-pressed') !== 'true';
      $$('[data-tag]', tagWrap).forEach((x) => { x.setAttribute('aria-pressed', 'false'); x.classList.remove('is-active'); });
      c.setAttribute('aria-pressed', on); c.classList.toggle('is-active', on);
    });

    // Travellers popover
    const toggle = $('[data-pax-toggle]'), pop = $('[data-pax-pop]');
    const setPop = (open) => { pop.hidden = !open; toggle.setAttribute('aria-expanded', open); if (open) pop.querySelector('button').focus(); };
    const summary = () => {
      const a = +$('[data-pax="adults"] output').textContent, c = +$('[data-pax="children"] output').textContent;
      $('[data-pax-summary]').textContent = fmt.plural(a, 'Adult') + (c ? ', ' + fmt.plural(c, 'Child', 'Children') : '');
    };
    toggle.addEventListener('click', () => setPop(pop.hidden));
    $('[data-pax-done]').addEventListener('click', () => { setPop(false); toggle.focus(); });
    pop.addEventListener('change', summary);
    pop.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { setPop(false); toggle.focus(); } });
    document.addEventListener('click', (ev) => { if (!pop.hidden && !pop.contains(ev.target) && !toggle.contains(ev.target)) setPop(false); });

    // Airports
    const AIRPORTS = [['BOM', 'Mumbai'], ['DEL', 'Delhi'], ['AMD', 'Ahmedabad'], ['BLR', 'Bengaluru'], ['MAA', 'Chennai'], ['HYD', 'Hyderabad'], ['CCU', 'Kolkata'], ['COK', 'Kochi'], ['GOX', 'Goa (Mopa)'], ['SXR', 'Srinagar'], ['IXZ', 'Port Blair'], ['DXB', 'Dubai'], ['DPS', 'Bali (Denpasar)'], ['BKK', 'Bangkok'], ['HKT', 'Phuket'], ['SIN', 'Singapore'], ['KUL', 'Kuala Lumpur'], ['MLE', 'Malé'], ['IST', 'Istanbul'], ['CDG', 'Paris'], ['ZRH', 'Zurich'], ['HAN', 'Hanoi']];
    $$('[data-airports]').forEach((s) => { const v = s.value; s.innerHTML = AIRPORTS.map(([c, n]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${n} (${c})</option>`).join(''); });
    $('[data-swap]').addEventListener('click', () => { const f = $('#qs-from'), t = $('#qs-to'); [f.value, t.value] = [t.value, f.value]; });
    $$('[name="trip"]').forEach((r) => r.addEventListener('change', () => {
      const fp = $('[data-flight-date]')._flatpickr;
      if (!fp) return;
      const ret = r.value === 'return' && r.checked;
      fp.set('mode', ret ? 'range' : 'single');
      fp.clear();
      $('label[for="qs-fdate"]').textContent = ret ? 'Depart – return' : 'Departure';
      if (r.value === 'multi' && r.checked) ui.toast('Multi-city lets you add up to 4 legs on the flight search page.', { title: 'Multi-city' });
    }));

    const qs = (obj) => Object.entries(obj).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    $$('[data-qs]').forEach((form) => form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(form).entries());
      store.set('last_search', { type: form.dataset.qs, ...d, at: Date.now() });
      if (form.dataset.qs === 'packages') {
        const tag = $('[data-tag][aria-pressed="true"]', tagWrap)?.dataset.tag;
        TCV.go('b2c/packages.html?' + qs({ destination: d.destination, tag, date: d.date, adults: d.adults, children: d.children }));
      } else if (form.dataset.qs === 'hotels') {
        if (!d.city) { $('#qs-city').focus(); ui.toast('Enter a city or hotel name to search.', { type: 'warning' }); return; }
        TCV.go('b2c/hotels.html?' + qs({ city: d.city, dates: d.dates, rooms: d.rooms }));
      } else {
        if (d.from === d.to) { ui.toast('Origin and destination can’t be the same airport.', { type: 'error' }); return; }
        if (!d.date) { $('[data-flight-date]')._flatpickr?.open(); ui.toast('Choose your travel date.', { type: 'warning' }); return; }
        TCV.go('b2c/flights.html?' + qs({ from: d.from, to: d.to, date: d.date, trip: d.trip, cabin: d.cabin }));
      }
    }));
  })();

  /* ---------------- Destinations ---------------- */
  async function renderDest(type) {
    const grid = $('[data-dest-grid]');
    const list = dest.filter((d) => d.type === type).sort((a, b) => b.featured - a.featured).slice(0, 6);
    await cards.render(grid, 'destination', list);
    grid.insertAdjacentHTML('beforeend', `<a class="tile tile--all" href="${paths.url('b2c/destinations.html?type=' + type)}"><img src="${img(type === 'domestic' ? 'assets/images/destinations/goa-palm-beach-tile' : 'assets/images/destinations/europe-paris-eiffel-seine-tile', 600)}" width="600" height="800" loading="lazy" decoding="async" alt=""><div class="tile__body"><span class="badge badge--gold">${dest.filter((d) => d.type === type).length} destinations</span><h3 class="tile__title">View all ${type === 'domestic' ? 'India' : 'international'} ${icon('arrow-up-right')}</h3></div></a>`);
    if (!reduced) gsap.from(grid.children, { autoAlpha: 0, y: 30, scale: 0.97, stagger: 0.06, duration: 0.7, ease: 'power3.out' });
  }
  await renderDest('international');
  $('[data-dest-tabs]').addEventListener('tcv:tab', (ev) => renderDest(ev.detail.tab));

  /* ---------------- Fixed departures ---------------- */
  (async function fixed() {
    const fd = pkgs.filter((p) => p.tags.includes('FD') && p.departures.length)
      .map((p) => ({ p, next: p.departures.find((d) => d.seatsLeft > 0) }))
      .filter((x) => x.next).sort((a, b) => a.next.dateOffset - b.next.dateOffset);
    const html = await Promise.all(fd.map(async ({ p, next }) => {
      const card = await cards.html('package', [p]);
      const filled = Math.round(((next.seats - next.seatsLeft) / next.seats) * 100);
      const strip = `<div class="fd-strip"><span>${icon('calendar-check', 'icon--sm')} ${fmt.date(next.dateOffset)}</span><span>${next.seatsLeft} of ${next.seats} seats left</span><div class="progress progress--gold" role="progressbar" aria-label="Seats filled" aria-valuenow="${filled}" aria-valuemin="0" aria-valuemax="100"><div class="progress__bar" style="width:${filled}%"></div></div></div>`;
      return `<div class="swiper-slide">${card.replace(/<\/article>\s*$/, strip + '</article>')}</div>`;
    }));
    $('[data-fd-slides]').innerHTML = html.join('');
    if (window.Swiper) new Swiper('[data-fd-slider]', { slidesPerView: 'auto', spaceBetween: 20, grabCursor: true, navigation: { prevEl: '[data-fd-prev]', nextEl: '[data-fd-next]' }, a11y: { enabled: true }, keyboard: { enabled: true, onlyInViewport: true } });
    TCV.motion.refresh($('.fd'));
  })();

  /* ---------------- Themes ---------------- */
  $('[data-tag-grid]').innerHTML = tags.map((t) => `<a class="tag-card ${t.code === 'FD' ? 'tag-card--fd' : ''}" href="${paths.url('b2c/packages.html?tag=' + t.code)}" data-reveal><span class="tag-card__icon">${icon(t.icon, 'icon--lg')}</span><span><strong>${e(t.name)}</strong><small>${pkgs.filter((p) => p.tags.includes(t.code)).length} packages · from ${fmt.inr(Math.min(...pkgs.filter((p) => p.tags.includes(t.code)).map((p) => p.priceFrom), Infinity) || 9999)}</small></span>${icon('arrow-right')}</a>`).join('');

  /* ---------------- Offers ---------------- */
  $('[data-offers]').innerHTML = (home.offers || []).filter((o) => !o.hidden).map((o, i) => `<article class="offer" data-reveal="${i ? 'right' : 'left'}">
      <img src="${img(o.image, 800)}" srcset="${img(o.image, 400)} 400w, ${img(o.image, 800)} 800w" sizes="(max-width: 899px) 92vw, ${i ? 480 : 720}px" width="800" height="600" alt="" loading="lazy" decoding="async">
      <span class="badge badge--gold">${e(o.discount)}</span>
      <a class="offer__link" href="${paths.url(o.href)}" aria-label="${e(o.title)}"></a>
      <h3>${e(o.title)}</h3><p>${e(o.text)}</p>
      <div class="offer__foot"><button class="coupon" type="button" data-coupon="${o.code}" aria-label="Copy coupon code ${o.code}">${icon('ticket', 'icon--sm')}${o.code}</button><span class="offer__timer">${icon('clock', 'icon--sm')}Ends ${fmt.date(o.endsOffset)} · ${fmt.plural(o.endsOffset, 'day')} left</span></div>
    </article>`).join('');
  $('[data-offers]').addEventListener('click', async (ev) => {
    const c = ev.target.closest('[data-coupon]');
    if (!c) return;
    try { await navigator.clipboard.writeText(c.dataset.coupon); } catch { /* clipboard blocked on file:// — toast still confirms the code */ }
    store.set('coupon', c.dataset.coupon);
    ui.toast(`Code ${c.dataset.coupon} copied — it’s applied automatically at checkout.`, { type: 'success', title: 'Coupon saved' });
  });

  /* ---------------- Popular hotels — editorial mosaic ---------------- */
  (function hotels() {
    const all = hotelRes.data || [];
    const grid = $('[data-hotels]');
    const filters = $('[data-hotel-filters]');
    if (!grid || !all.length) return;

    const destName = (id) => dest.find((d) => d.id === id)?.name || '';
    const places = [];
    const seen = new Set();
    for (const h of all) {
      const key = h.destinationId || h.city;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      places.push({
        key,
        label: destName(h.destinationId) || h.city,
        match: key.startsWith('DST-') ? (x) => x.destinationId === key : (x) => x.city === key,
      });
      if (places.length >= 6) break;
    }

    let active = 'all';
    const tile = (h, featured) => {
      const place = destName(h.destinationId) || h.city;
      const href = paths.url(`b2c/hotel.html?id=${h.slug}`);
      return `<a class="stay-tile${featured ? ' stay-tile--feature' : ''}" href="${href}">
        <img src="${img(h.image, 800)}" srcset="${img(h.image, 400)} 400w, ${img(h.image, 800)} 800w" sizes="${featured ? '(max-width:899px) 92vw, 58vw' : '(max-width:899px) 46vw, 22vw'}" width="800" height="1000" alt="" loading="lazy" decoding="async">
        <span class="stay-tile__shade" aria-hidden="true"></span>
        <span class="stay-tile__top"><span class="stay-tile__stars">${h.stars}★</span><span class="stay-tile__rating">${icon('star', 'icon--sm')}${h.rating}</span></span>
        <span class="stay-tile__body">
          <span class="stay-tile__place">${e(place)}</span>
          <span class="stay-tile__name">${e(h.name)}</span>
          <span class="stay-tile__meta">${(h.amenities || []).slice(0, featured ? 3 : 2).map((a) => e(a)).join(' · ')}</span>
          <span class="stay-tile__price"><small>from</small> <strong>${fmt.inr(h.priceFrom)}</strong><small>/ night</small></span>
        </span>
      </a>`;
    };

    const paintFilters = () => {
      filters.innerHTML = [['all', 'All stays'], ...places.map((p) => [p.key, p.label])]
        .map(([id, label]) => `<button class="stay-mosaic__chip" type="button" data-place="${e(id)}" aria-pressed="${active === id}">${e(label)}</button>`)
        .join('');
    };

    const paint = () => {
      const place = places.find((p) => p.key === active);
      const list = (active === 'all' ? all : all.filter((h) => place?.match(h))).slice(0, 5);
      if (!list.length) {
        grid.innerHTML = `<p class="stay-mosaic__empty">No stays here yet — <a href="${paths.url('b2c/hotels.html')}">browse the full hotel list</a>.</p>`;
        return;
      }
      grid.innerHTML = list.map((h, i) => tile(h, i === 0)).join('');
      if (!reduced) gsap.from(grid.children, { autoAlpha: 0, y: 28, stagger: 0.06, duration: 0.65, ease: 'power3.out' });
      TCV.motion?.refresh($('.stay-mosaic'));
    };

    paintFilters();
    paint();
    filters.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-place]');
      if (!b) return;
      active = b.dataset.place;
      paintFilters();
      paint();
    });
  })();

  /* ---------------- Google reviews ---------------- */
  (async function reviews() {
    const { place, reviews: list } = revRes.data;
    const max = Math.max(...Object.values(place.distribution));
    $('[data-review-summary]').innerHTML = `
      <div class="g-logo">${icon('badge-check')} Google Reviews</div>
      <div class="rs-score"><strong>${place.rating}</strong><span>/ 5</span></div>
      <div class="rs-stars" role="img" aria-label="Rated ${place.rating} out of 5">${icon('star').repeat(5)}</div>
      <p class="text-sm">Based on <strong class="num">${fmt.num(place.total)}</strong> verified Google reviews</p>
      <div class="rs-bars">${[5, 4, 3, 2, 1].map((s) => `<div class="rs-bars__row"><span>${s}★</span><div class="progress progress--gold"><div class="progress__bar" style="width:${(place.distribution[s] / max) * 100}%"></div></div><span>${fmt.num(place.distribution[s])}</span></div>`).join('')}</div>
      <a class="btn btn--accent" href="${place.writeReviewUrl}" target="_blank" rel="noopener">${icon('pencil')}Write a review on Google</a>
      <a class="link text-sm rs-link" href="${place.googleMapsUrl}" target="_blank" rel="noopener">See all reviews on Google</a>`;
    const html = await cards.html('review', list);
    const slides = html.split(/(?=<!-- TODO)/).filter((s) => s.trim()).map((s) => `<div class="swiper-slide">${s}</div>`).join('');
    $('[data-rev-slides]').innerHTML = slides;
    $$('.review-card', $('[data-rev-slides]')).forEach((card, i) => {
      const p = card.querySelector('p.text-sm:last-of-type');
      p.classList.add('review-card__text');
      if (list[i].text.length > 190) {
        p.classList.add('is-clamped');
        p.insertAdjacentHTML('afterend', `<button class="review-card__more" type="button" aria-expanded="false">Read more</button>`);
      }
      card.insertAdjacentHTML('beforeend', `<span class="review-card__helpful">${icon('thumbs-up', 'icon--sm')} ${list[i].helpful} found this helpful</span>`);
    });
    $('[data-rev-slides]').addEventListener('click', (ev) => {
      const b = ev.target.closest('.review-card__more');
      if (!b) return;
      const p = b.previousElementSibling, open = p.classList.toggle('is-clamped');
      b.textContent = open ? 'Read more' : 'Show less';
      b.setAttribute('aria-expanded', !open);
    });
    if (window.Swiper) new Swiper('[data-rev-slider]', { slidesPerView: 1.08, spaceBetween: 16, autoHeight: false, navigation: { prevEl: '[data-rev-prev]', nextEl: '[data-rev-next]' }, breakpoints: { 600: { slidesPerView: 2, spaceBetween: 20 }, 1200: { slidesPerView: 3, spaceBetween: 20 } }, a11y: { enabled: true } });
  })();

  /* ---------------- Gallery ---------------- */
  const gal = home.gallery || [];
  $('[data-gallery]').innerHTML = gal.map((g, i) => `<button class="gallery__item" type="button" data-gal="${i}" data-reveal="scale" aria-label="Open photo by ${e(g.handle)}"><img src="${img(g.image, 600)}" width="600" height="600" alt="" loading="lazy" decoding="async"><span class="gallery__over"><span>${icon('camera', 'icon--sm')}${e(g.handle)}</span><span>${icon('heart', 'icon--sm')}${fmt.num(g.likes)}</span></span></button>`).join('');
  $('[data-gallery]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-gal]');
    if (!b) return;
    const g = gal[+b.dataset.gal];
    ui.modal({ title: `${e(g.handle)} · #TravelWith24Carat`, size: 'lg', body: `<img class="lightbox-img" src="${img(g.image, 600)}" width="600" height="600" alt="Traveller photo shared by ${e(g.handle)}"><p class="text-sm text-muted mt-4">${icon('heart', 'icon--sm')} ${fmt.num(g.likes)} likes · Shared with permission by our traveller.</p>`, foot: `<a class="btn btn--accent" href="${paths.url('b2c/packages.html')}">Plan a trip like this</a>` });
  });

  /* ---------------- Enquiry → CRM lead ---------------- */
  $('[data-enquiry]').addEventListener('tcv:submit', async (ev) => {
    const { data, form } = ev.detail;
    const btn = form.querySelector('[type="submit"]');
    const id = api.nextId('L-', 2270);
    await ui.busy(btn, () => api.create('leads', { // API: POST /api/v1/enquiries
      id, name: data.name, phone: data.phone, email: '', source: 'Website · Home enquiry', destination: data.destination || 'Not decided',
      pax: data.pax, stage: 'New', assignedTo: null, createdOffset: 0,
    }));
    const body = $('[data-enquiry-body]', form);
    body.innerHTML = `<div class="enq-success" role="status"><span class="enq-success__icon">${icon('circle-check', 'icon--xl')}</span><h3 class="h4">Thank you, ${e(data.name.split(' ')[0])}!</h3><p class="text-muted">Your enquiry <strong>${id}</strong> is with our team. A travel expert will call you on <strong>${e(data.phone)}</strong> within 2 working hours.</p><button class="btn btn--outline btn--sm" type="button" data-enq-again>Send another enquiry</button></div>`;
    if (!reduced) gsap.from(body.firstElementChild, { scale: 0.9, autoAlpha: 0, duration: 0.6, ease: 'back.out(2)' });
    $('[data-enq-again]', body).addEventListener('click', () => location.reload());
  });

  /* ---------------- How it works: plane follows the route on scroll ---------------- */
  (function route() {
    const path = $('[data-route-path]'), plane = $('[data-route-plane]'), track = $('.how__track');
    if (reduced || !window.ScrollTrigger || !path || getComputedStyle(plane).display === 'none') return;
    const len = path.getTotalLength();
    const place = (t) => {
      const w = track.clientWidth / 1000, p = path.getPointAtLength(t * len), q = path.getPointAtLength(Math.min(len, t * len + 1));
      const a = (Math.atan2((q.y - p.y), (q.x - p.x) * w) * 180) / Math.PI;
      gsap.set(plane, { x: p.x * w - 16, y: p.y - 16, rotation: a + 45, opacity: 1 });
    };
    place(0);
    ScrollTrigger.create({ trigger: track, start: 'top 80%', end: 'bottom 40%', scrub: 0.6, onUpdate: (s) => place(s.progress) });
  })();

  TCV.motion.refresh();
});
