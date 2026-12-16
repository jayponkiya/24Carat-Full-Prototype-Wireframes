/**
 * Packages list + tag landing (?tag=FD).
 * Filters: q, destination, tag, duration, budget, month, type · sort · pagination · grid/list · URL-synced.
 */
TCV.ready(async ({ api, cards, ui, fmt, disc, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const panel = $('[data-filters]');
  const results = $('[data-results]');
  const PER = 9;
  ui.skeleton(results, 9);

  const [{ data: all }, { data: tags }, { data: dest }] = await Promise.all([api.get('packages'), api.get('tags', {}, { delay: false }), api.get('destinations', {}, { delay: false })]); // API: GET /api/v1/packages?…

  // ----- build controls -----
  const dSel = $('#flt-dest');
  dSel.insertAdjacentHTML('beforeend', dest.map((d) => `<option value="${d.slug}">${e(d.name)}</option>`).join(''));
  $('[data-tag-opts]').innerHTML = tags.map((t) => `<label class="chip-radio"><input type="checkbox" name="tag" value="${t.code}"><span>${e(t.name)}</span></label>`).join('');
  const now = new Date();
  $('[data-month-opts]').insertAdjacentHTML('beforeend', Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); return `<option value="${d.getFullYear()}-${d.getMonth() + 1}">${d.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</option>`; }).join(''));

  // ----- state from URL / last search -----
  const p = disc.params();
  const setVal = (name, v) => { if (!v) return; $$(`[name="${name}"]`, panel).forEach((el) => { if (el.type === 'checkbox' || el.type === 'radio') el.checked = String(v).split(',').includes(el.value); else el.value = v; }); };
  ['q', 'destination', 'tag', 'duration', 'budget', 'month', 'type'].forEach((k) => setVal(k, p.get(k)));
  if (p.get('date') && !p.get('month')) { const dt = new Date(p.get('date')); if (!isNaN(dt)) setVal('month', `${dt.getFullYear()}-${dt.getMonth() + 1}`); }
  let sort = p.get('sort') || 'popular';
  let page = +p.get('page') || 1;
  let view = store.get('pkg_view', 'grid');
  $('[data-sort]').value = sort;

  // ----- tag landing SEO -----
  const TAG_COPY = {
    FD: ['Fixed-departure group tours', 'Guaranteed dates, a tour manager from India and Indian meals — just pack and join.', ['Departs on confirmed dates — no minimum group anxiety', 'Tour manager travels with you from India', 'Indian breakfast & dinners on most days', 'Visa, insurance and airport assistance included']],
    HONEYMOON: ['Honeymoon packages', 'Private pool villas, candle-light dinners and slow mornings — romance planned to the last rose petal.', ['Flower-bed decoration and honeymoon cake', 'Private transfers, no shared coaches', 'Late check-out where available', 'Free couple photoshoot on select trips']],
    FAMILY: ['Family holiday packages', 'Kid-friendly hotels, theme parks and easy-paced days that grandparents enjoy too.', ['Family rooms and connecting rooms', 'Child-friendly sightseeing and rest days', 'Jain / vegetarian meals on request', 'Medical-ready itineraries for seniors']],
    SUMMER: ['Summer holiday specials', 'Beat the Indian summer in the hills or by the sea — May-June dates with early-bird prices.', ['Best for May – June school holidays', 'Early-bird discounts until March', 'Cool-climate hills and island escapes', 'EMI options available']],
    ADVENTURE: ['Adventure holidays', 'Snow, treks, rafting and road trips for travellers who would rather do than watch.', ['Certified guides and safety gear', 'Small groups', 'Flexible fitness levels', 'Insurance covers listed activities']],
    WEEKEND: ['Weekend getaways', '3–4 night escapes you can take with just two days of leave.', ['Short flights from metro cities', 'Fri–Mon friendly dates', 'Budget-friendly 4★ stays', 'Instant confirmation']],
    LUXURY: ['Luxury holidays', 'Five-star resorts, private guides and experiences money can’t usually book.', ['Handpicked 5★ and boutique stays', 'Private chauffeur and guides', 'Butler / club-lounge access where offered', 'Concierge on WhatsApp 24×7']],
    BEACH: ['Beach holidays', 'Turquoise water, white sand and sunset seafood — from Andaman to the Maldives.', ['Beachfront or walk-to-beach hotels', 'Water sports and island hopping', 'Sunset cruises', 'Best Oct – May']],
  };
  function landing(f) {
    const tag = f.tag.length === 1 ? f.tag[0] : null;
    const dObj = dest.find((d) => d.slug === f.destination);
    const copy = tag && TAG_COPY[tag];
    const title = copy ? copy[0] : dObj ? `${dObj.name} tour packages` : 'Holiday packages';
    $('[data-list-title]').textContent = title;
    $('[data-list-lead]').textContent = copy ? copy[1] : dObj ? dObj.tagline + '.' : 'Handpicked itineraries with hotels, transfers and sightseeing — prices update for the month you choose.';
    disc.seo({ title: `${title} from India | 24 Carat Vacations`, description: copy ? copy[1] : undefined });
    $('[data-seo]').innerHTML = copy || dObj ? `<div class="seo-copy"><div><h2>Why book ${e(title.toLowerCase())} with 24 Carat?</h2><p>${e(copy ? copy[1] : dObj.about)} Every itinerary is checked by our team, priced transparently with GST, and backed by 24×7 WhatsApp support while you travel.</p></div><ul>${(copy ? copy[2] : dObj.highlights).map((x) => `<li>${disc.icon('circle-check', 'icon--sm')}${e(x)}</li>`).join('')}</ul></div>` : '';
    const crumbs = [{ name: 'Packages', href: 'b2c/packages.html' }];
    if (copy) crumbs.push({ name: TAG_COPY[tag][0], href: 'b2c/packages.html?tag=' + tag });
    else if (dObj) crumbs.push({ name: dObj.name, href: 'b2c/packages.html?destination=' + dObj.slug });
    $('[data-crumbs]').innerHTML = '';
    disc.crumbs($('[data-crumbs]'), crumbs);
  }

  // ----- filtering -----
  const monthPrice = (pkg, m) => { if (!m) return pkg.priceFrom; const [y, mo] = m.split('-'); return disc.priceOn(pkg, new Date(+y, +mo - 1, 15)); };
  function apply() {
    const f = disc.readFilters(panel);
    const budget = +f.budget;
    let rows = all.filter((x) => {
      if (f.q && !`${x.title} ${x.destination} ${x.cities.join(' ')} ${x.tags.join(' ')}`.toLowerCase().includes(f.q.toLowerCase())) return false;
      if (f.destination && dest.find((d) => d.slug === f.destination)?.id !== x.destinationId) return false;
      if (f.tag.length && !f.tag.every((t) => x.tags.includes(t))) return false;
      if (f.duration.length && !f.duration.some((r) => { const [a, b] = r.split('-').map(Number); return x.nights >= a && x.nights <= b; })) return false;
      if (budget < 210000 && monthPrice(x, f.month) > budget) return false;
      if (f.type && x.type !== f.type) return false;
      return true;
    }).map((x) => ({ ...x, priceFrom: monthPrice(x, f.month), originalPrice: Math.max(x.originalPrice, monthPrice(x, f.month)) }));
    const S = { 'price-asc': (a, b) => a.priceFrom - b.priceFrom, 'price-desc': (a, b) => b.priceFrom - a.priceFrom, duration: (a, b) => a.nights - b.nights, rating: (a, b) => b.rating - a.rating, popular: (a, b) => b.reviewCount * b.rating - a.reviewCount * a.rating };
    rows.sort(S[sort]);
    return { f, rows };
  }

  async function render(scroll) {
    const { f, rows } = apply();
    const pages = Math.max(1, Math.ceil(rows.length / PER));
    page = Math.min(page, pages);
    $$('[data-hits], [data-count-btn]').forEach((el) => (el.textContent = rows.length));
    $('[data-count-note]').textContent = f.month ? `Prices for ${$('#flt-month').selectedOptions[0].text}, per person twin sharing` : 'Prices per person, twin sharing';
    $('[data-budget-out]').textContent = +f.budget >= 210000 ? 'Any' : 'Up to ' + fmt.inr(+f.budget);
    landing(f);

    // active chips
    const chips = [];
    if (f.q) chips.push(['q', '', `“${f.q}”`]);
    if (f.destination) chips.push(['destination', '', dest.find((d) => d.slug === f.destination)?.name]);
    f.tag.forEach((t) => chips.push(['tag', t, tags.find((x) => x.code === t)?.name]));
    f.duration.forEach((d) => chips.push(['duration', d, { '1-4': '≤ 4 nights', '5-6': '5–6 nights', '7-99': '7+ nights' }[d]]));
    if (+f.budget < 210000) chips.push(['budget', '', '≤ ' + fmt.inrShort(+f.budget)]);
    if (f.month) chips.push(['month', '', $('#flt-month').selectedOptions[0].text]);
    if (f.type) chips.push(['type', '', f.type === 'domestic' ? 'India' : 'International']);
    $('[data-active]').innerHTML = chips.map(([n, v, l]) => `<button class="chip" type="button" data-rm="${n}" data-v="${v}" aria-label="Remove filter ${e(l)}">${e(l)} ${disc.icon('x', 'icon--sm')}</button>`).join('');

    // URL sync
    const q = new URLSearchParams();
    ['q', 'destination', 'month', 'type'].forEach((k) => f[k] && q.set(k, f[k]));
    if (f.tag.length) q.set('tag', f.tag.join(','));
    if (f.duration.length) q.set('duration', f.duration.join(','));
    if (+f.budget < 210000) q.set('budget', f.budget);
    if (sort !== 'popular') q.set('sort', sort);
    if (page > 1) q.set('page', page);
    if (TCV.paths.isFile) q.set('fallback', '1');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
    store.set('filters_packages', Object.fromEntries(q));

    results.classList.toggle('is-list', view === 'list');
    $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
    if (!rows.length) {
      results.innerHTML = `<div class="empty" style="grid-column:1/-1"><span class="empty__icon">${disc.icon('search-x', 'icon--xl')}</span><p class="empty__title">No packages match these filters</p><p>Try removing a filter or widening your budget — or let our experts build one for you.</p><div class="cluster"><button class="btn btn--outline" type="button" data-clear>Clear filters</button><a class="btn btn--accent" href="enquiry.html">Request a custom plan</a></div></div>`;
      $('[data-pages]').innerHTML = '';
      return;
    }
    await cards.render(results, 'package', rows.slice((page - 1) * PER, page * PER));
    if (view === 'list') $$('.package-card', results).forEach((c) => { const x = rows.find((r) => r.id === c.dataset.id); c.querySelector('.card__body .truncate')?.insertAdjacentHTML('afterend', `<ul class="ticks mt-3">${x.highlights.slice(0, 3).map((h) => `<li>${disc.icon('check', 'icon--sm')}${e(h)}</li>`).join('')}</ul>`); });
    ui.pagination($('[data-pages]'), { page, pages }, (n) => { page = n; render(true); });
    if (scroll) document.querySelector('.toolbar').scrollIntoView({ behavior: TCV.motion.reduced ? 'auto' : 'smooth', block: 'start' });
    if (window.gsap && !TCV.motion.reduced) gsap.from(results.children, { autoAlpha: 0, y: 20, stagger: 0.04, duration: 0.45, ease: 'power2.out', clearProps: 'all' });
  }

  // ----- events -----
  let t;
  panel.addEventListener('input', (ev) => { clearTimeout(t); t = setTimeout(() => { page = 1; render(); }, ev.target.type === 'search' || ev.target.type === 'range' ? 250 : 0); });
  panel.addEventListener('change', () => { page = 1; render(); });
  $('[data-sort]').addEventListener('change', (ev) => { sort = ev.target.value; page = 1; render(); });
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => { view = b.dataset.view; store.set('pkg_view', view); render(); }));
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-clear]')) { $$('input,select', panel).forEach((el) => { if (el.type === 'checkbox') el.checked = false; else if (el.type === 'radio') el.checked = el.value === ''; else if (el.type === 'range') el.value = el.max; else el.value = ''; }); page = 1; render(); return; }
    const rm = ev.target.closest('[data-rm]');
    if (!rm) return;
    const { rm: n, v } = rm.dataset;
    $$(`[name="${n}"]`, panel).forEach((el) => { if (el.type === 'checkbox') { if (el.value === v) el.checked = false; } else if (el.type === 'radio') el.checked = el.value === ''; else if (el.type === 'range') el.value = el.max; else el.value = ''; });
    page = 1; render();
  });
  disc.filterSheet(panel);
  disc.jsonld({ '@type': 'ItemList', name: 'Holiday packages', itemListElement: all.slice(0, 10).map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: 'https://24caratvacations.com/package?id=' + x.slug, name: x.title })) });
  render();
});
