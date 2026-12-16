/** B2B package search — filters (text, destination, domestic/international, duration, month, sort), net price + margin per card, pagination.
 *  API: GET /api/v1/b2b/packages?q=&destination=&month=  (prices already resolved for the partner's pricing group) */
TCV.ready(async ({ fmt, api, ui, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const c = await TCV.b2b.ctx();
  const I = TCV.b2b.I;
  const [{ data: pk }, { data: ds }] = await Promise.all([api.get('packages', {}, { delay: false }), api.get('destinations', {}, { delay: false })]);
  const P = new URLSearchParams(location.search);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const F = $('[data-filters]');
  F.innerHTML = `<div class="field"><label class="field__label" for="f-q">Search</label><input class="input" id="f-q" type="search" placeholder="Bali, honeymoon, PKG-…" value="${e(P.get('q') || '')}"></div>
    <div class="field"><label class="field__label" for="f-d">Destination</label><select class="select" id="f-d"><option value="">All destinations</option>${ds.map((d) => `<option value="${d.id}" ${P.get('destination') === d.id || P.get('destination') === d.slug ? 'selected' : ''}>${e(d.name)}</option>`).join('')}</select></div>
    <div class="field"><label class="field__label" for="f-t">Type</label><select class="select" id="f-t"><option value="">Domestic + international</option><option value="domestic">Domestic</option><option value="international">International</option></select></div>
    <div class="field"><label class="field__label" for="f-n">Duration</label><select class="select" id="f-n"><option value="">Any</option><option value="1-4">Up to 4 nights</option><option value="5-7">5–7 nights</option><option value="8-99">8+ nights</option></select></div>
    <div class="field"><label class="field__label" for="f-m">Departing in</label><select class="select" id="f-m"><option value="">Any month</option>${MONTHS.map((m, i) => `<option value="${i + 1}" ${P.get('month') == i + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
    <div class="field"><label class="field__label" for="f-s">Sort</label><select class="select" id="f-s"><option value="pop">Most booked</option><option value="low">Net price: low to high</option><option value="high">Net price: high to low</option><option value="margin">Highest margin</option></select></div>`;
  const q = (id) => $(id).value;
  const net = (p) => TCV.b2b.net(p.priceFrom, c);
  const view = () => {
    const t = q('#f-q').trim().toLowerCase(), [lo, hi] = (q('#f-n') || '0-0').split('-').map(Number), m = +q('#f-m');
    let r = pk.filter((p) => (!t || [p.title, p.destination, p.id, ...(p.tags || [])].join(' ').toLowerCase().includes(t)) && (!q('#f-d') || p.destinationId === q('#f-d')) && (!q('#f-t') || p.type === q('#f-t')) && (!q('#f-n') || (p.nights >= lo && p.nights <= hi)) && (!m || (p.departures || []).some((d) => fmt.toDate(d.dateOffset).getMonth() + 1 === m && d.seatsLeft > 0)));
    const s = q('#f-s');
    r = [...r].sort((a, b) => (s === 'low' ? net(a) - net(b) : s === 'high' ? net(b) - net(a) : s === 'margin' ? (b.priceFrom - net(b)) - (a.priceFrom - net(a)) : (b.reviewCount || 0) - (a.reviewCount || 0)));
    return r;
  };
  const PER = 9;
  let page = 1;
  const card = (p) => {
    const n = net(p), m = p.priceFrom - n;
    const next = (p.departures || []).filter((d) => d.dateOffset > 0 && d.seatsLeft > 0).sort((a, b) => a.dateOffset - b.dateOffset)[0];
    return `<article class="pcard"><div class="pcard__img"><img src="${TCV.b2b.img(p.image, 800)}" width="800" height="600" loading="lazy" decoding="async" alt="${e(p.title)}"><span class="badge badge--solid">${p.nights}N / ${p.days}D</span></div>
      <div class="pcard__body"><span class="text-xs text-muted">${I('map-pin')} ${e(p.destination)} · ${p.type === 'international' ? 'International' : 'Domestic'} · ${p.id}</span><h3><a href="package.html?id=${p.id}">${e(p.title)}</a></h3>
      <span class="text-sm text-muted">${next ? `Next departure ${fmt.date(fmt.toDate(next.dateOffset), { short: true })} · ${next.seatsLeft} seats` : 'On request'}</span>
      <div class="pcard__price"><div><small class="text-muted">Your net / person</small><br><strong>${fmt.inr(n)}</strong></div><div class="text-right"><s>${fmt.inr(p.priceFrom)}</s><br><span class="margin-chip">${I('trending-up')} Earn ${fmt.inr(m)}</span></div></div>
      <div class="cluster"><a class="btn btn--accent btn--sm" href="package.html?id=${p.id}">View &amp; book</a><a class="btn btn--ghost btn--sm" href="enquiry-new.html?package=${p.id}">Enquire</a></div></div></article>`;
  };
  const draw = () => {
    const r = view(), pages = Math.max(1, Math.ceil(r.length / PER));
    page = Math.min(page, pages);
    $('[data-grid]').innerHTML = r.length ? r.slice((page - 1) * PER, page * PER).map(card).join('') : `<div class="empty" style="grid-column:1/-1"><span class="empty__icon">${I('search', 'icon--xl')}</span><p class="empty__title">No packages match</p><p class="empty__text">Try a different month or clear a filter.</p><button class="btn btn--outline" type="button" data-clear>Clear filters</button></div>`;
    $('[data-pager]').innerHTML = '';
    if (pages > 1) ui.pagination($('[data-pager]'), { page, pages }, (n) => { page = n; draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    $('[data-sub]')?.remove();
    document.querySelector('[data-h1]').insertAdjacentHTML('afterend', '<p class="text-muted m-0" data-sub>' + `${r.length} packages · prices shown at your <strong>${e(c.p.pricingGroup || 'standard')}</strong> net rate` + '</p>');
  };
  F.addEventListener('input', () => { page = 1; draw(); });
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-clear]')) { F.querySelectorAll('input').forEach((i) => (i.value = '')); F.querySelectorAll('select').forEach((s) => (s.selectedIndex = 0)); draw(); } });
  draw();
  void paths;
});
