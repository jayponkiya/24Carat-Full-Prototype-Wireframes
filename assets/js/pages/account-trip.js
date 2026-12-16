/**
 * Trip detail — hero with countdown, tabs: Overview (timeline), Itinerary, Travellers & documents (upload / re-upload),
 * Payments (history + pay balance), Documents (voucher / invoice); Request amendment / cancellation modal.
 * ?id=TCV-xxxxx&tab=overview|itinerary|travellers|payments|downloads
 */
TCV.ready(async ({ ui, fmt, disc, acct, api, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = acct.I;
  const root = $('[data-trip-root]');
  const id = disc.params().get('id');
  acct.shell('trips');
  let b = await acct.booking(id);
  if (!b) {
    disc.crumbs($('[data-crumbs]'), [{ name: 'My trips', href: 'b2c/account/trips.html' }, { name: 'Not found', href: location.href }]);
    root.innerHTML = `<div class="box empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">We couldn’t find that trip</p><p>It may belong to another account. Check the reference and try again.</p><div class="cluster cluster--center"><a class="btn btn--accent" href="trips.html">Back to My trips</a></div></div>`;
    return;
  }
  const { data: pkgs } = await api.get('packages', {}, { delay: false });
  const pkg = pkgs.find((p) => p.id === b.packageId);
  const docsAll = async () => (await api.get('documents', {}, { delay: false })).data.filter((d) => d.bookingId === b.id);
  const k = acct.bucket(b);
  const today = fmt.toDate(0);
  const daysTo = Math.round((b.start - today) / 864e5);
  const intl = pkg ? pkg.type === 'international' : (b.tcs || 0) > 0;
  document.title = `${b.title} · ${b.id} | 24 Carat Vacations`;
  $('[data-h1]').textContent = b.title;
  $('[data-sub]').innerHTML = `Booking <strong>${b.id}</strong> · booked ${fmt.date(b.created)}`;
  disc.crumbs($('[data-crumbs]'), [{ name: 'My trips', href: 'b2c/account/trips.html' }, { name: b.id, href: `b2c/account/trip.html?id=${b.id}` }]);

  const canChange = k === 'upcoming' && !['Cancel requested', 'Amendment requested'].includes(b.status);
  const FLOW = ['Draft', 'Payment pending', 'Paid', 'Supplier pending', 'Confirmed', 'Completed'];

  function render() {
    const hero = `<section class="trip-hero">${b.image ? `<img src="${TCV.paths.url(b.image + '-800.webp')}" srcset="${TCV.paths.url(b.image + '-800.webp')} 800w" alt="" width="800" height="600">` : ''}
      <div class="trip-hero__body"><div>${acct.badge(b.status)}<h2>${e(b.title)}</h2><div class="trip-hero__meta"><span>${I('calendar')}${fmt.date(b.start)}${b.nights ? ' – ' + fmt.date(b.end) : ''}</span>${b.nights ? `<span>${I('moon')}${b.nights}N/${b.nights + 1}D</span>` : ''}<span>${I('users')}${fmt.plural(b.pax.adults, 'adult')}${b.pax.children ? ', ' + fmt.plural(b.pax.children, 'child', 'children') : ''}</span>${b.supplierRef ? `<span>${I('badge-check')}${e(b.supplierRef)}</span>` : ''}</div></div>
      ${k === 'upcoming' && daysTo > 0 ? `<div class="trip-hero__count"><strong>${daysTo}</strong><small>days to go</small></div>` : ''}</div></section>`;
    const actions = `<div class="trip-actions">${['Confirmed', 'Completed', 'Action required'].includes(b.status) || b.paymentStatus === 'Success' ? `<a class="btn btn--outline btn--sm" href="voucher.html?id=${b.id}">${I('ticket')} Voucher</a>` : ''}${b.paid > 0 ? `<a class="btn btn--outline btn--sm" href="invoice.html?id=${b.id}">${I('file-text')} Invoice</a>` : ''}${canChange ? `<button class="btn btn--outline btn--sm" type="button" data-change>${I('pencil')} Request change / cancel</button>` : ''}<a class="btn btn--ghost btn--sm" href="https://wa.me/919825024024?text=${encodeURIComponent('Hi! Question about booking ' + b.id)}" target="_blank" rel="noopener">${I('message-circle')} WhatsApp us</a></div>`;
    const alert = b.status === 'Action required' ? `<div class="alert alert--danger">${I('triangle-alert')}<div><strong>Action needed</strong><br>${e(b.actionNote || 'Please check your documents.')} <button class="link" type="button" data-goto-tab="travellers">Fix now</button></div></div>`
      : ['Cancel requested', 'Amendment requested'].includes(b.status) ? `<div class="alert alert--warning">${I('clock')}<div><strong>${b.status}</strong><br>Our team will reply within 4 working hours. ${e(b.changeRequest?.summary || '')}</div></div>`
      : b.due > 0 && k === 'upcoming' ? `<div class="alert alert--warning">${I('wallet')}<div><strong>Balance ${fmt.inr(b.due)} due by ${fmt.date(new Date(b.start.getTime() - 21 * 864e5))}</strong><br>Pay early to lock your rooms. <button class="link" type="button" data-pay-due>Pay now</button></div></div>` : '';
    root.innerHTML = `${hero}${actions}${alert}
      <div class="tabs" data-tabs data-trip-tabs>
        <div class="tabs__list" role="tablist" aria-label="Trip sections">${[['overview', 'Overview'], ['itinerary', 'Itinerary'], ['travellers', 'Travellers & documents'], ['payments', 'Payments'], ['downloads', 'Vouchers & invoices']].map(([t, l], i) => `<button class="tabs__tab" role="tab" id="tt-${t}" aria-controls="tp-${t}" aria-selected="${i === 0}" data-tab="${t}">${l}</button>`).join('')}</div>
        <div class="tabs__panel" role="tabpanel" id="tp-overview" aria-labelledby="tt-overview">${overview()}</div>
        <div class="tabs__panel" role="tabpanel" id="tp-itinerary" aria-labelledby="tt-itinerary" hidden>${itinerary()}</div>
        <div class="tabs__panel" role="tabpanel" id="tp-travellers" aria-labelledby="tt-travellers" hidden><div class="box" data-trav-box><div class="skeleton skeleton--text"></div></div></div>
        <div class="tabs__panel" role="tabpanel" id="tp-payments" aria-labelledby="tt-payments" hidden>${payments()}</div>
        <div class="tabs__panel" role="tabpanel" id="tp-downloads" aria-labelledby="tt-downloads" hidden>${downloads()}</div>
      </div>`;
    ui.bind(root);
    travellers();
    const t = disc.params().get('tab');
    if (t) $(`[data-trip-tabs] [data-tab="${t}"]`)?.click();
    $('[data-trip-tabs]').addEventListener('tcv:tab', (ev) => history.replaceState(null, '', `?id=${b.id}&tab=${ev.detail.tab}`));
  }

  function overview() {
    const done = b.timeline.map((t) => t.status);
    const reached = Math.max(...done.map((s) => FLOW.indexOf(s)));
    const nextSteps = k !== 'upcoming' || /requested|Action/.test(b.status) ? [] : FLOW.slice(reached + 1);
    return `<div class="box mt-5"><div class="box__head"><div><h2>Trip at a glance</h2></div></div>
      <div class="facts">${[['Reference', b.id], ['Channel', b.channel === 'B2C' ? 'Website' : b.channel], ['Travel dates', `${fmt.date(b.start, { short: true })}${b.nights ? ' – ' + fmt.date(b.end, { short: true }) : ''}`], ['Travellers', fmt.plural(b.pax.adults + b.pax.children, 'person', 'people')], ['Total', fmt.inr(b.amount)], ['Payment', b.paymentStatus], ...(b.flight ? [['Flights', `${b.flight.airline} ${b.flight.code} · ${b.flight.from} ⇄ ${b.flight.route.split(' ⇄ ')[1]}`]] : []), ['Supplier ref', b.supplierRef || 'Awaiting'], ['Your consultant', 'Rakesh Nair']].map(([l, v]) => `<div class="fact"><small>${l}</small><strong>${e(String(v))}</strong></div>`).join('')}</div></div>
      <div class="box"><div class="box__head"><div><h2>Status timeline</h2><p>Every update on this booking, newest last.</p></div>${acct.badge(b.status)}</div>
      <ol class="tl">${b.timeline.map((t) => `<li><span class="tl__dot ${/Cancel|Action|failed/i.test(t.status) ? 'tl__dot--danger' : ''}">${I(/Cancel|Action|failed/i.test(t.status) ? 'x' : 'check')}</span><div><strong>${e(t.status)}</strong><small>${fmt.dateTime(t.date)}${t.note ? ' · ' + e(t.note) : ''}</small></div></li>`).join('')}${nextSteps.map((s) => `<li class="tl-next"><span class="tl__dot">${I('circle')}</span><div><strong>${s}</strong><small>Upcoming</small></div></li>`).join('')}</ol></div>
      ${pkg ? `<div class="box"><div class="box__head"><div><h2>What’s included</h2></div><a class="link" href="../package.html?id=${pkg.slug}">View package page</a></div><ul class="ticks">${pkg.inclusions.slice(0, 8).map((x) => `<li>${I('check')}${e(x)}</li>`).join('')}</ul></div>` : ''}`;
  }
  function itinerary() {
    const flightBox = b.flight ? `<div class="box mt-5"><div class="box__head"><div><h2>${I('plane')} Your flights</h2><p>Return flights added to this package · tickets are issued after supplier confirmation.</p></div><span class="badge">${e(b.flight.cabin)}</span></div><div class="ts-days"><div class="ts-day"><b>${I('plane-takeoff')}<span>Out</span></b><div><strong>${e(b.flight.from)} → ${e(b.flight.route.split(' ⇄ ')[1])} · ${e(b.flight.airline)} ${e(b.flight.code)}</strong><p>${fmt.date(b.start)} · departs ${e(b.flight.dep)} · ${e(b.flight.stops)} · ${e(b.flight.baggage)}</p></div></div><div class="ts-day"><b>${I('plane-landing')}<span>Back</span></b><div><strong>${e(b.flight.route.split(' ⇄ ')[1])} → ${e(b.flight.from)} · ${e(b.flight.airline)}</strong><p>${fmt.date(b.end || b.start)} · departs ${e(b.flight.ret)} · ${e(b.flight.baggage)}</p></div></div></div></div>` : '';
    if (pkg?.itinerary?.length) {
      return flightBox + `<div class="box mt-5"><div class="box__head"><div><h2>Day-by-day</h2><p>Final timings are shared with your voucher 72 hours before travel.</p></div></div><div class="ts-days">${pkg.itinerary.map((d) => `<div class="ts-day"><b>Day<span>${d.day}</span></b><div><strong>${e(d.title)}</strong><p>${fmt.date(new Date(b.start.getTime() + (d.day - 1) * 864e5))} · ${e(d.description)}${d.meals ? ` <span class="badge">${I('utensils')}${e(d.meals)}</span>` : ''}</p></div></div>`).join('')}</div></div>`;
    }
    return `<div class="box mt-5"><div class="box__head"><div><h2>Services booked</h2></div></div><div class="ts-days">${(b.lines || []).map((l, i) => `<div class="ts-day"><b>${I({ Flights: 'plane', Flight: 'plane', Hotels: 'hotel', Hotel: 'hotel', Transfers: 'car' }[l.group] || 'sparkles')}<span>${i + 1}</span></b><div><strong>${e(l.label)}</strong><p>${e(l.detail || '')}</p></div></div>`).join('')}</div></div>`;
  }
  async function travellers() {
    const box = $('[data-trav-box]');
    const docs = await docsAll();
    const tr = b.travellers?.length ? b.travellers : [{ first: b.customer.split(' ')[0], last: b.customer.split(' ').slice(1).join(' '), type: 'adult' }];
    const docType = intl ? 'Passport' : 'ID proof';
    box.innerHTML = `<div class="box__head"><div><h2>Travellers &amp; documents</h2><p>${intl ? 'Passport photo page for every traveller. Valid 6 months after return.' : 'Government ID for the lead traveller (Aadhaar / PAN / DL).'}</p></div><span class="badge">${I('lock')} Visible to our ops team only</span></div>
      ${tr.map((t, i) => {
        const name = `${t.first} ${t.last}`.trim();
        const d = docs.filter((x) => x.traveller === name).sort((a, c) => (c.createdAt || '').localeCompare(a.createdAt || ''))[0];
        const need = intl || i === 0;
        const st = d ? (d.status === 'Rejected' ? 'Rejected–re-upload' : d.status) : null;
        const up = (lbl, cls = 'btn--outline') => `<label class="btn ${cls} btn--sm">${I('upload')} ${lbl}<input class="sr-only" type="file" accept="image/*,application/pdf" data-up="${e(name)}" data-type="${docType}"></label>`;
        return `<div class="trav-row"><span class="avatar">${fmt.initials(name)}</span><div><strong>${e(t.title ? t.title + ' ' : '')}${e(name)}</strong><small>${t.type === 'child' ? 'Child' : 'Adult'}${t.dob ? ' · born ' + fmt.date(t.dob) : ''}${intl && t.passport ? ' · Passport ' + e(t.passport.replace(/^(.).{4}/, '$1••••')) : ''}</small></div>
          <div class="doc-line">${need ? (st ? `${acct.badge(st)} ${st === 'Rejected–re-upload' ? up('Re-upload', 'btn--accent') : `<button class="btn btn--ghost btn--sm" type="button" data-view-doc="${d.id}">${I('eye')} View</button>`}${d.reason ? `<span class="reason">${e(d.reason)}</span>` : ''}` : `<span class="badge badge--warning">Not uploaded</span> ${up('Upload ' + docType.toLowerCase())}`) : '<span class="text-sm text-muted">Not required</span>'}</div></div>`;
      }).join('')}
      <p class="text-xs text-muted mt-4">${I('info')} Documents move Uploaded → Under review → Verified. Rejected files show the reason so you can re-upload.</p>`;
  }
  function payments() {
    const pct = Math.min(100, Math.round((b.paid / b.amount) * 100));
    return `<div class="box mt-5"><div class="box__head"><div><h2>Payments</h2><p>${b.paymentStatus === 'Success' ? 'Fully paid — thank you!' : b.due > 0 ? `Balance due by ${fmt.date(new Date(b.start.getTime() - 21 * 864e5))}` : ''}</p></div>${acct.badge(b.paymentStatus)}</div>
      <div class="pay-sum"><div class="fact"><small>Trip total</small><strong>${fmt.inr(b.amount)}</strong></div><div class="fact"><small>Paid</small><strong>${fmt.inr(b.paid)}</strong></div><div class="fact"><small>${b.refunded ? 'Refunded' : 'Balance'}</small><strong>${fmt.inr(b.refunded || b.due)}</strong></div></div>
      <div class="pay-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Paid ${pct}%"><i style="width:${pct}%"></i></div>
      ${b.due > 0 && k === 'upcoming' && b.status !== 'Cancel requested' ? `<div class="cluster mb-5"><button class="btn btn--accent" type="button" data-pay-due>${I('lock')} Pay balance ${fmt.inr(b.due)}</button><span class="text-sm text-muted">Card, UPI, net banking or wallet</span></div>` : ''}
      <div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Transaction</th><th>Method</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>
      ${b.payments.length ? b.payments.slice().reverse().map((p) => `<tr><td>${fmt.dateTime(p.date)}</td><td><code>${e(p.id)}</code></td><td>${e(p.method)}</td><td>${acct.badge(p.status)}</td><td class="num">${p.status === 'Refunded' ? '− ' : ''}${fmt.inr(p.amount)}</td></tr>`).join('') : '<tr><td colspan="5">No payments yet.</td></tr>'}</tbody></table></div>
      ${b.cancellationCharge ? `<p class="text-sm text-muted mt-4">Cancellation charge ${fmt.inr(b.cancellationCharge)} retained as per policy. Refunds: source account 5–7 working days, wallet instant.</p>` : ''}</div>
      <div class="box"><div class="box__head"><div><h2>Price breakup</h2></div></div><table class="ts-table"><tbody>${(b.lines || []).map((l) => `<tr><td>${e(l.label)}<small>${e(l.detail || '')}</small></td><td>${fmt.inr(l.amount)}</td></tr>`).join('')}${b.discount ? `<tr><td>Coupon ${e(b.coupon || '')}</td><td>− ${fmt.inr(b.discount)}</td></tr>` : ''}<tr><td>GST</td><td>${fmt.inr(b.gst || 0)}</td></tr>${b.tcs ? `<tr><td>TCS 5%</td><td>${fmt.inr(b.tcs)}</td></tr>` : ''}<tr><td><strong>Total</strong></td><td><strong>${fmt.inr(b.amount)}</strong></td></tr></tbody></table></div>`;
  }
  function downloads() {
    const ok = ['Confirmed', 'Completed', 'Action required'].includes(b.status) || b.paymentStatus === 'Success';
    return `<div class="box mt-5"><div class="box__head"><div><h2>Vouchers &amp; invoices</h2><p>Printable — or save as PDF from the print dialog.</p></div></div><div class="dl-grid">
      <a class="dl-card ${ok ? '' : 'is-disabled'}" href="voucher.html?id=${b.id}">${I('ticket', '')}<div><strong>Travel voucher</strong><small>${ok ? 'Show this at hotels & transfers' : 'Available once confirmed'}</small></div></a>
      <a class="dl-card ${b.paid ? '' : 'is-disabled'}" href="invoice.html?id=${b.id}">${I('file-text', '')}<div><strong>Tax invoice</strong><small>GST invoice for ${fmt.inr(b.amount)}</small></div></a>
      <a class="dl-card" href="../cancellation.html" target="_blank">${I('shield-check', '')}<div><strong>Cancellation policy</strong><small>Charges by days before travel</small></div></a>
      ${intl ? `<a class="dl-card" href="../faq.html" target="_blank">${I('stamp', '')}<div><strong>Visa checklist</strong><small>Documents for your destination</small></div></a>` : ''}</div></div>`;
  }

  /* ---------- actions ---------- */
  async function payDue(btn) {
    await ui.busy(btn, () => api.update('bookings', b.id, { payNow: b.due, walletUsed: 0, method: 'Gateway' })); // API: POST /api/v1/bookings/:id/payments
    TCV.go(`b2c/payment.html?booking=${b.id}`);
  }
  function cancelCharge() {
    const pol = pkg?.policies?.cancellation || [{ window: '45+ days', charge: '10%' }, { window: '30–44 days', charge: '25%' }, { window: '15–29 days', charge: '50%' }, { window: '0–14 days', charge: '100%' }];
    const pct = daysTo >= 45 ? 10 : daysTo >= 30 ? 25 : daysTo >= 15 ? 50 : 100;
    const charge = Math.round((b.amount * pct) / 100);
    return { pct, charge, refund: Math.max(0, b.paid - charge), pol };
  }
  function changeModal() {
    const c = cancelCharge();
    const m = ui.modal({ title: 'Request a change', size: 'lg', body: `<form class="stack" data-change-form novalidate>
      <fieldset><legend class="field__label">What would you like to do?</legend><div class="amend-opts">
        ${[['dates', 'calendar', 'Change travel dates', 'Subject to availability · fare difference may apply'], ['travellers', 'users', 'Change or add travellers', 'Name corrections are free up to 7 days before travel'], ['upgrade', 'sparkles', 'Upgrade hotel or room', 'We’ll send options with prices'], ['cancel', 'x-circle', 'Cancel this booking', `${daysTo} days to travel · ${c.pct}% charge applies`]].map(([v, ic, t, s], i) => `<label class="opt opt--ico"><input type="radio" name="kind" value="${v}" ${i ? '' : 'checked'}><span class="opt__radio">${I('check', '')}</span><span class="opt__ico">${I(ic, '')}</span><span class="opt__main"><strong>${t}</strong><small>${s}</small></span></label>`).join('')}</div></fieldset>
      <div class="field" data-k="dates"><label class="field__label" for="cm-date">Preferred new start date</label><input class="input" id="cm-date" name="date" data-date="future" placeholder="Choose a date"></div>
      <div class="charge-box" data-k="cancel" hidden><p class="m-0">Cancellation charge (${c.pct}% · ${daysTo} days before travel): <strong>${fmt.inr(c.charge)}</strong></p><p class="m-0">Estimated refund: <strong>${fmt.inr(c.refund)}</strong> · to source in 5–7 days, or instantly to wallet.</p><label class="check mt-3"><input type="checkbox" name="toWallet" checked> Refund to my 24 Carat wallet (instant)</label></div>
      <div class="field"><label class="field__label" for="cm-reason">Reason</label><select class="select" id="cm-reason" name="reason"><option>Change of plans</option><option>Medical reasons</option><option>Visa issue</option><option>Found a better option</option><option>Other</option></select></div>
      <div class="field"><label class="field__label" for="cm-notes">Details for our team</label><textarea class="textarea" id="cm-notes" name="notes" rows="3" placeholder="e.g. Move the trip by one week, same hotels"></textarea></div>
      <div class="cluster"><button class="btn btn--accent" type="submit" data-change-submit>Send request</button><button class="btn btn--ghost" type="button" data-modal-close>Keep booking as is</button></div></form>` });
    ui.bind(m);
    const f = m.querySelector('[data-change-form]');
    const sync = () => { const v = f.kind.value; $$('[data-k]', f).forEach((el) => { el.hidden = el.dataset.k !== v; }); const btn = $('[data-change-submit]', f); btn.textContent = v === 'cancel' ? `Request cancellation` : 'Send request'; btn.className = `btn ${v === 'cancel' ? 'btn--danger' : 'btn--accent'}`; };
    f.addEventListener('change', sync);
    sync();
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const kind = f.kind.value;
      const status = kind === 'cancel' ? 'Cancel requested' : 'Amendment requested';
      const summary = { dates: `New date requested: ${f.date.value ? fmt.date(f.date.value) : 'flexible'}.`, travellers: 'Traveller change requested.', upgrade: 'Hotel upgrade options requested.', cancel: `Cancellation requested · est. refund ${fmt.inr(c.refund)}${f.toWallet.checked ? ' to wallet' : ''}.` }[kind];
      const at = new Date().toISOString();
      await ui.busy($('[data-change-submit]', f), () => api.update('bookings', b.id, { status, changeRequest: { kind, summary, reason: f.reason.value, notes: f.notes.value, at, refundEstimate: kind === 'cancel' ? c.refund : null, toWallet: kind === 'cancel' && f.toWallet.checked }, timeline: [...(b.timeline || []).map(({ date, ...t }) => t), { at, status, note: `${summary} Reason: ${f.reason.value}` }] })); // API: POST /api/v1/bookings/:id/change-requests
      store.push('created_tasks', { id: api.nextId('T-', 3420), title: `${status}: ${b.id}`, bookingId: b.id, priority: kind === 'cancel' ? 'High' : 'Medium', status: 'To Do', assignee: 'U-008', due: 0, related: b.id, createdBy: 'U-008', description: summary, comments: [], checklist: [], createdAt: at });
      ui.closeModal(m);
      ui.toast(`${status} — our team replies within 4 working hours.`, { type: 'success', title: 'Request sent' });
      b = await acct.booking(b.id);
      render();
    });
  }
  async function viewDoc(docId) {
    const d = (await docsAll()).find((x) => x.id === docId);
    ui.modal({ title: `${d.type} · ${d.traveller}`, body: `<div class="stack"><p class="m-0">${acct.badge(d.status === 'Rejected' ? 'Rejected–re-upload' : d.status)} <span class="text-sm text-muted">Uploaded ${d.createdAt ? fmt.ago(d.createdAt) : fmt.date(d.uploadedOffset ?? 0)} · ${e(d.file || 'document')}</span></p>${d.preview ? `<img src="${d.preview}" alt="Uploaded ${e(d.type)}" class="doc-preview">` : `<div class="note">${I('lock')}<span>For your security, files open only in the secure viewer used by our operations team. You can replace the file anytime before it’s verified.</span></div>`}</div>` });
  }

  root.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-change]')) return changeModal();
    const p = ev.target.closest('[data-pay-due]');
    if (p) return payDue(p);
    const g = ev.target.closest('[data-goto-tab]');
    if (g) return $(`[data-trip-tabs] [data-tab="${g.dataset.gotoTab}"]`)?.click();
    const v = ev.target.closest('[data-view-doc]');
    if (v) viewDoc(v.dataset.viewDoc);
  });
  root.addEventListener('change', async (ev) => {
    const inp = ev.target.closest('[data-up]');
    if (!inp || !inp.files[0]) return;
    const f = inp.files[0];
    if (f.size > 5 * 1024 * 1024) { ui.toast('Max file size is 5 MB.', { type: 'error' }); return; }
    const preview = f.type.startsWith('image/') && f.size < 400 * 1024 ? await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }) : null;
    await api.create('documents', { id: api.nextId('D-', 8840), bookingId: b.id, customerId: b.customerId, customer: b.customer, traveller: inp.dataset.up, type: inp.dataset.type, file: f.name, status: 'Uploaded', preview, createdOffset: 0 }); // API: POST /api/v1/documents (multipart)
    if (b.status === 'Action required') {
      const at = new Date().toISOString();
      await api.update('bookings', b.id, { status: 'Confirmed', actionNote: null, timeline: [...b.timeline.map(({ date, ...t }) => t), { at, status: 'Confirmed', note: `${inp.dataset.type} re-uploaded for ${inp.dataset.up} — sent for verification` }] });
      b = await acct.booking(b.id);
      render();
      $('[data-trip-tabs] [data-tab="travellers"]').click();
    } else travellers();
    ui.toast(`${f.name} uploaded — status: Uploaded. We’ll verify it shortly.`, { type: 'success', title: 'Document received' });
  });

  render();
  if (window.gsap && !TCV.motion.reduced) gsap.from('.trip-hero, .trip-actions, .tabs', { autoAlpha: 0, y: 14, stagger: 0.08, duration: 0.45, clearProps: 'all' });
});
