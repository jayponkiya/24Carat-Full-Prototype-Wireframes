/**
 * Flights — search (one-way / return / multi), nearby-date fare strip, filters (stops, time, airline, refundable),
 * sort tabs, fare-details drawer, select → fare re-check modal (price may change) → checkout (Phase 3).
 */
TCV.ready(async ({ api, ui, fmt, disc, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = disc.icon;
  const panel = $('[data-filters]');
  const list = $('[data-results]');
  ui.skeleton(list, 4, 'row');
  disc.crumbs($('[data-crumbs]'), [{ name: 'Flights', href: 'b2c/flights.html' }]);

  const AIRPORTS = { BOM: 'Mumbai', DEL: 'Delhi', AMD: 'Ahmedabad', BLR: 'Bengaluru', COK: 'Kochi', GOX: 'Goa (Mopa)', SXR: 'Srinagar', DXB: 'Dubai', DPS: 'Bali (Denpasar)', BKK: 'Bangkok', SIN: 'Singapore', MLE: 'Malé', IST: 'Istanbul', KUL: 'Kuala Lumpur' };
  const { data: base } = await api.get('flights'); // API: GET /api/v1/flights/search?from=&to=&date=  (supplier: TBO/TripJack)
  const form = $('[data-flight-search]');
  $$('[data-airports]', form).forEach((s) => (s.innerHTML = Object.entries(AIRPORTS).map(([c, n]) => `<option value="${c}">${n} (${c})</option>`).join('')));
  const p = disc.params();
  form.from.value = p.get('from') || 'BOM';
  form.to.value = p.get('to') || 'DXB';
  if (p.get('trip')) $$('[name="trip"]', form).forEach((r) => (r.checked = r.value === p.get('trip')));
  const AL = [...new Set(base.map((f) => f.airline))];
  $('[data-airline-opts]').innerHTML = AL.map((a) => `<label class="check"><input type="checkbox" name="airline" value="${e(a)}"> ${e(a)}</label>`).join('');

  let sort = 'cheapest';
  let date = p.get('date') ? new Date(p.get('date').split(' to ')[0]) : fmt.toDate(12);
  if (isNaN(date)) date = fmt.toDate(12);
  setTimeout(() => { const fp = $('[data-flight-date]')._flatpickr; if (fp) { syncTrip(); fp.setDate(p.get('date') ? p.get('date').split(' to ') : date, false); } }, 50);

  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const durMin = (d) => { const m = d.match(/(\d+)h\s*(\d+)?/); return +m[1] * 60 + +(m[2] || 0); };
  const slot = (t) => { const m = mins(t); return m < 360 ? 'early' : m < 720 ? 'morning' : m < 1080 ? 'afternoon' : 'night'; };
  // Deterministic per-date fare variation so the strip and results agree
  const dayFactor = (d) => 0.88 + (((d.getDate() * 7 + d.getMonth() * 3) % 9) / 30);
  const route = () => base.filter((f) => f.from === form.from.value && f.to === form.to.value);
  const priced = (d) => route().map((f) => ({ ...f, fare: Math.round((f.fare * dayFactor(d)) / 50) * 50 }));

  function syncTrip() {
    const trip = form.trip.value;
    const fp = $('[data-flight-date]')._flatpickr;
    if (fp) fp.set('mode', trip === 'return' ? 'range' : 'single');
    $('[data-date-label]').textContent = trip === 'return' ? 'Depart – return' : 'Departure';
    $('[data-multi]').hidden = trip !== 'multi';
  }
  $$('[name="trip"]', form).forEach((r) => r.addEventListener('change', () => { syncTrip(); $('[data-flight-date]')._flatpickr?.clear(); }));

  function strip() {
    const days = [-3, -2, -1, 0, 1, 2, 3].map((o) => new Date(date.getTime() + o * 864e5)).filter((d) => d >= fmt.toDate(1));
    const mins = days.map((d) => { const r = priced(d); return r.length ? Math.min(...r.map((x) => x.fare)) : null; });
    const low = Math.min(...mins.filter(Boolean));
    $('[data-date-strip]').innerHTML = days.map((d, i) => `<button type="button" aria-pressed="${d.toDateString() === date.toDateString()}" class="${mins[i] === low ? 'is-cheap' : ''}" data-day="${d.toISOString()}"><span>${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span><small>${mins[i] ? fmt.inr(mins[i]) : '—'}</small></button>`).join('');
  }
  $('[data-date-strip]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-day]'); if (!b) return; date = new Date(b.dataset.day); $('[data-flight-date]')._flatpickr?.setDate(date, false); render(); });

  let rows = [];
  async function render(loading) {
    if (loading) { ui.skeleton(list, 4, 'row'); await new Promise((r) => setTimeout(r, 500)); }
    const f = disc.readFilters(panel);
    rows = priced(date).filter((x) => (!f.stops.length || f.stops.includes(String(x.stops))) && (!f.slot.length || f.slot.includes(slot(x.depart))) && (!f.airline.length || f.airline.includes(x.airline)) && (!f.refundable.length || x.refundable));
    const S = { cheapest: (a, b) => a.fare - b.fare, fastest: (a, b) => durMin(a.duration) - durMin(b.duration), earliest: (a, b) => mins(a.depart) - mins(b.depart) };
    rows.sort(S[sort]);
    $$('[data-hits],[data-count-btn]').forEach((el) => (el.textContent = rows.length));
    $('[data-route-label]').textContent = `· ${AIRPORTS[form.from.value]} → ${AIRPORTS[form.to.value]} · ${fmt.date(date)}`;
    const chips = [...f.stops.map((s) => ['stops', s, s === '0' ? 'Non-stop' : '1 stop']), ...f.slot.map((s) => ['slot', s, { early: 'Before 6 AM', morning: 'Morning', afternoon: 'Afternoon', night: 'Night' }[s]]), ...f.airline.map((a) => ['airline', a, a]), ...(f.refundable.length ? [['refundable', '1', 'Refundable']] : [])];
    $('[data-active]').innerHTML = chips.map(([k, v, l]) => `<button class="chip" type="button" data-rm="${k}" data-v="${e(v)}" aria-label="Remove ${e(l)}">${e(l)} ${I('x', 'icon--sm')}</button>`).join('');
    strip();
    if (!rows.length) {
      const none = !route().length;
      list.innerHTML = `<div class="empty"><span class="empty__icon">${I('plane', 'icon--xl')}</span><p class="empty__title">${none ? 'No direct inventory on this route yet' : 'No flights match these filters'}</p><p>${none ? 'Try Mumbai → Dubai, Delhi → Bali or Mumbai → Singapore — or ask us for a fare quote.' : 'Remove a filter to see more options.'}</p><div class="cluster">${none ? `<a class="btn btn--accent" href="enquiry.html?type=flights">Request a quote</a>` : `<button class="btn btn--outline" type="button" data-clear>Clear filters</button>`}</div></div>`;
      return;
    }
    const cheapest = Math.min(...rows.map((x) => x.fare));
    const fastest = Math.min(...rows.map((x) => durMin(x.duration)));
    list.innerHTML = rows.map((x) => {
      const code = x.code.split(' ')[0];
      const next = mins(x.arrive) < mins(x.depart);
      return `<article class="flight" data-id="${x.id}">
        <div class="flight__al"><span class="al-logo al-logo--${code}" aria-hidden="true">${code}</span><div><strong>${e(x.airline)}</strong><small>${e(x.code)} · ${e(x.cabin || 'Economy')}</small></div></div>
        <div class="flight__route"><div><strong>${x.depart}</strong><small>${x.from}</small></div><div class="flight__line"><span>${x.duration}</span><i class="${x.stops ? 'has-stop' : ''}"></i><span>${x.stops ? `1 stop · ${x.via}` : 'Non-stop'}</span></div><div><strong>${x.arrive}${next ? '<sup>+1</sup>' : ''}</strong><small>${x.to}</small></div></div>
        <div class="flight__price"><strong>${fmt.inr(x.fare)}</strong><small>per adult</small><button class="btn btn--accent btn--sm" type="button" data-select="${x.id}">Select</button></div>
        <div class="flight__tags">${x.fare === cheapest ? '<span class="badge badge--success">Cheapest</span>' : ''}${durMin(x.duration) === fastest ? '<span class="badge badge--info">Fastest</span>' : ''}<span class="badge">${I('luggage', 'icon--sm')}${x.baggage} check-in</span><span class="badge ${x.refundable ? 'badge--success' : ''}">${x.refundable ? 'Refundable' : 'Non-refundable'}</span>${x.seatsLeft <= 4 ? `<span class="badge badge--warning">${x.seatsLeft} seats left</span>` : ''}<button type="button" data-details="${x.id}">Fare details ${I('chevron-right', 'icon--sm')}</button></div>
      </article>`;
    }).join('');
    if (window.gsap && !TCV.motion.reduced) gsap.from(list.children, { autoAlpha: 0, y: 14, stagger: 0.035, duration: 0.4, clearProps: 'all' });
  }

  const pax = () => ({ 1: [1, 0], 2: [2, 0], 3: [3, 0], 4: [2, 2] })[form.pax.value];
  function fareBreak(x) {
    const [a, c] = pax();
    const baseFare = Math.round(x.fare * 0.78), tax = x.fare - baseFare;
    const child = Math.round(x.fare * 0.9);
    const conv = 299 * (a + c);
    return { a, c, baseFare, tax, child, conv, total: x.fare * a + child * c + conv };
  }
  function details(x) {
    const b = fareBreak(x);
    $('[data-fare-body]').innerHTML = `<div class="stack"><div class="flight__al"><span class="al-logo al-logo--${x.code.split(' ')[0]}">${x.code.split(' ')[0]}</span><div><strong>${e(x.airline)} · ${e(x.code)}</strong><small>${AIRPORTS[x.from]} → ${AIRPORTS[x.to]} · ${fmt.date(date)}</small></div></div>
      <h3 class="h5">Fare breakup</h3><div class="fare-sum"><div><span>Base fare × ${b.a} adult${b.a > 1 ? 's' : ''}</span><span>${fmt.inr(b.baseFare * b.a)}</span></div><div><span>Taxes &amp; airline fees</span><span>${fmt.inr(b.tax * b.a)}</span></div>${b.c ? `<div><span>Children × ${b.c}</span><span>${fmt.inr(b.child * b.c)}</span></div>` : ''}<div><span>Convenience fee</span><span>${fmt.inr(b.conv)}</span></div><div class="is-total"><span>Total</span><span>${fmt.inr(b.total)}</span></div></div>
      <h3 class="h5">Baggage</h3><ul class="ticks"><li>${I('luggage')}Check-in: ${x.baggage} per adult</li><li>${I('briefcase')}Cabin: 7 kg, one piece</li></ul>
      <h3 class="h5">Fare rules</h3><table class="policy-table"><tbody><tr><td>Cancellation</td><td>${x.refundable ? '₹3,500 + ₹500 service fee' : 'Non-refundable (taxes refunded)'}</td></tr><tr><td>Date change</td><td>${x.refundable ? '₹2,250 + fare difference' : '₹3,000 + fare difference'}</td></tr><tr><td>No-show</td><td>Taxes only refunded</td></tr></tbody></table>
      <p class="text-xs text-muted">Airline rules apply; final rules are shown again before payment.</p></div>`;
    $('[data-fare-foot]').innerHTML = `<button class="btn btn--accent btn--block" type="button" data-select="${x.id}">Select · ${fmt.inr(b.total)}</button>`;
    ui.openDrawer('fare-drawer');
  }

  async function select(x) {
    if ($('#fare-drawer').classList.contains('is-open')) ui.closeDrawer('fare-drawer');
    const m = ui.modal({ title: 'Re-checking live fare', size: 'sm', body: `<div class="recheck"><span class="recheck__spin" aria-hidden="true"></span><p>Confirming seats and price with ${e(x.airline)}…</p></div>` });
    await new Promise((r) => setTimeout(r, 1400)); // API: POST /api/v1/flights/recheck
    // Demo rule: every 3rd re-check of a non-refundable fare comes back higher
    const n = store.update('recheck_count', (c) => (c || 0) + 1, 0);
    const changed = !x.refundable && n % 3 === 0;
    const newFare = changed ? x.fare + Math.round((x.fare * 0.06) / 50) * 50 : x.fare;
    const body = m.querySelector('.modal__body');
    const foot = document.createElement('div');
    foot.className = 'modal__foot';
    if (changed) {
      m.querySelector('.modal__title').textContent = 'The fare has changed';
      body.innerHTML = `<div class="recheck"><span class="empty__icon">${I('triangle-alert', 'icon--xl')}</span><p>The airline updated this fare while you were browsing.</p><div class="price-diff"><s>${fmt.inr(x.fare)}</s>${I('arrow-right')}<strong>${fmt.inr(newFare)}</strong></div><p class="text-sm text-muted">per adult · difference ${fmt.inr(newFare - x.fare)}</p></div>`;
      foot.innerHTML = `<button class="btn btn--ghost" type="button" data-modal-close>Choose another flight</button><button class="btn btn--accent" type="button" data-continue>Continue at ${fmt.inr(newFare)}</button>`;
    } else {
      m.querySelector('.modal__title').textContent = 'Fare confirmed';
      body.innerHTML = `<div class="recheck"><span class="enq-done__icon">${I('circle-check', 'icon--xl')}</span><p><strong>${fmt.inr(x.fare)}</strong> per adult is still available. Seats are held for 15 minutes.</p></div>`;
      foot.innerHTML = `<button class="btn btn--accent btn--block" type="button" data-continue>Continue to traveller details</button>`;
    }
    m.querySelector('.modal__dialog').appendChild(foot);
    ui.bind(foot);
    foot.querySelector('[data-continue]').addEventListener('click', () => {
      ui.closeModal(m);
      const [a, c] = pax();
      disc.cart({ type: 'flight', id: x.id, title: `${x.airline} ${x.code} · ${x.from} → ${x.to}`, date: date.toISOString(), adults: a, children: c, fare: newFare, cabin: form.cabin.value, trip: form.trip.value });
    });
  }

  list.addEventListener('click', (ev) => {
    const d = ev.target.closest('[data-details]');
    if (d) return details(rows.find((x) => x.id === d.dataset.details));
    const s = ev.target.closest('[data-select]');
    if (s) select(rows.find((x) => x.id === s.dataset.select));
  });
  $('#fare-drawer').addEventListener('click', (ev) => { const s = ev.target.closest('[data-select]'); if (s) select(rows.find((x) => x.id === s.dataset.select)); });
  $('[data-sort-tabs]').addEventListener('tcv:tab', (ev) => { sort = ev.detail.tab; render(); });
  panel.addEventListener('change', () => render());
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (form.from.value === form.to.value) { ui.toast('Origin and destination can’t be the same.', { type: 'error' }); return; }
    if (form.trip.value === 'multi') { ui.toast('Multi-city requests are confirmed by our team — use the link below the search.', { title: 'Multi-city' }); return; }
    const fp = $('[data-flight-date]')._flatpickr;
    if (fp?.selectedDates[0]) date = fp.selectedDates[0];
    if (form.trip.value === 'return' && fp?.selectedDates.length < 2) { fp.open(); ui.toast('Pick your return date too.', { type: 'warning' }); return; }
    store.set('last_search', { type: 'flights', from: form.from.value, to: form.to.value, date: date.toISOString(), at: Date.now() });
    history.replaceState(null, '', `?from=${form.from.value}&to=${form.to.value}&date=${fmt.iso(Math.round((date - fmt.toDate(0)) / 864e5))}${TCV.paths.isFile ? '&fallback=1' : ''}`);
    render(true);
  });
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-clear]')) { $$('input', panel).forEach((el) => (el.checked = false)); render(); return; }
    const rm = ev.target.closest('[data-rm]');
    if (rm) { $$(`[name="${rm.dataset.rm}"]`, panel).forEach((el) => { if (el.value === rm.dataset.v) el.checked = false; }); render(); }
  });
  disc.filterSheet(panel);
  render();
});
