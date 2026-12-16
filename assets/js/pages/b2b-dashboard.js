/**
 * Agent + partner dashboards (same script, data-kind on <body>): KPIs, quick search (packages / flights / hotels),
 * wallet + credit gauge, 6-month chart (bookings for agents, commission for partners), today & departing soon,
 * open enquiries, recent bookings. API: GET /api/v1/b2b/dashboard
 */
TCV.ready(async ({ fmt, crm, api, ui, cards, motion, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const c = await TCV.b2b.ctx();
  await TCV.b2b.syncEnquiries(c);
  const kind = document.body.dataset.kind;
  if (kind !== (c.s.role === 'partner' ? 'partner' : 'agent')) { location.replace(paths.url(`b2b/${c.s.role === 'partner' ? 'partner' : 'agent'}-dashboard.html`)); return; }
  const [all, enqAll] = await Promise.all([crm.list('bookings'), crm.list('enquiries')]);
  const mine = all.filter((b) => b.partnerId === c.p.id).sort((a, b) => (b.createdOffset ?? 0) - (a.createdOffset ?? 0));
  const enq = enqAll.filter((x) => x.partnerId === c.p.id);
  const live = mine.filter((b) => b.status !== 'Cancelled');
  const inMonth = live.filter((b) => (b.createdOffset ?? 0) >= -30);
  const commission = (b) => b.margin || 0;
  const hr = new Date().getHours();
  $('[data-h1]').textContent = `Good ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}, ${c.s.name.split(' ')[0]}`;
  $('[data-h1]').insertAdjacentHTML('afterend', `<p class="text-muted m-0">${e(`${c.p.company} · ${c.p.pricingGroup || 'Standard pricing'} · ${fmt.date(fmt.toDate(0))}`)}</p>`);
  const util = c.w.credit ? Math.round((c.w.creditUsed / c.w.credit) * 100) : 0;
  const open = enq.filter((x) => ['New', 'In review', 'Quoted'].includes(x.status));
  await cards.render($('[data-kpis]'), 'kpi', [
    { label: 'Wallet balance', icon: 'wallet', prefix: '₹', value: c.w.balance || 0, tone: 'info', trend: c.w.balance < 25000 ? 'Low' : 'Ready', dir: c.w.balance < 25000 ? 'down' : 'up', trendLabel: 'for instant bookings' },
    c.w.credit ? { label: 'Credit available', icon: 'credit-card', prefix: '₹', value: c.avail, tone: util >= 80 ? 'danger' : 'success', trend: `${util}%`, dir: util >= 80 ? 'down' : 'up', trendLabel: `of ${fmt.inrShort(c.w.credit)} used` } : { label: 'Credit', icon: 'credit-card', value: 0, prefix: '₹', tone: '', trend: 'Not enabled', trendLabel: 'ask your manager' },
    kind === 'agent' ? { label: 'Bookings · 30 days', icon: 'ticket', value: inMonth.length, tone: 'gold', trend: fmt.inrShort(inMonth.reduce((a, b) => a + b.amount, 0)), trendLabel: 'booked value' } : { label: 'Commission · 30 days', icon: 'indian-rupee', prefix: '₹', value: inMonth.reduce((a, b) => a + commission(b), 0), tone: 'gold', trend: `${inMonth.length}`, trendLabel: 'bookings' },
    { label: 'Open enquiries', icon: 'inbox', value: open.length, tone: 'warning', trend: `${enq.filter((x) => x.status === 'Quoted').length}`, trendLabel: 'quotes waiting for you' },
  ]);
  /* quick search */
  const q = $('[data-quick]');
  q.innerHTML = `<div class="card-box__head"><h2>Quick search</h2><div class="seg" role="tablist" aria-label="Search type">${[['packages', 'Packages', 'package'], ['flights', 'Flights', 'plane'], ['hotels', 'Hotels', 'hotel']].map(([k, l, ic], i) => `<button type="button" role="tab" aria-selected="${!i}" data-qt="${k}">${I(ic)} ${l}</button>`).join('')}</div></div>
    <form class="b2b-qs" data-qs="packages" action="${paths.url('b2b/packages.html')}"><div class="field"><label class="field__label" for="qp-q">Destination or package</label><input class="input" id="qp-q" name="q" placeholder="Bali, Dubai, honeymoon…"></div><div class="field"><label class="field__label" for="qp-m">Travel month</label><select class="select" id="qp-m" name="month"><option value="">Any month</option>${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></div><button class="btn btn--accent" type="submit">${I('search')} Search packages</button></form>
    <form class="b2b-qs" data-qs="flights" action="${paths.url('b2b/flights.html')}" hidden><div class="field"><label class="field__label" for="qf-f">From</label><select class="select" id="qf-f" name="from">${crm.opts([['BOM', 'Mumbai'], ['DEL', 'Delhi']])}</select></div><div class="field"><label class="field__label" for="qf-t">To</label><select class="select" id="qf-t" name="to">${crm.opts([['DXB', 'Dubai'], ['DPS', 'Bali (Denpasar)'], ['SIN', 'Singapore'], ['BKK', 'Bangkok'], ['MLE', 'Malé'], ['GOX', 'Goa'], ['SXR', 'Srinagar'], ['COK', 'Kochi'], ['IST', 'Istanbul'], ['KUL', 'Kuala Lumpur']])}</select></div><button class="btn btn--accent" type="submit">${I('search')} Search flights</button></form>
    <form class="b2b-qs" data-qs="hotels" action="${paths.url('b2b/hotels.html')}" hidden><div class="field"><label class="field__label" for="qh-c">City or destination</label><input class="input" id="qh-c" name="q" placeholder="Goa, Dubai, Udaipur…"></div><div class="field"><label class="field__label" for="qh-s">Stars</label><select class="select" id="qh-s" name="stars"><option value="">Any</option><option value="3">3★+</option><option value="4">4★+</option><option value="5">5★</option></select></div><button class="btn btn--accent" type="submit">${I('search')} Search hotels</button></form>`;
  q.addEventListener('click', (ev) => { const b = ev.target.closest('[data-qt]'); if (!b) return; q.querySelectorAll('[data-qt]').forEach((x) => x.setAttribute('aria-selected', x === b)); q.querySelectorAll('[data-qs]').forEach((f) => { f.hidden = f.dataset.qs !== b.dataset.qt; }); });
  /* money */
  $('[data-money]').innerHTML = `<div class="card-box__head"><h2>Wallet & credit</h2></div><div class="gauge" style="--p:${Math.min(100, util)}"><div class="gauge__ring ${util >= 100 ? 'is-over' : util >= 80 ? 'is-high' : ''}"><strong>${c.w.credit ? util + '%' : '—'}</strong><small>credit used</small></div>
    <dl class="kv"><dt>Wallet</dt><dd><strong>${fmt.inr(c.w.balance || 0)}</strong></dd><dt>Credit limit</dt><dd>${fmt.inr(c.w.credit || 0)}</dd><dt>Credit used</dt><dd>${fmt.inr(c.w.creditUsed || 0)}</dd><dt>Available</dt><dd><strong class="text-success">${fmt.inr(c.avail)}</strong></dd></dl></div>
    ${c.w.blocked ? `<p class="alert alert--danger text-sm">${I('ban')} Credit is blocked — repay to continue booking on credit.</p>` : ''}<div class="cluster"><a class="btn btn--outline btn--sm" href="wallet.html">${I('plus')} Add money</a><a class="btn btn--ghost btn--sm" href="credit.html">Credit account</a></div>`;
  /* chart */
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const months = [...Array(6)].map((_, i) => { const d = fmt.toDate(0); d.setMonth(d.getMonth() - (5 - i), 1); return d; });
  const key = (d) => `${d.getFullYear()}-${d.getMonth()}`;
  const cr = (b) => fmt.toDate(b.createdOffset ?? 0);
  const sum = (m) => live.filter((b) => key(cr(b)) === key(m)).reduce((a, b) => a + (kind === 'agent' ? 1 : commission(b)), 0);
  Chart.defaults.font.family = css('--font-body') || 'Inter, sans-serif'; Chart.defaults.color = css('--ink-3'); Chart.defaults.animation = motion.reduced ? false : { duration: 800 };
  new Chart($('[data-chart]'), { type: 'bar', data: { labels: months.map((m) => m.toLocaleString('en-IN', { month: 'short' })), datasets: [{ data: months.map(sum), backgroundColor: css('--brand-navy'), borderRadius: 6 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (x) => (kind === 'agent' ? `${x.raw} bookings` : fmt.inr(x.raw)) } } }, scales: { x: { grid: { display: false } }, y: { ticks: { precision: 0, callback: (v) => (kind === 'agent' ? v : fmt.inrShort(v)) } } } } });
  /* lists */
  const row = (b) => `<li><div><a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a> · ${e(b.title)}<small class="text-muted">${e(b.customer.replace(/ \(via.*/, ''))} · ${b.travelOffset >= 0 ? 'travels ' + fmt.date(fmt.toDate(b.travelOffset), { short: true }) : 'travelled'}</small></div><div class="mini-list__end">${crm.badge(b.status)}</div></li>`;
  const todays = live.filter((b) => (b.createdOffset ?? 0) >= 0 || (b.travelOffset >= 0 && b.travelOffset <= 14)).slice(0, 5);
  $('[data-today]').innerHTML = todays.length ? `<ul class="mini-list">${todays.map(row).join('')}</ul>` : `<div class="empty empty--sm"><span class="empty__icon">${I('calendar-check', 'icon--xl')}</span><p class="empty__title">Nothing today</p><a class="btn btn--accent btn--sm" href="packages.html">Search packages</a></div>`;
  $('[data-enq]').innerHTML = open.length ? `<ul class="mini-list">${open.slice(0, 5).map((x) => `<li><div><a class="cell-strong" href="enquiry.html?id=${x.id}">${x.id}</a> · ${e(x.customer)}<small class="text-muted">${e(x.destination)} · ${fmt.date(fmt.toDate(x.travelOffset), { short: true })}</small></div><div class="mini-list__end">${crm.badge(x.status)}</div></li>`).join('')}</ul>` : `<div class="empty empty--sm"><span class="empty__icon">${I('inbox', 'icon--xl')}</span><p class="empty__title">No open enquiries</p><a class="btn btn--outline btn--sm" href="enquiry-new.html">New enquiry</a></div>`;
  $('[data-recent]').innerHTML = mine.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Booking</th><th>Customer</th><th>Travel</th><th class="cell-num">Amount</th>${kind === 'partner' ? '<th class="cell-num">Commission</th>' : ''}<th>Status</th></tr></thead><tbody>${mine.slice(0, 6).map((b) => `<tr><td><a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a><br><small class="text-muted">${e(b.title)}</small></td><td>${e(b.customer.replace(/ \(via.*/, ''))}</td><td>${fmt.date(fmt.toDate(b.travelOffset ?? 0), { short: true })}</td><td class="cell-num">${fmt.inr(b.amount)}</td>${kind === 'partner' ? `<td class="cell-num text-success">${fmt.inr(commission(b))}</td>` : ''}<td>${crm.badge(b.status)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty"><p class="empty__title">No bookings yet</p><a class="btn btn--accent" href="packages.html">Make your first booking</a></div>`;
  void api; void ui;
});
