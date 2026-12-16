/** UI kit page — renders every component from real JSON and wires demo interactions. */
TCV.ready(async ({ api, cards, ui, fmt, store }) => {
  const $ = (s) => document.querySelector(s);
  const icon = ui.icon;

  // Theme switcher (B2C / B2B / CRM)
  const themeLink = $('#theme-css');
  document.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.theme;
    themeLink.href = themeLink.href.replace(/bundle-\w+\.css/, `bundle-${t}.css`);
    document.body.className = `theme-${t}`;
    document.querySelectorAll('[data-theme]').forEach((x) => { const on = x === b; x.setAttribute('aria-checked', on); x.setAttribute('aria-selected', on); });
    store.set('kit_theme', t);
  }));
  const saved = store.get('kit_theme');
  if (saved) document.querySelector(`[data-theme="${saved}"]`)?.click();

  // Colour swatches straight from tokens
  const sw = $('[data-swatches]');
  const css = getComputedStyle(document.documentElement);
  sw.innerHTML = sw.dataset.swatches.split(' ').map((t) => `<div class="swatch"><div class="swatch__chip" style="background:var(--${t})"></div><div class="swatch__meta"><strong>--${t}</strong><code>${css.getPropertyValue('--' + t).trim()}</code></div></div>`).join('');

  // Relative dates
  document.querySelectorAll('[data-fmt-date]').forEach((el) => (el.textContent = fmt.date(+el.dataset.fmtDate)));
  document.querySelectorAll('[data-fmt-ago]').forEach((el) => (el.textContent = fmt.date(+el.dataset.fmtAgo) + ' · ' + el.textContent));

  // Loading button
  $('[data-demo-loading]').addEventListener('click', (e) => ui.busy(e.currentTarget, () => new Promise((r) => setTimeout(r, 1400))).then(() => ui.toast('Done after 1.4 s', { type: 'success' })));

  // Status badges (exact lifecycles from the SOW)
  const tone = { Confirmed: 'success', Paid: 'success', Success: 'success', Verified: 'success', Won: 'success', Active: 'success', Completed: 'success', 'Payment pending': 'warning', Pending: 'warning', 'Pending approval': 'warning', 'Under review': 'warning', 'Supplier pending': 'warning', Quoted: 'info', 'In Progress': 'info', New: 'primary', Failed: 'danger', Cancelled: 'danger', Rejected: 'danger', Lost: 'danger', 'Action required': 'danger', Draft: '' };
  $('[data-status-badges]').innerHTML = Object.entries(tone).map(([s, t]) => `<span class="badge badge--dot ${t ? 'badge--' + t : ''}">${s}</span>`).join('');

  // Skeletons first, then JSON (api simulates 400–800 ms)
  ui.skeleton($('[data-kit-packages]'), 3);
  ui.skeleton($('[data-kit-destinations]'), 4);
  ui.skeleton($('[data-kit-reviews]'), 3);
  ui.skeleton($('[data-kit-skeleton]'), 3, 'row');

  const [pk, dest, tags, hotels, rev] = await Promise.all([
    api.get('packages', { perPage: 3, featured: true }), // API: GET /api/v1/packages?featured=1&per_page=3
    api.get('destinations', { type: 'international', perPage: 4 }),
    api.get('tags'),
    api.get('hotels', { perPage: 3 }),
    api.get('reviews'),
  ]);
  await cards.render($('[data-kit-packages]'), 'package', pk.data);
  const tiles = (await api.get('destinations', { type: 'domestic', perPage: 4 }, { delay: false })).data;
  await cards.render($('[data-kit-destinations]'), 'destination', tiles);
  await cards.render($('[data-kit-hotels]'), 'hotel', hotels.data);
  await cards.render($('[data-kit-reviews]'), 'review', rev.data.reviews.slice(0, 3));

  // Destination select + tag chips
  $('[data-dest-options]').insertAdjacentHTML('beforeend', [...dest.data, ...tiles].map((d) => `<option value="${d.slug}">${d.name}</option>`).join(''));
  const chipWrap = $('[data-tag-chips]');
  chipWrap.innerHTML = tags.data.map((t, i) => `<button class="chip ${t.code === 'FD' ? 'chip--gold' : ''}" type="button" aria-pressed="${i === 0}">${icon(t.icon, 'icon--sm')}${t.name}</button>`).join('');
  chipWrap.addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); });
  chipWrap.querySelectorAll('.chip--gold[aria-pressed="true"]').forEach((c) => c.classList.add('is-active'));

  // Review summary bar
  const { place } = rev.data;
  const max = Math.max(...Object.values(place.distribution));
  $('[data-kit-review-summary]').innerHTML = `
    <div><div class="review-summary__score">${place.rating}</div><div class="review-card__stars" aria-hidden="true">${icon('star').repeat(5)}</div><p class="text-sm text-muted">${fmt.num(place.total)} Google reviews</p></div>
    <div class="review-bars">${[5, 4, 3, 2, 1].map((s) => `<div class="review-bars__row"><span>${s}★</span><div class="progress progress--gold"><div class="progress__bar" style="width:${(place.distribution[s] / max) * 100}%"></div></div><span class="text-muted">${fmt.num(place.distribution[s])}</span></div>`).join('')}</div>
    <a class="btn btn--outline" href="${place.writeReviewUrl}" target="_blank" rel="noopener">${icon('pencil')}Write a review on Google</a>`;

  // KPIs
  await cards.render($('[data-kit-kpis]'), 'kpi', [
    { label: 'Revenue (MTD)', value: 4825000, prefix: '₹', icon: 'indian-rupee', tone: 'gold', trend: '+18.4%', trendLabel: 'vs last month' },
    { label: 'Bookings', value: 126, icon: 'ticket', trend: '+9', trendLabel: 'this week' },
    { label: 'Open leads', value: 58, icon: 'inbox', tone: 'success', trend: '+12%', trendLabel: 'vs last week' },
    { label: 'Docs pending', value: 14, icon: 'file-check', tone: 'danger', trend: '-3', trendLabel: 'since yesterday' },
  ]);

  // Data table (all packages)
  const all = (await api.get('packages', {}, { delay: false })).data;
  TCV.table($('[data-kit-table]'), {
    rows: all.map((p) => ({ ...p, price: p.priceFrom })), perPage: 5, searchKeys: ['id', 'title', 'destination'],
    filters: { type: '[data-filter-type]' },
    columns: [
      { key: 'id', label: 'ID', sort: true, render: (r) => `<span class="cell-strong">${r.id}</span>` },
      { key: 'title', label: 'Package', sort: true, render: (r) => `<div class="cell-user"><img src="${TCV.paths.url(r.image)}-400.webp" width="48" height="36" alt="" loading="lazy" style="border-radius:6px;object-fit:cover"><div><div class="cell-strong">${fmt.escape(r.title)}</div><div class="text-xs text-muted">${r.destination} · ${r.nights}N/${r.days}D</div></div></div>` },
      { key: 'type', label: 'Type', sort: true, render: (r) => `<span class="badge ${r.type === 'international' ? 'badge--info' : 'badge--primary'}">${r.type}</span>` },
      { key: 'price', label: 'From', sort: true, className: 'cell-num', render: (r) => fmt.inr(r.price) },
      { key: 'rating', label: 'Rating', sort: true, render: (r) => `<span class="rating">${icon('star', 'icon--sm')}${r.rating}</span>` },
      { key: 'status', label: 'Status', render: () => '<span class="badge badge--success badge--dot">Published</span>' },
    ],
  });

  // Pagination demo
  const pagerEl = $('[data-kit-pager]');
  const paint = (p) => ui.pagination(pagerEl, { page: p, pages: 8 }, (n) => { paint(n); ui.toast(`Page ${n} loaded`, { timeout: 1200 }); });
  paint(1);

  // Stepper demo
  const steps = [...document.querySelectorAll('[data-kit-stepper] .stepper__item')];
  let cur = 2;
  document.querySelectorAll('[data-step-move]').forEach((b) => b.addEventListener('click', () => {
    cur = Math.min(steps.length - 1, Math.max(0, cur + +b.dataset.stepMove));
    steps.forEach((s, i) => { s.className = 'stepper__item' + (i < cur ? ' is-done' : i === cur ? ' is-active' : ''); s.toggleAttribute('aria-current', i === cur); if (i === cur) s.setAttribute('aria-current', 'step'); });
  }));

  // Itinerary accordion from package JSON
  const bali = all.find((p) => p.slug === 'bali-bliss-honeymoon-6n');
  const acc = $('[data-kit-itinerary]');
  acc.innerHTML = bali.itinerary.map((d) => `<div class="accordion__item"><h3><button class="accordion__trigger" type="button" aria-expanded="${d.day === 1}" aria-controls="it-${d.day}"><span><span class="badge badge--gold">Day ${d.day}</span> ${fmt.escape(d.title)}</span>${icon('chevron-down')}</button></h3>
    <div class="accordion__panel" id="it-${d.day}" role="region"><div class="accordion__inner"><p>${fmt.escape(d.description)}</p><p class="text-xs text-muted mt-2">${icon('utensils', 'icon--sm')} Meals: ${d.meals}</p></div></div></div>`).join('');
  ui.bind(acc.parentElement);

  // Empty state from component
  const empty = await TCV.include.partial('empty-state');
  $('[data-kit-empty]').innerHTML = TCV.include.render(empty, { icon: 'heart', title: 'Your wishlist is empty', text: 'Tap the heart on any package to save it for later.', action: `<a class="btn btn--accent btn--sm" href="#cards">Browse packages</a>` });
  $('[data-kit-retry]').addEventListener('click', (e) => ui.busy(e.currentTarget, () => new Promise((r) => setTimeout(r, 900))).then(() => ui.toast('Fares loaded.', { type: 'success' })));

  // Forms
  $('[data-kit-form]').addEventListener('tcv:submit', async (e) => {
    const btn = e.target.querySelector('[type="submit"]');
    await ui.busy(btn, () => api.create('leads', { id: api.nextId('L-', 2270), name: e.detail.data.name, email: e.detail.data.email, phone: e.detail.data.phone, source: 'UI kit demo', stage: 'New' }));
    ui.toast('Enquiry saved — it will appear in CRM › Leads.', { type: 'success', title: 'Thank you!' });
    e.target.reset();
  });
  $('#kit-task-form').addEventListener('tcv:submit', (e) => { ui.closeDrawer('kit-drawer'); ui.toast(`Task “${e.detail.data.title}” created.`, { type: 'success' }); e.target.reset(); });
  $('[data-kit-file]').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const prev = $('[data-kit-preview]');
    const url = f.type.startsWith('image/') ? URL.createObjectURL(f) : null;
    prev.innerHTML = `<div class="kit-preview">${url ? `<img src="${url}" alt="Preview of ${fmt.escape(f.name)}">` : `<span class="empty__icon">${icon('file-text', 'icon--lg')}</span>`}<div><strong class="text-sm">${fmt.escape(f.name)}</strong><br><span class="badge badge--warning badge--dot">Uploaded · Under review</span></div></div>`;
  });
  $('[data-kit-confirm]').addEventListener('click', async () => {
    const ok = await ui.confirm({ title: 'Cancel booking TCV-10452?', message: 'Cancellation charges of 25% (₹30,975) apply as per policy. This cannot be undone.', confirmText: 'Request cancellation', danger: true });
    ui.toast(ok ? 'Cancellation requested.' : 'Kept your booking.', { type: ok ? 'warning' : 'info' });
  });
});

// Card links point at B2C pages delivered in Phase 1–2; keep the kit free of dead ends until then.
document.addEventListener('click', (e) => {
  const a = e.target.closest('.package-card a, .hotel-card a, a.tile');
  if (!a || e.target.closest('[data-wishlist]')) return;
  e.preventDefault();
  TCV.ui.toast(`Links to ${a.getAttribute('href').split('/').pop()} — this page is delivered in Phase 2.`, { title: 'Detail page coming soon' });
}, true);
