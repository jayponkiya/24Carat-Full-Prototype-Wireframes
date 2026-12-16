/**
 * Partner detail (?id=P-xxxx): company + KYC (GSTIN / PAN format checks, document checklist), approval
 * (pricing group + credit limit → Active; enables the B2B login), reject with reason, suspend / reactivate,
 * change pricing group, credit summary, bookings, wallet ledger, logins, activity.
 * API: GET/PATCH /api/v1/admin/partners/:id · POST …/approve · POST …/reject · POST …/suspend
 */
TCV.ready(async ({ fmt, crm, api, ui, wallet }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  const me = crm.me();
  const canEdit = ['admin', 'manager'].includes(me.role);
  const STATE = { '01': 'Jammu & Kashmir', '03': 'Punjab', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '11': 'Sikkim', '24': 'Gujarat', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '32': 'Kerala', '33': 'Tamil Nadu', '36': 'Telangana' };
  let p, w, bookings, ledger, users, pricing;
  const load = async () => {
    p = (await crm.list('partners')).find((x) => x.id === id);
    if (!p) return;
    w = await wallet.get(p.id);
    bookings = (await crm.list('bookings')).filter((b) => b.partnerId === p.id);
    ledger = (await crm.list('ledger')).filter((l) => l.wallet === w.id).map((l) => ({ ...l, date: l.createdAt ? new Date(l.createdAt) : fmt.toDate(l.at ?? 0) })).sort((a, b) => b.date - a.date);
    users = (await crm.list('users')).filter((u) => u.refId === p.id);
    pricing = (await api.get('pricing', {}, { delay: false })).data;
  };
  await load();
  if (!p) { root.innerHTML = `<div class="card-box empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Partner ${e(id || '')} not found</p><a class="btn btn--accent" href="partners.html">Back to partners</a></div>`; return; }
  const kycKey = `kyc_${p.id}`;
  const kyc = () => TCV.store.get(kycKey) || (p.status === 'Pending approval' ? {} : { gst: true, pan: true, cheque: true, address: true });
  const gstOk = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(p.gstin || '');
  const panOk = /^[A-Z]{5}\d{4}[A-Z]$/.test(p.pan || '');
  const panInGst = (p.gstin || '').slice(2, 12) === p.pan;
  const groupsFor = () => pricing.groups.filter((g) => (p.type === 'Sales Partner' ? g.type === 'partner' : g.type === 'agent'));
  const save = async (patch, msg, audit) => { await api.update('partners', p.id, patch); crm.audit(audit, 'Partner', p.id, msg); await load(); render(); ui.toast(msg, { type: 'success' }); };
  const setUsers = async (status) => { for (const u of users) await api.update('users', u.id, { status }); }; // B2B login follows the account status
  const setGroup = async (name) => { const P2 = structuredClone(pricing); P2.groups.forEach((g) => { g.members = g.members.filter((m) => m !== p.id); if (g.name === name) g.members.push(p.id); }); await api.save('pricing', P2); };

  function render() {
    const k = kyc();
    const util = w.credit ? Math.round((w.creditUsed / w.credit) * 100) : 0;
    const live = bookings.filter((b) => b.status !== 'Cancelled');
    $('[data-h1]').innerHTML = `${e(p.company)} <span class="h1-badges">${crm.badge(p.status)}</span>`;
    $('[data-sub]').textContent = `${p.id} · ${p.type} · ${p.city} · joined ${fmt.date(fmt.toDate(p.joinedOffset ?? 0))}`;
    document.title = `${p.company} · Partner · CRM`;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${p.id}</span>`;
    const checks = [['gst', 'GST registration certificate', `${p.company.toLowerCase().replace(/[^a-z]+/g, '-')}-gst.pdf`], ['pan', 'Company PAN card', 'pan.pdf'], ['cheque', 'Cancelled cheque (for refunds)', 'cheque.jpg'], ['address', 'Office address proof', 'rent-agreement.pdf']];
    root.innerHTML = `<div class="detail__main">
      ${p.status === 'Pending approval' ? `<section class="card-box request-box"><div class="card-box__head"><h2>Approval</h2><span class="text-sm text-muted">Applied ${fmt.ago(fmt.toDate(p.joinedOffset ?? 0))}</span></div>
        <p class="text-sm m-0">Check the documents and tax IDs, choose a pricing group and credit limit, then approve. The partner can log in to the B2B portal straight away.</p>
        ${canEdit ? `<form class="form-grid mt-4" data-approve novalidate><div class="field"><label class="field__label" for="ap-g">Pricing group *</label><select class="select" id="ap-g" name="group" required><option value="">Select</option>${crm.opts(groupsFor().map((g) => [g.name, `${g.name} (+${g.markupPct}%)`]))}</select></div><div class="field"><label class="field__label" for="ap-c">Credit limit (₹)</label><input class="input" id="ap-c" name="credit" type="number" min="0" step="10000" value="0"><small class="field__hint">0 = wallet only. Most new agents start on wallet.</small></div>
          <div class="cluster span-all"><button class="btn btn--accent" type="submit">${I('badge-check')} Approve account</button><button class="btn btn--outline" type="button" data-act="reject">${I('ban')} Reject</button></div></form>` : '<p class="text-sm text-muted">Only managers and admins can approve partners.</p>'}</section>` : ''}
      ${p.status === 'Rejected' ? `<p class="alert alert--danger">${I('ban')} Rejected: ${e(p.rejectReason || '—')}</p>` : ''}${p.status === 'Suspended' ? `<p class="alert alert--danger">${I('ban')} Suspended: ${e(p.suspendReason || '—')} — the partner can’t log in or book.</p>` : ''}
      <section class="card-box"><div class="card-box__head"><h2>KYC & tax details</h2>${Object.values(k).filter(Boolean).length === 4 && gstOk && panOk ? '<span class="badge badge--success">KYC complete</span>' : '<span class="badge badge--warning">KYC pending</span>'}</div>
        <dl class="kv"><dt>GSTIN</dt><dd><code>${e(p.gstin)}</code> ${gstOk ? `<span class="badge badge--success">Valid format</span> <small class="text-muted">${e(STATE[p.gstin.slice(0, 2)] || 'State ' + p.gstin.slice(0, 2))}</small>` : '<span class="badge badge--danger">Invalid format</span>'}</dd><dt>PAN</dt><dd><code>${e(p.pan)}</code> ${panOk ? (panInGst ? '<span class="badge badge--success">Matches GSTIN</span>' : '<span class="badge badge--warning">Not in GSTIN</span>') : '<span class="badge badge--danger">Invalid</span>'}</dd><dt>Contact</dt><dd>${e(p.contact)} · <a class="link" href="mailto:${e(p.email)}">${e(p.email)}</a>${p.phone ? ` · ${e(p.phone)}` : ''}</dd></dl>
        <ul class="kyc-list mt-4">${checks.map(([key, l, f]) => `<li><label class="check"><input type="checkbox" data-kyc="${key}" ${k[key] ? 'checked' : ''} ${p.status === 'Pending approval' && canEdit ? '' : 'disabled'}> <span>${l}</span></label><button class="link text-sm" type="button" data-file="${e(l)}" data-name="${e(f)}">${I('file-text')} ${e(f)}</button></li>`).join('')}</ul></section>
      <section class="card-box"><div class="card-box__head"><h2>Bookings</h2><span class="text-sm text-muted">${live.length} active · ${fmt.inr(live.reduce((a, b) => a + (b.amount || 0), 0))}</span></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Booking</th><th>Customer</th><th>Travel</th><th class="cell-num">Amount</th><th>Status</th></tr></thead><tbody>${bookings.map((b) => `<tr><td><a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a></td><td>${e(b.customer.replace(/ \(.*/, ''))}<br><small class="text-muted">${e(b.title)}</small></td><td>${fmt.date(fmt.toDate(b.travelOffset ?? 0), { short: true })}</td><td class="cell-num">${fmt.inr(b.amount)}</td><td>${crm.badge(b.status)}</td></tr>`).join('') || '<tr><td colspan="5" class="text-muted">No bookings yet.</td></tr>'}</tbody></table></div></section>
      <section class="card-box"><div class="card-box__head"><h2>Wallet activity</h2><a class="link text-sm" href="wallet.html?tab=ledger">Full ledger</a></div>
        <ul class="mini-list">${ledger.slice(0, 8).map((l) => `<li><div><strong>${e(l.reason)}</strong><small class="text-muted">${fmt.date(l.date)} · ${e(l.type)}</small></div><div class="mini-list__end"><strong class="${(l.signed ?? (l.type === 'Debit' ? -1 : 1)) < 0 ? 'text-danger' : 'text-success'}">${(l.signed ?? (l.type === 'Debit' ? -1 : 1)) < 0 ? '−' : '+'} ${fmt.inr(l.amount)}</strong></div></li>`).join('') || '<li class="text-muted">No wallet activity.</li>'}</ul></section></div>
      <aside class="detail__side">
        <section class="card-box"><h2 class="h5">Money</h2><div class="kpi-mini kpi-mini--stack"><div><small>Wallet</small><strong>${fmt.inr(w.balance || 0)}</strong></div><div><small>Credit limit</small><strong>${fmt.inr(w.credit || 0)}</strong></div><div><small>Credit used</small><strong>${fmt.inr(w.creditUsed || 0)} <span class="text-sm text-muted">${util}%</span></strong><div class="credit-meter ${util >= 100 ? 'is-over' : util >= 80 ? 'is-high' : ''}"><span style="width:${Math.min(100, util)}%"></span></div></div></div>${w.blocked ? '<p class="text-sm text-danger m-0 mt-2">Credit blocked</p>' : ''}<a class="btn btn--outline btn--sm mt-3" href="wallet.html?tab=credit">${I('credit-card')} Manage credit</a></section>
        <section class="card-box"><h2 class="h5">Pricing group</h2>${p.status === 'Active' && canEdit ? `<label class="sr-only" for="pg">Pricing group</label><select class="select" id="pg" data-group>${crm.opts(groupsFor().map((g) => [g.name, `${g.name} (+${g.markupPct}%)`]), p.pricingGroup || '')}</select><p class="text-xs text-muted m-0 mt-2">Changes the prices this partner sees on the B2B portal from their next search.</p>` : `<p class="m-0">${e(p.pricingGroup || 'Not set')}</p>`}</section>
        <section class="card-box"><h2 class="h5">Portal logins</h2>${users.length ? `<ul class="mini-list">${users.map((u) => `<li><div><strong>${e(u.name)}</strong><small class="text-muted">${e(u.email)}</small></div><div class="mini-list__end">${crm.badge({ active: 'Active', pending: 'Pending approval', rejected: 'Rejected', suspended: 'Suspended' }[u.status] || u.status)}</div></li>`).join('')}</ul>` : `<p class="text-sm text-muted m-0">Login: ${e(p.email)} (created on approval)</p>`}</section>
        ${canEdit ? `<section class="card-box"><h2 class="h5">Account</h2><div class="stack">${p.status === 'Active' ? `<button class="btn btn--ghost btn--block" type="button" data-act="suspend">${I('ban')} Suspend account</button>` : ''}${['Suspended', 'Rejected'].includes(p.status) ? `<button class="btn btn--outline btn--block" type="button" data-act="reactivate">${I('rotate-ccw')} ${p.status === 'Rejected' ? 'Reopen application' : 'Reactivate'}</button>` : ''}<a class="btn btn--ghost btn--block" href="mailto:${e(p.email)}">${I('mail')} Email partner</a></div></section>` : ''}</aside>`;
  }
  async function askReason(title, options, cta) {
    const m = ui.modal({ title, body: `<form class="stack" data-why novalidate><div class="stack">${options.map((r, i) => `<label class="check"><input type="radio" name="r" value="${e(r)}" ${i ? '' : 'checked'}> ${e(r)}</label>`).join('')}</div><div class="field"><label class="field__label" for="why-x">Note to partner</label><textarea class="textarea" id="why-x" name="x" rows="2"></textarea></div><button class="btn btn--danger btn--block" type="submit">${cta}</button></form>` });
    return new Promise((res) => m.querySelector('[data-why]').addEventListener('submit', (ev) => { ev.preventDefault(); ui.closeModal(m); res(ev.target.r.value + (ev.target.x.value ? ` — ${ev.target.x.value}` : '')); }));
  }
  root.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.dataset.kyc) { TCV.store.set(kycKey, { ...kyc(), [t.dataset.kyc]: t.checked }); render(); }
    if (t.matches('[data-group]')) { await setGroup(t.value); await save({ pricingGroup: t.value }, `${p.company} moved to ${t.value}.`, 'Pricing group changed'); }
  });
  root.addEventListener('submit', async (ev) => {
    if (!ev.target.matches('[data-approve]')) return;
    ev.preventDefault();
    const f = ev.target, k = kyc();
    if (!f.group.value) { f.group.focus(); ui.toast('Choose a pricing group.', { type: 'error' }); return; }
    if (!gstOk || !panOk) { ui.toast('GSTIN or PAN format is invalid — reject or ask the partner to correct it.', { type: 'error', title: 'Can’t approve' }); return; }
    if (Object.values(k).filter(Boolean).length < 4) { ui.toast('Tick all four KYC documents after checking them.', { type: 'warning', title: 'KYC incomplete' }); return; }
    const credit = +f.credit.value || 0;
    if (!(await ui.confirm({ title: `Approve ${p.company}?`, message: `${f.group.value} pricing · ${credit ? fmt.inr(credit) + ' credit' : 'wallet only'}. A welcome email with the portal link is sent to ${p.email}.`, confirmText: 'Approve' }))) return;
    await api.update('wallets', w.id, { credit, creditUsed: 0 });
    await setGroup(f.group.value);
    await setUsers('active');
    await save({ status: 'Active', pricingGroup: f.group.value, creditLimit: credit, approvedBy: me.id, approvedAt: new Date().toISOString() }, `${p.company} approved — they can log in to the B2B portal now.`, 'Approved');
  });
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.file) { ui.modal({ title: b.dataset.file, body: `<div class="receipt"><p class="receipt__bank">${I('file-text')} <strong>${e(b.dataset.name)}</strong></p><dl class="kv"><dt>Company</dt><dd>${e(p.company)}</dd><dt>GSTIN</dt><dd><code>${e(p.gstin)}</code></dd><dt>PAN</dt><dd><code>${e(p.pan)}</code></dd><dt>Uploaded</dt><dd>${fmt.date(fmt.toDate(p.joinedOffset ?? 0))} during sign-up</dd></dl><p class="text-xs text-muted m-0">${I('lock')} Opens in the secure viewer in the live build (signed link, watermark).</p></div>` }); return; }
    const a = b.dataset.act;
    if (a === 'reject') { const r = await askReason(`Reject ${p.company}`, ['GST certificate name does not match PAN', 'Incomplete documents', 'Not a registered travel business', 'Duplicate account'], 'Reject application'); await setUsers('rejected'); await save({ status: 'Rejected', rejectReason: r }, `${p.company} rejected — email sent with the reason.`, 'Rejected'); }
    else if (a === 'suspend') { const r = await askReason(`Suspend ${p.company}`, ['Credit overdue by 45+ days', 'Policy violation', 'Requested by partner', 'KYC expired'], 'Suspend account'); await setUsers('suspended'); await api.update('wallets', w.id, { blocked: true }); await save({ status: 'Suspended', suspendReason: r }, `${p.company} suspended. Portal access and credit are blocked.`, 'Suspended'); }
    else if (a === 'reactivate') { const toPending = p.status === 'Rejected'; await setUsers(toPending ? 'pending' : 'active'); if (!toPending) await api.update('wallets', w.id, { blocked: false }); await save({ status: toPending ? 'Pending approval' : 'Active', suspendReason: null, rejectReason: null }, toPending ? 'Application reopened for review.' : `${p.company} reactivated.`, toPending ? 'Reopened' : 'Reactivated'); }
  });
  render();
});
