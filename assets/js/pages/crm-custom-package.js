/**
 * Custom package review (?id=CP-xxx): what the customer asked for, the quote (with internal net + margin),
 * status path Requested → In review → Quoted → Accepted → Booked (or Rejected / Expired), consultant,
 * history, internal notes. Actions: assign, start review, build/revise quote, extend validity, mark accepted,
 * convert to booking (creates TCV-xxxx, Payment pending), reject with reason.
 * API: GET/PATCH /api/v1/admin/custom-packages/:id · POST …/convert
 */
TCV.ready(async ({ fmt, crm, api, ui, trip }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  const D = await trip.load();
  await crm.load();
  const emps = (await crm.list('employees')).filter((x) => ['sales', 'manager', 'admin'].includes(x.role));
  const dest = (s) => D.destinations.find((d) => d.slug === s);
  const FLOW = ['Requested', 'In review', 'Quoted', 'Accepted', 'Booked'];
  let c;
  const load = async () => {
    c = (await crm.list('custompackages')).find((x) => x.id === id);
    if (c && c.status === 'Quoted' && c.quote && c.quote.validOffset < 0) c.status = 'Expired';
  };
  await load();
  if (!c) { root.innerHTML = `<div class="card-box empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Request ${e(id || '')} not found</p><a class="btn btn--accent" href="custom-packages.html">Back to custom packages</a></div>`; return; }
  const me = crm.me();
  const log = (text, type = 'note') => [...(c.history || []), { at: new Date().toISOString(), by: me.id, type, text }];
  const patch = async (p, msg, audit) => { await api.update('custompackages', c.id, p); if (audit) crm.audit(audit, 'Custom package', c.id, msg); await load(); render(); if (msg) ui.toast(msg, { type: 'success' }); };

  function render() {
    const names = c.destinations.map((s) => dest(s)?.name || s).join(' + ');
    const nights = Object.values(c.nights || {}).reduce((a, n) => a + +n, 0);
    const start = fmt.toDate(c.travelOffset ?? 30);
    const Q = c.quote;
    const net = Q?.net ?? (Q ? Math.round(Q.lines.reduce((a, l) => a + l.amount, 0) / 1.12) : 0);
    const sell = Q ? Q.lines.reduce((a, l) => a + l.amount, 0) : 0;
    const marginPct = Q?.marginPct ?? (net ? Math.round(((sell - net) / net) * 100) : 0);
    const idx = FLOW.indexOf(c.status);
    const closed = ['Rejected', 'Expired'].includes(c.status);
    $('[data-h1]').textContent = `${names} · ${nights}N/${nights + 1}D`;
    document.title = `${c.id} · Custom package · CRM`;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${c.id}</span>`;
    const hist = [
      { at: c.createdAt || fmt.toDate(c.createdOffset ?? 0).toISOString(), text: `Request received · ${c.source}`, type: 'create' },
      ...(c.quote?.sentOffset != null && !c.history?.some((h) => h.type === 'quote') ? [{ at: fmt.toDate(c.quote.sentOffset).toISOString(), text: `Quote sent · ${fmt.inr(c.quote.total)}`, by: c.assignedTo, type: 'quote' }] : []),
      ...(c.changeRequest ? [{ at: c.changeRequest.at, text: `Customer asked for changes: ${(c.changeRequest.what || []).join(', ')} — “${c.changeRequest.notes}”`, type: 'change' }] : []),
      ...(c.acceptedAt ? [{ at: c.acceptedAt, text: 'Customer accepted the quote', type: 'accept' }] : []),
      ...(c.history || []),
    ].sort((a, b) => new Date(b.at) - new Date(a.at));
    let g = '';
    root.innerHTML = `<div class="detail__main">
      <section class="card-box"><ol class="stage-path" aria-label="Request progress">${FLOW.map((s, i) => `<li class="${closed ? (i <= 2 && c.quote ? 'is-done' : i === 0 ? 'is-done' : '') : i < idx ? 'is-done' : i === idx ? 'is-current' : ''}">${s}</li>`).join('')}${closed ? `<li class="is-current is-lost">${c.status}</li>` : ''}</ol>
        ${c.status === 'Expired' ? `<p class="alert alert--warning mt-4">${I('hourglass')} The quote expired ${fmt.date(fmt.toDate(c.quote.validOffset))}. Extend it or send a revised quote.</p>` : ''}
        ${c.changeRequest && c.status === 'In review' ? `<p class="alert alert--warning mt-4">${I('message-square')} <span><strong>Customer wants changes:</strong> ${e((c.changeRequest.what || []).join(', '))} — “${e(c.changeRequest.notes)}”</span></p>` : ''}
        ${c.status === 'Booked' && c.bookingId ? `<p class="alert alert--success mt-4">${I('circle-check')} Converted to booking <a class="link" href="booking.html?id=${c.bookingId}">${c.bookingId}</a>.</p>` : ''}
        ${c.status === 'Rejected' && c.rejectReason ? `<p class="alert alert--danger mt-4">${I('circle-x')} Closed: ${e(c.rejectReason)}</p>` : ''}
      </section>
      <section class="card-box"><div class="card-box__head"><h2>What the customer asked for</h2><span class="text-sm text-muted">${e(c.source)} · ${fmt.ago(c.createdAt || fmt.toDate(c.createdOffset ?? 0))}</span></div>
        <dl class="kv"><dt>Destinations</dt><dd>${c.destinations.map((s) => `${e(dest(s)?.name || s)} <small class="text-muted">${c.nights?.[s] || '?'}N</small>`).join(' · ')}</dd><dt>Travel date</dt><dd>${fmt.date(start)} → ${fmt.date(new Date(start.getTime() + nights * 864e5))}</dd><dt>Travellers</dt><dd>${fmt.plural(c.adults, 'adult')}${c.children ? ', ' + fmt.plural(c.children, 'child', 'children') : ''}</dd><dt>Budget</dt><dd>${c.budget ? fmt.inr(c.budget) : '—'}</dd>${c.flex ? `<dt>Date flexibility</dt><dd>${e(c.flex)}</dd>` : ''}${c.notes ? `<dt>Notes</dt><dd>${e(c.notes)}</dd>` : ''}</dl>
        ${c.priced?.lines?.length ? `<details class="mt-4"><summary class="link">Their trip-builder selection · ${fmt.inr(c.priced.total)}</summary><div class="table-wrap mt-3"><table class="table"><tbody>${c.priced.lines.map((l) => `<tr><td>${e(l.label)}<br><small class="text-muted">${e(l.detail || '')}</small></td><td class="cell-num">${fmt.inr(l.amount)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}</section>
      <section class="card-box"><div class="card-box__head"><h2>Quotation</h2>${Q ? `<span class="text-sm text-muted">Sent ${fmt.date(fmt.toDate(Q.sentOffset ?? 0))} by ${e(Q.consultant)} · valid till ${fmt.date(fmt.toDate(Q.validOffset))}</span>` : ''}</div>
        ${Q ? `<div class="note-card"><strong>Note to customer</strong><p class="m-0">${e(Q.note)}</p></div>
          <div class="table-wrap mt-4"><table class="table"><thead><tr><th>Item</th><th class="cell-num">Customer price</th></tr></thead><tbody>${Q.lines.map((l) => { const h = l.group !== g ? `<tr><th colspan="2" class="text-sm">${e(l.group)}</th></tr>` : ''; g = l.group; return `${h}<tr><td>${e(l.label)}<br><small class="text-muted">${e(l.detail || '')}</small></td><td class="cell-num">${fmt.inr(l.amount)}</td></tr>`; }).join('')}
          <tr><td>GST ${Q.gstRate || 5}%</td><td class="cell-num">${fmt.inr(Q.gst)}</td></tr>${Q.tcs ? `<tr><td>TCS 5%</td><td class="cell-num">${fmt.inr(Q.tcs)}</td></tr>` : ''}<tr><th>Total</th><th class="cell-num">${fmt.inr(Q.total)}</th></tr></tbody></table></div>
          <div class="kpi-mini mt-4"><div><small>Net cost</small><strong>${fmt.inr(net)}</strong></div><div><small>Margin</small><strong class="${marginPct < 8 ? 'text-danger' : 'text-success'}">${fmt.inr(sell - net)} · ${marginPct}%</strong></div><div><small>vs budget</small><strong>${c.budget ? `${Q.total > c.budget ? '+' : ''}${Math.round((Q.total / c.budget - 1) * 100)}%` : '—'}</strong></div></div><p class="text-xs text-muted m-0 mt-2">${I('lock')} Net cost and margin are internal only.</p>`
        : `<div class="empty"><span class="empty__icon">${I('file-text')}</span><p class="empty__title">No quote yet</p><p>Build a quote from live hotel, flight and transfer rates.</p>${['Requested', 'In review'].includes(c.status) ? `<a class="btn btn--accent" href="custom-package-builder.html?id=${c.id}">${I('calculator')} Build quote</a>` : ''}</div>`}
      </section>
      <section class="card-box"><div class="card-box__head"><h2>History</h2></div>
        <form class="composer" data-note novalidate><label class="sr-only" for="cp-note">Internal note</label><textarea class="textarea" id="cp-note" rows="2" placeholder="Add an internal note — the customer won’t see it"></textarea><button class="btn btn--accent btn--sm" type="submit">Add note</button></form>
        <ol class="feed mt-4">${hist.map((h) => `<li class="feed__item"><span class="feed__icon">${I({ create: 'inbox', quote: 'send', change: 'message-square', accept: 'circle-check', booked: 'briefcase', reject: 'circle-x', assign: 'user-check', note: 'sticky-note', extend: 'hourglass' }[h.type] || 'circle')}</span><div><p class="m-0">${e(h.text)}</p><small class="text-muted">${h.by ? e(crm.who(h.by)) + ' · ' : ''}${fmt.ago(h.at)}</small></div></li>`).join('')}</ol></section></div>
      <aside class="detail__side">
        <section class="card-box"><h2 class="h5">Customer</h2><p class="m-0"><strong>${e(c.customer)}</strong></p><p class="text-sm text-muted m-0">${e(c.phone || '')}${c.email ? '<br>' + e(c.email) : ''}</p>
          <div class="cluster mt-3">${c.customerId ? `<a class="btn btn--outline btn--sm" href="customer.html?id=${c.customerId}">${I('user')} Profile</a>` : ''}${c.phone ? `<a class="btn btn--ghost btn--sm" href="tel:${e(c.phone.replace(/\s/g, ''))}">${I('phone')} Call</a>` : ''}</div></section>
        <section class="card-box"><h2 class="h5">Consultant</h2><label class="sr-only" for="cp-as">Consultant</label><select class="select" id="cp-as" data-assign ${['Booked', 'Rejected'].includes(c.status) ? 'disabled' : ''}><option value="">Unassigned</option>${crm.opts(emps.map((x) => [x.id, x.name]), c.assignedTo || '')}</select></section>
        <section class="card-box"><h2 class="h5">Next step</h2><div class="stack">${actions()}</div></section>
      </aside>`;
  }
  function actions() {
    const b = (k, label, ic, cls = 'btn--outline') => `<button class="btn ${cls} btn--block" type="button" data-act="${k}">${I(ic)} ${label}</button>`;
    switch (c.status) {
      case 'Requested': return b('review', 'Start review', 'play', 'btn--accent') + `<a class="btn btn--outline btn--block" href="custom-package-builder.html?id=${c.id}">${I('calculator')} Build quote</a>` + b('reject', 'Close request', 'circle-x', 'btn--ghost');
      case 'In review': return `<a class="btn btn--accent btn--block" href="custom-package-builder.html?id=${c.id}">${I('calculator')} ${c.quote ? 'Revise quote' : 'Build quote'}</a>` + b('reject', 'Close request', 'circle-x', 'btn--ghost');
      case 'Quoted': return b('accept', 'Mark accepted (by phone)', 'circle-check', 'btn--accent') + b('remind', 'Send reminder', 'bell') + b('extend', 'Extend validity 5 days', 'hourglass') + `<a class="btn btn--outline btn--block" href="custom-package-builder.html?id=${c.id}">${I('pencil')} Revise quote</a>` + b('reject', 'Mark rejected', 'circle-x', 'btn--ghost');
      case 'Accepted': return `<p class="text-sm m-0">Customer accepted <strong>${fmt.inr(c.quote.total)}</strong>. Create the booking to collect payment and confirm suppliers.</p>` + b('convert', 'Convert to booking', 'briefcase', 'btn--accent');
      case 'Booked': return `<a class="btn btn--accent btn--block" href="booking.html?id=${c.bookingId || ''}">${I('briefcase')} Open booking ${c.bookingId || ''}</a>`;
      case 'Expired': return b('extend', 'Extend validity 5 days', 'hourglass', 'btn--accent') + `<a class="btn btn--outline btn--block" href="custom-package-builder.html?id=${c.id}">${I('pencil')} Send revised quote</a>`;
      default: return b('reopen', 'Reopen request', 'rotate-ccw');
    }
  }

  root.addEventListener('change', async (ev) => {
    if (!ev.target.matches('[data-assign]')) return;
    const to = ev.target.value;
    await patch({ assignedTo: to || null, ...(to && c.status === 'Requested' ? { status: 'In review' } : {}), history: log(to ? `Assigned to ${crm.who(to)}` : 'Unassigned', 'assign') }, to ? `Assigned to ${crm.who(to)}.` : 'Unassigned.', 'Assigned');
  });
  root.addEventListener('submit', async (ev) => {
    if (!ev.target.matches('[data-note]')) return;
    ev.preventDefault();
    const t = $('#cp-note').value.trim();
    if (!t) { $('#cp-note').focus(); ui.toast('Write a note first.', { type: 'warning' }); return; }
    await patch({ history: log(t, 'note') }, 'Note added.');
  });
  root.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const a = btn.dataset.act;
    if (a === 'review') await patch({ status: 'In review', assignedTo: c.assignedTo || me.id, history: log('Review started', 'assign') }, 'Moved to In review.', 'Status changed');
    else if (a === 'extend') await patch({ status: 'Quoted', quote: { ...c.quote, validOffset: Math.max(0, c.quote.validOffset) + 5 }, history: log('Validity extended by 5 days', 'extend') }, `Quote now valid till ${fmt.date(fmt.toDate(Math.max(0, c.quote.validOffset) + 5))}.`, 'Validity extended');
    else if (a === 'remind') { await patch({ history: log('Reminder sent by email + WhatsApp link', 'note') }); ui.toast(`Reminder sent to ${c.customer} (demo — no message leaves the prototype).`, { type: 'success' }); }
    else if (a === 'accept') { if (await ui.confirm({ title: 'Mark as accepted?', message: `Only do this if ${c.customer} confirmed by phone or email. You can then create the booking.`, confirmText: 'Mark accepted' })) await patch({ status: 'Accepted', acceptedAt: new Date().toISOString(), history: log('Accepted on phone — confirmed by consultant', 'accept') }, 'Marked accepted.', 'Status changed'); }
    else if (a === 'reopen') await patch({ status: 'In review', rejectReason: null, history: log('Request reopened', 'assign') }, 'Request reopened.', 'Status changed');
    else if (a === 'reject') {
      const m = ui.modal({ title: 'Close this request', body: `<form class="stack" data-rj novalidate><fieldset class="field"><legend class="field__label">Reason *</legend><div class="chip-radio">${['Customer chose another agency', 'Over budget', 'Dates changed / trip postponed', 'No response', 'Not serviceable'].map((r, i) => `<label><input type="radio" name="r" value="${r}" ${i ? '' : 'required'}><span>${r}</span></label>`).join('')}</div></fieldset><div class="field"><label class="field__label" for="rj-n">Details</label><textarea class="textarea" id="rj-n" name="n" rows="2"></textarea></div><button class="btn btn--danger btn--block" type="submit">Close request</button></form>` });
      m.querySelector('[data-rj]').addEventListener('submit', async (e2) => { e2.preventDefault(); const r = e2.target.r.value; if (!r) { ui.toast('Choose a reason.', { type: 'warning' }); return; } const why = r + (e2.target.n.value ? ` — ${e2.target.n.value}` : ''); ui.closeModal(m); await patch({ status: 'Rejected', rejectReason: why, history: log(`Closed: ${why}`, 'reject') }, 'Request closed.', 'Rejected'); });
    } else if (a === 'convert') {
      if (!(await ui.confirm({ title: `Create booking for ${fmt.inr(c.quote.total)}?`, message: `A booking is created in “Payment pending”. ${c.customer} gets a payment link and sees the trip in My Trips.`, confirmText: 'Create booking' }))) return;
      await ui.busy(btn, async () => {
        const bid = api.nextId('TCV-', 10500);
        const nights = Object.values(c.nights || {}).reduce((x, n) => x + +n, 0);
        const names = c.destinations.map((s) => dest(s)?.name || s).join(' + ');
        const now = new Date().toISOString();
        const adv = Math.round(c.quote.total * 0.25);
        await api.create('bookings', { id: bid, channel: 'CRM', customerId: c.customerId || null, customer: c.customer, email: c.email || '', phone: c.phone || '', type: 'custom', customPackageId: c.id, title: `${names} · custom ${nights}N`, image: dest(c.destinations[0])?.image || '', travelOffset: c.travelOffset ?? 30, nights, pax: { adults: c.adults, children: c.children || 0 }, amount: c.quote.total, paid: 0, due: c.quote.total, payNow: adv, status: 'Payment pending', paymentStatus: 'Pending', createdOffset: 0, createdAt: now, method: 'Payment link', lines: c.quote.lines, gst: c.quote.gst, tcs: c.quote.tcs, discount: 0, travellers: [], payments: [], owner: c.assignedTo || me.id, timeline: [{ at: now, status: 'Draft', note: `Created from custom quote ${c.id} by ${me.name}` }, { at: now, status: 'Payment pending', note: `Payment link sent · ${fmt.inr(adv)} advance (25%)` }] }); // API: POST /api/v1/admin/custom-packages/:id/convert
        await patch({ status: 'Booked', bookingId: bid, history: log(`Converted to booking ${bid}`, 'booked') }, null, 'Converted to booking');
        ui.toast(`Booking ${bid} created · payment link for ${fmt.inr(adv)} sent to ${c.customer}.`, { type: 'success', title: 'Booked', timeout: 6000 });
      });
    }
  });
  render();
});
