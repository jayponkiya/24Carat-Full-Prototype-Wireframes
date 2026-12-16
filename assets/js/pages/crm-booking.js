/**
 * Booking detail (?id=TCV-xxxx): status timeline, services + supplier status/ref, travellers + document status,
 * payments (record payment, payment link, refund to source or wallet), wallet/credit used, amend / cancel
 * request handling, owner, internal notes, manual status override (reason mandatory).
 * Status changes show up in the customer's My Trips and the partner's B2B history (shared data).
 * API: GET/PATCH /api/v1/admin/bookings/:id · POST …/payments · POST …/refunds · POST …/supplier-confirmation
 */
TCV.ready(async ({ fmt, crm, api, ui, wallet }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  await crm.load();
  const emps = (await crm.list('employees')).filter((x) => x.status !== 'On leave');
  const partners = await crm.list('partners');
  const me = crm.me();
  const ALL = ['Draft', 'Payment pending', 'Paid', 'Supplier pending', 'Confirmed', 'Amendment requested', 'Cancel requested', 'Cancelled', 'Completed', 'Action required'];
  let b, docs;
  const load = async () => {
    b = (await crm.list('bookings')).find((x) => x.id === id);
    docs = (await crm.list('documents')).filter((d) => d.bookingId === id);
    if (b) { b.due = b.due ?? Math.max(0, b.amount - (b.paid || 0)); b.paid = b.paid ?? b.amount - b.due; }
  };
  await load();
  if (!b) { root.innerHTML = `<div class="card-box empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Booking ${e(id || '')} not found</p><a class="btn btn--accent" href="bookings.html">Back to bookings</a></div>`; return; }
  const now = () => new Date().toISOString();
  const tl = (status, note) => [...(b.timeline || []), { at: now(), status, note, by: me.id }];
  const save = async (patch, msg, audit) => { await api.update('bookings', b.id, patch); if (audit) crm.audit(audit, 'Booking', b.id, msg || ''); await load(); render(); if (msg) ui.toast(msg, { type: 'success' }); }; // API: PATCH /api/v1/admin/bookings/:id
  const when = (x) => (x.at ? new Date(x.at) : fmt.toDate(x.atOffset ?? 0));
  const partner = partners.find((p) => p.id === b.partnerId);

  function render() {
    const start = fmt.toDate(b.travelOffset ?? 0);
    const pax = (b.pax?.adults || 0) + (b.pax?.children || 0);
    $('[data-h1]').innerHTML = `${e(b.id)} <span class="h1-badges">${crm.badge(b.status)} ${crm.badge(b.paymentStatus || 'Pending')}</span>`;
    $('[data-sub]').textContent = `${b.title} · ${fmt.date(start)} · ${fmt.plural(pax, 'traveller')}`;
    document.title = `${b.id} · Booking · CRM`;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${b.id}</span>`;
    const pays = (b.payments || []).map((p) => ({ ...p, date: when(p) }));
    const refunds = b.refunds || [];
    const supplier = b.supplierStatus || (['Confirmed', 'Completed', 'Amendment requested', 'Cancel requested', 'Action required'].includes(b.status) ? 'Confirmed' : b.status === 'Cancelled' ? 'Released' : b.status === 'Supplier pending' ? 'Requested' : 'Not requested');
    const travellers = (b.travellers || []).length ? b.travellers.map((t) => ({ name: t.name || `${t.title || ''} ${t.first || ''} ${t.last || ''}`.trim(), type: t.type || 'adult', dob: t.dob, passport: t.passport })) : [...new Set(docs.map((d) => d.traveller))].map((n) => ({ name: n, type: 'adult' }));
    const docFor = (n) => docs.filter((d) => d.traveller === n);
    const req = b.request || (b.status === 'Cancel requested' ? { type: 'cancel', note: 'Customer asked to cancel the trip', at: when((b.timeline || []).slice(-1)[0] || {}).toISOString() } : b.status === 'Amendment requested' ? { type: 'amend', note: 'Change travel dates by 2 days', at: when((b.timeline || []).slice(-1)[0] || {}).toISOString() } : null);
    root.innerHTML = `<div class="detail__main">
      ${b.status === 'Action required' ? `<p class="alert alert--danger">${I('triangle-alert')} <span><strong>Action required:</strong> ${e(b.actionNote || docs.find((d) => d.status === 'Rejected–re-upload')?.rejectReason || 'A traveller document needs to be re-uploaded.')}</span></p>` : ''}
      ${req && ['Amendment requested', 'Cancel requested'].includes(b.status) ? `<section class="card-box request-box"><div class="card-box__head"><h2>${req.type === 'cancel' ? 'Cancellation request' : 'Amendment request'}</h2><span class="text-sm text-muted">${fmt.ago(req.at)}</span></div><p class="m-0">“${e(req.note || req.notes || '')}”</p>${req.type === 'cancel' ? (() => { const c = cancelCalc(); return `<dl class="kv mt-3"><dt>Days to travel</dt><dd>${b.travelOffset}</dd><dt>Policy charge</dt><dd>${c.pct}% · ${fmt.inr(c.charge)}</dd><dt>Refundable</dt><dd><strong>${fmt.inr(c.refund)}</strong> of ${fmt.inr(b.paid)} paid</dd></dl>`; })() : ''}<div class="cluster mt-4"><button class="btn btn--accent btn--sm" type="button" data-act="${req.type === 'cancel' ? 'approve-cancel' : 'approve-amend'}">${I('check')} Approve</button><button class="btn btn--outline btn--sm" type="button" data-act="decline-req">${I('x')} Decline</button></div></section>` : ''}
      <section class="card-box"><div class="card-box__head"><h2>Status timeline</h2><button class="btn btn--ghost btn--sm" type="button" data-act="override">${I('pencil')} Change status</button></div>
        <ol class="btimeline">${(b.timeline || []).map((x) => ({ ...x, date: when(x) })).sort((a, c) => a.date - c.date).map((x, i, a) => `<li class="${i === a.length - 1 ? 'is-current' : ''}"><span class="btimeline__dot"></span><div><strong>${e(x.status)}</strong>${x.note ? `<p class="m-0 text-sm">${e(x.note)}</p>` : ''}<small class="text-muted">${fmt.dateTime(x.date)}${x.by ? ' · ' + e(crm.who(x.by)) : ''}</small></div></li>`).join('')}</ol></section>
      <section class="card-box"><div class="card-box__head"><h2>Services</h2><span class="badge badge--dot ${supplier === 'Confirmed' ? 'badge--success' : supplier === 'Requested' ? 'badge--info' : ''}">Supplier: ${e(supplier)}</span></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Item</th><th class="cell-num">Amount</th></tr></thead><tbody>${(b.lines || []).map((l) => `<tr><td>${e(l.label)}<br><small class="text-muted">${e(l.group || '')}${l.detail ? ' · ' + e(l.detail) : ''}</small></td><td class="cell-num">${fmt.inr(l.amount)}</td></tr>`).join('')}${b.discount ? `<tr><td>Discount${b.coupon ? ' · ' + e(b.coupon) : ''}</td><td class="cell-num text-success">− ${fmt.inr(b.discount)}</td></tr>` : ''}<tr><td>GST</td><td class="cell-num">${fmt.inr(b.gst || 0)}</td></tr>${b.tcs ? `<tr><td>TCS 5%</td><td class="cell-num">${fmt.inr(b.tcs)}</td></tr>` : ''}<tr><th>Total</th><th class="cell-num">${fmt.inr(b.amount)}</th></tr></tbody></table></div>
        <form class="supplier-row mt-4" data-supplier novalidate><div class="field"><label class="field__label" for="sup-ref">Supplier reference</label><input class="input" id="sup-ref" name="ref" value="${e(b.supplierRef || '')}" placeholder="e.g. TBO-BL-77821" ${['Cancelled', 'Completed'].includes(b.status) ? 'disabled' : ''}></div>${['Paid', 'Supplier pending', 'Payment pending'].includes(b.status) || (b.status === 'Confirmed' && !b.supplierRef) ? `<button class="btn btn--accent" type="submit">${I('badge-check')} Confirm with supplier</button>` : `<button class="btn btn--outline" type="submit" ${['Cancelled', 'Completed'].includes(b.status) ? 'disabled' : ''}>Save ref</button>`}</form></section>
      <section class="card-box"><div class="card-box__head"><h2>Travellers & documents</h2><a class="link text-sm" href="documents.html?q=${b.id}">Open in document queue</a></div>
        ${travellers.length ? `<ul class="trav-list">${travellers.map((t) => `<li><span class="avatar avatar--sm">${e(fmt.initials(t.name))}</span><div><strong>${e(t.name)}</strong><small class="text-muted">${e(t.type)}${t.dob ? ' · born ' + fmt.date(t.dob) : ''}${t.passport ? ' · ' + e(t.passport.replace(/.(?=.{3})/g, '•')) : ''}</small></div><div class="cluster">${docFor(t.name).map((d) => `<a class="doc-chip" href="document.html?id=${d.id}">${I('file-text')} ${e(d.type)} ${crm.badge(d.status)}</a>`).join('') || '<span class="badge badge--warning">No document</span>'}</div></li>`).join('')}</ul>` : `<div class="empty"><p>Traveller names not added yet. The customer is asked for them in My Trips.</p></div>`}</section>
      <section class="card-box"><div class="card-box__head"><h2>Payments</h2><div class="cluster">${b.due > 0 && b.status !== 'Cancelled' ? `<button class="btn btn--outline btn--sm" type="button" data-act="link">${I('send')} Payment link</button><button class="btn btn--accent btn--sm" type="button" data-act="record">${I('plus')} Record payment</button>` : ''}${b.paid > 0 && ['Cancelled', 'Confirmed', 'Paid', 'Completed', 'Amendment requested'].includes(b.status) ? `<button class="btn btn--ghost btn--sm" type="button" data-act="refund">${I('rotate-ccw')} Refund</button>` : ''}</div></div>
        <div class="kpi-mini"><div><small>Total</small><strong>${fmt.inr(b.amount)}</strong></div><div><small>Paid</small><strong class="text-success">${fmt.inr(b.paid)}</strong></div><div><small>${refunds.length ? 'Refunded' : 'Due'}</small><strong class="${refunds.length ? '' : b.due > 0 ? 'text-danger' : ''}">${fmt.inr(refunds.length ? refunds.reduce((a, r) => a + r.amount, 0) : b.due)}</strong></div></div>
        ${b.walletUsed || b.creditUsed ? `<p class="text-sm mt-3 m-0">${I('wallet')} ${b.walletUsed ? `Wallet used: <strong>${fmt.inr(b.walletUsed)}</strong>` : ''}${b.creditUsed ? ` · Credit used: <strong>${fmt.inr(b.creditUsed)}</strong>` : ''}</p>` : ''}
        <div class="table-wrap mt-4"><table class="table"><thead><tr><th>Transaction</th><th>Date</th><th>Method</th><th class="cell-num">Amount</th><th>Status</th></tr></thead><tbody>${[...pays.map((p) => `<tr><td><code>${e(p.id)}</code></td><td>${fmt.date(p.date, { short: true })}</td><td>${e(p.method || '')}</td><td class="cell-num">${fmt.inr(p.amount)}</td><td>${crm.badge(p.status)}</td></tr>`), ...refunds.map((r) => `<tr><td><code>${e(r.id)}</code></td><td>${fmt.date(r.at, { short: true })}</td><td>Refund · ${e(r.to)}</td><td class="cell-num text-success">− ${fmt.inr(r.amount)}</td><td>${crm.badge('Refunded')}</td></tr>`)].join('') || '<tr><td colspan="5" class="text-muted">No payments yet.</td></tr>'}</tbody></table></div></section>
      <section class="card-box"><div class="card-box__head"><h2>Internal notes</h2></div><form class="composer" data-note novalidate><label class="sr-only" for="bk-note">Note</label><textarea class="textarea" id="bk-note" rows="2" placeholder="Visible to the team only"></textarea><button class="btn btn--accent btn--sm" type="submit">Add note</button></form>
        <ol class="feed mt-4">${(b.notes || []).slice().reverse().map((n) => `<li class="feed__item"><span class="feed__icon">${I('sticky-note')}</span><div><p class="m-0">${e(n.text)}</p><small class="text-muted">${e(crm.who(n.by))} · ${fmt.ago(n.at)}</small></div></li>`).join('') || '<li class="text-sm text-muted">No notes yet.</li>'}</ol></section></div>
      <aside class="detail__side">
        <section class="card-box"><img class="side-img" src="${TCV.paths.url((b.image || 'assets/images/packages/bali-rice-terraces') + '-800.webp')}" width="800" height="600" alt="" loading="lazy"><h2 class="h5 mt-3 m-0">${e(b.title)}</h2><p class="text-sm text-muted m-0">${fmt.date(start)} · ${b.nights}N · ${fmt.plural(pax, 'pax', 'pax')}</p></section>
        <section class="card-box"><h2 class="h5">Customer</h2><p class="m-0"><strong>${e(b.customer.replace(/ \(.*/, ''))}</strong></p><p class="text-sm text-muted m-0">${e(b.phone || '')}${b.email ? '<br>' + e(b.email) : ''}</p>${partner ? `<p class="text-sm m-0 mt-2">${I('building-2')} Booked by <a class="link" href="partner.html?id=${partner.id}">${e(partner.company)}</a></p>` : ''}<div class="cluster mt-3">${b.customerId ? `<a class="btn btn--outline btn--sm" href="customer.html?id=${b.customerId}">${I('user')} Profile</a>` : ''}${b.phone ? `<a class="btn btn--ghost btn--sm" href="tel:${e(b.phone.replace(/\s/g, ''))}">${I('phone')} Call</a>` : ''}</div></section>
        <section class="card-box"><h2 class="h5">Owner</h2><label class="sr-only" for="bk-owner">Owner</label><select class="select" id="bk-owner" data-owner><option value="">Unassigned</option>${crm.opts(emps.map((x) => [x.id, x.name]), b.owner || '')}</select>
          <dl class="kv mt-3"><dt>Channel</dt><dd>${e({ B2C: 'Website', B2B: 'Partner portal', CRM: 'Sales desk' }[b.channel] || b.channel)}</dd><dt>Created</dt><dd>${fmt.date(b.createdAt || fmt.toDate(b.createdOffset ?? 0))}</dd>${b.customPackageId ? `<dt>From quote</dt><dd><a class="link" href="custom-package.html?id=${b.customPackageId}">${b.customPackageId}</a></dd>` : ''}${b.packageId ? `<dt>Package</dt><dd><a class="link" href="package-edit.html?id=${b.packageId}">${b.packageId}</a></dd>` : ''}</dl></section>
        <section class="card-box"><h2 class="h5">Next step</h2><div class="stack">${actions()}</div></section></aside>`;
  }
  function actions() {
    const a = (k, l, ic, c = 'btn--outline') => `<button class="btn ${c} btn--block" type="button" data-act="${k}">${I(ic)} ${l}</button>`;
    const voucher = a('voucher', 'Send voucher & invoice', 'ticket');
    switch (b.status) {
      case 'Draft': case 'Payment pending': return a('record', 'Record payment', 'plus', 'btn--accent') + a('link', 'Resend payment link', 'send') + a('cancel', 'Cancel booking', 'circle-x', 'btn--ghost');
      case 'Paid': return a('supplier', 'Request supplier confirmation', 'truck', 'btn--accent') + a('cancel', 'Cancel booking', 'circle-x', 'btn--ghost');
      case 'Supplier pending': return `<p class="text-sm m-0">Enter the supplier reference under Services to confirm.</p>` + a('cancel', 'Cancel booking', 'circle-x', 'btn--ghost');
      case 'Confirmed': return voucher + (b.travelOffset < 0 ? a('complete', 'Mark completed', 'circle-check', 'btn--accent') : '') + a('amend', 'Log amendment', 'pencil') + a('cancel', 'Cancel booking', 'circle-x', 'btn--ghost');
      case 'Action required': return `<a class="btn btn--accent btn--block" href="documents.html?q=${b.id}">${I('file-check')} Review documents</a>` + a('resolve', 'Mark resolved', 'circle-check');
      case 'Amendment requested': case 'Cancel requested': return '<p class="text-sm m-0">Approve or decline the request on the left.</p>';
      case 'Cancelled': return b.paid > (b.refunds || []).reduce((x, r) => x + r.amount, 0) ? a('refund', 'Issue refund', 'rotate-ccw', 'btn--accent') : '<p class="text-sm m-0">Cancelled and settled.</p>';
      default: return voucher;
    }
  }
  function cancelCalc() {
    const d = b.travelOffset ?? 0;
    const pct = d >= 45 ? 10 : d >= 30 ? 25 : d >= 15 ? 50 : 100;
    const charge = Math.round((b.amount * pct) / 100);
    return { pct, charge, refund: Math.max(0, (b.paid || 0) - charge) };
  }

  /* ---------- modals ---------- */
  function recordPayment() {
    const m = ui.modal({ title: `Record payment · ${b.id}`, body: `<form class="stack" data-rp novalidate><div class="field"><label class="field__label" for="rp-a">Amount (₹) *</label><input class="input" id="rp-a" name="amount" type="number" min="1" max="${b.due}" required value="${b.due}"><small class="field__hint">Balance due ${fmt.inr(b.due)}</small></div><div class="field"><label class="field__label" for="rp-m">Method *</label><select class="select" id="rp-m" name="method">${crm.opts(['UPI', 'Card (POS)', 'NEFT / RTGS', 'Cheque', 'Cash', ...(b.partnerId ? ['Partner wallet', 'Partner credit'] : [])])}</select></div><div class="field"><label class="field__label" for="rp-r">Reference / UTR *</label><input class="input" id="rp-r" name="ref" required minlength="6" data-msg="Enter the bank / UPI reference (6+ characters)."></div><button class="btn btn--accent btn--block" type="submit">Save payment</button></form>` });
    const f = m.querySelector('[data-rp]');
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const amt = +f.amount.value, ref = f.ref.value.trim(), method = f.method.value;
      if (!(amt > 0) || amt > b.due) { ui.toast(`Enter an amount between ₹1 and ${fmt.inr(b.due)}.`, { type: 'error' }); return; }
      if (ref.length < 6) { f.ref.focus(); ui.toast('Enter the payment reference.', { type: 'error' }); return; }
      try {
        if (method.startsWith('Partner')) await wallet.post({ owner: b.partnerId, type: 'Debit', amount: amt, reason: `Booking payment · ${b.id}`, ref: b.id, by: me.id, credit: method === 'Partner credit' });
      } catch (err) { ui.toast(method === 'Partner credit' ? `Credit limit exceeded — ${err.message}` : err.message, { type: 'error', title: 'Payment blocked' }); return; }
      const paid = b.paid + amt, due = b.amount - paid, full = due <= 0;
      const pay = { id: 'pay_' + Math.random().toString(36).slice(2, 12).toUpperCase(), at: now(), amount: amt, method: `${method} · ${ref}`, status: 'Success' };
      let t = tl(full ? 'Paid' : 'Payment pending', `${fmt.inr(amt)} received by ${method}${full ? '' : ` · ${fmt.inr(due)} still due`}`);
      let status = b.status;
      if (['Draft', 'Payment pending'].includes(b.status)) status = full ? 'Paid' : 'Payment pending';
      ui.closeModal(m);
      await save({ paid, due, paymentStatus: full ? 'Success' : 'Partially paid', status, payments: [...(b.payments || []), pay], timeline: t, ...(method.startsWith('Partner') ? { [method === 'Partner credit' ? 'creditUsed' : 'walletUsed']: (b[method === 'Partner credit' ? 'creditUsed' : 'walletUsed'] || 0) + amt } : {}) }, `${fmt.inr(amt)} recorded${full ? ' — booking fully paid' : ''}.`, 'Payment recorded');
    });
  }
  function refund(pre) {
    const left = b.paid - (b.refunds || []).reduce((x, r) => x + r.amount, 0);
    const amt0 = Math.min(left, pre ?? left);
    const m = ui.modal({ title: `Refund · ${b.id}`, body: `<form class="stack" data-rf novalidate><div class="field"><label class="field__label" for="rf-a">Refund amount (₹) *</label><input class="input" id="rf-a" name="amount" type="number" min="1" max="${left}" required value="${amt0}"><small class="field__hint">Up to ${fmt.inr(left)} (paid minus earlier refunds)</small></div><fieldset class="field"><legend class="field__label">Refund to</legend><label class="check"><input type="radio" name="to" value="source" checked> Original payment method (5–7 working days)</label><label class="check"><input type="radio" name="to" value="wallet"> ${b.partnerId ? 'Partner' : 'Customer'} wallet (instant)</label></fieldset><div class="field"><label class="field__label" for="rf-r">Reason *</label><input class="input" id="rf-r" name="reason" required value="${b.status === 'Cancelled' || pre != null ? 'Cancellation as per policy' : ''}"></div><button class="btn btn--accent btn--block" type="submit">Issue refund</button></form>` });
    return new Promise((resolve) => m.querySelector('[data-rf]').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target, amt = +f.amount.value, to = f.to.value, reason = f.reason.value.trim();
      if (!(amt > 0) || amt > left) { ui.toast(`Enter up to ${fmt.inr(left)}.`, { type: 'error' }); return; }
      if (!reason) { f.reason.focus(); ui.toast('A reason is required.', { type: 'error' }); return; }
      const owner = b.partnerId || b.customerId;
      if (to === 'wallet' && owner) await wallet.post({ owner, type: 'Credit', amount: amt, reason: `Refund · ${b.id} · ${reason}`, ref: b.id, by: me.id });
      const r = { id: 'rfnd_' + Math.random().toString(36).slice(2, 10).toUpperCase(), at: now(), amount: amt, to: to === 'wallet' ? 'Wallet' : 'Original method', reason };
      const total = [...(b.refunds || []), r].reduce((x, y) => x + y.amount, 0);
      ui.closeModal(m);
      await save({ refunds: [...(b.refunds || []), r], paymentStatus: total >= b.paid ? 'Refunded' : 'Partially refunded', timeline: tl(b.status, `Refund ${fmt.inr(amt)} to ${r.to.toLowerCase()} · ${reason}`) }, `Refund of ${fmt.inr(amt)} issued to ${r.to.toLowerCase()}.`, 'Refund');
      resolve(true);
    }));
  }
  async function askReason(title, confirmText, preset = '') {
    const m = ui.modal({ title, body: `<form class="stack" data-ask novalidate><div class="field"><label class="field__label" for="ask-r">Reason / note *</label><textarea class="textarea" id="ask-r" rows="3" required>${e(preset)}</textarea></div><button class="btn btn--accent btn--block" type="submit">${confirmText}</button></form>` });
    return new Promise((resolve) => m.querySelector('[data-ask]').addEventListener('submit', (ev) => { ev.preventDefault(); const v = ev.target.querySelector('textarea').value.trim(); if (!v) { ui.toast('Add a short reason.', { type: 'warning' }); return; } ui.closeModal(m); resolve(v); }));
  }

  /* ---------- events ---------- */
  root.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const a = btn.dataset.act;
    if (a === 'record') recordPayment();
    else if (a === 'link') { await save({ timeline: tl(b.status, `Payment link for ${fmt.inr(b.due)} sent by email + SMS`) }, `Payment link for ${fmt.inr(b.due)} sent to ${b.customer.replace(/ \(.*/, '')} (demo).`); }
    else if (a === 'refund') refund();
    else if (a === 'supplier') await save({ status: 'Supplier pending', supplierStatus: 'Requested', timeline: tl('Supplier pending', 'Hotels and transfers requested from supplier') }, 'Supplier confirmation requested.', 'Status changed');
    else if (a === 'voucher') { await save({ voucherSentAt: now(), timeline: tl(b.status, 'Voucher and GST invoice emailed to customer') }, 'Voucher and invoice sent (demo).'); }
    else if (a === 'complete') await save({ status: 'Completed', timeline: tl('Completed', 'Trip completed — review request sent') }, 'Marked completed.', 'Status changed');
    else if (a === 'resolve') { const r = await askReason('Mark as resolved', 'Resolve', 'Documents re-uploaded and verified'); await save({ status: 'Confirmed', actionNote: null, timeline: tl('Confirmed', r) }, 'Back to Confirmed.', 'Status changed'); }
    else if (a === 'amend') { const r = await askReason('Log an amendment', 'Save amendment'); await save({ timeline: tl('Confirmed', `Amended: ${r}`) }, 'Amendment saved.', 'Amended'); }
    else if (a === 'cancel') {
      const c = cancelCalc();
      if (!(await ui.confirm({ title: `Cancel ${b.id}?`, message: `${b.travelOffset} days to travel → ${c.pct}% charge (${fmt.inr(c.charge)}). Refundable: ${fmt.inr(c.refund)}. You can issue the refund next.`, confirmText: 'Cancel booking', danger: true }))) return;
      await save({ status: 'Cancelled', supplierStatus: 'Released', timeline: tl('Cancelled', `Cancelled by ${me.name} · ${c.pct}% charge ${fmt.inr(c.charge)}`) }, 'Booking cancelled.', 'Cancelled');
      if (c.refund > 0) refund(c.refund);
    } else if (a === 'approve-cancel') {
      const c = cancelCalc();
      if (!(await ui.confirm({ title: 'Approve cancellation?', message: `Charge ${c.pct}% (${fmt.inr(c.charge)}) as per policy. Refund ${fmt.inr(c.refund)} next.`, confirmText: 'Approve & cancel' }))) return;
      await save({ status: 'Cancelled', supplierStatus: 'Released', request: null, timeline: tl('Cancelled', `Cancellation approved · ${c.pct}% charge ${fmt.inr(c.charge)}`) }, 'Cancellation approved.', 'Cancellation approved');
      if (c.refund > 0) refund(c.refund);
    } else if (a === 'approve-amend') { const r = await askReason('Approve amendment', 'Approve', 'Dates changed with supplier, no extra cost'); await save({ status: 'Confirmed', request: null, timeline: tl('Confirmed', `Amendment approved: ${r}`) }, 'Amendment approved — customer notified.', 'Amendment approved'); }
    else if (a === 'decline-req') { const r = await askReason('Decline request', 'Decline', 'Supplier does not allow changes this close to travel'); await save({ status: 'Confirmed', request: null, timeline: tl('Confirmed', `Request declined: ${r}`) }, 'Request declined — booking stays confirmed.', 'Request declined'); }
    else if (a === 'override') {
      const m = ui.modal({ title: 'Change status', body: `<form class="stack" data-ov novalidate><div class="field"><label class="field__label" for="ov-s">New status</label><select class="select" id="ov-s" name="s">${crm.opts(ALL, b.status)}</select></div><div class="field"><label class="field__label" for="ov-r">Reason *</label><textarea class="textarea" id="ov-r" name="r" rows="2" required></textarea><small class="field__hint">Manual changes are written to the audit log.</small></div><button class="btn btn--accent btn--block" type="submit">Update status</button></form>` });
      m.querySelector('[data-ov]').addEventListener('submit', async (e2) => { e2.preventDefault(); const s = e2.target.s.value, r = e2.target.r.value.trim(); if (!r) { ui.toast('A reason is required.', { type: 'error' }); return; } ui.closeModal(m); await save({ status: s, ...(s === 'Action required' ? { actionNote: r } : {}), timeline: tl(s, r) }, `Status set to ${s}.`, 'Status override'); });
    }
  });
  root.addEventListener('submit', async (ev) => {
    if (ev.target.matches('[data-note]')) { ev.preventDefault(); const t = $('#bk-note').value.trim(); if (!t) return ui.toast('Write a note first.', { type: 'warning' }); await save({ notes: [...(b.notes || []), { text: t, by: me.id, at: now() }] }, 'Note added.'); }
    if (ev.target.matches('[data-supplier]')) {
      ev.preventDefault();
      const ref = ev.target.ref.value.trim();
      if (ref.length < 5) { ev.target.ref.focus(); ui.toast('Enter the supplier booking reference.', { type: 'error' }); return; }
      const confirm = ['Paid', 'Supplier pending'].includes(b.status) || (b.status === 'Confirmed' && !b.supplierRef);
      if (b.status === 'Payment pending' && !(await ui.confirm({ title: 'Confirm before full payment?', message: `${fmt.inr(b.due)} is still due. Confirming locks supplier inventory on credit.`, confirmText: 'Confirm anyway' }))) return;
      await save({ supplierRef: ref, supplierStatus: 'Confirmed', ...(confirm || b.status === 'Payment pending' ? { status: 'Confirmed', timeline: tl('Confirmed', `All services confirmed · ${ref}`) } : {}) }, confirm ? `Confirmed with supplier · ${ref}. Customer notified.` : 'Supplier reference saved.', 'Supplier confirmed');
    }
  });
  root.addEventListener('change', async (ev) => { if (ev.target.matches('[data-owner]')) await save({ owner: ev.target.value || null }, `Owner: ${ev.target.value ? crm.who(ev.target.value) : 'unassigned'}.`, 'Owner changed'); });
  render();
});
