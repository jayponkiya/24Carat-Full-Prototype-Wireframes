/** Bookings — KPIs, work-queue tabs, table with channel / status / payment / owner filters, bulk owner + export. API: GET /api/v1/admin/bookings */
TCV.ready(async ({ fmt, crm, api, ui, table, cards }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const STATUSES = ['Draft', 'Payment pending', 'Paid', 'Supplier pending', 'Confirmed', 'Amendment requested', 'Cancel requested', 'Cancelled', 'Completed', 'Action required'];
  const PAYS = ['Initiated', 'Pending', 'Success', 'Failed', 'Partially paid', 'Refunded', 'Partially refunded'];
  const Q = {
    all: ['All', () => true],
    attention: ['Needs attention', (b) => ['Action required', 'Amendment requested', 'Cancel requested', 'Supplier pending'].includes(b.status)],
    payment: ['Awaiting payment', (b) => b.due > 0 && !['Cancelled', 'Completed'].includes(b.status)],
    upcoming: ['Travelling in 14 days', (b) => b.travelOffset >= 0 && b.travelOffset <= 14 && !['Cancelled'].includes(b.status)],
    mine: ['My bookings', (b) => b.owner === crm.me().id],
  };
  const params = new URLSearchParams(location.search);
  let q = params.get('q') || 'all';
  await crm.load();
  const partners = await crm.list('partners');
  let rows = [];
  const load = async () => {
    rows = (await crm.list('bookings')).map((b) => ({ ...b, created: b.createdAt ? new Date(b.createdAt) : fmt.toDate(b.createdOffset ?? 0), travel: fmt.toDate(b.travelOffset ?? 0), due: b.due ?? Math.max(0, (b.amount || 0) - (b.paid || 0)), pax: (b.pax?.adults || 0) + (b.pax?.children || 0), partner: partners.find((p) => p.id === b.partnerId)?.company || '' }));
  };
  await load();
  const kpis = () => cards.render($('[data-kpis]'), 'kpi', [
    { label: 'Bookings · 30 days', icon: 'briefcase', value: rows.filter((r) => r.created > fmt.toDate(-30)).length, trend: fmt.inrShort(rows.filter((r) => r.created > fmt.toDate(-30)).reduce((a, r) => a + (r.amount || 0), 0)), trendLabel: 'booked value', tone: 'info' },
    { label: 'Needs attention', icon: 'triangle-alert', value: rows.filter(Q.attention[1]).length, trend: `${rows.filter((r) => r.status === 'Action required').length}`, trendLabel: 'action required', tone: 'danger' },
    { label: 'Outstanding', icon: 'wallet', prefix: '₹', value: rows.filter(Q.payment[1]).reduce((a, r) => a + r.due, 0), trend: `${rows.filter(Q.payment[1]).length}`, trendLabel: 'bookings with balance', tone: 'warning' },
    { label: 'Departing in 14 days', icon: 'plane-takeoff', value: rows.filter(Q.upcoming[1]).length, trend: 'Ops', trendLabel: 'vouchers & docs', tone: 'success' },
  ]);
  const tabs = () => { $('[data-qtabs]').innerHTML = Object.entries(Q).map(([k, [l, f]]) => `<button class="tabs__tab" role="tab" type="button" aria-selected="${q === k}" data-q="${k}">${l} <span class="tabs__count">${rows.filter(f).length}</span></button>`).join(''); };
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-ch">Channel</label><select class="select select--sm" id="f-ch" data-f="channel"><option value="">All channels</option>${crm.opts([['B2C', 'Website (B2C)'], ['B2B', 'Partner (B2B)'], ['CRM', 'Sales desk']])}</select><label class="sr-only" for="f-st">Status</label><select class="select select--sm" id="f-st" data-f="status"><option value="">All statuses</option>${crm.opts(STATUSES)}</select><label class="sr-only" for="f-pay">Payment</label><select class="select select--sm" id="f-pay" data-f="paymentStatus"><option value="">All payments</option>${crm.opts(PAYS)}</select>`;
  $('[data-bulk-actions]').innerHTML = `<label class="sr-only" for="b-o">Owner</label><select class="select select--sm" id="b-o" data-bulk-owner><option value="">Set owner…</option>${crm.opts((await crm.list('employees')).filter((x) => x.status !== 'On leave').map((x) => [x.id, x.name]))}</select><button class="btn btn--glass btn--sm" type="button" data-bulk-remind>${I('bell')} Payment reminder</button>`;
  const filt = () => rows.filter((r) => Q[q][1](r) && [...document.querySelectorAll('[data-f]')].every((s) => !s.value || r[s.dataset.f] === s.value));
  const CH = { B2C: ['Website', 'globe'], B2B: ['Partner', 'building-2'], CRM: ['Sales desk', 'headset'] };
  const t = table($('[data-table]'), {
    rows: filt(), perPage: 12, searchKeys: ['id', 'customer', 'title', 'partner', 'supplierRef', 'phone'],
    columns: [
      { key: 'id', label: 'Booking', sort: true, render: (b) => `<a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a><br><small class="text-muted">${fmt.date(b.created, { short: true })}</small>` },
      { key: 'customer', label: 'Customer', sort: true, render: (b) => `${b.customerId ? `<a href="customer.html?id=${b.customerId}">${e(b.customer.replace(/ \(.*/, ''))}</a>` : e(b.customer)}${b.partner ? `<br><small class="text-muted">via ${e(b.partner)}</small>` : ''}` },
      { key: 'title', label: 'Trip', sort: true, render: (b) => `${e(b.title)}<br><small class="text-muted">${fmt.date(b.travel, { short: true })} · ${fmt.plural(b.pax, 'pax', 'pax')}</small>` },
      { key: 'channel', label: 'Channel', sort: true, render: (b) => `<span class="chip-ico">${I(CH[b.channel]?.[1] || 'globe')} ${CH[b.channel]?.[0] || e(b.channel)}</span>` },
      { key: 'amount', label: 'Amount', sort: true, className: 'cell-num', render: (b) => `${fmt.inr(b.amount)}${b.due > 0 && b.status !== 'Cancelled' ? `<br><small class="text-danger">${fmt.inr(b.due)} due</small>` : ''}` },
      { key: 'paymentStatus', label: 'Payment', sort: true, render: (b) => crm.badge(b.paymentStatus || '—') },
      { key: 'status', label: 'Status', sort: true, render: (b) => crm.badge(b.status) },
      { key: 'owner', label: 'Owner', sort: true, render: (b) => (b.owner ? crm.person(b.owner) : '<span class="text-muted">—</span>') },
    ],
  });
  const refresh = async () => { await load(); kpis(); tabs(); t.setRows(filt()); };
  kpis(); tabs();
  $('[data-qtabs]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-q]'); if (!b) return; q = b.dataset.q; history.replaceState(null, '', q === 'all' ? location.pathname : `?q=${q}`); tabs(); t.setRows(filt()); });
  document.querySelectorAll('[data-f]').forEach((s) => s.addEventListener('change', () => t.setRows(filt())));
  if (params.get('status')) { $('#f-st').value = params.get('status'); t.setRows(filt()); }
  $('[data-bulk-owner]').addEventListener('change', async (ev) => {
    const to = ev.target.value; if (!to) return;
    const ids = t.selected();
    for (const id of ids) await api.update('bookings', id, { owner: to });
    crm.audit('Owner changed', 'Booking', ids.join(', '), crm.who(to));
    ui.toast(`${ids.length} booking${ids.length > 1 ? 's' : ''} assigned to ${crm.who(to)}.`, { type: 'success' });
    ev.target.value = ''; t.clearSelection(); refresh();
  });
  $('[data-bulk-remind]').addEventListener('click', () => {
    const due = t.selected().filter((id) => rows.find((r) => r.id === id)?.due > 0);
    ui.toast(due.length ? `Payment reminder sent for ${due.join(', ')} (demo — email + SMS templates from Settings).` : 'None of the selected bookings has a balance due.', { type: due.length ? 'success' : 'warning' });
    t.clearSelection();
  });
});
