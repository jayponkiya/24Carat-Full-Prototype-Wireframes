/**
 * CRM dashboard — KPIs (period switch), revenue trend, leads by stage, bookings by channel, team activity,
 * my tasks (tick to complete), pending approvals, recent bookings. Sales role sees its own pipeline.
 * API: GET /api/v1/dashboard?period=30
 */
TCV.ready(async ({ fmt, crm, cards, api, ui, motion }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  await crm.load();
  const me = crm.me();
  const own = me.role === 'sales';
  const [leadsAll, tasks, bookings, cps, partners, docs, { data: M }] = await Promise.all(['leads', 'tasks', 'bookings', 'custompackages', 'partners', 'documents'].map(crm.list).concat(api.get('metrics', {}, { delay: false })));
  const leads = own ? leadsAll.filter((l) => l.assignedTo === me.id || !l.assignedTo) : leadsAll;
  const hr = new Date().getHours();
  $('[data-h1]').textContent = `Good ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}, ${me.name.split(' ')[0]}`;
  $('[data-sub]').textContent = `${fmt.date(0)} · ${own ? 'Your pipeline and tasks' : 'Sales and operations across all channels'}`;
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const C = { navy: css('--brand-navy'), deep: css('--brand-navy-deep'), gold: css('--brand-gold'), sky: css('--brand-sky'), ok: css('--success'), warn: css('--warning'), bad: css('--danger'), info: css('--info'), ink3: css('--ink-3'), line: css('--line-2') };
  const created = (r) => Math.round((crm.relDate(r) - fmt.toDate(0)) / 864e5);
  let period = 30;

  function kpis() {
    const inP = (r, p = period) => created(r) >= -p;
    const prev = (r) => created(r) < -period && created(r) >= -2 * period;
    const rev = (arr) => arr.filter((b) => b.status !== 'Cancelled').reduce((a, b) => a + (b.paid || 0), 0);
    const mRev = M.months.slice(-Math.max(1, Math.round(period / 30))).reduce((a, m) => a + m.b2c + m.b2b + m.crm, 0) * (period < 30 ? period / 30 : 1);
    const revNow = Math.round(mRev + rev(bookings.filter((b) => inP(b))));
    const revPrev = Math.round(M.months.slice(-2 * Math.max(1, Math.round(period / 30)), -Math.max(1, Math.round(period / 30))).reduce((a, m) => a + m.b2c + m.b2b + m.crm, 0) * (period < 30 ? period / 30 : 1) + rev(bookings.filter(prev)));
    const nl = leads.filter((l) => inP(l)).length;
    const nlPrev = leads.filter(prev).length || 1;
    const won = leads.filter((l) => l.stage === 'Won').length;
    const closed = leads.filter((l) => ['Won', 'Lost'].includes(l.stage)).length || 1;
    const myOpen = tasks.filter((t) => t.assignee === me.id && t.status !== 'Completed');
    const od = myOpen.filter((t) => t.due < 0).length;
    const pct = (a, b) => `${a >= b ? '+' : ''}${Math.round(((a - b) / (b || 1)) * 100)}%`;
    const rows = [
      { label: own ? 'Pipeline value' : `Revenue · ${period} days`, icon: 'indian-rupee', prefix: '₹', value: own ? leads.filter((l) => !['Won', 'Lost'].includes(l.stage)).reduce((a, l) => a + (l.budget || 0), 0) : revNow, tone: 'gold', trend: own ? `${leads.filter((l) => !['Won', 'Lost'].includes(l.stage)).length} open` : pct(revNow, revPrev), trendLabel: own ? 'leads' : 'vs previous' },
      { label: `New leads · ${period} days`, icon: 'inbox', value: nl, tone: 'info', trend: pct(nl, nlPrev), trendLabel: 'vs previous' },
      { label: 'Win rate', icon: 'trophy', value: Math.round((won / closed) * 100), suffix: '%', tone: 'success', trend: `${won} won`, trendLabel: `of ${closed} closed` },
      { label: 'My open tasks', icon: 'list-todo', value: myOpen.length, tone: od ? 'danger' : '', trend: od ? `${od} overdue` : 'On track', dir: od ? 'down' : 'up', trendLabel: od ? 'need attention' : 'nothing overdue' },
    ];
    return cards.render($('[data-kpis]'), 'kpi', rows).then(() => motion.refresh($('[data-kpis]')));
  }

  const panel = (cls, title, sub, body, act = '') => `<section class="panel ${cls}"><div class="panel__head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${act}</div>${body}</section>`;
  const myTasks = tasks.filter((t) => t.assignee === me.id && t.status !== 'Completed').sort((a, b) => a.due - b.due).slice(0, 6);
  const approvals = [
    ...partners.filter((p) => p.status === 'Pending approval').map((p) => ({ i: 'handshake', t: `${p.company} — partner approval`, s: `${p.type} · ${p.city}`, h: `partner.html?id=${p.id}`, perm: 'partners' })),
    ...docs.filter((d) => d.status === 'Under review' || d.status === 'Uploaded').map((d) => ({ i: 'file-check', t: `${d.type} · ${d.traveller || d.customer || ''}`, s: `${d.id} · ${d.bookingId}`, h: `documents.html?id=${d.id}`, perm: 'documents' })),
    ...cps.filter((c) => ['Requested', 'In review'].includes(c.status)).map((c) => ({ i: 'sparkles', t: `Custom plan ${c.id} · ${c.name || c.customer || ''}`, s: `${c.status} · ${(c.destinations || []).join(', ')}`, h: `custom-package.html?id=${c.id}`, perm: 'custom_packages' })),
    ...bookings.filter((b) => ['Amendment requested', 'Cancel requested'].includes(b.status)).map((b) => ({ i: 'ticket', t: `${b.status} · ${b.id}`, s: `${b.customer} · ${b.title}`, h: `booking.html?id=${b.id}`, perm: 'bookings' })),
  ].filter((a) => TCV.auth.can(a.perm));
  const recent = bookings.slice().sort((a, b) => crm.relDate(b) - crm.relDate(a)).slice(0, 6);

  $('[data-dash]').innerHTML = [
    panel('panel--8', 'Revenue trend', 'Last 12 months by channel (₹ lakh)', '<div class="chart"><canvas data-c="rev" role="img" aria-label="Revenue by month and channel"></canvas></div>', `<a class="link text-sm" href="reports.html">Full report</a>`),
    panel('panel--4', 'Leads by stage', own ? 'Your leads + unassigned' : 'All open and closed leads', '<div class="chart chart--sm"><canvas data-c="stage" role="img" aria-label="Leads by stage"></canvas></div>', `<a class="link text-sm" href="leads.html?view=board">Pipeline</a>`),
    panel('panel--4', 'Bookings by channel', 'Last 12 months', '<div class="chart chart--sm"><canvas data-c="chan" role="img" aria-label="Bookings by channel"></canvas></div>'),
    panel('panel--8', 'Team activity', 'Leads handled this month — quoted vs won', '<div class="chart chart--sm"><canvas data-c="team" role="img" aria-label="Team activity"></canvas></div>', `<a class="link text-sm" href="team.html">Team overview</a>`),
    panel('panel--4', 'My tasks', `${myTasks.length} open · tick to complete`, `<ul class="mini-list" data-mytasks>${myTasks.length ? myTasks.map((t) => `<li><button class="check-task" type="button" data-done="${t.id}" aria-label="Mark “${e(t.title)}” complete">${I('check')}</button><div class="mini-list__main"><a href="task.html?id=${t.id}">${e(t.title)}</a><small>${t.related ? e(t.related) + ' · ' : ''}${crm.prio(t.priority)}</small></div><span class="mini-list__end ${t.due < 0 ? 'overdue' : t.due === 0 ? 'due-today' : ''}">${crm.when(t.due)}</span></li>`).join('') : `<li class="empty"><p>No open tasks — nice work.</p></li>`}</ul>`, `<button class="btn btn--ghost btn--sm" type="button" data-add-task>${I('plus')} Task</button>`),
    panel('panel--4', 'Pending approvals', approvals.length ? `${approvals.length} items waiting` : 'Nothing waiting', `<ul class="mini-list">${approvals.slice(0, 6).map((a) => `<li><span class="notif-list__ico">${I(a.i)}</span><div class="mini-list__main"><a href="${a.h}">${e(a.t)}</a><small>${e(a.s)}</small></div>${I('chevron-right')}</li>`).join('') || '<li class="empty"><p>All clear.</p></li>'}</ul>`),
    panel('panel--4', 'Recent bookings', 'Newest first', `<ul class="mini-list">${recent.map((b) => `<li><div class="mini-list__main"><a href="${TCV.auth.can('bookings') ? 'booking.html' : 'customer.html'}?id=${TCV.auth.can('bookings') ? b.id : b.customerId}">${e(b.customer)}</a><small>${b.id} · ${e(b.title)}</small></div><div class="mini-list__end"><strong>${fmt.inr(b.amount)}</strong>${crm.badge(b.status)}</div></li>`).join('')}</ul>`, `<a class="link text-sm" href="bookings.html">All</a>`),
  ].join('');
  ui.bind($('[data-dash]'));

  /* charts */
  if (window.Chart) {
    Chart.defaults.font.family = css('--font-body') || 'Inter, sans-serif';
    Chart.defaults.color = C.ink3;
    Chart.defaults.animation = motion.reduced ? false : { duration: 900, easing: 'easeOutQuart' };
    const grid = { color: C.line };
    const mLabel = (m) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + m.monthOffset); return d.toLocaleDateString('en-IN', { month: 'short' }); };
    const lakh = (v) => +(v / 100000).toFixed(1);
    new Chart($('[data-c=rev]'), { type: 'bar', data: { labels: M.months.map(mLabel), datasets: [['Website (B2C)', 'b2c', C.navy], ['Partners (B2B)', 'b2b', C.gold], ['Sales desk (CRM)', 'crm', C.sky]].map(([label, k, color]) => ({ label, data: M.months.map((m) => lakh(m[k])), backgroundColor: color, borderRadius: 6, maxBarThickness: 34 })) }, options: { maintainAspectRatio: false, scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid, ticks: { callback: (v) => '₹' + v + 'L' } } }, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ₹${c.raw} L` } } } } });
    const ST = ['New', 'Contacted', 'Quoted', 'Follow-up', 'Won', 'Lost'];
    new Chart($('[data-c=stage]'), { type: 'doughnut', data: { labels: ST, datasets: [{ data: ST.map((s) => leads.filter((l) => l.stage === s).length), backgroundColor: [C.info, C.navy, C.gold, C.warn, C.ok, C.bad], borderWidth: 2 }] }, options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 8 } } }, onClick: (_, el) => { if (el[0]) location.href = `leads.html?stage=${encodeURIComponent(ST[el[0].index])}`; } } });
    const sum = (k) => M.months.reduce((a, m) => a + m[k], 0);
    new Chart($('[data-c=chan]'), { type: 'pie', data: { labels: ['Website (B2C)', 'Partners (B2B)', 'Sales desk (CRM)'], datasets: [{ data: [sum('b2c'), sum('b2b'), sum('crm')].map(lakh), backgroundColor: [C.navy, C.gold, C.sky], borderWidth: 2 }] }, options: { maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: { callbacks: { label: (c) => `${c.label}: ₹${c.raw} L` } } } } });
    const team = crm.load && (await crm.load()).employees.filter((x) => x.role === 'sales' || x.role === 'manager');
    new Chart($('[data-c=team]'), { type: 'bar', data: { labels: team.map((t) => t.name.split(' ')[0]), datasets: [{ label: 'Leads handled', data: team.map((t) => leadsAll.filter((l) => l.assignedTo === t.id).length + 4), backgroundColor: C.sky, borderRadius: 6, maxBarThickness: 26 }, { label: 'Quoted', data: team.map((t) => leadsAll.filter((l) => l.assignedTo === t.id && ['Quoted', 'Follow-up', 'Won'].includes(l.stage)).length + 2), backgroundColor: C.gold, borderRadius: 6, maxBarThickness: 26 }, { label: 'Won', data: team.map((t) => leadsAll.filter((l) => l.assignedTo === t.id && l.stage === 'Won').length + 1), backgroundColor: C.ok, borderRadius: 6, maxBarThickness: 26 }] }, options: { maintainAspectRatio: false, scales: { x: { grid: { display: false } }, y: { grid, ticks: { precision: 0 } } }, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } } } });
  }

  await kpis();
  document.querySelector('[data-period]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-p]');
    if (!b) return;
    period = +b.dataset.p;
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    kpis();
  });
  $('[data-dash]').addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-add-task]')) return crm.newTask();
    const d = ev.target.closest('[data-done]');
    if (!d) return;
    d.classList.add('is-done');
    d.closest('li').classList.add('is-done-row');
    await api.update('tasks', d.dataset.done, { status: 'Completed', completedAt: new Date().toISOString() }); // API: PATCH /api/v1/tasks/:id
    crm.audit('Completed', 'Task', d.dataset.done);
    ui.toast(`${d.dataset.done} marked complete.`, { type: 'success' });
  });
  document.addEventListener('tcv:crm-created', () => setTimeout(() => location.reload(), 900));
  if (window.gsap && !motion.reduced) gsap.from('.panel', { autoAlpha: 0, y: 16, stagger: 0.05, duration: 0.45, clearProps: 'all' });
});
