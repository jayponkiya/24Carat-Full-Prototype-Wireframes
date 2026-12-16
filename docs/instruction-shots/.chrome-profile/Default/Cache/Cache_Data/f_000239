/**
 * crm.js — shared CRM helpers + shell behaviour.
 *   await TCV.crm.load()        → caches employees; returns { employees }
 *   TCV.crm.emp(id) / who(id) / ava(id, size) / badge(status) / prio(p)
 *   TCV.crm.list(name)          → seed + created + patched records (leads, customers, tasks, bookings…)
 *   TCV.crm.addActivity(leadId, {type,text}) · TCV.crm.audit(action, entity, id, detail)
 *   TCV.crm.newLead(prefill) / newTask(prefill) → open the shared quick-add drawers
 * Shell: sidebar counts + mobile scrim, quick-add menu, global search, notifications drawer, demo role switch, ?denied toast.
 * API: GET /api/v1/employees · /leads · /customers · /tasks · POST /api/v1/audit
 */
(function (TCV) {
  'use strict';
  const { fmt, api, store, ui, paths } = TCV;
  const e = fmt.escape;
  const I = (n, c = 'icon--sm') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
  let EMP = [];
  const me = () => TCV.auth.session('crm') || {};

  async function load() {
    if (!EMP.length) EMP = (await api.get('employees', {}, { delay: false })).data;
    return { employees: EMP };
  }
  const emp = (id) => EMP.find((x) => x.id === id);
  const who = (id) => emp(id)?.name || 'Unassigned';
  const ava = (id, size = 'sm') => {
    const p = emp(id);
    return p ? `<span class="avatar avatar--${size}" title="${e(p.name)}"><img src="${paths.url(p.avatar)}" width="32" height="32" alt="" loading="lazy"></span>` : `<span class="avatar avatar--${size} avatar--empty" title="Unassigned">${I('user-round', 'icon--sm')}</span>`;
  };
  const person = (id) => `<span class="cell-user">${ava(id)}<span>${e(who(id))}</span></span>`;
  const list = async (name) => (await api.get(name, {}, { delay: false })).data.filter((r) => !r.deleted);

  const TONE = {
    New: 'info', Contacted: 'primary', Quoted: 'gold', 'Follow-up': 'warning', Won: 'success', Lost: 'danger',
    'To Do': '', 'In Progress': 'info', 'On Hold': 'warning', Completed: 'success',
    Active: 'success', Inactive: '', 'On leave': 'warning',
    Confirmed: 'success', Paid: 'success', Success: 'success', 'Supplier pending': 'info', 'Payment pending': 'warning', 'Partially paid': 'warning', Pending: 'warning',
    'Action required': 'danger', 'Amendment requested': 'warning', 'Cancel requested': 'warning', Cancelled: 'danger', Refunded: 'primary', 'Partially refunded': 'primary',
    Requested: 'info', 'In review': 'info', Accepted: 'success', Booked: 'success', Rejected: 'danger', Expired: '',
    Draft: '', Initiated: 'warning', Failed: 'danger', Uploaded: 'info', 'Under review': 'warning', Verified: 'success', 'Rejected–re-upload': 'danger', 'Pending approval': 'warning', Suspended: 'danger', Approved: 'success', Credit: 'success', Debit: 'danger', Adjustment: 'info', Blocked: 'danger',
  };
  const badge = (s) => `<span class="badge ${TONE[s] ? 'badge--' + TONE[s] : ''} badge--dot">${e(s)}</span>`;
  const prio = (p) => `<span class="prio prio--${(p || 'Medium').toLowerCase()}" title="${e(p)} priority">${I('flag')}${e(p)}</span>`;
  const when = (off) => (off == null ? '—' : off === 0 ? 'Today' : off === 1 ? 'Tomorrow' : off === -1 ? 'Yesterday' : fmt.date(off, { short: true }));
  const relDate = (r) => (r.createdAt ? new Date(r.createdAt) : fmt.toDate(r.createdOffset ?? 0));

  function audit(action, entity, id, detail = '') {
    store.push('created_audit', { id: 'AU-' + Date.now().toString(36), at: new Date().toISOString(), user: me().id, userName: me().name, role: me().role, action, entity, entityId: id, detail }); // API: POST /api/v1/audit
  }
  async function addActivity(leadId, a) {
    const l = (await list('leads')).find((x) => x.id === leadId);
    if (!l) return;
    const activity = [...(l.activity || []), { at: new Date().toISOString(), by: me().id, ...a }];
    await api.update('leads', leadId, { activity });
    return activity;
  }

  /* ---------- quick-add drawers (lead / task) ---------- */
  const SOURCES = ['Website enquiry', 'Custom package request', 'Phone call', 'WhatsApp', 'Instagram', 'Google Ads', 'Referral', 'Walk-in', 'B2B partner'];
  const DESTS = ['Bali', 'Dubai', 'Maldives', 'Thailand', 'Singapore', 'Vietnam', 'Turkey', 'Europe', 'Kashmir', 'Kerala', 'Goa', 'Rajasthan', 'Himachal', 'Andaman', 'Sikkim & Darjeeling'];
  const opts = (arr, sel) => arr.map((v) => (Array.isArray(v) ? `<option value="${v[0]}" ${v[0] === sel ? 'selected' : ''}>${e(v[1])}</option>` : `<option ${v === sel ? 'selected' : ''}>${e(v)}</option>`)).join('');
  function drawer(id, title, body, submit) {
    let d = document.getElementById(id);
    if (d) d.remove();
    d = document.createElement('aside');
    d.className = 'drawer';
    d.id = id;
    d.setAttribute('aria-labelledby', id + '-t');
    d.innerHTML = `<form class="drawer__form" data-validate novalidate><div class="drawer__head"><h2 class="h4 m-0" id="${id}-t">${title}</h2><button class="icon-btn" type="button" data-modal-close aria-label="Close">${I('x', '')}</button></div><div class="drawer__body stack">${body}</div><div class="drawer__foot"><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button><button class="btn btn--accent" type="submit">${submit}</button></div></form>`;
    document.body.appendChild(d);
    ui.bind(d);
    d.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', () => ui.closeDrawer(d)));
    ui.openDrawer(d);
    setTimeout(() => d.querySelector('input,select,textarea')?.focus(), 250);
    return d;
  }
  const salesTeam = () => EMP.filter((x) => ['sales', 'manager'].includes(x.role)).map((x) => [x.id, x.name]);
  async function newLead(pre = {}) {
    await load();
    const d = drawer('drw-lead', 'Add lead', `
      <div class="form-grid"><div class="field"><label class="field__label" for="nl-name">Full name *</label><input class="input" id="nl-name" name="name" required value="${e(pre.name || '')}"></div>
      <div class="field"><label class="field__label" for="nl-phone">Mobile *</label><input class="input" id="nl-phone" name="phone" type="tel" required placeholder="+91 98xxx xxxxx" value="${e(pre.phone || '')}"></div>
      <div class="field"><label class="field__label" for="nl-email">Email</label><input class="input" id="nl-email" name="email" type="email" value="${e(pre.email || '')}"></div>
      <div class="field"><label class="field__label" for="nl-city">City</label><input class="input" id="nl-city" name="city" value="${e(pre.city || '')}"></div>
      <div class="field"><label class="field__label" for="nl-dest">Destination *</label><select class="select" id="nl-dest" name="destination" required><option value="">Select</option>${opts(DESTS, pre.destination)}</select></div>
      <div class="field"><label class="field__label" for="nl-src">Source</label><select class="select" id="nl-src" name="source">${opts(SOURCES, pre.source || 'Phone call')}</select></div>
      <div class="field"><label class="field__label" for="nl-pax">Travellers</label><input class="input" id="nl-pax" name="pax" type="number" min="1" max="60" value="${pre.pax || 2}"></div>
      <div class="field"><label class="field__label" for="nl-budget">Budget (₹)</label><input class="input" id="nl-budget" name="budget" type="number" min="0" step="5000" value="${pre.budget || ''}" placeholder="e.g. 150000"></div>
      <div class="field"><label class="field__label" for="nl-date">Travel date</label><input class="input" id="nl-date" name="date" data-date="future" placeholder="Pick a date"></div>
      <div class="field"><label class="field__label" for="nl-prio">Priority</label><select class="select" id="nl-prio" name="priority">${opts(['Low', 'Medium', 'High'], 'Medium')}</select></div>
      <div class="field span-all"><label class="field__label" for="nl-own">Assign to</label><select class="select" id="nl-own" name="assignedTo"><option value="">Unassigned (round-robin)</option>${opts(salesTeam(), me().role === 'sales' ? me().id : '')}</select></div>
      <div class="field span-all"><label class="field__label" for="nl-note">Notes</label><textarea class="textarea" id="nl-note" name="note" rows="3" placeholder="What are they looking for?"></textarea></div></div>`, 'Create lead');
    d.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const id = api.nextId('L-', 2270);
      const travelOffset = data.date ? Math.round((new Date(data.date) - fmt.toDate(0)) / 864e5) : 45;
      const rec = { id, name: data.name.trim(), phone: data.phone, email: data.email, city: data.city, source: data.source, destination: data.destination, pax: +data.pax || 2, budget: +data.budget || 0, travelOffset, stage: 'New', assignedTo: data.assignedTo || null, priority: data.priority, createdAt: new Date().toISOString(), nextFollowUpOffset: 1, notes: data.note ? [{ at: new Date().toISOString(), by: me().id, text: data.note }] : [], activity: [{ at: new Date().toISOString(), type: 'created', text: `Lead created · ${data.source} (added by ${me().name})`, by: me().id }], order: -Date.now() };
      await api.create('leads', rec); // API: POST /api/v1/leads
      audit('Created', 'Lead', id, rec.name);
      ui.closeDrawer(d);
      ui.toast(`${id} · ${rec.name} added to New leads.`, { type: 'success', title: 'Lead created' });
      document.dispatchEvent(new CustomEvent('tcv:crm-created', { detail: { type: 'lead', rec } }));
    });
  }
  async function newTask(pre = {}) {
    await load();
    const d = drawer('drw-task', 'New task', `
      <div class="field"><label class="field__label" for="nt-title">Task *</label><input class="input" id="nt-title" name="title" required value="${e(pre.title || '')}" placeholder="e.g. Send Dubai quote to Kavya"></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="nt-asg">Assignee *</label><select class="select" id="nt-asg" name="assignee" required>${opts(EMP.filter((x) => x.status === 'Active').map((x) => [x.id, x.name]), pre.assignee || me().id)}</select></div>
      <div class="field"><label class="field__label" for="nt-due">Due date *</label><input class="input" id="nt-due" name="due" data-date="future" required value="${pre.due ? fmt.iso(pre.due) : ''}"></div>
      <div class="field"><label class="field__label" for="nt-prio">Priority</label><select class="select" id="nt-prio" name="priority">${opts(['Low', 'Medium', 'High', 'Urgent'], pre.priority || 'Medium')}</select></div>
      <div class="field"><label class="field__label" for="nt-rel">Related to</label><input class="input" id="nt-rel" name="related" value="${e(pre.related || '')}" placeholder="L-2231 / C-5512 / TCV-10452"></div>
      <div class="field span-all"><label class="field__label" for="nt-rem">Reminder</label><select class="select" id="nt-rem" name="reminder">${opts([['', 'No reminder'], ['0', 'On due date, 10:00'], ['-1', '1 day before'], ['-2', '2 days before']], '0')}</select></div></div>
      <div class="field"><label class="field__label" for="nt-desc">Description</label><textarea class="textarea" id="nt-desc" name="description" rows="4">${e(pre.description || '')}</textarea></div>`, 'Create task');
    d.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const id = api.nextId('T-', 3420);
      const due = Math.round((new Date(data.due) - fmt.toDate(0)) / 864e5);
      const rec = { id, title: data.title.trim(), assignee: data.assignee, createdBy: me().id, due, priority: data.priority, status: 'To Do', related: data.related.trim() || null, description: data.description, createdAt: new Date().toISOString(), reminderOffset: data.reminder === '' ? null : due + +data.reminder, comments: [], checklist: [], order: -Date.now() };
      await api.create('tasks', rec); // API: POST /api/v1/tasks
      audit('Created', 'Task', id, rec.title);
      if (/^L-/.test(rec.related)) await addActivity(rec.related, { type: 'task', text: `Task ${id} created: ${rec.title}` });
      ui.closeDrawer(d);
      ui.toast(`${id} assigned to ${who(rec.assignee)} · due ${when(due)}.`, { type: 'success', title: 'Task created' });
      document.dispatchEvent(new CustomEvent('tcv:crm-created', { detail: { type: 'task', rec } }));
    });
  }

  /* ---------- shell ---------- */
  async function shell() {
    if (document.body.dataset.app !== 'crm' || !document.querySelector('.app')) return;
    await load();
    const s = me();
    const app = document.querySelector('.app');
    // mobile scrim
    const scrim = document.createElement('button');
    scrim.className = 'app-scrim';
    scrim.type = 'button';
    scrim.setAttribute('aria-label', 'Close navigation');
    scrim.addEventListener('click', () => app.classList.remove('is-nav-open'));
    app.appendChild(scrim);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') app.classList.remove('is-nav-open'); });
    // sidebar counts
    const [leads, tasks] = await Promise.all([list('leads'), list('tasks')]);
    const cnt = { leads: leads.filter((l) => l.stage === 'New').length, tasks: tasks.filter((t) => t.assignee === s.id && t.status !== 'Completed').length };
    Object.entries(cnt).forEach(([k, n]) => { const a = document.querySelector(`.sidebar__link[data-nav-link="${k}"]`); if (a && n) a.insertAdjacentHTML('beforeend', `<span class="badge badge--gold">${n}</span>`); });
    // quick add + role switch in topbar
    const acts = document.querySelector('.topbar__actions');
    acts.insertAdjacentHTML('afterbegin', `<div class="dropdown" data-dropdown><button class="btn btn--accent btn--sm" type="button" data-dropdown-toggle aria-label="Quick add">${I('plus')}<span class="hide-mobile">New</span></button><div class="dropdown__menu" role="menu">
      <button class="dropdown__item" role="menuitem" type="button" data-qa="lead" data-perm="leads">${I('inbox')}Lead</button>
      <button class="dropdown__item" role="menuitem" type="button" data-qa="task" data-perm="tasks">${I('list-todo')}Task</button>
      <a class="dropdown__item" role="menuitem" href="${paths.url('crm/customers.html?new=1')}" data-perm="customers">${I('user-plus')}Customer</a></div></div>`);
    const menu = acts.querySelector('[data-logout]')?.parentElement;
    if (menu) {
      const ROLES = [['admin@demo.24carat.in', 'Admin'], ['manager@demo.24carat.in', 'Manager'], ['sales@demo.24carat.in', 'Sales'], ['ops@demo.24carat.in', 'Operations']];
      menu.insertAdjacentHTML('afterbegin', `<div class="dropdown__label">Demo · switch role</div>${ROLES.map(([em, l]) => `<button class="dropdown__item" role="menuitem" type="button" data-switch="${em}" ${l.toLowerCase() === s.role ? 'aria-current="true"' : ''}>${I(l.toLowerCase() === s.role ? 'circle-check' : 'circle')}${l}</button>`).join('')}<hr class="dropdown__sep">`);
    }
    TCV.auth.applyPerms(acts);
    ui.bind(acts);
    acts.addEventListener('click', async (ev) => {
      const q = ev.target.closest('[data-qa]');
      if (q) return q.dataset.qa === 'lead' ? newLead() : newTask();
      const sw = ev.target.closest('[data-switch]');
      if (sw) {
        const r = await TCV.auth.login(sw.dataset.switch, 'Demo@123', 'crm');
        if (r.ok) { ui.toast(`Switched to ${r.user.name} (${r.user.role}).`, { type: 'success' }); setTimeout(() => (TCV.auth.can(document.body.dataset.perm || 'dashboard') ? location.reload() : TCV.go('crm/dashboard.html')), 500); }
      }
    });
    // notifications
    const bell = acts.querySelector('[data-notifications]');
    const overdue = tasks.filter((t) => t.assignee === s.id && t.status !== 'Completed' && t.due < 0);
    const today = tasks.filter((t) => t.assignee === s.id && t.status !== 'Completed' && t.due === 0);
    const fresh = leads.filter((l) => l.stage === 'New' && !l.assignedTo);
    const partnerPing = (TCV.store.get('crm_notifications', []) || []).filter((n) => n.unread !== false).slice(0, 8);
    const notes = [
      ...partnerPing.map((n) => ({ i: 'message-square', tone: 'info', t: n.title, d: n.body, h: n.href || 'crm/leads.html' })),
      ...overdue.map((t) => ({ i: 'alarm-clock', tone: 'danger', t: `Overdue: ${t.title}`, d: `Was due ${when(t.due)}`, h: `crm/task.html?id=${t.id}` })),
      ...today.map((t) => ({ i: 'list-todo', tone: 'warning', t: `Due today: ${t.title}`, d: t.priority + ' priority', h: `crm/task.html?id=${t.id}` })),
      ...fresh.slice(0, 4).map((l) => ({ i: 'inbox', tone: 'info', t: `New unassigned lead ${l.id}`, d: `${l.name} · ${l.destination} · ${l.source}`, h: `crm/lead.html?id=${l.id}` })),
    ];
    if (notes.length) bell.insertAdjacentHTML('beforeend', `<span class="count-badge">${notes.length}</span>`);
    bell.classList.add('icon-btn--count');
    bell.addEventListener('click', () => {
      const d = document.getElementById('drw-notif') || document.body.appendChild(Object.assign(document.createElement('aside'), { id: 'drw-notif', className: 'drawer' }));
      d.innerHTML = `<div class="drawer__head"><h2 class="h4 m-0">Notifications</h2><button class="icon-btn" type="button" data-x aria-label="Close">${I('x', '')}</button></div><div class="drawer__body"><ul class="notif-list" role="list">${notes.length ? notes.map((n) => `<li><a href="${paths.url(n.h)}"><span class="notif-list__ico notif-list__ico--${n.tone}">${I(n.i)}</span><span><strong>${e(n.t)}</strong><small>${e(n.d)}</small></span></a></li>`).join('') : `<li class="empty"><p>You’re all caught up.</p></li>`}</ul></div>`;
      d.querySelector('[data-x]').addEventListener('click', () => ui.closeDrawer(d));
      ui.openDrawer(d);
    });
    // global search
    const inp = document.querySelector('[data-global-search]');
    if (inp) {
      const box = document.createElement('div');
      box.className = 'gsearch';
      box.hidden = true;
      box.id = 'gsearch-results';
      box.setAttribute('role', 'listbox');
      inp.parentElement.appendChild(box);
      inp.setAttribute('aria-controls', box.id);
      inp.setAttribute('autocomplete', 'off');
      let all;
      inp.addEventListener('input', async () => {
        const q = inp.value.trim().toLowerCase();
        if (q.length < 2) { box.hidden = true; return; }
        all = all || await Promise.all(['leads', 'customers', 'bookings', 'tasks'].map(list));
        const [L, C, B, T] = all;
        const hit = (r, ks) => ks.some((k) => String(r[k] ?? '').toLowerCase().includes(q));
        const groups = [
          ['Leads', 'inbox', L.filter((r) => hit(r, ['id', 'name', 'phone', 'email', 'destination'])).map((r) => [r.id, r.name, `${r.destination} · ${r.stage}`, `crm/lead.html?id=${r.id}`])],
          ['Customers', 'user', C.filter((r) => hit(r, ['id', 'name', 'phone', 'email', 'city'])).map((r) => [r.id, r.name, r.city, `crm/customer.html?id=${r.id}`])],
          ['Bookings', 'ticket', B.filter((r) => hit(r, ['id', 'customer', 'title'])).map((r) => [r.id, r.customer, `${r.title} · ${r.status}`, TCV.auth.can('bookings') ? `crm/booking.html?id=${r.id}` : `crm/customer.html?id=${r.customerId}`])],
          ['Tasks', 'list-todo', T.filter((r) => hit(r, ['id', 'title', 'related'])).map((r) => [r.id, r.title, `${who(r.assignee)} · ${r.status}`, `crm/task.html?id=${r.id}`])],
        ].filter((g) => g[2].length);
        box.innerHTML = groups.length ? groups.map(([g, ic, rows]) => `<p class="gsearch__group">${g}</p>${rows.slice(0, 4).map(([id, t, sub, h]) => `<a class="gsearch__item" role="option" href="${paths.url(h)}">${I(ic)}<span><strong>${e(t)}</strong><small>${e(id)} · ${e(sub)}</small></span></a>`).join('')}`).join('') : `<p class="gsearch__empty">No matches for “${e(inp.value)}”.</p>`;
        box.hidden = false;
      });
      inp.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { box.hidden = true; inp.blur(); } if (ev.key === 'ArrowDown') { ev.preventDefault(); box.querySelector('a')?.focus(); } if (ev.key === 'Enter') box.querySelector('a')?.click(); });
      box.addEventListener('keydown', (ev) => { const items = [...box.querySelectorAll('a')]; const i = items.indexOf(document.activeElement); if (ev.key === 'ArrowDown') { ev.preventDefault(); items[i + 1]?.focus(); } if (ev.key === 'ArrowUp') { ev.preventDefault(); (items[i - 1] || inp).focus(); } if (ev.key === 'Escape') { box.hidden = true; inp.focus(); } });
      document.addEventListener('click', (ev) => { if (!ev.target.closest('.topbar__search')) box.hidden = true; });
      document.addEventListener('keydown', (ev) => { if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { ev.preventDefault(); inp.focus(); } });
    }
    const flash = store.get('flash');
    if (flash) { store.remove('flash'); ui.toast(flash, { type: 'success' }); }
    const denied = new URLSearchParams(location.search).get('denied');
    if (denied) ui.toast(`Your role (${s.role}) can’t open “${denied}”. Ask an admin for access.`, { type: 'warning', title: 'Access restricted' });
  }

  TCV.crm = { drawer, load, emp, who, ava, person, list, badge, prio, when, relDate, audit, addActivity, newLead, newTask, shell, me, I, DESTS, SOURCES, opts };
  TCV.ready(() => shell());
})(window.TCV);
