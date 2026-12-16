/** B2B package detail — departures with seats, travellers, live net price + margin, itinerary, inclusions; Book now → checkout, Enquire.
 *  API: GET /api/v1/b2b/packages/:id · POST /api/v1/b2b/cart */
TCV.ready(async ({ fmt, api, ui, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const c = await TCV.b2b.ctx();
  const id = new URLSearchParams(location.search).get('id');
  const { data: pk } = await api.get('packages', {}, { delay: false });
  const p = pk.find((x) => x.id === id);
  const root = $('[data-root]');
  if (!p) { root.innerHTML = `<div class="empty"><span class="empty__icon">${I('package-x', 'icon--xl')}</span><p class="empty__title">Package not found</p><a class="btn btn--accent" href="packages.html">Back to packages</a></div>`; return; }
  document.title = `${p.title} · Partner portal · 24 Carat Vacations`;
  $('[data-h1]').textContent = p.title;
  document.querySelector('[data-crumbs] li:last-child span').textContent = p.destination;
  const deps = (p.departures || []).filter((d) => d.dateOffset > 0).sort((a, b) => a.dateOffset - b.dateOffset);
  const S = { dep: deps.find((d) => d.seatsLeft > 0)?.id, adults: 2, children: 0, date: fmt.iso(21), flight: { on: false, from: store.get('home_city') || c.p.city || 'Ahmedabad', cabin: 'Economy' } };
  if (!TCV.trip.FLIGHT_CITIES[S.flight.from]) S.flight.from = 'Ahmedabad';
  const flex = !deps.length; // no fixed departures → any date, priced by season
  const g = (p.gallery || [p.image]).slice(0, 3);
  root.innerHTML = `<div class="detail__main">
    <div class="gallery-strip">${g.map((x, i) => `<img src="${TCV.b2b.img(x.src || x, i ? 400 : 800)}" alt="${e(p.title)} photo ${i + 1}" loading="${i ? 'lazy' : 'eager'}" width="800" height="600">`).join('')}</div>
    <div class="card-box"><div class="cluster">${(p.tags || []).slice(0, 4).map((t) => `<span class="badge">${e(t)}</span>`).join('')}<span class="badge badge--info">${p.nights}N / ${p.days}D</span><span class="badge">${p.type === 'international' ? 'International' : 'Domestic'}</span><span class="text-sm text-muted">${I('star')} ${p.rating} (${p.reviewCount})</span></div>
      <h2 class="h4">Highlights</h2><ul class="tick-list">${(p.highlights || []).map((h) => `<li>${I('check')}${e(h)}</li>`).join('')}</ul></div>
    <div class="card-box"><h2 class="h4">Itinerary</h2><div class="itin">${(p.itinerary || []).map((d, i) => `<details ${i === 0 ? 'open' : ''}><summary>Day ${d.day || i + 1} · ${e(d.title)}</summary><p class="m-0 text-sm">${e(d.description || d.desc || '')}</p></details>`).join('')}</div></div>
    <div class="card-box cols-2"><div><h2 class="h4">Included</h2><ul class="tick-list">${(p.inclusions || []).map((x) => `<li>${I('check')}${e(x)}</li>`).join('')}</ul></div><div><h2 class="h4">Not included</h2><ul class="tick-list tick-list--x">${(p.exclusions || []).map((x) => `<li>${I('x')}${e(x)}</li>`).join('')}</ul></div></div>
    ${p.policies ? `<div class="card-box"><h2 class="h4">Policies</h2><dl class="kv">${Object.entries(p.policies).map(([k, v]) => `<dt>${e(k)}</dt><dd>${e(Array.isArray(v) ? v.map((r) => (typeof r === 'object' ? `${r.window}: ${r.charge}` : r)).join(' · ') : v)}</dd>`).join('')}</dl></div>` : ''}</div>
    <aside class="detail__side"><div class="card-box price-box" data-box></div></aside>`;
  const box = $('[data-box]');
  const line = () => {
    const d = deps.find((x) => x.id === S.dep);
    const mult = (p.seasons || []).find((x) => x.months.includes(new Date(S.date).getMonth() + 1))?.multiplier || 1;
    const retailPP = flex ? Math.round((p.priceFrom * mult) / 100) * 100 : d ? d.price || p.priceFrom : p.priceFrom;
    const pp = TCV.b2b.net(retailPP, c);
    const kids = Math.round((pp * 0.7) / 100) * 100;
    const sub = pp * S.adults + kids * S.children;
    // Flights: partner group price applies to the fare too; margin is measured against the retail fare
    const fq = TCV.trip.flightQuote(p, { from: S.flight.from, cabin: S.flight.cabin, date: flex ? S.date : fmt.iso(d ? d.dateOffset : 21) });
    const fNet = TCV.b2b.net(fq.fare, c), fKid = Math.round((fNet * 0.9) / 100) * 100, fKidRetail = Math.round((fq.fare * 0.9) / 100) * 100;
    const fTotal = S.flight.on ? fNet * S.adults + fKid * S.children : 0, fRetail = S.flight.on ? fq.fare * S.adults + fKidRetail * S.children : 0;
    const base = sub + fTotal;
    const gstAll = Math.round(base * 0.05), tcsAll = p.type === 'international' ? Math.round((base + gstAll) * 0.05) : 0;
    const rBase = Math.round(retailPP * S.adults + retailPP * 0.7 * S.children + fRetail), rGst = Math.round(rBase * 0.05);
    const retail = rBase + rGst + (p.type === 'international' ? Math.round((rBase + rGst) * 0.05) : 0); // same basis as checkout (GST + TCS)
    return { d, pp, retailPP, sub, fq, fNet, fTotal, gst: gstAll, tcs: tcsAll, total: base + gstAll + tcsAll, margin: Math.max(0, Math.round(retail - (base + gstAll + tcsAll))) };
  };
  const ok = TCV.b2b.canBook(c);
  const flightBlock = (t) => `<div class="addon ${S.flight.on ? 'is-on' : ''}">
        <label class="addon__head"><input type="checkbox" data-flight-on ${S.flight.on ? 'checked' : ''}><span><strong>${I('plane', 'icon--sm')} Add return flights</strong><small>${S.flight.on ? t.fq.airline + ' · ' + t.fq.stops : 'Ex-' + S.flight.from + ' · partner fare for your date'}</small></span><em>+${fmt.inr(t.fNet)}<small>/adult net</small></em></label>
        ${S.flight.on ? `<div class="addon__body"><div class="form-grid"><div class="field"><label class="field__label" for="fl-from">Fly from</label><select class="select" id="fl-from" data-flight-from>${Object.keys(TCV.trip.FLIGHT_CITIES).map((x) => `<option ${x === S.flight.from ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label class="field__label" for="fl-cabin">Cabin</label><select class="select" id="fl-cabin" data-flight-cabin>${Object.keys(TCV.trip.FLIGHT_CABINS).map((x) => `<option ${x === S.flight.cabin ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div><p class="addon__note">${e(t.fq.route)} · ${t.fq.airline} ${t.fq.code} · dep ${t.fq.dep}, return ${t.fq.ret} · ${t.fq.baggage}</p></div>` : ''}
      </div>`;
  const draw = () => {
    const t = line();
    box.innerHTML = `<div class="price-box__net"><div><small class="text-muted">Your net / adult</small><br><strong>${fmt.inr(t.pp)}</strong></div><s class="text-muted">${fmt.inr(t.retailPP)}</s></div>
      ${flex ? `<div class="field"><label class="field__label" for="pd">Travel date</label><input class="input" id="pd" type="date" min="${fmt.iso(3)}" value="${S.date}"><small class="field__hint">Flexible dates — price follows the season.</small></div>` : `<fieldset class="field"><legend class="field__label">Departure</legend><div class="dep-list">${deps.length ? deps.slice(0, 8).map((d) => `<label class="dep ${d.seatsLeft ? '' : 'is-full'}"><input type="radio" name="dep" value="${d.id}" ${S.dep === d.id ? 'checked' : ''} ${d.seatsLeft ? '' : 'disabled'}><span>${fmt.date(fmt.toDate(d.dateOffset))}</span><span class="${d.seatsLeft <= 6 ? 'seats' : 'text-muted text-xs'}">${d.seatsLeft ? d.seatsLeft + ' seats left' : 'Sold out'}</span></label>`).join('') : ''}</div></fieldset>`}
      <div class="form-grid"><div class="field"><label class="field__label" for="pa">Adults</label><input class="input" id="pa" type="number" min="1" max="${flex ? 9 : Math.max(1, t.d?.seatsLeft || 9)}" value="${S.adults}"></div><div class="field"><label class="field__label" for="pc">Children (2–11)</label><input class="input" id="pc" type="number" min="0" max="6" value="${S.children}"></div></div>
      ${flightBlock(t)}
      <dl class="sum-card"><dl><dt>Package net</dt><dd>${fmt.inr(t.sub)}</dd>${S.flight.on ? `<dt>Flights net</dt><dd>${fmt.inr(t.fTotal)}</dd>` : ''}<dt>GST 5%</dt><dd>${fmt.inr(t.gst)}</dd>${t.tcs ? `<dt>TCS 5%</dt><dd>${fmt.inr(t.tcs)}</dd>` : ''}<dt class="total">You pay</dt><dd class="total">${fmt.inr(t.total)}</dd></dl></dl>
      <div class="margin-box"><div><small>Customer price</small><strong>${fmt.inr(t.total + t.margin)}</strong></div><div><small>Your margin</small><strong class="text-success">${fmt.inr(t.margin)}</strong></div><div><small>Group</small><strong>${e(c.p.pricingGroup || '—')}</strong></div></div>
      ${ok.ok ? '' : `<p class="alert alert--danger text-sm m-0">${e(ok.msg)}</p>`}
      <button class="btn btn--accent btn--block btn--lg" type="button" data-book ${(flex || deps.length) && ok.ok ? '' : 'disabled'}>${I('shopping-cart')} Book now</button><a class="btn btn--outline btn--block" href="enquiry-new.html?package=${p.id}">${I('send')} Send as enquiry</a>`;
  };
  box.addEventListener('change', (ev) => { if (ev.target.name === 'dep') S.dep = ev.target.value; else if (ev.target.id === 'pd') S.date = ev.target.value || S.date; else if (ev.target.id === 'pa') S.adults = Math.max(1, +ev.target.value || 1); else if (ev.target.id === 'pc') S.children = Math.max(0, +ev.target.value || 0); else if (ev.target.matches('[data-flight-on]')) S.flight.on = ev.target.checked; else if (ev.target.matches('[data-flight-from]')) { S.flight.from = ev.target.value; store.set('home_city', S.flight.from); } else if (ev.target.matches('[data-flight-cabin]')) S.flight.cabin = ev.target.value; draw(); });
  box.addEventListener('click', (ev) => {
    if (!ev.target.closest('[data-book]')) return;
    const t = line();
    if (!flex && !t.d) return ui.toast('Pick a departure first.', { type: 'error' });
    if (!flex && S.adults + S.children > t.d.seatsLeft) return ui.toast(`Only ${t.d.seatsLeft} seats left on this departure.`, { type: 'error' });
    if (flex && S.date < fmt.iso(3)) return ui.toast('Pick a date at least 3 days away.', { type: 'error' });
    store.set('b2b_cart', { type: 'package', id: p.id, title: p.title, pricePP: t.pp, retailPP: t.retailPP, adults: S.adults, children: S.children, nights: p.nights, date: flex ? S.date : fmt.iso(t.d.dateOffset), depId: flex ? null : t.d.id, image: p.image, intl: p.type === 'international', flight: S.flight.on ? { ...t.fq, fare: t.fNet, retailFare: t.fq.fare } : null, addedAt: Date.now() });
    location.href = paths.url('b2b/checkout.html');
  });
  draw();
});
