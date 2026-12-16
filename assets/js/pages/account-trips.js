/** My Trips — Upcoming / Past / Cancelled / Custom plans & quotations, with stats and status badges. */
TCV.ready(async ({ ui, fmt, disc, acct, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = acct.I;
  disc.crumbs($('[data-crumbs]'), [{ name: 'My account', href: 'b2c/account/profile.html' }, { name: 'My trips', href: 'b2c/account/trips.html' }]);
  acct.shell('trips');
  $$('[data-list]').forEach((el) => ui.skeleton(el, 2, 'row'));

  const [bs, qs] = await Promise.all([acct.bookings(), acct.quotes()]);
  const groups = { upcoming: [], past: [], cancelled: [] };
  bs.forEach((b) => groups[acct.bucket(b)].push(b));
  groups.past.reverse();
  groups.cancelled.reverse();
  const today = fmt.toDate(0);
  const days = (d) => Math.round((d - today) / 864e5);

  const next = groups.upcoming[0];
  const dests = new Set(groups.past.concat(groups.upcoming).map((b) => b.title.split(' ')[0])).size;
  $('[data-stats]').innerHTML = [
    ['plane-takeoff', next ? `${days(next.start)} days` : '—', next ? `to ${next.title.split(' ')[0]}` : 'No trip planned'],
    ['luggage', groups.upcoming.length, 'Upcoming trips'],
    ['map', dests, 'Places explored'],
    ['wallet', fmt.inr(acct.wallet().balance), 'Wallet balance'],
  ].map(([ic, v, l]) => `<div class="stat"><span class="stat__ico">${I(ic, '')}</span><div><strong>${v}</strong><small>${l}</small></div></div>`).join('');

  const card = (b) => {
    const k = acct.bucket(b);
    const d = days(b.start);
    const when = k === 'upcoming' ? (d <= 0 ? 'On trip now' : d === 1 ? 'Tomorrow' : `In ${d} days`) : k === 'past' ? fmt.date(b.start, { short: true }) : 'Cancelled';
    const alert = b.status === 'Action required' ? `<a class="trip-card__alert" href="trip.html?id=${b.id}&tab=travellers">${I('triangle-alert')} ${e(b.actionNote || 'Action needed — open your trip')}</a>`
      : k === 'upcoming' && b.due > 0 ? `<a class="trip-card__alert trip-card__alert--due" href="trip.html?id=${b.id}&tab=payments">${I('wallet')} Balance ${fmt.inr(b.due)} due by ${fmt.date(new Date(b.start.getTime() - 21 * 864e5))}</a>` : '';
    return `<article class="trip-card">
      <div class="trip-card__media">${b.image ? `<img src="${TCV.paths.url(b.image + '-800.webp')}" alt="" width="400" height="300" loading="lazy">` : ''}<span class="trip-card__when">${when}</span></div>
      <div class="trip-card__body">
        <div class="trip-card__top"><div><span class="trip-card__ref">${b.id} · ${b.channel}</span><h3><a href="trip.html?id=${b.id}">${e(b.title)}</a></h3></div>${acct.badge(b.status)}</div>
        <div class="trip-card__meta"><span>${I('calendar')}${fmt.date(b.start, { short: true })}${b.nights ? ' – ' + fmt.date(b.end, { short: true }) : ''}</span>${b.nights ? `<span>${I('moon')}${b.nights}N/${b.nights + 1}D</span>` : ''}<span>${I('users')}${fmt.plural(b.pax.adults + b.pax.children, 'traveller')}</span></div>
        ${alert}
        <div class="trip-card__foot"><span class="trip-card__amt">${k === 'cancelled' && b.refunded ? `Refunded <strong>${fmt.inr(b.refunded)}</strong>` : `Total <strong>${fmt.inr(b.amount)}</strong> · ${acct.badge(b.paymentStatus)}`}</span>
          <div class="cluster">${k === 'upcoming' && ['Confirmed', 'Completed'].includes(b.status) ? `<a class="btn btn--ghost btn--sm" href="voucher.html?id=${b.id}">${I('ticket')} Voucher</a>` : ''}${k === 'past' && !b.reviewed ? `<button class="btn btn--outline btn--sm" type="button" data-review="${b.id}">${I('star')} Rate trip</button>` : ''}${k === 'past' && b.packageId ? `<a class="btn btn--ghost btn--sm" href="../package.html?id=${e(b.slug || '')}" data-rebook="${b.packageId}">${I('rotate-ccw')} Book again</a>` : ''}<a class="btn btn--outline btn--sm" href="trip.html?id=${b.id}">View trip</a></div></div>
      </div></article>`;
  };
  const qcard = (q) => {
    const names = q.destinations.map((s) => s.replace(/^\w/, (c) => c.toUpperCase())).join(' + ');
    const nights = Object.values(q.nights || {}).reduce((a, n) => a + +n, 0);
    const cta = q.status === 'Quoted' ? `<a class="btn btn--accent btn--sm" href="quote.html?id=${q.id}">${I('file-text')} Review quotation</a>` : `<a class="btn btn--outline btn--sm" href="quote.html?id=${q.id}">View request</a>`;
    return `<article class="trip-card trip-card--plain">
      <div class="trip-card__body"><div class="trip-card__top"><div><span class="trip-card__ref">${q.id} · Custom plan</span><h3><a href="quote.html?id=${q.id}">${e(names)} · ${nights}N</a></h3></div>${acct.badge(q.status)}</div>
      <div class="trip-card__meta"><span>${I('calendar')}${fmt.date(q.start, { short: true })}</span><span>${I('users')}${fmt.plural(q.adults + (q.children || 0), 'traveller')}</span><span>${I('clock')}Requested ${fmt.ago(q.created)}</span></div>
      ${q.status === 'Quoted' ? `<p class="trip-card__alert trip-card__alert--due">${I('sparkles')} Your quote is ready: ${fmt.inr(q.quoteAmount)} · valid till ${fmt.date(q.quote?.validOffset ?? 5)}</p>` : ''}
      <div class="trip-card__foot"><span class="trip-card__amt">${q.quoteAmount ? `Quoted <strong>${fmt.inr(q.quoteAmount)}</strong>` : `Budget <strong>${fmt.inr(q.budget)}</strong>`}</span><div class="cluster">${cta}</div></div></div></article>`;
  };
  const empty = (k) => `<div class="empty box"><span class="empty__icon">${I({ upcoming: 'plane', past: 'camera', cancelled: 'circle-check', custom: 'wand-sparkles' }[k], 'icon--xl')}</span><p class="empty__title">${{ upcoming: 'No upcoming trips — yet', past: 'Your travel story starts here', cancelled: 'Nothing cancelled. Nice!', custom: 'No custom plans yet' }[k]}</p><p>${{ upcoming: 'Find your next escape from 40+ handpicked holidays.', past: 'Completed trips appear here with invoices and reviews.', cancelled: 'Cancelled bookings and refunds will show here.', custom: 'Design a trip your way and get a quote in 24 hours.' }[k]}</p><div class="cluster cluster--center"><a class="btn btn--accent" href="../${k === 'custom' ? 'build-your-trip' : 'packages'}.html">${k === 'custom' ? 'Build your trip' : 'Explore packages'}</a></div></div>`;

  const P = { custom: qs.sort((a, b) => b.created - a.created), ...groups };
  Object.entries(P).forEach(([k, list]) => {
    $(`[data-n="${k}"]`).textContent = list.length;
    $(`[data-list="${k}"]`).innerHTML = list.length ? list.map(k === 'custom' ? qcard : card).join('') : empty(k);
  });
  const tab = disc.params().get('tab');
  if (tab) $(`[data-trip-tabs] [data-tab="${tab}"]`)?.click();
  $('[data-trip-tabs]').addEventListener('tcv:tab', (ev) => history.replaceState(null, '', '?tab=' + ev.detail.tab));
  if (window.gsap && !TCV.motion.reduced) gsap.from('.trip-card', { autoAlpha: 0, y: 16, stagger: 0.06, duration: 0.45, clearProps: 'all' });

  // Rebook → package by id; rate trip modal (Google review hand-off)
  const { data: pk } = await TCV.api.get('packages', {}, { delay: false });
  $$('[data-rebook]').forEach((a) => { const p = pk.find((x) => x.id === a.dataset.rebook); if (p) a.href = `../package.html?id=${p.slug}`; });
  document.addEventListener('click', (ev) => {
    const r = ev.target.closest('[data-review]');
    if (!r) return;
    const m = ui.modal({ title: 'How was your trip?', body: `<form class="stack" data-rv novalidate><div class="rate-stars" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}" ${n === 5 ? 'checked' : ''}><span aria-hidden="true">★</span><span class="sr-only">${n} star${n > 1 ? 's' : ''}</span></label>`).join('')}</div><div class="field"><label class="field__label" for="rv-t">Tell other travellers</label><textarea class="textarea" id="rv-t" name="text" rows="4" placeholder="What did you love? Any tips?"></textarea></div><p class="text-sm text-muted m-0">We’ll also open Google so you can post it publicly — it helps a lot!</p><button class="btn btn--accent btn--block" type="submit">Submit review</button></form>` });
    m.querySelector('[data-rv]').addEventListener('submit', (e2) => {
      e2.preventDefault();
      store.push('created_reviews', { bookingId: r.dataset.review, stars: +e2.target.stars.value, text: e2.target.text.value, createdAt: new Date().toISOString() });
      TCV.api.update('bookings', r.dataset.review, { reviewed: true });
      ui.closeModal(m);
      ui.toast('Thank you! Your review helps fellow travellers.', { type: 'success', title: 'Review saved' });
      r.remove();
    });
  });
});
