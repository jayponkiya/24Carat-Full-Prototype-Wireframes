/** Destinations list — search, India/International tabs, region chips, grouped animated grid. */
TCV.ready(async ({ api, cards, ui, fmt, disc }) => {
  const $ = (s) => document.querySelector(s);
  const out = $('[data-dest-results]');
  ui.skeleton(out, 8);
  disc.crumbs($('[data-crumbs]'), [{ name: 'Destinations', href: 'b2c/destinations.html' }]);

  const [{ data: dest }, { data: pkgs }] = await Promise.all([api.get('destinations'), api.get('packages', {}, { delay: false })]); // API: GET /api/v1/destinations
  $('[data-count-dest]').textContent = dest.length;
  $('[data-count-pkg]').textContent = pkgs.length;

  const p = disc.params();
  const state = { type: p.get('type') || 'all', region: '', q: '' };
  const qIn = $('[data-dest-q]');
  const chipsEl = $('[data-region-chips]');

  function chips() {
    const regions = [...new Set(dest.filter((d) => state.type === 'all' || d.type === state.type).map((d) => d.region))];
    if (!regions.includes(state.region)) state.region = '';
    chipsEl.innerHTML = ['', ...regions].map((r) => `<button class="chip" type="button" aria-pressed="${state.region === r}" data-region="${fmt.escape(r)}">${r || 'All regions'}</button>`).join('');
  }

  async function render() {
    const needle = state.q.trim().toLowerCase();
    const list = dest.filter((d) => (state.type === 'all' || d.type === state.type) && (!state.region || d.region === state.region) &&
      (!needle || [d.name, d.country, d.region, d.tagline, d.visa, ...(d.highlights || [])].join(' ').toLowerCase().includes(needle)));
    if (!list.length) {
      out.innerHTML = `<div class="empty"><span class="empty__icon">${disc.icon('search-x', 'icon--xl')}</span><p class="empty__title">No destinations match “${fmt.escape(state.q)}”</p><p>Try “beach”, “snow” or a country name — or ask us to plan somewhere new.</p><a class="btn btn--accent" href="enquiry.html">Plan a custom trip</a></div>`;
      return;
    }
    const groups = state.region || needle ? [[state.region || `${list.length} results`, list]] : Object.entries(list.reduce((a, d) => ((a[d.region] = a[d.region] || []).push(d), a), {}));
    const html = await Promise.all(groups.map(async ([name, rows]) => `<div class="region-block"><h2>${fmt.escape(name)}</h2><div class="dest-list">${await cards.html('destination', rows)}</div></div>`));
    out.innerHTML = html.join('');
    out.removeAttribute('aria-busy');
    out.querySelectorAll('.tile').forEach((t) => {
      const d = dest.find((x) => x.id === t.dataset.id);
      const n = pkgs.filter((x) => x.destinationId === d.id).length;
      t.querySelector('.tile__body').insertAdjacentHTML('beforeend', `<span class="tile__sub">${disc.icon('package', 'icon--sm')} ${fmt.plural(n, 'package')} · Best ${fmt.escape(d.bestTime.split('(')[0].trim())}</span>`);
    });
    if (window.gsap && !TCV.motion.reduced) gsap.from(out.querySelectorAll('.tile'), { autoAlpha: 0, y: 24, stagger: 0.04, duration: 0.55, ease: 'power3.out' });
  }

  // Tabs reflect ?type=
  const tabBtn = document.querySelector(`[data-region-tabs] [data-tab="${state.type}"]`);
  if (tabBtn && state.type !== 'all') tabBtn.click();
  $('[data-region-tabs]').addEventListener('tcv:tab', (ev) => { state.type = ev.detail.tab; chips(); render(); history.replaceState(null, '', state.type === 'all' ? location.pathname : '?type=' + state.type); });
  chipsEl.addEventListener('click', (ev) => { const c = ev.target.closest('[data-region]'); if (!c) return; state.region = c.dataset.region; chips(); render(); });
  let t;
  qIn.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { state.q = qIn.value; render(); }, 200); });
  chips();
  render();
});
