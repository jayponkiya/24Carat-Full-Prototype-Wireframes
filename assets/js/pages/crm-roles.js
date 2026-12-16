/**
 * Roles & permissions — module × role toggle grid. Saved to `role_perms` (read by router-guard → sidebar,
 * page guards, quick-add). Admin keeps every module; Dashboard can't be removed from any role (landing page).
 * Shows who holds each role, a change summary before saving, and "Restore defaults".
 * API: GET/PUT /api/v1/admin/roles/:key/permissions
 */
TCV.ready(async ({ fmt, crm, api, ui, auth, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const { modules, roles } = (await api.get('roles', {}, { delay: false })).data;
  const emps = await crm.list('employees');
  const GROUPS = [['Sales', ['dashboard', 'tasks', 'leads', 'customers', 'custom_packages']], ['Catalogue', ['packages', 'destinations', 'tags', 'vehicles', 'pricing']], ['Operations & money', ['bookings', 'documents', 'wallet', 'partners']], ['Admin', ['content', 'reports', 'employees', 'roles', 'settings', 'audit']]];
  const LOCK = (r, m) => r === 'admin' || m === 'dashboard';
  const saved = () => ({ ...auth.DEFAULT_PERMS, ...(store.get('role_perms') || {}) });
  let draft = structuredClone(saved());
  const diff = () => roles.flatMap((r) => modules.filter((m) => draft[r.key].includes(m.key) !== saved()[r.key].includes(m.key)).map((m) => ({ role: r.label, module: m.label, on: draft[r.key].includes(m.key) })));
  const label = (k) => modules.find((m) => m.key === k)?.label || k;

  function render() {
    const changes = diff();
    $('[data-save]').disabled = !changes.length;
    $('[data-save]').innerHTML = `${I('check')} Save changes${changes.length ? ` (${changes.length})` : ''}`;
    $('[data-root]').innerHTML = `<div class="role-cards">${roles.map((r) => { const people = emps.filter((x) => x.role === r.key); return `<article class="role-card"><div class="cluster" style="justify-content:space-between"><h2 class="h6 m-0">${e(r.label)}</h2><span class="badge">${draft[r.key].length}/${modules.length} modules</span></div><p class="text-sm text-muted m-0">${e(r.description)}</p><div class="avatar-stack">${people.slice(0, 5).map((p) => `<img class="avatar avatar--sm" src="../${p.avatar}" alt="${e(p.name)}" title="${e(p.name)}" width="32" height="32" loading="lazy">`).join('')}<span class="text-sm text-muted">${people.length} ${people.length === 1 ? 'person' : 'people'}</span></div></article>`; }).join('')}</div>
      ${changes.length ? `<p class="alert alert--warning text-sm" role="status">${I('triangle-alert')} ${changes.length} unsaved change${changes.length > 1 ? 's' : ''}: ${changes.slice(0, 4).map((c) => `${c.role} ${c.on ? '+' : '−'} ${c.module}`).join(', ')}${changes.length > 4 ? '…' : ''}</p>` : ''}
      <div class="card-box"><div class="table-wrap"><table class="table perm-table"><caption class="sr-only">Module access by role</caption>
        <thead><tr><th scope="col">Module</th>${roles.map((r) => `<th scope="col" class="cell-c">${e(r.label)}</th>`).join('')}</tr></thead>
        <tbody>${GROUPS.map(([g, keys]) => `<tr class="perm-table__group"><th scope="rowgroup" colspan="${roles.length + 1}">${g}</th></tr>${keys.map((k) => `<tr><th scope="row">${e(label(k))}</th>${roles.map((r) => { const on = draft[r.key].includes(k); const ch = on !== saved()[r.key].includes(k); return `<td class="cell-c ${ch ? 'is-changed' : ''}"><label class="switch switch--sm" title="${LOCK(r.key, k) ? (r.key === 'admin' ? 'Admin always has full access' : 'Everyone needs the dashboard') : ''}"><input type="checkbox" aria-label="${e(r.label)} can open ${e(label(k))}" data-r="${r.key}" data-m="${k}" ${on ? 'checked' : ''} ${LOCK(r.key, k) ? 'disabled' : ''}></label></td>`; }).join('')}</tr>`).join('')}`).join('')}</tbody></table></div>
      <p class="text-xs text-muted m-0 mt-3">${I('info')} Access is per module. Inside a module, some actions are limited further (e.g. only Admin and Manager can publish packages, approve partners or change credit limits).</p></div>`;
  }
  $('[data-root]').addEventListener('change', (ev) => {
    const c = ev.target.closest('[data-r]');
    if (!c) return;
    const set = new Set(draft[c.dataset.r]);
    c.checked ? set.add(c.dataset.m) : set.delete(c.dataset.m);
    draft[c.dataset.r] = modules.map((m) => m.key).filter((k) => set.has(k));
    render();
    $(`[data-r="${c.dataset.r}"][data-m="${c.dataset.m}"]`)?.focus();
  });
  $('[data-save]').addEventListener('click', async () => {
    const changes = diff();
    const risky = changes.filter((c) => c.on && ['wallet', 'settings', 'roles', 'employees'].includes(modules.find((m) => m.label === c.module)?.key));
    if (!(await ui.confirm({ title: `Save ${changes.length} permission change${changes.length > 1 ? 's' : ''}?`, message: `${risky.length ? `Heads-up: you are granting sensitive access (${risky.map((r) => `${r.role} → ${r.module}`).join(', ')}). ` : ''}People with these roles see the change on their next page load.`, confirmText: 'Save' }))) return;
    store.set('role_perms', draft);
    changes.forEach((c) => crm.audit(c.on ? 'Permission granted' : 'Permission removed', 'Role', c.role, c.module));
    auth.applyPerms();
    render();
    ui.toast('Permissions saved — the sidebar updates for each role.', { type: 'success' });
  });
  $('[data-reset]').addEventListener('click', async () => {
    if (!(await ui.confirm({ title: 'Restore default permissions?', message: 'All roles go back to the standard access matrix.', confirmText: 'Restore', danger: true }))) return;
    store.remove('role_perms');
    draft = structuredClone(auth.DEFAULT_PERMS);
    crm.audit('Restored default permissions', 'Role', 'all', '');
    auth.applyPerms();
    render();
    ui.toast('Default permissions restored.');
  });
  window.addEventListener('beforeunload', (ev) => { if (diff().length) { ev.preventDefault(); ev.returnValue = ''; } });
  render();
});
