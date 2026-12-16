/**
 * Audit log — read-only list of every CRM action (seed history + everything done in this demo via crm.audit()).
 * Filters: person, area, action type, period; search; CSV export; row → detail modal with a link to the record.
 * API: GET /api/v1/admin/audit?user=&entity=&from=&to=  (append-only table, no update/delete endpoints)
 */
TCV.ready(async ({ fmt, crm, table, ui }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const LINK = { Booking: (id) => `booking.html?id=${id}`, Lead: (id) => `lead.html?id=${id}`, Partner: (id) => `partner.html?id=${id}`, Document: (id) => `document.html?id=${id}`, Package: (id) => `package-edit.html?id=${id}`, 'Custom package': (id) => `custom-package.html?id=${id}`, Customer: (id) => `customer.html?id=${id}`, Task: (id) => `task.html?id=${id}`, Wallet: () => 'wallet.html?tab=ledger', 'Top-up': () => 'wallet.html?tab=topups', Website: () => 'content.html', Settings: (id) => `settings.html?tab=${id}`, Role: () => 'roles.html', Employee: () => 'employees.html', Report: (id) => `reports.html?r=${id}` };
  const tone = (a) => (/reject|suspend|block|fail|remov|delet|cancel/i.test(a) ? 'danger' : /approv|verif|publish|confirm|grant|complet|won|convert/i.test(a) ? 'success' : /reveal|credential|adjust|limit|role|permission|live/i.test(a) ? 'warning' : 'info');
  const rows = (await crm.list('audit')).map((a) => {
    const at = a.at && typeof a.at === 'string' ? new Date(a.at) : (() => { const d = fmt.toDate(a.atOffset ?? a.at ?? 0); const [h, m] = (a.time || '10:00').split(':'); d.setHours(+h, +m); return d; })();
    const user = a.user || a.actor;
    return { ...a, at, user, name: a.userName || crm.who(user), role: a.role || crm.emp(user)?.role || '', entity: a.entity || 'Record', entityId: a.entityId || a.target || '', detail: a.detail || '', sensitive: /reveal|credential|permission|role|live|adjust|limit/i.test(a.action) };
  }).sort((a, b) => b.at - a.at);
  const users = [...new Map(rows.map((r) => [r.user, r.name])).entries()];
  const ents = [...new Set(rows.map((r) => r.entity))].sort();
  $('[data-filters]').innerHTML = `<label class="sr-only" for="a-u">Person</label><select class="select select--sm" id="a-u" data-fu><option value="">Everyone</option>${crm.opts(users)}</select><label class="sr-only" for="a-e">Area</label><select class="select select--sm" id="a-e" data-fe><option value="">All areas</option>${crm.opts(ents)}</select><label class="sr-only" for="a-d">Period</label><select class="select select--sm" id="a-d" data-fd><option value="">All time</option><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select><label class="check text-sm"><input type="checkbox" data-fs> Sensitive only</label>`;
  $('[data-bulk-actions]').innerHTML = '<span class="text-sm">Audit entries can’t be edited or deleted.</span>';
  const filt = () => { const u = $('[data-fu]').value, en = $('[data-fe]').value, d = +$('[data-fd]').value, s = $('[data-fs]').checked; const from = d === 1 ? fmt.toDate(0) : fmt.toDate(-d); if (d === 1) from.setHours(0, 0, 0, 0); return rows.filter((r) => (!u || r.user === u) && (!en || r.entity === en) && (!d || r.at >= from) && (!s || r.sensitive)); };
  const t = table($('[data-table]'), {
    rows: filt(), perPage: 20, selectable: false, searchKeys: ['action', 'entity', 'entityId', 'detail', 'name', 'id'],
    columns: [
      { key: 'at', label: 'When', sort: true, render: (r) => `${fmt.dateTime(r.at)}<br><small class="text-muted">${fmt.ago(r.at)}</small>` },
      { key: 'name', label: 'Who', sort: true, render: (r) => `${crm.person ? crm.person(r.user) : e(r.name)}` },
      { key: 'action', label: 'Action', sort: true, render: (r) => `<span class="badge badge--${tone(r.action)}">${e(r.action)}</span>${r.sensitive ? ` <span title="Sensitive action">${I('shield-check')}</span>` : ''}` },
      { key: 'entity', label: 'Record', sort: true, render: (r) => `${e(r.entity)}<br>${LINK[r.entity] && r.entityId ? `<a class="link text-sm" href="${LINK[r.entity](r.entityId)}">${e(r.entityId)}</a>` : `<small class="text-muted">${e(r.entityId)}</small>`}` },
      { key: 'detail', label: 'Detail', render: (r) => `<span class="text-sm">${e(r.detail || '—')}</span>` },
      { key: 'x', label: '<span class="sr-only">Open</span>', render: (r) => `<button class="icon-btn" type="button" data-open="${e(r.id)}" aria-label="Details of ${e(r.id)}">${I('eye')}</button>` },
    ],
  });
  ['[data-fu]', '[data-fe]', '[data-fd]', '[data-fs]'].forEach((s) => $(s).addEventListener('change', () => t.setRows(filt())));
  document.querySelector('main').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-open]');
    if (!b) return;
    const r = rows.find((x) => x.id === b.dataset.open);
    ui.modal({ title: `${r.action} · ${r.entity}`, body: `<dl class="kv"><dt>Entry</dt><dd><code>${e(r.id)}</code></dd><dt>When</dt><dd>${fmt.dateTime(r.at)}</dd><dt>Who</dt><dd>${e(r.name)}${r.role ? ` · ${e(r.role)}` : ''}</dd><dt>Record</dt><dd>${e(r.entity)} ${e(r.entityId)}</dd><dt>Detail</dt><dd>${e(r.detail || '—')}</dd><dt>IP address</dt><dd>${e(r.ip || 'This browser (demo)')}</dd></dl>${LINK[r.entity] && r.entityId ? `<a class="btn btn--outline btn--block mt-4" href="${LINK[r.entity](r.entityId)}">${I('arrow-right')} Open record</a>` : ''}` });
  });
});
