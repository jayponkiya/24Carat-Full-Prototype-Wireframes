/** Payment status — success (booking ref + confetti + receipt), failed (retry), pending (check status). */
TCV.ready(async ({ ui, fmt, api, disc, store, trip }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = disc.icon;
  const p = disc.params();
  const id = p.get('booking');
  let status = p.get('status') || 'pending';
  const root = $('[data-ps-root]');

  async function load() {
    const { data } = await api.get('bookings', {}, { delay: false });
    return data.find((x) => x.id === id);
  }
  let b = await load();
  if (!b) {
    root.innerHTML = `<div class="bk-panel"><div class="empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><h1 class="empty__title">We couldn’t find that payment</h1><p>If money was deducted, it will be refunded automatically within 5–7 working days.</p><div class="cluster cluster--center"><a class="btn btn--accent" href="index.html">Home</a><a class="btn btn--outline" href="contact.html">Contact support</a></div></div></div>`;
    return;
  }
  const lastPay = (b.payments || []).slice(-1)[0];

  function confetti() {
    if (TCV.motion.reduced || !window.gsap) return;
    const c = document.createElement('div');
    c.className = 'confetti';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<i></i>'.repeat(70);
    document.body.appendChild(c);
    [...c.children].forEach((el) => {
      gsap.set(el, { left: Math.random() * 100 + '%', rotation: Math.random() * 360 });
      gsap.to(el, { y: innerHeight + 60, x: (Math.random() - 0.5) * 240, rotation: '+=' + (360 + Math.random() * 540), duration: 2.4 + Math.random() * 1.8, delay: Math.random() * 0.6, ease: 'power1.in' });
    });
    setTimeout(() => c.remove(), 5200);
  }

  const receipt = () => `<div class="receipt" aria-label="Payment receipt">
    <div class="receipt__row"><span>Booking reference</span><strong>${b.id}</strong></div>
    <div class="receipt__row"><span>Trip</span><strong>${e(b.title)}</strong></div>
    ${b.travelDate ? `<div class="receipt__row"><span>Travel date</span><strong>${fmt.date(b.travelDate)}</strong></div>` : ''}
    <div class="receipt__row"><span>Travellers</span><strong>${fmt.plural(b.pax.adults, 'adult')}${b.pax.children ? ', ' + fmt.plural(b.pax.children, 'child', 'children') : ''}</strong></div>
    <div class="receipt__row"><span>Amount paid</span><strong>${fmt.inr(b.paid)}</strong></div>
    ${b.walletUsed ? `<div class="receipt__row"><span>From wallet</span><strong>${fmt.inr(b.walletUsed)}</strong></div>` : ''}
    ${b.due > 0 ? `<div class="receipt__row"><span>Balance due</span><strong>${fmt.inr(b.due)}${b.travelOffset ? ` by ${fmt.date(Math.max(1, b.travelOffset - 21))}` : ''}</strong></div>` : ''}
    <div class="receipt__row"><span>Method</span><strong>${e(b.method)}${lastPay ? ' · ' + lastPay.id : ''}</strong></div>
    <div class="receipt__row"><span>Paid on</span><strong>${fmt.dateTime(lastPay?.at || new Date())}</strong></div></div>`;

  function render() {
    if (status === 'success') {
      document.title = `Booking confirmed · ${b.id} | 24 Carat Vacations`;
      store.remove('cart');
      store.remove('coupon');
      if (b.type === 'custom') store.remove('builder_draft');
      root.innerHTML = `<div class="bk-panel"><div class="success-hero">
        <div class="success-hero__icon">${I('circle-check')}</div>
        <h1 class="h2">Payment successful!</h1>
        <p>${b.due > 0 ? `Your advance of ${fmt.inr(b.paid)} is received` : `We’ve received ${fmt.inr(b.paid)}`} for <strong>${e(b.title)}</strong>. Confirmation and e-voucher are on their way to ${e(b.email || 'your email')}.</p>
        <div class="ref-pill">${b.id}<button type="button" data-copy aria-label="Copy booking reference">${I('copy', 'icon--sm')}</button></div>
        <ol class="next-steps" role="list">
          <li class="is-done"><span>${I('check', 'icon--sm')}</span><div><strong>Payment received</strong><small>${fmt.dateTime(lastPay?.at || new Date())} · ${e(b.method)}</small></div></li>
          <li><span>2</span><div><strong>Supplier confirmation</strong><small>Hotels, flights and transfers confirmed within 24 hours (status: Supplier pending)</small></div></li>
          <li><span>3</span><div><strong>Vouchers &amp; documents</strong><small>${Object.keys(b.documents || {}).length ? 'Your uploaded documents are being verified' : 'Upload passports / IDs from My Trips'}</small></div></li>
          <li><span>4</span><div><strong>Bon voyage!</strong><small>${b.travelDate ? fmt.date(b.travelDate) + ' · ' : ''}24×7 on-trip support on WhatsApp</small></div></li>
        </ol>
        ${receipt()}
        <div class="cluster cluster--center mt-7 no-print"><a class="btn btn--accent" href="account/trip.html?id=${b.id}">${I('briefcase', 'icon--sm')} View in My Trips</a><button class="btn btn--outline" type="button" data-print>${I('printer', 'icon--sm')} Print receipt</button><a class="btn btn--ghost" href="index.html">${I('house', 'icon--sm')} Home</a></div>
      </div></div>`;
      confetti();
    } else if (status === 'failed') {
      document.title = `Payment failed · ${b.id} | 24 Carat Vacations`;
      root.innerHTML = `<div class="bk-panel"><div class="success-hero">
        <div class="success-hero__icon success-hero__icon--fail">${I('x-circle')}</div>
        <h1 class="h2">Payment failed</h1>
        <p>${e(p.get('reason') || 'Your bank declined the transaction')}. <strong>No money was deducted</strong> — if it was, it’s auto-refunded in 5–7 working days.</p>
        <div class="ref-pill">${b.id}</div>
        <div class="note mt-4">${I('info')}<span>Your booking and prices are held for 24 hours. Try another card, UPI app or bank.</span></div>
        <div class="cluster cluster--center mt-7"><a class="btn btn--accent" href="payment.html?booking=${b.id}">${I('rotate-ccw', 'icon--sm')} Retry payment</a><a class="btn btn--outline" href="https://wa.me/919825024024?text=${encodeURIComponent('Help with payment for ' + b.id)}" target="_blank" rel="noopener">${I('message-circle', 'icon--sm')} WhatsApp support</a><a class="btn btn--ghost" href="index.html">Home</a></div>
      </div></div>`;
    } else {
      document.title = `Payment pending · ${b.id} | 24 Carat Vacations`;
      root.innerHTML = `<div class="bk-panel"><div class="success-hero">
        <div class="success-hero__icon success-hero__icon--pend">${I('hourglass')}</div>
        <h1 class="h2">Payment pending</h1>
        <p>Your bank hasn’t confirmed the payment of <strong>${fmt.inr(b.payNow - (b.walletUsed || 0))}</strong> yet. This usually takes a few minutes — we’ll email you as soon as it clears.</p>
        <div class="ref-pill">${b.id}</div>
        <p class="text-sm text-muted" aria-live="polite" data-auto>Checking again in <b data-count>30</b>s…</p>
        <div class="cluster cluster--center mt-5"><button class="btn btn--accent" type="button" data-check>${I('refresh-cw', 'icon--sm')} Check status now</button><a class="btn btn--outline" href="payment.html?booking=${b.id}">Pay again</a></div>
        <p class="text-xs text-muted mt-4">Don’t pay twice if money left your account — a duplicate is refunded automatically.</p>
      </div></div>`;
      let n = 30;
      const t = setInterval(() => { n -= 1; const c = $('[data-count]'); if (c) c.textContent = n; if (n <= 0) { clearInterval(t); check(); } }, 1000);
      root.addEventListener('click', (ev) => { if (ev.target.closest('[data-check]')) { clearInterval(t); check(ev.target.closest('[data-check]')); } }, { once: false });
    }
    ui.bind(root);
    if (window.gsap && !TCV.motion.reduced) gsap.from('.success-hero > *', { autoAlpha: 0, y: 16, stagger: 0.05, duration: 0.45, clearProps: 'all' });
  }

  async function check(btn) {
    // API: GET /api/v1/payments/:id — demo: the bank clears the pending payment
    await ui.busy(btn, () => new Promise((r) => setTimeout(r, 1400)));
    b = await trip.settle(b.id, 'success');
    status = 'success';
    history.replaceState(null, '', `?booking=${b.id}&status=success`);
    ui.toast('Your bank confirmed the payment.', { type: 'success', title: 'Payment received' });
    render();
  }

  root.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-copy]')) { navigator.clipboard?.writeText(b.id); ui.toast('Booking reference copied.', { type: 'success' }); }
    if (ev.target.closest('[data-print]')) window.print();
  });
  render();
});
