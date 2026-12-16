/** Team overview — workload per employee (open / overdue / done this week / leads), completion bar, quick assign. Managers & admins. API: GET /api/v1/tasks/team-summary */
TCV.ready(async ({ fmt, crm, cards, motion }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const me = crm.me();
  const root = $('[data-root]');
  if (!['admin', 'manager'].includes(me.role)) {
    root.innerHTML = `<div class="card-box empty span-all"><span class="empty__icon">${I('lock', 'icon--xl')}</span><p class="empty__title">Team overview is for managers</p><p>Your role (${e(me.role)}) can see its own tasks.</p><a class="btn btn--accent" href="tasks.html">Go to my tasks</a></div>`;
    $('[data-kpis]').hidden = true;
    return;
  }
  const { employees } = await crm.load();
  async function draw() {
    const [tasks, leads] = await Promise.all([crm.list('tasks'), crm.list('leads')]);
    const open = tasks.filter((t) => t.status !== 'Completed');
    const doneWeek = (t) => t.status === 'Completed' && (t.completedAt ? new Date(t.completedAt) > fmt.toDate(-7) : t.due >= -7);
    await cards.render($('[data-kpis]'), 'kpi', [
      { label: 'Open tasks', icon: 'list-todo', value: open.length, tone: 'info', trend: `${open.filter((t) => t.due === 0).length} due today`, trendLabel: '' },
      { label: 'Overdue', icon: 'alarm-clock', value: open.filter((t) => t.due < 0).length, tone: 'danger', trend: 'Needs attention', trendLabel: '' },
      { label: 'Completed · 7 days', icon: 'circle-check', value: tasks.filter(doneWeek).length, tone: 'success', trend: `${Math.round((tasks.filter((t) => t.status === 'Completed').length / tasks.length) * 100)}%`, trendLabel: 'overall completion' },
      { label: 'On hold', icon: 'clock', value: tasks.filter((t) => t.status === 'On Hold').length, tone: 'gold', trend: 'Waiting on others', trendLabel: '' },
    ]);
    motion.refresh($('[data-kpis]'));
    root.innerHTML = employees.map((p) => {
      const mine = tasks.filter((t) => t.assignee === p.id);
      const o = mine.filter((t) => t.status !== 'Completed');
      const od = o.filter((t) => t.due < 0).length;
      const done = mine.filter((t) => t.status === 'Completed').length;
      const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
      const nl = leads.filter((l) => l.assignedTo === p.id && !['Won', 'Lost'].includes(l.stage)).length;
      const load = o.length >= 6 ? 'High load' : o.length >= 3 ? 'Balanced' : 'Has capacity';
      return `<article class="member"><div class="member__top">${crm.ava(p.id, 'lg')}<div><strong>${e(p.name)}</strong><small>${e(p.title)} · ${e(p.office)}</small></div>${p.status !== 'Active' ? crm.badge(p.status) : `<span class="badge ${o.length >= 6 ? 'badge--danger' : o.length >= 3 ? 'badge--info' : 'badge--success'}">${load}</span>`}</div>
        <div class="member__stats"><div><strong>${o.length}</strong><small>Open</small></div><div class="${od ? 'is-bad' : ''}"><strong>${od}</strong><small>Overdue</small></div><div><strong>${mine.filter(doneWeek).length}</strong><small>Done 7d</small></div><div><strong>${nl}</strong><small>Leads</small></div></div>
        <div class="member__bar"><small><span>Completion</span><span>${pct}%</span></small><div class="progress"><div class="progress__bar" style="width:${pct}%"></div></div></div>
        <ul class="mini-list">${o.sort((a, b) => a.due - b.due).slice(0, 3).map((t) => `<li><div class="mini-list__main"><a href="task.html?id=${t.id}">${e(t.title)}</a><small>${crm.prio(t.priority)}</small></div><span class="mini-list__end ${t.due < 0 ? 'overdue' : t.due === 0 ? 'due-today' : ''}">${crm.when(t.due)}</span></li>`).join('') || '<li class="text-sm text-muted">No open tasks.</li>'}</ul>
        <div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-assign="${p.id}" ${p.status !== 'Active' ? 'disabled' : ''}>${I('plus')} Assign task</button><a class="btn btn--ghost btn--sm" href="tasks.html?view=list" data-who="${p.id}">View all</a></div></article>`;
    }).join('');
  }
  await draw();
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('[data-assign]');
    if (a) return crm.newTask({ assignee: a.dataset.assign, due: 1 });
    if (ev.target.closest('[data-new-task]')) return crm.newTask();
    const w = ev.target.closest('[data-who]');
    if (w) TCV.store.set('task_filters', { scope: 'all', who: w.dataset.who, prio: '', due: '' });
  });
  document.addEventListener('tcv:crm-created', draw);
  if (window.gsap && !motion.reduced) gsap.from('.member', { autoAlpha: 0, y: 14, stagger: 0.05, duration: 0.4, clearProps: 'all' });
});
