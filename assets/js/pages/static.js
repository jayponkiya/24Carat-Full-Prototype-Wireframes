/** Static pages — breadcrumbs, legal TOC highlight, FAQ search/categories, error-page actions. */
TCV.ready(({ fmt, disc }) => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const nav = document.body.dataset.nav;
  const NAMES = { about: 'About us', faq: 'FAQ', terms: 'Terms & conditions', privacy: 'Privacy policy', cancellation: 'Cancellation policy' };
  if (NAMES[nav]) disc.crumbs($('[data-crumbs]'), [{ name: NAMES[nav], href: `b2c/${nav}.html` }]);
  const upd = $('[data-updated]');
  if (upd) upd.textContent = fmt.date(-21);

  // Legal: highlight the section in view
  const toc = $$('[data-toc] a');
  if (toc.length) {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) toc.forEach((a) => a.classList.toggle('is-active', a.hash === '#' + en.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
    toc.forEach((a) => { const t = document.querySelector(a.hash); if (t) io.observe(t); });
  }

  // FAQ: category filter + live search with highlighting
  const q = $('[data-faq-q]');
  if (q) {
    const groups = $$('[data-group]');
    const items = $$('.faq-group .accordion__item');
    items.forEach((it) => { it.dataset.text = it.textContent.toLowerCase(); $$('.prose p', it).forEach((p) => (p.dataset.html = p.innerHTML)); });
    let cat = 'all';
    const run = () => {
      const term = q.value.trim().toLowerCase();
      let shown = 0;
      groups.forEach((g) => {
        let any = false;
        $$('.accordion__item', g).forEach((it) => {
          const ok = (cat === 'all' || g.dataset.group === cat) && (!term || it.dataset.text.includes(term));
          it.hidden = !ok;
          $$('.prose p', it).forEach((p) => { p.innerHTML = term && ok ? p.dataset.html.replace(new RegExp(`(?![^<]*>)(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>') : p.dataset.html; });
          if (ok && term) { const b = it.querySelector('.accordion__trigger'); if (b.getAttribute('aria-expanded') !== 'true') b.click(); }
          any = any || ok;
          shown += ok;
        });
        g.hidden = !any;
      });
      $('[data-faq-empty]').hidden = shown > 0;
      $('[data-faq-term]').textContent = q.value;
    };
    let t;
    q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 180); });
    $('[data-faq-cats]').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cat]');
      if (!b) return;
      cat = b.dataset.cat;
      $$('[data-cat]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      run();
    });
  }

  // 404 search → packages
  $('[data-err-search]')?.addEventListener('submit', (ev) => { ev.preventDefault(); const v = ev.target.q.value.trim(); TCV.go('b2c/packages.html' + (v ? '?q=' + encodeURIComponent(v) : '')); });
  // 500 retry
  const ref = $('[data-err-ref]');
  if (ref) {
    ref.textContent = 'ERR-' + Date.now().toString(36).toUpperCase().slice(-6);
    $('[data-retry]').addEventListener('click', (ev) => {
      ev.currentTarget.classList.add('is-loading');
      setTimeout(() => { location.href = document.referrer && !document.referrer.includes('500.html') ? document.referrer : 'index.html'; }, 900);
    });
  }
});

/** CRM › Website content › Static pages: published edits replace the page title + body (content_overrides.pages[slug]). */
TCV.ready(({ store }) => { // runs after the default "updated" date above
  const o = store.get('content_overrides')?.pages?.[document.body.dataset.nav];
  if (!o) return;
  const h1 = document.querySelector('main h1');
  if (o.title && h1) { h1.textContent = o.title; document.title = `${o.title} · 24 Carat Vacations`; }
  const body = document.querySelector('main .prose');
  if (o.html && body) body.innerHTML = o.html;
  const upd = document.querySelector('[data-updated]');
  if (upd && o.at) upd.textContent = TCV.fmt.date(new Date(o.at)); // API: GET /api/v1/content/pages/:slug (HTML sanitised server-side)
});
