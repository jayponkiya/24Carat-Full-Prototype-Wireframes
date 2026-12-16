/**
 * Reports hub — 7 reports, each: KPIs + chart + table + export. Date range presets (30 / 90 / 180 / 365 days).
 * Monthly history comes from data/metrics.json (aggregates); row-level tables from live records (bookings, leads,
 * partners, ledger, tasks) so demo actions show up. ?r=<key> opens a report directly.
 * API: GET /api/v1/admin/reports/:key?from=&to=  (CSV: …/export?format=csv)
 */
TCV.ready(async ({ fmt, crm, api, ui, cards, motion }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const C = { navy: css('--brand-navy'), deep: css('--brand-navy-deep'), gold: css('--brand-gold'), sky: css('--brand-sky'), ok: css('--success'), warn: css('--warning'), bad: css('--danger'), info: css('--info'), ink3: css('--ink-3'), line: css('--line') };
  Chart.defaults.font.family = css('--font-body') || 'Inter, sans-serif';
  Chart.defaults.color = C.ink3;
  Chart.defaults.animation = motion.reduced ? false : { duration: 800, easing: 'easeOutQuart' };
  const [M, bookings, leads, partners, wallets, ledger, tasks, emps, packages] = await Promise.all([api.get('metrics', {}, { delay: false }).then((r) => r.data), crm.list('bookings'), crm.list('leads'), crm.list('partners'), crm.list('wallets'), crm.list('ledger'), crm.list('tasks'), crm.list('employees'), api.get('packages', {}, { delay: false }).then((r) => r.data)]);
  const REPORTS = [['sales', 'Sales & revenue', 'indian-rupee'], ['leads', 'Leads & conversion', 'target'], ['channels', 'Bookings by channel', 'git-branch'], ['packages', 'Package performance', 'package'], ['partners', 'Agent & partner performance', 'building-2'], ['wallet', 'Wallet & credit', 'wallet'], ['tasks', 'Task productivity', 'check-square']];
  const RANGES = [[30, 'Last 30 days'], [90, 'Last 90 days'], [180, 'Last 6 months'], [365, 'Last 12 months']];
  const params = new URLSearchParams(location.search);
  let key = REPORTS.some(([k]) => k === params.get('r')) ? params.get('r') : 'sales';
  let days = +params.get('days') || 90;
  let charts = [];
  let current = { cols: [], rows: [] };

  const age = (r) => Math.round((crm.relDate(r) - fmt.toDate(0)) / 864e5); // ≤ 0
  const inRange = (r) => age(r) >= -days;
  const months = () => M.months.slice(-Math.max(1, Math.round(days / 30)));
  const mLabel = (m) => fmt.toDate(m.monthOffset * 30.4).toLocaleString('en-IN', { month: 'short', year: '2-digit' });
  const lakh = (v) => Math.round(v / 1000) / 100;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const live = (b) => b.status !== 'Cancelled';
  const scale = days < 30 ? days / 30 : 1;

  /* --- each report returns { kpis, chart:{type,data,options}, note, cols:[[key,label,fmtFn?]], rows } --- */
  const R = {
    sales() {
      const ms = months();
      const rev = ms.reduce((a, m) => a + m.b2c + m.b2b + m.crm, 0) * scale;
      const nB = Math.round(ms.reduce((a, m) => a + m.bookings, 0) * scale);
      const prev = M.months.slice(-2 * ms.length, -ms.length).reduce((a, m) => a + m.b2c + m.b2b + m.crm, 0) * scale;
      return {
        kpis: [{ label: 'Revenue', icon: 'indian-rupee', prefix: '₹', value: Math.round(rev), trend: prev ? `${rev >= prev ? '+' : ''}${pct(rev - prev, prev)}%` : '', trendLabel: 'vs previous period', tone: 'gold' }, { label: 'Bookings', icon: 'ticket', value: nB, tone: 'info' }, { label: 'Average booking value', icon: 'receipt', prefix: '₹', value: Math.round(rev / Math.max(1, nB)), tone: 'success' }, { label: 'GST collected (est.)', icon: 'landmark', prefix: '₹', value: Math.round(rev * 0.052), tone: 'warning' }],
        chart: { type: 'bar', data: { labels: ms.map(mLabel), datasets: [['Website (B2C)', 'b2c', C.navy], ['Partners (B2B)', 'b2b', C.gold], ['Sales desk', 'crm', C.sky]].map(([label, k, c]) => ({ label, data: ms.map((m) => lakh(m[k])), backgroundColor: c, borderRadius: 4, stack: 's' })) }, options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, title: { display: true, text: '₹ lakh' } } } } },
        note: 'Monthly revenue by channel (₹ lakh), all paid and part-paid bookings.',
        cols: [['month', 'Month'], ['b2c', 'Website', fmt.inr], ['b2b', 'Partners', fmt.inr], ['crm', 'Sales desk', fmt.inr], ['total', 'Total', fmt.inr], ['bookings', 'Bookings']],
        rows: ms.map((m) => ({ month: mLabel(m), b2c: m.b2c, b2b: m.b2b, crm: m.crm, total: m.b2c + m.b2b + m.crm, bookings: m.bookings })).reverse(),
      };
    },
    leads() {
      const ms = months();
      const total = Math.round(ms.reduce((a, m) => a + m.leads, 0) * scale), won = Math.round(ms.reduce((a, m) => a + m.won, 0) * scale);
      const share = M.leadSources, sum = Object.values(share).reduce((a, b) => a + b, 0);
      const CONV = { 'Website enquiry': 0.22, 'Custom package request': 0.31, 'Phone call': 0.27, WhatsApp: 0.24, Instagram: 0.14, 'Google Ads': 0.12, Referral: 0.41, 'Walk-in': 0.38 };
      const rows = Object.entries(share).map(([src, s]) => { const n = Math.round((total * s) / sum); const w = Math.round(n * (CONV[src] || 0.2)); const open = leads.filter((l) => l.source === src && !['Won', 'Lost'].includes(l.stage)); return { src, n, w, conv: pct(w, n), open: open.length, value: open.reduce((a, l) => a + (l.budget || 0), 0) }; });
      return {
        kpis: [{ label: 'New leads', icon: 'target', value: total, tone: 'info' }, { label: 'Won', icon: 'trophy', value: won, tone: 'success' }, { label: 'Conversion', icon: 'percent', value: pct(won, total), suffix: '%', tone: 'gold' }, { label: 'Open pipeline', icon: 'indian-rupee', prefix: '₹', value: leads.filter((l) => !['Won', 'Lost'].includes(l.stage)).reduce((a, l) => a + (l.budget || 0), 0), tone: 'warning' }],
        chart: { type: 'bar', data: { labels: rows.map((r) => r.src), datasets: [{ label: 'Leads', data: rows.map((r) => r.n), backgroundColor: C.sky, borderRadius: 4 }, { label: 'Won', data: rows.map((r) => r.w), backgroundColor: C.navy, borderRadius: 4 }] }, options: { indexAxis: 'y', scales: { y: { grid: { display: false } } } } },
        note: 'Leads and wins by source. Open pipeline uses live CRM leads.',
        cols: [['src', 'Source'], ['n', 'Leads'], ['w', 'Won'], ['conv', 'Conversion', (v) => `${v}%`], ['open', 'Open now'], ['value', 'Open value', fmt.inr]],
        rows: rows.sort((a, b) => b.n - a.n),
      };
    },
    channels() {
      const bs = bookings.filter(inRange);
      const CH = [['B2C', 'Website (B2C)', C.navy], ['B2B', 'Partners (B2B)', C.gold], ['CRM', 'Sales desk', C.sky]];
      const rows = CH.map(([k, l]) => { const x = bs.filter((b) => b.channel === k); const v = x.filter(live); return { ch: l, n: x.length, value: v.reduce((a, b) => a + (b.amount || 0), 0), paid: v.reduce((a, b) => a + (b.paid || 0), 0), cancel: x.length - v.length, aov: Math.round(v.reduce((a, b) => a + (b.amount || 0), 0) / Math.max(1, v.length)) }; });
      return {
        kpis: [{ label: 'Bookings', icon: 'ticket', value: bs.length, tone: 'info' }, { label: 'Booked value', icon: 'indian-rupee', prefix: '₹', value: rows.reduce((a, r) => a + r.value, 0), tone: 'gold' }, { label: 'Collected', icon: 'wallet', prefix: '₹', value: rows.reduce((a, r) => a + r.paid, 0), tone: 'success' }, { label: 'Cancellation rate', icon: 'ban', value: pct(rows.reduce((a, r) => a + r.cancel, 0), bs.length), suffix: '%', tone: 'danger' }],
        chart: { type: 'doughnut', data: { labels: CH.map((c) => c[1]), datasets: [{ data: rows.map((r) => r.value), backgroundColor: CH.map((c) => c[2]), borderWidth: 0 }] }, options: { cutout: '62%', plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.label}: ${fmt.inr(c.raw)}` } } } } },
        note: 'Booked value by channel for bookings created in the period (live records).',
        cols: [['ch', 'Channel'], ['n', 'Bookings'], ['value', 'Booked value', fmt.inr], ['paid', 'Collected', fmt.inr], ['aov', 'Avg. value', fmt.inr], ['cancel', 'Cancelled']],
        rows,
      };
    },
    packages() {
      const bs = bookings.filter((b) => b.packageId && live(b) && inRange(b));
      const rows = packages.map((p) => { const x = bs.filter((b) => b.packageId === p.id); const seats = (p.departures || []).reduce((a, d) => a + (d.seats || 0), 0), left = (p.departures || []).reduce((a, d) => a + (d.seatsLeft ?? d.seats ?? 0), 0); return { name: p.title || p.name, id: p.id, n: x.length, pax: x.reduce((a, b) => a + (b.pax?.adults || 0) + (b.pax?.children || 0), 0), value: x.reduce((a, b) => a + (b.amount || 0), 0), fill: seats ? pct(seats - left, seats) : null, rating: p.rating }; }).filter((r) => r.n || r.fill).sort((a, b) => b.value - a.value || (b.fill || 0) - (a.fill || 0));
      const top = rows.slice(0, 8);
      return {
        kpis: [{ label: 'Packages booked', icon: 'package', value: rows.filter((r) => r.n).length, tone: 'info' }, { label: 'Travellers', icon: 'users', value: rows.reduce((a, r) => a + r.pax, 0), tone: 'success' }, { label: 'Package revenue', icon: 'indian-rupee', prefix: '₹', value: rows.reduce((a, r) => a + r.value, 0), tone: 'gold' }, { label: 'Avg. departure fill', icon: 'gauge', value: Math.round(rows.filter((r) => r.fill != null).reduce((a, r) => a + r.fill, 0) / Math.max(1, rows.filter((r) => r.fill != null).length)), suffix: '%', tone: 'warning' }],
        chart: { type: 'bar', data: { labels: top.map((r) => r.name.length > 26 ? r.name.slice(0, 25) + '…' : r.name), datasets: [{ label: 'Revenue (₹ lakh)', data: top.map((r) => lakh(r.value)), backgroundColor: C.navy, borderRadius: 4 }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { y: { grid: { display: false } } } } },
        note: 'Top packages by booked revenue; departure fill = seats sold across fixed departures.',
        cols: [['name', 'Package'], ['n', 'Bookings'], ['pax', 'Travellers'], ['value', 'Revenue', fmt.inr], ['fill', 'Departure fill', (v) => (v == null ? '—' : `${v}%`)], ['rating', 'Rating', (v) => (v ? `${v}★` : '—')]],
        rows,
      };
    },
    partners() {
      const rows = partners.filter((p) => p.status !== 'Rejected').map((p) => { const x = bookings.filter((b) => b.partnerId === p.id && live(b) && inRange(b)); const w = wallets.find((v) => v.owner === p.id) || {}; return { name: p.company, type: p.type, status: p.status, n: x.length, gmv: x.reduce((a, b) => a + (b.amount || 0), 0), wallet: w.balance || 0, util: w.credit ? pct(w.creditUsed, w.credit) : 0, used: w.creditUsed || 0 }; }).sort((a, b) => b.gmv - a.gmv);
      const top = rows.filter((r) => r.gmv).slice(0, 8);
      return {
        kpis: [{ label: 'Active partners', icon: 'building-2', value: rows.filter((r) => r.status === 'Active').length, tone: 'info' }, { label: 'Partner GMV', icon: 'indian-rupee', prefix: '₹', value: rows.reduce((a, r) => a + r.gmv, 0), tone: 'gold' }, { label: 'Booking partners', icon: 'ticket', value: rows.filter((r) => r.n).length, tone: 'success' }, { label: 'Credit outstanding', icon: 'credit-card', prefix: '₹', value: rows.reduce((a, r) => a + r.used, 0), tone: 'warning' }],
        chart: { type: 'bar', data: { labels: top.map((r) => r.name), datasets: [{ label: 'GMV (₹ lakh)', data: top.map((r) => lakh(r.gmv)), backgroundColor: C.gold, borderRadius: 4 }] }, options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false } } } } },
        note: 'B2B bookings by partner (live records), wallet balance and credit use today.',
        cols: [['name', 'Partner'], ['type', 'Type'], ['status', 'Status'], ['n', 'Bookings'], ['gmv', 'GMV', fmt.inr], ['wallet', 'Wallet', fmt.inr], ['util', 'Credit used', (v) => `${v}%`]],
        rows,
      };
    },
    wallet() {
      const ls = ledger.filter((l) => (l.createdAt ? (new Date(l.createdAt) - fmt.toDate(0)) / 864e5 : l.at ?? 0) >= -days);
      const signed = (l) => l.signed ?? (l.type === 'Debit' ? -l.amount : l.amount);
      const sumT = (t) => ls.filter((l) => l.type === t).reduce((a, l) => a + Math.abs(signed(l)), 0);
      const buckets = days <= 30 ? 4 : Math.min(12, Math.round(days / 30));
      const size = days / buckets;
      const lab = [...Array(buckets)].map((_, i) => fmt.date(fmt.toDate(-days + size * (i + 1)), { short: true }));
      const by = (t) => [...Array(buckets)].map((_, i) => ls.filter((l) => l.type === t).filter((l) => { const a = l.createdAt ? (new Date(l.createdAt) - fmt.toDate(0)) / 864e5 : l.at ?? 0; return a > -days + size * i && a <= -days + size * (i + 1); }).reduce((a, l) => a + Math.abs(signed(l)), 0) / 1000);
      return {
        kpis: [{ label: 'Money in (credits)', icon: 'arrow-down-left', prefix: '₹', value: sumT('Credit'), tone: 'success' }, { label: 'Money out (debits)', icon: 'arrow-up-right', prefix: '₹', value: sumT('Debit'), tone: 'danger' }, { label: 'Adjustments', icon: 'scale', prefix: '₹', value: sumT('Adjustment'), tone: 'warning' }, { label: 'Credit outstanding', icon: 'credit-card', prefix: '₹', value: wallets.reduce((a, w) => a + (w.creditUsed || 0), 0), tone: 'info' }],
        chart: { type: 'line', data: { labels: lab, datasets: [['Credit', C.ok], ['Debit', C.bad], ['Adjustment', C.warn]].map(([t, c]) => ({ label: t, data: by(t), borderColor: c, backgroundColor: c, tension: 0.35, pointRadius: 3 })) }, options: { scales: { y: { title: { display: true, text: '₹ thousand' } }, x: { grid: { display: false } } } } },
        note: 'Ledger movements in the period (all wallets).',
        cols: [['date', 'Date'], ['id', 'Entry'], ['acct', 'Account'], ['reason', 'Description'], ['type', 'Type'], ['amt', 'Amount', fmt.inr]],
        rows: ls.map((l) => ({ date: fmt.date(l.createdAt ? new Date(l.createdAt) : fmt.toDate(l.at ?? 0), { short: true }), sort: l.createdAt ? new Date(l.createdAt) : fmt.toDate(l.at ?? 0), id: l.id, acct: wallets.find((w) => w.id === l.wallet)?.owner || l.wallet, reason: l.reason, type: l.type, amt: signed(l) })).sort((a, b) => b.sort - a.sort),
      };
    },
    tasks() {
      const ts = tasks.filter((t) => (t.createdOffset ?? 0) >= -days || t.status !== 'Completed');
      const team = emps.filter((x) => x.status === 'Active' && ts.some((t) => t.assignee === x.id));
      const rows = team.map((x) => { const mine = ts.filter((t) => t.assignee === x.id); const done = mine.filter((t) => t.status === 'Completed'); const over = mine.filter((t) => t.status !== 'Completed' && (t.due ?? 0) < 0); return { name: x.name, role: x.role, n: mine.length, done: done.length, open: mine.length - done.length, over: over.length, rate: pct(done.length, mine.length) }; }).sort((a, b) => b.n - a.n);
      return {
        kpis: [{ label: 'Tasks', icon: 'check-square', value: ts.length, tone: 'info' }, { label: 'Completed', icon: 'check', value: ts.filter((t) => t.status === 'Completed').length, tone: 'success' }, { label: 'Overdue', icon: 'alarm-clock', value: ts.filter((t) => t.status !== 'Completed' && (t.due ?? 0) < 0).length, tone: 'danger' }, { label: 'Completion rate', icon: 'percent', value: pct(ts.filter((t) => t.status === 'Completed').length, ts.length), suffix: '%', tone: 'gold' }],
        chart: { type: 'bar', data: { labels: rows.map((r) => r.name.split(' ')[0]), datasets: [{ label: 'Completed', data: rows.map((r) => r.done), backgroundColor: C.ok, stack: 's', borderRadius: 4 }, { label: 'Open', data: rows.map((r) => r.open - r.over), backgroundColor: C.sky, stack: 's', borderRadius: 4 }, { label: 'Overdue', data: rows.map((r) => r.over), backgroundColor: C.bad, stack: 's', borderRadius: 4 }] }, options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { precision: 0 } } } } },
        note: 'Tasks created in the period plus everything still open, by assignee.',
        cols: [['name', 'Employee'], ['role', 'Role'], ['n', 'Tasks'], ['done', 'Completed'], ['open', 'Open'], ['over', 'Overdue'], ['rate', 'Completion', (v) => `${v}%`]],
        rows,
      };
    },
  };

  /* ---------------- render ---------------- */
  $('[data-range]').innerHTML = `<label class="sr-only" for="rg">Date range</label><select class="select" id="rg" data-days>${RANGES.map(([d, l]) => `<option value="${d}" ${d === days ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const nav = () => { $('[data-rnav]').innerHTML = REPORTS.map(([k, l, ic]) => `<button class="reports__link ${k === key ? 'is-active' : ''}" type="button" data-r="${k}" ${k === key ? 'aria-current="page"' : ''}>${I(ic)}<span>${l}</span></button>`).join(''); };
  function draw() {
    charts.forEach((c) => c.destroy()); charts = [];
    const r = R[key]();
    current = r;
    const label = REPORTS.find(([k]) => k === key)[1];
    $('[data-report]').innerHTML = `<header class="reports__head"><div><h2 class="h4 m-0">${label}</h2><p class="text-sm text-muted m-0">${RANGES.find(([d]) => d === days)[1]} · ${fmt.date(-days)} – ${fmt.date(0)}</p></div><div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-x="csv">${I('download')} CSV</button><button class="btn btn--outline btn--sm" type="button" data-x="xlsx">${I('file-spreadsheet')} Excel</button><button class="btn btn--ghost btn--sm" type="button" data-x="print">${I('printer')} Print</button></div></header>
      <div class="kpi-grid" data-rk></div>
      <section class="card-box"><p class="text-sm text-muted m-0">${e(r.note)}</p><div class="chart chart--lg"><canvas data-rc role="img" aria-label="${e(label)} chart"></canvas></div></section>
      <section class="card-box"><div class="table-wrap"><table class="table"><caption class="sr-only">${e(label)}</caption><thead><tr>${r.cols.map(([k, l, f]) => `<th scope="col" class="${f && f !== undefined && !['name', 'src', 'ch', 'month'].includes(k) ? 'cell-num' : ''}">${l}</th>`).join('')}</tr></thead><tbody>${r.rows.length ? r.rows.slice(0, 50).map((row) => `<tr>${r.cols.map(([k, , f]) => `<td class="${f ? 'cell-num' : ''}">${k === 'status' || k === 'type' && key === 'wallet' ? crm.badge(row[k]) : e(f ? f(row[k]) : row[k] ?? '—')}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${r.cols.length}"><div class="empty"><span class="empty__icon">${I('bar-chart-3', 'icon--xl')}</span><p class="empty__title">No data in this period</p><p class="text-sm text-muted">Try a longer date range.</p></div></td></tr>`}</tbody></table></div>${r.rows.length > 50 ? `<p class="text-sm text-muted m-0 mt-2">Showing 50 of ${r.rows.length} rows — export for the full list.</p>` : ''}</section>`;
    cards.render($('[data-rk]'), 'kpi', r.kpis);
    charts.push(new Chart($('[data-rc]'), { ...r.chart, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, ...(r.chart.options?.plugins || {}) }, ...r.chart.options, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, ...(r.chart.options?.plugins || {}) } } }));
    history.replaceState(null, '', `?r=${key}&days=${days}`);
  }
  const csv = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const body = [current.cols.map(([, l]) => q(l)).join(','), ...current.rows.map((r) => current.cols.map(([k]) => q(r[k])).join(','))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' }));
    a.download = `24carat-${key}-report-${days}d.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  document.querySelector('main').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.r) { key = b.dataset.r; nav(); draw(); $('[data-report]').scrollIntoView({ block: 'nearest', behavior: motion.reduced ? 'auto' : 'smooth' }); }
    else if (b.dataset.x === 'csv') { csv(); crm.audit('Exported report', 'Report', key, 'CSV'); ui.toast(`${current.rows.length} rows exported to CSV.`, { type: 'success' }); }
    else if (b.dataset.x === 'xlsx') { crm.audit('Exported report', 'Report', key, 'Excel (demo)'); ui.toast('Exported (demo). The live system emails an .xlsx file with one sheet per section.', { type: 'info', title: 'Excel export' }); }
    else if (b.dataset.x === 'print') window.print();
  });
  $('[data-days]').addEventListener('change', (ev) => { days = +ev.target.value; draw(); });
  nav(); draw();
});
