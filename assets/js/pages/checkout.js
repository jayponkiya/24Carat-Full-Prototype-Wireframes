/**
 * Checkout — login gate → travellers (saved travellers) → documents (passport/ID upload preview)
 * → supplier price re-check (price-changed modal) → payment (gateway / wallet / split, full or 25% advance).
 * Source: tcv_cart (package / hotel / flight from Phase 2 pages, or a builder draft when ?src=builder).
 */
TCV.ready(async ({ ui, fmt, disc, store, trip, auth, api }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = disc.icon;
  const main = $('[data-co-main]');
  const STEPS = ['Travellers', 'Documents', 'Price check', 'Payment'];
  disc.crumbs($('[data-crumbs]'), [{ name: 'Checkout', href: 'b2c/checkout.html' }]);
  const D = await trip.load();
  const item = store.get('cart');

  if (!item || (item.type === 'custom' && !item.destinations?.length)) {
    main.innerHTML = `<div class="bk-panel"><div class="empty"><span class="empty__icon">${I('shopping-bag', 'icon--xl')}</span><p class="empty__title">Nothing to check out yet</p><p>Pick a holiday, hotel or flight — or design your own trip — and it will appear here.</p><div class="cluster cluster--center"><a class="btn btn--accent" href="packages.html">Browse packages</a><a class="btn btn--outline" href="build-your-trip.html">Build your trip</a></div></div></div>`;
    $('[data-summary]').innerHTML = '';
    $('[data-bk-bar]').hidden = true;
    $('[data-stepper-nav]').hidden = true;
    return;
  }

  const KEY = 'checkout_' + item.addedAt;
  const st = { step: 0, reached: 0, travellers: [], docs: {}, pan: '', later: false, delta: 0, rechecked: false, amount: 'full', method: 'gateway', ...(store.session.get(KEY) || {}) };
  const persist = () => store.session.set(KEY, st);
  const info = trip.describe(item, D);
  const intl = trip.price(item, D).intl;
  const count = item.type === 'hotel' ? 1 : info.adults + info.children;
  let code = store.get('coupon') || '';
  const quote = () => trip.price(item, D, { coupon: code, delta: st.delta });
  const travelIn = info.start ? Math.round((new Date(info.start) - fmt.toDate(0)) / 864e5) : 0;
  const canAdvance = ['package', 'custom'].includes(item.type) && travelIn >= 30;
  const wallet = () => (TCV.auth.session('b2c')?.refId === 'C-5512' ? store.get('wallet', { balance: 4500 }).balance : 0); // demo: only the seeded customer has credits
  const SEED = [
    { id: 'TR-1', title: 'Ms', first: 'Riya', last: 'Sharma', dob: '1994-03-12', type: 'adult', passport: 'Z4821937', expiry: '2031-05-20' },
    { id: 'TR-2', title: 'Mr', first: 'Arjun', last: 'Sharma', dob: '1992-07-08', type: 'adult', passport: 'Z5530184', expiry: '2030-11-02' },
    { id: 'TR-3', title: 'Master', first: 'Aarav', last: 'Sharma', dob: '2017-09-21', type: 'child', passport: '', expiry: '' },
  ];
  const saved = () => store.get('travellers') || (auth.session('b2c')?.role === 'customer' ? SEED : []);

  function summary() {
    const q = quote();
    const html = trip.summaryHTML(item, q, D);
    $('[data-summary]').innerHTML = $('[data-summary-m]').innerHTML = html;
    $('[data-bar-total]').textContent = fmt.inr(q.total);
  }
  function stepper() {
    $$('[data-stepper-nav] .stepper__item').forEach((li, i) => {
      li.classList.toggle('is-active', i === st.step);
      li.classList.toggle('is-done', i < st.reached || i < st.step);
      li.innerHTML = i <= st.reached && i !== st.step && i < 3 ? `<button type="button" data-goto="${i}"><span>${STEPS[i]}</span></button>` : `<span ${i === st.step ? 'aria-current="step"' : ''}>${STEPS[i]}</span>`;
    });
    $('[data-bk-bar]').hidden = !auth.session('b2c');
    $('[data-bar-next]').textContent = st.step === 3 ? 'Pay now' : 'Continue';
  }
  const head = (t, sub, extra = '') => `<div class="bk-panel__head"><div><p class="eyebrow">Step ${st.step + 1} of 4</p><h2>${t}</h2><p>${sub}</p></div>${extra}</div>`;
  const nav = (label = 'Continue', hint = '') => `<div class="bk-nav"><div>${st.step ? `<button class="btn btn--ghost" type="button" data-prev>${I('arrow-left', 'icon--sm')} Back</button>` : `<button class="btn btn--ghost" type="button" data-hist>${I('arrow-left', 'icon--sm')} Back</button>`}</div><div class="cluster"><span class="bk-nav__hint hide-mobile">${hint}</span><button class="btn btn--accent" type="submit">${label} ${I('arrow-right', 'icon--sm')}</button></div></div>`;

  /* ---------- login gate ---------- */
  function gate() {
    main.innerHTML = `<section class="bk-panel"><div class="bk-panel__head"><div><h2>Sign in to continue</h2><p>Your booking, documents and payments stay together in My Trips.</p></div></div>
      <div class="gate"><form class="stack" data-validate data-login novalidate>
        <button class="demo-chip" type="button" data-demo>${I('sparkles', 'icon--sm')} Use demo customer · customer@demo.24carat.in</button>
        <div class="field"><label class="field__label" for="co-email">Email</label><input class="input" id="co-email" name="email" type="email" required autocomplete="email"></div>
        <div class="field"><label class="field__label" for="co-pass">Password</label><input class="input" id="co-pass" name="password" type="password" required autocomplete="current-password"></div>
        <p class="field__error" data-login-err hidden></p>
        <button class="btn btn--accent btn--block btn--lg" type="submit">${I('log-in', 'icon--sm')} Sign in &amp; continue</button>
        <p class="text-sm text-muted m-0"><a class="link" href="forgot-password.html">Forgot password?</a></p>
      </form>
      <div class="gate__alt"><strong>New to 24 Carat?</strong><ul role="list"><li>${I('check', 'icon--sm')} Track every trip in one place</li><li>${I('check', 'icon--sm')} Save travellers for 1-tap checkout</li><li>${I('check', 'icon--sm')} Earn wallet cashback on bookings</li></ul><a class="btn btn--outline" href="register.html?next=checkout">${I('user-plus', 'icon--sm')} Create a free account</a></div></div></section>`;
    ui.bind(main);
    $('[data-demo]').addEventListener('click', () => { $('#co-email').value = 'customer@demo.24carat.in'; $('#co-pass').value = 'Demo@123'; });
    $('[data-login]').addEventListener('tcv:submit', async ({ detail: { data, form } }) => {
      const err = $('[data-login-err]');
      const r = await ui.busy(form.querySelector('[type=submit]'), () => auth.login(data.email, data.password, 'b2c'));
      if (!r.ok) { err.textContent = r.error; err.hidden = false; return; }
      ui.toast(`Welcome back, ${r.user.name.split(' ')[0]}!`, { type: 'success' });
      document.dispatchEvent(new CustomEvent('tcv:session'));
      render(true);
    });
  }

  /* ---------- steps ---------- */
  const R = [];
  R[0] = () => {
    const sv = saved();
    const s = auth.session('b2c');
    const rows = Array.from({ length: count }, (_, i) => {
      const t = st.travellers[i] || {};
      const child = item.type !== 'hotel' && i >= info.adults;
      return `<fieldset class="trav" data-trav="${i}"><legend>${I(child ? 'baby' : 'user', 'icon--sm')} ${child ? 'Child' : 'Adult'} ${child ? i - info.adults + 1 : i + 1}${i === 0 ? ' <span class="badge badge--gold">Lead traveller</span>' : ''}</legend>
        ${sv.length ? `<div class="trav__saved" aria-label="Saved travellers">${sv.filter((x) => (x.type === 'child') === child).map((x) => `<button class="chip" type="button" data-fill="${i}|${x.id}">${I('user-check', 'icon--sm')} ${e(x.first)} ${e(x.last)}</button>`).join('')}</div>` : ''}
        <div class="form-grid">
          <div class="field"><label class="field__label" for="t${i}-title">Title</label><select class="select" id="t${i}-title" name="t${i}-title">${(child ? ['Master', 'Miss'] : ['Mr', 'Ms', 'Mrs', 'Dr']).map((o) => `<option ${t.title === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
          <div class="field"><label class="field__label" for="t${i}-first">First name *</label><input class="input" id="t${i}-first" name="t${i}-first" required value="${e(t.first || '')}" autocomplete="${i ? 'off' : 'given-name'}" data-msg="As on ${intl ? 'passport' : 'ID'}"></div>
          <div class="field"><label class="field__label" for="t${i}-last">Last name *</label><input class="input" id="t${i}-last" name="t${i}-last" required value="${e(t.last || '')}" autocomplete="${i ? 'off' : 'family-name'}" data-msg="As on ${intl ? 'passport' : 'ID'}"></div>
          <div class="field"><label class="field__label" for="t${i}-dob">Date of birth *</label><input class="input" id="t${i}-dob" name="t${i}-dob" type="date" required data-rule="past" value="${e(t.dob || '')}" max="${fmt.iso(-1)}"></div>
          ${i === 0 ? `<div class="field"><label class="field__label" for="t0-email">Email *</label><input class="input" id="t0-email" name="t0-email" type="email" required value="${e(t.email || s?.email || '')}" autocomplete="email"></div><div class="field"><label class="field__label" for="t0-phone">Mobile *</label><input class="input" id="t0-phone" name="t0-phone" type="tel" required value="${e(t.phone || (s ? '+91 98200 45512' : ''))}" autocomplete="tel"></div>` : ''}
        </div></fieldset>`;
    }).join('');
    return `<form data-validate data-step-form novalidate>${head('Who’s travelling?', `${fmt.plural(count, item.type === 'hotel' ? 'lead guest' : 'traveller')} · names exactly as on ${intl ? 'passport' : 'government ID'}`)}${rows}
      <label class="check mt-4"><input type="checkbox" name="save" checked> Save travellers to my profile for faster checkout</label>
      <div class="field mt-4"><label class="field__label" for="co-notes">Special requests <span class="text-muted">(optional)</span></label><textarea class="textarea" id="co-notes" name="notes" rows="2" placeholder="Infant travelling, dietary needs, honeymoon set-up…">${e(st.notes || '')}</textarea></div>
      ${nav('Continue to documents')}</form>`;
  };
  R[1] = () => {
    const docRow = (key, label, sub, extra = '') => {
      const d = st.docs[key];
      return `<div class="doc-row"><div><h3>${I('id-card', 'icon--sm')} ${e(label)}</h3><p class="text-sm text-muted">${sub}</p>${extra}</div>
        <div data-doc-slot="${key}">${d ? preview(key, d) : `<label class="dropzone doc-drop">${I('cloud-upload', 'icon--lg')}<span><strong>Upload</strong> or drag file</span><small class="text-muted">JPG, PNG or PDF · max 5 MB</small><input type="file" accept="image/*,application/pdf" data-doc="${key}" aria-label="Upload ${e(label)}"></label>`}</div></div>`;
    };
    const rows = intl
      ? st.travellers.map((t, i) => docRow('passport-' + i, `Passport · ${t.first} ${t.last}`, 'Front page with photo. Must be valid 6 months after you return.', `<div class="form-grid mt-3"><div class="field"><label class="field__label" for="pp${i}">Passport no. *</label><input class="input" id="pp${i}" name="pp${i}" required pattern="[A-Za-z][0-9]{7}" data-msg="8 characters, e.g. Z4821937" value="${e(t.passport || '')}"></div><div class="field"><label class="field__label" for="px${i}">Expiry *</label><input class="input" id="px${i}" name="px${i}" type="date" required data-rule="future" value="${e(t.expiry || '')}"></div></div>`)).join('') +
        `<div class="doc-row"><div><h3>${I('file-text', 'icon--sm')} PAN of lead traveller</h3><p class="text-sm text-muted">Required by RBI for overseas tour packages (TCS 5%, claimable in your ITR).</p></div><div class="field"><label class="field__label" for="co-pan">PAN *</label><input class="input" id="co-pan" name="pan" required data-rule="pan" value="${e(st.pan || 'BQXPS4512K')}" autocomplete="off"></div></div>`
      : docRow('id-0', `Government ID · ${st.travellers[0]?.first || 'Lead traveller'}`, 'Aadhaar, PAN, driving licence or voter ID — hotels ask for it at check-in.', `<div class="field mt-3"><label class="field__label" for="co-idt">ID type</label><select class="select" id="co-idt" name="idType"><option>Aadhaar</option><option>PAN card</option><option>Driving licence</option><option>Voter ID</option></select></div>`);
    return `<form data-validate data-step-form novalidate>${head(intl ? 'Travel documents' : 'ID proof', intl ? 'Passports are checked by our visa desk within 4 working hours.' : 'Optional now — needed 72 hours before travel.', `<span class="badge">${I('lock', 'icon--sm')} Encrypted</span>`)}
      ${rows}
      <label class="check mt-4"><input type="checkbox" name="later" ${st.later ? 'checked' : ''}> I’ll upload files later from My Trips (details above still required)</label>
      ${nav('Check live prices', 'Files are visible only to our operations team')}</form>`;
  };
  R[2] = () => `${head('Checking live prices', 'We confirm availability and the final price with every supplier before you pay.')}
    <div class="recheck-box"><span class="recheck__spin" aria-hidden="true"></span><ul class="recheck-list" role="list" aria-live="polite">${checks().map((c) => `<li>${I('circle-check', 'icon--sm')} ${c}</li>`).join('')}</ul></div>`;
  R[3] = () => {
    const q = quote();
    const adv = Math.round(q.total * 0.25 / 100) * 100;
    const payNow = st.amount === 'advance' && canAdvance ? adv : q.total;
    const w = wallet();
    const walletPart = Math.min(w, payNow);
    if (st.method === 'wallet' && w < payNow) st.method = 'gateway';
    return `<form data-step-form data-pay-form novalidate>${head('Payment', 'Choose how much and how to pay. You’ll get the voucher by email after payment.')}
      ${canAdvance ? `<h3 class="h5">How much now?</h3><div class="pay-opts" role="radiogroup" aria-label="Amount">
        <label class="opt"><input type="radio" name="amount" value="full" ${st.amount !== 'advance' ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>Pay in full</strong><small>Nothing more to pay later</small></span><span class="opt__price"><strong>${fmt.inr(q.total)}</strong></span></label>
        <label class="opt"><input type="radio" name="amount" value="advance" ${st.amount === 'advance' ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__main"><strong>Pay 25% advance</strong><small>Balance ${fmt.inr(q.total - adv)} due by ${fmt.date(Math.max(1, travelIn - 21))}</small></span><span class="opt__price"><strong>${fmt.inr(adv)}</strong></span></label></div>` : ''}
      <h3 class="h5 mt-6">Pay with</h3><div class="pay-opts" role="radiogroup" aria-label="Payment method">
        <label class="opt opt--ico"><input type="radio" name="method" value="gateway" ${st.method === 'gateway' ? 'checked' : ''}><span class="opt__radio">${I('check')}</span><span class="opt__ico">${I('credit-card')}</span><span class="opt__main"><strong>UPI, card or net banking</strong><small>Secure payment gateway · no extra fee</small></span><span class="opt__price"><strong>${fmt.inr(payNow)}</strong></span></label>
        <label class="opt opt--ico ${w >= payNow ? '' : 'is-disabled'}"><input type="radio" name="method" value="wallet" ${st.method === 'wallet' ? 'checked' : ''} ${w >= payNow ? '' : 'disabled'}><span class="opt__radio">${I('check')}</span><span class="opt__ico">${I('wallet')}</span><span class="opt__main"><strong>24 Carat wallet</strong><small>Balance ${fmt.inr(w)}${w >= payNow ? '' : ' · not enough for this payment'}</small></span><span class="opt__price"><strong>${fmt.inr(payNow)}</strong></span></label>
        <label class="opt opt--ico ${w > 0 && w < payNow ? '' : 'is-disabled'}"><input type="radio" name="method" value="split" ${st.method === 'split' ? 'checked' : ''} ${w > 0 && w < payNow ? '' : 'disabled'}><span class="opt__radio">${I('check')}</span><span class="opt__ico">${I('split')}</span><span class="opt__main"><strong>Wallet + gateway (split)</strong><small>Use ${fmt.inr(walletPart)} from wallet, pay ${fmt.inr(payNow - walletPart)} online</small>${st.method === 'split' ? `<span class="split-meter" aria-hidden="true"><i style="width:${(walletPart / payNow) * 100}%"></i><i style="width:${100 - (walletPart / payNow) * 100}%"></i></span><span class="split-legend"><span>Wallet ${fmt.inr(walletPart)}</span><span>Online ${fmt.inr(payNow - walletPart)}</span></span>` : ''}</span><span class="opt__price"><strong>${fmt.inr(payNow)}</strong></span></label></div>
      <div class="mt-6"><label class="field__label" for="co-coupon">Coupon code</label><div class="coupon"><input class="input" id="co-coupon" name="code" value="${e(code)}" placeholder="e.g. FIRSTTRIP" autocomplete="off"><button class="btn btn--outline" type="button" data-apply>Apply</button>${q.discount ? '<button class="btn btn--ghost" type="button" data-coupon-rm>Remove</button>' : ''}</div><p class="field__error" data-coupon-err ${q.coupon && !q.coupon.ok ? '' : 'hidden'}>${q.coupon && !q.coupon.ok ? e(q.coupon.error) : ''}</p>${q.discount ? `<p class="sum__save">${I('badge-percent', 'icon--sm')} ${e(q.coupon.label)} applied — you save ${fmt.inr(q.discount)}</p>` : `<div class="coupon-hint">${['FIRSTTRIP', 'ISLAND6K', 'BALLOONLOVE'].map((c) => `<button type="button" data-try="${c}">${c}</button>`).join('')}</div>`}</div>
      <div class="field mt-5"><label class="check"><input type="checkbox" name="terms" required><span>I agree to the <a class="link" href="terms.html" target="_blank">terms</a> and <a class="link" href="cancellation.html" target="_blank">cancellation policy</a></span></label></div>
      <div class="bk-nav"><button class="btn btn--ghost" type="button" data-prev>${I('arrow-left', 'icon--sm')} Back</button><button class="btn btn--accent btn--lg" type="submit" data-pay>${I('lock', 'icon--sm')} Pay ${fmt.inr(payNow)}</button></div>
      <div class="trust-row"><span>${I('shield-check', 'icon--sm')} PCI-DSS gateway</span><span>${I('rotate-ccw', 'icon--sm')} Easy refunds to source</span><span>${I('headset', 'icon--sm')} 24×7 support</span></div></form>`;
  };
  function checks() {
    const c = [];
    if (item.type === 'package') c.push(`Package rate for ${fmt.date(info.start)}`, 'Hotel allocation', 'Transfers & sightseeing');
    if (item.type === 'package' && item.flight) c.push(`Flight fare & seats · ${item.flight.airline} ${item.flight.code}`);
    if (item.type === 'custom') { if (item.flight) c.push('Flight fare & seats'); if (Object.keys(item.hotels || {}).length) c.push('Hotel rooms & rates'); if (item.vehicle) c.push('Vehicle availability'); }
    if (item.type === 'hotel') c.push('Room availability', 'Nightly rate');
    if (item.type === 'flight') c.push('Fare & seats held');
    c.push('Taxes & GST');
    return c;
  }
  function preview(key, d) {
    return `<div class="doc-prev">${d.thumb ? `<img src="${d.thumb}" alt="Preview of ${e(d.name)}">` : `<span class="doc-prev__pdf">${I('file-text')}</span>`}<div><strong>${e(d.name)}</strong><small>${(d.size / 1024).toFixed(0)} KB · <span class="badge badge--info">Uploaded</span></small></div><button class="icon-btn" type="button" data-doc-rm="${key}" aria-label="Remove file">${I('trash-2', 'icon--sm')}</button></div>`;
  }

  /* ---------- render & flow ---------- */
  function render(focus) {
    stepper();
    summary();
    if (!auth.session('b2c')) return gate();
    main.innerHTML = `<section class="bk-panel">${R[st.step]()}</section>`;
    ui.bind(main);
    $('form[data-validate][data-step-form]', main)?.addEventListener('tcv:submit', onStep);
    if (st.step === 2) runRecheck();
    if (window.gsap && !TCV.motion.reduced) gsap.from(main.firstElementChild, { autoAlpha: 0, y: 12, duration: 0.35, clearProps: 'all' });
    if (focus) { const h = $('h2', main); h?.setAttribute('tabindex', '-1'); h?.focus({ preventScroll: true }); window.scrollTo({ top: $('.bk-layout').offsetTop - 90, behavior: TCV.motion.reduced ? 'auto' : 'smooth' }); }
  }
  function go(n) { st.step = n; st.reached = Math.max(st.reached, n); persist(); render(true); }

  async function runRecheck() {
    const li = $$('.recheck-list li', main);
    for (const l of li) { await new Promise((r) => setTimeout(r, 450)); l.classList.add('is-done'); }
    // API: POST /api/v1/bookings/recheck — demo: first re-check of a package / custom trip finds a small supplier increase
    if (!st.rechecked && ['package', 'custom'].includes(item.type)) {
      const before = quote().total;
      st.delta = Math.max(800, Math.round((trip.price(item, D).subtotal * 0.018) / 100) * 100);
      st.rechecked = true; persist();
      const after = quote().total;
      const m = ui.modal({ title: 'The price has changed', size: 'sm', body: `<div class="recheck">${I('triangle-alert', 'icon--xl')}<p>A supplier updated their rate since you started. Here’s the new total for your trip:</p><div class="price-diff"><s>${fmt.inr(before)}</s>${I('arrow-right')}<strong>${fmt.inr(after)}</strong></div><p class="text-sm text-muted">Difference ${fmt.inr(after - before)} · includes GST${quote().tcs ? ' & TCS' : ''}</p></div>`, foot: `<button class="btn btn--ghost" type="button" data-back>Go back</button><button class="btn btn--accent" type="button" data-accept>Accept &amp; continue</button>` });
      m.querySelector('[data-accept]').addEventListener('click', () => { ui.closeModal(m); ui.toast('New price accepted and held for 15 minutes.', { type: 'success' }); go(3); });
      m.querySelector('[data-back]').addEventListener('click', () => { ui.closeModal(m); go(1); });
      summary();
      return;
    }
    st.rechecked = true; persist();
    ui.toast('Prices confirmed — no changes.', { type: 'success' });
    setTimeout(() => go(3), 500);
  }

  function onStep({ detail: { data } }) {
    if (st.step === 0) {
      st.travellers = Array.from({ length: count }, (_, i) => ({ ...(st.travellers[i] || {}), title: data[`t${i}-title`], first: data[`t${i}-first`].trim(), last: data[`t${i}-last`].trim(), dob: data[`t${i}-dob`], type: item.type !== 'hotel' && i >= info.adults ? 'child' : 'adult', ...(i === 0 ? { email: data['t0-email'], phone: data['t0-phone'] } : {}) }));
      st.notes = data.notes;
      if (data.save) {
        const sv = saved();
        st.travellers.forEach((t) => { if (!sv.some((x) => x.first.toLowerCase() === t.first.toLowerCase() && x.last.toLowerCase() === t.last.toLowerCase())) sv.push({ id: 'TR-' + Date.now().toString(36) + sv.length, title: t.title, first: t.first, last: t.last, dob: t.dob, type: t.type, passport: '', expiry: '' }); });
        store.set('travellers', sv);
      }
      return go(1);
    }
    if (st.step === 1) {
      st.later = !!data.later;
      if (intl) st.travellers.forEach((t, i) => { t.passport = data['pp' + i].toUpperCase(); t.expiry = data['px' + i]; });
      st.pan = (data.pan || '').toUpperCase();
      st.idType = data.idType;
      if (intl && info.start) {
        const back = new Date(new Date(info.start).getTime() + (info.nights + 180) * 864e5);
        const bad = st.travellers.findIndex((t) => new Date(t.expiry) < back);
        if (bad > -1) { ui.toast(`${st.travellers[bad].first}’s passport must be valid until ${fmt.date(back)} (6 months after return).`, { type: 'error', title: 'Passport validity' }); $('#px' + bad)?.focus(); return; }
      }
      const missing = intl ? st.travellers.some((_, i) => !st.docs['passport-' + i]) : false;
      if (missing && !st.later) { ui.toast('Upload each passport, or tick “I’ll upload later”.', { type: 'warning' }); return; }
      return go(2);
    }
  }
  main.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-pay-form]')) return;
    ev.preventDefault();
    const terms = ev.target.terms;
    if (!terms.checked) { terms.closest('.field').classList.add('is-invalid'); ui.toast('Please accept the terms to continue.', { type: 'error' }); terms.focus(); return; }
    pay(ev.target.querySelector('[data-pay]'));
  });
  main.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.name === 'amount' || t.name === 'method') { st[t.name] = t.value; persist(); render(); return; }
    if (t.matches('[data-doc]')) {
      const f = t.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { ui.toast('That file is over 5 MB — try a smaller scan.', { type: 'error' }); t.value = ''; return; }
      const thumb = f.type.startsWith('image/') ? await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }) : null;
      st.docs[t.dataset.doc] = { name: f.name, size: f.size, type: f.type, at: new Date().toISOString() };
      persist();
      $(`[data-doc-slot="${t.dataset.doc}"]`).innerHTML = preview(t.dataset.doc, { ...st.docs[t.dataset.doc], thumb });
      ui.toast(`${f.name} uploaded — status: Uploaded.`, { type: 'success' });
    }
  });
  main.addEventListener('click', (ev) => {
    const fill = ev.target.closest('[data-fill]');
    if (fill) {
      const [i, id] = fill.dataset.fill.split('|');
      const x = saved().find((s) => s.id === id);
      const set = (n, v) => { const el = main.querySelector(`[name="t${i}-${n}"]`); if (el) { el.value = v; el.closest('.field')?.classList.remove('is-invalid'); } };
      set('title', x.title); set('first', x.first); set('last', x.last); set('dob', x.dob);
      st.travellers[i] = { ...(st.travellers[i] || {}), passport: x.passport, expiry: x.expiry };
      ui.toast(`${x.first} ${x.last} added.`, { type: 'success' });
      return;
    }
    if (ev.target.closest('[data-hist]')) { if (item.type === 'custom') TCV.go('b2c/trip-summary.html'); else if (item.slug) TCV.go('b2c/package.html?id=' + item.slug); else history.back(); return; }
    const rm = ev.target.closest('[data-doc-rm]');
    if (rm) { delete st.docs[rm.dataset.docRm]; persist(); render(); return; }
    if (ev.target.closest('[data-prev]')) return go(Math.max(0, st.step - 1 - (st.step === 3 ? 1 : 0)));
    const g = ev.target.closest('[data-goto]');
    if (g) return go(+g.dataset.goto);
    const tr = ev.target.closest('[data-try]');
    if (tr) { $('#co-coupon').value = tr.dataset.try; return applyCoupon(); }
    if (ev.target.closest('[data-apply]')) return applyCoupon();
    if (ev.target.closest('[data-coupon-rm]')) { code = ''; store.remove('coupon'); render(); }
  });
  $('[data-stepper-nav]').addEventListener('click', (ev) => { const g = ev.target.closest('[data-goto]'); if (g) go(+g.dataset.goto); });
  $('[data-bar-next]').addEventListener('click', () => { const f = $('[data-step-form]', main); if (f) f.requestSubmit(); });
  $('[data-open-sum]').addEventListener('click', () => ui.openDrawer('sum-drawer'));

  function applyCoupon() {
    const v = $('#co-coupon').value.trim();
    const r = trip.coupon(v, trip.price(item, D, { delta: st.delta }).subtotal);
    if (!r.ok) { const er = $('[data-coupon-err]'); er.textContent = r.error; er.hidden = false; return; }
    code = r.code; store.set('coupon', code); render();
    ui.toast(`${r.label} applied.`, { type: 'success', title: 'Coupon applied' });
  }

  async function pay(btn) {
    const q = quote();
    const payNow = st.amount === 'advance' && canAdvance ? Math.round(q.total * 0.25 / 100) * 100 : q.total;
    const walletUsed = st.method === 'wallet' ? payNow : st.method === 'split' ? Math.min(wallet(), payNow) : 0;
    const method = { gateway: 'Gateway', wallet: 'Wallet', split: 'Wallet + Gateway' }[st.method];
    const b = await ui.busy(btn, async () => {
      const rec = await trip.createBooking({ item, quote: q, travellers: st.travellers, documents: st.docs, payNow, method, walletUsed });
      // Documents go to the CRM verification queue (Phase 7). API: POST /api/v1/documents
      for (const [k, d] of Object.entries(st.docs)) await api.create('documents', { id: api.nextId('D-', 8840), bookingId: rec.id, customerId: rec.customerId, customer: rec.customer, type: k.startsWith('passport') ? 'Passport' : st.idType || 'ID proof', traveller: st.travellers[+k.split('-')[1]] ? `${st.travellers[+k.split('-')[1]].first} ${st.travellers[+k.split('-')[1]].last}` : rec.customer, file: d.name, status: 'Uploaded', createdOffset: 0 });
      return rec;
    });
    store.session.remove(KEY);
    if (st.method === 'wallet') { await trip.settle(b.id, 'success'); TCV.go(`b2c/payment-status.html?booking=${b.id}&status=success`); return; }
    TCV.go(`b2c/payment.html?booking=${b.id}`);
  }

  render();
  document.addEventListener('tcv:session', () => stepper());
});
