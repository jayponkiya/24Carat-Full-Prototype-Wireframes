/**
 * Fake payment gateway (Razorpay-style, test mode). ?booking=TCV-xxxxx
 * Pay buttons / demo controls → processing → payment-status.html?status=success|failed|pending
 * API: POST /api/v1/payments/order (create) · gateway redirect · POST /api/v1/payments/webhook (settle)
 */
TCV.ready(async ({ ui, fmt, api, trip }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const id = new URLSearchParams(location.search).get('booking');
  const { data: all } = await api.get('bookings', {}, { delay: false });
  const b = all.find((x) => x.id === id);
  const main = $('[data-gw]');
  // B2B bookings return to the partner portal result page; everything else to the customer payment-status page
  const res = (st, rs) => TCV.paths.url(`${b?.channel === 'B2B' ? 'b2b/booking-result' : 'b2c/payment-status'}.html?booking=${id}&status=${st}${rs ? '&reason=' + encodeURIComponent(rs) : ''}`);
  if (!b) {
    main.innerHTML = `<div class="gw__main"><div class="empty"><h1 class="empty__title">Payment link expired</h1><p>This payment session is no longer valid.</p><a class="btn btn--accent" href="index.html">Back to 24 Carat Vacations</a></div></div>`;
    return;
  }
  if (b.paymentStatus === 'Success') { location.replace(res('success')); return; }
  const amount = b.payNow - (b.walletUsed || 0);
  $('[data-gw-amt]').textContent = fmt.inr(amount);
  $('[data-gw-ref]').textContent = b.id;
  $('[data-gw-items]').innerHTML = `<div><span>${fmt.escape(b.title)}</span></div>${b.walletUsed ? `<div><span>Paid from wallet</span><span>− ${fmt.inr(b.walletUsed)}</span></div>` : ''}${b.payNow < b.amount ? `<div><span>Advance (25%)</span><span>${fmt.inr(b.payNow)}</span></div><div><span>Balance later</span><span>${fmt.inr(b.amount - b.payNow)}</span></div>` : `<div><span>Trip total</span><span>${fmt.inr(b.amount)}</span></div>`}`;
  document.title = `Pay ${fmt.inr(amount)} · ${b.id} | 24 Carat Vacations`;

  // Deterministic demo QR from the booking id
  let seed = [...b.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect class="qr-w" x="${x + 1}" y="${y + 1}" width="5" height="5"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  let cells = '';
  for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) { const inF = (x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20); if (!inF && rnd() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
  $('[data-qr]').innerHTML = finder(0, 0) + finder(22, 0) + finder(0, 22) + cells;

  // Card number formatting + brand
  const cn = $('#gw-cn');
  cn.addEventListener('input', () => {
    const d = cn.value.replace(/\D/g, '').slice(0, 16);
    cn.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
    $('[data-card-brand]').textContent = /^4/.test(d) ? 'VISA' : /^5[1-5]/.test(d) ? 'MASTERCARD' : /^6/.test(d) ? 'RUPAY' : '';
  });
  $('#gw-exp').addEventListener('input', (ev) => { const d = ev.target.value.replace(/\D/g, '').slice(0, 4); ev.target.value = d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d; });
  $('#gw-name').value = b.customer || '';
  $('[data-gw-form="card"]').dataset.validate = '';
  $('[data-gw-form="upi"]').dataset.validate = '';
  $$('[data-gw-form]').forEach((f) => ui.bind(f.parentElement));

  // Session countdown → auto-fail
  let left = 600;
  const timer = setInterval(() => {
    left -= 1;
    $('[data-gw-timer]').textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    if (left <= 0) { clearInterval(timer); finish('failed', 'Payment session timed out'); }
  }, 1000);

  let busy = false;
  async function finish(status, reason) {
    if (busy) return;
    busy = true;
    clearInterval(timer);
    const box = document.createElement('div');
    box.className = 'gw-processing';
    box.setAttribute('role', 'status');
    box.innerHTML = `<span class="recheck__spin" aria-hidden="true"></span><strong>${status === 'success' ? 'Processing payment…' : status === 'pending' ? 'Waiting for your bank…' : 'Contacting your bank…'}</strong><p class="text-sm text-muted m-0">Please don’t close or refresh this window.</p>`;
    $('.gw__main').appendChild(box);
    await new Promise((r) => setTimeout(r, 1600));
    await trip.settle(b.id, status);
    location.href = res(status, reason);
  }

  $$('[data-gw-form]').forEach((f) => f.addEventListener('tcv:submit', () => finish('success')));
  $$('[data-gw-form="netbanking"]').forEach((f) => f.addEventListener('submit', (ev) => { ev.preventDefault(); finish('success'); }));
  $('[data-gw]').addEventListener('click', (ev) => {
    const s = ev.target.closest('[data-sim]');
    if (s) finish(s.dataset.sim, s.dataset.sim === 'failed' ? 'Declined by issuing bank (demo)' : '');
  });
  $('[data-gw-cancel]').addEventListener('click', async () => {
    if (await ui.confirm({ title: 'Cancel this payment?', message: 'Your booking stays saved — you can retry within 24 hours.', confirmText: 'Yes, cancel', cancelText: 'Keep paying', danger: true })) finish('failed', 'Payment cancelled by you');
  });
});
