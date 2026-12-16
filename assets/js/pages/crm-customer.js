/** Customer 360 — profile, bookings, wallet ledger, documents, leads, tasks, notes. API: GET /api/v1/customers/:id?include=bookings,wallet,documents,leads,tasks */
TCV.ready(async ({ fmt, crm, api, ui, motion }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const { employees } = await crm.load();
  const me = crm.me();
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  let c;
  const all = async () => {
    const [cs, bs, ds, ls, ts, { data: led }] = await Promise.all(['customers', 'bookings', 'documents', 'leads', 'tasks'].map(crm.list).concat(api.get('ledger', {}, { delay: false })));
    c = cs.find((x) => x.id === id);
    if (!c) return null;
    const local = (TCV.store.get('created_ledger', []) || []).filter((l) => l.owner === id).map((l) => ({ id: l.id, type: l.type === 'debit' ? 'Debit' : 'Credit', reason: l.note, amount: l.amount, ref: l.ref, date: new Date(l.createdAt) }));
    return { bs: bs.filter((b) => b.customerId === id), ds: ds.filter((d) => d.customerId === id || bs.some((b) => b.customerId === id && b.id === d.bookingId)), ls: ls.filter((l) => l.customerId === id || (c.email && l.email === c.email)), ts: ts.filter((t) => t.related === id || bs.some((b) => b.customerId === id && b.id === t.related)), led: [...local, ...led.filter((l) => l.wallet === 'W-' + id).map((l) => ({ ...l, date: fmt.toDate(l.at) }))].sort((a, b) => b.date - a.date) };
  };
  let D = await all();
  if (!D) { root.innerHTML = `<div class="card-box empty span-all"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Customer ${e(id || '')} not found</p><a class="btn btn--accent" href="customers.html">Back to customers</a></div>`; return; }
  const tab = (k, l, n) => `<button class="tabs__tab" role="tab" id="ct-${k}" aria-controls="cp-${k}" aria-selected="${k === 'bookings'}" data-tab="${k}">${l}${n != null ? ` <span class="tabs__count">${n}</span>` : ''}</button>`;
  const panel = (k, html) => `<div class="tabs__panel" role="tabpanel" id="cp-${k}" aria-labelledby="ct-${k}" ${k === 'bookings' ? '' : 'hidden'}>${html}</div>`;
  const tbl = (head, rows, empty) => rows.length ? `<div class="table-wrap"><table class="table"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : `<div class="empty"><p>${empty}</p></div>`;
  function render() {
    const { bs, ds, ls, ts, led } = D;
    const ltv = Math.max(c.lifetimeValue || 0, bs.filter((b) => b.status !== 'Cancelled').reduce((a, b) => a + b.amount, 0));
    const wallet = id === 'C-5512' ? TCV.store.get('wallet', { balance: 4500 }).balance : c.walletBalance || 0;
    const due = bs.reduce((a, b) => a + (b.status === 'Cancelled' ? 0 : b.due ?? Math.max(0, b.amount - (b.paid || 0))), 0);
    document.title = `${c.name} · ${c.id} · CRM · 24 Carat Vacations`;
    $('[data-h1]').textContent = c.name;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${c.id}</span>`;
    $('[data-actions]').innerHTML = `<a class="btn btn--outline btn--sm" href="tel:${e((c.phone || '').replace(/\s/g, ''))}">${I('phone')} Call</a><a class="btn btn--outline btn--sm" href="https://wa.me/${(c.phone || '').replace(/\D/g, '')}" target="_blank" rel="noopener">${I('message-circle')} WhatsApp</a><button class="btn btn--outline btn--sm" type="button" data-lead>${I('inbox')} New lead</button><button class="btn btn--outline btn--sm" type="button" data-task>${I('list-todo')} Task</button><a class="btn btn--accent btn--sm" href="booking-new.html?customer=${c.id}">${I('ticket')} New booking</a>`;
    root.innerHTML = `<div class="detail__main">
      <section class="card-box"><div class="hero-card"><span class="hero-card__ava">${fmt.initials(c.name)}</span><div class="hero-card__main"><h2>${e(c.name)} ${crm.badge(c.status || 'Active')}</h2><p><span>${I('hash')}${c.id}</span><span>${I('phone')}${e(c.phone || '')}</span><span>${I('mail')}${e(c.email || '')}</span><span>${I('map-pin')}${e(c.city || '—')}</span></p><div class="cluster mt-2">${(c.tags || []).map((t) => `<span class="badge">${e(t)}</span>`).join('')}</div></div></div></section>
      <section class="kpi-grid kpi-grid--sm">${[['Bookings', bs.length || c.bookings || 0, 'ticket', ''], ['Lifetime value', fmt.inr(ltv), 'indian-rupee', 'gold'], ['Wallet', fmt.inr(wallet), 'wallet', 'success'], ['Balance due', fmt.inr(due), 'clock', due ? 'danger' : '']].map(([l, v, ic, tone]) => `<div class="kpi"><div class="kpi__head"><span>${l}</span><span class="kpi__icon ${tone ? 'kpi__icon--' + tone : ''}">${I(ic, '')}</span></div><div class="kpi__value">${v}</div></div>`).join('')}</section>
      <section class="card-box"><div class="tabs" data-tabs><div class="tabs__list" role="tablist" aria-label="Customer records">${tab('bookings', 'Bookings', bs.length)}${tab('wallet', 'Wallet', led.length)}${tab('docs', 'Documents', ds.length)}${tab('leads', 'Leads', ls.length)}${tab('tasks', 'Tasks', ts.length)}</div>
        ${panel('bookings', tbl(['Booking', 'Trip', 'Travel', 'Amount', 'Status', 'Payment'], bs.slice().sort((a, b) => (b.travelOffset ?? 0) - (a.travelOffset ?? 0)).map((b) => `<tr><td><a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a><br><small class="text-muted">${b.channel}</small></td><td>${e(b.title)}</td><td>${fmt.date(b.travelDate ? new Date(b.travelDate) : b.travelOffset ?? 0, { short: true })}</td><td class="cell-num">${fmt.inr(b.amount)}</td><td>${crm.badge(b.status)}</td><td>${crm.badge(b.paymentStatus || 'Pending')}</td></tr>`), 'No bookings yet.'))}
        ${panel('wallet', `<p class="text-sm m-0 mb-4">Balance <strong>${fmt.inr(wallet)}</strong> · refunds, cashback and promo credits. Manual adjustments arrive with Wallet &amp; credit (Phase 7).</p>` + tbl(['Date', 'Description', 'Ref', 'Amount'], led.map((l) => `<tr><td>${fmt.date(l.date)}</td><td>${e(l.reason || '')}</td><td>${e(l.ref || '—')}</td><td class="cell-num ${l.type === 'Credit' ? 'text-success' : 'text-danger'}">${l.type === 'Credit' ? '+' : '−'} ${fmt.inr(l.amount)}</td></tr>`), 'No wallet transactions.'))}
        ${panel('docs', tbl(['Document', 'Traveller', 'Booking', 'Status'], ds.map((d) => `<tr><td>${e(d.type)}<br><small class="text-muted">${d.id} · ${e(d.file || '')}</small></td><td>${e(d.traveller || '')}</td><td>${e(d.bookingId || '')}</td><td>${crm.badge(d.status === 'Rejected' ? 'Rejected' : d.status)}${d.reason ? `<br><small class="text-muted">${e(d.reason)}</small>` : ''}</td></tr>`), 'No documents uploaded.'))}
        ${panel('leads', tbl(['Lead', 'Destination', 'Stage', 'Owner'], ls.map((l) => `<tr><td><a class="cell-strong" href="lead.html?id=${l.id}">${l.id}</a></td><td>${e(l.destination)}</td><td>${crm.badge(l.stage)}</td><td>${crm.person(l.assignedTo)}</td></tr>`), 'No leads linked.'))}
        ${panel('tasks', tbl(['Task', 'Assignee', 'Due', 'Status'], ts.map((t) => `<tr><td><a class="cell-strong" href="task.html?id=${t.id}">${e(t.title)}</a><br><small class="text-muted">${t.id} · ${e(t.related || '')}</small></td><td>${crm.person(t.assignee)}</td><td>${crm.when(t.due)}</td><td>${crm.badge(t.status)}</td></tr>`), 'No tasks.'))}
      </div></section></div>
    <aside class="detail__side">
      <section class="card-box"><div class="card-box__head"><h2>Profile</h2><button class="btn btn--ghost btn--sm" type="button" data-edit>${I('pencil')} Edit</button></div><dl class="kv"><dt>Customer since</dt><dd>${fmt.date(crm.relDate(c))}</dd><dt>Source</dt><dd>${e(c.source || 'Website')}</dd><dt>Last trip</dt><dd>${c.lastTripOffset != null ? fmt.date(c.lastTripOffset) : '—'}</dd><dt>Website login</dt><dd>${c.email === 'customer@demo.24carat.in' ? 'Active · demo' : 'Invited'}</dd></dl>
        <div class="field mt-4"><label class="field__label" for="c-own">Account owner</label><select class="select" id="c-own" data-own>${crm.opts(employees.filter((x) => ['sales', 'manager'].includes(x.role)).map((x) => [x.id, x.name]), c.owner)}</select></div></section>
      <section class="card-box"><div class="card-box__head"><h2>Notes</h2></div><form class="composer" data-note><label class="sr-only" for="cn">Add a note</label><textarea class="textarea" id="cn" name="t" rows="2" placeholder="Preferences, special requests…"></textarea><button class="btn btn--primary btn--sm" type="submit">Add note</button></form>${(c.notes || []).slice().reverse().map((n) => `<div class="note-card mt-3">${e(n.text)}<small>${crm.who(n.by)} · ${fmt.date(n.at ? new Date(n.at) : n.atOffset ?? 0)}</small></div>`).join('')}</section>
    </aside>`;
    ui.bind(root);
  }
  render();
  const reload = async () => { D = await all(); render(); };
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-task]')) return crm.newTask({ related: c.id, title: `Call ${c.name}`, assignee: c.owner || me.id, due: 1 });
    if (ev.target.closest('[data-lead]')) return crm.newLead({ name: c.name, phone: c.phone, email: c.email, city: c.city, source: 'Referral' });
    if (ev.target.closest('[data-edit]')) {
      const m = ui.modal({ title: `Edit ${c.id}`, body: `<form class="form-grid" data-validate data-ed novalidate><div class="field span-all"><label class="field__label" for="e-n">Name</label><input class="input" id="e-n" name="name" required value="${e(c.name)}"></div><div class="field"><label class="field__label" for="e-p">Mobile</label><input class="input" id="e-p" name="phone" type="tel" required value="${e(c.phone || '')}"></div><div class="field"><label class="field__label" for="e-e">Email</label><input class="input" id="e-e" name="email" type="email" required value="${e(c.email || '')}"></div><div class="field"><label class="field__label" for="e-c">City</label><input class="input" id="e-c" name="city" value="${e(c.city || '')}"></div><div class="field"><label class="field__label" for="e-s">Status</label><select class="select" id="e-s" name="status">${crm.opts(['Active', 'Inactive'], c.status || 'Active')}</select></div><div class="field span-all"><label class="field__label" for="e-t">Tags (comma separated)</label><input class="input" id="e-t" name="tags" value="${e((c.tags || []).join(', '))}"></div><div class="span-all cluster"><button class="btn btn--primary" type="submit">Save</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
      ui.bind(m);
      m.querySelector('[data-ed]').addEventListener('tcv:submit', async ({ detail: { data } }) => { await api.update('customers', c.id, { ...data, tags: data.tags.split(',').map((x) => x.trim()).filter(Boolean) }); crm.audit('Updated', 'Customer', c.id, 'Profile edited'); ui.closeModal(m); ui.toast('Customer updated.', { type: 'success' }); reload(); });
    }
  });
  document.addEventListener('change', async (ev) => { if (ev.target.matches('[data-own]')) { await api.update('customers', c.id, { owner: ev.target.value }); crm.audit('Reassigned', 'Customer', c.id, crm.who(ev.target.value)); ui.toast(`Owner set to ${crm.who(ev.target.value)}.`, { type: 'success' }); } });
  document.addEventListener('submit', async (ev) => { if (!ev.target.matches('[data-note]')) return; ev.preventDefault(); const t = ev.target.t.value.trim(); if (!t) return; await api.update('customers', c.id, { notes: [...(c.notes || []), { at: new Date().toISOString(), by: me.id, text: t }] }); ui.toast('Note added.', { type: 'success' }); reload(); });
  document.addEventListener('tcv:crm-created', reload);
  if (window.gsap && !motion.reduced) gsap.from('.card-box, .kpi', { autoAlpha: 0, y: 12, stagger: 0.04, duration: 0.4, clearProps: 'all' });
});
