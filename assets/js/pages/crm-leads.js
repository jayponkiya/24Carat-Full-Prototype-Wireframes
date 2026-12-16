/**
 * Leads — stage strip, list (search / filters / sort / bulk assign + stage / export) and pipeline board (SortableJS drag
 * between stages, order persisted; Lost asks for a reason, Won offers conversion). ?view=board · ?stage=Quoted
 * API: GET /api/v1/leads · PATCH /api/v1/leads/:id · POST /api/v1/leads/bulk
 */
TCV.ready(async ({ fmt, crm, api, ui, table, motion, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = crm.I;
  const STAGES = ['New', 'Contacted', 'Quoted', 'Follow-up', 'Won', 'Lost'];
  const { employees } = await crm.load();
  const me = crm.me();
  const params = new URLSearchParams(location.search);
  let leads = [];
  let stageFilter = params.get('stage') || '';
  const load = async () => { leads = (await crm.list('leads')).map((l) => ({ ...l, created: crm.relDate(l), owner: l.assignedTo || '' })); };
  await load();

  /* stage strip */
  function strip() {
    $('[data-stage-strip]').innerHTML = STAGES.map((s) => { const g = leads.filter((l) => l.stage === s); return `<button class="stage-tile" type="button" data-stage="${s}" aria-pressed="${stageFilter === s}"><small>${s}</small><strong>${g.length}</strong><span>${fmt.inr(g.reduce((a, l) => a + (l.budget || 0), 0))}</span></button>`; }).join('');
  }
  $('[data-stage-strip]').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-stage]');
    if (!b) return;
    stageFilter = stageFilter === b.dataset.stage ? '' : b.dataset.stage;
    strip();
    t.setFilter('stage', stageFilter);
    board();
  });

  /* list */
  const sales = employees.filter((x) => ['sales', 'manager'].includes(x.role));
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-src">Source</label><select class="select select--sm" id="f-src" data-f-src><option value="">All sources</option>${crm.opts(crm.SOURCES)}</select>
    <label class="sr-only" for="f-own">Owner</label><select class="select select--sm" id="f-own" data-f-own><option value="">All owners</option><option value="__me">Assigned to me</option><option value="__none">Unassigned</option>${crm.opts(sales.map((x) => [x.id, x.name]))}</select>`;
  $('[data-bulk-actions]').innerHTML = `<label class="sr-only" for="b-own">Assign selected to</label><select class="select select--sm" id="b-own" data-b-own><option value="">Assign to…</option>${crm.opts(sales.map((x) => [x.id, x.name]))}</select><label class="sr-only" for="b-stage">Move selected to stage</label><select class="select select--sm" id="b-stage" data-b-stage><option value="">Move to stage…</option>${crm.opts(STAGES.filter((s) => s !== 'Lost'))}</select><button class="btn btn--glass btn--sm" type="button" data-b-clear>Clear</button>`;
  const cols = [
    { key: 'id', label: 'Lead', sort: true, render: (l) => `<a class="cell-strong" href="lead.html?id=${l.id}">${e(l.name)}</a><br><small class="text-muted">${l.id} · ${e(l.phone || '')}</small>` },
    { key: 'destination', label: 'Trip', sort: true, render: (l) => `${e(l.destination)}<br><small class="text-muted">${fmt.plural(l.pax, 'pax', 'pax')} · ${fmt.date(l.travelOffset ?? 30, { short: true })}</small>` },
    { key: 'budget', label: 'Budget', sort: true, className: 'cell-num', render: (l) => fmt.inr(l.budget || 0) },
    { key: 'source', label: 'Source', sort: true },
    { key: 'stage', label: 'Stage', sort: true, render: (l) => crm.badge(l.stage) },
    { key: 'owner', label: 'Owner', sort: true, render: (l) => crm.person(l.assignedTo) },
    { key: 'nextFollowUpOffset', label: 'Follow-up', sort: true, render: (l) => (l.nextFollowUpOffset == null ? '—' : `<span class="${l.nextFollowUpOffset < 0 ? 'overdue' : l.nextFollowUpOffset === 0 ? 'due-today' : ''}">${crm.when(l.nextFollowUpOffset)}</span>`) },
    { key: 'created', label: 'Created', sort: true, render: (l) => `<span title="${fmt.dateTime(l.created)}">${fmt.ago(l.created)}</span>` },
  ];
  const rowsFor = () => {
    const src = $('[data-f-src]').value;
    const own = $('[data-f-own]').value;
    return leads.filter((l) => (!src || l.source === src) && (!own || (own === '__me' ? l.assignedTo === me.id : own === '__none' ? !l.assignedTo : l.assignedTo === own)));
  };
  const t = table($('[data-table]'), { rows: leads, columns: cols, perPage: 12, searchKeys: ['id', 'name', 'phone', 'email', 'destination', 'city'] });
  if (stageFilter) t.setFilter('stage', stageFilter);
  $$('[data-f-src],[data-f-own]').forEach((s) => s.addEventListener('change', () => { t.setRows(rowsFor()); board(); }));
  $('[data-table-body]').addEventListener('click', (ev) => { const tr = ev.target.closest('tr[data-id]'); if (tr && !ev.target.closest('a,input,label,button')) location.href = `lead.html?id=${tr.dataset.id}`; });

  async function bulk(patchFn, label) {
    const ids = t.selected();
    if (!ids.length) return;
    for (const id of ids) {
      const l = leads.find((x) => x.id === id);
      const p = patchFn(l);
      await api.update('leads', id, { ...p, activity: [...(l.activity || []), { at: new Date().toISOString(), by: me.id, type: 'update', text: label(l) }] });
    }
    crm.audit('Bulk update', 'Lead', ids.join(', '), label({}));
    ui.toast(`${ids.length} lead${ids.length > 1 ? 's' : ''} updated.`, { type: 'success' });
    t.clearSelection();
    await refresh();
  }
  $('[data-b-own]').addEventListener('change', (ev) => { const v = ev.target.value; if (v) bulk(() => ({ assignedTo: v }), () => `Assigned to ${crm.who(v)}`); ev.target.value = ''; });
  $('[data-b-stage]').addEventListener('change', (ev) => { const v = ev.target.value; if (v) bulk(() => ({ stage: v }), () => `Stage changed to ${v}`); ev.target.value = ''; });
  $('[data-b-clear]').addEventListener('click', () => t.clearSelection());

  /* board */
  const card = (l) => `<article class="bcard" data-id="${l.id}" tabindex="-1">
    <div class="bcard__top"><span class="bcard__id">${l.id} · ${e(l.source)}</span>${l.priority === 'High' ? `<span class="prio prio--high">${I('flag')}High</span>` : ''}</div>
    <a class="bcard__title" href="lead.html?id=${l.id}">${e(l.name)}</a>
    <div class="bcard__meta"><span>${I('map-pin')}${e(l.destination)}</span><span>${I('users')}${l.pax}</span><span>${I('calendar')}${fmt.date(l.travelOffset ?? 30, { short: true })}</span></div>
    <div class="bcard__foot"><span class="bcard__amt">${fmt.inr(l.budget || 0)}</span><span class="cluster">${l.nextFollowUpOffset != null && !['Won', 'Lost'].includes(l.stage) ? `<small class="${l.nextFollowUpOffset < 0 ? 'overdue' : l.nextFollowUpOffset === 0 ? 'due-today' : 'text-muted'}">${I('calendar-clock')}${crm.when(l.nextFollowUpOffset)}</small>` : ''}${crm.ava(l.assignedTo)}</span></div>
    <div class="bcard__move"><label class="sr-only" for="mv-${l.id}">Move ${e(l.name)} to stage</label><select class="select select--sm" id="mv-${l.id}" data-move="${l.id}">${STAGES.map((s) => `<option ${s === l.stage ? 'selected' : ''}>${s}</option>`).join('')}</select></div></article>`;
  function board() {
    const rows = rowsFor();
    $('[data-board-view]').innerHTML = STAGES.filter((s) => !stageFilter || s === stageFilter).map((s) => { const g = rows.filter((l) => l.stage === s).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); return `<section class="board__col" data-stage="${s}" aria-label="${s}"><header class="board__head"><h2>${s} <span class="tabs__count">${g.length}</span></h2><small>${fmt.inr(g.reduce((a, l) => a + (l.budget || 0), 0))}</small></header><div class="board__list" data-col="${s}">${g.map(card).join('') || '<p class="board__empty">Drop leads here</p>'}</div></section>`; }).join('');
    if (window.Sortable) $$('[data-col]').forEach((el) => Sortable.create(el, { group: 'leads', animation: motion.reduced ? 0 : 180, ghostClass: 'sortable-ghost', chosenClass: 'sortable-chosen', dragClass: 'sortable-drag', filter: '.board__empty, select', preventOnFilter: false, onEnd: (ev) => moved(ev.item.dataset.id, ev.to.dataset.col, ev.to) }));
  }
  async function moved(id, stage, colEl) {
    const l = leads.find((x) => x.id === id);
    const from = l.stage;
    let extra = {};
    if (stage !== from && stage === 'Lost') {
      const reason = await askReason(l);
      if (!reason) { board(); return; }
      extra = { lostReason: reason, nextFollowUpOffset: null };
    }
    if (stage !== from && stage === 'Won') extra = { value: l.budget, nextFollowUpOffset: null };
    const ids = colEl ? $$('.bcard', colEl).map((c) => c.dataset.id) : [id];
    for (const [i, cid] of ids.entries()) if (cid !== id) await api.update('leads', cid, { order: i });
    const activity = stage !== from ? [...(l.activity || []), { at: new Date().toISOString(), by: me.id, type: stage === 'Won' ? 'won' : stage === 'Lost' ? 'lost' : 'stage', text: `Stage ${from} → ${stage}${extra.lostReason ? ' · ' + extra.lostReason : ''}` }] : l.activity;
    await api.update('leads', id, { stage, order: Math.max(0, ids.indexOf(id)), activity, ...extra }); // API: PATCH /api/v1/leads/:id
    if (stage !== from) {
      crm.audit('Stage changed', 'Lead', id, `${from} → ${stage}`);
      ui.toast(stage === 'Won' ? `${l.name} won! <a class="link" href="lead.html?id=${id}#convert">Convert to customer</a>` : `${l.name} moved to ${stage}.`, { type: 'success', html: true, title: stage === 'Won' ? 'Deal won' : 'Pipeline updated' });
    }
    store.set('leads_view', 'board');
    await refresh();
  }
  function askReason(l) {
    return new Promise((res) => {
      const m = ui.modal({ title: `Mark ${l.name} as lost`, size: 'sm', body: `<form class="stack" data-lost><fieldset><legend class="field__label">Reason</legend>${['Price too high', 'Booked elsewhere', 'Plan postponed', 'No response', 'Visa / documents issue'].map((r, i) => `<label class="check"><input type="radio" name="r" value="${r}" ${i ? '' : 'checked'}> ${r}</label>`).join('')}</fieldset><div class="cluster"><button class="btn btn--danger" type="submit">Mark as lost</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
      let done = false;
      m.querySelector('[data-lost]').addEventListener('submit', (ev) => { ev.preventDefault(); done = true; ui.closeModal(m); res(ev.target.r.value); });
      const obs = new MutationObserver(() => { if (!document.body.contains(m) || !m.classList.contains('is-open')) { obs.disconnect(); if (!done) res(null); } });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    });
  }
  $('[data-board-view]').addEventListener('change', (ev) => { const s = ev.target.closest('[data-move]'); if (s) moved(s.dataset.move, s.value, null); });

  /* view toggle */
  const setView = (v) => {
    $$('[data-view] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
    $('[data-list-view]').hidden = v !== 'list';
    $('[data-board-view]').hidden = v !== 'board';
    store.set('leads_view', v);
    history.replaceState(null, '', `?view=${v}${stageFilter ? '&stage=' + encodeURIComponent(stageFilter) : ''}`);
  };
  $('[data-view]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-v]'); if (b) setView(b.dataset.v); });
  async function refresh() { await load(); strip(); t.setRows(rowsFor()); board(); }
  $('[data-new-lead]').addEventListener('click', () => crm.newLead());
  document.addEventListener('tcv:crm-created', refresh);
  strip();
  board();
  setView(params.get('view') || store.get('leads_view', 'list'));
  if (window.gsap && !motion.reduced) gsap.from('.stage-tile', { autoAlpha: 0, y: 10, stagger: 0.04, duration: 0.35, clearProps: 'all' });
});
