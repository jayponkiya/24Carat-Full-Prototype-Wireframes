/**
 * Wallet & credit — KPIs and 4 tabs:
 *  Wallets (balances + credit per account) · Top-ups (online log, offline requests approve / reject, record offline)
 *  Credit limits (set limit, block / unblock, utilisation) · Ledger (append-only, filters, export)
 * Header actions: Manual adjustment (reason mandatable, maker-checker note) · Record offline top-up.
 * Every movement goes through TCV.wallet.post → new ledger row. Rows are never edited or deleted.
 * API: GET /api/v1/admin/wallets · /topups · /ledger · POST /api/v1/admin/wallets/:id/transactions
 */
TCV.ready(async ({ fmt, crm, api, ui, table, cards, wallet }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const me = crm.me();
  const canMoney = ['admin', 'manager', 'operations'].includes(me.role);
  let W = [], T = [], L = [];
  const load = async () => {
    W = await wallet.all();
    T = (await crm.list('topups')).map((t) => ({ ...t, at: t.createdAt ? new Date(t.createdAt) : fmt.toDate(t.atOffset ?? 0) }));
    L = (await crm.list('ledger')).map((l) => ({ ...l, date: l.createdAt ? new Date(l.createdAt) : fmt.toDate(l.at ?? 0), owner: l.owner || W.find((w) => w.id === l.wallet)?.owner, name: W.find((w) => w.id === l.wallet)?.name || l.wallet, signed: l.signed ?? (l.type === 'Debit' ? -l.amount : l.amount) })).sort((a, b) => b.date - a.date);
  };
  await load();
  const P = () => W.filter((w) => w.ownerType === 'partner');
  const util = (w) => (w.credit ? Math.round((w.creditUsed / w.credit) * 100) : 0);
  const kpis = () => cards.render($('[data-kpis]'), 'kpi', [
    { label: 'Partner wallet balance', icon: 'wallet', prefix: '₹', value: P().reduce((a, w) => a + (w.balance || 0), 0), trend: `${P().length}`, trendLabel: 'partner wallets', tone: 'info' },
    { label: 'Credit outstanding', icon: 'credit-card', prefix: '₹', value: P().reduce((a, w) => a + (w.creditUsed || 0), 0), trend: `${Math.round((P().reduce((a, w) => a + w.creditUsed, 0) / Math.max(1, P().reduce((a, w) => a + w.credit, 0))) * 100)}%`, trendLabel: 'of total limits', tone: 'warning' },
    { label: 'Top-ups to approve', icon: 'receipt', value: T.filter((t) => t.status === 'Pending').length, trend: fmt.inrShort(T.filter((t) => t.status === 'Pending').reduce((a, t) => a + t.amount, 0)), trendLabel: 'waiting', tone: 'gold' },
    { label: 'Over 80% credit used', icon: 'triangle-alert', value: P().filter((w) => util(w) >= 80).length, trend: `${P().filter((w) => w.blocked).length}`, trendLabel: 'blocked', tone: 'danger' },
  ]);
  const pending = () => { const n = T.filter((t) => t.status === 'Pending').length; $('[data-pending-count]').textContent = n || ''; };
  const meter = (w) => `<div class="credit-meter ${util(w) >= 100 ? 'is-over' : util(w) >= 80 ? 'is-high' : ''}" title="${util(w)}% used"><span style="width:${Math.min(100, util(w))}%"></span></div>`;
  const tableShell = (cap, filters = '') => `<div class="table-card" data-table><div class="table-toolbar"><div class="input-group">${I('search')}<label class="sr-only" for="s-${cap}">Search ${cap}</label><input class="input" id="s-${cap}" type="search" placeholder="Search ${cap}…" data-table-search></div><div class="cluster">${filters}</div><div class="table-toolbar__end"><button class="btn btn--outline btn--sm" type="button" data-table-export>${I('download')}Export</button></div></div><div class="table-wrap"><table class="table"><caption class="sr-only">${cap}</caption><thead><tr data-table-head></tr></thead><tbody data-table-body></tbody></table></div><div class="table-foot"><span data-table-count></span><nav data-table-pager aria-label="Pagination"></nav></div></div>`;

  /* ---------- tabs ---------- */
  let tW, tT, tL;
  function overview() {
    const el = $('[data-p="overview"]');
    if (!tW) {
      el.innerHTML = tableShell('wallets', `<label class="sr-only" for="wf">Type</label><select class="select select--sm" id="wf" data-wf><option value="">All accounts</option><option value="partner">Partners</option><option value="customer">Customers</option></select>`);
      el.querySelector('[data-wf]').addEventListener('change', () => tW.setRows(rowsW()));
      tW = table(el.querySelector('[data-table]'), { selectable: false, rows: rowsW(), perPage: 10, searchKeys: ['name', 'owner', 'id'], columns: [
        { key: 'name', label: 'Account', sort: true, render: (w) => `${w.partner ? `<a class="cell-strong" href="partner.html?id=${w.owner}">${e(w.name)}</a>` : `<a class="cell-strong" href="customer.html?id=${w.owner}">${e(w.name)}</a>`}<br><small class="text-muted">${w.owner} · ${w.ownerType}</small>` },
        { key: 'balance', label: 'Wallet', sort: true, className: 'cell-num', render: (w) => fmt.inr(w.balance || 0) },
        { key: 'credit', label: 'Credit limit', sort: true, className: 'cell-num', render: (w) => (w.credit ? fmt.inr(w.credit) : '—') },
        { key: 'creditUsed', label: 'Credit used', sort: true, render: (w) => (w.credit ? `${fmt.inr(w.creditUsed)} <small class="text-muted">${util(w)}%</small>${meter(w)}` : '—') },
        { key: 'available', label: 'Can spend', sort: true, className: 'cell-num', render: (w) => `<strong>${fmt.inr(w.blocked ? w.balance : w.available)}</strong>` },
        { key: 'blocked', label: 'Status', render: (w) => (w.blocked ? crm.badge('Blocked') : crm.badge('Active')) },
        { key: 'x', label: '<span class="sr-only">Actions</span>', render: (w) => `<div class="cluster cluster--nowrap"><button class="btn btn--ghost btn--sm" type="button" data-hist="${w.id}">${I('history')} Ledger</button>${canMoney ? `<button class="icon-btn" type="button" data-adj="${w.owner}" aria-label="Adjust ${e(w.name)}">${I('scale')}</button>` : ''}</div>` },
      ] });
    } else tW.setRows(rowsW());
  }
  const rowsW = () => { const f = $('[data-wf]')?.value; return W.filter((w) => !f || w.ownerType === f); };
  function topups() {
    const el = $('[data-p="topups"]');
    if (!tT) {
      el.innerHTML = tableShell('top-ups', `<div class="seg" role="group" aria-label="Top-up status">${['Pending', 'Approved', 'Rejected', 'All'].map((s, i) => `<button type="button" aria-pressed="${!i}" data-ts="${s}">${s}</button>`).join('')}</div>`);
      el.querySelector('.seg').addEventListener('click', (ev) => { const b = ev.target.closest('[data-ts]'); if (!b) return; el.querySelectorAll('[data-ts]').forEach((x) => x.setAttribute('aria-pressed', x === b)); tT.setRows(rowsT()); });
      tT = table(el.querySelector('[data-table]'), { selectable: false, rows: rowsT(), perPage: 10, searchKeys: ['id', 'partner', 'utr', 'bank'], columns: [
        { key: 'id', label: 'Request', sort: true, render: (t) => `<strong>${t.id}</strong><br><small class="text-muted">${fmt.dateTime(t.at)}</small>` },
        { key: 'partner', label: 'Partner', sort: true, render: (t) => `<a href="partner.html?id=${t.partnerId}">${e(t.partner)}</a>` },
        { key: 'amount', label: 'Amount', sort: true, className: 'cell-num', render: (t) => `<strong>${fmt.inr(t.amount)}</strong>` },
        { key: 'mode', label: 'Mode', sort: true, render: (t) => `${e(t.mode)}<br><small class="text-muted">${e(t.bank)} · <code>${e(t.utr)}</code></small>` },
        { key: 'proof', label: 'Proof', render: (t) => (t.proof ? `<button class="link text-sm" type="button" data-proof="${t.id}">${I('file-text')} Receipt</button>` : '<span class="text-muted text-sm">Gateway</span>') },
        { key: 'status', label: 'Status', sort: true, render: (t) => `${crm.badge(t.status)}${t.rejectReason ? `<br><small class="text-muted">${e(t.rejectReason)}</small>` : t.by ? `<br><small class="text-muted">by ${e(crm.who(t.by))}</small>` : ''}` },
        { key: 'x', label: '<span class="sr-only">Actions</span>', render: (t) => (t.status === 'Pending' && canMoney ? `<div class="cluster cluster--nowrap"><button class="btn btn--accent btn--sm" type="button" data-approve="${t.id}">${I('check')} Approve</button><button class="btn btn--ghost btn--sm" type="button" data-reject="${t.id}">Reject</button></div>` : '') },
      ] });
    } else tT.setRows(rowsT());
  }
  const rowsT = () => { const s = $('[data-p="topups"] [aria-pressed="true"]')?.dataset.ts || 'Pending'; return T.filter((t) => s === 'All' || t.status === s).sort((a, b) => b.at - a.at); };
  function credit() {
    const el = $('[data-p="credit"]');
    el.innerHTML = `<div class="credit-grid">${P().sort((a, b) => util(b) - util(a)).map((w) => `<article class="credit-card ${w.blocked ? 'is-blocked' : ''}"><div class="cluster" style="justify-content:space-between"><div><h3 class="h6 m-0"><a href="partner.html?id=${w.owner}">${e(w.name)}</a></h3><small class="text-muted">${w.owner} · ${e(w.partner?.pricingGroup || '')}</small></div>${w.blocked ? crm.badge('Blocked') : util(w) >= 80 ? '<span class="badge badge--warning">High usage</span>' : ''}</div>
      <div class="credit-card__nums"><div><small>Limit</small><strong>${fmt.inr(w.credit)}</strong></div><div><small>Used</small><strong>${fmt.inr(w.creditUsed)}</strong></div><div><small>Available</small><strong class="${w.credit - w.creditUsed <= 0 ? 'text-danger' : 'text-success'}">${fmt.inr(Math.max(0, w.credit - w.creditUsed))}</strong></div></div>${meter(w)}
      ${canMoney ? `<div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-limit="${w.owner}">${I('pencil')} Change limit</button><button class="btn btn--ghost btn--sm" type="button" data-block="${w.owner}">${I(w.blocked ? 'check' : 'ban')} ${w.blocked ? 'Unblock' : 'Block'}</button>${w.creditUsed > 0 ? `<button class="btn btn--ghost btn--sm" type="button" data-repay="${w.owner}">${I('receipt')} Record repayment</button>` : ''}</div>` : ''}</article>`).join('')}</div>`;
  }
  function ledger() {
    const el = $('[data-p="ledger"]');
    if (!tL) {
      el.innerHTML = `<p class="alert alert--info text-sm">${I('lock')} Append-only ledger — entries can’t be edited or deleted. Corrections are posted as new Adjustment entries.</p>` + tableShell('ledger', `<label class="sr-only" for="lf-t">Type</label><select class="select select--sm" id="lf-t" data-lf="type"><option value="">All types</option>${crm.opts(['Credit', 'Debit', 'Adjustment'])}</select><label class="sr-only" for="lf-w">Account</label><select class="select select--sm" id="lf-w" data-lf="wallet"><option value="">All accounts</option>${crm.opts(W.map((w) => [w.id, w.name]))}</select><label class="sr-only" for="lf-d">Period</label><select class="select select--sm" id="lf-d" data-lf="days"><option value="">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>`);
      el.querySelectorAll('[data-lf]').forEach((s) => s.addEventListener('change', () => tL.setRows(rowsL())));
      tL = table(el.querySelector('[data-table]'), { selectable: false, rows: rowsL(), perPage: 15, searchKeys: ['id', 'reason', 'ref', 'name'], columns: [
        { key: 'date', label: 'Date', sort: true, render: (l) => `${fmt.date(l.date, { short: true })}<br><small class="text-muted"><code>${l.id}</code></small>` },
        { key: 'name', label: 'Account', sort: true, render: (l) => `${e(l.name)}${l.account === 'credit' ? ' <span class="badge">Credit</span>' : ''}` },
        { key: 'reason', label: 'Description', render: (l) => `${e(l.reason)}${l.by && l.by !== 'system' ? `<br><small class="text-muted">by ${e(crm.who(l.by))}</small>` : ''}` },
        { key: 'type', label: 'Type', sort: true, render: (l) => crm.badge(l.type) },
        { key: 'signed', label: 'Amount', sort: true, className: 'cell-num', render: (l) => `<strong class="${l.signed < 0 ? 'text-danger' : 'text-success'}">${l.signed < 0 ? '−' : '+'} ${fmt.inr(Math.abs(l.signed))}</strong>` },
        { key: 'balanceAfter', label: 'Balance after', className: 'cell-num', render: (l) => (l.balanceAfter != null ? fmt.inr(l.balanceAfter) : '—') },
      ] });
    } else tL.setRows(rowsL());
  }
  const rowsL = () => { const g = (k) => $(`[data-lf="${k}"]`)?.value; const d = +g('days'); return L.filter((l) => (!g('type') || l.type === g('type')) && (!g('wallet') || l.wallet === g('wallet')) && (!d || l.date >= fmt.toDate(-d))); };
  const refresh = async () => { await load(); kpis(); pending(); overview(); topups(); credit(); ledger(); };

  /* ---------- forms ---------- */
  const ownerOpts = (sel, partnersOnly) => W.filter((w) => !partnersOnly || w.ownerType === 'partner').map((w) => `<option value="${w.owner}" ${w.owner === sel ? 'selected' : ''}>${e(w.name)} · ${w.owner}</option>`).join('');
  function adjust(owner = '') {
    if (!canMoney) return ui.toast('Your role can’t post wallet adjustments.', { type: 'error' });
    const dr = crm.drawer('adj-drawer', 'Manual adjustment', `<p class="alert alert--warning text-sm">${I('triangle-alert')} Adjustments change real balances. A reason is mandatory and the entry is permanent.</p>
      <div class="field"><label class="field__label" for="aj-o">Account *</label><select class="select" id="aj-o" name="owner" required><option value="">Select</option>${ownerOpts(owner)}</select></div>
      <fieldset class="field"><legend class="field__label">Direction</legend><div class="chip-radio"><label><input type="radio" name="dir" value="1" checked><span>${I('plus')} Add money</span></label><label><input type="radio" name="dir" value="-1"><span>${I('minus')} Deduct money</span></label></div></fieldset>
      <div class="field"><label class="field__label" for="aj-a">Amount (₹) *</label><input class="input" id="aj-a" name="amount" type="number" min="1" max="500000" required></div>
      <div class="field"><label class="field__label" for="aj-c">Category *</label><select class="select" id="aj-c" name="cat" required>${crm.opts(['Goodwill / compensation', 'Correction of wrong entry', 'Cashback / promotion', 'Supplier refund pass-through', 'Penalty / charge'])}</select></div>
      <div class="field"><label class="field__label" for="aj-r">Reason *</label><textarea class="textarea" id="aj-r" name="reason" rows="3" required minlength="15" data-msg="Explain the adjustment in at least 15 characters."></textarea></div>
      <div class="field"><label class="field__label" for="aj-ref">Reference</label><input class="input" id="aj-ref" name="ref" placeholder="Booking / ticket no."></div>
      ${me.role !== 'admin' ? `<p class="text-xs text-muted m-0">Adjustments over ₹25,000 are flagged for admin review in the audit log.</p>` : ''}`, 'Post adjustment');
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      try {
        const amt = +data.amount * +data.dir;
        const { wallet: w } = await wallet.post({ owner: data.owner, type: 'Adjustment', amount: amt, reason: `${data.cat} · ${data.reason}`, ref: data.ref, by: me.id });
        crm.audit(Math.abs(amt) > 25000 && me.role !== 'admin' ? 'Adjustment (needs review)' : 'Adjustment', 'Wallet', w.id, `${amt > 0 ? '+' : '−'}${fmt.inr(Math.abs(amt))} · ${data.reason}`);
        ui.closeDrawer(dr);
        ui.toast(`${amt > 0 ? 'Added' : 'Deducted'} ${fmt.inr(Math.abs(amt))}. New balance ${fmt.inr(w.balance)}.`, { type: 'success' });
        refresh();
      } catch (err) { ui.toast(err.message, { type: 'error', title: 'Adjustment blocked' }); }
    });
  }
  function offline() {
    if (!canMoney) return ui.toast('Your role can’t record top-ups.', { type: 'error' });
    const dr = crm.drawer('off-drawer', 'Record offline top-up', `<div class="field"><label class="field__label" for="of-p">Partner *</label><select class="select" id="of-p" name="owner" required><option value="">Select</option>${ownerOpts('', true)}</select></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="of-a">Amount (₹) *</label><input class="input" id="of-a" name="amount" type="number" min="1000" required data-msg="Minimum ₹1,000."></div><div class="field"><label class="field__label" for="of-m">Mode *</label><select class="select" id="of-m" name="mode">${crm.opts(['NEFT', 'RTGS', 'IMPS', 'Cheque', 'Cash deposit'])}</select></div></div>
      <div class="field"><label class="field__label" for="of-b">Into our account *</label><select class="select" id="of-b" name="bank">${crm.opts(['HDFC Bank · ****4521', 'ICICI Bank · ****0098'])}</select></div>
      <div class="field"><label class="field__label" for="of-u">UTR / cheque no. *</label><input class="input" id="of-u" name="utr" required minlength="6"></div>
      <div class="field"><label class="field__label" for="of-f">Receipt</label><input class="input" id="of-f" name="file" type="file" accept="image/*,.pdf"></div>
      <label class="check"><input type="checkbox" name="checked" required data-msg="Confirm you matched the bank statement."> I matched this against today’s bank statement</label>`, 'Credit wallet');
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      if (T.some((t) => t.utr === data.utr.trim())) { ui.toast('This UTR is already recorded — possible duplicate.', { type: 'error' }); return; }
      const p = W.find((w) => w.owner === data.owner);
      const id = api.nextId('TU-', 5920);
      await api.create('topups', { id, partnerId: data.owner, partner: p.name, amount: +data.amount, mode: data.mode, bank: data.bank, utr: data.utr.trim(), status: 'Approved', by: me.id, atOffset: 0, createdAt: new Date().toISOString(), proof: data.file?.name || 'receipt.pdf' });
      const { wallet: w } = await wallet.post({ owner: data.owner, type: 'Credit', amount: +data.amount, reason: `Offline top-up · ${data.mode} · ${data.utr.trim()}`, ref: id, by: me.id });
      crm.audit('Offline top-up', 'Wallet', w.id, fmt.inr(+data.amount));
      ui.closeDrawer(dr);
      ui.toast(`${fmt.inr(+data.amount)} credited to ${p.name}. Balance ${fmt.inr(w.balance)}.`, { type: 'success' });
      refresh();
    });
  }
  function limit(owner) {
    const w = W.find((x) => x.owner === owner);
    const m = ui.modal({ title: `Credit limit · ${e(w.name)}`, body: `<form class="stack" data-lim novalidate><div class="field"><label class="field__label" for="lm-a">New limit (₹) *</label><input class="input" id="lm-a" name="limit" type="number" min="0" step="10000" required value="${w.credit}"><small class="field__hint">Currently ${fmt.inr(w.creditUsed)} used</small></div><div class="field"><label class="field__label" for="lm-r">Reason *</label><input class="input" id="lm-r" name="reason" required placeholder="e.g. 12 months clean repayment, higher season volume"></div><button class="btn btn--accent btn--block" type="submit">Save limit</button></form>` });
    m.querySelector('[data-lim]').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const v = +ev.target.limit.value, r = ev.target.reason.value.trim();
      if (!r) { ui.toast('Add a reason.', { type: 'warning' }); return; }
      if (v < w.creditUsed && !(await ui.confirm({ title: 'Limit below current usage', message: `${w.name} has used ${fmt.inr(w.creditUsed)}. New credit bookings will be blocked until they repay.`, confirmText: 'Set anyway' }))) return;
      await api.update('wallets', w.id, { credit: v });
      await api.update('partners', owner, { creditLimit: v });
      crm.audit('Credit limit changed', 'Wallet', w.id, `${fmt.inr(w.credit)} → ${fmt.inr(v)} · ${r}`);
      ui.closeModal(m);
      ui.toast(`Credit limit for ${w.name} is now ${fmt.inr(v)}.`, { type: 'success' });
      refresh();
    });
  }
  async function block(owner) {
    const w = W.find((x) => x.owner === owner);
    if (!w.blocked && !(await ui.confirm({ title: `Block credit for ${w.name}?`, message: 'They can still pay from wallet balance, but credit bookings are refused at checkout.', confirmText: 'Block credit', danger: true }))) return;
    await api.update('wallets', w.id, { blocked: !w.blocked });
    crm.audit(w.blocked ? 'Credit unblocked' : 'Credit blocked', 'Wallet', w.id, '');
    ui.toast(`Credit ${w.blocked ? 'unblocked' : 'blocked'} for ${w.name}.`, { type: w.blocked ? 'success' : 'warning' });
    refresh();
  }
  function repay(owner) {
    const w = W.find((x) => x.owner === owner);
    const m = ui.modal({ title: `Credit repayment · ${e(w.name)}`, body: `<form class="stack" data-rpy novalidate><div class="field"><label class="field__label" for="ry-a">Amount (₹) *</label><input class="input" id="ry-a" name="a" type="number" min="1" max="${w.creditUsed}" required value="${w.creditUsed}"></div><div class="field"><label class="field__label" for="ry-u">UTR *</label><input class="input" id="ry-u" name="u" required></div><button class="btn btn--accent btn--block" type="submit">Record repayment</button></form>` });
    m.querySelector('[data-rpy]').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const a = +ev.target.a.value, u = ev.target.u.value.trim();
      if (!(a > 0) || a > w.creditUsed || u.length < 6) { ui.toast(`Enter up to ${fmt.inr(w.creditUsed)} and the UTR.`, { type: 'error' }); return; }
      await wallet.post({ owner, type: 'Credit', amount: a, reason: `Credit repayment · ${u}`, ref: u, by: me.id, credit: true });
      ui.closeModal(m);
      ui.toast(`${fmt.inr(a)} repaid. Credit available again.`, { type: 'success' });
      refresh();
    });
  }
  async function decide(id, ok) {
    const t = T.find((x) => x.id === id);
    let reason = '';
    if (!ok) {
      const m = ui.modal({ title: `Reject ${t.id}`, body: `<form class="stack" data-tr novalidate><div class="stack">${['UTR not found in bank statement', 'Amount mismatch with receipt', 'Duplicate request'].map((r, i) => `<label class="check"><input type="radio" name="r" value="${r}" ${i ? '' : 'checked'}> ${r}</label>`).join('')}</div><button class="btn btn--danger btn--block" type="submit">Reject top-up</button></form>` });
      reason = await new Promise((res) => m.querySelector('[data-tr]').addEventListener('submit', (ev) => { ev.preventDefault(); ui.closeModal(m); res(ev.target.r.value); }));
    } else if (!(await ui.confirm({ title: `Approve ${fmt.inr(t.amount)}?`, message: `Confirm ${t.utr} appears in the ${t.bank} statement. ${t.partner}'s wallet is credited immediately.`, confirmText: 'Approve & credit' }))) return;
    await api.update('topups', id, { status: ok ? 'Approved' : 'Rejected', by: me.id, ...(ok ? {} : { rejectReason: reason }) });
    if (ok) await wallet.post({ owner: t.partnerId, type: 'Credit', amount: t.amount, reason: `Offline top-up · ${t.mode} · ${t.utr}`, ref: t.id, by: me.id });
    crm.audit(ok ? 'Top-up approved' : 'Top-up rejected', 'Top-up', id, ok ? fmt.inr(t.amount) : reason);
    ui.toast(ok ? `${fmt.inr(t.amount)} credited to ${t.partner}.` : `${t.id} rejected — partner notified.`, { type: ok ? 'success' : 'warning' });
    refresh();
  }

  /* ---------- events ---------- */
  document.querySelector('main').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.adjust !== undefined) adjust();
    else if (d.offline !== undefined) offline();
    else if (d.adj) adjust(d.adj);
    else if (d.hist) { $('[data-tab="ledger"]').click(); const s = $('[data-lf="wallet"]'); s.value = d.hist; tL.setRows(rowsL()); }
    else if (d.approve) decide(d.approve, true);
    else if (d.reject) decide(d.reject, false);
    else if (d.limit) limit(d.limit);
    else if (d.block) block(d.block);
    else if (d.repay) repay(d.repay);
    else if (d.proof) { const t = T.find((x) => x.id === d.proof); ui.modal({ title: `Receipt · ${t.id}`, body: `<div class="receipt"><p class="receipt__bank">${I('landmark')} <strong>${e(t.bank)}</strong></p><dl class="kv"><dt>Transfer</dt><dd>${e(t.mode)}</dd><dt>Reference</dt><dd><code>${e(t.utr)}</code></dd><dt>Amount</dt><dd><strong>${fmt.inr(t.amount)}</strong></dd><dt>From</dt><dd>${e(t.partner)}</dd><dt>Date</dt><dd>${fmt.dateTime(t.at)}</dd><dt>Beneficiary</dt><dd>24 Carat Vacations Pvt Ltd · ****4521</dd></dl><p class="text-xs text-muted m-0">Uploaded by the partner with the top-up request.</p></div>` }); }
  });
  if (!canMoney) { $('[data-actions]').innerHTML = '<span class="badge">View only</span>'; }
  kpis(); pending(); overview(); topups(); credit(); ledger();
  const tab = new URLSearchParams(location.search).get('tab');
  if (tab) $(`[data-tab="${tab}"]`)?.click();
});
