/** B2B checkout step 2 — live supplier re-check (price may change → accept/decline), then pay by Wallet / Credit limit / Gateway
 *  with rule checks: wallet shortfall → blocked (+ top-up link); credit over limit / blocked / not enabled → blocked.
 *  API: POST /api/v1/b2b/checkout/recheck · POST /api/v1/b2b/bookings · POST /api/v1/payments/order */
TCV.ready(async ({ fmt, api, ui, store, paths, trip, wallet }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  let c = await TCV.b2b.ctx();
  const cart = store.get('b2b_cart');
  const co = store.get('b2b_checkout');
  const root = $('[data-root]');
  if (!cart || !co) { location.replace(paths.url(cart ? 'b2b/checkout.html' : 'b2b/packages.html')); return; }
  const D = await trip.load();
  let delta = 0;
  // ---- supplier re-check ----
  const m = ui.modal({ title: 'Re-checking availability & price', size: 'sm', body: `<div class="recheck"><span class="recheck__spin" aria-hidden="true"></span><p>Confirming with the supplier…</p></div>` });
  await new Promise((r) => setTimeout(r, 1400)); // API: POST /api/v1/b2b/checkout/recheck
  const n = store.update('b2b_recheck', (v) => (v || 0) + 1, 0);
  const base = trip.price(cart, D);
  if (n % 3 === 0 && cart.type !== 'flight') delta = Math.round((base.subtotal * 0.03) / 10) * 10;
  ui.closeModal(m);
  if (delta) {
    const accept = await ui.confirm({ title: 'Price has changed', message: `The supplier updated rates while you were booking: +${fmt.inr(delta)} before tax (${fmt.inr(trip.price(cart, D, { delta }).total)} total, was ${fmt.inr(base.total)}). Continue at the new price?`, confirmText: 'Accept new price', cancelText: 'Go back' });
    if (!accept) { location.href = paths.url('b2b/checkout.html'); return; }
  }
  const q = trip.price(cart, D, { delta });
  const retail = trip.price(TCV.b2b.retailCart(cart), D).total;
  const margin = Math.max(0, retail - q.total);
  let method = 'wallet';
  const METHODS = () => [
    ['wallet', 'Wallet', 'wallet', `Balance ${fmt.inr(c.w.balance || 0)}`],
    ['credit', 'Credit limit', 'credit-card', c.w.credit ? `${fmt.inr(c.avail)} available of ${fmt.inr(c.w.credit)}` : 'Not enabled for your account'],
    ['gateway', 'Card / UPI / Net banking', 'landmark', 'Pay now via secure gateway (demo)'],
  ];
  const draw = () => {
    const chk = TCV.b2b.rules(c, q.total, method);
    root.innerHTML = `<div class="detail__main stack"><section class="card-box stack"><h2 class="h4 m-0">Payment method</h2>${METHODS().map(([k, l, ic, sub]) => { const r = TCV.b2b.rules(c, q.total, k); return `<label class="pay-opt ${r.ok ? '' : 'is-blocked'}"><input type="radio" name="m" value="${k}" ${method === k ? 'checked' : ''}><span><strong>${I(ic)} ${l}</strong><small>${e(sub)}</small></span>${r.ok ? '<span class="badge badge--success">Available</span>' : '<span class="badge badge--danger">Blocked</span>'}</label>`; }).join('')}
      ${chk.ok ? '' : `<p class="alert alert--danger m-0" role="alert">${I('ban')} ${e(chk.msg)} ${chk.topup ? '<a class="link" href="wallet.html">Top up wallet</a>' : ''}</p>`}</section>
      <section class="card-box"><h2 class="h5">Booking for</h2><p class="m-0"><strong>${e(co.customer.name)}</strong> · ${e(co.customer.phone)} · ${e(co.customer.email)}</p><p class="text-sm text-muted m-0">${co.travellers.map((t) => `${e(t.first)} ${e(t.last)}`).join(', ')}</p></section>
      <div class="bookbar"><a class="btn btn--ghost" href="checkout.html">${I('arrow-left')} Back</a><button class="btn btn--accent btn--lg" type="button" data-pay ${chk.ok ? '' : 'disabled'}>${method === 'gateway' ? 'Proceed to gateway' : 'Pay ' + fmt.inr(q.total)} ${I('lock')}</button></div></div>
    <aside class="detail__side"><div class="card-box sum-card"><h2 class="h5 m-0">${e(cart.title)}</h2><p class="text-sm text-muted m-0">${cart.date ? fmt.date(new Date(cart.date)) : ''}${q.nights ? ' · ' + q.nights + ' nights' : ''}</p>
      <dl>${q.lines.map((l) => `<dt>${e(l.label)}</dt><dd>${fmt.inr(l.amount)}</dd>`).join('')}${delta ? `<dt>Supplier rate update</dt><dd>${fmt.inr(delta)}</dd>` : ''}<dt>GST ${q.gstRate}%</dt><dd>${fmt.inr(q.gst)}</dd>${q.tcs ? `<dt>TCS 5%</dt><dd>${fmt.inr(q.tcs)}</dd>` : ''}<dt class="total">Payable</dt><dd class="total">${fmt.inr(q.total)}</dd></dl>
      <div class="margin-box"><div><small>Customer price</small><strong>${fmt.inr(retail)}</strong></div><div><small>Your margin</small><strong class="text-success">${fmt.inr(margin)}</strong></div></div></div></aside>`;
  };
  draw();
  root.addEventListener('change', (ev) => { if (ev.target.name === 'm') { method = ev.target.value; draw(); } });
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-pay]'); if (!b) return;
    c = await TCV.b2b.refresh(); // wallet may have changed since the page loaded
    const chk = TCV.b2b.rules(c, q.total, method);
    if (!chk.ok) { draw(); ui.toast(chk.msg, { type: 'error' }); return; }
    await ui.busy(b, async () => {
      const label = { wallet: 'Wallet', credit: 'Credit limit', gateway: 'Card / UPI (gateway)' }[method];
      const rec = await TCV.b2b.writeBooking({ cart: { ...cart, retailTotal: retail }, quote: q, customer: co.customer, travellers: co.travellers, pay: { method, label, paid: method !== 'gateway' }, c });
      if (method !== 'gateway') {
        await wallet.post({ owner: c.p.id, type: 'Debit', amount: q.total, reason: `Booking ${rec.id} · ${cart.title}`, ref: rec.id, by: c.s.name, credit: method === 'credit' });
      }
      if (cart.type === 'quote') await api.update('enquiries', cart.id, { status: 'Booked', bookingId: rec.id });
      store.remove('b2b_cart'); store.remove('b2b_checkout');
      location.href = paths.url(method === 'gateway' ? `b2c/payment.html?booking=${rec.id}` : `b2b/booking-result.html?booking=${rec.id}&status=success`);
    });
  });
  void api;
});
