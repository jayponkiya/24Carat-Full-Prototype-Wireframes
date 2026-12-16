/**
 * wallet.js — one engine for wallet + credit money movements (CRM now, B2B portal in Phase 9).
 *   TCV.wallet.all()                       → wallets with owner names
 *   TCV.wallet.get(ownerId)                → wallet (created on first use)
 *   TCV.wallet.post({ owner, type, amount, reason, ref, by, credit }) → appends a ledger row, updates balance
 *       type: 'Credit' (money in) | 'Debit' (money out) | 'Adjustment' (signed amount, reason mandatory)
 *       credit: true → moves the credit-used figure instead of the cash balance
 * The ledger is append-only: rows are never edited or deleted; corrections are new Adjustment rows.
 * API: POST /api/v1/admin/wallets/:id/transactions
 */
(function (TCV) {
  'use strict';
  const { api, store } = TCV;
  async function get(owner) {
    const { data } = await api.get('wallets', {}, { delay: false });
    let w = data.find((x) => x.owner === owner);
    if (!w) { w = { id: 'W-' + owner, owner, ownerType: owner.startsWith('P-') ? 'partner' : 'customer', balance: 0, credit: 0, creditUsed: 0 }; await api.create('wallets', w); }
    return w;
  }
  async function post({ owner, type, amount, reason, ref = '', by = 'system', credit = false }) {
    if (!reason || !String(reason).trim()) throw new Error('A reason is required for every wallet entry.');
    const w = await get(owner);
    const signed = type === 'Debit' ? -Math.abs(amount) : type === 'Credit' ? Math.abs(amount) : Number(amount);
    const patch = credit ? { creditUsed: Math.max(0, (w.creditUsed || 0) - signed) } : { balance: (w.balance || 0) + signed };
    if (!credit && patch.balance < 0) throw new Error(`Not enough balance — available ${TCV.fmt.inr(w.balance)}.`);
    await api.update('wallets', w.id, patch);
    const row = { id: api.nextId('LG-', 90100), wallet: w.id, owner, type, reason: reason.trim(), amount: Math.abs(signed), signed, balanceAfter: credit ? w.balance : patch.balance, creditUsedAfter: credit ? patch.creditUsed : w.creditUsed, account: credit ? 'credit' : 'wallet', ref, by, at: 0, createdAt: new Date().toISOString() };
    await api.create('ledger', row);
    if (owner === 'C-5512' && !credit) store.set('wallet', { balance: patch.balance }); // keeps the B2C demo customer's wallet in step
    return { wallet: { ...w, ...patch }, row };
  }
  async function all() {
    const [{ data: ws }, { data: ps }, { data: cs }] = await Promise.all(['wallets', 'partners', 'customers'].map((n) => api.get(n, {}, { delay: false })));
    return ws.map((w) => ({ ...w, name: (ps.find((p) => p.id === w.owner)?.company) || (cs.find((c) => c.id === w.owner)?.name) || w.owner, partner: ps.find((p) => p.id === w.owner) || null, available: (w.balance || 0) + Math.max(0, (w.credit || 0) - (w.creditUsed || 0)) }));
  }
  TCV.wallet = { get, post, all };
})(window.TCV);
