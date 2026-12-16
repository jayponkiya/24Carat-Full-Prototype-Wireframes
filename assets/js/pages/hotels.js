/** Hotels list — search strip, filters (stars, budget, rating, amenities), sort, list / static map view, pagination. */
TCV.ready(async ({ api, cards, ui, fmt, disc, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const panel = $('[data-filters]');
  const results = $('[data-results]');
  const PER = 9;
  ui.skeleton(results, 6);
  disc.crumbs($('[data-crumbs]'), [{ name: 'Hotels', href: 'b2c/hotels.html' }]);

  const [{ data: all }, { data: dest }] = await Promise.all([api.get('hotels'), api.get('destinations', {}, { delay: false })]); // API: GET /api/v1/hotels/search
  const cityOf = (h) => `${h.city} ${dest.find((d) => d.id === h.destinationId)?.name || ''}`;
  $('[data-city-list]').innerHTML = [...new Set(all.map((h) => h.city.split(',').pop().trim()).concat(dest.map((d) => d.name)))].map((c) => `<option value="${e(c)}">`).join('');
  const AM = ['Pool', 'Spa', 'Free Wi-Fi', 'Breakfast', 'Beach', 'Airport transfer'];
  $('[data-amenity-opts]').innerHTML = AM.map((a) => `<label class="check"><input type="checkbox" name="amenity" value="${a}"> ${a}</label>`).join('');

  const p = disc.params();
  const form = $('[data-hotel-search]');
  form.city.value = p.get('city') || '';
  if (p.get('rooms')) form.rooms.value = p.get('rooms');
  let sort = 'popular', page = 1, view = 'list';
  const nights = () => { const fp = form.dates._flatpickr; return fp && fp.selectedDates.length === 2 ? Math.max(1, Math.round((fp.selectedDates[1] - fp.selectedDates[0]) / 864e5)) : 0; };
  setTimeout(() => { if (p.get('dates') && form.dates._flatpickr) { form.dates._flatpickr.setDate(p.get('dates').split(/ to | – /), false); render(); } }, 50);

  function apply() {
    const f = disc.readFilters(panel);
    const city = form.city.value.trim().toLowerCase();
    const guests = +(form.rooms.value.split('-')[1] || 2);
    const rows = all.filter((h) => {
      if (city && !(`${h.name} ${cityOf(h)}`.toLowerCase().includes(city))) return false;
      if (f.stars.length && !f.stars.includes(String(h.stars))) return false;
      if (+f.budget < 40000 && h.priceFrom > +f.budget) return false;
      if (+f.rating && h.rating < +f.rating) return false;
      if (f.amenity.length && !f.amenity.every((a) => h.amenities.some((x) => x.toLowerCase().includes(a.toLowerCase().replace('beach', 'beach').split(' ')[0])))) return false;
      if (!h.rooms.some((r) => r.occupancy * (+form.rooms.value.split('-')[0] || 1) >= guests)) return false;
      return true;
    });
    const S = { popular: (a, b) => b.reviewCount * b.rating - a.reviewCount * a.rating, 'price-asc': (a, b) => a.priceFrom - b.priceFrom, 'price-desc': (a, b) => b.priceFrom - a.priceFrom, rating: (a, b) => b.rating - a.rating };
    return { f, rows: rows.sort(S[sort]) };
  }

  async function render(scroll) {
    const { f, rows } = apply();
    const pages = Math.max(1, Math.ceil(rows.length / PER));
    page = Math.min(page, pages);
    $$('[data-hits],[data-count-btn]').forEach((el) => (el.textContent = rows.length));
    const n = nights();
    $('[data-count-note]').textContent = n ? `${fmt.plural(n, 'night')} · total shown on each hotel` : 'Prices per room per night, taxes extra';
    $('[data-budget-out]').textContent = +f.budget >= 40000 ? 'Any' : 'Up to ' + fmt.inr(+f.budget);
    const chips = [];
    if (form.city.value) chips.push(['city', '', form.city.value]);
    f.stars.forEach((s) => chips.push(['stars', s, s + '★']));
    if (+f.budget < 40000) chips.push(['budget', '', '≤ ' + fmt.inrShort(+f.budget)]);
    if (+f.rating) chips.push(['rating', '', f.rating + '+ rating']);
    f.amenity.forEach((a) => chips.push(['amenity', a, a]));
    $('[data-active]').innerHTML = chips.map(([k, v, l]) => `<button class="chip" type="button" data-rm="${k}" data-v="${e(v)}" aria-label="Remove ${e(l)}">${e(l)} ${disc.icon('x', 'icon--sm')}</button>`).join('');

    const map = $('[data-map]');
    map.hidden = view !== 'map';
    results.hidden = view === 'map';
    $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
    if (!rows.length) {
      results.hidden = false; map.hidden = true;
      results.innerHTML = `<div class="empty" style="grid-column:1/-1"><span class="empty__icon">${disc.icon('hotel', 'icon--xl')}</span><p class="empty__title">No hotels match your search</p><p>Try another city or remove a filter. Our team can also source hotels not listed here.</p><div class="cluster"><button class="btn btn--outline" type="button" data-clear>Clear filters</button><a class="btn btn--accent" href="enquiry.html">Ask our team</a></div></div>`;
      $('[data-pages]').innerHTML = '';
      return;
    }
    if (view === 'map') {
      // Pins placed deterministically on the illustrative map
      $('[data-pins]').innerHTML = rows.slice(0, 18).map((h, i) => `<a class="map-view__pin" href="${paths.url('b2c/hotel.html?id=' + h.slug)}" style="left:${12 + ((i * 37) % 76)}%;top:${18 + ((i * 53) % 66)}%" title="${e(h.name)}">${fmt.inrShort(h.priceFrom)}</a>`).join('');
      $('[data-pages]').innerHTML = '';
      return;
    }
    await cards.render(results, 'hotel', rows.slice((page - 1) * PER, page * PER));
    if (n) $$('.hotel-card', results).forEach((c) => { const h = rows.find((x) => x.id === c.dataset.id); c.querySelector('.card__price').insertAdjacentHTML('beforeend', `<small>${fmt.inr(h.priceFrom * n)} for ${fmt.plural(n, 'night')}</small>`); });
    $$('.hotel-card a', results).forEach((a) => { const q = new URLSearchParams(); if (form.dates.value) q.set('dates', form.dates.value); q.set('rooms', form.rooms.value); a.href += '&' + q; });
    ui.pagination($('[data-pages]'), { page, pages }, (x) => { page = x; render(true); });
    if (scroll) $('.toolbar').scrollIntoView({ behavior: 'smooth' });
    if (window.gsap && !TCV.motion.reduced) gsap.from(results.children, { autoAlpha: 0, y: 20, stagger: 0.04, duration: 0.45, clearProps: 'all' });
  }

  form.addEventListener('submit', (ev) => { ev.preventDefault(); page = 1; store.set('last_search', { type: 'hotels', city: form.city.value, dates: form.dates.value, rooms: form.rooms.value, at: Date.now() }); render(true); });
  form.addEventListener('change', () => { page = 1; render(); });
  let t;
  panel.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { page = 1; render(); }, 200); });
  $('[data-sort]').addEventListener('change', (ev) => { sort = ev.target.value; render(); });
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.view; render(); }));
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-clear]')) { form.city.value = ''; $$('input', panel).forEach((el) => { if (el.type === 'checkbox') el.checked = false; else if (el.type === 'radio') el.checked = el.value === '0'; else if (el.type === 'range') el.value = el.max; }); page = 1; render(); return; }
    const rm = ev.target.closest('[data-rm]');
    if (!rm) return;
    const { rm: k, v } = rm.dataset;
    if (k === 'city') form.city.value = '';
    $$(`[name="${k}"]`, panel).forEach((el) => { if (el.type === 'checkbox') { if (el.value === v) el.checked = false; } else if (el.type === 'radio') el.checked = el.value === '0'; else if (el.type === 'range') el.value = el.max; });
    render();
  });
  disc.filterSheet(panel);
  render();
});
