/**
 * Sales quote builder — Sembark-style sections (Hotels / Transport / Flights / Visa / Other)
 * + markup, GST, FOC, pricing strategy. Draft autosaves; Send quote → My Trips › Custom plans.
 * API: POST /api/v1/admin/custom-packages/:id/quote
 */
TCV.ready(async ({ fmt, crm, api, ui, trip, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  const D = await trip.load();
  const [cps, customers] = await Promise.all([crm.list('custompackages'), crm.list('customers')]);
  const req = id ? cps.find((c) => c.id === id) : null;
  if (id && !req) { root.innerHTML = `<div class="card-box empty"><p class="empty__title">Request ${e(id)} not found</p><a class="btn btn--accent" href="custom-packages.html">Back to custom packages</a></div>`; return; }
  if (req && ['Booked', 'Accepted'].includes(req.status)) { root.innerHTML = `<div class="card-box empty"><span class="empty__icon">${I('lock', 'icon--xl')}</span><p class="empty__title">${req.id} is ${req.status.toLowerCase()}</p><p>The customer has accepted this quote, so it can’t be changed. Amend the booking instead.</p><a class="btn btn--accent" href="custom-package.html?id=${req.id}">Open request</a></div>`; return; }
  const me = crm.me();
  const draftKey = `cpq_${id || 'new'}`;
  const isIntl = () => S.destinations.some((s) => D.destinations.find((d) => d.slug === s)?.type === 'international');
  const dn = (s) => D.destinations.find((d) => d.slug === s)?.name || s;
  const SECTIONS = [
    { key: 'Hotels', title: 'Hotels', hint: 'Add hotel rooms with meal plan and nights. Net = what we pay the supplier.', add: 'hotel', icon: 'hotel', extra: { key: 'Hotels extras', label: 'Any special inclusions in hotels', hint: 'e.g. honeymoon cake, special dinner', add: 'addon' } },
    { key: 'Transfers', title: 'Transports and Activities', hint: 'Cabs, transfers and activities at net cost.', add: 'vehicle', icon: 'car', extra: { key: 'Transfers extras', label: 'Any extra or sightseeing in transportation', hint: 'Side trips requested by the guest', add: 'custom' } },
    { key: 'Flights', title: 'Flight Details', hint: 'Manual fares from our catalogue (API booking comes in real build).', add: 'flight', icon: 'plane' },
    { key: 'Visa', title: 'Visa Details', hint: 'Visa fees if included in this package.', add: 'visa', icon: 'file-check' },
    { key: 'Services', title: 'Any other special service for this trip', hint: 'Off-road dinner, trek, insurance — anything package-wide.', add: 'custom', icon: 'sparkles' },
  ];
  const groupOf = (l) => {
    if (l.group === 'Add-ons' || l.group === 'Hotels extras') return 'Hotels extras';
    if (l.group === 'Transfers extras') return 'Transfers extras';
    if (['Hotels', 'Transfers', 'Flights', 'Visa', 'Services'].includes(l.group)) return l.group;
    return 'Services';
  };
  const linesIn = (...keys) => S.lines.map((l, i) => ({ l, i })).filter(({ l }) => keys.includes(groupOf(l)));
  const sumNet = (rows) => rows.reduce((a, { l }) => a + l.net * l.qty, 0);

  /* ---------- state ---------- */
  const fromRequest = () => {
    const lines = (req?.quote?.netLines) || (req?.priced?.lines || req?.quote?.lines || []).map((l) => ({ group: l.group || 'Services', label: l.label, detail: l.detail || '', net: Math.round((l.amount || 0) * 0.88 / 100) * 100, qty: 1 }));
    return {
      customerId: req?.customerId || '', customer: req?.customer || '', phone: req?.phone || '', email: req?.email || '',
      destinations: req?.destinations || [], nights: { ...(req?.nights || {}) }, start: fmt.iso(req?.travelOffset ?? 30), adults: req?.adults || 2, children: req?.children || 0,
      lines, marginPct: req?.quote?.marginPct ?? 12, note: req?.quote?.note || '', validDays: 5, budget: req?.budget || 0,
      pricingStrategy: req?.quote?.pricingStrategy || 'overall', foc: req?.quote?.foc || 0, gstIncluded: req?.quote?.gstIncluded !== false,
      taxOn: req?.quote?.taxOn || 'cost_plus_markup', sameCab: true, internalNote: req?.quote?.internalNote || '',
    };
  };
  const S = store.get(draftKey) || fromRequest();
  if (S.pricingStrategy == null) Object.assign(S, { pricingStrategy: 'overall', foc: 0, gstIncluded: true, taxOn: 'cost_plus_markup', sameCab: true, internalNote: '' });
  const persist = () => store.set(draftKey, S);
  const pax = () => Math.max(1, S.adults + S.children - (+S.foc || 0));
  const billablePax = () => Math.max(1, S.adults + S.children);
  const totalNights = () => Object.values(S.nights).reduce((a, n) => a + +n, 0);

  function calc() {
    const net = S.lines.reduce((a, l) => a + l.net * l.qty, 0);
    const margin = Math.round(net * S.marginPct / 100);
    const base = S.taxOn === 'only_markup' ? margin : net + margin;
    const gst = Math.round(base * 0.05);
    const sell = net + margin;
    const tcs = isIntl() ? Math.round((sell + (S.gstIncluded ? 0 : gst)) * 0.05) : 0;
    const total = S.gstIncluded ? sell + tcs : sell + gst + tcs;
    const per = Math.round(total / pax());
    return { net, margin, sell, gst, tcs, total, per, billable: billablePax() };
  }

  /* ---------- render ---------- */
  function lineRow({ l, i }, icon) {
    return `<div class="svc"><span class="svc__ico">${I(icon)}</span><div><strong>${e(l.label)}</strong><small>${e(l.detail || l.group)}</small></div><label class="sr-only" for="ln-${i}">Net cost</label><input class="input" id="ln-${i}" type="number" min="0" step="100" data-net="${i}" value="${l.net}"><label class="sr-only" for="lq-${i}">Quantity</label><input class="input input--sm" id="lq-${i}" type="number" min="1" max="50" data-qty="${i}" value="${l.qty}" title="Quantity"><button class="icon-btn" type="button" data-rm="${i}" aria-label="Remove ${e(l.label)}">${I('trash-2')}</button></div>`;
  }
  function sectionBlock(sec) {
    const rows = linesIn(sec.key);
    const total = sumNet(rows);
    const extra = sec.extra ? (() => {
      const er = linesIn(sec.extra.key, sec.extra.key === 'Hotels extras' ? 'Add-ons' : sec.extra.key);
      return `<div class="quote-sec__extra"><h3 class="h6">${e(sec.extra.label)}</h3><p class="text-sm text-muted">${e(sec.extra.hint)}</p>
        <div class="cluster mb-2"><button class="btn btn--outline btn--sm" type="button" data-add="${sec.extra.add}" data-group="${sec.extra.key}">${I('plus')} Add Service</button></div>
        <div class="svc-list">${er.map((r) => lineRow(r, 'sparkles')).join('') || ''}</div></div>`;
    })() : '';
    const cab = sec.key === 'Transfers' ? `<label class="check quote-sec__cab"><input type="checkbox" data-s="sameCab" ${S.sameCab ? 'checked' : ''}> Same Cab Type for All</label>` : '';
    return `<section class="card-box quote-sec"><div class="card-box__head"><div><h2>${I(sec.icon)} ${e(sec.title)}</h2><p class="text-sm text-muted m-0">${e(sec.hint)}</p></div>
      <div class="cluster"><button class="btn btn--accent btn--sm" type="button" data-add="${sec.add}" data-group="${sec.key}">${I('plus')} Add ${sec.key === 'Transfers' ? 'Services' : sec.title.replace(/ Details$/, '')}</button>
      <button class="btn btn--ghost btn--sm" type="button" data-prices="${sec.key}" title="Demo: prices come from supplier catalogue">${I('banknote')} Get Prices</button></div></div>
      ${cab}<div class="svc-list">${rows.map((r) => lineRow(r, sec.icon)).join('') || `<p class="text-sm text-muted m-0">Nothing added yet.</p>`}</div>
      ${extra}<p class="quote-sec__total text-sm"><strong>${e(sec.title)} total:</strong> ${rows.length || (sec.extra && linesIn(sec.extra.key, 'Add-ons').length) ? fmt.inr(total + (sec.extra ? sumNet(linesIn(sec.extra.key, 'Add-ons')) : 0)) : 'N/A'}</p></section>`;
  }
  function render() {
    const c = calc();
    const nights = totalNights();
    root.innerHTML = `<div class="detail__main">
      <section class="card-box"><div class="card-box__head"><h2>Basic Details</h2>${req ? `<a class="link text-sm" href="custom-package.html?id=${req.id}">${req.id} · ${crm.badge(req.status)}</a>` : '<span class="badge badge--gold">New quote</span>'}</div>
        <p class="text-sm text-muted">Review trip basics for this quote. You can change nights or pax here without changing the lead record.</p>
        <div class="form-grid">
          ${req?.customerId || req ? `<div class="field span-all"><span class="field__label">Guest / Customer</span><p class="m-0"><strong>${e(S.customer)}</strong> · ${e(S.phone || '')}${S.customerId ? ` · <a class="link" href="customer.html?id=${S.customerId}">${S.customerId}</a>` : ''}</p></div>` : `<div class="field span-all"><label class="field__label" for="q-c">Customer *</label><select class="select" id="q-c" data-s="customerId"><option value="">Select a customer</option>${customers.map((x) => `<option value="${x.id}" ${x.id === S.customerId ? 'selected' : ''}>${e(x.name)} · ${x.id} · ${e(x.city || '')}</option>`).join('')}</select><small class="field__hint">New customer? <a class="link" href="customers.html?new=1">Add them first</a>.</small></div>`}
          <fieldset class="field span-all"><legend class="field__label">Destinations</legend><div class="chip-radio">${D.destinations.map((d) => `<label><input type="checkbox" data-dest="${d.slug}" ${S.destinations.includes(d.slug) ? 'checked' : ''}><span>${e(d.name)}</span></label>`).join('')}</div>
            ${S.destinations.length ? `<div class="cluster mt-3">${S.destinations.map((s) => `<label class="cluster cluster--nowrap text-sm"><span>${e(dn(s))}</span><input class="input input--sm" type="number" min="1" max="20" data-nights="${s}" value="${S.nights[s] || 3}" aria-label="Nights in ${e(dn(s))}"><span class="text-muted">nights</span></label>`).join('')}</div>` : ''}</fieldset>
          <div class="field"><label class="field__label" for="q-d">Start date</label><input class="input" id="q-d" data-s="start" data-date="future" value="${S.start}"></div>
          <div class="field"><span class="field__label">Duration</span><p class="m-0"><strong>${nights || '—'} Nights</strong>${nights ? `, ${nights + 1} Days` : ''}</p></div>
          <div class="field"><label class="field__label" for="q-a">Adults</label><input class="input" id="q-a" type="number" min="1" max="40" data-s="adults" value="${S.adults}"></div>
          <div class="field"><label class="field__label" for="q-ch">Children</label><input class="input" id="q-ch" type="number" min="0" max="20" data-s="children" value="${S.children}"></div>
        </div>
        ${req?.notes || req?.changeRequest ? `<div class="note-card mt-4"><strong>${req.changeRequest ? 'Customer asked for changes' : 'Customer notes'}</strong><p class="m-0">${e(req.changeRequest ? `${(req.changeRequest.what || []).join(', ')}${req.changeRequest.what?.length ? ' — ' : ''}${req.changeRequest.notes}` : req.notes)}</p></div>` : ''}
      </section>
      ${SECTIONS.map(sectionBlock).join('')}
      <section class="card-box"><div class="card-box__head"><h2>Internal comments</h2></div>
        <div class="field"><label class="field__label" for="q-int">Any internal comments for this quote</label><textarea class="textarea" id="q-int" rows="2" data-s="internalNote" placeholder="Ops / sales only — not shared with the customer.">${e(S.internalNote || '')}</textarea></div>
      </section>
    </div>
    <aside class="detail__side"><section class="card-box quote-sum sticky-side"><h2 class="h5">Summary</h2>
      <dl class="mb-3"><dt>Start</dt><dd>${e(fmt.date(S.start))}</dd><dt>Duration</dt><dd>${nights || '—'} N / ${nights ? nights + 1 : '—'} D</dd><dt>Pax</dt><dd>${S.adults}A${S.children ? ` + ${S.children}C` : ''}</dd><dt>Total cost</dt><dd>${fmt.inr(c.net)}</dd></dl>
      <div class="field"><label class="field__label" for="q-ps">Pricing Strategy</label><select class="select" id="q-ps" data-s="pricingStrategy">${crm.opts([['overall', 'Overall'], ['per_person', 'Per-Person'], ['per_component', 'Per-Component'], ['per_component_per_person', 'Per-Component Per-Person']], S.pricingStrategy)}</select></div>
      <div class="field"><label class="field__label" for="q-foc">Total FOC</label><input class="input" id="q-foc" type="number" min="0" max="10" data-s="foc" value="${S.foc || 0}"><small class="field__hint">Free-of-charge pax (excluded from per-person).</small></div>
      <h3 class="h6 mt-4">Set Markup, Tax and Rounding</h3>
      <dl><dt><label for="q-m">Markup ${S.marginPct}%</label></dt><dd class="text-success">+ ${fmt.inr(c.margin)}</dd></dl>
      <input class="range" id="q-m" type="range" min="0" max="30" step="0.5" data-s="marginPct" value="${S.marginPct}" aria-valuetext="${S.marginPct}% markup">
      <div class="margin-meter ${S.marginPct < 8 ? 'is-low' : ''}" aria-hidden="true"><span style="width:${(S.marginPct / 30) * 100}%"></span></div>
      ${S.marginPct < 8 ? `<p class="text-xs text-danger m-0">${I('triangle-alert')} Below the 8% minimum — needs manager approval.</p>` : ''}
      <div class="field mt-3"><label class="field__label" for="q-tax">Tax applied on</label><select class="select" id="q-tax" data-s="taxOn">${crm.opts([['cost_plus_markup', 'Cost + Markup'], ['only_markup', 'Only Markup']], S.taxOn)}</select></div>
      <label class="check mt-2"><input type="checkbox" data-s="gstIncluded" ${S.gstIncluded ? 'checked' : ''}> GST included in selling price (5%)</label>
      <dl class="mt-3"><dt>Selling price</dt><dd>${fmt.inr(c.sell)}</dd><dt>GST 5% ${S.gstIncluded ? '(incl.)' : ''}</dt><dd>${fmt.inr(c.gst)}</dd>${c.tcs ? `<dt>TCS 5% <small class="text-muted">(claimable)</small></dt><dd>${fmt.inr(c.tcs)}</dd>` : ''}<dt class="is-total">Preview final package</dt><dd class="is-total">${fmt.inr(c.total)}</dd>
      <dt class="text-muted">${S.pricingStrategy === 'per_person' || S.pricingStrategy === 'per_component_per_person' ? 'Per person' : 'Package'}</dt><dd class="text-muted">${S.pricingStrategy.includes('per_person') ? fmt.inr(c.per) + ' / pp' : fmt.inr(c.total)}</dd></dl>
      ${S.budget ? `<p class="alert ${c.total > S.budget * 1.1 ? 'alert--warning' : 'alert--success'} text-sm mt-3">${I(c.total > S.budget * 1.1 ? 'triangle-alert' : 'circle-check')} Budget ${fmt.inr(S.budget)} · quote is ${c.total > S.budget ? fmt.inr(c.total - S.budget) + ' over' : fmt.inr(S.budget - c.total) + ' under'}</p>` : ''}
      <div class="field mt-4"><label class="field__label" for="q-n">Remarks for Agent/Customer *</label><textarea class="textarea" id="q-n" rows="4" data-s="note" placeholder="Shared with the customer on the quote.">${e(S.note)}</textarea></div>
      <div class="field"><label class="field__label" for="q-v">Valid for</label><select class="select" id="q-v" data-s="validDays">${crm.opts([[3, '3 days'], [5, '5 days'], [7, '7 days'], [10, '10 days']], S.validDays)}</select></div>
      <div class="stack mt-4"><button class="btn btn--accent btn--block" type="button" data-send>${I('send')} Save &amp; Send Quote</button><div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-preview>${I('eye')} Preview</button><button class="btn btn--ghost btn--sm" type="button" data-reset>${I('rotate-ccw')} Start over</button></div></div>
      <p class="text-xs text-muted m-0">Draft autosaves · GST ${S.gstIncluded ? 'included' : 'extra'} · FOC ${S.foc || 0}</p></section></aside>`;
    ui.bind(root);
  }

  /* ---------- pickers ---------- */
  function picker(kind, forceGroup) {
    const nightsOf = (dest) => S.nights[dest] || 3;
    let body = '';
    if (kind === 'flight') {
      const air = S.destinations.map((s) => trip.AIRPORT[s]).filter(Boolean);
      const fl = D.flights.filter((f) => !air.length || air.includes(f.to) || air.includes(f.from)).slice(0, 14);
      body = `<p class="text-sm text-muted m-0">Fares per person, return trip = 2 × one-way. ${air.length ? `Showing routes to ${air.join(', ')}.` : 'Pick destinations to filter routes.'}</p><div class="stack">${(fl.length ? fl : D.flights.slice(0, 10)).map((f) => `<label class="opt"><input type="radio" name="pick" value="${f.id}"><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>${e(f.airline)} ${e(f.code)} · ${f.from} → ${f.to}</strong><small>${f.depart}–${f.arrive} · ${f.duration} · ${f.stops ? f.stops + ' stop' : 'Non-stop'} · ${e(f.baggage)}</small></span><span class="opt__price"><strong>${fmt.inr(f.fare)}</strong></span></label>`).join('')}</div><label class="check"><input type="checkbox" name="ret" checked> Return trip (×2)</label>`;
    } else if (kind === 'hotel') {
      const ids = S.destinations.map((s) => D.destinations.find((d) => d.slug === s)?.id);
      const hs = D.hotels.filter((h) => !ids.length || ids.includes(h.destinationId));
      body = `<div class="stack">${hs.map((h) => `<fieldset class="card-box"><legend class="sr-only">${e(h.name)}</legend><strong>${e(h.name)}</strong> <small class="text-muted">${'★'.repeat(h.stars)} · ${e(h.city)}</small>${h.rooms.map((r) => `<label class="opt mt-2"><input type="radio" name="pick" value="${h.id}|${r.id}"><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>${e(r.name)}</strong><small>${e(r.board)} · sleeps ${r.occupancy}</small></span><span class="opt__price"><strong>${fmt.inr(r.price)}</strong><small>per night</small></span></label>`).join('')}</fieldset>`).join('') || '<p>No hotels for these destinations.</p>'}</div>
        <div class="form-grid"><div class="field"><label class="field__label" for="pk-n">Nights</label><input class="input" id="pk-n" type="number" min="1" name="n" value="${S.destinations[0] ? nightsOf(S.destinations[0]) : 3}"></div><div class="field"><label class="field__label" for="pk-r">Rooms</label><input class="input" id="pk-r" type="number" min="1" name="r" value="${Math.ceil(billablePax() / 2)}"></div></div>`;
    } else if (kind === 'vehicle') {
      body = `<div class="stack">${D.vehicles.map((v) => `<label class="opt ${billablePax() > v.maxPax ? 'is-disabled' : ''}"><input type="radio" name="pick" value="${v.id}" ${billablePax() > v.maxPax ? 'disabled' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>${e(v.name)}</strong><small>${e(v.model)} · ${v.seats} seats${billablePax() > v.maxPax ? ' · too small' : ''}${S.sameCab ? ' · same cab for all' : ''}</small></span><span class="opt__price"><strong>${fmt.inr(v.ratePerDay)}</strong><small>per day</small></span></label>`).join('')}</div><div class="field"><label class="field__label" for="pk-d">Days</label><input class="input" id="pk-d" type="number" min="1" name="d" value="${totalNights() + 1 || 4}"></div>`;
    } else if (kind === 'addon') {
      body = `<div class="stack">${trip.ADDONS.map((a) => `<label class="opt"><input type="radio" name="pick" value="${a.code}"><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>${e(a.name)}</strong><small>${e(a.note)}</small></span><span class="opt__price"><strong>${fmt.inr(a.per === 'pax' ? a.price * billablePax() : a.price)}</strong><small>${a.per === 'pax' ? `${fmt.inr(a.price)} × ${billablePax()}` : 'per trip'}</small></span></label>`).join('')}</div>`;
    } else if (kind === 'visa') {
      const dest = S.destinations.map(dn).join(', ') || 'selected destination';
      body = `<div class="stack">
        <label class="opt"><input type="radio" name="pick" value="tourist"><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>Tourist visa</strong><small>${e(dest)} · processing ~5–7 working days</small></span><span class="opt__price"><strong>${fmt.inr(4500)}</strong><small>net / pax</small></span></label>
        <label class="opt"><input type="radio" name="pick" value="evisa"><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>E-visa / VOA assist</strong><small>${e(dest)} · document checklist included</small></span><span class="opt__price"><strong>${fmt.inr(1800)}</strong><small>net / pax</small></span></label>
        <label class="opt"><input type="radio" name="pick" value="business"><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>Business / invitation letter</strong><small>Invitation + embassy filing support</small></span><span class="opt__price"><strong>${fmt.inr(7500)}</strong><small>net / pax</small></span></label>
      </div>`;
    } else {
      const defGroup = forceGroup || 'Services';
      body = `<div class="field"><label class="field__label" for="pk-g">Group</label><select class="select" id="pk-g" name="g">${crm.opts(['Services', 'Hotels extras', 'Transfers extras', 'Flights', 'Hotels', 'Transfers', 'Visa', 'Add-ons'], defGroup)}</select></div><div class="field"><label class="field__label" for="pk-l">Description *</label><input class="input" id="pk-l" name="l" required placeholder="e.g. Desert safari with BBQ dinner"></div><div class="field"><label class="field__label" for="pk-dt">Detail</label><input class="input" id="pk-dt" name="dt" placeholder="e.g. 2 adults · shared 4x4"></div><div class="field"><label class="field__label" for="pk-a">Net cost (₹) *</label><input class="input" id="pk-a" name="a" type="number" min="1" required></div>`;
    }
    const title = { flight: 'Add flight', hotel: 'Add hotel', vehicle: 'Add transport / activity', addon: 'Add hotel inclusion', visa: 'Add visa', custom: 'Add service' }[kind];
    const dr = crm.drawer('pick-drawer', title, body, 'Add to quote');
    dr.querySelector('form').addEventListener('tcv:submit', ({ detail: { data: d } }) => {
      if (kind !== 'custom' && !d.pick) { ui.toast('Pick one option first.', { type: 'warning' }); return; }
      let line;
      const visaNet = { tourist: 4500, evisa: 1800, business: 7500 };
      const visaLabel = { tourist: 'Tourist visa', evisa: 'E-visa / VOA assist', business: 'Business / invitation letter' };
      if (kind === 'flight') { const f = D.flights.find((x) => x.id === d.pick); const legs = d.ret ? 2 : 1; line = { group: 'Flights', label: `${f.airline} ${f.code} · ${f.from} → ${f.to}${legs === 2 ? ' + return' : ''}`, detail: `${fmt.plural(billablePax(), 'traveller')} · ${f.baggage}`, net: Math.round(f.fare * legs * 0.94), qty: billablePax() }; }
      else if (kind === 'hotel') { const [hid, rid] = d.pick.split('|'); const h = D.hotels.find((x) => x.id === hid); const r = h.rooms.find((x) => x.id === rid); line = { group: 'Hotels', label: `${h.name} · ${r.name}`, detail: `${d.n} nights · ${r.board} · ${fmt.plural(+d.r, 'room')}`, net: Math.round(r.price * +d.n * 0.85), qty: +d.r }; }
      else if (kind === 'vehicle') { const v = D.vehicles.find((x) => x.id === d.pick); line = { group: 'Transfers', label: `Private ${v.name.toLowerCase()} with driver`, detail: `${d.d} days · ${v.model}${S.sameCab ? ' · same cab' : ''}`, net: (v.ratePerDay + (v.driverAllowance || 0)) * +d.d, qty: 1 }; }
      else if (kind === 'addon') { const a = trip.ADDONS.find((x) => x.code === d.pick); line = { group: forceGroup || 'Add-ons', label: a.name, detail: a.note, net: Math.round(a.price * 0.8), qty: a.per === 'pax' ? billablePax() : 1 }; }
      else if (kind === 'visa') { line = { group: 'Visa', label: visaLabel[d.pick], detail: `${fmt.plural(billablePax(), 'traveller')} · ${S.destinations.map(dn).join(', ') || 'International'}`, net: visaNet[d.pick], qty: billablePax() }; }
      else line = { group: d.g || forceGroup || 'Services', label: d.l.trim(), detail: d.dt, net: +d.a, qty: 1 };
      S.lines.push(line);
      persist(); ui.closeDrawer(dr); render();
      ui.toast(`${line.label} added.`, { type: 'success' });
    });
  }

  /* ---------- events ---------- */
  root.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.dataset.net) { S.lines[+t.dataset.net].net = +t.value || 0; persist(); refreshSum(); }
    else if (t.dataset.qty) { S.lines[+t.dataset.qty].qty = Math.max(1, +t.value || 1); persist(); refreshSum(); }
    else if (t.dataset.s === 'marginPct') { S.marginPct = +t.value; persist(); refreshSum(); }
    else if (t.dataset.s === 'foc') { S.foc = Math.max(0, +t.value || 0); persist(); refreshSum(); }
    else if (t.dataset.s === 'note') { S.note = t.value; persist(); }
    else if (t.dataset.s === 'internalNote') { S.internalNote = t.value; persist(); }
  });
  root.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.dataset.dest) { S.destinations = t.checked ? [...S.destinations, t.dataset.dest] : S.destinations.filter((x) => x !== t.dataset.dest); if (t.checked) S.nights[t.dataset.dest] = S.nights[t.dataset.dest] || 3; else delete S.nights[t.dataset.dest]; persist(); render(); }
    else if (t.dataset.nights) { S.nights[t.dataset.nights] = Math.max(1, +t.value || 1); persist(); render(); }
    else if (t.dataset.s === 'gstIncluded' || t.dataset.s === 'sameCab') { S[t.dataset.s] = t.checked; persist(); if (t.dataset.s === 'gstIncluded') refreshSum(); }
    else if (t.dataset.s && !['note', 'marginPct', 'internalNote', 'foc'].includes(t.dataset.s)) {
      const k = t.dataset.s;
      S[k] = ['adults', 'children', 'validDays', 'foc'].includes(k) ? +t.value : t.value;
      if (k === 'customerId') { const c = customers.find((x) => x.id === t.value); Object.assign(S, { customer: c?.name || '', phone: c?.phone || '', email: c?.email || '' }); }
      persist(); if (['adults', 'children', 'validDays', 'pricingStrategy', 'taxOn'].includes(k)) refreshSum();
    }
  });
  function refreshSum() { const f = document.activeElement?.id; const pos = document.activeElement?.selectionStart; render(); const el = f && document.getElementById(f); if (el) { el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch { /* number/range inputs */ } } }
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.add) picker(d.add, d.group);
    else if (d.prices) ui.toast(`Get Prices for ${d.prices}: pulls live supplier rates in production. Demo uses catalogue nets when you Add.`, { type: 'info', title: 'Demo · Get Prices' });
    else if (d.rm) { const [l] = S.lines.splice(+d.rm, 1); persist(); render(); ui.toast(`${l.label} removed.`, { type: 'info' }); }
    else if (d.reset !== undefined) { if (await ui.confirm({ title: 'Start over?', message: 'This clears your draft and reloads the customer’s original request.', confirmText: 'Start over' })) { store.remove(draftKey); location.reload(); } }
    else if (d.preview !== undefined) preview();
    else if (d.send !== undefined) send(b);
  });

  /* ---------- send ---------- */
  const sellLines = () => { const f = 1 + S.marginPct / 100; return S.lines.map((l) => ({ group: l.group, label: l.label, detail: l.qty > 1 ? `${l.detail} · ×${l.qty}` : l.detail, amount: Math.round(l.net * l.qty * f) })); };
  function preview() {
    const c = calc(); const L = sellLines(); let g = '';
    const gstRow = S.gstIncluded ? `<tr><td>GST 5% (included)</td><td class="cell-num">${fmt.inr(c.gst)}</td></tr>` : `<tr><td>GST 5%</td><td class="cell-num">${fmt.inr(c.gst)}</td></tr>`;
    ui.modal({ title: 'Preview Final Package Price', size: 'lg', body: `<div class="note-card"><strong>${e(me?.name || 'Your consultant')}</strong><p class="m-0">“${e(S.note || 'Your note appears here.')}”</p></div><div class="table-wrap mt-4"><table class="table"><tbody>${L.map((l) => { const h = l.group !== g ? `<tr><th colspan="2">${e(l.group)}</th></tr>` : ''; g = l.group; return `${h}<tr><td>${e(l.label)}<br><small class="text-muted">${e(l.detail)}</small></td><td class="cell-num">${fmt.inr(l.amount)}</td></tr>`; }).join('')}${gstRow}${c.tcs ? `<tr><td>TCS 5% (claimable in ITR)</td><td class="cell-num">${fmt.inr(c.tcs)}</td></tr>` : ''}<tr><th>Total ${S.gstIncluded ? '(GST incl.)' : ''}</th><th class="cell-num">${fmt.inr(c.total)}</th></tr>${S.pricingStrategy.includes('per_person') ? `<tr><td>Per person (${pax()} billable${S.foc ? `, ${S.foc} FOC` : ''})</td><td class="cell-num">${fmt.inr(c.per)}</td></tr>` : ''}</tbody></table></div><p class="text-sm text-muted">Net cost and markup are never shown to the customer.</p>` });
  }
  async function send(btn) {
    const errs = [];
    if (!S.customerId && !S.customer) errs.push('choose a customer');
    if (!S.destinations.length) errs.push('pick at least one destination');
    if (!S.lines.length) errs.push('add at least one service');
    if (S.note.trim().length < 20) errs.push('write remarks for the customer (20+ characters)');
    if (errs.length) { ui.toast(`Before sending: ${errs.join(', ')}.`, { type: 'error', title: 'Quote not sent' }); return; }
    if (S.marginPct < 8 && !TCV.auth.can('pricing') && !(await ui.confirm({ title: 'Markup below 8%', message: 'Your manager will be asked to approve this quote before the customer sees it.', confirmText: 'Send for approval' }))) return;
    await ui.busy(btn, async () => {
      const c = calc();
      const quote = {
        validOffset: S.validDays, sentOffset: 0, sentAt: new Date().toISOString(), consultant: me?.name || 'Rakesh Nair',
        note: S.note.trim(), internalNote: (S.internalNote || '').trim(), lines: sellLines(), netLines: S.lines,
        gstRate: 5, gst: c.gst, tcs: c.tcs, total: c.total, net: c.net, marginPct: S.marginPct,
        pricingStrategy: S.pricingStrategy, foc: +S.foc || 0, gstIncluded: !!S.gstIncluded, taxOn: S.taxOn, sameCab: !!S.sameCab,
      };
      const hist = [...(req?.history || []), { at: new Date().toISOString(), by: me?.id, type: 'quote', text: `${req?.quote ? 'Revised quote' : 'Quote'} sent · ${fmt.inr(c.total)} · ${S.marginPct}% markup · ${S.pricingStrategy} · valid ${S.validDays} days` }];
      const base = { history: hist, destinations: S.destinations, nights: S.nights, adults: S.adults, children: S.children, travelOffset: Math.round((new Date(S.start) - fmt.toDate(0)) / 864e5), quote, quoteAmount: c.total, status: 'Quoted', assignedTo: req?.assignedTo || me?.id };
      let cid = req?.id;
      if (req) await api.update('custompackages', req.id, { ...base, changeRequest: null });
      else {
        cid = api.nextId('CP-', 121);
        await api.create('custompackages', { id: cid, customerId: S.customerId, customer: S.customer, phone: S.phone, email: S.email, budget: 0, createdOffset: 0, createdAt: new Date().toISOString(), source: 'Sales desk', ...base });
      }
      crm.audit('Quote sent', 'Custom package', cid, fmt.inr(c.total));
      store.remove(draftKey);
      store.set('flash', `Quote ${cid} sent to ${S.customer} — ${fmt.inr(c.total)}, valid ${S.validDays} days. They can accept it from My Trips.`);
      location.href = `custom-package.html?id=${cid}`;
    });
  }
  render();
  if (store.get(draftKey) && req) ui.toast('Restored your unsaved draft for this quote.', { type: 'info' });
});
