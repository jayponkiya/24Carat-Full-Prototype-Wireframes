/** B2B hotel search — city/stay dates/guests/stars/sort over 30 hotels; net room rates. API: GET /api/v1/b2b/hotels/search */
TCV.ready(async ({ fmt, api, ui }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const c = await TCV.b2b.ctx();
  const { data: hs } = await api.get('hotels', {}, { delay: false });
  const P = new URLSearchParams(location.search);
  const form = $('[data-search]');
  const cities = [...new Set(hs.map((h) => h.city.split(',').pop().trim()))].sort();
  form.innerHTML = `<div class="field"><label class="field__label" for="h-q">City or hotel</label><input class="input" id="h-q" name="q" list="h-cities" placeholder="Goa, Dubai, Udaipur…" value="${e(P.get('q') || '')}"><datalist id="h-cities">${cities.map((x) => `<option value="${e(x)}">`).join('')}</datalist></div>
    <div class="field"><label class="field__label" for="h-i">Check-in</label><input class="input" id="h-i" name="checkIn" type="date" min="${fmt.iso(1)}" value="${fmt.iso(21)}" required></div>
    <div class="field"><label class="field__label" for="h-o">Check-out</label><input class="input" id="h-o" name="checkOut" type="date" min="${fmt.iso(2)}" value="${fmt.iso(24)}" required></div>
    <div class="field"><label class="field__label" for="h-g">Guests</label><input class="input" id="h-g" name="guests" type="number" min="1" max="12" value="2"></div>
    <div class="field"><label class="field__label" for="h-s">Stars</label><select class="select" id="h-s" name="stars"><option value="">Any</option><option value="3" ${P.get('stars') === '3' ? 'selected' : ''}>3★+</option><option value="4" ${P.get('stars') === '4' ? 'selected' : ''}>4★+</option><option value="5" ${P.get('stars') === '5' ? 'selected' : ''}>5★</option></select></div>
    <div class="field"><label class="field__label" for="h-so">Sort</label><select class="select" id="h-so" name="sort"><option value="rating">Top rated</option><option value="low">Net price: low to high</option><option value="high">Net price: high to low</option></select></div>
    <button class="btn btn--accent" type="submit">${I('search')} Search hotels</button>`;
  const nights = () => Math.max(1, Math.round((new Date(form.checkOut.value) - new Date(form.checkIn.value)) / 864e5));
  const net = (h) => TCV.b2b.net(h.priceFrom, c);
  const draw = () => {
    if (form.checkOut.value <= form.checkIn.value) { form.checkOut.value = fmt.iso(Math.round((new Date(form.checkIn.value) - new Date().setHours(0, 0, 0, 0)) / 864e5) + 1); }
    const t = form.q.value.trim().toLowerCase();
    let r = hs.filter((h) => (!t || `${h.name} ${h.city}`.toLowerCase().includes(t)) && (!form.stars.value || h.stars >= +form.stars.value));
    r = [...r].sort((a, b) => (form.sort.value === 'low' ? net(a) - net(b) : form.sort.value === 'high' ? net(b) - net(a) : b.rating - a.rating));
    document.querySelector('[data-sub]')?.remove();
    document.querySelector('[data-h1]').insertAdjacentHTML('afterend', `<p class="text-muted m-0" data-sub>${r.length} hotels · ${nights()} night${nights() > 1 ? 's' : ''} · net rates for ${e(c.p.pricingGroup || 'your group')}</p>`);
    $('[data-results]').innerHTML = r.length ? r.map((h) => `<article class="pcard"><div class="pcard__img"><img src="${TCV.b2b.img(h.image, 800)}" width="800" height="600" loading="lazy" decoding="async" alt="${e(h.name)}"><span class="badge badge--solid">${'★'.repeat(h.stars)}</span></div><div class="pcard__body"><span class="text-xs text-muted">${I('map-pin')} ${e(h.city)}</span><h3><a href="hotel.html?id=${h.id}&checkIn=${form.checkIn.value}&checkOut=${form.checkOut.value}&guests=${form.guests.value}">${e(h.name)}</a></h3><span class="text-sm text-muted">${I('star')} ${h.rating} (${h.reviewCount}) · ${e((h.amenities || []).slice(0, 2).join(', '))}</span>
      <div class="pcard__price"><div><small class="text-muted">Net / night from</small><br><strong>${fmt.inr(net(h))}</strong></div><div class="text-right"><s>${fmt.inr(h.priceFrom)}</s><br><span class="margin-chip">${I('trending-up')} Earn ${fmt.inr(h.priceFrom - net(h))}</span></div></div><a class="btn btn--accent btn--sm" href="hotel.html?id=${h.id}&checkIn=${form.checkIn.value}&checkOut=${form.checkOut.value}&guests=${form.guests.value}">View rooms</a></div></article>`).join('') : `<div class="empty" style="grid-column:1/-1"><span class="empty__icon">${I('hotel', 'icon--xl')}</span><p class="empty__title">No hotels match</p><p class="empty__text">Try another city or clear the star filter.</p></div>`;
  };
  form.addEventListener('submit', (ev) => { ev.preventDefault(); draw(); });
  form.addEventListener('change', draw);
  draw();
  void ui;
});
