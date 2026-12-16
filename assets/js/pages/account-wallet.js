/** Wallet — balance, ledger (filter / search / export), how it works. Customer top-up is not offered (refunds, cashback & promo credits only). */
TCV.ready(async ({ ui, fmt, disc, acct }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = acct.I;
  const root = $('[data-wallet-root]');
  disc.crumbs($('[data-crumbs]'), [{ name: 'My account', href: 'b2c/account/profile.html' }, { name: 'Wallet', href: 'b2c/account/wallet.html' }]);
  acct.shell('wallet');
  const w = acct.wallet();
  const rows = await acct.ledger();
  const credits = rows.filter((r) => r.type === 'Credit').reduce((a, r) => a + r.amount, 0);
  const debits = rows.filter((r) => r.type === 'Debit').reduce((a, r) => a + r.amount, 0);
  root.innerHTML = `<section class="wallet-hero"><div><small>Available balance</small><strong data-count-to="${w.balance}">${fmt.inr(w.balance)}</strong><p>Use it on any package, hotel or flight at checkout — on its own or split with card/UPI.</p></div>
    <div class="cluster"><a class="btn btn--accent" href="../packages.html">${I('search')} Use on a trip</a><button class="btn btn--glass" type="button" data-topup>${I('plus')} Add money</button></div></section>
    <div class="trip-stats"><div class="stat"><span class="stat__ico">${I('arrow-down-left', '')}</span><div><strong>${fmt.inr(credits)}</strong><small>Total credited</small></div></div><div class="stat"><span class="stat__ico">${I('arrow-up-right', '')}</span><div><strong>${fmt.inr(debits)}</strong><small>Used on bookings</small></div></div><div class="stat"><span class="stat__ico">${I('infinity', '')}</span><div><strong>No expiry</strong><small>Refund credits</small></div></div></div>
    <div class="box"><div class="box__head"><div><h2>Transactions</h2><p>Every credit and debit, newest first.</p></div><div class="cluster"><select class="select select--sm" data-f aria-label="Filter transactions"><option value="">All</option><option>Credit</option><option>Debit</option></select><button class="btn btn--outline btn--sm" type="button" data-export>${I('download')} Export</button></div></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Description</th><th>Reference</th><th class="num">Amount</th></tr></thead><tbody data-rows></tbody></table></div></div>
    <div class="box"><div class="box__head"><div><h2>How your wallet works</h2></div></div><div class="how-steps">
      <div class="how-step">${I('rotate-ccw', '')}<strong>Refunds land instantly</strong><p>Choose wallet when cancelling and get the money back in seconds — no 7-day wait.</p></div>
      <div class="how-step">${I('gift', '')}<strong>Cashback &amp; promos</strong><p>Festive offers and referral rewards are credited here automatically.</p></div>
      <div class="how-step">${I('credit-card', '')}<strong>Pay at checkout</strong><p>Tick “Use wallet” on the payment step. Pay the rest by card, UPI or net banking.</p></div></div>
      <details class="accordion mt-5"><summary>Can I withdraw my wallet balance?</summary><p>Refund credits can be moved back to the original payment method on request (5–7 working days). Promo credits are for bookings only.</p></details>
      <details class="accordion"><summary>Does it expire?</summary><p>Refund credits never expire. Promotional credits show their validity in the description.</p></details></div>`;
  const paint = () => {
    const f = $('[data-f]').value;
    const list = rows.filter((r) => !f || r.type === f);
    $('[data-rows]').innerHTML = list.length ? list.map((r) => `<tr><td>${fmt.date(r.date)}</td><td>${e(r.reason || '')}</td><td>${r.ref && /^TCV-/.test(r.ref) ? `<a class="link" href="trip.html?id=${e(r.ref)}">${e(r.ref)}</a>` : e(r.ref || '—')}</td><td class="num ${r.type === 'Credit' ? 'ledger-amt--cr' : 'ledger-amt--dr'}">${r.type === 'Credit' ? '+' : '−'} ${fmt.inr(r.amount)}</td></tr>`).join('') : `<tr><td colspan="4">No ${f.toLowerCase()} transactions yet.</td></tr>`;
  };
  $('[data-f]').addEventListener('change', paint);
  paint();
  $('[data-export]').addEventListener('click', () => ui.toast(`Exported ${rows.length} transactions (demo).`, { type: 'success' }));
  $('[data-topup]').addEventListener('click', () => ui.modal({ title: 'Add money to wallet', size: 'sm', body: `<div class="stack"><p class="m-0">Wallet top-up for customers is <strong>coming soon</strong>. Your wallet is filled by refunds, cashback and promo credits — and you can always pay the rest at checkout by card or UPI.</p><a class="btn btn--accent btn--block" href="../packages.html">Browse holidays</a></div>` }));
});
