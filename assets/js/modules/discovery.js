/**
 * discovery.js — helpers shared by the B2C discovery pages (lists, details, static pages).
 *   TCV.disc.params()            → URLSearchParams of the current page
 *   TCV.disc.img(base, w)         → image URL for a base path + width
 *   TCV.disc.crumbs(el, items)    → breadcrumb + BreadcrumbList JSON-LD
 *   TCV.disc.jsonld(obj)          → appends a JSON-LD script
 *   TCV.disc.seo({title, description}) → updates title / meta / OG tags for data-driven pages
 *   TCV.disc.cart(item)           → stores the selection for checkout (Phase 3) and navigates
 *   TCV.disc.enquiryForm(form, extra) → validated enquiry → CRM lead (ENQ-/L- ids)
 *   TCV.disc.notFound(el, what)   → friendly empty state for a bad ?id
 */
(function (TCV) {
  'use strict';
  const { fmt, paths } = TCV;
  const e = fmt.escape;

  const params = () => new URLSearchParams(location.search);
  const img = (base, w) => `${paths.url(base)}-${w}.webp`;
  const icon = (n, c = '') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;

  function jsonld(obj, key) {
    if (key) document.querySelector(`script[data-ld="${key}"]`)?.remove();
    const s = document.createElement('script');
    if (key) s.dataset.ld = key;
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', ...obj });
    document.head.appendChild(s);
  }

  function crumbs(el, items) {
    if (!el) return;
    const all = [{ name: 'Home', href: 'b2c/index.html' }, ...items];
    el.innerHTML = `<nav aria-label="Breadcrumb"><ol class="breadcrumb">${all.map((c, i) => (i === all.length - 1 ? `<li><span aria-current="page">${e(c.name)}</span></li>` : `<li><a href="${paths.url(c.href)}">${e(c.name)}</a></li>`)).join('')}</ol></nav>`;
    jsonld({ '@type': 'BreadcrumbList', itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: 'https://24caratvacations.com/' + (c.href || '').replace('b2c/', '').replace('.html', '') })) }, 'crumbs');
  }

  function seo({ title, description, image }) {
    if (title) { document.title = title; document.querySelector('meta[property="og:title"]')?.setAttribute('content', title); }
    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description);
      document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
    }
    if (image) document.querySelector('meta[property="og:image"]')?.setAttribute('content', 'https://24caratvacations.com/' + image + '-800.webp');
  }

  /** Save a selection to the cart and continue to checkout (built in Phase 3). */
  function cart(item) {
    TCV.store.set('cart', { ...item, addedAt: Date.now() }); // API: POST /api/v1/cart
    TCV.ui.toast(`${item.title} added — taking you to checkout.`, { type: 'success', title: 'Great choice' });
    setTimeout(() => TCV.go('b2c/checkout.html?type=' + item.type), 700);
  }

  /** Wire an enquiry form: validation via data-validate, then a lead appears in the CRM list. */
  function enquiryForm(form, extra = {}, onDone) {
    form.addEventListener('tcv:submit', async (ev) => {
      const { data } = ev.detail;
      const btn = form.querySelector('[type="submit"]');
      const ref = TCV.api.nextId('ENQ-', 2240);
      await TCV.ui.busy(btn, () => TCV.api.create('leads', { // API: POST /api/v1/enquiries
        id: TCV.api.nextId('L-', 2270), enquiryRef: ref, name: data.name, phone: data.phone, email: data.email || '',
        source: extra.source || 'Website', destination: data.destination || extra.destination || 'Not decided',
        packageId: extra.packageId || null, travelDate: data.date || '', pax: data.pax || data.adults || '', budget: data.budget || '',
        message: data.message || '', stage: 'New', assignedTo: null, createdOffset: 0,
      }));
      const first = (data.name || '').split(' ')[0];
      const box = document.createElement('div');
      box.className = 'enq-done';
      box.setAttribute('role', 'status');
      box.innerHTML = `<span class="enq-done__icon">${icon('circle-check', 'icon--xl')}</span><h3 class="h4">Thank you${first ? ', ' + e(first) : ''}!</h3>
        <p class="text-muted">Enquiry <strong>${ref}</strong> is with our travel experts. Expect a call on <strong>${e(data.phone || '')}</strong> within 2 working hours (9 AM – 9 PM).</p>
        <div class="cluster"><a class="btn btn--accent btn--sm" href="https://wa.me/919825024024?text=${encodeURIComponent('Hi, my enquiry ref is ' + ref)}" target="_blank" rel="noopener">${icon('message-circle', 'icon--sm')}Chat on WhatsApp</a><button class="btn btn--ghost btn--sm" type="button" data-again>New enquiry</button></div>`;
      form.hidden = true;
      form.after(box);
      box.querySelector('[data-again]').addEventListener('click', () => { box.remove(); form.reset(); form.hidden = false; });
      if (window.gsap && !TCV.motion.reduced) gsap.from(box, { y: 16, autoAlpha: 0, duration: 0.5 });
      onDone?.(ref);
    });
  }

  function notFound(el, what, href, label) {
    el.innerHTML = `<div class="empty container section"><span class="empty__icon">${icon('compass', 'icon--xl')}</span><h1 class="empty__title">We couldn’t find that ${what}</h1>
      <p>It may have been renamed or is no longer on sale. Browse what’s available instead.</p><a class="btn btn--accent" href="${paths.url(href)}">${label}</a></div>`;
  }

  /** Price for a package on a given date: seasonal multiplier × base, rounded to ₹100. */
  function priceOn(pkg, date) {
    const m = new Date(date).getMonth() + 1;
    const s = (pkg.seasons || []).find((x) => x.months.includes(m));
    return Math.round((pkg.priceFrom * (s ? s.multiplier : 1)) / 100) * 100;
  }

  const stars = (n) => Array.from({ length: 5 }, (_, i) => icon('star', i < Math.round(n) ? 'is-on' : 'is-empty')).join('');

  /** Filters panel: sidebar on desktop, bottom sheet on <1024px. */
  function filterSheet(panel) {
    if (!panel) return;
    document.querySelectorAll("[data-filters-open]").forEach((b) => b.addEventListener("click", () => TCV.ui.openDrawer(panel)));
    panel.querySelectorAll("[data-filters-close]").forEach((b) => b.addEventListener("click", () => { if (panel.classList.contains("is-open")) TCV.ui.closeDrawer(panel); }));
  }

  /** Read every named control inside a form-like root into an object (checkbox groups → arrays). */
  function readFilters(root) {
    const out = {};
    root.querySelectorAll("input[name],select[name]").forEach((el) => {
      if (el.type === "checkbox") { out[el.name] = out[el.name] || []; if (el.checked) out[el.name].push(el.value); }
      else if (el.type === "radio") { if (el.checked) out[el.name] = el.value; }
      else out[el.name] = el.value;
    });
    return out;
  }

  /** Gallery lightbox with prev/next, thumbnails and arrow keys. */
  TCV.lightbox = function (images, start = 0, label = "Photos") {
    let i = start;
    const m = TCV.ui.modal({ title: e(label) + " · photos", size: "lg", body: `<div class="lb"><div class="lb__stage"><img data-lb-img width="800" height="600" alt=""><button class="icon-btn lb__nav lb__nav--prev" type="button" aria-label="Previous photo" data-lb="-1">${icon("chevron-left")}</button><button class="icon-btn lb__nav lb__nav--next" type="button" aria-label="Next photo" data-lb="1">${icon("chevron-right")}</button></div><p class="text-sm text-muted" aria-live="polite" data-lb-count></p><div class="lb__thumbs">${images.map((im, j) => `<button type="button" data-lb-go="${j}" aria-label="Photo ${j + 1}"><img src="${img(im, 400)}" width="400" height="300" alt="" loading="lazy"></button>`).join("")}</div></div>` });
    const show = (n) => {
      i = (n + images.length) % images.length;
      m.querySelector("[data-lb-img]").src = img(images[i], 800);
      m.querySelector("[data-lb-img]").alt = `${label} — photo ${i + 1}`;
      m.querySelector("[data-lb-count]").textContent = `Photo ${i + 1} of ${images.length}`;
      m.querySelectorAll("[data-lb-go]").forEach((b, j) => b.setAttribute("aria-current", j === i));
    };
    m.addEventListener("click", (ev) => { const b = ev.target.closest("[data-lb],[data-lb-go]"); if (!b) return; show(b.dataset.lb ? i + +b.dataset.lb : +b.dataset.lbGo); });
    m.addEventListener("keydown", (ev) => { if (ev.key === "ArrowRight") show(i + 1); if (ev.key === "ArrowLeft") show(i - 1); });
    show(i);
  };

  TCV.disc = { filterSheet, readFilters, params, img, icon, jsonld, crumbs, seo, cart, enquiryForm, notFound, priceOn, stars };
})(window.TCV);
