/**
 * table.js — client-side data table: search, filter, sort, pagination, bulk select, export (demo).
 *   const t = TCV.table(rootEl, { rows, columns, perPage:10, searchKeys:['name','id'], filters:{ status:'#statusSel' } })
 *   columns: [{ key, label, sort:true, render:(row)=>html, className }]
 * Markup inside root: [data-table-search] input, [data-table-body] tbody, [data-table-head] thead tr,
 * [data-table-pager], [data-table-count], [data-table-export] button, .bulk-bar [data-bulk-count].
 */
(function (TCV) {
  'use strict';
  TCV.table = function (root, opts) {
    const { columns, perPage = 10, searchKeys = [], selectable = true, emptyText = 'No records match your filters.' } = opts;
    const $ = (s) => root.querySelector(s);
    const state = { rows: opts.rows || [], q: '', sortKey: null, dir: 1, page: 1, filters: {}, selected: new Set() };
    const head = $('[data-table-head]'), body = $('[data-table-body]');

    head.innerHTML = (selectable ? '<th scope="col" style="width:44px"><label class="check"><input type="checkbox" data-select-all aria-label="Select all rows"></label></th>' : '') +
      columns.map((c) => `<th scope="col" ${c.sort ? `data-sort="${c.key}" tabindex="0" aria-sort="none"` : ''} class="${c.className || ''}">${c.label}</th>`).join('');

    const filtered = () => {
      let r = state.rows;
      if (state.q) { const q = state.q.toLowerCase(); r = r.filter((row) => (searchKeys.length ? searchKeys : Object.keys(row)).some((k) => String(row[k] ?? '').toLowerCase().includes(q))); }
      Object.entries(state.filters).forEach(([k, v]) => { if (v && v !== 'all') r = r.filter((row) => String(row[k]) === v); });
      if (state.sortKey) r = [...r].sort((a, b) => (a[state.sortKey] > b[state.sortKey] ? state.dir : a[state.sortKey] < b[state.sortKey] ? -state.dir : 0));
      return r;
    };

    function render() {
      const all = filtered();
      const pages = Math.max(1, Math.ceil(all.length / perPage));
      state.page = Math.min(state.page, pages);
      const rows = all.slice((state.page - 1) * perPage, state.page * perPage);
      body.innerHTML = rows.length ? rows.map((row) => `<tr data-id="${row.id}" class="${state.selected.has(String(row.id)) ? 'is-selected' : ''}">
        ${selectable ? `<td><label class="check"><input type="checkbox" data-select="${row.id}" ${state.selected.has(String(row.id)) ? 'checked' : ''} aria-label="Select ${row.id}"></label></td>` : ''}
        ${columns.map((c) => `<td class="${c.className || ''}">${c.render ? c.render(row) : TCV.fmt.escape(row[c.key] ?? '')}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${columns.length + (selectable ? 1 : 0)}"><div class="empty"><div class="empty__icon">${TCV.ui.icon('search', 'icon--lg')}</div><p>${emptyText}</p></div></td></tr>`;
      const count = $('[data-table-count]');
      if (count) count.textContent = all.length ? `Showing ${(state.page - 1) * perPage + 1}–${Math.min(state.page * perPage, all.length)} of ${all.length}` : '0 results';
      const pager = $('[data-table-pager]');
      if (pager) TCV.ui.pagination(pager, { page: state.page, pages }, (p) => { state.page = p; render(); });
      const bar = root.querySelector('.bulk-bar');
      if (bar) { bar.classList.toggle('is-visible', state.selected.size > 0); const c = bar.querySelector('[data-bulk-count]'); if (c) c.textContent = state.selected.size; }
      const all$ = head.querySelector('[data-select-all]');
      if (all$) all$.checked = rows.length > 0 && rows.every((r) => state.selected.has(String(r.id)));
      root.dispatchEvent(new CustomEvent('tcv:table-render', { detail: { rows } }));
    }

    head.addEventListener('click', (e) => {
      const th = e.target.closest('[data-sort]');
      if (!th) return;
      const k = th.dataset.sort;
      state.dir = state.sortKey === k ? -state.dir : 1;
      state.sortKey = k;
      head.querySelectorAll('[data-sort]').forEach((h) => h.setAttribute('aria-sort', h === th ? (state.dir === 1 ? 'ascending' : 'descending') : 'none'));
      render();
    });
    head.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.sort) { e.preventDefault(); e.target.click(); } });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('[data-select]')) { t.checked ? state.selected.add(t.dataset.select) : state.selected.delete(t.dataset.select); render(); }
      if (t.matches('[data-select-all]')) { body.querySelectorAll('[data-select]').forEach((c) => (t.checked ? state.selected.add(c.dataset.select) : state.selected.delete(c.dataset.select))); render(); }
    });
    const search = $('[data-table-search]');
    if (search) search.addEventListener('input', () => { state.q = search.value; state.page = 1; render(); });
    Object.entries(opts.filters || {}).forEach(([k, sel]) => {
      const el = typeof sel === 'string' ? root.querySelector(sel) : sel;
      el?.addEventListener('change', () => { state.filters[k] = el.value; state.page = 1; render(); });
    });
    $('[data-table-export]')?.addEventListener('click', () => TCV.ui.toast(`${filtered().length} rows exported to CSV (demo).`, { type: 'success', title: 'Exported (demo)' }));

    render();
    return {
      setRows(rows) { state.rows = rows; render(); },
      setFilter(k, v) { state.filters[k] = v; state.page = 1; render(); },
      selected: () => [...state.selected],
      clearSelection() { state.selected.clear(); render(); },
      render,
    };
  };
})(window.TCV);
