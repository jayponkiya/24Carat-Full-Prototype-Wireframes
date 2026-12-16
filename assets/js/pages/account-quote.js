/**
 * Quotation view (custom package CP-xxx): consultant note, itemised quote, validity,
 * Accept & pay (→ checkout as type "quote"), Ask for changes (→ status In review), Decline (→ Rejected).
 */
TCV.ready(async ({ ui, fmt, disc, acct, api, store, trip }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = acct.I;
  const root = $('[data-quote-root]');
  acct.shell('quotes');
  const id = disc.params().get('id');
  const D = await trip.load();
  let q = (await acct.quotes()).find((x) => x.id === id);
  disc.crumbs($('[data-crumbs]'), [{ name: 'My trips', href: 'b2c/account/trips.html?tab=custom' }, { name: id || 'Quotation', href: location.href }]);
  if (!q) { root.innerHTML = `<div class="box empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Quotation not found</p><div class="cluster cluster--center"><a class="btn btn--accent" href="trips.html?tab=custom">Back to custom plans</a></div></div>`; return; }
  const dest = (s) => D.destinations.find((d) => d.slug === s);
  const F = { on: false, from: store.get('home_city') || 'Ahmedabad', cabin: 'Economy' };
  if (!trip.FLIGHT_CITIES[F.from]) F.from = 'Ahmedabad';
  const hasFlights = (Q) => Q.lines.some((l) => /flight/i.test(`${l.group} ${l.label}`));
  /** Optional flight add-on for a sent quotation that has none (static fares; API: POST /api/v1/flights/quote). */
  const flightAdd = () => {
    const intl = q.destinations.some((s) => dest(s)?.type === 'international');
    const nights = Object.values(q.nights || {}).reduce((a, n) => a + +n, 0);
    const a = trip.quoteFlightAddon(F, { id: q.id, intl, destination: dest(q.destinations[0])?.name || q.destinations[0], date: q.start, adults: q.adults, children: q.children || 0 });
    const extra = F.on ? Math.round(a.total * (1 + q.quote.gstRate / 100) * (q.quote.tcs ? 1.05 : 1)) : 0;
    return { ...a, extra, nights, intl };
  };

  function render() {
    const names = q.destinations.map((s) => dest(s)?.name || s).join(' + ');
    const nights = Object.values(q.nights || {}).reduce((a, n) => a + +n, 0);
    const intl = q.destinations.some((s) => dest(s)?.type === 'international');
    $('[data-h1]').textContent = `${names} · ${nights}N/${nights + 1}D`;
    $('[data-sub]').innerHTML = `Custom plan <strong>${q.id}</strong> · requested ${fmt.date(q.created)}`;
    const head = `<section class="trip-hero"><img src="${TCV.paths.url(dest(q.destinations[0])?.image + '-800.webp')}" alt="" width="800" height="600"><div class="trip-hero__body"><div>${acct.badge(q.status)}<h2>${e(names)}</h2><div class="trip-hero__meta"><span>${I('calendar')}${fmt.date(q.start)}</span><span>${I('moon')}${nights}N/${nights + 1}D</span><span>${I('users')}${fmt.plural(q.adults, 'adult')}${q.children ? ', ' + fmt.plural(q.children, 'child', 'children') : ''}</span></div></div>${q.quote && q.status === 'Quoted' ? `<span class="valid-pill">${I('hourglass')} Valid till ${fmt.date(q.quote.validOffset)}</span>` : ''}</div></section>`;
    if (!q.quote) {
      const lines = q.priced?.lines || [];
      root.innerHTML = `${head}<div class="box"><div class="success-hero"><div class="success-hero__icon success-hero__icon--pend">${I('hourglass')}</div><h2>${q.status === 'Rejected' ? 'Request closed' : 'Your expert is on it'}</h2><p>${q.status === 'Rejected' ? 'This request was closed. Start a new plan anytime.' : 'We’re checking live availability and better-value options. You’ll get the quotation on WhatsApp and email — usually within 24 hours.'}</p>
        <ol class="next-steps" role="list"><li class="is-done"><span>${I('check')}</span><div><strong>Requested</strong><small>${fmt.dateTime(q.created)}</small></div></li><li class="${q.status === 'In review' ? 'is-done' : ''}"><span>${q.status === 'In review' ? I('check') : 2}</span><div><strong>In review</strong><small>Consultant assigned</small></div></li><li><span>3</span><div><strong>Quoted</strong><small>Accept online or ask for changes</small></div></li></ol></div></div>
        ${lines.length ? `<div class="box"><div class="box__head"><div><h2>What you asked for</h2><p>Indicative price at the time of request: ${fmt.inr(q.priced.total)}</p></div><a class="btn btn--outline btn--sm" href="../build-your-trip.html">${I('pencil')} Edit in builder</a></div><table class="ts-table"><tbody>${lines.map((l) => `<tr><td>${e(l.label)}<small>${e(l.detail || '')}</small></td><td>${fmt.inr(l.amount)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
      return;
    }
    const Q = q.quote;
    const sub = Q.lines.reduce((a, l) => a + l.amount, 0);
    let g = '';
    root.innerHTML = `${head}
      <div class="quote-banner"><img src="${TCV.paths.url('assets/images/avatars/avatar-m-03-160.webp')}" alt="" width="56" height="56"><div><strong>${e(Q.consultant)}</strong> <span class="badge badge--gold">Your travel expert</span><p>“${e(Q.note)}”</p></div></div>
      <div class="box"><div class="box__head"><div><h2>Quotation</h2><p>Sent ${fmt.date(Q.sentOffset)} · prices in INR incl. supplier taxes</p></div>${acct.badge(q.status)}</div>
      <table class="ts-table"><thead><tr><th>Item</th><th>Amount</th></tr></thead><tbody>${Q.lines.map((l) => { const h = l.group !== g ? `<tr class="ts-group"><td colspan="2">${e(l.group)}</td></tr>` : ''; g = l.group; return `${h}<tr><td>${e(l.label)}<small>${e(l.detail || '')}</small></td><td>${fmt.inr(l.amount)}</td></tr>`; }).join('')}
      <tr class="ts-group"><td colspan="2">Taxes</td></tr><tr><td>Subtotal</td><td>${fmt.inr(sub)}</td></tr><tr><td>GST ${Q.gstRate}%</td><td>${fmt.inr(Q.gst)}</td></tr>${Q.tcs ? `<tr><td>TCS 5%<small>Claimable against PAN</small></td><td>${fmt.inr(Q.tcs)}</td></tr>` : ''}<tr><td><strong>Total</strong></td><td><strong>${fmt.inr(Q.total)}</strong></td></tr></tbody></table>
      ${q.budget ? `<p class="text-sm text-muted mt-4">${Q.total <= q.budget ? `${I('circle-check')} Within your budget of ${fmt.inr(q.budget)}` : `${I('info')} ${fmt.inr(Q.total - q.budget)} above your indicated budget — ask us for a leaner option.`}</p>` : ''}</div>
      ${q.status === 'Quoted' && !hasFlights(Q) ? (() => { const fa = flightAdd(); return `<div class="box"><div class="box__head"><div><h2>Add flights?</h2><p>Your quotation is land-only. Add return flights at today’s fare — it is added to the total below.</p></div></div>${fa.html}${F.on ? `<p class="text-sm m-0 mt-4">Flights ${fmt.inr(fa.total)} + taxes → <strong>new total ${fmt.inr(Q.total + fa.extra)}</strong> (was ${fmt.inr(Q.total)})</p>` : ''}</div>`; })() : ''}
      ${q.status === 'Quoted' ? `<div class="cta-pair"><button class="cta-card cta-card--primary" type="button" data-accept><strong>${I('check')} Accept &amp; pay</strong><small>Pay ${fmt.inr(Math.round((Q.total + (F.on && !hasFlights(Q) ? flightAdd().extra : 0)) * 0.25 / 100) * 100)} (25%) or in full — prices locked for 24 h.</small></button><button class="cta-card" type="button" data-changes><strong>${I('message-square')} Ask for changes</strong><small>Different hotel, dates or budget? Tell ${e(Q.consultant.split(' ')[0])}.</small></button></div><p class="text-center"><button class="link text-sm" type="button" data-decline>Not interested — decline this quote</button></p>`
      : q.status === 'Accepted' || q.status === 'Booked' ? `<div class="alert alert--success">${I('circle-check')}<div><strong>${q.status}</strong> — ${q.bookingId ? `see booking <a class="link" href="trip.html?id=${q.bookingId}">${q.bookingId}</a>` : 'complete payment to confirm.'}</div></div>`
      : `<div class="alert alert--warning">${I('clock')}<div><strong>${q.status}</strong> — ${q.status === 'In review' ? 'we’re revising your quote.' : 'this quotation is closed.'}</div></div>`}`;
    void intl;
  }

  root.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-flight-on]')) F.on = ev.target.checked;
    else if (ev.target.matches('[data-flight-from]')) { F.from = ev.target.value; store.set('home_city', F.from); }
    else if (ev.target.matches('[data-flight-cabin]')) F.cabin = ev.target.value;
    else return;
    render();
  });

  root.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-accept]')) {
      const nights = Object.values(q.nights || {}).reduce((a, n) => a + +n, 0);
      store.set('cart', { type: 'quote', id: q.id, title: `${q.destinations.map((s) => dest(s)?.name).join(' + ')} · custom ${nights}N`, image: dest(q.destinations[0])?.image, date: q.start.toISOString(), nights, adults: q.adults, children: q.children || 0, lines: q.quote.lines, intl: q.destinations.some((s) => dest(s)?.type === 'international'), flight: F.on && !hasFlights(q.quote) ? flightAdd().fq && { ...flightAdd().fq, fare: flightAdd().adult } : null, addedAt: Date.now() });
      await api.update('custompackages', q.id, { status: 'Accepted', acceptedAt: new Date().toISOString() }); // API: POST /api/v1/custom-packages/:id/accept
      ui.toast('Quotation accepted — let’s add traveller details.', { type: 'success' });
      setTimeout(() => TCV.go('b2c/checkout.html?type=quote'), 600);
      return;
    }
    if (ev.target.closest('[data-changes]')) {
      const m = ui.modal({ title: 'What should we change?', body: `<form class="stack" data-ch novalidate><div class="chip-radio">${['Cheaper hotels', 'Upgrade hotels', 'Different dates', 'Add a destination', 'Remove flights'].map((c) => `<label><input type="checkbox" name="what" value="${c}"><span>${c}</span></label>`).join('')}</div><div class="field"><label class="field__label" for="ch-n">Tell ${e(q.quote.consultant.split(' ')[0])} more</label><textarea class="textarea" id="ch-n" name="notes" rows="4" required placeholder="e.g. Keep it under ₹1.8 lakh, prefer beachfront in Seminyak"></textarea></div><button class="btn btn--accent btn--block" type="submit">Send to my expert</button></form>` });
      ui.bind(m);
      m.querySelector('[data-ch]').addEventListener('submit', async (e2) => {
        e2.preventDefault();
        const f = e2.target;
        if (!f.notes.value.trim()) { f.notes.focus(); ui.toast('Add a short note for your expert.', { type: 'warning' }); return; }
        const what = [...f.querySelectorAll('[name=what]:checked')].map((x) => x.value);
        await api.update('custompackages', q.id, { status: 'In review', changeRequest: { what, notes: f.notes.value, at: new Date().toISOString() } });
        ui.closeModal(m);
        ui.toast('Sent! Expect a revised quote within 24 hours.', { type: 'success', title: 'Change requested' });
        q = { ...q, status: 'In review' };
        render();
      });
      return;
    }
    if (ev.target.closest('[data-decline]')) {
      if (!(await ui.confirm({ title: 'Decline this quotation?', message: 'We’ll close the request. You can always start a new plan.', confirmText: 'Decline', danger: true }))) return;
      await api.update('custompackages', q.id, { status: 'Rejected', rejectedBy: 'customer' });
      q = { ...q, status: 'Rejected' };
      render();
      ui.toast('Quotation declined.', { type: 'info' });
    }
  });
  render();
});
