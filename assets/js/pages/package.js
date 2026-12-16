/**
 * Package detail — gallery lightbox, facts, itinerary accordion, date-based price calendar,
 * fixed departures with seats, vehicle option, inclusions, policies, reviews, sticky booking card,
 * Book now (→ checkout, Phase 3) / Enquire (→ CRM lead) / Customise (→ builder, Phase 3).
 */
TCV.ready(async ({ api, cards, ui, fmt, disc, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = disc.icon;
  const root = $('[data-pkg-page]');
  const id = disc.params().get('id') || 'bali-bliss-honeymoon-6n';
  const [{ data: pkgs }, { data: rev }, { data: tags }] = await Promise.all([api.get('packages'), api.get('reviews', {}, { delay: false }), api.get('tags', {}, { delay: false })]); // API: GET /api/v1/packages/{slug}
  const p = pkgs.find((x) => x.slug === id || x.id === id);
  if (!p) { disc.notFound(root, 'package', 'b2c/packages.html', 'Browse all packages'); return; }
  store.update('recently_viewed', (a = []) => [p.id, ...a.filter((x) => x !== p.id)].slice(0, 8), []);

  disc.seo({ title: `${p.title} — ${p.nights}N/${p.days}D from ${fmt.inr(p.priceFrom)} | 24 Carat Vacations`, description: `${p.title}: ${p.cities.join(', ')}. ${p.highlights.slice(0, 2).join(', ')}. Day-wise itinerary, inclusions and fixed departures.`, image: p.image });
  disc.crumbs($('[data-crumbs]'), [{ name: 'Packages', href: 'b2c/packages.html' }, { name: p.destination, href: 'b2c/packages.html?destination=' + (p.destination.toLowerCase().split(' ')[0]) }, { name: p.title, href: 'b2c/package.html?id=' + p.slug }]);

  /* ---- header ---- */
  $('[data-title]').textContent = p.title;
  $('[data-badges]').innerHTML = p.tags.map((t) => `<a class="badge ${t === 'FD' ? 'badge--gold' : ''}" href="${paths.url('b2c/packages.html?tag=' + t)}">${e(tags.find((x) => x.code === t)?.name || t)}</a>`).join('');
  $('[data-meta]').innerHTML = `<span>${I('map-pin')}${e(p.cities.join(' · '))}</span><span>${I('clock')}${p.nights}N / ${p.days}D</span><span class="rating">${I('star')}${p.rating} (${fmt.num(p.reviewCount)} reviews)</span>`;
  const wish = $('[data-wish]');
  const paintWish = () => { const on = (store.get('wishlist', []) || []).includes(p.id); wish.setAttribute('aria-pressed', on); wish.querySelector('span').textContent = on ? 'Saved' : 'Save'; };
  wish.addEventListener('click', () => { const on = store.toggleIn('wishlist', p.id); paintWish(); ui.toast(on ? 'Saved to your wishlist.' : 'Removed from wishlist.', { type: on ? 'success' : 'info' }); });
  paintWish();
  $('[data-share]').addEventListener('click', async () => {
    const url = location.href.replace(/[?&]fallback=1/, '');
    try { if (navigator.share) await navigator.share({ title: p.title, url }); else { await navigator.clipboard.writeText(url); ui.toast('Link copied — share it with your travel buddies.', { type: 'success' }); } } catch { ui.toast('Link: ' + url, { title: 'Share this package' }); }
  });

  /* ---- gallery ---- */
  const imgs = [...new Set(p.gallery || [p.image])];
  const gal = $('[data-gallery]');
  gal.classList.toggle('gal--2', imgs.length === 2);
  gal.classList.toggle('gal--1', imgs.length === 1);
  gal.innerHTML = imgs.slice(0, 3).map((im, i) => `<button class="gal__item" type="button" data-i="${i}" aria-label="Open photo ${i + 1} of ${imgs.length}"><img src="${disc.img(im, 800)}" srcset="${disc.img(im, 400)} 400w, ${disc.img(im, 800)} 800w" sizes="(max-width: 767px) 92vw, 60vw" width="800" height="600" alt="${i ? '' : e(p.title)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></button>`).join('') +
    `<button class="btn btn--light btn--sm gal__more" type="button" data-i="0">${I('image', 'icon--sm')}View ${fmt.plural(imgs.length, 'photo')}</button>`;
  gal.addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (b) TCV.lightbox(imgs, +b.dataset.i, p.title); });

  /* ---- overview ---- */
  $('[data-facts]').innerHTML = [['clock', 'Duration', `${p.nights} nights / ${p.days} days`], ['map-pin', 'Cities', p.cities.join(', ')], ['users', 'Ideal for', p.tags.includes('HONEYMOON') ? 'Couples' : p.tags.includes('FAMILY') ? 'Families' : 'All travellers'], [p.type === 'international' ? 'plane' : 'car', 'Travel', p.type === 'international' ? 'Flights included' : 'Road transfers']]
    .map(([i, l, v]) => `<div class="fact">${I(i)}<span>${l}<strong>${e(v)}</strong></span></div>`).join('');
  $('[data-highlights]').innerHTML = p.highlights.map((h) => `<li>${I('circle-check')}${e(h)}</li>`).join('');

  /* ---- itinerary ---- */
  const itin = $('[data-itin]');
  itin.innerHTML = p.itinerary.map((d, i) => `<div class="accordion__item"><h3><button class="accordion__trigger" type="button" aria-expanded="${i === 0}" aria-controls="day-${d.day}"><span class="itin__day"><small>Day</small>${d.day}</span><span class="itin__title">${e(d.title)}<small>${e(d.meals || '')}</small></span>${I('chevron-down')}</button></h3>
    <div class="accordion__panel" id="day-${d.day}"><div class="itin__body"><p>${e(d.description)}</p>${d.meals ? `<span class="itin__meals">${I('utensils', 'icon--sm')}${e(d.meals)}</span>` : ''}</div></div></div>`).join('');
  ui.bind(itin.parentElement);
  $('[data-expand-all]').addEventListener('click', (ev) => {
    const open = ev.target.textContent === 'Expand all';
    $$('.accordion__trigger', itin).forEach((b) => { if ((b.getAttribute('aria-expanded') === 'true') !== open) b.click(); });
    ev.target.textContent = open ? 'Collapse all' : 'Expand all';
  });

  /* ---- booking state ---- */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const deps = p.departures.map((d) => ({ ...d, date: fmt.toDate(d.dateOffset) }));
  const isFD = p.tags.includes('FD');
  const state = { date: null, dep: null, adults: 2, children: 0, vehicle: 0, flight: { on: false, from: store.get('home_city') || 'Ahmedabad', cabin: 'Economy' } };
  const firstDep = deps.find((d) => d.seatsLeft > 0);
  if (isFD && firstDep) { state.date = firstDep.date; state.dep = firstDep; }
  const vehicleAdd = (i) => { const m = (p.vehicleOptions[i] || '').match(/₹([\d,]+)/); return m ? +m[1].replace(/,/g, '') : 0; };
  const pricePP = () => (state.dep ? state.dep.price : state.date ? disc.priceOn(p, state.date) : p.priceFrom) + vehicleAdd(state.vehicle);

  /* ---- price calendar ---- */
  const cal = $('[data-cal]');
  let view = new Date(today.getFullYear(), today.getMonth() + (today.getDate() > 24 ? 1 : 0), 1);
  function renderCal() {
    const y = view.getFullYear(), m = view.getMonth();
    const days = new Date(y, m + 1, 0).getDate();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const base = p.priceFrom;
    let cells = '';
    for (let d = 1; d <= days; d++) {
      const date = new Date(y, m, d);
      const dep = deps.find((x) => x.date.toDateString() === date.toDateString());
      const past = date < new Date(today.getTime() + 3 * 864e5);
      const blocked = isFD ? !dep || dep.seatsLeft === 0 : past;
      const price = dep ? dep.price : disc.priceOn(p, date);
      const cls = dep ? 'is-fd' : price < base ? 'is-low' : price > base ? 'is-high' : '';
      const sel = state.date && date.toDateString() === state.date.toDateString();
      cells += `<button class="cal__day ${cls}" type="button" data-d="${date.toISOString()}" aria-pressed="${!!sel}" ${blocked || past ? 'disabled' : ''} aria-label="${fmt.date(date)}${blocked || past ? ', not available' : ', ' + fmt.inr(price) + ' per person'}">${d}<small>${blocked || past ? '—' : fmt.inrShort(price).replace('₹', '₹')}</small></button>`;
    }
    const minView = new Date(today.getFullYear(), today.getMonth(), 1);
    cal.innerHTML = `<div class="cal__head"><button class="icon-btn" type="button" data-cal-nav="-1" aria-label="Previous month" ${view <= minView ? 'disabled' : ''}>${I('chevron-left')}</button><strong aria-live="polite">${view.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</strong><button class="icon-btn" type="button" data-cal-nav="1" aria-label="Next month" ${view.getMonth() - today.getMonth() + 12 * (view.getFullYear() - today.getFullYear()) >= 11 ? 'disabled' : ''}>${I('chevron-right')}</button></div>
      <div class="cal__grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<span class="cal__dow">${x}</span>`).join('')}${'<span class="cal__blank"></span>'.repeat(lead)}${cells}</div>
      <div class="cal__legend">${isFD ? '<span><i class="dot-fd"></i>Fixed departure — guaranteed</span>' : ''}<span><i class="dot-low"></i>Lower than usual</span><span><i class="dot-high"></i>Peak season</span><span>Prices per person, twin sharing</span></div>`;
  }
  cal.addEventListener('click', (ev) => {
    const nav = ev.target.closest('[data-cal-nav]');
    if (nav) { view = new Date(view.getFullYear(), view.getMonth() + +nav.dataset.calNav, 1); renderCal(); return; }
    const b = ev.target.closest('[data-d]');
    if (!b || b.disabled) return;
    state.date = new Date(b.dataset.d);
    state.dep = deps.find((x) => x.date.toDateString() === state.date.toDateString()) || null;
    renderCal(); renderDeps(); renderBook(true);
  });

  /* ---- departures ---- */
  function renderDeps() {
    const list = $('[data-deps]');
    if (!deps.length) { list.innerHTML = `<p class="text-muted">This is a flexible-date package — choose any date from the price calendar.</p>`; return; }
    list.innerHTML = deps.map((d) => {
      const filled = Math.round(((d.seats - d.seatsLeft) / d.seats) * 100);
      const sold = d.seatsLeft === 0;
      return `<div class="dep ${state.dep?.id === d.id ? 'is-selected' : ''}"><div><strong>${fmt.date(d.date)}</strong><small>${d.date.toLocaleDateString('en-IN', { weekday: 'long' })} · returns ${fmt.date(new Date(d.date.getTime() + p.nights * 864e5))}</small></div>
        <div><strong>${fmt.inr(d.price)}</strong><small>${d.priceDelta ? 'Peak-date supplement' : 'Best price'}</small></div>
        <div><small>${sold ? 'Sold out' : `${d.seatsLeft} of ${d.seats} seats left`}</small><div class="progress ${d.seatsLeft <= 5 ? 'progress--gold' : ''}" role="progressbar" aria-label="Seats booked" aria-valuenow="${filled}" aria-valuemin="0" aria-valuemax="100"><div class="progress__bar" style="width:${filled}%"></div></div></div>
        <button class="btn btn--sm ${state.dep?.id === d.id ? 'btn--accent' : 'btn--outline'}" type="button" data-dep="${d.id}" ${sold ? 'disabled' : ''}>${sold ? 'Join waitlist' : state.dep?.id === d.id ? 'Selected' : 'Select'}</button></div>`;
    }).join('');
  }
  $('[data-deps]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-dep]');
    if (!b) return;
    state.dep = deps.find((d) => d.id === b.dataset.dep);
    state.date = state.dep.date;
    view = new Date(state.date.getFullYear(), state.date.getMonth(), 1);
    renderDeps(); renderCal(); renderBook(true);
  });

  /* ---- vehicles ---- */
  $('[data-vehicles]').innerHTML = p.vehicleOptions.map((v, i) => `<label class="veh-opt"><input type="radio" name="vehicle" value="${i}" ${i === 0 ? 'checked' : ''}>${I(/coach|shared|SIC/i.test(v) ? 'bus' : /Tempo|Innova/i.test(v) ? 'car' : 'car')}<span>${e(v.replace(/\s*\(\+?₹[\d,]+ ?pp\)|\s*\(.*?\)/, ''))}<br><small class="text-muted">${e((v.match(/\((.*?)\)/) || [])[1] || 'Included in price')}</small></span><strong>${vehicleAdd(i) ? '+' + fmt.inr(vehicleAdd(i)) + ' pp' : 'Included'}</strong></label>`).join('');
  $('[data-vehicles]').addEventListener('change', (ev) => { state.vehicle = +ev.target.value; renderBook(true); });

  /* ---- inclusions + policies ---- */
  $('[data-inc]').innerHTML = p.inclusions.map((x) => `<li>${I('circle-check')}${e(x)}</li>`).join('');
  $('[data-exc]').innerHTML = p.exclusions.map((x) => `<li>${I('circle-x')}${e(x)}</li>`).join('');
  const pol = $('[data-policies]');
  pol.innerHTML = [
    ['Cancellation policy', `<table class="policy-table"><thead><tr><th>When you cancel</th><th>Charge</th></tr></thead><tbody>${p.policies.cancellation.map((c) => `<tr><td>${e(c.window)}</td><td>${e(c.charge)}</td></tr>`).join('')}</tbody></table><p class="text-sm mt-3"><a class="link" href="cancellation.html">Full cancellation policy</a></p>`],
    ['Payment terms', `<p>${e(p.policies.payment)}</p>`],
    ['Good to know', `<ul class="ticks">${p.policies.notes.map((n) => `<li>${I('info')}${e(n)}</li>`).join('')}</ul>`],
  ].map(([h, b], i) => `<div class="accordion__item"><h3><button class="accordion__trigger" type="button" aria-expanded="${i === 0}" aria-controls="pol-${i}"><span>${h}</span>${I('chevron-down')}</button></h3><div class="accordion__panel" id="pol-${i}"><div class="prose" style="padding-bottom:var(--sp-4)">${b}</div></div></div>`).join('');
  ui.bind(pol.parentElement);

  /* ---- reviews ---- */
  const key = p.destination.split(' ')[0].toLowerCase();
  const rs = rev.reviews.filter((r) => r.tripType.toLowerCase().includes(key));
  const list = rs.length ? rs : rev.reviews.slice(0, 2);
  $('[data-reviews]').innerHTML = `<div class="rev-summary"><strong>${p.rating}</strong><div><div class="stars" aria-label="Rated ${p.rating} out of 5">${disc.stars(p.rating)}</div><p class="text-sm text-muted">${fmt.num(p.reviewCount)} verified traveller reviews</p></div><a class="btn btn--outline btn--sm" href="${rev.place.googleMapsUrl}" target="_blank" rel="noopener">All Google reviews</a></div><div class="grid grid--2" data-rev-cards></div>`;
  await cards.render($('[data-rev-cards]'), 'review', list.slice(0, 4));

  /* ---- booking card ---- */
  const book = $('[data-book]');
  const flightQ = () => TCV.trip.flightQuote(p, { from: state.flight.from, cabin: state.flight.cabin, date: state.date });
  function renderBook(flash) {
    const pp = pricePP();
    const childPP = Math.round(pp * 0.7 / 100) * 100;
    const fq = flightQ(), fAdult = fq.fare, fChild = Math.round((fq.fare * 0.9) / 100) * 100;
    const fTotal = state.flight.on ? fAdult * state.adults + fChild * state.children : 0;
    const sub = pp * state.adults + childPP * state.children + fTotal;
    const gst = Math.round(sub * 0.05);
    const maxPax = state.dep ? state.dep.seatsLeft : 12;
    book.innerHTML = `<div class="book-card__price"><small>${state.date ? 'Price for ' + fmt.date(state.date) : 'Starting from'}</small><strong data-pp>${fmt.inr(pp)}</strong>${p.originalPrice > pp ? `<s>${fmt.inr(p.originalPrice)}</s><span class="badge badge--success">${Math.round((1 - pp / p.originalPrice) * 100)}% off</span>` : ''}<small>per person, twin sharing</small></div>
      <button class="btn btn--outline btn--block" type="button" data-pick-date>${I('calendar-days', 'icon--sm')}${state.date ? fmt.date(state.date) + ' – ' + fmt.date(new Date(state.date.getTime() + p.nights * 864e5)) : 'Choose travel date'}</button>
      ${state.dep ? `<p class="book-card__note">${I('users', 'icon--sm')}${state.dep.seatsLeft} seats left on this departure</p>` : ''}
      <div class="pax-line"><span><strong>Adults</strong><br><small class="text-muted">12+ yrs</small></span><div class="stepper-input"><button type="button" data-pax="adults" data-step="-1" aria-label="Fewer adults" ${state.adults <= 1 ? 'disabled' : ''}>${I('minus', 'icon--sm')}</button><output aria-live="polite">${state.adults}</output><button type="button" data-pax="adults" data-step="1" aria-label="More adults" ${state.adults + state.children >= maxPax ? 'disabled' : ''}>${I('plus', 'icon--sm')}</button></div></div>
      <div class="pax-line"><span><strong>Children</strong><br><small class="text-muted">2–11 yrs · 30% off</small></span><div class="stepper-input"><button type="button" data-pax="children" data-step="-1" aria-label="Fewer children" ${state.children <= 0 ? 'disabled' : ''}>${I('minus', 'icon--sm')}</button><output aria-live="polite">${state.children}</output><button type="button" data-pax="children" data-step="1" aria-label="More children" ${state.adults + state.children >= maxPax ? 'disabled' : ''}>${I('plus', 'icon--sm')}</button></div></div>
      <div class="addon ${state.flight.on ? 'is-on' : ''}">
        <label class="addon__head"><input type="checkbox" data-flight-on ${state.flight.on ? 'checked' : ''}><span><strong>${I('plane', 'icon--sm')} Add return flights</strong><small>${state.flight.on ? fq.airline + ' · ' + fq.stops : 'Ex-' + state.flight.from + ', fare shown for your date'}</small></span><em>+${fmt.inr(fAdult)}<small>/person</small></em></label>
        ${state.flight.on ? `<div class="addon__body"><div class="form-grid"><div class="field"><label class="field__label" for="fl-from">Fly from</label><select class="select" id="fl-from" data-flight-from>${Object.keys(TCV.trip.FLIGHT_CITIES).map((c) => `<option ${c === state.flight.from ? 'selected' : ''}>${c}</option>`).join('')}</select></div><div class="field"><label class="field__label" for="fl-cabin">Cabin</label><select class="select" id="fl-cabin" data-flight-cabin>${Object.keys(TCV.trip.FLIGHT_CABINS).map((c) => `<option ${c === state.flight.cabin ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div><p class="addon__note">${e(fq.route)} · ${fq.airline} ${fq.code} · dep ${fq.dep}, return ${fq.ret} · ${fq.baggage}</p></div>` : ''}
      </div>
      <div class="stack" style="--stack:var(--sp-2)">
        <div class="book-card__row"><span>${state.adults} × adult</span><strong>${fmt.inr(pp * state.adults)}</strong></div>
        ${state.children ? `<div class="book-card__row"><span>${state.children} × child</span><strong>${fmt.inr(childPP * state.children)}</strong></div>` : ''}
        ${state.flight.on ? `<div class="book-card__row"><span>${I('plane', 'icon--sm')} Flights · ${state.adults} adult${state.adults > 1 ? 's' : ''}${state.children ? ' + ' + state.children + ' child' : ''}</span><strong>${fmt.inr(fTotal)}</strong></div>` : ''}
        <div class="book-card__row"><span>GST 5%</span><strong>${fmt.inr(gst)}</strong></div>
        <div class="book-card__row book-card__total"><span>Total</span><strong data-total>${fmt.inr(sub + gst)}</strong></div>
        <p class="book-card__note">${I('info', 'icon--sm')}Pay ${fmt.inr(Math.round((sub + gst) * (isFD ? 0.5 : 0.25)))} now (${isFD ? 50 : 25}%), rest later. ${p.type === 'international' ? 'TCS extra as applicable.' : ''}</p>
      </div>
      <div class="book-card__actions">
        <button class="btn btn--accent btn--lg btn--block" type="button" data-book-now data-magnetic>Book now</button>
        <div class="cluster" style="--gap:var(--sp-2)"><button class="btn btn--outline" type="button" data-enquire style="flex:1">${I('message-circle', 'icon--sm')}Enquire</button><a class="btn btn--ghost" href="build-your-trip.html?from=${p.slug}" style="flex:1">${I('pencil', 'icon--sm')}Customise</a></div>
      </div>`;
    $('[data-m-price]').textContent = fmt.inr(pp + (state.flight.on ? fAdult : 0));
    if (flash && window.gsap && !TCV.motion.reduced) gsap.fromTo(book.querySelectorAll('[data-pp],[data-total]'), { scale: 1.12, color: 'var(--success)' }, { scale: 1, color: 'var(--brand-navy-deep)', duration: 0.6 });
  }
  book.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-flight-on]')) { state.flight.on = ev.target.checked; renderBook(true); }
    if (ev.target.matches('[data-flight-from]')) { state.flight.from = ev.target.value; store.set('home_city', ev.target.value); renderBook(true); }
    if (ev.target.matches('[data-flight-cabin]')) { state.flight.cabin = ev.target.value; renderBook(true); }
  });
  book.addEventListener('click', (ev) => {
    const s = ev.target.closest('[data-pax]');
    if (s) { state[s.dataset.pax] = Math.max(s.dataset.pax === 'adults' ? 1 : 0, state[s.dataset.pax] + +s.dataset.step); renderBook(true); return; }
    if (ev.target.closest('[data-pick-date]')) { document.getElementById('t-cal').click(); document.getElementById('dates').scrollIntoView({ behavior: 'smooth' }); return; }
    if (ev.target.closest('[data-enquire]')) return openEnquiry();
    if (ev.target.closest('[data-book-now]')) {
      if (!state.date) { ui.toast('Pick a travel date from the price calendar first.', { type: 'warning', title: 'Choose a date' }); document.getElementById('dates').scrollIntoView({ behavior: 'smooth' }); return; }
      const pp = pricePP();
      disc.cart({ type: 'package', id: p.id, slug: p.slug, title: p.title, image: p.image, date: state.date.toISOString(), departureId: state.dep?.id || null, adults: state.adults, children: state.children, vehicle: p.vehicleOptions[state.vehicle], pricePP: pp, nights: p.nights, flight: state.flight.on ? flightQ() : null });
    }
  });

  function openEnquiry() {
    const m = ui.modal({ title: 'Enquire about ' + e(p.title), body: `<form class="stack" data-validate data-pkg-enq>
      <div class="form-grid"><div class="field"><label class="field__label" for="pe-name">Name <span class="req">*</span></label><input class="input" id="pe-name" name="name" required autocomplete="name"></div>
      <div class="field"><label class="field__label" for="pe-phone">Mobile <span class="req">*</span></label><input class="input" id="pe-phone" name="phone" type="tel" required placeholder="+91"></div></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="pe-email">Email</label><input class="input" id="pe-email" name="email" type="email"></div><div class="field"><label class="field__label" for="pe-pax">Travellers</label><input class="input" id="pe-pax" name="pax" value="${state.adults} adults${state.children ? ', ' + state.children + ' children' : ''}"></div></div>
      <div class="field"><label class="field__label" for="pe-msg">Message</label><textarea class="textarea" id="pe-msg" name="message">I’m interested in ${e(p.title)}${state.date ? ' around ' + fmt.date(state.date) : ''}.</textarea></div>
      <button class="btn btn--accent btn--block" type="submit">Send enquiry</button></form>` });
    disc.enquiryForm($('[data-pkg-enq]', m), { source: 'Website · Package enquiry', destination: p.destination, packageId: p.id });
  }

  /* ---- similar ---- */
  const similar = pkgs.filter((x) => x.id !== p.id && (x.destinationId === p.destinationId || x.tags.some((t) => p.tags.includes(t)))).sort((a, b) => (b.destinationId === p.destinationId) - (a.destinationId === p.destinationId)).slice(0, 3);
  await cards.render($('[data-similar]'), 'package', similar);

  /* ---- section nav highlight ---- */
  const links = $$('.detail-nav a');
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle('is-active', a.hash === '#' + en.target.id)); }), { rootMargin: '-40% 0px -55% 0px' });
  links.forEach((a) => { const t = document.querySelector(a.hash); if (t) io.observe(t); });
  document.body.classList.add('has-mobile-cta');

  if (state.date) view = new Date(state.date.getFullYear(), state.date.getMonth(), 1);
  renderCal(); renderDeps(); renderBook();
  disc.jsonld({ '@type': ['Product', 'TouristTrip'], name: p.title, description: p.highlights.join('. '), image: 'https://24caratvacations.com/' + p.image + '-800.webp', touristType: p.tags.join(', '),
    itinerary: { '@type': 'ItemList', itemListElement: p.itinerary.map((d) => ({ '@type': 'ListItem', position: d.day, name: d.title })) },
    offers: { '@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: p.priceFrom, highPrice: Math.max(...deps.map((d) => d.price), p.priceFrom), availability: 'https://schema.org/InStock' },
    aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount } });
  TCV.motion.refresh();
});
