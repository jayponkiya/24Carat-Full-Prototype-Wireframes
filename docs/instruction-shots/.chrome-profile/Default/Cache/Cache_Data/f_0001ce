/**
 * trip.js — one pricing + booking engine for the builder, trip summary, checkout and payment pages.
 *   TCV.trip.load()                 → { destinations, hotels, flights, vehicles, packages } (cached)
 *   TCV.trip.price(draftOrCart, d)  → { lines[], subtotal, discount, gst, tcs, total, international }
 *   TCV.trip.createBooking(...)     → writes a booking (+ payment) to localStorage for My Trips / CRM
 * Prices in INR. GST 5% on tour packages (settings.gst.packages), 12/18% on hotel-only, TCS 5% shown for
 * international packages (claimable). // API: POST /api/v1/quotes/price  (server re-prices; this mirrors it)
 */
(function (TCV) {
  'use strict';
  const AIRPORT = { bali: 'DPS', dubai: 'DXB', maldives: 'MLE', thailand: 'BKK', singapore: 'SIN', kashmir: 'SXR', kerala: 'COK', goa: 'GOX', turkey: 'IST', malaysia: 'KUL' };
  const ADDONS = [
    { code: 'INS', name: 'Travel insurance', icon: 'shield-check', price: 899, per: 'pax', note: 'Medical cover up to $50,000' },
    { code: 'VISA', name: 'Visa assistance', icon: 'stamp', price: 3500, per: 'pax', note: 'e-Visa filing & document check', intlOnly: true },
    { code: 'LOUNGE', name: 'Airport lounge access', icon: 'coffee', price: 2200, per: 'pax', note: 'Departure lounge, one airport' },
    { code: 'SIM', name: 'Local SIM / eSIM', icon: 'smartphone', price: 999, per: 'pax', note: 'Data pack for the whole trip', intlOnly: true },
    { code: 'DINNER', name: 'Candle-light dinner', icon: 'utensils', price: 6500, per: 'trip', note: 'Private set-up for two' },
    { code: 'PHOTO', name: 'Holiday photoshoot', icon: 'camera', price: 7500, per: 'trip', note: '1 hour · 40 edited photos' },
    { code: 'CAKE', name: 'Celebration cake & décor', icon: 'party-popper', price: 2800, per: 'trip', note: 'Birthday / anniversary surprise' },
  ];
  const COUPONS = { ISLAND6K: { off: 6000, label: '₹6,000 off', min: 30000 }, EUROEARLY: { off: 15000, label: '₹15,000 off', min: 120000 }, BALLOONLOVE: { off: 5000, label: 'Free balloon ride (₹5,000)', min: 50000 }, FIRSTTRIP: { pct: 5, cap: 5000, label: '5% off (max ₹5,000)', min: 10000 } };

  let cache;
  async function load(force) {
    // Always refresh settings so CRM › Settings › GST % applies to live quotes immediately.
    const s = await TCV.api.get('settings', {}, { delay: false });
    if (cache && !force) {
      cache.settings = s.data;
      return cache;
    }
    const [d, h, f, v, p] = await Promise.all(['destinations', 'hotels', 'flights', 'vehicles', 'packages'].map((n) => TCV.api.get(n, {}, { delay: false })));
    cache = { destinations: d.data, hotels: h.data, flights: f.data, vehicles: v.data.filter((x) => x.status !== 'Inactive'), packages: p.data, settings: s.data };
    return cache;
  }

  const pax = (x) => (+x.adults || 0) + (+x.children || 0);
  const round = (n) => Math.round(n);

  /** Lines for a custom builder draft. */
  function customLines(dr, D) {
    const lines = [];
    const dests = dr.destinations.map((s) => D.destinations.find((d) => d.slug === s)).filter(Boolean);
    const nights = dests.reduce((a, d) => a + (+dr.nights?.[d.slug] || 0), 0);
    const p = pax(dr);
    if (dr.flight) {
      const f = D.flights.find((x) => x.id === dr.flight.id);
      if (f) {
        const fare = dr.flight.fare || f.fare;
        const mult = dr.flight.return ? 2 : 1;
        lines.push({ group: 'Flights', label: `${f.airline} ${f.code} · ${f.from} → ${f.to}${mult === 2 ? ' + return' : ''}`, detail: `${dr.adults} adult${dr.adults > 1 ? 's' : ''}${dr.children ? ` + ${dr.children} child` : ''}`, amount: round(fare * mult * dr.adults + fare * 0.9 * mult * (dr.children || 0)) });
      }
    }
    dests.forEach((d) => {
      const sel = dr.hotels?.[d.slug];
      const n = +dr.nights?.[d.slug] || 0;
      if (!sel || !n) return;
      const h = D.hotels.find((x) => x.id === sel.hotelId);
      const r = h?.rooms.find((x) => x.id === sel.roomId);
      if (h && r) lines.push({ group: 'Hotels', label: `${h.name} · ${r.name}`, detail: `${n} night${n > 1 ? 's' : ''} × ${dr.rooms} room${dr.rooms > 1 ? 's' : ''} · ${r.board}`, amount: r.price * n * dr.rooms });
    });
    if (dr.vehicle) {
      const v = D.vehicles.find((x) => x.id === dr.vehicle);
      if (v) lines.push({ group: 'Transfers', label: `${v.name} · ${v.model}`, detail: `${nights + 1} days with driver, tolls & parking`, amount: v.ratePerDay * (nights + 1) });
    }
    const intl = dests.some((d) => d.type === 'international');
    (dr.addons || []).forEach((code) => {
      const a = ADDONS.find((x) => x.code === code);
      if (a && (!a.intlOnly || intl)) lines.push({ group: 'Add-ons', label: a.name, detail: a.per === 'pax' ? `${p} × ${TCV.fmt.inr(a.price)}` : 'per trip', amount: a.per === 'pax' ? a.price * p : a.price });
    });
    const base = lines.reduce((a, l) => a + l.amount, 0);
    if (base) lines.push({ group: 'Service', label: 'Planning & 24×7 support fee', detail: 'Dedicated consultant, on-trip assistance', amount: round(Math.max(1500, base * 0.04) / 10) * 10 });
    return { lines, intl, nights };
  }

  /** Child fare = 90% of the adult fare, rounded to ₹100. */
  const childFare = (fare) => round((fare * 0.9) / 100) * 100;

  /** The "Flights" cart line for an item that carries c.flight (package or accepted quotation). */
  function flightLine(c) {
    const f = c.flight, cf = childFare(f.fare);
    return { group: 'Flights', label: `Return flights · ${f.route}`, detail: `${f.airline} ${f.code} · ${f.cabin} · ${c.adults} × ${TCV.fmt.inr(f.fare)}${c.children ? ` + ${c.children} × ${TCV.fmt.inr(cf)}` : ''}`, amount: f.fare * c.adults + cf * (c.children || 0) };
  }

  /**
   * Optional "Add return flights" block shown when accepting a quotation that has no flights yet.
   * st = { on, from, cabin }; ctx = { id, intl, destination, date, adults, children, net(fare) → fare to charge }.
   * Returns the live numbers and the markup (same look as the package booking card).
   */
  function quoteFlightAddon(st, ctx) {
    const { fmt } = TCV, I = (n) => (TCV.b2b ? TCV.b2b.I(n, 'icon--sm') : TCV.acct.I(n, 'icon--sm'));
    const fq = flightQuote({ id: ctx.id, type: ctx.intl ? 'international' : 'domestic', destination: ctx.destination }, { from: st.from, cabin: st.cabin, date: ctx.date });
    const adult = ctx.net ? ctx.net(fq.fare) : fq.fare, child = childFare(adult);
    const total = adult * ctx.adults + child * (ctx.children || 0);
    const opt = (o, cur) => Object.keys(o).map((x) => `<option ${x === cur ? 'selected' : ''}>${x}</option>`).join('');
    const html = `<div class="addon ${st.on ? 'is-on' : ''}">
      <label class="addon__head"><input type="checkbox" data-flight-on ${st.on ? 'checked' : ''}><span><strong>${I('plane', 'icon--sm')} Add return flights</strong><small>${st.on ? fq.airline + ' · ' + fq.stops : 'Ex-' + st.from + ' · fare shown for the travel date'}</small></span><em>+${fmt.inr(adult)}<small>/person</small></em></label>
      ${st.on ? `<div class="addon__body"><div class="form-grid"><div class="field"><label class="field__label" for="qf-from">Fly from</label><select class="select" id="qf-from" data-flight-from>${opt(FLIGHT_CITIES, st.from)}</select></div><div class="field"><label class="field__label" for="qf-cabin">Cabin</label><select class="select" id="qf-cabin" data-flight-cabin>${opt(FLIGHT_CABINS, st.cabin)}</select></div></div><p class="addon__note">${fmt.escape(fq.route)} · ${fq.airline} ${fq.code} · dep ${fq.dep}, return ${fq.ret} · ${fq.baggage}</p></div>` : ''}
    </div>`;
    return { fq, adult, total, html };
  }

  /** Lines for a Phase-2 cart item (package / hotel / flight). */
  function cartLines(c, D) {
    if (c.type === 'package') {
      const p = D.packages.find((x) => x.id === c.id);
      const child = round((c.pricePP * 0.7) / 100) * 100;
      const lines = [{ group: 'Package', label: `${c.title} · ${p ? p.nights + 'N/' + p.days + 'D' : ''}`, detail: `${c.adults} adult${c.adults > 1 ? 's' : ''} × ${TCV.fmt.inr(c.pricePP)}`, amount: c.pricePP * c.adults }];
      if (c.children) lines.push({ group: 'Package', label: 'Children (2–11 yrs)', detail: `${c.children} × ${TCV.fmt.inr(child)}`, amount: child * c.children });
      if (c.flight) lines.push(flightLine(c));
      return { lines, intl: p?.type === 'international', nights: p?.nights || c.nights };
    }
    if (c.type === 'hotel') return { lines: [{ group: 'Hotel', label: c.title, detail: `${c.nights} night${c.nights > 1 ? 's' : ''} · ${c.guests} guests`, amount: c.price * c.nights }], intl: false, nights: c.nights, hotelOnly: true, nightly: c.price };
    if (c.type === 'quote') return { lines: c.flight ? [...c.lines, flightLine(c)] : c.lines, intl: !!c.intl, nights: c.nights }; // accepted quotation (CP-/ENQ-); flight is an optional add-on
    if (c.type === 'flight') {
      const lines = [{ group: 'Flight', label: c.title, detail: `${c.adults} adult${c.adults > 1 ? 's' : ''}${c.children ? ` + ${c.children} child` : ''} · ${c.cabin}`, amount: round(c.fare * c.adults + c.fare * 0.9 * (c.children || 0)) }];
      lines.push({ group: 'Flight', label: 'Convenience fee', detail: `${pax(c)} × ₹299`, amount: 299 * pax(c) });
      return { lines, intl: false, flightOnly: true };
    }
    return { lines: [], intl: false };
  }

  function coupon(code, subtotal) {
    const c = COUPONS[String(code || '').toUpperCase()];
    if (!c) return { ok: false, error: 'This code isn’t valid.' };
    if (subtotal < c.min) return { ok: false, error: `Valid on bookings above ${TCV.fmt.inr(c.min)}.` };
    return { ok: true, code: String(code).toUpperCase(), label: c.label, amount: c.off || Math.min(c.cap, round((subtotal * c.pct) / 100)) };
  }

  /** Full quote. `opts.coupon` applies a code; `opts.delta` adds a re-check price change. */
  function price(item, D, opts = {}) {
    const r = item.type === 'custom' ? customLines(item, D) : cartLines(item, D);
    const subtotal = r.lines.reduce((a, l) => a + l.amount, 0) + (opts.delta || 0);
    const cp = opts.coupon ? coupon(opts.coupon, subtotal) : null;
    const discount = cp?.ok ? cp.amount : 0;
    const taxable = Math.max(0, subtotal - discount);
    const gstPkg = D.settings?.gst?.packages ?? D.settings?.tax?.gstPackages ?? 5;
    const gstRate = r.flightOnly ? 0 : r.hotelOnly ? (r.nightly > 7500 ? 18 : 12) : Number(gstPkg) || 5;
    const gst = round((taxable * gstRate) / 100);
    const tcs = r.intl ? round(((taxable + gst) * 5) / 100) : 0;
    return { ...r, subtotal, delta: opts.delta || 0, coupon: cp, discount, gstRate, gst, tcs, total: taxable + gst + tcs };
  }

  /** Title / dates summary used on summary, checkout and booking records. */
  function describe(item, D) {
    if (item.type !== 'custom') return { title: item.title, start: item.date || item.checkIn, nights: item.nights || 0, image: item.image, adults: item.adults || item.guests || 1, children: item.children || 0 };
    const ds = item.destinations.map((s) => D.destinations.find((d) => d.slug === s)).filter(Boolean);
    const nights = ds.reduce((a, d) => a + (+item.nights?.[d.slug] || 0), 0);
    return { title: `Custom ${ds.map((d) => d.name).join(' + ')} trip`, start: item.start, nights, image: ds[0]?.image, adults: item.adults, children: item.children || 0 };
  }

  /** Persist a booking for My Trips (Phase 4) and the CRM bookings list (Phase 7). */
  async function createBooking({ item, quote, travellers, documents, payNow, method, walletUsed }) {
    const D = await load();
    const info = describe(item, D);
    const s = TCV.auth.session('b2c');
    const id = TCV.api.nextId('TCV-', 10500);
    const startOffset = info.start ? Math.round((new Date(info.start) - new Date().setHours(0, 0, 0, 0)) / 864e5) : 30;
    const rec = {
      id, channel: 'B2C', customerId: s?.refId || 'C-GUEST', customer: s?.name || travellers?.[0]?.name || 'Guest', email: s?.email || travellers?.[0]?.email || '',
      packageId: item.type === 'package' ? item.id : null, type: item.type, title: info.title, image: info.image || null,
      travelDate: info.start || null, travelOffset: startOffset, nights: info.nights, pax: { adults: info.adults, children: info.children },
      amount: quote.total, paid: 0, due: quote.total, payNow, method, walletUsed: walletUsed || 0,
      status: 'Payment pending', paymentStatus: 'Initiated', createdOffset: 0,
      flight: item.flight || null, lines: quote.lines, gst: quote.gst, tcs: quote.tcs, discount: quote.discount, coupon: quote.coupon?.ok ? quote.coupon.code : null,
      travellers, documents, payments: [], timeline: [{ at: new Date().toISOString(), status: 'Draft', note: 'Booking created on website' }, { at: new Date().toISOString(), status: 'Payment pending', note: `Awaiting ${TCV.fmt.inr(payNow)} via ${method}` }],
    };
    await TCV.api.create('bookings', rec); // API: POST /api/v1/bookings
    return rec;
  }

  /** Apply a payment outcome to a booking (gateway callback in production). */
  async function settle(id, status) {
    const { data: all } = await TCV.api.get('bookings', {}, { delay: false });
    const b = all.find((x) => x.id === id);
    if (!b) return null;
    const now = new Date().toISOString();
    const txn = 'pay_' + Math.random().toString(36).slice(2, 12).toUpperCase();
    const pay = { id: txn, at: now, amount: b.payNow, method: b.method, status: { success: 'Success', failed: 'Failed', pending: 'Pending' }[status] };
    let patch;
    if (status === 'success') {
      const paid = (b.paid || 0) + b.payNow;
      const full = paid >= b.amount;
      // A balance payment on an already-confirmed trip keeps its status; a new booking moves to Supplier pending.
      const keep = ['Confirmed', 'Action required', 'Amendment requested', 'Completed'].includes(b.status);
      const tl = [...(b.timeline || []), { at: now, status: full ? 'Paid' : 'Partially paid', note: `${TCV.fmt.inr(b.payNow)} received · ${txn}` }];
      if (!keep) tl.push({ at: now, status: 'Supplier pending', note: 'Hotels and transfers being confirmed (usually within 24 h)' });
      patch = { paid, due: b.amount - paid, paymentStatus: full ? 'Success' : 'Partially paid', status: keep ? b.status : 'Supplier pending', payments: [...(b.payments || []), pay], timeline: tl };
      if (b.walletUsed) {
        TCV.store.update('wallet', (w) => ({ ...(w || {}), balance: Math.max(0, (w?.balance ?? 4500) - b.walletUsed) }), {});
        TCV.store.push('created_ledger', { id: TCV.api.nextId('LG-', 90100), owner: b.customerId, type: 'debit', amount: b.walletUsed, ref: b.id, note: 'Used for booking ' + b.id, createdAt: now });
      }
    } else if (status === 'failed') {
      patch = { paymentStatus: 'Failed', payments: [...(b.payments || []), pay], timeline: [...(b.timeline || []), { at: now, status: 'Payment failed', note: 'Bank declined the transaction · no money deducted' }] };
    } else {
      patch = { paymentStatus: 'Pending', payments: [...(b.payments || []), pay], timeline: [...(b.timeline || []), { at: now, status: 'Payment pending', note: 'Awaiting bank confirmation' }] };
    }
    await TCV.api.update('bookings', id, patch); // API: POST /api/v1/payments/webhook
    return { ...b, ...patch, txn };
  }

  /** Shared price-summary card (builder sidebar, trip summary, checkout). */
  function summaryHTML(item, q, D, { foot = '', empty = 'Pick a destination to start pricing your trip.' } = {}) {
    const { fmt } = TCV;
    const e = fmt.escape;
    const I = (n, c = 'icon--sm') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
    const info = describe(item, D);
    if (!q.lines.length) return `<div class="sum"><div class="sum__empty">${I('map', '')}<p>${empty}</p></div></div>`;
    const end = info.start && info.nights ? new Date(new Date(info.start).getTime() + info.nights * 864e5) : null;
    let g = '';
    const lines = q.lines.map((l) => { const h = l.group !== g ? `<p class="sum__group">${e(l.group)}</p>` : ''; g = l.group; return `${h}<div class="sum__line"><span>${e(l.label)}<small>${e(l.detail || '')}</small></span><strong>${fmt.inr(l.amount)}</strong></div>`; }).join('');
    const p = Math.max(1, info.adults + info.children);
    return `<div class="sum">
      ${info.image ? `<div class="sum__media"><img src="${TCV.paths.url(info.image + '-800.webp')}" alt="" width="800" height="400" loading="lazy"><strong>${e(info.title)}</strong></div>` : ''}
      <div class="sum__body">
        <div class="sum__meta">${info.start ? `<span>${I('calendar')}${fmt.date(info.start, { short: true })}${end ? ' – ' + fmt.date(end, { short: true }) : ''}</span>` : ''}${info.nights ? `<span>${I('moon')}${info.nights}N/${info.nights + 1}D</span>` : ''}<span>${I('users')}${fmt.plural(info.adults, 'adult')}${info.children ? `, ${fmt.plural(info.children, 'child', 'children')}` : ''}</span></div>
        ${lines}
        ${q.delta ? `<div class="sum__line sum__line--delta"><span>Supplier fare update</span><strong>+ ${fmt.inr(q.delta)}</strong></div>` : ''}
        ${q.discount ? `<div class="sum__line sum__line--off"><span>Coupon ${e(q.coupon.code)}</span><strong>− ${fmt.inr(q.discount)}</strong></div>` : ''}
        ${q.gst ? `<div class="sum__line"><span>GST ${q.gstRate}%</span><strong>${fmt.inr(q.gst)}</strong></div>` : ''}
        ${q.tcs ? `<div class="sum__line"><span>TCS 5%<small>Claimable in your ITR against PAN</small></span><strong>${fmt.inr(q.tcs)}</strong></div>` : ''}
        <div class="sum__tot"><span>Total</span><strong>${fmt.inr(q.total)}</strong></div>
        <p class="sum__pp">≈ ${fmt.inr(q.total / p)} per person</p>
        ${foot}
      </div></div>`;
  }


  /* ---- Flight add-on for packages (static demo fares; API: POST /api/v1/flights/quote) ---- */
  const FLIGHT_CITIES = { Ahmedabad: 1, Mumbai: 1.05, Delhi: 1.1, Pune: 1.08, Bengaluru: 1.12, Hyderabad: 1.1, Chennai: 1.14, Kolkata: 1.18 };
  const FLIGHT_CABINS = { Economy: 1, 'Premium Economy': 1.55, Business: 3.1 };
  /** Per-person return fare. Varies with route type, home city, cabin, weekend/peak month and how close the date is. */
  function flightQuote(pkg, { from = 'Ahmedabad', cabin = 'Economy', date } = {}) {
    const intl = pkg.type === 'international';
    const d = date ? new Date(date) : new Date(Date.now() + 45 * 864e5);
    const days = Math.round((d - new Date().setHours(0, 0, 0, 0)) / 864e5);
    const peak = [4, 5, 9, 10, 11].includes(d.getMonth()) ? 1.12 : 1; // May, Jun, Oct, Nov, Dec
    const weekend = [5, 6, 0].includes(d.getDay()) ? 1.06 : 1;
    const soon = days < 15 ? 1.18 : days > 60 ? 0.94 : 1;
    const base = intl ? 19800 : 7200;
    const fare = Math.round((base * (FLIGHT_CITIES[from] || 1) * (FLIGHT_CABINS[cabin] || 1) * peak * weekend * soon) / 100) * 100;
    const key = pkg.destination.toLowerCase();
    const airline = !intl ? 'IndiGo' : /dubai|turkey|europe/.test(key) ? 'Emirates' : /singapore/.test(key) ? 'Singapore Airlines' : 'Air India';
    const code = { IndiGo: '6E', Emirates: 'EK', 'Singapore Airlines': 'SQ', 'Air India': 'AI' }[airline] + (400 + (pkg.id.replace(/\D/g, '') % 500));
    const [dh, ah] = intl ? ['02:35', '22:10'] : ['06:15', '19:40'];
    return { fare, from, cabin, airline, code, dep: dh, ret: ah, stops: intl ? 'Non-stop / 1 stop' : 'Non-stop', baggage: intl ? '25 kg check-in + 7 kg cabin' : '15 kg check-in + 7 kg cabin', route: from + ' ⇄ ' + pkg.destination };
  }

  TCV.trip = { quoteFlightAddon, flightQuote, FLIGHT_CITIES, FLIGHT_CABINS, load, price, describe, coupon, createBooking, settle, summaryHTML, ADDONS, AIRPORT, pax };
})(window.TCV);
