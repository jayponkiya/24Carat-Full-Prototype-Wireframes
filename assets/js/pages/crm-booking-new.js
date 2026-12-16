/**
 * Create booking (sales desk / offline partner booking): customer → package or custom lines → dates + pax →
 * live price (B2C or partner level, GST, TCS) → payment (send link / record now / partner wallet / partner credit
 * with credit-limit check). Creates TCV-xxxx and opens the booking. Prefill: ?customer=C-xxxx · ?package=PKG-xxxx
 * API: POST /api/v1/admin/bookings
 */
TCV.ready(async ({ fmt, crm, api, ui, wallet, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const params = new URLSearchParams(location.search);
  const [customers, packages, partners, wallets] = await Promise.all([crm.list('customers'), crm.list('packages'), crm.list('partners'), wallet.all()]);
  const live = packages.filter((p) => p.status === 'published');
  const me = crm.me();
  const S = { customerId: params.get('customer') || '', partnerId: '', pkg: params.get('package') || live[0].id, date: '', adults: 2, children: 0, extras: [], pay: 'link', ref: '' };
  const intlOf = (p) => p.type === 'international';
  const pkgOf = () => live.find((p) => p.id === S.pkg);
  const deps = () => (pkgOf()?.departures || []).filter((d) => d.dateOffset > 0 && d.seatsLeft > 0);
  if (params.get('lead')) { const l = (await crm.list('leads')).find((x) => x.id === params.get('lead')); if (l?.customerId) S.customerId = l.customerId; else if (l) ui.toast(`Convert ${l.name} to a customer first, then create the booking.`, { type: 'warning', timeout: 6000 }); }
  if (!S.date) S.date = deps()[0] ? fmt.iso(deps()[0].dateOffset) : fmt.iso(30);
  function price() {
    const p = pkgOf();
    const dep = deps().find((d) => fmt.iso(d.dateOffset) === S.date);
    const per = S.partnerId ? (p.b2bPrice || Math.round(p.priceFrom * 0.92)) : dep?.price || p.priceFrom;
    const lines = [{ group: 'Package', label: `${p.title} · ${p.nights}N/${p.days}D`, detail: `${fmt.plural(S.adults, 'adult')} × ${fmt.inr(per)}`, amount: per * S.adults }];
    if (S.children) lines.push({ group: 'Package', label: 'Child (with bed)', detail: `${S.children} × ${fmt.inr(Math.round(per * 0.7))}`, amount: Math.round(per * 0.7) * S.children });
    S.extras.forEach((x) => lines.push({ group: 'Add-ons', label: x.label, detail: '', amount: x.amount }));
    const sub = lines.reduce((a, l) => a + l.amount, 0);
    const gst = Math.round(sub * 0.05);
    const tcs = intlOf(p) && !S.partnerId ? Math.round((sub + gst) * 0.05) : 0;
    return { lines, sub, gst, tcs, total: sub + gst + tcs, per, dep };
  }
  const pw = () => wallets.find((w) => w.owner === S.partnerId);
  function render() {
    const p = pkgOf(), c = price(), w = pw();
    const creditLeft = w ? Math.max(0, (w.credit || 0) - (w.creditUsed || 0)) : 0;
    root.innerHTML = `<div class="detail__main">
      <section class="card-box"><h2 class="h5">1 · Customer</h2><div class="form-grid">
        <div class="field"><label class="field__label" for="bn-c">Customer *</label><select class="select" id="bn-c" data-s="customerId"><option value="">Select customer</option>${customers.map((x) => `<option value="${x.id}" ${x.id === S.customerId ? 'selected' : ''}>${e(x.name)} · ${x.id} · ${e(x.phone || '')}</option>`).join('')}</select><small class="field__hint">Not listed? <a class="link" href="customers.html?new=1">Add customer</a></small></div>
        <div class="field"><label class="field__label" for="bn-p">Booked through</label><select class="select" id="bn-p" data-s="partnerId"><option value="">Direct (sales desk)</option>${partners.filter((x) => x.status === 'Active').map((x) => `<option value="${x.id}" ${x.id === S.partnerId ? 'selected' : ''}>${e(x.company)} · ${e(x.pricingGroup || '')}</option>`).join('')}</select><small class="field__hint">Partner bookings use partner prices and can pay from wallet or credit.</small></div></div></section>
      <section class="card-box"><h2 class="h5">2 · Trip</h2><div class="form-grid">
        <div class="field span-all"><label class="field__label" for="bn-k">Package *</label><select class="select" id="bn-k" data-s="pkg">${live.map((x) => `<option value="${x.id}" ${x.id === S.pkg ? 'selected' : ''}>${e(x.title)} · ${x.nights}N · from ${fmt.inr(x.priceFrom)}</option>`).join('')}</select></div>
        <div class="field">${deps().length ? `<label class="field__label" for="bn-d">Fixed departure *</label><select class="select" id="bn-d" data-s="date">${deps().map((d) => `<option value="${fmt.iso(d.dateOffset)}" ${fmt.iso(d.dateOffset) === S.date ? 'selected' : ''}>${fmt.date(fmt.toDate(d.dateOffset))} · ${d.seatsLeft} seats · ${fmt.inr(d.price)}</option>`).join('')}</select>` : `<label class="field__label" for="bn-d">Travel date *</label><input class="input" id="bn-d" data-s="date" data-date="future" value="${S.date}">`}</div>
        <div class="form-grid"><div class="field"><label class="field__label" for="bn-a">Adults</label><input class="input" id="bn-a" type="number" min="1" max="${c.dep ? c.dep.seatsLeft : 20}" data-s="adults" value="${S.adults}"></div><div class="field"><label class="field__label" for="bn-ch">Children</label><input class="input" id="bn-ch" type="number" min="0" max="8" data-s="children" value="${S.children}"></div></div>
        ${c.dep && S.adults + S.children > c.dep.seatsLeft ? `<p class="alert alert--danger span-all">${I('triangle-alert')} Only ${c.dep.seatsLeft} seats left on this departure.</p>` : ''}
      </div>
      <div class="cluster mt-4"><button class="btn btn--ghost btn--sm" type="button" data-extra>${I('plus')} Add extra line</button>${S.extras.map((x, i) => `<span class="badge">${e(x.label)} · ${fmt.inr(x.amount)} <button class="icon-btn icon-btn--xs" type="button" data-rmx="${i}" aria-label="Remove ${e(x.label)}">${I('x')}</button></span>`).join('')}</div></section>
      <section class="card-box"><h2 class="h5">3 · Payment</h2><div class="stack">
        ${[['link', 'Send payment link', `Customer pays ${fmt.inr(Math.round(c.total * 0.25))} advance or full online`, 'send'], ['record', 'Record payment received', 'UPI / card / bank transfer already received', 'receipt'], ...(S.partnerId ? [['wallet', 'Partner wallet', `Balance ${fmt.inr(w?.balance || 0)}`, 'wallet'], ['credit', 'Partner credit', `${fmt.inr(creditLeft)} of ${fmt.inr(w?.credit || 0)} available${w?.blocked ? ' · BLOCKED' : ''}`, 'credit-card']] : [])].map(([k, l, d, ic]) => `<label class="opt"><input type="radio" name="pay" value="${k}" ${S.pay === k ? 'checked' : ''} data-s="pay"><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>${I(ic)} ${l}</strong><small>${d}</small></span></label>`).join('')}
        ${S.pay === 'record' ? `<div class="field"><label class="field__label" for="bn-r">Payment reference / UTR *</label><input class="input" id="bn-r" data-s="ref" value="${e(S.ref)}"></div>` : ''}
        ${S.pay === 'wallet' && (w?.balance || 0) < c.total ? `<p class="alert alert--danger">${I('triangle-alert')} Wallet balance ${fmt.inr(w?.balance || 0)} is less than ${fmt.inr(c.total)}. Ask the partner to top up or use credit.</p>` : ''}
        ${S.pay === 'credit' && (w?.blocked || creditLeft < c.total) ? `<p class="alert alert--danger">${I('ban')} ${w?.blocked ? 'Credit is blocked for this partner.' : `Credit limit exceeded — needs ${fmt.inr(c.total)}, available ${fmt.inr(creditLeft)}.`} Booking can’t be paid on credit.</p>` : ''}
      </div></section></div>
      <aside class="detail__side"><section class="card-box quote-sum sticky-side"><img class="side-img" src="${TCV.paths.url(p.image + '-800.webp')}" width="800" height="600" alt=""><h2 class="h5 mt-3">${e(p.title)}</h2><p class="text-sm text-muted m-0">${fmt.date(new Date(S.date))} · ${fmt.plural(S.adults + S.children, 'traveller')} · ${S.partnerId ? 'Partner price' : 'B2C price'}</p>
        <dl class="mt-3">${c.lines.map((l) => `<dt>${e(l.label)}<br><small class="text-muted">${e(l.detail)}</small></dt><dd>${fmt.inr(l.amount)}</dd>`).join('')}<dt>GST 5%</dt><dd>${fmt.inr(c.gst)}</dd>${c.tcs ? `<dt>TCS 5%</dt><dd>${fmt.inr(c.tcs)}</dd>` : ''}<dt class="is-total">Total</dt><dd class="is-total">${fmt.inr(c.total)}</dd></dl>
        <button class="btn btn--accent btn--block mt-4" type="button" data-create>${I('briefcase')} Create booking</button></section></aside>`;
    ui.bind(root);
  }
  root.addEventListener('change', (ev) => {
    const t = ev.target, k = t.dataset.s;
    if (!k) return;
    S[k] = ['adults', 'children'].includes(k) ? Math.max(k === 'adults' ? 1 : 0, +t.value || 0) : t.value;
    if (k === 'pkg') S.date = deps()[0] ? fmt.iso(deps()[0].dateOffset) : fmt.iso(30);
    if (k === 'partnerId' && !S.partnerId && ['wallet', 'credit'].includes(S.pay)) S.pay = 'link';
    if (k !== 'ref') render();
  });
  root.addEventListener('input', (ev) => { if (ev.target.dataset.s === 'ref') S.ref = ev.target.value; });
  root.addEventListener('click', async (ev) => {
    const x = ev.target.closest('[data-rmx]');
    if (x) { S.extras.splice(+x.dataset.rmx, 1); return render(); }
    if (ev.target.closest('[data-extra]')) {
      const m = ui.modal({ title: 'Add extra line', body: `<form class="stack" data-ex novalidate><div class="field"><label class="field__label" for="ex-l">Description *</label><input class="input" id="ex-l" name="l" required placeholder="e.g. Airport lounge, 2 pax"></div><div class="field"><label class="field__label" for="ex-a">Amount (₹) *</label><input class="input" id="ex-a" name="a" type="number" min="1" required></div><button class="btn btn--accent btn--block" type="submit">Add</button></form>` });
      m.querySelector('[data-ex]').addEventListener('submit', (e2) => { e2.preventDefault(); const l = e2.target.l.value.trim(), a = +e2.target.a.value; if (!l || !(a > 0)) { ui.toast('Fill both fields.', { type: 'warning' }); return; } S.extras.push({ label: l, amount: a }); ui.closeModal(m); render(); });
      return;
    }
    const btn = ev.target.closest('[data-create]');
    if (!btn) return;
    const c = price(), p = pkgOf(), cust = customers.find((x) => x.id === S.customerId), w = pw(), part = partners.find((x) => x.id === S.partnerId);
    if (!cust) { $('#bn-c').focus(); ui.toast('Select the customer first.', { type: 'error' }); return; }
    if (c.dep && S.adults + S.children > c.dep.seatsLeft) { ui.toast('Not enough seats on this departure.', { type: 'error' }); return; }
    if (S.pay === 'record' && S.ref.trim().length < 6) { $('#bn-r').focus(); ui.toast('Enter the payment reference (6+ characters).', { type: 'error' }); return; }
    if (S.pay === 'wallet' && (w?.balance || 0) < c.total) { ui.toast('Wallet balance too low.', { type: 'error', title: 'Payment blocked' }); return; }
    if (S.pay === 'credit' && (w?.blocked || (w.credit - w.creditUsed) < c.total)) { ui.toast('Credit limit exceeded or credit blocked.', { type: 'error', title: 'Payment blocked' }); return; }
    await ui.busy(btn, async () => {
      const id = api.nextId('TCV-', 10500), now = new Date().toISOString();
      const paidNow = ['record', 'wallet', 'credit'].includes(S.pay) ? c.total : 0;
      if (S.pay === 'wallet' || S.pay === 'credit') await wallet.post({ owner: S.partnerId, type: 'Debit', amount: c.total, reason: `Booking payment · ${id}`, ref: id, by: me.id, credit: S.pay === 'credit' });
      const method = { link: 'Payment link', record: `Recorded · ${S.ref.trim()}`, wallet: 'Partner wallet', credit: 'Partner credit' }[S.pay];
      const tlx = [{ at: now, status: 'Draft', note: `Created by ${me.name}${part ? ' for ' + part.company : ''}` }, paidNow ? { at: now, status: 'Paid', note: `${fmt.inr(c.total)} via ${method}` } : { at: now, status: 'Payment pending', note: `Payment link sent · ${fmt.inr(Math.round(c.total * 0.25))} advance` }];
      await api.create('bookings', { id, channel: part ? 'B2B' : 'CRM', partnerId: part?.id, customerId: cust.id, customer: part ? `${cust.name} (via ${part.company})` : cust.name, email: cust.email, phone: cust.phone, type: 'package', packageId: p.id, title: p.title, image: p.image, travelOffset: Math.round((new Date(S.date) - fmt.toDate(0)) / 864e5), nights: p.nights, pax: { adults: S.adults, children: S.children }, amount: c.total, paid: paidNow, due: c.total - paidNow, payNow: paidNow || Math.round(c.total * 0.25), status: paidNow ? 'Paid' : 'Payment pending', paymentStatus: paidNow ? 'Success' : 'Initiated', createdOffset: 0, createdAt: now, method, lines: c.lines, gst: c.gst, tcs: c.tcs, discount: 0, travellers: [], owner: me.id, payments: paidNow ? [{ id: 'pay_' + Math.random().toString(36).slice(2, 12).toUpperCase(), at: now, amount: c.total, method, status: 'Success' }] : [], ...(S.pay === 'wallet' ? { walletUsed: c.total } : S.pay === 'credit' ? { creditUsed: c.total } : {}), timeline: tlx });
      if (c.dep) { const dps = p.departures.map((d) => (d.id === c.dep.id ? { ...d, seatsLeft: d.seatsLeft - S.adults - S.children } : d)); await api.update('packages', p.id, { departures: dps }); }
      crm.audit('Created', 'Booking', id, `${p.title} · ${fmt.inr(c.total)}`);
      store.set('flash', `Booking ${id} created · ${fmt.inr(c.total)}${paidNow ? ' paid' : ' — payment link sent'}.`);
      location.href = `booking.html?id=${id}`;
    });
  });
  render();
});
