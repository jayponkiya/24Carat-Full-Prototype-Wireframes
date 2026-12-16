/** Packages — status tabs (All / Published / Draft / Archived), table with search, filters, bulk publish/unpublish, duplicate. API: GET /api/v1/admin/packages */
TCV.ready(async ({ fmt, crm, api, ui, table }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const tags = await crm.list('tags');
  let rows = [];
  let status = '';
  const load = async () => { rows = (await crm.list('packages')).map((p) => ({ ...p, deps: (p.departures || []).length, seatsLeft: (p.departures || []).reduce((a, d) => a + (d.seatsLeft || 0), 0), updated: p.updatedAt ? new Date(p.updatedAt) : fmt.toDate(-((p.id.charCodeAt(7) || 3) % 40)) })); };
  await load();
  const tabs = () => { const c = (s) => rows.filter((r) => !s || r.status === s).length; $('[data-stabs]').innerHTML = [['', 'All'], ['published', 'Published'], ['draft', 'Draft'], ['archived', 'Archived']].map(([k, l]) => `<button class="tabs__tab" role="tab" type="button" aria-selected="${status === k}" data-s="${k}">${l} <span class="tabs__count">${c(k)}</span></button>`).join(''); };
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-d">Destination</label><select class="select select--sm" id="f-d" data-fd><option value="">All destinations</option>${crm.opts([...new Set(rows.map((r) => r.destination))].sort())}</select><label class="sr-only" for="f-t">Tag</label><select class="select select--sm" id="f-t" data-ft><option value="">All tags</option>${crm.opts(tags.map((t) => [t.code, t.name]))}</select><label class="sr-only" for="f-y">Type</label><select class="select select--sm" id="f-y" data-fy><option value="">Domestic + international</option><option value="domestic">Domestic</option><option value="international">International</option></select>`;
  const canPublish = ['admin', 'manager'].includes(crm.me().role);
  $('[data-bulk-actions]').innerHTML = !canPublish ? '<span class="text-sm">Ask a manager to publish or archive.</span>' : `<button class="btn btn--glass btn--sm" type="button" data-bp="published">${I('rocket')} Publish</button><button class="btn btn--glass btn--sm" type="button" data-bp="draft">${I('eye-off')} Unpublish</button><button class="btn btn--glass btn--sm" type="button" data-bp="archived">${I('archive')} Archive</button>`;
  const filt = () => { const d = $('[data-fd]').value, t = $('[data-ft]').value, y = $('[data-fy]').value; return rows.filter((r) => (!status || r.status === status) && (!d || r.destination === d) && (!t || (r.tags || []).includes(t)) && (!y || r.type === y)); };
  const cols = [
    { key: 'title', label: 'Package', sort: true, render: (p) => `<span class="cell-user"><img class="thumb" src="${TCV.paths.url(p.image + '-400.webp')}" width="64" height="48" alt="" loading="lazy"><span><a class="cell-strong" href="package-edit.html?id=${p.id}">${e(p.title)}</a><br><small class="text-muted">${p.id} · ${e(p.destination)}</small></span></span>` },
    { key: 'nights', label: 'Duration', sort: true, render: (p) => `${p.nights}N/${p.days}D` },
    { key: 'tags', label: 'Tags', render: (p) => (p.tags || []).map((t) => `<span class="badge ${t === 'FD' ? 'badge--gold' : ''}">${e(t)}</span>`).join(' ') },
    { key: 'priceFrom', label: 'B2C from', sort: true, className: 'cell-num', render: (p) => fmt.inr(p.priceFrom) },
    { key: 'b2bPrice', label: 'Agent', sort: true, className: 'cell-num', render: (p) => fmt.inr(p.b2bPrice || Math.round(p.priceFrom * 0.92)) },
    { key: 'deps', label: 'Departures', sort: true, render: (p) => (p.deps ? `${p.deps} · ${p.seatsLeft} seats left` : '<span class="text-muted">On request</span>') },
    { key: 'status', label: 'Status', sort: true, render: (p) => `<span class="badge badge--dot ${p.status === 'published' ? 'badge--success' : p.status === 'draft' ? 'badge--warning' : ''}">${e(p.status[0].toUpperCase() + p.status.slice(1))}</span>` },
    { key: 'updated', label: 'Updated', sort: true, render: (p) => fmt.ago(p.updated) },
    { key: 'id', label: '<span class="sr-only">Actions</span>', render: (p) => `<div class="cluster cluster--nowrap"><a class="icon-btn" href="package-edit.html?id=${p.id}" aria-label="Edit ${e(p.title)}">${I('pencil')}</a><button class="icon-btn" type="button" data-dup="${p.id}" aria-label="Duplicate ${e(p.title)}">${I('copy')}</button>${p.status === 'published' ? `<a class="icon-btn" href="../b2c/package.html?id=${p.slug}" target="_blank" rel="noopener" aria-label="View on website">${I('external-link')}</a>` : ''}</div>` },
  ];
  const t = table($('[data-table]'), { rows: filt(), columns: cols, perPage: 10, searchKeys: ['id', 'title', 'destination', 'cities'] });
  const refresh = async () => { await load(); tabs(); t.setRows(filt()); };
  tabs();
  $('[data-stabs]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-s]'); if (!b) return; status = b.dataset.s; tabs(); t.setRows(filt()); });
  ['[data-fd]', '[data-ft]', '[data-fy]'].forEach((s) => $(s).addEventListener('change', () => t.setRows(filt())));
  $('[data-bulk-actions]').addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-bp]');
    if (!b) return;
    const ids = t.selected();
    for (const id of ids) await api.update('packages', id, { status: b.dataset.bp, updatedAt: new Date().toISOString() });
    crm.audit('Status changed', 'Package', ids.join(', '), b.dataset.bp);
    ui.toast(`${ids.length} package${ids.length > 1 ? 's' : ''} ${b.dataset.bp === 'published' ? 'published — live on the website' : 'moved to ' + b.dataset.bp}.`, { type: 'success' });
    t.clearSelection();
    refresh();
  });
  $('[data-table-body]').addEventListener('click', async (ev) => {
    const d = ev.target.closest('[data-dup]');
    if (!d) return;
    const src = rows.find((r) => r.id === d.dataset.dup);
    const id = api.nextId('PKG-', 1100);
    const { deps, seatsLeft, updated, ...base } = src;
    await api.create('packages', { ...base, id, slug: `${src.slug}-copy-${id.slice(4)}`, title: `${src.title} (copy)`, status: 'draft', featured: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    crm.audit('Duplicated', 'Package', id, `from ${src.id}`);
    ui.toast(`Draft ${id} created. <a class="link" href="package-edit.html?id=${id}">Open editor</a>`, { type: 'success', html: true, timeout: 6000 });
    refresh();
  });
});
