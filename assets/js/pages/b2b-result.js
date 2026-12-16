/** B2B booking result (?booking=&status=success|failed|pending) — confirmation with next steps, or retry via the gateway. */
TCV.ready(async ({ fmt, api, paths, trip }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const P = new URLSearchParams(location.search);
  const { data: all } = await api.get('bookings', {}, { delay: false });
  const b = all.find((x) => x.id === P.get('booking'));
  const root = $('[data-root]');
  if (!b) { root.innerHTML = `<div class="empty"><p class="empty__title">Booking not found</p><a class="btn btn--accent" href="bookings.html">Booking history</a></div>`; return; }
  const st = P.get('status') || (b.paymentStatus === 'Success' ? 'success' : 'pending');
  const ico = { success: ['circle-check', 'Booking received'], failed: ['circle-x', 'Payment failed'], pending: ['clock', 'Payment pending'] }[st];
  document.querySelector('[data-h1]').textContent = ico[1];
  root.innerHTML = `<div class="card-box stack"><span class="auth-state__icon ${st === 'failed' ? 'is-danger' : ''}">${I(ico[0], 'icon--lg')}</span>
    <h2 class="h2 m-0">${st === 'success' ? 'Booking ' + b.id + ' is in!' : st === 'failed' ? 'We couldn’t take the payment' : 'Waiting for the bank'}</h2>
    <p class="text-muted m-0">${st === 'success' ? `${fmt.inr(b.amount)} paid via ${e(b.method)}. Our operations team is confirming hotels and transfers with suppliers — usually within 24 hours. You’ll see the voucher on the booking page as soon as it’s confirmed.` : st === 'failed' ? `${e(P.get('reason') || 'The bank declined the transaction')}. No money was deducted. The booking is saved for 24 hours.` : 'Your bank hasn’t confirmed yet. This page updates after the gateway reports back; no need to pay again.'}</p>
    <dl class="kv" style="text-align:left"><dt>Booking</dt><dd><a class="cell-strong" href="booking.html?id=${b.id}">${b.id}</a></dd><dt>Trip</dt><dd>${e(b.title)}</dd><dt>Customer</dt><dd>${e(b.customer)}</dd><dt>Amount</dt><dd>${fmt.inr(b.amount)}</dd><dt>Status</dt><dd>${TCV.crm ? TCV.crm.badge(b.status) : e(b.status)}</dd></dl>
    <div class="cluster" style="justify-content:center"><a class="btn btn--accent" href="booking.html?id=${b.id}">${I('file-text')} View booking</a>${st === 'failed' ? `<a class="btn btn--outline" href="${paths.url('b2c/payment.html?booking=' + b.id)}">${I('rotate-cw')} Retry payment</a>` : ''}<a class="btn btn--ghost" href="packages.html">Make another booking</a></div></div>`;
  void trip;
});
