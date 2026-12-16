/**
 * Tasks — drag board (To Do / In Progress / On Hold / Completed, order persisted) + list view, filters
 * (mine/team, assignee, priority, due), new-task drawer, quick status change. API: GET/PATCH /api/v1/tasks
 */
TCV.ready(async ({ fmt, crm, api, ui, table, motion, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = crm.I;
  const COLS = ['To Do', 'In Progress', 'On Hold', 'Completed'];
  const { employees } = await crm.load();
  const me = crm.me();
  const lead = ['admin', 'manager'].includes(me.role);
  if (!lead) $('[data-team-link]').hidden = true;
  let tasks = [];
  const F = store.get('task_filters', { scope: lead ? 'all' : 'mine', who: '', prio: '', due: '' });
  const load = async () => { tasks = (await crm.list('tasks')).map((t) => ({ ...t, ownerName: crm.who(t.assignee) })); };
  await load();
  $('[data-tfilters]').innerHTML = `<div class="seg" role="group" aria-label="Scope"><button type="button" data-scope="mine" aria-pressed="${F.scope === 'mine'}">My tasks</button><button type="button" data-scope="all" aria-pressed="${F.scope === 'all'}">Team</button></div>
    <label class="sr-only" for="tf-w">Assignee</label><select class="select select--sm" id="tf-w" data-f="who"><option value="">Anyone</option>${crm.opts(employees.map((x) => [x.id, x.name]), F.who)}</select>
    <label class="sr-only" for="tf-p">Priority</label><select class="select select--sm" id="tf-p" data-f="prio"><option value="">Any priority</option>${crm.opts(['Urgent', 'High', 'Medium', 'Low'], F.prio)}</select>
    <label class="sr-only" for="tf-d">Due</label><select class="select select--sm" id="tf-d" data-f="due"><option value="">Any due date</option>${crm.opts([['overdue', 'Overdue'], ['today', 'Due today'], ['week', 'Next 7 days']], F.due)}</select>
    <span class="text-sm text-muted" data-tcount></span>`;
  const view = () => tasks.filter((t) => (F.scope === 'all' || t.assignee === me.id) && (!F.who || t.assignee === F.who) && (!F.prio || t.priority === F.prio) && (!F.due || (F.due === 'overdue' ? t.due < 0 && t.status !== 'Completed' : F.due === 'today' ? t.due === 0 : t.due >= 0 && t.due <= 7)));
  const dueCls = (t) => (t.status === 'Completed' ? 'text-muted' : t.due < 0 ? 'overdue' : t.due === 0 ? 'due-today' : 'text-muted');
  const card = (t) => `<article class="bcard" data-id="${t.id}">
    <div class="bcard__top"><span class="bcard__id">${t.id}${t.related ? ' · ' + e(t.related) : ''}</span>${crm.prio(t.priority)}</div>
    <a class="bcard__title" href="task.html?id=${t.id}">${e(t.title)}</a>
    <div class="bcard__foot"><small class="${dueCls(t)}">${I('calendar-clock')} ${crm.when(t.due)}</small><span class="cluster">${(t.comments || []).length ? `<small class="text-muted">${I('message-square')}${t.comments.length}</small>` : ''}${(t.checklist || []).length ? `<small class="text-muted">${I('list-checks')}${t.checklist.filter((c) => c.done).length}/${t.checklist.length}</small>` : ''}${crm.ava(t.assignee)}</span></div>
    <div class="bcard__move"><label class="sr-only" for="mv-${t.id}">Status of ${e(t.title)}</label><select class="select select--sm" id="mv-${t.id}" data-move="${t.id}">${COLS.map((s) => `<option ${s === t.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div></article>`;
  function board() {
    const rows = view();
    $('[data-tcount]').textContent = `${rows.length} task${rows.length === 1 ? '' : 's'} · ${rows.filter((t) => t.due < 0 && t.status !== 'Completed').length} overdue`;
    $('[data-board-view]').innerHTML = COLS.map((s) => { const g = rows.filter((t) => t.status === s).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); return `<section class="board__col" data-stage="${s}" aria-label="${s}"><header class="board__head"><h2>${s} <span class="tabs__count">${g.length}</span></h2>${s === 'To Do' ? `<button class="icon-btn" type="button" data-new-task aria-label="Add task">${I('plus')}</button>` : ''}</header><div class="board__list" data-col="${s}">${g.map(card).join('') || '<p class="board__empty">Drop tasks here</p>'}</div></section>`; }).join('');
    if (window.Sortable) $$('[data-col]').forEach((el) => Sortable.create(el, { group: 'tasks', animation: motion.reduced ? 0 : 180, ghostClass: 'sortable-ghost', chosenClass: 'sortable-chosen', filter: '.board__empty, select', preventOnFilter: false, onEnd: (ev) => move(ev.item.dataset.id, ev.to.dataset.col, ev.to) }));
  }
  async function move(id, status, colEl) {
    const t = tasks.find((x) => x.id === id);
    const ids = colEl ? $$('.bcard', colEl).map((c) => c.dataset.id) : [id];
    for (const [i, cid] of ids.entries()) if (cid !== id) await api.update('tasks', cid, { order: i });
    await api.update('tasks', id, { status, order: Math.max(0, ids.indexOf(id)), ...(status === 'Completed' ? { completedAt: new Date().toISOString() } : {}) }); // API: PATCH /api/v1/tasks/:id
    if (t.status !== status) { crm.audit('Status changed', 'Task', id, `${t.status} → ${status}`); ui.toast(`${id} → ${status}`, { type: 'success' }); }
    await refresh();
  }
  const cols = [
    { key: 'title', label: 'Task', sort: true, render: (t) => `<a class="cell-strong" href="task.html?id=${t.id}">${e(t.title)}</a><br><small class="text-muted">${t.id}${t.related ? ' · ' + e(t.related) : ''}</small>` },
    { key: 'ownerName', label: 'Assignee', sort: true, render: (t) => crm.person(t.assignee) },
    { key: 'priority', label: 'Priority', sort: true, render: (t) => crm.prio(t.priority) },
    { key: 'due', label: 'Due', sort: true, render: (t) => `<span class="${dueCls(t)}">${crm.when(t.due)}</span>` },
    { key: 'status', label: 'Status', sort: true, render: (t) => crm.badge(t.status) },
  ];
  const tb = table($('[data-table]'), { rows: view(), columns: cols, perPage: 12, searchKeys: ['id', 'title', 'related', 'ownerName'] });
  $('[data-bulk-actions]').innerHTML = `<label class="sr-only" for="bk-s">Set status</label><select class="select select--sm" id="bk-s" data-bs><option value="">Set status…</option>${crm.opts(COLS)}</select><label class="sr-only" for="bk-a">Reassign</label><select class="select select--sm" id="bk-a" data-ba><option value="">Reassign to…</option>${crm.opts(employees.map((x) => [x.id, x.name]))}</select>`;
  const bulk = async (patch, label) => { const ids = tb.selected(); for (const id of ids) await api.update('tasks', id, patch); crm.audit('Bulk update', 'Task', ids.join(', '), label); ui.toast(`${ids.length} tasks updated · ${label}`, { type: 'success' }); tb.clearSelection(); refresh(); };
  $('[data-bs]').addEventListener('change', (ev) => { if (ev.target.value) bulk({ status: ev.target.value }, ev.target.value); ev.target.value = ''; });
  $('[data-ba]').addEventListener('change', (ev) => { if (ev.target.value) bulk({ assignee: ev.target.value }, 'to ' + crm.who(ev.target.value)); ev.target.value = ''; });
  async function refresh() { await load(); board(); tb.setRows(view()); }
  $('[data-tfilters]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-scope]'); if (!b) return; F.scope = b.dataset.scope; $$('[data-scope]').forEach((x) => x.setAttribute('aria-pressed', x === b)); store.set('task_filters', F); refresh(); });
  $('[data-tfilters]').addEventListener('change', (ev) => { const s = ev.target.closest('[data-f]'); if (!s) return; F[s.dataset.f] = s.value; store.set('task_filters', F); refresh(); });
  $('[data-board-view]').addEventListener('change', (ev) => { const s = ev.target.closest('[data-move]'); if (s) move(s.dataset.move, s.value, null); });
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-new-task]')) crm.newTask(); });
  const setView = (v) => { $$('[data-view] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); $('[data-list-view]').hidden = v !== 'list'; $('[data-board-view]').hidden = v !== 'board'; store.set('tasks_view', v); };
  $('[data-view]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-v]'); if (b) setView(b.dataset.v); });
  document.addEventListener('tcv:crm-created', refresh);
  board();
  setView(new URLSearchParams(location.search).get('view') || store.get('tasks_view', 'board'));
  if (window.gsap && !motion.reduced) gsap.from('.bcard', { autoAlpha: 0, y: 10, stagger: 0.02, duration: 0.3, clearProps: 'all' });
});
