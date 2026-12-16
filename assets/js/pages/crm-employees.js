/**
 * Employees — KPIs, table (role, office, workload, target progress, status), add / edit drawer, deactivate,
 * reset password (demo), role change (only roles from the Roles matrix). Deactivated staff can't log in.
 * API: GET/POST /api/v1/admin/employees · PATCH /api/v1/admin/employees/:id
 */
TCV.ready(async ({ fmt, crm, api, ui, table, cards, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const me = crm.me();
  const canEdit = ['admin', 'manager'].includes(me.role);
  const roles = (await api.get('roles', {}, { delay: false })).data.roles;
  const ROLE = Object.fromEntries(roles.map((r) => [r.key, r.label]));
  const OFFICES = ['Ahmedabad HQ', 'Mumbai', 'Delhi NCR', 'Bengaluru', 'Remote'];
  let rows = [];
  const load = async () => {
    const [emps, leads, tasks, bookings] = await Promise.all([crm.list('employees'), crm.list('leads'), crm.list('tasks'), crm.list('bookings')]);
    rows = emps.map((x) => {
      const won = bookings.filter((b) => b.owner === x.id && b.status !== 'Cancelled' && Math.round((crm.relDate(b) - fmt.toDate(0)) / 864e5) >= -90).reduce((a, b) => a + (b.amount || 0), 0);
      return { ...x, roleLabel: ROLE[x.role] || x.role, openLeads: leads.filter((l) => l.assignedTo === x.id && !['Won', 'Lost'].includes(l.stage)).length, openTasks: tasks.filter((t) => t.assignee === x.id && t.status !== 'Completed').length, overdue: tasks.filter((t) => t.assignee === x.id && t.status !== 'Completed' && (t.due ?? 0) < 0).length, won, tgt: x.target ? Math.min(100, Math.round((won / (x.target / 4)) * 100)) : null };
    });
  };
  await load();
  const kpis = () => cards.render($('[data-kpis]'), 'kpi', [
    { label: 'Team members', icon: 'users', value: rows.length, trend: `${rows.filter((r) => r.status === 'Active').length}`, trendLabel: 'active', tone: 'info' },
    { label: 'Sales consultants', icon: 'target', value: rows.filter((r) => r.role === 'sales').length, tone: 'gold' },
    { label: 'Open tasks', icon: 'check-square', value: rows.reduce((a, r) => a + r.openTasks, 0), trend: `${rows.reduce((a, r) => a + r.overdue, 0)}`, trendLabel: 'overdue', tone: 'warning' },
    { label: 'Quarter sales target', icon: 'indian-rupee', prefix: '₹', value: Math.round(rows.reduce((a, r) => a + (r.target || 0), 0) / 4), tone: 'success' },
  ]);
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-r">Role</label><select class="select select--sm" id="f-r" data-fr><option value="">All roles</option>${crm.opts(roles.map((r) => [r.key, r.label]))}</select><label class="sr-only" for="f-o">Office</label><select class="select select--sm" id="f-o" data-fo><option value="">All offices</option>${crm.opts(OFFICES)}</select><label class="sr-only" for="f-s">Status</label><select class="select select--sm" id="f-s" data-fs><option value="">Any status</option>${crm.opts(['Active', 'On leave', 'Inactive'])}</select>`;
  $('[data-bulk-actions]').innerHTML = canEdit ? `<button class="btn btn--outline btn--sm" type="button" data-bulk-office>${I('building-2')} Move office</button>` : '';
  const filt = () => rows.filter((r) => (!$('[data-fr]').value || r.role === $('[data-fr]').value) && (!$('[data-fo]').value || r.office === $('[data-fo]').value) && (!$('[data-fs]').value || r.status === $('[data-fs]').value));
  const t = table($('[data-table]'), {
    rows: filt(), perPage: 12, searchKeys: ['name', 'email', 'title', 'office', 'id'],
    columns: [
      { key: 'name', label: 'Employee', sort: true, render: (r) => `<span class="cell-user"><img class="avatar avatar--sm" src="${paths.url(r.avatar || 'assets/images/avatars/avatar-m-06-160.webp')}" alt="" width="32" height="32" loading="lazy"><span><strong>${e(r.name)}</strong>${r.id === me.id ? ' <span class="badge">You</span>' : ''}<br><small class="text-muted">${e(r.title)}</small></span></span>` },
      { key: 'roleLabel', label: 'Role', sort: true, render: (r) => `<span class="badge badge--${{ admin: 'navy', manager: 'gold', sales: 'info', operations: 'success' }[r.role] || ''}">${e(r.roleLabel)}</span>` },
      { key: 'office', label: 'Office', sort: true },
      { key: 'email', label: 'Contact', render: (r) => `<a class="link text-sm" href="mailto:${e(r.email)}">${e(r.email)}</a><br><small class="text-muted">${e(r.phone || '')}</small>` },
      { key: 'openTasks', label: 'Workload', sort: true, render: (r) => `${r.openLeads} leads · ${r.openTasks} tasks${r.overdue ? `<br><small class="text-danger">${r.overdue} overdue</small>` : ''}` },
      { key: 'tgt', label: 'Quarter target', sort: true, render: (r) => (r.tgt == null ? '<span class="text-muted">—</span>' : `${fmt.inrShort(r.won)} / ${fmt.inrShort(r.target / 4)}<div class="credit-meter ${r.tgt >= 100 ? '' : r.tgt >= 60 ? 'is-high' : 'is-over'}"><span style="width:${r.tgt}%"></span></div>`) },
      { key: 'status', label: 'Status', sort: true, render: (r) => crm.badge(r.status) },
      { key: 'x', label: '<span class="sr-only">Actions</span>', render: (r) => (canEdit ? `<div class="cluster cluster--nowrap"><button class="icon-btn" type="button" data-edit="${r.id}" aria-label="Edit ${e(r.name)}">${I('pencil')}</button><button class="icon-btn" type="button" data-reset="${r.id}" aria-label="Send password reset to ${e(r.name)}">${I('key-round')}</button></div>` : '') },
    ],
  });
  ['[data-fr]', '[data-fo]', '[data-fs]'].forEach((s) => $(s).addEventListener('change', () => t.setRows(filt())));
  const refresh = async () => { await load(); kpis(); t.setRows(filt()); };

  function form(id) {
    const x = rows.find((r) => r.id === id) || { role: 'sales', office: 'Ahmedabad HQ', status: 'Active', target: 1000000 };
    const self = id === me.id;
    const dr = crm.drawer('emp-drawer', id ? `Edit ${x.name}` : 'Add employee', `<div class="field"><label class="field__label" for="em-n">Full name *</label><input class="input" id="em-n" name="name" required minlength="3" value="${e(x.name || '')}"></div>
      <div class="field"><label class="field__label" for="em-t">Job title *</label><input class="input" id="em-t" name="title" required value="${e(x.title || '')}" placeholder="e.g. Travel Consultant — International"></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="em-e">Work email *</label><input class="input" id="em-e" name="email" type="email" required pattern=".+@24caratvacations\\.com" data-msg="Use a @24caratvacations.com address." value="${e(x.email || '')}" ${id ? 'readonly' : ''}></div><div class="field"><label class="field__label" for="em-p">Mobile *</label><input class="input" id="em-p" name="phone" required pattern="\\+91 ?[6-9]\\d{4} ?\\d{5}" data-msg="Format: +91 98XXX XXXXX" value="${e(x.phone || '+91 ')}"></div></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="em-r">Role *</label><select class="select" id="em-r" name="role" ${self ? 'disabled' : ''}>${crm.opts(roles.filter((r) => me.role === 'admin' || r.key !== 'admin').map((r) => [r.key, r.label]), x.role)}</select>${self ? '<small class="field__hint">You can’t change your own role.</small>' : ''}</div><div class="field"><label class="field__label" for="em-o">Office *</label><select class="select" id="em-o" name="office">${crm.opts(OFFICES, x.office)}</select></div></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="em-g">Annual sales target (₹)</label><input class="input" id="em-g" name="target" type="number" min="0" step="100000" value="${x.target || 0}"><small class="field__hint">Sales roles only</small></div><div class="field"><label class="field__label" for="em-s">Status</label><select class="select" id="em-s" name="status" ${self ? 'disabled' : ''}>${crm.opts(['Active', 'On leave', 'Inactive'], x.status)}</select></div></div>
      ${id ? '' : '<label class="check"><input type="checkbox" name="invite" checked> Email a CRM invite with a set-password link</label>'}`, id ? 'Save changes' : 'Add employee');
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const rec = { name: data.name.trim(), title: data.title.trim(), phone: data.phone.trim(), office: data.office, target: data.role === 'sales' || (self && x.role === 'sales') ? +data.target || 0 : 0, ...(self ? {} : { role: data.role, status: data.status }) };
      if (id) {
        if (!self && x.status !== 'Inactive' && data.status === 'Inactive') { const open = x.openLeads + x.openTasks; if (open && !(await ui.confirm({ title: `Deactivate ${x.name}?`, message: `${x.openLeads} open leads and ${x.openTasks} tasks stay assigned to them — reassign from Leads and Tasks. They can no longer log in.`, confirmText: 'Deactivate', danger: true }))) return; }
        await api.update('employees', id, rec);
        const u = (await crm.list('users')).find((y) => y.id === id);
        if (u && !self) await api.update('users', id, { role: rec.role, status: rec.status === 'Inactive' ? 'suspended' : 'active' });
        crm.audit(x.role !== rec.role && !self ? `Role changed to ${ROLE[rec.role]}` : 'Updated employee', 'Employee', id, rec.name);
        ui.toast(`${rec.name} updated.`, { type: 'success' });
      } else {
        if (rows.some((r) => r.email.toLowerCase() === data.email.toLowerCase())) { ui.toast('An employee with this email already exists.', { type: 'error' }); return; }
        const nid = api.nextId('U-', 13);
        const av = `assets/images/avatars/avatar-${rows.length % 2 ? 'f' : 'm'}-06-160.webp`;
        await api.create('employees', { id: nid, ...rec, email: data.email.trim().toLowerCase(), avatar: av, joinedOffset: 0 });
        crm.audit('Added employee', 'Employee', nid, `${rec.name} · ${ROLE[rec.role]}`);
        ui.toast(data.invite ? `${rec.name} added. Invite sent to ${data.email}.` : `${rec.name} added.`, { type: 'success' });
      }
      ui.closeDrawer(dr);
      refresh();
    });
  }
  document.querySelector('main').addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.matches('[data-add]')) { if (!canEdit) return ui.toast('Only managers and admins can add employees.', { type: 'error' }); form(null); }
    else if (b.dataset.edit) form(b.dataset.edit);
    else if (b.dataset.reset) { const x = rows.find((r) => r.id === b.dataset.reset); if (await ui.confirm({ title: `Reset password for ${x.name}?`, message: `A reset link valid for 30 minutes goes to ${x.email}. Their current sessions are signed out.`, confirmText: 'Send link' })) { crm.audit('Password reset sent', 'Employee', x.id, x.email); ui.toast(`Reset link sent to ${x.email}.`, { type: 'success' }); } }
    else if (b.matches('[data-bulk-office]')) {
      const sel = t.selected();
      const m = ui.modal({ title: `Move ${sel.length} employee${sel.length > 1 ? 's' : ''}`, body: `<form class="stack" data-mv novalidate><div class="field"><label class="field__label" for="mv-o">New office</label><select class="select" id="mv-o" name="o">${crm.opts(OFFICES)}</select></div><button class="btn btn--accent btn--block" type="submit">Move</button></form>` });
      m.querySelector('[data-mv]').addEventListener('submit', async (e2) => { e2.preventDefault(); for (const sid of sel) await api.update('employees', sid, { office: e2.target.o.value }); crm.audit('Moved office', 'Employee', sel.join(', '), e2.target.o.value); ui.closeModal(m); t.clearSelection(); ui.toast(`Moved to ${e2.target.o.value}.`, { type: 'success' }); refresh(); });
    }
  });
  if (!canEdit) $('[data-add]').hidden = true;
  kpis();
});
