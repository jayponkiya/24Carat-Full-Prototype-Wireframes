/** B2B flights — search (route/date/pax/cabin), results at partner fares, fare-details drawer-less modal, supplier fare re-check
 *  (every 3rd non-refundable check returns a higher fare) → checkout. API: GET /api/v1/b2b/flights/search · POST /api/v1/b2b/flights/recheck */
TCV.ready(async ({ fmt, api, ui, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const c = await TCV.b2b.ctx();
  const { data: base } = await api.get('flights', {}, { delay: false });
  const AP = { BOM: 'Mumbai', DEL: 'Delhi', DXB: 'Dubai', BKK: 'Bangkok', DPS: 'Bali (Denpasar)', SIN: 'Singapore', MLE: 'Malé', SXR: 'Srinagar', GOX: 'Goa (Mopa)', COK: 'Kochi', IST: 'Istanbul', KUL: 'Kuala Lumpur' };
  const P = new URLSearchParams(location.search);
  const form = $('[data-search]');
  const opt = (sel) => Object.entries(AP).map(([k, v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${v} (${k})</option>`).join('');
  form.innerHTML = `<div class="field"><label class="field__label" for="s-f">From</label><select class="select" id="s-f" name="from">${opt(P.get('from') || 'BOM')}</select></div>
    <div class="field"><label class="field__label" for="s-t">To</label><select class="select" id="s-t" name="to">${opt(P.get('to') || 'DXB')}</select></div>
    <div class="field"><label class="field__label" for="s-d">Departure</label><input class="input" id="s-d" name="date" type="date" required min="${fmt.iso(0)}" value="${P.get('date') || fmt.iso(14)}"></div>
    <div class="field"><label class="field__label" for="s-a">Adults</label><input class="input" id="s-a" name="adults" type="number" min="1" max="9" value="2"></div>
    <div class="field"><label class="field__label" for="s-c">Children</label><input class="input" id="s-c" name="children" type="number" min="0" max="6" value="0"></div>
    <div class="field"><label class="field__label" for="s-cb">Cabin</label><select class="select" id="s-cb" name="cabin"><option>Economy</option><option>Premium Economy</option><option>Business</option></select></div>
    <button class="btn btn--accent" type="submit">${I('search')} Search flights</button>`;
  const dayF = (d) => 0.88 + (((d.getDate() * 7 + d.getMonth() * 3) % 9) / 30);
  const CAB = { Economy: 1, 'Premium Economy': 1.45, Business: 2.6 };
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const dur = (d) => { const m = d.match(/(\d+)h\s*(\d+)?/); return +m[1] * 60 + +(m[2] || 0); };
  let rows = [], sort = 'cheapest', stops = '';
  const net = (fare) => Math.round((fare * 0.97) / 10) * 10; // partner fare: flat 3% off published
  const run = () => {
    const d = new Date(form.date.value);
    rows = base.filter((f) => f.from === form.from.value && f.to === form.to.value).map((f) => ({ ...f, pub: Math.round((f.fare * dayF(d) * CAB[form.cabin.value]) / 50) * 50 })).map((f) => ({ ...f, fare: net(f.pub) }));
    draw();
  };
  const draw = () => {
    const S = { cheapest: (a, b) => a.fare - b.fare, fastest: (a, b) => dur(a.duration) - dur(b.duration), earliest: (a, b) => mins(a.depart) - mins(b.depart) };
    const list = rows.filter((r) => stops === '' || String(r.stops) === stops).sort(S[sort]);
    const tab = (k, l) => `<button class="tabs__tab" role="tab" type="button" aria-selected="${sort === k}" data-sort="${k}">${l}</button>`;
    $('[data-results]').innerHTML = `<div class="row-between"><div class="tabs tabs--pill"><div class="tabs__list" role="tablist" aria-label="Sort flights">${tab('cheapest', 'Cheapest')}${tab('fastest', 'Fastest')}${tab('earliest', 'Earliest')}</div></div><label class="check"><input type="checkbox" data-nonstop ${stops === '0' ? 'checked' : ''}> Non-stop only</label></div>
      ${list.length ? list.map((x) => `<div class="flight"><div><strong>${e(x.airline)}</strong><br><small class="text-muted">${x.code} · ${x.cabin || form.cabin.value}</small></div>
      <div class="flight__route"><div><strong>${x.depart}</strong><br><small class="text-muted">${x.from}</small></div><div class="flight__line" aria-hidden="true"></div><div class="text-center"><small>${x.duration}</small><br><small class="text-muted">${x.stops ? x.stops + ' stop' + (x.via ? ' · ' + e(x.via) : '') : 'Non-stop'}</small></div><div class="flight__line" aria-hidden="true"></div><div class="text-right"><strong>${x.arrive}</strong><br><small class="text-muted">${x.to}</small></div></div>
      <div class="flight__buy"><strong class="h4 m-0">${fmt.inr(x.fare)}</strong><small class="text-muted">per adult · <s>${fmt.inr(x.pub)}</s></small><span class="${x.seatsLeft <= 4 ? 'seats' : 'text-xs text-muted'}">${x.seatsLeft} seats · ${x.refundable ? 'Refundable' : 'Non-refundable'}</span><button class="btn btn--accent btn--sm" type="button" data-select="${x.id}">Select</button></div></div>`).join('') : `<div class="empty"><span class="empty__icon">${I('plane', 'icon--xl')}</span><p class="empty__title">No flights on ${AP[form.from.value]} → ${AP[form.to.value]}</p><p class="empty__text">Demo inventory covers popular routes — try Mumbai → Dubai, Delhi → Bali or Delhi → Srinagar.</p></div>`}`;
    $('[data-side]').innerHTML = `<div class="card-box"><h2 class="h5">Partner fares</h2><ul class="tick-list"><li>${I('check')}3% off published fares for every partner</li><li>${I('check')}Pay from wallet or credit — instant ticketing</li><li>${I('check')}Fare is re-checked with the airline before payment</li></ul></div>`;
  };
  form.addEventListener('submit', (ev) => { ev.preventDefault(); if (form.from.value === form.to.value) return ui.toast('Origin and destination must differ.', { type: 'error' }); run(); });
  document.addEventListener('click', (ev) => {
    const s = ev.target.closest('[data-sort]'); if (s) { sort = s.dataset.sort; draw(); }
    const b = ev.target.closest('[data-select]'); if (b) select(rows.find((x) => x.id === b.dataset.select));
  });
  document.addEventListener('change', (ev) => { if (ev.target.matches('[data-nonstop]')) { stops = ev.target.checked ? '0' : ''; draw(); } });
  async function select(x) {
    const ok = TCV.b2b.canBook(c);
    if (!ok.ok) return ui.toast(ok.msg, { type: 'error' });
    const m = ui.modal({ title: 'Re-checking live fare', size: 'sm', body: `<div class="recheck"><span class="recheck__spin" aria-hidden="true"></span><p>Confirming seats and price with ${e(x.airline)}…</p></div>` });
    await new Promise((r) => setTimeout(r, 1300)); // API: POST /api/v1/b2b/flights/recheck
    const n = store.update('recheck_count', (v) => (v || 0) + 1, 0);
    const changed = !x.refundable && n % 3 === 0;
    const nf = changed ? x.fare + Math.round((x.fare * 0.06) / 50) * 50 : x.fare;
    const adults = +form.adults.value || 1, children = +form.children.value || 0;
    const body = m.querySelector('.modal__body');
    const foot = document.createElement('div');
    foot.className = 'modal__foot';
    m.querySelector('.modal__title').textContent = changed ? 'The fare has changed' : 'Fare confirmed';
    body.innerHTML = changed ? `<div class="fare-diff"><div><small>Earlier</small><strong><s>${fmt.inr(x.fare)}</s></strong></div><div><small>Now</small><strong class="text-danger">${fmt.inr(nf)}</strong></div></div><p class="text-sm text-muted">${e(x.airline)} updated this fare. Total for ${adults + children} traveller${adults + children > 1 ? 's' : ''} rises by about ${fmt.inr((nf - x.fare) * (adults + children))}.</p>` : `<p class="text-center">${I('circle-check', 'icon--xl')}<br><strong>${fmt.inr(x.fare)}</strong> per adult is confirmed. Seats held for 15 minutes.</p>`;
    foot.innerHTML = `<button class="btn btn--ghost" type="button" data-modal-close>${changed ? 'Choose another' : 'Cancel'}</button><button class="btn btn--accent" type="button" data-continue>${changed ? 'Continue at ' + fmt.inr(nf) : 'Continue to passengers'}</button>`;
    m.querySelector('.modal__dialog').appendChild(foot);
    ui.bind(foot);
    foot.querySelector('[data-continue]').addEventListener('click', () => {
      store.set('b2b_cart', { type: 'flight', id: x.id, title: `${x.airline} ${x.code} · ${x.from} → ${x.to}`, date: form.date.value, adults, children, fare: nf, retailFare: x.pub, cabin: form.cabin.value, nights: 0, image: 'assets/images/destinations/dubai-skyline-dusk', addedAt: Date.now() });
      location.href = paths.url('b2b/checkout.html');
    });
  }
  run();
});
