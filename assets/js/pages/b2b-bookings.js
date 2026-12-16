/** B2B booking history — KPIs, quick tabs, table (search, sort, status/payment/type filters, pagination), CSV export (demo).
 *  API: GET /api/v1/b2b/bookings?status=&from=&to= */
TCV.ready(async ({ fmt, crm, ui, table, cards }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const c = await TCV.b2b.ctx();
  const I = TCV.b2b.I;
  const all = (await crm.list('bookings')).filter((b) => b.partnerId === c.p.id).map((b) => ({ ...b, created: b.createdAt ? new Date(b.createdAt) : fmt.toDate(b.createdOffset ?? 0), travel: fmt.toDate(b.travelOffset ?? 0), due: b.due ?? Math.max(0, b.amount - (b.paid || 0)), typeLabel: ({ package: 'Package', hotel: 'Hotel', flight: 'Flight' })[b.type] || 'Package', commission: b.margin || 0 }));
  const Q = {
    all: ['All', () => true],
    action: ['Needs attention', (b) => ['Action required', 'Amendment requested', 'Cancel requested', 'Payment pending'].includes(b.status)],
    upcoming: ['Upcoming', (b) => b.travelOffset >= 0 && !['Cancelled', 'Completed'].includes(b.status)],
    past: ['Completed', (b) => b.status === 'Completed'],
    cancelled: ['Cancelled', (b) => b.status === 'Cancelled'],
  };
  let q = new URLSearchParams(location.search).get('q') || 'all';
  const live = all.filter((b) => b.status !== 'Cancelled');
  await cards.render($('[data-kpis]'), 'kpi', [
    { label: 'Bookings', icon: 'ticket', value: all.length, tone: 'info', trend: `${live.filter((b) => b.created > fmt.toDate(-30)).length}`, trendLabel: 'in last 30 days' },
    { label: 'Booked value', icon: 'indian-rupee', prefix: '₹', value: live.reduce((a, b) => a + b.amount, 0), tone: 'gold', trend: fmt.inrShort(live.reduce((a, b) => a + b.paid, 0)), trendLabel: 'paid' },
    { label: 'Needs attention', icon: 'triangle-alert', value: all.filter(Q.action[1]).length, tone: 'warning', trend: `${all.filter((b) => b.status === 'Action required').length}`, trendLabel: 'action required' },
    { label: 'Departing in 14 days', icon: 'plane-takeoff', value: all.filter((b) => b.travelOffset >= 0 && b.travelOffset <= 14 && b.status !== 'Cancelled').length, tone: 'success', trend: 'Vouchers', trendLabel: 'ready on confirmation' },
  ]);
  const tabs = () => { $('[data-qtabs]').innerHTML = Object.entries(Q).map(([k, [l, f]]) => `<button class="tabs__tab" role="tab" type="button" aria-selected="${q === k}" data-q="${k}">${l} <span class="badge">${all.filter(f).length}</span></button>`).join(''); };
  const sel = (id, label, opts) => `<label class="sr-only" for="${id}">${label}</label><select class="select select--sm" id="${id}" data-f="${id.slice(2)}"><option value="">${label}</option>${crm.opts(opts)}</select>`;
  $('[data-filters]').innerHTML = sel('f-status', 'All statuses', ['Payment pending', 'Supplier pending', 'Confirmed', 'Amendment requested', 'Cancel requested', 'Cancelled', 'Completed', 'Action required']) + sel('f-paymentStatus', 'All payments', ['Success', 'Partially paid', 'Initiated', 'Failed', 'Refunded']) + sel('f-typeLabel', 'All types', ['Package', 'Hotel', 'Flight']);
  const filt = () => all.filter((r) => Q[q][1](r) && [...document.querySelectorAll('[data-f]')].every((s) => !s.value || r[s.dataset.f] === s.value));
  const partner = c.s.role === 'partner';
  const t = table($('[data-table]'), {
    rows: filt(), perPage: 10, searchKeys: ['id', 'customer', 'title', 'supplierRef'], selectable: false,
    columns: [
      { key: 'id', label: 'Booking', sort: true, render: (b) => `<a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a><br><small class="text-muted">${fmt.date(b.created, { short: true })}</small>` },
      { key: 'customer', label: 'Customer & trip', sort: true, render: (b) => `${e(b.customer.replace(/ \(via.*/, ''))}<br><small class="text-muted">${e(b.title)}</small>` },
      { key: 'travelOffset', label: 'Travel', sort: true, render: (b) => `${fmt.date(b.travel, { short: true })}<br><small class="text-muted">${b.pax ? (b.pax.adults || 0) + (b.pax.children || 0) : '—'} pax</small>` },
      { key: 'amount', label: 'Amount', sort: true, className: 'cell-num', render: (b) => `${fmt.inr(b.amount)}${b.due > 0 && b.status !== 'Cancelled' ? `<br><small class="text-danger">Due ${fmt.inr(b.due)}</small>` : ''}` },
      ...(partner ? [{ key: 'commission', label: 'Commission', sort: true, className: 'cell-num', render: (b) => `<span class="text-success">${fmt.inr(b.commission)}</span>` }] : []),
      { key: 'paymentStatus', label: 'Payment', sort: true, render: (b) => crm.badge(b.paymentStatus || '—') },
      { key: 'status', label: 'Status', sort: true, render: (b) => crm.badge(b.status) },
      { key: 'x', label: '', render: (b) => `<a class="btn btn--ghost btn--sm" href="booking.html?id=${b.id}" aria-label="Open ${b.id}">${I('chevron-right')}</a>` },
    ],
  });
  tabs();
  $('[data-qtabs]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-q]'); if (!b) return; q = b.dataset.q; tabs(); t.setRows(filt()); });
  document.querySelectorAll('[data-f]').forEach((s) => s.addEventListener('change', () => t.setRows(filt())));
  void ui;
});
