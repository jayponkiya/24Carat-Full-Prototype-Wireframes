/** B2B booking detail (?id=) — status timeline, services/price + margin, payments, travellers + documents (upload/re-upload),
 *  printable voucher + GST invoice, amend/cancel request modal (sets Amendment/Cancel requested + CRM task).
 *  API: GET /api/v1/b2b/bookings/:id · POST /api/v1/b2b/bookings/:id/change-requests */
TCV.ready(async ({ fmt, api, crm, ui, store, trip }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const c = await TCV.b2b.ctx();
  const id = new URLSearchParams(location.search).get('id');
  const root = $('[data-root]');
  let b, docs, D;
  const load = async () => {
    const { data } = await api.get('bookings', {}, { delay: false });
    b = data.find((x) => x.id === id && x.partnerId === c.p.id);
    docs = (await api.get('documents', {}, { delay: false })).data.filter((d) => d.bookingId === id);
    D = await trip.load();
  };
  await load();
  if (!b) { root.innerHTML = `<div class="empty"><span class="empty__icon">${I('ticket-x', 'icon--xl')}</span><p class="empty__title">Booking not found</p><p class="empty__text">It may belong to another account.</p><a class="btn btn--accent" href="bookings.html">Booking history</a></div>`; return; }
  const at = (x) => (x.at ? new Date(x.at) : fmt.toDate(x.atOffset ?? 0));
  const names = () => (b.travellers || []).map((t) => ({ ...t, name: t.name || `${t.first || ''} ${t.last || ''}`.trim() }));
  const pax = (b.pax?.adults || 0) + (b.pax?.children || 0);
  const confirmed = ['Confirmed', 'Completed', 'Amendment requested', 'Cancel requested', 'Action required'].includes(b.status);
  const daysTo = b.travelOffset ?? 30;
  const charge = () => { const pct = daysTo >= 45 ? 10 : daysTo >= 30 ? 25 : daysTo >= 15 ? 50 : 100; const ch = Math.round((b.amount * pct) / 100); return { pct, ch, refund: Math.max(0, (b.paid || 0) - ch) }; };
  const render = () => {
    document.querySelector('[data-h1]').textContent = `${b.id}`;
    document.querySelector('[data-crumbs] li:last-child span').textContent = b.id;
    const commission = b.margin || 0;
    const tl = [...(b.timeline || [])].sort((a, z) => at(a) - at(z));
    root.innerHTML = `<div class="detail__main stack">
      ${b.status === 'Action required' ? `<p class="alert alert--danger" role="alert">${I('triangle-alert')} <span><strong>Action required.</strong> ${e(b.actionNote || 'Please check the traveller documents below.')}</span></p>` : ''}
      ${['Amendment requested', 'Cancel requested'].includes(b.status) ? `<p class="alert alert--warning" role="status">${I('clock')} <span><strong>${b.status}.</strong> ${e(b.request?.note || b.requestNote || 'Our team is reviewing and will reply within 4 working hours.')}</span></p>` : ''}
      <section class="card-box"><div class="card-box__head"><div><h2 class="m-0">${e(b.title)}</h2><p class="text-sm text-muted m-0">${e(b.customer.replace(/ \(via.*/, ''))} · ${b.travelDate || b.travelOffset != null ? fmt.date(fmt.toDate(b.travelOffset ?? 0)) : ''} · ${pax} pax${b.nights ? ` · ${b.nights} nights` : ''}</p></div><div class="cluster">${crm.badge(b.status)}${crm.badge(b.paymentStatus || '—')}</div></div>
        ${b.supplierRef ? `<p class="text-sm m-0">Supplier ref <strong>${e(b.supplierRef)}</strong></p>` : ''}
        <div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-act="voucher" ${confirmed ? '' : 'disabled title="Available once the booking is confirmed"'}>${I('ticket')} Voucher</button><button class="btn btn--outline btn--sm" type="button" data-act="invoice" ${b.paid ? '' : 'disabled title="Available after payment"'}>${I('file-text')} GST invoice</button>${['Cancelled', 'Completed', 'Cancel requested', 'Amendment requested'].includes(b.status) ? '' : `<button class="btn btn--ghost btn--sm" type="button" data-act="change">${I('pencil')} Amend / cancel</button>`}${b.due > 0 && b.status !== 'Cancelled' ? `<a class="btn btn--accent btn--sm" href="${TCV.paths.url('b2c/payment.html?booking=' + b.id)}">${I('credit-card')} Pay balance ${fmt.inr(b.due)}</a>` : ''}</div></section>
      <section class="card-box"><h2 class="h4">Status timeline</h2><ol class="btimeline">${tl.map((x, i) => `<li class="${i === tl.length - 1 ? 'is-current' : ''}"><span class="btimeline__dot"></span><div><strong>${e(x.status)}</strong><small class="text-muted">${fmt.date(at(x), { short: true })}${x.note ? ' · ' + e(x.note) : ''}</small></div></li>`).join('')}</ol></section>
      <section class="card-box"><h2 class="h4">Travellers &amp; documents</h2>${names().length ? `<ul class="trav-list">${names().map((t) => { const d = docs.find((x) => (x.traveller || '').toLowerCase() === t.name.toLowerCase()); return `<li><span class="avatar avatar--sm">${e(fmt.initials(t.name))}</span><div><strong>${e(t.name)}</strong><small class="text-muted">${e(t.type || 'adult')}${t.dob ? ' · born ' + fmt.date(new Date(t.dob), { short: true }) : ''}${t.passport ? ' · passport ' + e(t.passport) : ''}</small></div><div class="trav-list__end">${d ? crm.badge(d.status) : '<span class="text-xs text-muted">No document</span>'}<button class="btn btn--ghost btn--sm" type="button" data-upload="${e(t.name)}" ${d && d.status === 'Verified' ? 'hidden' : ''}>${I('upload')} ${d ? 'Re-upload' : 'Upload'}</button></div></li>`; }).join('')}</ul>` : '<p class="text-muted m-0">Traveller details were shared at booking.</p>'}</section></div>
    <aside class="detail__side"><div class="card-box sum-card"><h2 class="h5 m-0">Price</h2><dl>${(b.lines || []).map((l) => `<dt>${e(l.label)}</dt><dd>${fmt.inr(l.amount)}</dd>`).join('')}${b.gst ? `<dt>GST</dt><dd>${fmt.inr(b.gst)}</dd>` : ''}${b.tcs ? `<dt>TCS</dt><dd>${fmt.inr(b.tcs)}</dd>` : ''}<dt class="total">Total</dt><dd class="total">${fmt.inr(b.amount)}</dd><dt>Paid</dt><dd>${fmt.inr(b.paid || 0)}</dd>${b.due > 0 && b.status !== 'Cancelled' ? `<dt>Balance</dt><dd class="text-danger">${fmt.inr(b.due)}</dd>` : ''}</dl>
      ${commission ? `<div class="margin-box"><div><small>Sold at</small><strong>${fmt.inr(b.retailTotal || b.amount + commission)}</strong></div><div><small>Your margin</small><strong class="text-success">${fmt.inr(commission)}</strong></div><div><small>Via</small><strong>${e(b.method || '—')}</strong></div></div>` : ''}</div>
      <div class="card-box"><h2 class="h5">Payments</h2>${(b.payments || []).length ? `<ul class="mini-list">${b.payments.map((p) => `<li><div><strong>${fmt.inr(p.amount)}</strong><small class="text-muted">${e(p.method)} · ${fmt.date(at(p), { short: true })}</small></div><div class="mini-list__end">${crm.badge(p.status)}</div></li>`).join('')}</ul>` : '<p class="text-sm text-muted m-0">No payments yet.</p>'}</div>
      <div class="card-box"><h2 class="h5">Need help?</h2><p class="text-sm text-muted">Your relationship manager is Rakesh Nair — +91 98250 24024.</p><a class="btn btn--outline btn--block" href="enquiry-new.html?booking=${b.id}">${I('message-square')} Ask the team</a></div></aside>`;
  };
  render();
  const save = async (patch) => { await api.update('bookings', b.id, patch); await load(); render(); };
  const doc = (kind) => {
    const co = D.settings?.company || {};
    const printable = kind === 'voucher'
      ? `<div class="receipt"><h2 class="h3">Travel voucher</h2><p><strong>${e(co.name || '24 Carat Vacations')}</strong> · ${e(co.phone || '')}</p><dl class="kv"><dt>Booking</dt><dd>${b.id}</dd><dt>Package</dt><dd>${e(b.title)}</dd><dt>Lead guest</dt><dd>${e(b.customer.replace(/ \(via.*/, ''))}</dd><dt>Travel</dt><dd>${fmt.date(fmt.toDate(b.travelOffset ?? 0))}</dd><dt>Guests</dt><dd>${names().map((t) => e(t.name)).join(', ') || pax + ' pax'}</dd>${b.flight ? `<dt>Flights</dt><dd>${e(b.flight.airline)} ${e(b.flight.code)} · ${e(b.flight.route)} · ${e(b.flight.cabin)}<br><small>Out ${e(b.flight.dep)} · Return ${e(b.flight.ret)} · ${e(b.flight.baggage)}</small></dd>` : ''}<dt>Supplier ref</dt><dd>${e(b.supplierRef || '—')}</dd><dt>Booked by</dt><dd>${e(c.p.company)}</dd></dl><p class="text-sm text-muted">Show this voucher at check-in. 24×7 helpline ${e(co.phone || '')}.</p></div>`
      : `<div class="receipt"><h2 class="h3">Tax invoice</h2><p class="text-sm m-0"><strong>${e(co.legalName || '24 Carat Vacations Pvt Ltd')}</strong><br>${e(co.address || '')}<br>GSTIN ${e(co.gstin || '')}</p><hr><p class="text-sm m-0">Bill to <strong>${e(c.p.company)}</strong><br>GSTIN ${e(c.p.gstin || '')}</p><dl class="kv"><dt>Invoice no.</dt><dd>INV/${new Date().getFullYear() % 100}/${b.id.slice(-5)}</dd><dt>Booking</dt><dd>${b.id}</dd><dt>Description</dt><dd>${e(b.title)}</dd>${(b.lines || []).map((l) => `<dt>${e(l.label)}</dt><dd>${fmt.inr(l.amount)}</dd>`).join('')}<dt>GST</dt><dd>${fmt.inr(b.gst || 0)}</dd>${b.tcs ? `<dt>TCS</dt><dd>${fmt.inr(b.tcs)}</dd>` : ''}<dt><strong>Total</strong></dt><dd><strong>${fmt.inr(b.amount)}</strong></dd></dl><p class="text-xs text-muted">Computer-generated invoice (demo).</p></div>`;
    ui.modal({ title: kind === 'voucher' ? `Voucher · ${b.id}` : `Invoice · ${b.id}`, size: 'lg', body: printable + `<div class="cluster"><button class="btn btn--accent btn--sm" type="button" onclick="window.print()">${I('printer')} Print / save as PDF</button></div>` });
  };
  const change = () => {
    const ch = charge();
    const m = ui.modal({ title: 'Amend or cancel booking', body: `<form class="stack" data-validate data-change novalidate><div class="field"><label class="field__label" for="x-k">Request *</label><select class="select" id="x-k" name="kind" required><option value="amend">Change dates or details</option><option value="travellers">Change traveller names</option><option value="upgrade">Upgrade hotel</option><option value="cancel">Cancel booking</option></select></div>
      <div class="field"><label class="field__label" for="x-r">Details *</label><textarea class="textarea" id="x-r" name="reason" rows="3" required minlength="5" placeholder="What should change and why?"></textarea></div>
      <p class="alert alert--warning text-sm" data-cancel hidden>${I('info')} Cancelling ${daysTo} days before travel carries a <strong>${ch.pct}%</strong> charge (${fmt.inr(ch.ch)}). Estimated refund to your wallet: <strong>${fmt.inr(ch.refund)}</strong>. Final amount after supplier check.</p>
      <div class="cluster"><button class="btn btn--accent" type="submit">Send request</button><button class="btn btn--ghost" type="button" data-modal-close>Close</button></div></form>` });
    const f = $('[data-change]', m);
    f.kind.addEventListener('change', () => { $('[data-cancel]', m).hidden = f.kind.value !== 'cancel'; });
    f.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const kind = data.kind, cancel = kind === 'cancel';
      const now = new Date().toISOString();
      const note = `${{ amend: 'Date/detail change', travellers: 'Traveller change', upgrade: 'Hotel upgrade', cancel: 'Cancellation' }[kind]} requested by ${c.p.company}: ${data.reason}`;
      await ui.busy(f.querySelector('[type=submit]'), () => save({ status: cancel ? 'Cancel requested' : 'Amendment requested', request: { type: cancel ? 'cancel' : 'amend', note, at: now, by: c.s.name, refundEstimate: cancel ? ch.refund : null }, timeline: [...(b.timeline || []), { at: now, status: cancel ? 'Cancel requested' : 'Amendment requested', note }] })); // API: POST /api/v1/b2b/bookings/:id/change-requests
      store.push('created_tasks', { id: api.nextId('T-', 3420), title: `${cancel ? 'Cancel' : 'Amend'} request: ${b.id}`, bookingId: b.id, priority: cancel ? 'High' : 'Medium', status: 'To Do', assignee: 'U-008', due: 0, related: b.id, createdBy: 'U-008', description: note, comments: [], checklist: [], createdAt: now });
      ui.closeModal(m);
      ui.toast('Request sent — our team replies within 4 working hours.', { type: 'success', title: cancel ? 'Cancellation requested' : 'Amendment requested' });
    });
  };
  root.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-act]');
    if (a) { if (a.dataset.act === 'change') change(); else doc(a.dataset.act); return; }
    const u = ev.target.closest('[data-upload]');
    if (u) {
      const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*,.pdf' });
      inp.addEventListener('change', async () => {
        const f = inp.files[0]; if (!f) return;
        const name = u.dataset.upload;
        const ex = docs.find((x) => (x.traveller || '').toLowerCase() === name.toLowerCase());
        if (ex) await api.update('documents', ex.id, { file: f.name, status: 'Uploaded', uploadedOffset: 0 });
        else await api.create('documents', { id: api.nextId('D-', 8840), bookingId: b.id, customerId: null, customer: b.customer.replace(/ \(via.*/, ''), traveller: name, type: 'Passport', file: f.name, number: '', status: 'Uploaded', uploadedOffset: 0 });
        if (b.status === 'Action required') await api.update('bookings', b.id, { status: 'Confirmed', actionNote: null, timeline: [...(b.timeline || []), { at: new Date().toISOString(), status: 'Confirmed', note: `${name}'s document re-uploaded — back with operations review` }] });
        await load(); render(); ui.toast(`${f.name} uploaded for ${name}. Operations will verify it.`, { type: 'success' });
      });
      inp.click();
    }
  });
});
