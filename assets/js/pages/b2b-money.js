/** B2B wallet / credit account / company profile (one script, branches on body[data-nav]).
 *  Wallet: balance KPIs, append-only transactions, top-up requests, online top-up (gateway demo), offline top-up request (→ CRM approval queue).
 *  Credit: limit gauge, usage, repay from wallet, request a higher limit (→ CRM task). Profile: edit contact details, change password, KYC status.
 *  API: GET /api/v1/b2b/wallet · /ledger · POST /api/v1/b2b/topups · POST /api/v1/b2b/credit/repay · PATCH /api/v1/b2b/profile */
TCV.ready(async ({ fmt, api, crm, ui, store, table, cards, wallet }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  let c = await TCV.b2b.ctx();
  const page = document.body.dataset.nav;
  const when = (r) => (r.createdAt ? new Date(r.createdAt) : fmt.toDate(r.at ?? r.atOffset ?? 0));

  /* ------------------------------ WALLET ------------------------------ */
  async function walletPage() {
    let L = [], T = [];
    const load = async () => {
      c = await TCV.b2b.refresh();
      L = (await crm.list('ledger')).filter((l) => l.wallet === c.w.id || l.owner === c.p.id).map((l) => ({ ...l, date: when(l), signedAmt: l.signed ?? (l.type === 'Debit' ? -l.amount : l.amount), acct: l.account === 'credit' ? 'Credit' : 'Wallet' })).sort((a, b) => b.date - a.date);
      T = (await crm.list('topups')).filter((t) => t.partnerId === c.p.id).map((t) => ({ ...t, date: when(t) })).sort((a, b) => b.date - a.date);
    };
    await load();
    const kpis = () => cards.render($('[data-kpis]'), 'kpi', [
      { label: 'Wallet balance', icon: 'wallet', prefix: '₹', value: c.w.balance || 0, tone: 'info', trend: c.w.balance < 25000 ? 'Low' : 'Healthy', dir: c.w.balance < 25000 ? 'down' : 'up', trendLabel: 'instant bookings' },
      { label: 'Added · 30 days', icon: 'circle-arrow-down', prefix: '₹', value: L.filter((l) => l.signedAmt > 0 && l.acct === 'Wallet' && l.date > fmt.toDate(-30)).reduce((a, l) => a + l.signedAmt, 0), tone: 'success', trend: `${T.filter((t) => t.status === 'Approved').length}`, trendLabel: 'approved top-ups' },
      { label: 'Spent · 30 days', icon: 'circle-arrow-up', prefix: '₹', value: Math.abs(L.filter((l) => l.signedAmt < 0 && l.acct === 'Wallet' && l.date > fmt.toDate(-30)).reduce((a, l) => a + l.signedAmt, 0)), tone: 'gold', trend: 'Bookings', trendLabel: 'paid from wallet' },
      { label: 'Pending top-ups', icon: 'clock', prefix: '₹', value: T.filter((t) => t.status === 'Pending').reduce((a, t) => a + t.amount, 0), tone: 'warning', trend: `${T.filter((t) => t.status === 'Pending').length}`, trendLabel: 'awaiting approval' },
    ]);
    await kpis();
    const t = table($('[data-p="ledger"] [data-table]'), {
      rows: L, perPage: 10, searchKeys: ['id', 'reason', 'ref'], selectable: false,
      columns: [
        { key: 'date', label: 'Date', sort: true, render: (l) => fmt.date(l.date, { short: true }) },
        { key: 'reason', label: 'Description', sort: true, render: (l) => `${e(l.reason)}<br><small class="text-muted">${l.id}${l.ref ? ' · ' + e(l.ref) : ''}</small>` },
        { key: 'acct', label: 'Account', sort: true, render: (l) => `<span class="badge">${l.acct}</span>` },
        { key: 'signedAmt', label: 'Amount', sort: true, className: 'cell-num', render: (l) => `<strong class="${l.signedAmt >= 0 ? 'text-success' : ''}">${l.signedAmt >= 0 ? '+' : '−'}${fmt.inr(Math.abs(l.signedAmt))}</strong>` },
        { key: 'balanceAfter', label: 'Balance', sort: true, className: 'cell-num', render: (l) => (l.balanceAfter != null ? fmt.inr(l.balanceAfter) : '—') },
      ],
    });
    const topups = () => { $('[data-p="topups"]').innerHTML = T.length ? `<div class="table-wrap"><table class="table"><caption class="sr-only">Top-up requests</caption><thead><tr><th>Request</th><th>Mode</th><th>Reference</th><th class="cell-num">Amount</th><th>Status</th></tr></thead><tbody>${T.map((x) => `<tr><td><strong>${x.id}</strong><br><small class="text-muted">${fmt.date(x.date, { short: true })}</small></td><td>${e(x.mode)}${x.bank ? '<br><small class="text-muted">' + e(x.bank) + '</small>' : ''}</td><td>${e(x.utr || '—')}</td><td class="cell-num">${fmt.inr(x.amount)}</td><td>${crm.badge(x.status)}${x.status === 'Rejected' && x.rejectReason ? '<br><small class="text-danger">' + e(x.rejectReason) + '</small>' : ''}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty"><p class="empty__title">No top-up requests yet</p></div>`; };
    topups();
    const refresh = async () => { await load(); await kpis(); t.setRows(L); topups(); const chip = document.querySelector('.wallet-chip strong'); if (chip) chip.textContent = fmt.inr(c.w.balance || 0); };
    const money = (name) => ($('.modal [name=amount]')?.value, name);
    // online (gateway demo)
    $('[data-online]').addEventListener('click', () => {
      const m = ui.modal({ title: 'Add money to wallet', body: `<form class="stack" data-validate data-on novalidate><div class="field"><label class="field__label" for="o-a">Amount (₹) *</label><input class="input" id="o-a" name="amount" type="number" min="1000" max="500000" step="500" required data-msg="Between ₹1,000 and ₹5,00,000." value="25000"></div><div class="cluster">${[10000, 25000, 50000, 100000].map((v) => `<button class="chip" type="button" data-amt="${v}">${fmt.inr(v)}</button>`).join('')}</div>
        <div class="field"><label class="field__label" for="o-m">Pay using</label><select class="select" id="o-m" name="mode"><option>UPI</option><option>Debit / credit card</option><option>Net banking</option></select></div><p class="text-xs text-muted m-0">Demo gateway — no real money moves. Credited instantly.</p><div class="cluster"><button class="btn btn--accent" type="submit">${I('lock')} Pay securely</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
      m.addEventListener('click', (ev) => { const a = ev.target.closest('[data-amt]'); if (a) $('#o-a', m).value = a.dataset.amt; });
      $('[data-on]', m).addEventListener('tcv:submit', async ({ detail: { data, form } }) => {
        await ui.busy(form.querySelector('[type=submit]'), () => new Promise((r) => setTimeout(r, 1300)));
        const id = api.nextId('TU-', 5920);
        await api.create('topups', { id, partnerId: c.p.id, partner: c.p.company, amount: +data.amount, mode: 'Online', bank: 'Razorpay', utr: 'pay_' + Math.random().toString(36).slice(2, 12).toUpperCase(), status: 'Approved', atOffset: 0, createdAt: new Date().toISOString(), proof: null });
        await wallet.post({ owner: c.p.id, type: 'Credit', amount: +data.amount, reason: `Online top-up (${data.mode})`, ref: id, by: c.s.name });
        ui.closeModal(m); await refresh();
        ui.toast(`${fmt.inr(+data.amount)} added. New balance ${fmt.inr(c.w.balance)}.`, { type: 'success', title: 'Top-up successful' });
      });
    });
    // offline request
    $('[data-offline]').addEventListener('click', () => {
      const m = ui.modal({ title: 'Offline top-up request', body: `<form class="stack" data-validate data-off novalidate><p class="text-sm text-muted m-0">Transfer to <strong>24 Carat Vacations Pvt Ltd</strong>, then share the reference. We credit your wallet after matching the bank statement (usually within 2 working hours).</p>
        <div class="form-grid"><div class="field"><label class="field__label" for="f-a">Amount (₹) *</label><input class="input" id="f-a" name="amount" type="number" min="5000" required data-msg="Minimum ₹5,000."></div><div class="field"><label class="field__label" for="f-m">Mode *</label><select class="select" id="f-m" name="mode"><option>NEFT</option><option>RTGS</option><option>IMPS</option><option>Cheque</option></select></div>
        <div class="field"><label class="field__label" for="f-b">Paid into *</label><select class="select" id="f-b" name="bank"><option>HDFC Bank · ****4521</option><option>ICICI Bank · ****0098</option></select></div><div class="field"><label class="field__label" for="f-u">UTR / cheque no. *</label><input class="input" id="f-u" name="utr" required minlength="6" data-msg="Enter at least 6 characters."></div></div>
        <div class="field"><label class="field__label" for="f-f">Payment proof</label><input class="input" id="f-f" name="file" type="file" accept="image/*,.pdf"></div>
        <div class="cluster"><button class="btn btn--accent" type="submit">Submit request</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
      $('[data-off]', m).addEventListener('tcv:submit', async ({ detail: { data, form } }) => {
        if (T.some((x) => (x.utr || '').toLowerCase() === data.utr.trim().toLowerCase())) { ui.toast('This UTR was already submitted.', { type: 'error' }); return; }
        const id = api.nextId('TU-', 5920);
        await ui.busy(form.querySelector('[type=submit]'), () => api.create('topups', { id, partnerId: c.p.id, partner: c.p.company, amount: +data.amount, mode: data.mode, bank: data.bank, utr: data.utr.trim(), status: 'Pending', atOffset: 0, createdAt: new Date().toISOString(), proof: form.file.files[0]?.name || null })); // API: POST /api/v1/b2b/topups
        ui.closeModal(m); await refresh(); document.querySelector('[data-tab="topups"]')?.click();
        ui.toast(`${id} submitted. We’ll credit ${fmt.inr(+data.amount)} once the payment is matched.`, { type: 'success', title: 'Request received' });
      });
    });
    void money;
  }

  /* ------------------------------ CREDIT ------------------------------ */
  async function creditPage() {
    const root = $('[data-root]');
    const draw = async () => {
      c = await TCV.b2b.refresh();
      const chip = document.querySelector('.wallet-chip strong'); if (chip) chip.textContent = fmt.inr(c.w.balance || 0);
      const util = c.w.credit ? Math.round((c.w.creditUsed / c.w.credit) * 100) : 0;
      const used = (await crm.list('bookings')).filter((b) => b.partnerId === c.p.id && b.method === 'Credit' && b.creditUsed !== 0).sort((a, b) => (b.createdOffset ?? 0) - (a.createdOffset ?? 0));
      const due = c.w.creditUsed > 0 ? 12 : null;
      root.innerHTML = `<div class="detail"><div class="detail__main stack"><section class="card-box"><div class="gauge" style="--p:${Math.min(100, util)}"><div class="gauge__ring ${util >= 100 ? 'is-over' : util >= 80 ? 'is-high' : ''}"><strong>${c.w.credit ? util + '%' : '—'}</strong><small>used</small></div><dl class="kv"><dt>Credit limit</dt><dd><strong>${fmt.inr(c.w.credit || 0)}</strong></dd><dt>Used</dt><dd>${fmt.inr(c.w.creditUsed || 0)}</dd><dt>Available</dt><dd><strong class="text-success">${fmt.inr(c.avail)}</strong></dd><dt>Status</dt><dd>${c.w.blocked ? '<span class="badge badge--danger">Blocked</span>' : c.w.credit ? '<span class="badge badge--success">Active</span>' : '<span class="badge">Not enabled</span>'}</dd>${due ? `<dt>Repayment due</dt><dd>${fmt.date(fmt.toDate(due))} · 30-day cycle</dd>` : ''}</dl></div>
        ${c.w.blocked ? `<p class="alert alert--danger m-0">${I('ban')} Credit is blocked until the overdue amount is repaid. Wallet and gateway payments still work.</p>` : ''}
        <div class="cluster"><button class="btn btn--accent" type="button" data-repay ${c.w.creditUsed > 0 ? '' : 'disabled'}>${I('banknote')} Repay from wallet</button><button class="btn btn--outline" type="button" data-raise>${I('trending-up')} Request higher limit</button></div></section>
        <section class="card-box"><h2 class="h4">Bookings on credit</h2>${used.length ? `<ul class="mini-list">${used.slice(0, 8).map((b) => `<li><div><a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a> · ${e(b.title)}<small class="text-muted">${fmt.date(fmt.toDate(b.createdOffset ?? 0), { short: true })}</small></div><div class="mini-list__end"><strong>${fmt.inr(b.creditUsed || b.paid || b.amount)}</strong></div></li>`).join('')}</ul>` : '<p class="text-muted m-0">No bookings paid on credit yet.</p>'}</section></div>
        <aside class="detail__side"><div class="card-box"><h2 class="h5">How credit works</h2><ul class="tick-list"><li>${I('check')}Book now, repay within 30 days — no interest.</li><li>${I('check')}Choose “Credit limit” at the payment step.</li><li>${I('check')}Repayments from your wallet free up the limit instantly.</li><li>${I('check')}Overdue repayments block credit, not wallet payments.</li></ul></div></aside></div>`;
    };
    await draw();
    root.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-repay]')) {
        const max = Math.min(c.w.creditUsed, c.w.balance || 0);
        if (max <= 0) return ui.toast('Your wallet is empty — top up first, then repay.', { type: 'error' });
        const m = ui.modal({ title: 'Repay credit from wallet', size: 'sm', body: `<form class="stack" data-validate data-rp novalidate><p class="text-sm m-0">Credit used <strong>${fmt.inr(c.w.creditUsed)}</strong> · Wallet <strong>${fmt.inr(c.w.balance)}</strong></p><div class="field"><label class="field__label" for="r-a">Amount (₹) *</label><input class="input" id="r-a" name="amount" type="number" min="1" max="${max}" required value="${max}" data-msg="Up to ${fmt.inr(max)}."></div><div class="cluster"><button class="btn btn--accent" type="submit">Repay</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
        $('[data-rp]', m).addEventListener('tcv:submit', async ({ detail: { data, form } }) => {
          const amt = Math.min(+data.amount, max);
          await ui.busy(form.querySelector('[type=submit]'), async () => {
            await wallet.post({ owner: c.p.id, type: 'Debit', amount: amt, reason: 'Credit repayment from wallet', by: c.s.name });
            await wallet.post({ owner: c.p.id, type: 'Credit', amount: amt, reason: 'Credit repayment received', by: c.s.name, credit: true });
          });
          ui.closeModal(m); await draw();
          ui.toast(`${fmt.inr(amt)} repaid. Available credit ${fmt.inr(c.avail)}.`, { type: 'success', title: 'Repayment recorded' });
        });
      }
      if (ev.target.closest('[data-raise]')) {
        const m = ui.modal({ title: 'Request a higher credit limit', size: 'sm', body: `<form class="stack" data-validate data-rs novalidate><div class="field"><label class="field__label" for="q-a">Requested limit (₹) *</label><input class="input" id="q-a" name="amount" type="number" min="${(c.w.credit || 0) + 50000}" step="50000" required value="${(c.w.credit || 0) + 250000}" data-msg="Must be higher than your current limit."></div><div class="field"><label class="field__label" for="q-r">Why? *</label><textarea class="textarea" id="q-r" name="reason" rows="3" required minlength="10" placeholder="Peak-season volumes, corporate contracts…"></textarea></div><div class="cluster"><button class="btn btn--accent" type="submit">Send request</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
        $('[data-rs]', m).addEventListener('tcv:submit', async ({ detail: { data } }) => {
          const now = new Date().toISOString();
          store.push('created_tasks', { id: api.nextId('T-', 3420), title: `Credit limit request: ${c.p.company} → ${fmt.inr(+data.amount)}`, priority: 'Medium', status: 'To Do', assignee: 'U-005', due: 2, related: c.p.id, createdBy: 'U-005', description: data.reason, comments: [], checklist: [], createdAt: now });
          ui.closeModal(m); ui.toast('Request sent to your account manager — decision within 2 working days.', { type: 'success', title: 'Request submitted' });
        });
      }
    });
  }

  /* ------------------------------ PROFILE ------------------------------ */
  async function profilePage() {
    const root = $('[data-root]');
    const draw = () => {
      const p = c.p;
      root.innerHTML = `<div class="detail"><form class="detail__main stack" data-validate data-prof novalidate><section class="card-box stack"><h2 class="h4 m-0">Contact details</h2><div class="form-grid"><div class="field"><label class="field__label" for="p-c">Contact person *</label><input class="input" id="p-c" name="contact" required minlength="3" value="${e(p.contact || c.s.name)}"></div><div class="field"><label class="field__label" for="p-p">Mobile *</label><input class="input" id="p-p" name="phone" type="tel" required pattern="\\+91 ?[6-9]\\d{4} ?\\d{5}" data-msg="Format: +91 98XXX XXXXX" value="${e(p.phone || '+91 ')}"></div><div class="field"><label class="field__label" for="p-e">Email *</label><input class="input" id="p-e" name="email" type="email" required value="${e(p.email || '')}"></div><div class="field"><label class="field__label" for="p-ci">City *</label><input class="input" id="p-ci" name="city" required value="${e(p.city || '')}"></div></div><div class="cluster"><button class="btn btn--accent" type="submit">Save changes</button><button class="btn btn--outline" type="button" data-pw>${I('key-round')} Change password</button></div></section>
        <section class="card-box stack"><h2 class="h4 m-0">Company &amp; tax</h2><dl class="kv"><dt>Company</dt><dd>${e(p.company)}</dd><dt>Account type</dt><dd>${e(p.type)}</dd><dt>Partner ID</dt><dd>${p.id}</dd><dt>GSTIN</dt><dd>${e(p.gstin || '—')}</dd><dt>PAN</dt><dd>${e(p.pan || '—')}</dd></dl><p class="text-xs text-muted m-0">${I('lock')} GSTIN and PAN are locked after approval. Write to partners@24caratvacations.com to change them.</p></section></form>
        <aside class="detail__side"><div class="card-box"><h2 class="h5">Account</h2><dl class="kv"><dt>Status</dt><dd>${crm.badge(p.status)}</dd><dt>Pricing group</dt><dd>${e(p.pricingGroup || '—')}</dd><dt>Net rate markup</dt><dd>${c.mk}% on base cost</dd><dt>Member since</dt><dd>${fmt.date(fmt.toDate(p.joinedOffset ?? 0), { short: true })}</dd><dt>Credit limit</dt><dd>${fmt.inr(c.w.credit || 0)}</dd></dl></div>
        <div class="card-box"><h2 class="h5">Verification</h2><ul class="mini-list">${['GST certificate', 'PAN card', 'Cancelled cheque'].map((d) => `<li><div>${d}</div><div class="mini-list__end"><span class="badge badge--success">Verified</span></div></li>`).join('')}</ul></div></aside></div>`;
      ui.bind(root);
    };
    draw();
    root.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      if (!data.contact) return;
      await api.update('partners', c.p.id, { contact: data.contact.trim(), phone: data.phone.trim(), email: data.email.trim(), city: data.city.trim() });
      c = await TCV.b2b.refresh(); draw();
      ui.toast('Profile updated.', { type: 'success' });
    });
    root.addEventListener('click', (ev) => {
      if (!ev.target.closest('[data-pw]')) return;
      const m = ui.modal({ title: 'Change password', size: 'sm', body: `<form class="stack" data-validate data-cp novalidate><div class="field"><label class="field__label" for="w-o">Current password *</label><input class="input" id="w-o" name="old" type="password" required autocomplete="current-password"></div><div class="field"><label class="field__label" for="w-n">New password *</label><input class="input" id="w-n" name="pw" type="password" required minlength="8" autocomplete="new-password" data-msg="At least 8 characters."></div><div class="field"><label class="field__label" for="w-c">Confirm *</label><input class="input" id="w-c" name="cf" type="password" required autocomplete="new-password"></div><div class="alert alert--danger" data-err hidden role="alert"></div><div class="cluster"><button class="btn btn--accent" type="submit">Update password</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
      $('[data-cp]', m).addEventListener('tcv:submit', async ({ detail: { data } }) => {
        const { data: us } = await api.get('users', {}, { delay: false });
        const u = us.find((x) => x.id === c.s.id);
        const err = $('[data-err]', m);
        err.hidden = true;
        if (!u || u.password !== data.old) { err.textContent = 'Current password is incorrect.'; err.hidden = false; return; }
        if (data.pw !== data.cf) { err.textContent = 'The new passwords don’t match.'; err.hidden = false; return; }
        await api.update('users', u.id, { password: data.pw });
        ui.closeModal(m); ui.toast('Password updated.', { type: 'success' });
      });
    });
  }
  if (page === 'wallet') await walletPage();
  else if (page === 'credit') await creditPage();
  else await profilePage();
});
