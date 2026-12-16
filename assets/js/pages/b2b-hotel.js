/** B2B hotel detail — rooms at net rates with margin, stay dates, guests → checkout. API: GET /api/v1/b2b/hotels/:id */
TCV.ready(async ({ fmt, api, ui, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const c = await TCV.b2b.ctx();
  const P = new URLSearchParams(location.search);
  const { data: hs } = await api.get('hotels', {}, { delay: false });
  const h = hs.find((x) => x.id === P.get('id'));
  const root = $('[data-root]');
  if (!h) { root.innerHTML = `<div class="empty"><p class="empty__title">Hotel not found</p><a class="btn btn--accent" href="hotels.html">Back to hotels</a></div>`; return; }
  $('[data-h1]').textContent = h.name;
  document.title = `${h.name} · Partner portal · 24 Carat Vacations`;
  document.querySelector('[data-crumbs] li:last-child span').textContent = h.name;
  const S = { checkIn: P.get('checkIn') || fmt.iso(21), checkOut: P.get('checkOut') || fmt.iso(24), guests: +P.get('guests') || 2, rooms: 1 };
  const nights = () => Math.max(1, Math.round((new Date(S.checkOut) - new Date(S.checkIn)) / 864e5));
  root.innerHTML = `<div class="detail__main"><div class="card-box"><div class="cluster"><span class="badge badge--solid">${'★'.repeat(h.stars)}</span><span class="text-sm text-muted">${I('map-pin')} ${e(h.city)} · ${e(h.distance || '')}</span><span class="text-sm text-muted">${I('star')} ${h.rating} (${h.reviewCount})</span></div>
    <img class="card-img" style="border-radius:var(--r-md);width:100%;max-height:340px;object-fit:cover" src="${TCV.b2b.img(h.image, 800)}" width="800" height="600" alt="${e(h.name)}"><p>${e(h.description)}</p><div class="cluster">${(h.amenities || []).map((a) => `<span class="badge">${e(a)}</span>`).join('')}</div><p class="text-sm text-muted m-0">Check-in ${e(h.checkIn)} · Check-out ${e(h.checkOut)}</p></div>
    <div class="card-box"><div class="row-between"><h2 class="h4 m-0">Rooms · net per night</h2></div><div class="stack" data-rooms></div></div></div>
    <aside class="detail__side"><div class="card-box price-box"><h2 class="h5 m-0">Your stay</h2><form class="stack" data-stay novalidate><div class="form-grid"><div class="field"><label class="field__label" for="s-i">Check-in</label><input class="input" id="s-i" name="checkIn" type="date" min="${fmt.iso(1)}" value="${S.checkIn}"></div><div class="field"><label class="field__label" for="s-o">Check-out</label><input class="input" id="s-o" name="checkOut" type="date" min="${fmt.iso(2)}" value="${S.checkOut}"></div><div class="field"><label class="field__label" for="s-g">Guests</label><input class="input" id="s-g" name="guests" type="number" min="1" max="12" value="${S.guests}"></div><div class="field"><label class="field__label" for="s-r">Rooms</label><input class="input" id="s-r" name="rooms" type="number" min="1" max="6" value="1"></div></div></form><p class="text-sm text-muted m-0" data-nights></p>${TCV.b2b.canBook(c).ok ? '' : `<p class="alert alert--danger text-sm m-0">${e(TCV.b2b.canBook(c).msg)}</p>`}</div></aside>`;
  const rooms = () => {
    $('[data-nights]').textContent = `${nights()} night${nights() > 1 ? 's' : ''} · ${fmt.date(new Date(S.checkIn), { short: true })} → ${fmt.date(new Date(S.checkOut), { short: true })}`;
    $('[data-rooms]').innerHTML = h.rooms.map((r) => {
      const n = TCV.b2b.net(r.price, c), fits = r.occupancy * S.rooms >= S.guests;
      return `<div class="room"><img src="${TCV.b2b.img(h.image, 400)}" width="400" height="300" loading="lazy" alt="${e(r.name)}"><div><strong>${e(r.name)}</strong><br><small class="text-muted">${e(r.size)} · ${e(r.bed)} · sleeps ${r.occupancy} · ${e(r.board)}</small><br><span class="badge ${r.refundable ? 'badge--success' : ''}">${r.refundable ? 'Free cancellation' : 'Non-refundable'}</span>${fits ? '' : '<br><small class="text-danger">Too small for your party — add rooms</small>'}</div>
      <div class="text-right"><strong class="h4 m-0">${fmt.inr(n)}</strong><br><small class="text-muted"><s>${fmt.inr(r.price)}</s> · ${nights()}N = ${fmt.inr(n * nights() * S.rooms)}</small><br><span class="margin-chip">Earn ${fmt.inr((r.price - n) * nights() * S.rooms)}</span><br><button class="btn btn--accent btn--sm" type="button" data-room="${r.id}" ${fits && TCV.b2b.canBook(c).ok ? '' : 'disabled'}>Book room</button></div></div>`;
    }).join('');
  };
  $('[data-stay]').addEventListener('submit', (ev) => ev.preventDefault());
  $('[data-stay]').addEventListener('input', (ev) => {
    const f = ev.currentTarget;
    S.checkIn = f.checkIn.value || S.checkIn; S.checkOut = f.checkOut.value || S.checkOut; S.guests = +f.guests.value || 1; S.rooms = +f.rooms.value || 1;
    if (S.checkOut <= S.checkIn) { const d = new Date(S.checkIn); d.setDate(d.getDate() + 1); S.checkOut = d.toISOString().slice(0, 10); f.checkOut.value = S.checkOut; }
    rooms();
  });
  $('[data-rooms]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-room]'); if (!b) return;
    const r = h.rooms.find((x) => x.id === b.dataset.room);
    store.set('b2b_cart', { type: 'hotel', id: h.id, title: `${h.name} · ${r.name}`, price: TCV.b2b.net(r.price, c) * S.rooms, retailPrice: r.price * S.rooms, nights: nights(), guests: S.guests, adults: S.guests, children: 0, checkIn: S.checkIn, checkOut: S.checkOut, date: S.checkIn, image: h.image, addedAt: Date.now() });
    location.href = paths.url('b2b/checkout.html');
  });
  rooms();
  void ui; void api;
});
