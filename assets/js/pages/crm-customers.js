/** Customers — KPIs, searchable / filterable table, bulk tag + export, add-customer drawer (?new=1). API: GET/POST /api/v1/customers */
TCV.ready(async ({ fmt, crm, api, ui, table, cards, motion }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const { employees } = await crm.load();
  const me = crm.me();
  let rows = [];
  const load = async () => {
    const [cs, bs] = await Promise.all([crm.list('customers'), crm.list('bookings')]);
    rows = cs.map((c) => { const b = bs.filter((x) => x.customerId === c.id); const ltv = Math.max(c.lifetimeValue || 0, b.filter((x) => x.status !== 'Cancelled').reduce((a, x) => a + x.amount, 0)); return { ...c, nBookings: Math.max(c.bookings || 0, b.length), ltv, created: crm.relDate(c), next: b.filter((x) => (x.travelOffset ?? -1) >= 0 && x.status !== 'Cancelled').sort((a, z) => a.travelOffset - z.travelOffset)[0], segment: (c.tags || [])[0] || 'New', ownerId: c.owner || '' }; });
  };
  await load();
  const kpis = () => cards.render($('[data-kpis]'), 'kpi', [
    { label: 'Customers', icon: 'users', value: rows.length, trend: `+${rows.filter((r) => r.created > fmt.toDate(-30)).length}`, trendLabel: 'in 30 days', tone: 'info' },
    { label: 'Repeat customers', icon: 'repeat', value: rows.filter((r) => r.nBookings > 1).length, trend: `${Math.round((rows.filter((r) => r.nBookings > 1).length / rows.length) * 100)}%`, trendLabel: 'of base', tone: 'success' },
    { label: 'Travelling in 30 days', icon: 'plane-takeoff', value: rows.filter((r) => r.next && r.next.travelOffset <= 30).length, trend: 'Ops', trendLabel: 'prep vouchers', tone: 'gold' },
    { label: 'Lifetime value', icon: 'indian-rupee', prefix: '₹', value: rows.reduce((a, r) => a + r.ltv, 0), trend: fmt.inr(Math.round(rows.reduce((a, r) => a + r.ltv, 0) / rows.length)), trendLabel: 'avg per customer' },
  ]).then(() => motion.refresh($('[data-kpis]')));
  await kpis();
  const tags = [...new Set(rows.flatMap((r) => r.tags || []))].sort();
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-seg">Segment</label><select class="select select--sm" id="f-seg" data-f-seg><option value="">All segments</option>${crm.opts(tags)}</select><label class="sr-only" for="f-own">Owner</label><select class="select select--sm" id="f-own" data-f-own><option value="">All owners</option>${crm.opts(employees.filter((x) => ['sales', 'manager'].includes(x.role)).map((x) => [x.id, x.name]))}</select><label class="sr-only" for="f-st">Status</label><select class="select select--sm" id="f-st" data-f-st><option value="">Any status</option><option>Active</option><option>Inactive</option></select>`;
  $('[data-bulk-actions]').innerHTML = `<button class="btn btn--glass btn--sm" type="button" data-b-tag>${I('tags')} Add tag</button><button class="btn btn--glass btn--sm" type="button" data-b-mail>${I('mail')} Email (demo)</button>`;
  const cols = [
    { key: 'name', label: 'Customer', sort: true, render: (c) => `<span class="cell-user"><span class="avatar avatar--sm">${fmt.initials(c.name)}</span><span><a class="cell-strong" href="customer.html?id=${c.id}">${e(c.name)}</a><br><small class="text-muted">${c.id} · ${e(c.email || '')}</small></span></span>` },
    { key: 'city', label: 'City', sort: true },
    { key: 'nBookings', label: 'Bookings', sort: true, className: 'cell-num' },
    { key: 'ltv', label: 'Lifetime value', sort: true, className: 'cell-num', render: (c) => fmt.inr(c.ltv) },
    { key: 'next', label: 'Next trip', render: (c) => (c.next ? `${e(c.next.title)}<br><small class="text-muted">${fmt.date(c.next.travelOffset, { short: true })}</small>` : '<span class="text-muted">—</span>') },
    { key: 'segment', label: 'Tags', render: (c) => (c.tags || []).map((t) => `<span class="badge">${e(t)}</span>`).join(' ') },
    { key: 'ownerId', label: 'Owner', sort: true, render: (c) => crm.person(c.owner) },
    { key: 'status', label: 'Status', sort: true, render: (c) => crm.badge(c.status || 'Active') },
  ];
  const filtered = () => { const sg = $('[data-f-seg]').value, ow = $('[data-f-own]').value, st = $('[data-f-st]').value; return rows.filter((r) => (!sg || (r.tags || []).includes(sg)) && (!ow || r.owner === ow) && (!st || (r.status || 'Active') === st)); };
  const t = table($('[data-table]'), { rows, columns: cols, perPage: 12, searchKeys: ['id', 'name', 'email', 'phone', 'city'] });
  ['[data-f-seg]', '[data-f-own]', '[data-f-st]'].forEach((s) => $(s).addEventListener('change', () => t.setRows(filtered())));
  $('[data-table-body]').addEventListener('click', (ev) => { const tr = ev.target.closest('tr[data-id]'); if (tr && !ev.target.closest('a,input,label,button')) location.href = `customer.html?id=${tr.dataset.id}`; });
  $('[data-b-mail]').addEventListener('click', () => { ui.toast(`Email queued for ${t.selected().length} customers (demo).`, { type: 'success' }); t.clearSelection(); });
  $('[data-b-tag]').addEventListener('click', async () => {
    const m = ui.modal({ title: 'Add tag to selected', size: 'sm', body: `<form class="stack" data-tg><label class="field__label" for="tg-x">Tag</label><input class="input" id="tg-x" name="t" list="tg-list" required placeholder="e.g. Diwali 2027 campaign"><datalist id="tg-list">${tags.map((x) => `<option value="${e(x)}">`).join('')}</datalist><button class="btn btn--primary" type="submit">Apply</button></form>` });
    m.querySelector('[data-tg]').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const tag = ev.target.t.value.trim();
      if (!tag) return;
      for (const id of t.selected()) { const c = rows.find((r) => r.id === id); await api.update('customers', id, { tags: [...new Set([...(c.tags || []), tag])] }); }
      crm.audit('Tagged', 'Customer', t.selected().join(', '), tag);
      ui.closeModal(m);
      ui.toast(`Tag “${tag}” added to ${t.selected().length} customers.`, { type: 'success' });
      t.clearSelection();
      await load();
      t.setRows(filtered());
    });
  });
  function addDrawer() {
    let d = document.getElementById('drw-cust');
    d?.remove();
    d = document.createElement('aside');
    d.className = 'drawer';
    d.id = 'drw-cust';
    d.setAttribute('aria-labelledby', 'drw-cust-t');
    d.innerHTML = `<form class="drawer__form" data-validate novalidate><div class="drawer__head"><h2 class="h4 m-0" id="drw-cust-t">Add customer</h2><button class="icon-btn" type="button" data-x aria-label="Close">${I('x', '')}</button></div><div class="drawer__body"><div class="form-grid">
      <div class="field span-all"><label class="field__label" for="nc-n">Full name *</label><input class="input" id="nc-n" name="name" required></div>
      <div class="field"><label class="field__label" for="nc-p">Mobile *</label><input class="input" id="nc-p" name="phone" type="tel" required></div>
      <div class="field"><label class="field__label" for="nc-e">Email *</label><input class="input" id="nc-e" name="email" type="email" required></div>
      <div class="field"><label class="field__label" for="nc-c">City</label><input class="input" id="nc-c" name="city"></div>
      <div class="field"><label class="field__label" for="nc-s">Source</label><select class="select" id="nc-s" name="source">${crm.opts(['Walk-in', 'Phone call', 'Referral', 'Website', 'Corporate'])}</select></div>
      <div class="field span-all"><label class="field__label" for="nc-t">Tags</label><input class="input" id="nc-t" name="tags" placeholder="Family, Honeymoon"></div>
      <label class="check span-all"><input type="checkbox" name="invite" checked> Email an invite to set a website password</label></div></div>
      <div class="drawer__foot"><button class="btn btn--ghost" type="button" data-x>Cancel</button><button class="btn btn--accent" type="submit">Create customer</button></div></form>`;
    document.body.appendChild(d);
    ui.bind(d);
    d.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => ui.closeDrawer(d)));
    ui.openDrawer(d);
    d.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      if (rows.some((r) => r.email === data.email.trim().toLowerCase())) { ui.toast('A customer with this email already exists.', { type: 'error' }); return; }
      const id = api.nextId('C-', 5570);
      await api.create('customers', { id, name: data.name.trim(), email: data.email.trim().toLowerCase(), phone: data.phone, city: data.city, source: data.source, tags: data.tags ? data.tags.split(',').map((x) => x.trim()).filter(Boolean) : ['New'], createdAt: new Date().toISOString(), bookings: 0, lifetimeValue: 0, walletBalance: 0, owner: me.id, status: 'Active', notes: [] }); // API: POST /api/v1/customers
      crm.audit('Created', 'Customer', id, data.name);
      ui.closeDrawer(d);
      ui.toast(`${id} · ${data.name} created${data.invite ? ' · invite sent (demo)' : ''}.`, { type: 'success', title: 'Customer added' });
      await load(); t.setRows(filtered()); kpis();
    });
  }
  $('[data-new-cust]').addEventListener('click', addDrawer);
  if (new URLSearchParams(location.search).get('new')) addDrawer();
});
