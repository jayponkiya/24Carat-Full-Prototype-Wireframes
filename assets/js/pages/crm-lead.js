/**
 * Lead detail — stage path (click to move), log activity (call / WhatsApp / email / meeting / note), follow-up scheduler,
 * assign owner, edit details, related tasks, convert to customer, create custom package / booking, mark lost.
 * API: GET/PATCH /api/v1/leads/:id · POST /api/v1/leads/:id/activities · POST /api/v1/leads/:id/convert
 */
TCV.ready(async ({ fmt, crm, api, ui, motion }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const STAGES = ['New', 'Contacted', 'Quoted', 'Follow-up', 'Won', 'Lost'];
  const ICO = { created: 'sparkles', call: 'phone-call', whatsapp: 'message-circle', email: 'mail', meeting: 'users', note: 'sticky-note', quote: 'file-text', won: 'trophy', lost: 'x', stage: 'arrow-right', task: 'list-todo', update: 'pencil', convert: 'user-check' };
  const { employees } = await crm.load();
  const me = crm.me();
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  let l;
  const get = async () => (l = (await crm.list('leads')).find((x) => x.id === id));
  if (!(await get())) {
    root.innerHTML = `<div class="card-box empty span-all"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Lead ${e(id || '')} not found</p><a class="btn btn--accent" href="leads.html">Back to leads</a></div>`;
    return;
  }
  const atOf = (a) => (a.at ? new Date(a.at) : fmt.toDate(a.atOffset ?? 0));
  const save = async (patch, act, toast) => {
    const activity = act ? [...(l.activity || []), { at: new Date().toISOString(), by: me.id, ...act }] : l.activity;
    await api.update('leads', l.id, { ...patch, activity }); // API: PATCH /api/v1/leads/:id
    if (act) crm.audit(act.type === 'stage' ? 'Stage changed' : 'Updated', 'Lead', l.id, act.text);
    await get();
    render();
    if (toast) ui.toast(toast, { type: 'success' });
  };

  function render() {
    document.title = `${l.name} · ${l.id} · CRM · 24 Carat Vacations`;
    $('[data-h1]').textContent = l.name;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${l.id}</span>`;
    $('[data-actions]').innerHTML = `<a class="btn btn--outline btn--sm" href="tel:${e((l.phone || '').replace(/\s/g, ''))}">${I('phone')} Call</a><a class="btn btn--outline btn--sm" href="https://wa.me/${(l.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${l.name.split(' ')[0]}, this is ${me.name} from 24 Carat Vacations about your ${l.destination} trip.`)}" target="_blank" rel="noopener">${I('message-circle')} WhatsApp</a>${l.email ? `<a class="btn btn--outline btn--sm" href="mailto:${e(l.email)}?subject=${encodeURIComponent('Your ' + l.destination + ' holiday — 24 Carat Vacations')}">${I('mail')} Email</a>` : ''}<div class="dropdown" data-dropdown><button class="btn btn--accent btn--sm" type="button" data-dropdown-toggle>${I('plus')} Create</button><div class="dropdown__menu" role="menu"><button class="dropdown__item" role="menuitem" type="button" data-task>${I('list-todo')}Task</button><a class="dropdown__item" role="menuitem" href="custom-package-builder.html?lead=${l.id}">${I('sparkles')}Custom package</a><a class="dropdown__item" role="menuitem" href="booking-new.html?lead=${l.id}">${I('ticket')}Booking</a>${l.customerId ? '' : `<button class="dropdown__item" role="menuitem" type="button" data-convert>${I('user-check')}Convert to customer</button>`}</div></div>`;
    const cur = STAGES.indexOf(l.stage);
    const tasksHTML = relTasks.length ? `<ul class="mini-list">${relTasks.map((t) => `<li><div class="mini-list__main"><a href="task.html?id=${t.id}">${e(t.title)}</a><small>${crm.who(t.assignee)} · ${crm.prio(t.priority)}</small></div><div class="mini-list__end">${crm.badge(t.status)}<span class="${t.due < 0 && t.status !== 'Completed' ? 'overdue' : ''}">${crm.when(t.due)}</span></div></li>`).join('')}</ul>` : '<p class="text-sm text-muted m-0">No tasks yet.</p>';
    root.innerHTML = `<div class="detail__main">
      <section class="card-box"><div class="hero-card"><span class="hero-card__ava">${fmt.initials(l.name)}</span><div class="hero-card__main"><h2>${e(l.name)} ${crm.badge(l.stage)}</h2><p><span>${I('hash')}${l.id}</span><span>${I('phone')}${e(l.phone || '—')}</span>${l.email ? `<span>${I('mail')}${e(l.email)}</span>` : ''}${l.city ? `<span>${I('map-pin')}${e(l.city)}</span>` : ''}</p></div>${l.customerId ? `<a class="btn btn--ghost btn--sm" href="customer.html?id=${l.customerId}">${I('user-check')} Customer ${l.customerId}</a>` : ''}</div>
        <div class="stage-path" role="group" aria-label="Lead stage">${STAGES.map((s, i) => `<button type="button" data-stage-to="${s}" class="${s === l.stage ? (s === 'Won' ? 'is-won' : s === 'Lost' ? 'is-lost' : 'is-current') : i < cur && l.stage !== 'Lost' ? 'is-past' : ''}" ${s === l.stage ? 'aria-current="step"' : ''}>${s}</button>`).join('')}</div>
        ${l.stage === 'Lost' && l.lostReason ? `<p class="alert alert--danger mt-4">${I('x')} Lost · ${e(l.lostReason)}</p>` : ''}</section>
      <section class="card-box"><div class="card-box__head"><h2>Log activity</h2></div>
        <form class="composer" data-log novalidate><div class="composer__types" role="radiogroup" aria-label="Activity type">${[['call', 'phone-call', 'Call'], ['whatsapp', 'message-circle', 'WhatsApp'], ['email', 'mail', 'Email'], ['meeting', 'users', 'Meeting'], ['note', 'sticky-note', 'Note']].map(([v, ic, t], i) => `<label><input type="radio" name="type" value="${v}" ${i ? '' : 'checked'}><span>${I(ic)}${t}</span></label>`).join('')}</div>
        <label class="sr-only" for="log-t">Details</label><textarea class="textarea" id="log-t" name="text" rows="3" placeholder="What happened? e.g. Discussed hotel options, will confirm by Friday"></textarea>
        <div class="cluster"><label class="sr-only" for="log-fu">Next follow-up</label><select class="select select--sm" id="log-fu" name="fu"><option value="">No change to follow-up</option><option value="0">Follow up today</option><option value="1">Tomorrow</option><option value="3">In 3 days</option><option value="7">Next week</option></select><button class="btn btn--primary btn--sm" type="submit">${I('send')} Log activity</button></div></form></section>
      <section class="card-box"><div class="card-box__head"><h2>Timeline</h2><span class="text-sm text-muted">${(l.activity || []).length} events</span></div>
        <ul class="feed">${(l.activity || []).slice().sort((a, b) => atOf(b) - atOf(a)).map((a) => `<li><span class="feed__ico feed__ico--${a.type}">${I(ICO[a.type] || 'circle')}</span><div><p>${e(a.text)}</p><small>${a.by ? crm.who(a.by) + ' · ' : ''}${fmt.dateTime(atOf(a))} · ${fmt.ago(atOf(a))}</small></div></li>`).join('')}</ul></section>
    </div>
    <aside class="detail__side">
      <section class="card-box"><div class="card-box__head"><h2>Trip request</h2><button class="btn btn--ghost btn--sm" type="button" data-edit>${I('pencil')} Edit</button></div>
        <dl class="kv"><dt>Destination</dt><dd>${e(l.destination)}</dd><dt>Travellers</dt><dd>${l.pax}</dd><dt>Travel date</dt><dd>${fmt.date(l.travelOffset ?? 30)}</dd><dt>Budget</dt><dd>${fmt.inr(l.budget || 0)}</dd><dt>Source</dt><dd>${e(l.source)}</dd><dt>Priority</dt><dd>${crm.prio(l.priority || 'Medium')}</dd><dt>Created</dt><dd>${fmt.date(crm.relDate(l))}</dd>${l.customPackageId ? `<dt>Custom plan</dt><dd><a class="link" href="custom-package.html?id=${l.customPackageId}">${l.customPackageId}</a></dd>` : ''}${l.value ? `<dt>Won value</dt><dd>${fmt.inr(l.value)}</dd>` : ''}</dl></section>
      <section class="card-box"><div class="card-box__head"><h2>Owner &amp; follow-up</h2></div>
        <div class="stack"><div class="field"><label class="field__label" for="own">Assigned to</label><select class="select" id="own" data-own><option value="">Unassigned</option>${crm.opts(employees.filter((x) => ['sales', 'manager'].includes(x.role)).map((x) => [x.id, x.name]), l.assignedTo)}</select></div>
        <div class="field"><label class="field__label" for="fu">Next follow-up</label><input class="input" id="fu" data-fu data-date="future" value="${l.nextFollowUpOffset != null ? fmt.iso(l.nextFollowUpOffset) : ''}" placeholder="Set a date"></div>
        ${l.nextFollowUpOffset != null && l.nextFollowUpOffset < 0 ? `<p class="overdue text-sm m-0">${I('alarm-clock')} Follow-up overdue since ${crm.when(l.nextFollowUpOffset)}</p>` : ''}</div></section>
      <section class="card-box"><div class="card-box__head"><h2>Notes</h2><button class="btn btn--ghost btn--sm" type="button" data-note>${I('plus')} Add</button></div>${(l.notes || []).map((n) => `<div class="note-card">${e(n.text)}<small>${n.by ? crm.who(n.by) + ' · ' : ''}${fmt.date(n.at ? new Date(n.at) : n.atOffset ?? 0)}</small></div>`).join('') || '<p class="text-sm text-muted m-0">No notes.</p>'}</section>
      <section class="card-box"><div class="card-box__head"><h2>Tasks</h2><button class="btn btn--ghost btn--sm" type="button" data-task>${I('plus')} Task</button></div>${tasksHTML}</section>
    </aside>`;
    ui.bind(root);
    ui.bind($('[data-actions]'));
  }
  let relTasks = (await crm.list('tasks')).filter((t) => t.related === id);
  render();

  async function convert() {
    const custs = await crm.list('customers');
    const dupe = custs.find((c) => (l.email && c.email === l.email) || c.phone === l.phone);
    if (dupe) { await save({ customerId: dupe.id }, { type: 'convert', text: `Linked to existing customer ${dupe.id}` }, `Linked to existing customer ${dupe.name} (${dupe.id}).`); return; }
    const cid = api.nextId('C-', 5570);
    await api.create('customers', { id: cid, name: l.name, email: l.email, phone: l.phone, city: l.city || '', createdAt: new Date().toISOString(), bookings: 0, lifetimeValue: 0, walletBalance: 0, tags: ['From lead'], source: l.source, owner: l.assignedTo || me.id, status: 'Active', leadId: l.id, notes: [] }); // API: POST /api/v1/leads/:id/convert
    await save({ customerId: cid, stage: l.stage === 'Lost' ? 'Contacted' : l.stage }, { type: 'convert', text: `Converted to customer ${cid}` });
    crm.audit('Converted', 'Lead', l.id, cid);
    ui.toast(`Customer ${cid} created. <a class="link" href="customer.html?id=${cid}">Open profile</a>`, { type: 'success', html: true, title: 'Converted', timeout: 7000 });
  }
  function editModal() {
    const m = ui.modal({ title: `Edit ${l.id}`, body: `<form class="form-grid" data-validate data-ed novalidate>
      <div class="field"><label class="field__label" for="ed-n">Name</label><input class="input" id="ed-n" name="name" required value="${e(l.name)}"></div>
      <div class="field"><label class="field__label" for="ed-p">Mobile</label><input class="input" id="ed-p" name="phone" type="tel" required value="${e(l.phone || '')}"></div>
      <div class="field"><label class="field__label" for="ed-e">Email</label><input class="input" id="ed-e" name="email" type="email" value="${e(l.email || '')}"></div>
      <div class="field"><label class="field__label" for="ed-d">Destination</label><select class="select" id="ed-d" name="destination">${crm.opts(crm.DESTS, l.destination)}</select></div>
      <div class="field"><label class="field__label" for="ed-x">Travellers</label><input class="input" id="ed-x" name="pax" type="number" min="1" value="${l.pax}"></div>
      <div class="field"><label class="field__label" for="ed-b">Budget (₹)</label><input class="input" id="ed-b" name="budget" type="number" min="0" step="5000" value="${l.budget || 0}"></div>
      <div class="field"><label class="field__label" for="ed-t">Travel date</label><input class="input" id="ed-t" name="date" data-date="future" value="${fmt.iso(l.travelOffset ?? 30)}"></div>
      <div class="field"><label class="field__label" for="ed-pr">Priority</label><select class="select" id="ed-pr" name="priority">${crm.opts(['Low', 'Medium', 'High'], l.priority || 'Medium')}</select></div>
      <div class="span-all cluster"><button class="btn btn--primary" type="submit">Save</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
    ui.bind(m);
    m.querySelector('[data-ed]').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      ui.closeModal(m);
      await save({ name: data.name, phone: data.phone, email: data.email, destination: data.destination, pax: +data.pax, budget: +data.budget, priority: data.priority, travelOffset: Math.round((new Date(data.date) - fmt.toDate(0)) / 864e5) }, { type: 'update', text: 'Lead details updated' }, 'Lead updated.');
    });
  }

  document.addEventListener('click', async (ev) => {
    const st = ev.target.closest('[data-stage-to]');
    if (st && st.dataset.stageTo !== l.stage) {
      const to = st.dataset.stageTo;
      let extra = {};
      if (to === 'Lost') {
        const r = await ui.confirm({ title: `Mark ${l.name} as lost?`, message: 'Reason will be recorded as “No response” — change it from the timeline note if needed.', confirmText: 'Mark lost', danger: true });
        if (!r) return;
        extra = { lostReason: 'No response', nextFollowUpOffset: null };
      }
      if (to === 'Won') extra = { value: l.budget, nextFollowUpOffset: null };
      await save({ stage: to, ...extra }, { type: to === 'Won' ? 'won' : to === 'Lost' ? 'lost' : 'stage', text: `Stage ${l.stage} → ${to}` }, `Moved to ${to}.`);
      if (to === 'Won' && !l.customerId && (await ui.confirm({ title: 'Deal won — convert to customer?', message: `Create a customer profile for ${l.name} so bookings and documents can be attached.`, confirmText: 'Convert' }))) convert();
      return;
    }
    if (ev.target.closest('[data-convert]')) return convert();
    if (ev.target.closest('[data-edit]')) return editModal();
    if (ev.target.closest('[data-task]')) return crm.newTask({ related: l.id, title: `Follow up with ${l.name}`, assignee: l.assignedTo || me.id, due: 1 });
    if (ev.target.closest('[data-note]')) {
      const m = ui.modal({ title: 'Add note', size: 'sm', body: `<form class="stack" data-nt><label class="sr-only" for="nt-x">Note</label><textarea class="textarea" id="nt-x" name="t" rows="4" required></textarea><button class="btn btn--primary" type="submit">Save note</button></form>` });
      m.querySelector('[data-nt]').addEventListener('submit', async (e2) => { e2.preventDefault(); const t = e2.target.t.value.trim(); if (!t) return; ui.closeModal(m); await save({ notes: [...(l.notes || []), { at: new Date().toISOString(), by: me.id, text: t }] }, null, 'Note added.'); });
    }
  });
  document.addEventListener('change', async (ev) => {
    if (ev.target.matches('[data-own]')) await save({ assignedTo: ev.target.value || null }, { type: 'update', text: `Assigned to ${crm.who(ev.target.value)}` }, `Assigned to ${crm.who(ev.target.value)}.`);
    if (ev.target.matches('[data-fu]') && ev.target.value) await save({ nextFollowUpOffset: Math.round((new Date(ev.target.value) - fmt.toDate(0)) / 864e5) }, { type: 'update', text: `Follow-up set for ${fmt.date(ev.target.value)}` }, 'Follow-up scheduled.');
  });
  document.addEventListener('submit', async (ev) => {
    if (!ev.target.matches('[data-log]')) return;
    ev.preventDefault();
    const f = ev.target;
    const text = f.text.value.trim();
    if (!text) { f.text.focus(); ui.toast('Add a short summary of the activity.', { type: 'warning' }); return; }
    const type = f.type.value;
    const patch = {};
    if (f.fu.value !== '') patch.nextFollowUpOffset = +f.fu.value;
    if (l.stage === 'New' && ['call', 'whatsapp', 'email', 'meeting'].includes(type)) patch.stage = 'Contacted';
    await save(patch, { type, text: `${{ call: 'Call', whatsapp: 'WhatsApp', email: 'Email', meeting: 'Meeting', note: 'Note' }[type]}: ${text}` }, patch.stage ? 'Activity logged · lead moved to Contacted.' : 'Activity logged.');
  });
  document.addEventListener('tcv:crm-created', async (ev) => { if (ev.detail.type === 'task') { relTasks = (await crm.list('tasks')).filter((t) => t.related === id); await get(); render(); } });
  if (location.hash === '#convert' && !l.customerId) setTimeout(convert, 400);
  if (window.gsap && !motion.reduced) gsap.from('.card-box', { autoAlpha: 0, y: 14, stagger: 0.05, duration: 0.4, clearProps: 'all' });
});
