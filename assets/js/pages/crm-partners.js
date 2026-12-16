/** Agents & partners — status tabs (Pending approval / Active / Suspended / Rejected / All), table with type + group filters, quick approve. API: GET /api/v1/admin/partners */
TCV.ready(async ({ fmt, crm, table }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const ST = ['Pending approval', 'Active', 'Suspended', 'Rejected', ''];
  const params = new URLSearchParams(location.search);
  let status = params.has('status') ? params.get('status') : 'Pending approval';
  const [wallets, bookings] = await Promise.all([crm.list('wallets'), crm.list('bookings')]);
  const rows = (await crm.list('partners')).map((p) => {
    const w = wallets.find((x) => x.owner === p.id) || {};
    const bs = bookings.filter((b) => b.partnerId === p.id && b.status !== 'Cancelled');
    return { ...p, balance: w.balance || 0, creditUsed: w.creditUsed || 0, util: p.creditLimit ? Math.round(((w.creditUsed || 0) / p.creditLimit) * 100) : 0, nBookings: bs.length, gmv: bs.reduce((a, b) => a + (b.amount || 0), 0), joined: fmt.toDate(p.joinedOffset ?? 0) };
  });
  const tabs = () => { $('[data-stabs]').innerHTML = ST.map((s) => `<button class="tabs__tab" role="tab" type="button" aria-selected="${status === s}" data-s="${s}">${s || 'All'} <span class="tabs__count ${s === 'Pending approval' && rows.some((r) => r.status === s) ? 'tabs__count--alert' : ''}">${rows.filter((r) => !s || r.status === s).length}</span></button>`).join(''); };
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-ty">Type</label><select class="select select--sm" id="f-ty" data-fty><option value="">Agents + partners</option><option>Travel Agent</option><option>Sales Partner</option></select><label class="sr-only" for="f-g">Pricing group</label><select class="select select--sm" id="f-g" data-fg><option value="">All pricing groups</option>${crm.opts([...new Set(rows.map((r) => r.pricingGroup).filter(Boolean))])}</select>`;
  $('[data-bulk-actions]').innerHTML = '<span class="text-sm">Open a partner to approve — GST and PAN checks are done one by one.</span>';
  const filt = () => rows.filter((r) => (!status || r.status === status) && (!$('[data-fty]').value || r.type === $('[data-fty]').value) && (!$('[data-fg]').value || r.pricingGroup === $('[data-fg]').value));
  const t = table($('[data-table]'), {
    rows: filt(), perPage: 12, searchKeys: ['id', 'company', 'contact', 'city', 'gstin', 'email'],
    columns: [
      { key: 'company', label: 'Company', sort: true, render: (p) => `<span class="cell-user"><span class="avatar avatar--sm avatar--sq">${e(fmt.initials(p.company))}</span><span><a class="cell-strong" href="partner.html?id=${p.id}">${e(p.company)}</a><br><small class="text-muted">${p.id} · ${e(p.type)}</small></span></span>` },
      { key: 'contact', label: 'Contact', sort: true, render: (p) => `${e(p.contact)}<br><small class="text-muted">${e(p.city)}</small>` },
      { key: 'gstin', label: 'GSTIN', render: (p) => `<code class="text-sm">${e(p.gstin)}</code>` },
      { key: 'pricingGroup', label: 'Pricing', sort: true, render: (p) => (p.pricingGroup ? `<span class="badge">${e(p.pricingGroup)}</span>` : '<span class="text-muted">—</span>') },
      { key: 'util', label: 'Credit', sort: true, render: (p) => (p.creditLimit ? `${fmt.inrShort(p.creditUsed)} / ${fmt.inrShort(p.creditLimit)}<div class="credit-meter ${p.util >= 100 ? 'is-over' : p.util >= 80 ? 'is-high' : ''}"><span style="width:${Math.min(100, p.util)}%"></span></div>` : '—') },
      { key: 'gmv', label: 'Bookings', sort: true, className: 'cell-num', render: (p) => (p.nBookings ? `${p.nBookings}<br><small class="text-muted">${fmt.inrShort(p.gmv)}</small>` : '—') },
      { key: 'status', label: 'Status', sort: true, render: (p) => `${crm.badge(p.status)}${p.status === 'Pending approval' ? `<br><small class="text-muted">applied ${fmt.ago(p.joined)}</small>` : ''}` },
      { key: 'x', label: '<span class="sr-only">Open</span>', render: (p) => `<a class="btn btn--${p.status === 'Pending approval' ? 'accent' : 'outline'} btn--sm" href="partner.html?id=${p.id}">${p.status === 'Pending approval' ? `${I('shield-check')} Review` : 'Open'}</a>` },
    ],
  });
  tabs();
  $('[data-stabs]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-s]'); if (!b) return; status = b.dataset.s; history.replaceState(null, '', `?status=${encodeURIComponent(status)}`); tabs(); t.setRows(filt()); });
  ['[data-fty]', '[data-fg]'].forEach((s) => $(s).addEventListener('change', () => t.setRows(filt())));

});
