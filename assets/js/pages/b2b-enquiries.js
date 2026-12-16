/** B2B enquiries — list with status tabs + search/sort/pagination. API: GET /api/v1/b2b/enquiries */
TCV.ready(async ({ fmt, crm, table }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const c = await TCV.b2b.ctx();
  await TCV.b2b.syncEnquiries(c);
  const I = TCV.b2b.I;
  const all = (await crm.list('enquiries')).filter((x) => x.partnerId === c.p.id).sort((a, b) => (b.createdOffset ?? 0) - (a.createdOffset ?? 0)).map((x) => ({ ...x, paxN: (x.pax?.adults || 0) + (x.pax?.children || 0), quoteTotal: x.quote?.total || 0 }));
  const Q = { all: ['All', () => true], open: ['Open', (x) => ['New', 'In review'].includes(x.status)], quoted: ['Quoted', (x) => x.status === 'Quoted'], won: ['Accepted / booked', (x) => ['Accepted', 'Booked'].includes(x.status)], closed: ['Closed', (x) => ['Rejected', 'Expired'].includes(x.status)] };
  let q = 'all';
  const tabs = () => { $('[data-qtabs]').innerHTML = Object.entries(Q).map(([k, [l, f]]) => `<button class="tabs__tab" role="tab" type="button" aria-selected="${q === k}" data-q="${k}">${l} <span class="badge">${all.filter(f).length}</span></button>`).join(''); };
  $('[data-filters]').innerHTML = '';
  const t = table($('[data-table]'), {
    rows: all, perPage: 10, searchKeys: ['id', 'customer', 'destination'], selectable: false,
    columns: [
      { key: 'id', label: 'Enquiry', sort: true, render: (x) => `<a class="cell-strong" href="enquiry.html?id=${x.id}">${x.id}</a><br><small class="text-muted">${fmt.date(fmt.toDate(x.createdOffset ?? 0), { short: true })}</small>` },
      { key: 'customer', label: 'Customer', sort: true, render: (x) => e(x.customer) },
      { key: 'destination', label: 'Destination', sort: true, render: (x) => `${e(x.destination)}<br><small class="text-muted">${x.nights} nights · ${fmt.date(fmt.toDate(x.travelOffset ?? 0), { short: true })}</small>` },
      { key: 'paxN', label: 'Pax', sort: true, className: 'cell-num', render: (x) => x.paxN },
      { key: 'budget', label: 'Budget', sort: true, className: 'cell-num', render: (x) => (x.budget ? fmt.inr(x.budget) : '—') },
      { key: 'quoteTotal', label: 'Quote', sort: true, className: 'cell-num', render: (x) => (x.quoteTotal ? fmt.inr(x.quoteTotal) : '<span class="text-muted">—</span>') },
      { key: 'status', label: 'Status', sort: true, render: (x) => crm.badge(x.status) },
      { key: 'go', label: '', render: (x) => `<a class="btn btn--ghost btn--sm" href="enquiry.html?id=${x.id}" aria-label="Open ${x.id}">${I('chevron-right')}</a>` },
    ],
  });
  tabs();
  $('[data-qtabs]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-q]'); if (!b) return; q = b.dataset.q; tabs(); t.setRows(all.filter(Q[q][1])); });
});
