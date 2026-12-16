/**
 * Custom Package Builder — 7-step wizard with a live price summary.
 * Works on B2C (`b2c/build-your-trip`) and B2B (`b2b/build-your-trip`) — partner sees net rates.
 * Draft autosaves (tcv_builder_draft / tcv_b2b_builder_draft); any completed step can be reopened.
 * ?from=<package-slug> or ?dest=<destination-slug> pre-selects a destination.
 */
TCV.ready(async ({ ui, fmt, disc, store, trip, api }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = disc.icon;
  const isB2b = document.body.dataset.app === 'b2b';
  const DRAFT_KEY = isB2b ? 'b2b_builder_draft' : 'builder_draft';
  const panel = $('[data-step-panel]');
  const STEPS = ['Destinations', 'Dates & travellers', 'Flights', 'Hotels', 'Transfers', 'Add-ons', 'Review'];
  const ORIGINS = { BOM: 'Mumbai', DEL: 'Delhi', AMD: 'Ahmedabad', BLR: 'Bengaluru', COK: 'Kochi' };
  if (!isB2b) disc.crumbs($('[data-crumbs]'), [{ name: 'Build your trip', href: 'b2c/build-your-trip.html' }]);
  ui.skeleton(panel, 3, 'row');

  const D = await trip.load();
  const b2bCtx = isB2b ? await TCV.b2b.ctx() : null;
  const fresh = () => ({ type: 'custom', destinations: [], nights: {}, start: null, adults: 2, children: 0, rooms: 1, origin: 'BOM', flight: null, skipFlights: false, hotels: {}, vehicle: null, vehicleTouched: false, addons: [], step: 0, reached: 0 });
  let dr = { ...fresh(), ...(store.get(DRAFT_KEY) || {}) };
  const p = disc.params();
  const seed = p.get('from') ? D.packages.find((x) => x.slug === p.get('from')) : null;
  const seedDest = seed ? D.destinations.find((d) => d.id === seed.destinationId) : D.destinations.find((d) => d.slug === p.get('dest'));
  if (seedDest && !dr.destinations.includes(seedDest.slug)) {
    dr = { ...fresh(), destinations: [seedDest.slug], nights: { [seedDest.slug]: seed?.nights || 4 } };
    ui.toast(`Started a custom ${seedDest.name} trip${seed ? ` based on “${seed.title}”` : ''}. Change anything you like.`, { title: 'Draft ready' });
  }
  if (p.get('step')) dr.step = Math.min(+p.get('step'), dr.reached);

  const dest = (s) => D.destinations.find((d) => d.slug === s);
  const totalNights = () => dr.destinations.reduce((a, s) => a + (+dr.nights[s] || 0), 0);
  const pax = () => dr.adults + dr.children;
  const startDate = () => (dr.start ? new Date(dr.start) : null);
  const airport = () => trip.AIRPORT[dr.destinations[0]];
  const flightsFor = () => D.flights.filter((f) => f.from === dr.origin && f.to === airport());
  const hotelsFor = (s) => D.hotels.filter((h) => h.destinationId === dest(s)?.id);
  const suggestVehicle = () => D.vehicles.find((v) => v.category !== 'premium' && pax() >= v.minPax && pax() <= v.maxPax) || D.vehicles.filter((v) => v.category !== 'premium').pop();
  const intl = () => dr.destinations.some((s) => dest(s)?.type === 'international');

  let savedAt = null;
  function save() {
    dr.updatedAt = new Date().toISOString();
    store.set(DRAFT_KEY, dr);
    savedAt = Date.now();
    summary();
  }

  /** Retail quote; on B2B convert line amounts + totals to partner net. */
  function quoteNow() {
    const retail = trip.price(dr, D);
    if (!isB2b || !b2bCtx) return { ...retail, retailTotal: retail.total, net: false };
    const netAmt = (n) => TCV.b2b.net(n, b2bCtx);
    const lines = retail.lines.map((l) => ({ ...l, amount: netAmt(l.amount) }));
    const subtotal = lines.reduce((a, l) => a + l.amount, 0);
    const discount = retail.discount ? netAmt(retail.discount) : 0;
    const taxable = Math.max(0, subtotal - discount);
    const gst = Math.round((taxable * retail.gstRate) / 100);
    const tcs = retail.tcs ? Math.round(((taxable + gst) * 5) / 100) : 0;
    return { ...retail, lines, subtotal, discount, gst, tcs, total: taxable + gst + tcs, retailTotal: retail.total, net: true };
  }

  /* ---------- live summary ---------- */
  function summary() {
    const q = quoteNow();
    const foot = `<p class="sum__save">${I('cloud-check', 'icon--sm')} ${savedAt ? 'Draft saved just now' : dr.updatedAt ? 'Draft saved ' + fmt.ago(dr.updatedAt) : 'Autosave on'}${isB2b ? ` · <span class="badge badge--gold">${e(b2bCtx.g?.name || 'Partner')} net</span>` : ''}</p>${isB2b && q.retailTotal ? `<p class="text-sm text-muted m-0">Customer price ≈ ${fmt.inr(q.retailTotal)} · your margin ≈ ${fmt.inr(Math.max(0, q.retailTotal - q.total))}</p>` : ''}`;
    const html = trip.summaryHTML(dr, q, D, { foot, empty: dr.destinations.length ? 'Great start! Choose dates, flights and stays — your live price builds here.' : undefined });
    $('[data-summary]').innerHTML = html;
    $('[data-summary-m]').innerHTML = html;
    $('[data-bar-total]').textContent = fmt.inr(q.total);
  }

  /* ---------- stepper ---------- */
  function stepper() {
    $$('[data-stepper-nav] .stepper__item').forEach((li, i) => {
      li.classList.toggle('is-active', i === dr.step);
      li.classList.toggle('is-done', i < dr.step || (i <= dr.reached && i !== dr.step && i < dr.reached));
      const label = STEPS[i];
      li.innerHTML = i <= dr.reached && i !== dr.step ? `<button type="button" data-goto="${i}" aria-label="Go to step ${i + 1}: ${label}"><span>${label}</span></button>` : `<span ${i === dr.step ? 'aria-current="step"' : ''}>${label}</span>`;
    });
    $('[data-bar-next]').textContent = dr.step === 6 ? 'Book now' : 'Continue';
  }

  const head = (title, sub, extra = '') => `<div class="bk-panel__head"><div><p class="eyebrow">Step ${dr.step + 1} of 7</p><h2>${title}</h2><p>${sub}</p></div>${extra}</div>`;
  const nav = (hint = '') => `<div class="bk-nav"><div>${dr.step ? `<button class="btn btn--ghost" type="button" data-prev>${I('arrow-left', 'icon--sm')} Back</button>` : `<span class="bk-nav__hint">${hint}</span>`}</div><div class="cluster">${dr.step ? `<span class="bk-nav__hint hide-mobile">${hint}</span>` : ''}${dr.step < 6 ? `<button class="btn btn--accent" type="button" data-next>Continue ${I('arrow-right', 'icon--sm')}</button>` : ''}</div></div>`;
  const stepperBtn = (k, v, min, max, label) => `<div class="stepper-input"><button type="button" data-inc="${k}" data-step="-1" aria-label="Fewer ${label}" ${v <= min ? 'disabled' : ''}>${I('minus', 'icon--sm')}</button><output aria-live="polite">${v}</output><button type="button" data-inc="${k}" data-step="1" aria-label="More ${label}" ${v >= max ? 'disabled' : ''}>${I('plus', 'icon--sm')}</button></div>`;

  /* ---------- steps ---------- */
  let region = 'all';
  const R = [];
  R[0] = () => {
    const list = D.destinations.filter((d) => region === 'all' || d.type === region);
    const chosen = dr.destinations.map(dest).filter(Boolean);
    return head('Where do you want to go?', 'Pick up to 4 destinations — combine Dubai with the Maldives, or Kashmir with Himachal.', `<span class="badge badge--primary">${dr.destinations.length}/4 selected</span>`) +
      `<div class="pick-filter chip-radio" role="radiogroup" aria-label="Filter destinations">${[['all', 'All'], ['domestic', 'India'], ['international', 'International']].map(([v, l]) => `<label><input type="radio" name="region" value="${v}" ${region === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <div class="pick-grid">${list.map((d) => `<label class="pick"><input type="checkbox" name="dest" value="${d.slug}" ${dr.destinations.includes(d.slug) ? 'checked' : ''}><img src="${TCV.paths.url(d.tile + '-600.webp')}" alt="" width="300" height="400" loading="lazy"><span class="pick__tick">${I('check', 'icon--sm')}</span><span class="pick__txt"><strong>${e(d.name)}</strong><small>from ${fmt.inr(d.startingPrice)}</small></span></label>`).join('')}</div>
      ${chosen.length ? `<div class="nights"><h3 class="h5 mt-5">How many nights in each?</h3>${chosen.map((d, i) => `<div class="nights__row"><img src="${TCV.paths.url(d.image + '-400.webp')}" alt="" width="48" height="48" loading="lazy"><div><strong>${i + 1}. ${e(d.name)}</strong><small>${e(d.bestTime ? 'Best time: ' + d.bestTime : d.tagline)}</small></div>${stepperBtn('n:' + d.slug, dr.nights[d.slug] || 3, 1, 14, 'nights')}<button class="icon-btn" type="button" data-remove="${d.slug}" aria-label="Remove ${e(d.name)}">${I('x', 'icon--sm')}</button></div>`).join('')}<p class="nights__total">${I('moon', 'icon--sm')} Total <strong>${totalNights()} nights / ${totalNights() + 1} days</strong></p></div>` : ''}` + nav('Your draft saves automatically');
  };
  R[1] = () => {
    const end = startDate() ? new Date(startDate().getTime() + totalNights() * 864e5) : null;
    return head('When and who’s travelling?', 'We’ll price flights, rooms and vehicles for your exact group.') +
      `<div class="form-grid">
        <div class="field"><label class="field__label" for="b-start">Start date <span aria-hidden="true">*</span></label><input class="input" id="b-start" name="start" data-date="future" value="${dr.start ? dr.start.slice(0, 10) : ''}" placeholder="Choose a date" required><p class="field__hint">${end ? `Back on ${fmt.date(end)} · ${totalNights()}N/${totalNights() + 1}D` : 'Ideally 3+ weeks away for best fares'}</p></div>
        <div class="field"><label class="field__label" for="b-origin">Departing from</label><select class="select" id="b-origin" name="origin">${Object.entries(ORIGINS).map(([c, n]) => `<option value="${c}" ${dr.origin === c ? 'selected' : ''}>${n} (${c})</option>`).join('')}</select><p class="field__hint">Used to find your flights</p></div>
      </div>
      <div class="pax-grid mt-5">
        <div class="pax-box"><span><strong>Adults</strong><small>12+ years</small></span>${stepperBtn('adults', dr.adults, 1, 12, 'adults')}</div>
        <div class="pax-box"><span><strong>Children</strong><small>2–11 years · 10–30% off</small></span>${stepperBtn('children', dr.children, 0, 6, 'children')}</div>
        <div class="pax-box"><span><strong>Rooms</strong><small>Suggested: ${Math.ceil(dr.adults / 2)}</small></span>${stepperBtn('rooms', dr.rooms, 1, 6, 'rooms')}</div>
        <div class="note">${I('info')}<span>Travelling with infants (under 2)? Add them in your notes at checkout — they travel free on most airlines and hotels.</span></div>
      </div>` + nav();
  };
  R[2] = () => {
    const list = flightsFor();
    const to = dest(dr.destinations[0]);
    if (!list.length) {
      const alt = [...new Set(D.flights.filter((f) => f.to === airport() && ORIGINS[f.from]).map((f) => f.from))];
      return head('Flights', `${ORIGINS[dr.origin]} → ${to?.name}`) + `<div class="note note--warn">${I('triangle-alert')}<span>We don’t have live fares from ${ORIGINS[dr.origin]} for ${e(to?.name || '')} in the demo inventory. Continue — our team will add the best flight to your quotation${alt.length ? ', or switch your departure city:' : '.'}</span></div>${alt.length ? `<div class="cluster mt-4">${alt.map((c) => `<button class="btn btn--outline btn--sm" type="button" data-origin="${c}">${I('plane-takeoff', 'icon--sm')} Fly from ${ORIGINS[c]}</button>`).join('')}</div>` : ''}` + nav();
    }
    const sorted = list.slice().sort((a, b) => a.fare - b.fare);
    return head('Choose your flights', `${ORIGINS[dr.origin]} → ${e(to?.name || '')} on ${dr.start ? fmt.date(dr.start) : 'your start date'} · fares per adult`,
      `<label class="switch"><input type="checkbox" name="ret" ${dr.flight?.return !== false ? 'checked' : ''}>Include return</label>`) +
      `<div class="opt-list" role="radiogroup" aria-label="Flight options">${sorted.map((f, i) => `<label class="opt opt--ico">${i === 0 ? '<span class="badge badge--success opt__badge">Cheapest</span>' : ''}<input type="radio" name="flight" value="${f.id}" ${dr.flight?.id === f.id ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__ico"><span class="al-logo al-logo--${f.code.split(' ')[0]}">${f.code.split(' ')[0]}</span></span><span class="opt__main"><strong>${e(f.airline)} · ${f.depart} → ${f.arrive}</strong><small>${f.code} · ${f.duration} · ${f.stops ? '1 stop via ' + f.via : 'Non-stop'} · ${f.baggage} bags</small><span class="opt__tags">${f.refundable ? '<span class="badge badge--success">Refundable</span>' : '<span class="badge">Non-refundable</span>'}${f.seatsLeft <= 4 ? `<span class="badge badge--warning">${f.seatsLeft} seats left</span>` : ''}</span></span><span class="opt__price"><strong>${fmt.inr(f.fare)}</strong><small>per adult</small></span></label>`).join('')}
      <label class="opt"><input type="radio" name="flight" value="" ${dr.skipFlights ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>Skip flights</strong><small>I’ll book my own, or I’m using miles</small></span><span class="opt__price"><strong>₹0</strong></span></label></div>` + nav('Fares are re-checked at checkout');
  };
  R[3] = () => head('Pick your stays', `${fmt.plural(dr.rooms, 'room')} for ${fmt.plural(pax(), 'traveller')} · prices for your nights`) +
    dr.destinations.map((s) => {
      const d = dest(s);
      const n = +dr.nights[s] || 0;
      const hs = hotelsFor(s).sort((a, b) => b.rating - a.rating);
      const sel = dr.hotels[s];
      if (!hs.length) return `<div class="hotel-dest"><div class="hotel-dest__head"><h3>${e(d.name)} · ${n}N</h3></div><div class="note">${I('info')}<span>Our team hand-picks stays in ${e(d.name)} — we’ll add 2–3 options to your quotation.</span></div></div>`;
      return `<div class="hotel-dest"><div class="hotel-dest__head"><h3>${e(d.name)} · ${fmt.plural(n, 'night')}</h3>${sel ? `<span class="badge badge--success">${I('check', 'icon--sm')} Selected</span>` : '<span class="badge badge--warning">Choose one</span>'}</div><div class="opt-list" role="radiogroup" aria-label="Hotels in ${e(d.name)}">${hs.map((h) => {
        const room = sel?.hotelId === h.id ? h.rooms.find((r) => r.id === sel.roomId) : h.rooms.slice().sort((a, b) => a.price - b.price)[0];
        return `<label class="opt opt--media"><input type="radio" name="hotel:${s}" value="${h.id}" ${sel?.hotelId === h.id ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><img class="opt__img" src="${TCV.paths.url(h.image + '-400.webp')}" alt="" width="84" height="64" loading="lazy"><span class="opt__main"><strong>${e(h.name)}</strong><small>${'★'.repeat(h.stars)} · ${e(h.city)} · ${h.rating}/5 (${fmt.num(h.reviewCount)})</small><span class="rooms-mini" role="group" aria-label="Room type">${h.rooms.map((r) => `<button type="button" data-room="${s}|${h.id}|${r.id}" aria-pressed="${sel?.hotelId === h.id && sel.roomId === r.id}">${e(r.name)} · ${fmt.inr(r.price)}</button>`).join('')}</span></span><span class="opt__price"><strong>${fmt.inr(room.price * n * dr.rooms)}</strong><small>${n}N × ${dr.rooms} room${dr.rooms > 1 ? 's' : ''}</small></span></label>`;
      }).join('')}</div></div>`;
    }).join('') + nav();
  R[4] = () => {
    const sug = suggestVehicle();
    const days = totalNights() + 1;
    return head('Private transfers & sightseeing', `Airport pick-ups, intercity drives and sightseeing for ${days} days · driver, fuel, tolls & parking included`) +
      `<div class="opt-list" role="radiogroup" aria-label="Vehicle">${D.vehicles.map((v) => {
        const fits = pax() <= v.maxPax;
        return `<label class="opt opt--ico ${fits ? '' : 'is-disabled'}">${v.id === sug.id ? '<span class="badge badge--gold opt__badge">Recommended for your group</span>' : ''}<input type="radio" name="vehicle" value="${v.id}" ${dr.vehicle === v.id ? 'checked' : ''} ${fits ? '' : 'disabled'}><span class="opt__radio">${I('check')}</span><span class="opt__ico opt__ico--img">${v.image ? `<img src="${TCV.paths.url(v.image + '-400.webp')}" width="400" height="250" alt="" loading="lazy">` : I(v.seats > 6 ? 'bus' : 'car')}</span><span class="opt__main"><strong>${e(v.name)}</strong><small>${e(v.model)} · ${v.seats} seats · ${v.bags} large bags${fits ? '' : ' · too small for your group'}</small></span><span class="opt__price"><strong>${fmt.inr(v.ratePerDay * days)}</strong><small>${fmt.inr(v.ratePerDay)}/day</small></span></label>`;
      }).join('')}
      <label class="opt"><input type="radio" name="vehicle" value="" ${dr.vehicleTouched && !dr.vehicle ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>No private vehicle</strong><small>Shared/SIC transfers or I’ll arrange locally</small></span><span class="opt__price"><strong>₹0</strong></span></label></div>` + nav('Vehicle suggested from group size');
  };
  R[5] = () => head('Make it special', 'Optional extras — add as many as you like.') +
    `<div class="opt-list">${trip.ADDONS.filter((a) => !a.intlOnly || intl()).map((a) => `<label class="opt opt--check opt--ico"><input type="checkbox" name="addon" value="${a.code}" ${dr.addons.includes(a.code) ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__ico">${I(a.icon)}</span><span class="opt__main"><strong>${e(a.name)}</strong><small>${e(a.note)}</small></span><span class="opt__price"><strong>${fmt.inr(a.per === 'pax' ? a.price * pax() : a.price)}</strong><small>${a.per === 'pax' ? `${fmt.inr(a.price)} × ${pax()}` : 'per trip'}</small></span></label>`).join('')}</div>` + nav();
  R[6] = () => {
    const f = dr.flight && D.flights.find((x) => x.id === dr.flight.id);
    const v = D.vehicles.find((x) => x.id === dr.vehicle);
    const hotels = dr.destinations.map((s) => { const h = D.hotels.find((x) => x.id === dr.hotels[s]?.hotelId); return h ? h.name : null; }).filter(Boolean);
    const rows = [
      ['map-pin', 'Destinations', dr.destinations.map((s) => `${dest(s).name} (${dr.nights[s]}N)`).join(' → '), 0],
      ['calendar', 'Dates & travellers', `${fmt.date(dr.start)} · ${totalNights()}N/${totalNights() + 1}D · ${fmt.plural(dr.adults, 'adult')}${dr.children ? ', ' + fmt.plural(dr.children, 'child', 'children') : ''} · ${fmt.plural(dr.rooms, 'room')}`, 1],
      ['plane', 'Flights', f ? `${f.airline} ${f.code}${dr.flight.return ? ' + return' : ' (one-way)'}` : dr.skipFlights ? 'Not included' : 'Team will add the best option', 2],
      ['hotel', 'Hotels', hotels.length ? hotels.join(', ') : 'Team will suggest stays', 3],
      ['car', 'Transfers', v ? `${v.name} · ${totalNights() + 1} days` : 'Not included', 4],
      ['sparkles', 'Add-ons', dr.addons.length ? dr.addons.map((c) => trip.ADDONS.find((a) => a.code === c)?.name).filter(Boolean).join(', ') : 'None', 5],
    ];
    return head('Review your trip', isB2b ? 'Check everything, then book for your customer or send a brief to sales.' : 'Check everything, then book instantly or ask an expert to fine-tune it.') +
      `<div class="recap">${rows.map(([ic, t, v2, s]) => `<div class="recap__row"><span class="recap__ico">${I(ic)}</span><div><small>${t}</small><strong>${e(v2)}</strong></div><button type="button" data-goto="${s}">Edit</button></div>`).join('')}</div>
      <div class="cta-pair">
        <button class="cta-card cta-card--primary" type="button" data-book><strong>${I('zap')} ${isB2b ? 'Book for customer' : 'Book now'}</strong><small>${isB2b ? 'Continue to partner checkout at your net rate.' : 'Secure your prices today — pay in full or 25% advance.'}</small></button>
        <button class="cta-card" type="button" data-quote><strong>${I('message-square')} ${isB2b ? 'Request sales quotation' : 'Request a quotation'}</strong><small>${isB2b ? 'Creates an ENQ- + CRM custom package for the planner.' : 'Free · an expert refines it and replies within 24 hours.'}</small></button>
      </div>
      ${isB2b ? '' : `<p class="text-center mt-4"><a class="link" href="trip-summary.html">${I('file-text', 'icon--sm')} See the full itemised summary</a></p>`}` + nav();
  };

  /* ---------- validation ---------- */
  function check(step) {
    if (step === 0) {
      if (!dr.destinations.length) return 'Pick at least one destination.';
    }
    if (step === 1) {
      if (!dr.start) return 'Choose your start date.';
      if (dr.rooms * 4 < dr.adults) return `${dr.adults} adults need at least ${Math.ceil(dr.adults / 4)} rooms (max 4 per room).`;
    }
    if (step === 2 && flightsFor().length && !dr.flight && !dr.skipFlights) return 'Choose a flight, or pick “Skip flights”.';
    if (step === 3) {
      const miss = dr.destinations.filter((s) => hotelsFor(s).length && !dr.hotels[s]);
      if (miss.length) return `Choose a hotel in ${miss.map((s) => dest(s).name).join(' & ')}.`;
    }
    return '';
  }

  function render(focus) {
    if (dr.step === 4 && !dr.vehicleTouched && !dr.vehicle) dr.vehicle = suggestVehicle().id;
    panel.innerHTML = R[dr.step]();
    ui.bind(panel);
    stepper();
    summary();
    const fp = $('#b-start')?._flatpickr;
    if (fp) fp.config.onChange.push((sel) => { dr.start = sel[0] ? new Date(sel[0].getTime() - sel[0].getTimezoneOffset() * 6e4).toISOString() : null; save(); $('#b-start').closest('.field').querySelector('.field__hint').textContent = dr.start ? `Back on ${fmt.date(new Date(new Date(dr.start).getTime() + totalNights() * 864e5))} · ${totalNights()}N/${totalNights() + 1}D` : ''; });
    if (window.gsap && !TCV.motion.reduced) gsap.from(panel.children, { autoAlpha: 0, y: 12, stagger: 0.04, duration: 0.35, clearProps: 'all' });
    if (focus) { panel.querySelector('h2')?.setAttribute('tabindex', '-1'); panel.querySelector('h2')?.focus({ preventScroll: true }); window.scrollTo({ top: $('.bk-layout').offsetTop - 90, behavior: TCV.motion.reduced ? 'auto' : 'smooth' }); }
  }
  function go(n) {
    if (n > dr.step) {
      for (let s = dr.step; s < n; s++) { const msg = check(s); if (msg) { dr.step = s; render(); ui.toast(msg, { type: 'warning' }); return; } }
    }
    dr.step = n;
    dr.reached = Math.max(dr.reached, n);
    save();
    render(true);
  }

  /* ---------- events ---------- */
  panel.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.name === 'region') { region = t.value; render(); return; }
    if (t.name === 'dest') {
      if (t.checked && dr.destinations.length >= 4) { t.checked = false; ui.toast('Up to 4 destinations per trip — remove one to add another.', { type: 'warning' }); return; }
      dr.destinations = t.checked ? [...dr.destinations, t.value] : dr.destinations.filter((s) => s !== t.value);
      if (t.checked && !dr.nights[t.value]) dr.nights[t.value] = 3;
      if (!t.checked) delete dr.hotels[t.value];
      dr.flight = null;
      save(); render(); return;
    }
    if (t.name === 'origin') { dr.origin = t.value; dr.flight = null; save(); return; }
    if (t.name === 'flight') { dr.skipFlights = !t.value; const f = D.flights.find((x) => x.id === t.value); dr.flight = f ? { id: f.id, fare: f.fare, return: $('[name="ret"]', panel)?.checked !== false } : null; save(); return; }
    if (t.name === 'ret') { if (dr.flight) dr.flight.return = t.checked; save(); return; }
    if (t.name.startsWith('hotel:')) { const s = t.name.slice(6); const h = D.hotels.find((x) => x.id === t.value); const fit = h.rooms.filter((r) => r.occupancy * dr.rooms >= pax()).sort((a, b) => a.price - b.price)[0] || h.rooms[0]; dr.hotels[s] = { hotelId: h.id, roomId: fit.id }; save(); render(); return; }
    if (t.name === 'vehicle') { dr.vehicle = t.value || null; dr.vehicleTouched = true; save(); return; }
    if (t.name === 'addon') { dr.addons = $$('[name="addon"]:checked', panel).map((x) => x.value); save(); }
  });
  panel.addEventListener('click', (ev) => {
    const inc = ev.target.closest('[data-inc]');
    if (inc) {
      const k = inc.dataset.inc, d = +inc.dataset.step;
      if (k.startsWith('n:')) dr.nights[k.slice(2)] = Math.max(1, Math.min(14, (+dr.nights[k.slice(2)] || 3) + d));
      else {
        const lim = { adults: [1, 12], children: [0, 6], rooms: [1, 6] }[k];
        dr[k] = Math.max(lim[0], Math.min(lim[1], dr[k] + d));
        if (k === 'adults' && dr.rooms < Math.ceil(dr.adults / 4)) dr.rooms = Math.ceil(dr.adults / 4);
        if (!dr.vehicleTouched) dr.vehicle = null;
      }
      save(); render(); return;
    }
    const og = ev.target.closest('[data-origin]');
    if (og) { dr.origin = og.dataset.origin; dr.flight = null; save(); render(); return; }
    const rm = ev.target.closest('[data-remove]');
    if (rm) { dr.destinations = dr.destinations.filter((s) => s !== rm.dataset.remove); delete dr.hotels[rm.dataset.remove]; dr.flight = null; save(); render(); return; }
    const room = ev.target.closest('[data-room]');
    if (room) { ev.preventDefault(); const [s, hid, rid] = room.dataset.room.split('|'); dr.hotels[s] = { hotelId: hid, roomId: rid }; save(); render(); return; }
    if (ev.target.closest('[data-next]')) return go(dr.step + 1);
    if (ev.target.closest('[data-prev]')) return go(dr.step - 1);
    const g = ev.target.closest('[data-goto]');
    if (g) return go(+g.dataset.goto);
    if (ev.target.closest('[data-book]')) return book();
    if (ev.target.closest('[data-quote]')) return requestQuote();
  });
  $('[data-stepper-nav]').addEventListener('click', (ev) => { const g = ev.target.closest('[data-goto]'); if (g) go(+g.dataset.goto); });
  $('[data-bar-next]').addEventListener('click', () => (dr.step === 6 ? book() : go(dr.step + 1)));
  $('[data-open-sum]')?.addEventListener('click', () => ui.openDrawer('sum-drawer'));

  function book() {
    for (let s = 0; s < 6; s++) { const msg = check(s); if (msg) { dr.step = s; render(true); ui.toast(msg, { type: 'warning' }); return; } }
    if (isB2b) {
      const gate = TCV.b2b.canBook(b2bCtx);
      if (!gate.ok) { ui.toast(gate.msg, { type: 'warning' }); return; }
      const q = quoteNow();
      store.set('b2b_cart', { ...dr, type: 'custom', retailTotal: q.retailTotal, addedAt: Date.now() });
      return TCV.go('b2b/checkout.html?src=builder');
    }
    store.set('cart', { ...dr, type: 'custom', addedAt: Date.now() });
    TCV.go('b2c/checkout.html?src=builder');
  }

  async function requestQuote() {
    for (let s = 0; s < 6; s++) { const msg = check(s); if (msg) { dr.step = s; render(true); ui.toast(msg, { type: 'warning' }); return; } }
    if (!isB2b) return TCV.go('b2c/trip-summary.html?quote=1');
    const q = quoteNow();
    const info = trip.describe(dr, D);
    const id = api.nextId('ENQ-', 2300);
    const lid = api.nextId('L-', 2300);
    const cpid = api.nextId('CP-', 200);
    const destLabel = info.title.replace(/^Custom /, '').replace(/ trip$/, '');
    const notes = `Built in B2B wizard · ${info.nights}N · ${dr.adults}A${dr.children ? '+' + dr.children + 'C' : ''} · net ${fmt.inr(q.total)}`;
    await api.create('leads', { id: lid, name: b2bCtx.s.name, email: b2bCtx.s.email, phone: b2bCtx.p.phone || '', source: 'B2B', stage: 'New', destination: destLabel, value: q.total, assignedTo: 'U-007', partnerId: b2bCtx.p.id, notes, createdOffset: 0 });
    await api.create('enquiries', {
      id, partnerId: b2bCtx.p.id, partner: b2bCtx.p.company, status: 'New', customer: `${b2bCtx.s.name} (builder)`, phone: '', email: b2bCtx.s.email,
      destination: destLabel, travelOffset: info.start ? Math.round((new Date(info.start) - new Date().setHours(0, 0, 0, 0)) / 864e5) : 30,
      nights: info.nights, pax: { adults: dr.adults, children: dr.children || 0 }, budget: q.total, notes, packageId: null, bookingId: null,
      createdOffset: 0, quote: null, thread: [{ by: 'partner', atOffset: 0, text: notes }], leadId: lid, createdAt: new Date().toISOString(),
    });
    await api.create('custompackages', {
      id: cpid, channel: 'B2B', partnerId: b2bCtx.p.id, customer: b2bCtx.s.name, phone: b2bCtx.p.phone || '', email: b2bCtx.s.email,
      status: 'Requested', title: info.title, destinations: dr.destinations, nights: dr.nights, adults: dr.adults, children: dr.children || 0,
      travelOffset: info.start ? Math.round((new Date(info.start) - new Date().setHours(0, 0, 0, 0)) / 864e5) : 30,
      budget: q.total, quoteAmount: null, assignedTo: null, source: 'B2B · Trip builder', notes, draft: dr,
      priced: { total: q.total, retailTotal: q.retailTotal, lines: q.lines }, enquiryId: id, leadId: lid, createdOffset: 0, createdAt: new Date().toISOString(),
    });
    store.remove(DRAFT_KEY);
    ui.toast(`${id} sent — CRM Custom packages ${cpid}`, { type: 'success', title: 'Quotation requested' });
    setTimeout(() => (location.href = TCV.paths.url('b2b/enquiry.html?id=' + id)), 700);
  }

  render();
});
