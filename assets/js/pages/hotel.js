/** Hotel detail — gallery, about, amenities, room selection with live stay total, map, reviews → checkout (Phase 3). */
TCV.ready(async ({ api, cards, ui, fmt, disc, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = disc.icon;
  const root = $('[data-hotel-page]');
  const prm = disc.params();
  const [{ data: hotels }, { data: rev }, { data: dest }] = await Promise.all([api.get('hotels'), api.get('reviews', {}, { delay: false }), api.get('destinations', {}, { delay: false })]); // API: GET /api/v1/hotels/{slug}
  const h = hotels.find((x) => x.slug === prm.get('id') || x.id === prm.get('id')) || (!prm.get('id') && hotels[0]);
  if (!h) { disc.notFound(root, 'hotel', 'b2c/hotels.html', 'See all hotels'); return; }
  const d = dest.find((x) => x.id === h.destinationId);

  disc.seo({ title: `${h.name}, ${h.city} — ${h.stars}★ from ${fmt.inr(h.priceFrom)}/night | 24 Carat Vacations`, description: h.description, image: h.image });
  disc.crumbs($('[data-crumbs]'), [{ name: 'Hotels', href: 'b2c/hotels.html' }, { name: d?.name || h.city, href: 'b2c/hotels.html?city=' + encodeURIComponent(d?.name || h.city) }, { name: h.name, href: 'b2c/hotel.html?id=' + h.slug }]);
  $('[data-name]').textContent = h.name;
  $('[data-stars]').innerHTML = disc.stars(h.stars) + `<span class="sr-only">${h.stars}-star hotel</span>`;
  $('[data-city]').innerHTML = `${I('map-pin', 'icon--sm')} ${e(h.city)} · ${e(h.distance)}`;
  const label = h.rating >= 4.7 ? 'Exceptional' : h.rating >= 4.5 ? 'Excellent' : 'Very good';
  $('[data-score]').innerHTML = `<strong>${h.rating}</strong><div><strong class="rev-label">${label}</strong><p class="text-sm text-muted">${fmt.num(h.reviewCount)} reviews</p></div>`;
  $('[data-desc]').textContent = h.description;
  $('[data-facts]').innerHTML = [['clock', 'Check-in', h.checkIn], ['clock', 'Check-out', h.checkOut], ['map-pin', 'Location', h.distance], ['badge-check', 'Cancellation', 'Free on most rooms']].map(([i, l, v]) => `<div class="fact">${I(i)}<span>${l}<strong>${e(v)}</strong></span></div>`).join('');
  const AMI = { pool: 'waves', spa: 'sparkles', 'wi-fi': 'wifi', breakfast: 'coffee', beach: 'umbrella', airport: 'plane', gym: 'dumbbell', kids: 'baby', restaurant: 'utensils', view: 'mountain', heater: 'thermometer', bar: 'utensils-crossed' };
  const amIcon = (a) => AMI[Object.keys(AMI).find((k) => a.toLowerCase().includes(k))] || 'circle-check';
  const amen = [...h.amenities, '24-hour front desk', 'Daily housekeeping', 'Power backup', 'Vegetarian meals on request'];
  $('[data-amenities]').innerHTML = amen.map((a) => `<li>${I(amIcon(a))}${e(a)}</li>`).join('');
  $('[data-pin]').textContent = h.name;
  $('[data-distance]').textContent = `${h.city} — ${h.distance}. Exact location shared in your voucher.`;

  // gallery: hotel image + other photos from the same destination's hotels
  const imgs = [...new Set([h.image, ...hotels.filter((x) => x.destinationId === h.destinationId && x.id !== h.id).map((x) => x.image), ...(d ? [d.image] : [])])].slice(0, 5);
  const gal = $('[data-gallery]');
  gal.classList.toggle('gal--2', imgs.length === 2);
  gal.classList.toggle('gal--1', imgs.length === 1);
  gal.innerHTML = imgs.slice(0, 3).map((im, i) => `<button class="gal__item" type="button" data-i="${i}" aria-label="Open photo ${i + 1}"><img src="${disc.img(im, 800)}" width="800" height="600" alt="${i ? '' : e(h.name)}" ${i ? 'loading="lazy"' : ''}></button>`).join('') + `<button class="btn btn--light btn--sm gal__more" type="button" data-i="0">${I('image', 'icon--sm')}View photos</button>`;
  gal.addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (b) TCV.lightbox(imgs, +b.dataset.i, h.name); });

  // stay
  const form = $('[data-stay-form]');
  const state = { room: null };
  const nights = () => { const fp = form.dates._flatpickr; return fp && fp.selectedDates.length === 2 ? Math.max(1, Math.round((fp.selectedDates[1] - fp.selectedDates[0]) / 864e5)) : 0; };
  setTimeout(() => {
    const fp = form.dates._flatpickr;
    if (!fp) return;
    const pre = prm.get('dates');
    fp.setDate(pre ? pre.split(/ to | – /) : [fmt.toDate(14), fmt.toDate(17)], false);
    fp.config.onChange.push(() => { renderRooms(); renderBook(); });
    renderRooms(); renderBook();
  }, 50);
  if (prm.get('rooms')) form.guests.value = String(Math.min(4, +prm.get('rooms').split('-')[1] || 2));
  form.guests.addEventListener('change', () => { renderRooms(); renderBook(); });

  const roomImgs = [h.image, ...hotels.filter((x) => x.id !== h.id && /room|suite|bed/.test(x.image)).map((x) => x.image)];
  function renderRooms() {
    const n = nights() || 1;
    const g = +form.guests.value;
    $('[data-rooms]').innerHTML = h.rooms.map((r, i) => {
      const fits = r.occupancy >= g;
      return `<article class="room ${state.room?.id === r.id ? 'is-selected' : ''}"><img src="${disc.img(roomImgs[(i + 1) % roomImgs.length], 400)}" width="400" height="300" alt="${e(r.name)}" loading="lazy">
        <div><h3>${e(r.name)}</h3><div class="room__meta"><span>${I('users', 'icon--sm')}Up to ${r.occupancy}</span><span>${I('bed-double', 'icon--sm')}${e(r.bed)}</span><span>${I('maximize-2', 'icon--sm')}${e(r.size)}</span><span>${I('coffee', 'icon--sm')}${e(r.board)}</span></div>
          <p class="text-sm mt-2 ${r.refundable ? 'room__ok' : 'text-muted'}">${I(r.refundable ? 'circle-check' : 'info', 'icon--sm')} ${r.refundable ? 'Free cancellation until 72 hours before check-in' : 'Non-refundable · lowest price'}</p>
          ${fits ? '' : `<p class="text-sm mt-2 room__warn">${I('triangle-alert', 'icon--sm')} Fits ${r.occupancy} — choose more rooms or a bigger room for ${g} guests</p>`}</div>
        <div class="room__price"><small>per night</small><strong>${fmt.inr(r.price)}</strong><small>${fmt.inr(r.price * n)} for ${fmt.plural(n, 'night')} + taxes</small><button class="btn btn--sm ${state.room?.id === r.id ? 'btn--accent' : 'btn--outline'}" type="button" data-room="${r.id}" ${fits ? '' : 'disabled'}>${state.room?.id === r.id ? 'Selected' : 'Select room'}</button></div></article>`;
    }).join('');
  }
  $('[data-rooms]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-room]'); if (!b) return; state.room = h.rooms.find((r) => r.id === b.dataset.room); renderRooms(); renderBook(true); if (innerWidth < 1024) $('[data-hotel-book]').scrollIntoView({ behavior: 'smooth' }); });

  function renderBook(flash) {
    const n = nights();
    const r = state.room || h.rooms[0];
    const sub = r.price * (n || 1);
    const gst = Math.round(sub * (r.price > 7500 ? 0.18 : 0.12));
    $('[data-hotel-book]').innerHTML = `<div class="book-card__price"><small>${state.room ? e(r.name) : 'Rooms from'}</small><strong>${fmt.inr(r.price)}</strong><small>per night</small></div>
      <div class="book-card__row"><span>${I('calendar-days', 'icon--sm')} ${form.dates.value || 'Select dates'}</span><strong>${n ? fmt.plural(n, 'night') : ''}</strong></div>
      <div class="book-card__row"><span>Room × ${n || 1} night${n > 1 ? 's' : ''}</span><strong>${fmt.inr(sub)}</strong></div>
      <div class="book-card__row"><span>GST ${r.price > 7500 ? 18 : 12}%</span><strong>${fmt.inr(gst)}</strong></div>
      <div class="book-card__row book-card__total"><span>Total</span><strong data-total>${fmt.inr(sub + gst)}</strong></div>
      <button class="btn btn--accent btn--lg btn--block" type="button" data-reserve>${state.room ? 'Reserve this room' : 'Select a room'}</button>
      <p class="book-card__note">${I('shield-check', 'icon--sm')}No booking fee · Pay at 0% EMI on select cards</p>`;
    $('[data-m-price]').textContent = fmt.inr(r.price);
    if (flash && window.gsap && !TCV.motion.reduced) gsap.fromTo('[data-total]', { scale: 1.15 }, { scale: 1, duration: 0.5 });
  }
  $('[data-hotel-book]').addEventListener('click', (ev) => {
    if (!ev.target.closest('[data-reserve]')) return;
    if (!state.room) { document.getElementById('rooms').scrollIntoView({ behavior: 'smooth' }); ui.toast('Choose a room type to continue.', { type: 'warning' }); return; }
    if (!nights()) { form.dates._flatpickr?.open(); ui.toast('Select check-in and check-out dates.', { type: 'warning' }); return; }
    const fp = form.dates._flatpickr;
    disc.cart({ type: 'hotel', id: h.id, title: `${h.name} · ${state.room.name}`, image: h.image, roomId: state.room.id, checkIn: fp.selectedDates[0].toISOString(), checkOut: fp.selectedDates[1].toISOString(), nights: nights(), guests: +form.guests.value, price: state.room.price });
  });

  const rs = rev.reviews.slice(0, 2);
  $('[data-reviews]').innerHTML = `<div class="rev-summary"><strong>${h.rating}</strong><div><div class="stars">${disc.stars(h.rating)}</div><p class="text-sm text-muted">${label} · ${fmt.num(h.reviewCount)} guest reviews</p></div></div><div class="grid grid--2" data-rc></div>`;
  await cards.render($('[data-rc]'), 'review', rs);
  await cards.render($('[data-similar]'), 'hotel', hotels.filter((x) => x.id !== h.id && x.destinationId === h.destinationId).concat(hotels.filter((x) => x.id !== h.id && x.destinationId !== h.destinationId)).slice(0, 3));
  document.body.classList.add('has-mobile-cta');
  renderRooms(); renderBook();
  disc.jsonld({ '@type': 'Hotel', name: h.name, starRating: { '@type': 'Rating', ratingValue: h.stars }, address: h.city, image: 'https://24caratvacations.com/' + h.image + '-800.webp', priceRange: `₹${h.priceFrom}+`, aggregateRating: { '@type': 'AggregateRating', ratingValue: h.rating, reviewCount: h.reviewCount }, amenityFeature: h.amenities.map((a) => ({ '@type': 'LocationFeatureSpecification', name: a, value: true })) });
  TCV.motion.refresh();
});
