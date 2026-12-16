/**
 * Trip summary — itemised custom trip (from the builder draft) with day plan, GST/TCS, coupon,
 * Book now → checkout, or Request quotation → creates a CP- custom-package request + lead for the CRM.
 */
TCV.ready(async ({ ui, fmt, disc, store, trip, api, auth }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = disc.icon;
  const main = $('[data-ts-main]');
  disc.crumbs($('[data-crumbs]'), [{ name: 'Build your trip', href: 'b2c/build-your-trip.html' }, { name: 'Summary', href: 'b2c/trip-summary.html' }]);
  const D = await trip.load();
  const dr = store.get('builder_draft');
  const dest = (s) => D.destinations.find((d) => d.slug === s);

  if (!dr || !dr.destinations?.length || !dr.start) {
    main.innerHTML = `<div class="bk-panel"><div class="empty"><span class="empty__icon">${I('map', 'icon--xl')}</span><p class="empty__title">No trip to summarise yet</p><p>Start with a destination and dates — your summary builds itself as you go.</p><div class="cluster"><a class="btn btn--accent" href="build-your-trip.html">${I('wand-sparkles', 'icon--sm')} Build your trip</a><a class="btn btn--outline" href="packages.html">Browse ready packages</a></div></div></div>`;
    $('[data-summary]').innerHTML = '';
    $('[data-bk-bar]').hidden = true;
    return;
  }

  let code = store.get('coupon') || '';
  const quote = () => trip.price(dr, D, { coupon: code });
  const info = trip.describe(dr, D);
  $('[data-ts-title]').textContent = info.title;
  $('[data-ts-sub]').textContent = `${fmt.date(info.start)} · ${info.nights}N/${info.nights + 1}D · ${fmt.plural(info.adults, 'adult')}${info.children ? ', ' + fmt.plural(info.children, 'child', 'children') : ''} · from ${dr.origin}`;

  /* Auto day plan from destinations + nights */
  function dayPlan() {
    const days = [];
    let n = 1;
    dr.destinations.forEach((s, i) => {
      const d = dest(s);
      const nights = +dr.nights[s];
      const hl = d.highlights || [];
      for (let k = 0; k < nights; k++) {
        let t, txt;
        if (k === 0) { t = i === 0 ? `Arrive in ${d.name}` : `Transfer to ${d.name}`; txt = i === 0 ? `Meet & greet at the airport, private transfer to your hotel, evening at leisure.` : `Check out, transfer to ${d.name}, check in and relax.`; }
        else { t = hl[(k - 1) % Math.max(1, hl.length)] ? `${d.name} · ${hl[(k - 1) % hl.length]}` : `${d.name} at leisure`; txt = k % 2 ? 'Guided sightseeing with your driver; lunch at a local favourite.' : 'Free morning, optional activities — ask your consultant for ideas.'; }
        days.push({ n: n++, date: new Date(new Date(dr.start).getTime() + (n - 2) * 864e5), t, txt });
      }
    });
    days.push({ n, date: new Date(new Date(dr.start).getTime() + (n - 1) * 864e5), t: 'Fly home', txt: 'Breakfast, check out and transfer to the airport with lifelong memories.' });
    return days;
  }

  const EDIT = { Flights: 2, Hotels: 3, Transfers: 4, 'Add-ons': 5, Service: 6 };
  function render() {
    const q = quote();
    let g = '';
    const rows = q.lines.map((l) => {
      const h = l.group !== g ? `<tr class="ts-group"><td colspan="2">${e(l.group)}${EDIT[l.group] < 6 ? `<a class="link ts-edit" href="build-your-trip.html?step=${EDIT[l.group]}">Edit</a>` : ''}</td></tr>` : '';
      g = l.group;
      return `${h}<tr><td>${e(l.label)}<small>${e(l.detail || '')}</small></td><td>${fmt.inr(l.amount)}</td></tr>`;
    }).join('');
    main.innerHTML = `
      <section class="bk-panel"><div class="bk-panel__head"><div><h2>Price breakup</h2><p>All prices in INR, inclusive of supplier taxes.</p></div><a class="btn btn--outline btn--sm" href="build-your-trip.html?step=0">${I('pencil', 'icon--sm')} Edit trip</a></div>
        <table class="ts-table"><thead><tr><th>Item</th><th>Amount</th></tr></thead><tbody>${rows}
          <tr class="ts-group"><td colspan="2">Taxes &amp; discounts</td></tr>
          <tr><td>Subtotal</td><td>${fmt.inr(q.subtotal)}</td></tr>
          ${q.discount ? `<tr><td>Coupon ${e(q.coupon.code)}<small>${e(q.coupon.label)}</small></td><td>− ${fmt.inr(q.discount)}</td></tr>` : ''}
          <tr><td>GST ${q.gstRate}%<small>On tour package value (GSTIN 24AAFCT2412C1Z9)</small></td><td>${fmt.inr(q.gst)}</td></tr>
          ${q.tcs ? `<tr><td>TCS 5%<small>Collected on overseas packages · claimable against PAN</small></td><td>${fmt.inr(q.tcs)}</td></tr>` : ''}
          <tr><td><strong>Total payable</strong></td><td><strong>${fmt.inr(q.total)}</strong></td></tr>
        </tbody></table>
        <form class="mt-5" data-coupon-form novalidate><label class="field__label" for="ts-coupon">Have a coupon?</label><div class="coupon"><input class="input" id="ts-coupon" name="code" value="${e(code)}" placeholder="e.g. FIRSTTRIP" autocomplete="off"><button class="btn btn--outline" type="submit">Apply</button>${q.discount ? `<button class="btn btn--ghost" type="button" data-coupon-rm>Remove</button>` : ''}</div><p class="field__error" data-coupon-err hidden></p>
        <div class="coupon-hint">${['FIRSTTRIP', 'ISLAND6K', 'EUROEARLY'].map((c) => `<button type="button" data-try="${c}">${c}</button>`).join('')}</div></form>
      </section>
      <section class="bk-panel"><div class="bk-panel__head"><div><h2>Day-by-day plan</h2><p>A starting point — your consultant tailors timings and sightseeing.</p></div></div>
        <div class="ts-days">${dayPlan().map((d) => `<div class="ts-day"><b>Day<span>${d.n}</span></b><div><strong>${e(d.t)}</strong><p>${fmt.date(d.date)} · ${e(d.txt)}</p></div></div>`).join('')}</div>
      </section>
      <section class="bk-panel"><div class="bk-panel__head"><div><h2>Ready when you are</h2><p>Prices are held for 24 hours and re-checked with suppliers before payment.</p></div></div>
        <div class="cta-pair m-0">
          <button class="cta-card cta-card--primary" type="button" data-book><strong>${I('zap')} Book now · ${fmt.inr(q.total)}</strong><small>Pay in full, or 25% advance if you travel in 30+ days.</small></button>
          <button class="cta-card" type="button" data-quote><strong>${I('message-square')} Request a quotation</strong><small>Free · an expert checks availability and replies within 24 hours.</small></button>
        </div>
        <div class="trust-row"><span>${I('shield-check', 'icon--sm')} IATA-accredited</span><span>${I('headset', 'icon--sm')} 24×7 on-trip support</span><span>${I('badge-percent', 'icon--sm')} No hidden charges</span></div>
      </section>`;
    $('[data-summary]').innerHTML = $('[data-summary-m]').innerHTML = trip.summaryHTML(dr, q, D);
    $('[data-bar-total]').textContent = fmt.inr(q.total);
  }

  main.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-coupon-form]')) return;
    ev.preventDefault();
    const v = ev.target.code.value.trim();
    const r = trip.coupon(v, trip.price(dr, D).subtotal);
    if (!r.ok) { const er = $('[data-coupon-err]'); er.textContent = r.error; er.hidden = false; ev.target.code.setAttribute('aria-invalid', 'true'); return; }
    code = r.code; store.set('coupon', code); render(); ui.toast(`${r.label} applied.`, { type: 'success', title: 'Coupon applied' });
  });
  main.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-try]');
    if (t) { $('#ts-coupon').value = t.dataset.try; $('[data-coupon-form]').requestSubmit(); return; }
    if (ev.target.closest('[data-coupon-rm]')) { code = ''; store.remove('coupon'); render(); return; }
    if (ev.target.closest('[data-book]')) return book();
    if (ev.target.closest('[data-quote]')) quoteModal();
  });
  $('[data-bar-next]').textContent = 'Book now';
  $('[data-bar-next]').addEventListener('click', book);
  $('[data-open-sum]').addEventListener('click', () => ui.openDrawer('sum-drawer'));

  function book() {
    store.set('cart', { ...dr, type: 'custom', addedAt: Date.now() });
    TCV.go('b2c/checkout.html?src=builder');
  }

  function quoteModal() {
    const s = auth.session('b2c');
    const m = ui.modal({
      title: 'Request a quotation',
      body: `<form class="stack" data-validate data-q-form novalidate>
        <p class="text-sm text-muted m-0">We’ll reply on WhatsApp and email with a final price, hotel alternatives and a payment link.</p>
        <div class="form-grid"><div class="field"><label class="field__label" for="q-name">Full name *</label><input class="input" id="q-name" name="name" required value="${e(s?.name || '')}" autocomplete="name" data-msg="Please enter your name"></div>
        <div class="field"><label class="field__label" for="q-phone">Mobile *</label><input class="input" id="q-phone" name="phone" type="tel" required value="${s ? '+91 98200 45512' : ''}" autocomplete="tel" placeholder="+91 98XXX XXXXX" data-msg="Enter a valid Indian mobile number"></div></div>
        <div class="field"><label class="field__label" for="q-email">Email *</label><input class="input" id="q-email" name="email" type="email" required value="${e(s?.email || '')}" autocomplete="email" data-msg="Enter a valid email"></div>
        <div class="field"><label class="field__label" for="q-flex">Budget flexibility</label><select class="select" id="q-flex" name="flex"><option>Keep it close to ${fmt.inr(quote().total)}</option><option>Can go up to 15% higher for better hotels</option><option>Find ways to bring it down</option></select></div>
        <div class="field"><label class="field__label" for="q-notes">Anything we should know?</label><textarea class="textarea" id="q-notes" name="notes" rows="3" placeholder="Anniversary, dietary needs, slow mornings, must-see places…"></textarea></div>
        <label class="check"><input type="checkbox" name="wa" checked> Send updates on WhatsApp</label>
        <button class="btn btn--accent btn--block btn--lg" type="submit">Send request</button></form>`,
    });
    if (s) m.querySelector('#q-phone').value = '+91 98200 45512';
    m.querySelector('[data-q-form]').addEventListener('tcv:submit', async ({ detail: { data, form } }) => {
      const q = quote();
      const id = api.nextId('CP-', 119);
      const btn = form.querySelector('[type=submit]');
      await ui.busy(btn, async () => {
        // API: POST /api/v1/custom-packages  (status Requested → CRM Custom packages + Leads)
        await api.create('custompackages', { id, customerId: s?.refId || null, customer: data.name, phone: data.phone, email: data.email, destinations: dr.destinations, nights: dr.nights, adults: dr.adults, children: dr.children, travelOffset: Math.round((new Date(dr.start) - fmt.toDate(0)) / 864e5), budget: q.total, quoteAmount: null, status: 'Requested', assignedTo: null, createdOffset: 0, source: 'Website · Trip builder', flex: data.flex, notes: data.notes, draft: dr, priced: { total: q.total, lines: q.lines } });
        await api.create('leads', { id: api.nextId('L-', 2270), enquiryRef: id, name: data.name, phone: data.phone, email: data.email, source: 'Website · Trip builder', destination: dr.destinations.map((x) => dest(x).name).join(' + '), pax: dr.adults + dr.children, travelOffset: Math.round((new Date(dr.start) - fmt.toDate(0)) / 864e5), budget: q.total, stage: 'New', assignedTo: null, createdOffset: 0, customPackageId: id });
      });
      store.set('builder_draft', { ...dr, quoteId: id });
      ui.closeModal(m);
      success(id, data);
    });
  }

  function success(id, data) {
    $('[data-bk-bar]').hidden = true;
    main.innerHTML = `<section class="bk-panel"><div class="success-hero"><div class="success-hero__icon">${I('send')}</div><h2>Quotation requested</h2><p>Thanks, ${e(data.name.split(' ')[0])}! A 24 Carat expert is reviewing your ${e(info.title.replace('Custom ', ''))} and will reply within 24 hours.</p>
      <div class="ref-pill">${id}<button type="button" data-copy="${id}" aria-label="Copy reference">${I('copy', 'icon--sm')}</button></div>
      <ol class="next-steps" role="list"><li class="is-done"><span>${I('check', 'icon--sm')}</span><div><strong>Request received</strong><small>${fmt.dateTime(new Date())}</small></div></li><li><span>2</span><div><strong>Expert review</strong><small>We check live availability and better-value options</small></div></li><li><span>3</span><div><strong>Quotation sent</strong><small>On ${data.wa ? 'WhatsApp and ' : ''}${e(data.email)} — accept online or ask for changes</small></div></li><li><span>4</span><div><strong>Confirm &amp; pay</strong><small>Secure your trip with 25% advance</small></div></li></ol>
      <div class="cluster cluster--center mt-7"><a class="btn btn--accent" href="account/trips.html?tab=custom">${I('briefcase', 'icon--sm')} Track in My Trips</a><a class="btn btn--outline" href="index.html">Back to home</a></div></div></section>`;
    ui.bind(main);
    main.querySelector('[data-copy]').addEventListener('click', () => { navigator.clipboard?.writeText(id); ui.toast('Reference copied.', { type: 'success' }); });
    if (window.gsap && !TCV.motion.reduced) gsap.from('.success-hero > *', { autoAlpha: 0, y: 16, stagger: 0.06, duration: 0.45 });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  render();
  if (dr.quoteId && !disc.params().get('quote')) ui.toast(`You already requested quotation ${dr.quoteId} for this trip — booking now is fine too.`, { title: 'Heads up' });
  if (disc.params().get('quote')) quoteModal();
});
