/** Task detail — status, assignee, priority, due + reminder, checklist, comments, related record link, delete. API: GET/PATCH/DELETE /api/v1/tasks/:id · POST /api/v1/tasks/:id/comments */
TCV.ready(async ({ fmt, crm, api, ui, motion, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const { employees } = await crm.load();
  const me = crm.me();
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  let t;
  const get = async () => (t = (await crm.list('tasks')).find((x) => x.id === id && !x.deleted));
  if (!(await get())) { root.innerHTML = `<div class="card-box empty span-all"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Task ${e(id || '')} not found</p><a class="btn btn--accent" href="tasks.html">Back to tasks</a></div>`; return; }
  const relLink = (r) => !r ? '—' : /^L-/.test(r) ? `<a class="link" href="lead.html?id=${r}">${r}</a>` : /^C-/.test(r) ? `<a class="link" href="customer.html?id=${r}">${r}</a>` : /^TCV-/.test(r) ? `<a class="link" href="booking.html?id=${r}">${r}</a>` : /^CP-/.test(r) ? `<a class="link" href="custom-package.html?id=${r}">${r}</a>` : e(r);
  const save = async (patch, msg) => { await api.update('tasks', t.id, patch); crm.audit('Updated', 'Task', t.id, msg || Object.keys(patch).join(', ')); await get(); render(); if (msg) ui.toast(msg, { type: 'success' }); };
  function render() {
    document.title = `${t.title} · ${t.id} · CRM · 24 Carat Vacations`;
    $('[data-h1]').textContent = t.title;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${t.id}</span>`;
    $('[data-actions]').innerHTML = `${t.status !== 'Completed' ? `<button class="btn btn--accent btn--sm" type="button" data-complete>${I('check')} Mark complete</button>` : `<button class="btn btn--outline btn--sm" type="button" data-reopen>${I('rotate-ccw')} Reopen</button>`}<button class="btn btn--ghost btn--sm" type="button" data-del>${I('trash-2')} Delete</button>`;
    const cl = t.checklist || [];
    root.innerHTML = `<div class="detail__main">
      <section class="card-box"><div class="card-box__head"><h2>${crm.badge(t.status)} ${crm.prio(t.priority)}</h2><span class="text-sm ${t.status !== 'Completed' && t.due < 0 ? 'overdue' : 'text-muted'}">${I('calendar-clock')} Due ${crm.when(t.due)}${t.status !== 'Completed' && t.due < 0 ? ' · overdue' : ''}</span></div>
        <form class="stack" data-desc><label class="field__label" for="td">Description</label><textarea class="textarea" id="td" name="d" rows="4">${e(t.description || '')}</textarea><div><button class="btn btn--outline btn--sm" type="submit">Save description</button></div></form></section>
      <section class="card-box"><div class="card-box__head"><h2>Checklist</h2><span class="text-sm text-muted">${cl.filter((c) => c.done).length}/${cl.length} done</span></div>
        ${cl.length ? `<div class="progress mb-4"><div class="progress__bar" style="width:${Math.round((cl.filter((c) => c.done).length / cl.length) * 100)}%"></div></div>` : ''}
        <ul class="checklist">${cl.map((c, i) => `<li><label><input type="checkbox" data-ck="${i}" ${c.done ? 'checked' : ''}><span>${e(c.text)}</span></label></li>`).join('')}</ul>
        <form class="cluster mt-3" data-addck><label class="sr-only" for="ck-n">New item</label><input class="input" id="ck-n" name="x" placeholder="Add an item"><button class="btn btn--ghost btn--sm" type="submit">${I('plus')} Add</button></form></section>
      <section class="card-box"><div class="card-box__head"><h2>Comments</h2></div>
        <ul class="feed">${(t.comments || []).map((c) => `<li><span class="feed__ico">${crm.ava(c.by)}</span><div><p>${e(c.text)}</p><small>${crm.who(c.by)} · ${fmt.ago(c.at ? new Date(c.at) : fmt.toDate(c.atOffset ?? 0))}</small></div></li>`).join('') || '<li class="text-sm text-muted">No comments yet.</li>'}</ul>
        <form class="composer mt-3" data-cm><label class="sr-only" for="cm-x">Comment</label><textarea class="textarea" id="cm-x" name="x" rows="2" placeholder="Write a comment — mention a booking or lead ID"></textarea><div><button class="btn btn--primary btn--sm" type="submit">${I('send')} Comment</button></div></form></section></div>
    <aside class="detail__side"><section class="card-box"><div class="card-box__head"><h2>Details</h2></div><div class="stack">
      <div class="field"><label class="field__label" for="t-s">Status</label><select class="select" id="t-s" data-p="status">${crm.opts(['To Do', 'In Progress', 'On Hold', 'Completed'], t.status)}</select></div>
      <div class="field"><label class="field__label" for="t-a">Assignee</label><select class="select" id="t-a" data-p="assignee">${crm.opts(employees.map((x) => [x.id, x.name + (x.status !== 'Active' ? ' (' + x.status + ')' : '')]), t.assignee)}</select></div>
      <div class="field"><label class="field__label" for="t-p">Priority</label><select class="select" id="t-p" data-p="priority">${crm.opts(['Low', 'Medium', 'High', 'Urgent'], t.priority)}</select></div>
      <div class="field"><label class="field__label" for="t-d">Due date</label><input class="input" id="t-d" data-p="due" data-date value="${fmt.iso(t.due)}"></div>
      <div class="field"><label class="field__label" for="t-r">Reminder</label><select class="select" id="t-r" data-p="reminderOffset">${crm.opts([['', 'None'], [String(t.due), 'On due date, 10:00'], [String(t.due - 1), '1 day before']], t.reminderOffset == null ? '' : String(t.reminderOffset))}</select></div>
      <dl class="kv"><dt>Related</dt><dd>${relLink(t.related)}</dd><dt>Created by</dt><dd>${crm.who(t.createdBy)}</dd><dt>Created</dt><dd>${fmt.date(crm.relDate(t))}</dd>${t.completedAt ? `<dt>Completed</dt><dd>${fmt.date(new Date(t.completedAt))}</dd>` : ''}</dl></div></section></aside>`;
    ui.bind(root);
  }
  render();
  document.addEventListener('change', async (ev) => {
    const p = ev.target.closest('[data-p]');
    if (p) {
      const k = p.dataset.p;
      let v = p.value;
      if (k === 'due') v = Math.round((new Date(v) - fmt.toDate(0)) / 864e5);
      if (k === 'reminderOffset') v = v === '' ? null : +v;
      return save({ [k]: v, ...(k === 'status' && v === 'Completed' ? { completedAt: new Date().toISOString() } : {}) }, `${{ status: 'Status', assignee: 'Assignee', priority: 'Priority', due: 'Due date', reminderOffset: 'Reminder' }[k]} updated.`);
    }
    const ck = ev.target.closest('[data-ck]');
    if (ck) { const cl = [...t.checklist]; cl[+ck.dataset.ck] = { ...cl[+ck.dataset.ck], done: ck.checked }; save({ checklist: cl }); }
  });
  document.addEventListener('submit', async (ev) => {
    const f = ev.target;
    if (!f.matches('[data-desc],[data-addck],[data-cm]')) return;
    ev.preventDefault();
    if (f.matches('[data-desc]')) return save({ description: f.d.value }, 'Description saved.');
    const x = f.x.value.trim();
    if (!x) return;
    if (f.matches('[data-addck]')) return save({ checklist: [...(t.checklist || []), { text: x, done: false }] });
    await save({ comments: [...(t.comments || []), { at: new Date().toISOString(), by: me.id, text: x }] }, 'Comment posted.');
  });
  document.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-complete]')) return save({ status: 'Completed', completedAt: new Date().toISOString() }, 'Task completed.');
    if (ev.target.closest('[data-reopen]')) return save({ status: 'To Do', completedAt: null }, 'Task reopened.');
    if (ev.target.closest('[data-del]') && (await ui.confirm({ title: `Delete ${t.id}?`, message: 'The task and its comments will be removed. This is recorded in the audit log.', confirmText: 'Delete task', danger: true }))) {
      await api.update('tasks', t.id, { deleted: true });
      crm.audit('Deleted', 'Task', t.id, t.title);
      store.set('flash', 'Task deleted.');
      location.href = 'tasks.html';
    }
  });
  if (window.gsap && !motion.reduced) gsap.from('.card-box', { autoAlpha: 0, y: 12, stagger: 0.05, duration: 0.4, clearProps: 'all' });
});
