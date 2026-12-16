/** Custom packages — status strip (Requested → Expired), requests + quotes table with filters, bulk assign. API: GET /api/v1/admin/custom-packages */
TCV.ready(async ({ fmt, crm, api, ui, table }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const ST = ['Requested', 'In review', 'Quoted', 'Accepted', 'Booked', 'Rejected', 'Expired'];
  const dests = await crm.list('destinations');
  const dn = (s) => dests.find((d) => d.slug === s)?.name || s;
  const params = new URLSearchParams(location.search);
  let status = params.get('status') || '';
  let rows = [];
  const load = async () => {
    rows = (await crm.list('custompackages')).map((c) => {
      const nights = Object.values(c.nights || {}).reduce((a, n) => a + +n, 0);
      const age = c.createdAt ? Math.round((Date.now() - new Date(c.createdAt)) / 864e5) : -(c.createdOffset || 0);
      const exp = c.status === 'Quoted' && c.quote && c.quote.validOffset < 0;
      return { ...c, status: exp ? 'Expired' : c.status, nights, age, names: c.destinations.map(dn).join(' + '), pax: c.adults + (c.children || 0), start: fmt.toDate(c.travelOffset ?? 30), amount: c.quote?.total || c.quoteAmount || 0, margin: c.quote?.marginPct ?? null };
    });
  };
  await load();
  const strip = () => { $('[data-stage-strip]').innerHTML = ST.map((s) => { const r = rows.filter((x) => x.status === s); return `<button class="stage-tile ${status === s ? 'is-active' : ''}" type="button" data-stage="${s}" aria-pressed="${status === s}"><span class="stage-tile__label">${s}</span><strong>${r.length}</strong><small>${r.length && ['Quoted', 'Accepted', 'Booked'].includes(s) ? fmt.inrShort(r.reduce((a, x) => a + x.amount, 0)) : s === 'Requested' && r.length ? `${r.filter((x) => !x.assignedTo).length} unassigned` : '&nbsp;'}</small></button>`; }).join(''); };
  await crm.load();
  const emps = (await crm.list('employees')).filter((x) => ['sales', 'manager', 'admin'].includes(x.role));
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-o">Consultant</label><select class="select select--sm" id="f-o" data-fo><option value="">All consultants</option><option value="none">Unassigned</option>${crm.opts(emps.map((x) => [x.id, x.name]))}</select><label class="sr-only" for="f-s">Source</label><select class="select select--sm" id="f-s" data-fs><option value="">All sources</option>${crm.opts([...new Set(rows.map((r) => r.source))])}</select>`;
  $('[data-bulk-actions]').innerHTML = `<label class="sr-only" for="b-a">Assign to</label><select class="select select--sm" id="b-a" data-bulk-assign><option value="">Assign to…</option>${crm.opts(emps.map((x) => [x.id, x.name]))}</select>`;
  const filt = () => { const o = $('[data-fo]').value, s = $('[data-fs]').value; return rows.filter((r) => (!status || r.status === status) && (!o || (o === 'none' ? !r.assignedTo : r.assignedTo === o)) && (!s || r.source === s)); };
  const t = table($('[data-table]'), {
    rows: filt(), perPage: 10, searchKeys: ['id', 'customer', 'names', 'phone'],
    columns: [
      { key: 'id', label: 'Request', sort: true, render: (c) => `<a class="cell-strong" href="custom-package.html?id=${c.id}">${c.id}</a><br><small class="text-muted">${fmt.ago(fmt.toDate(-c.age))}</small>` },
      { key: 'customer', label: 'Customer', sort: true, render: (c) => `${c.customerId ? `<a href="customer.html?id=${c.customerId}">${e(c.customer)}</a>` : e(c.customer)}<br><small class="text-muted">${e(c.source)}</small>` },
      { key: 'names', label: 'Trip', sort: true, render: (c) => `${e(c.names)}<br><small class="text-muted">${c.nights}N · ${fmt.plural(c.pax, 'pax', 'pax')} · ${fmt.date(c.start, { short: true })}</small>` },
      { key: 'budget', label: 'Budget', sort: true, className: 'cell-num', render: (c) => (c.budget ? fmt.inr(c.budget) : '—') },
      { key: 'amount', label: 'Quote', sort: true, className: 'cell-num', render: (c) => (c.amount ? `${fmt.inr(c.amount)}${c.budget ? `<br><small class="${c.amount > c.budget * 1.1 ? 'text-danger' : 'text-muted'}">${c.amount > c.budget ? '+' : ''}${Math.round((c.amount / c.budget - 1) * 100)}% vs budget</small>` : ''}` : '<span class="text-muted">Not quoted</span>') },
      { key: 'assignedTo', label: 'Consultant', sort: true, render: (c) => (c.assignedTo ? crm.person(c.assignedTo) : '<span class="badge badge--warning">Unassigned</span>') },
      { key: 'status', label: 'Status', sort: true, render: (c) => crm.badge(c.status) },
      { key: 'x', label: '<span class="sr-only">Actions</span>', render: (c) => `<div class="cluster cluster--nowrap"><a class="btn btn--outline btn--sm" href="custom-package.html?id=${c.id}">Review</a>${['Requested', 'In review'].includes(c.status) ? `<a class="btn btn--accent btn--sm" href="custom-package-builder.html?id=${c.id}">Quote</a>` : ''}</div>` },
    ],
  });
  const refresh = async () => { await load(); strip(); t.setRows(filt()); };
  strip();
  $('[data-stage-strip]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-stage]'); if (!b) return; status = status === b.dataset.stage ? '' : b.dataset.stage; history.replaceState(null, '', status ? `?status=${encodeURIComponent(status)}` : location.pathname); strip(); t.setRows(filt()); });
  ['[data-fo]', '[data-fs]'].forEach((s) => $(s).addEventListener('change', () => t.setRows(filt())));
  $('[data-bulk-assign]').addEventListener('change', async (ev) => {
    const to = ev.target.value;
    if (!to) return;
    const ids = t.selected();
    for (const id of ids) { const r = rows.find((x) => x.id === id); await api.update('custompackages', id, { assignedTo: to, ...(r.status === 'Requested' ? { status: 'In review' } : {}) }); }
    crm.audit('Assigned', 'Custom package', ids.join(', '), crm.emp(to)?.name);
    ui.toast(`${ids.length} request${ids.length > 1 ? 's' : ''} assigned to ${crm.emp(to)?.name}. New requests moved to In review.`, { type: 'success' });
    ev.target.value = '';
    t.clearSelection();
    refresh();
  });
});
