/**
 * Website content (CRM) — edits are stored in localStorage `content_overrides` and read by the B2C site:
 *  Home page: hero title/subtitle, hero slides (caption, price, visibility), section visibility → b2c/index.html
 *  Offers: edit / hide / reorder / add offer cards → home "Seasonal offers"
 *  Promo lightbox: on/off, copy, image, CTA, pages, frequency, start/end dates, live preview → modules/promo.js
 *  Static pages: rich-text editor (About, Terms, Privacy, Cancellation) with SEO fields + revision history → pages/static.js
 * API: GET/PUT /api/v1/admin/content/home · /promo · /pages/:slug
 */
TCV.ready(async ({ fmt, crm, api, ui, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = crm.I;
  const me = crm.me();
  const base = (await api.get('content', {}, { delay: false })).data;
  const ov = () => store.get('content_overrides') || {};
  const home = () => ({ ...base.home, ...(ov().home || {}) });
  const promo = () => ({ ...base.promoLightbox, ...(ov().promoLightbox || {}) });
  const img = (p, w = 400) => paths.url(`${p}-${w}.webp`);
  const IMAGES = ['banners/offer-thailand-phi-phi', 'banners/offer-europe-venice', 'banners/offer-cappadocia-traveller', 'banners/offer-krabi-longtail', 'packages/switzerland-lauterbrunnen-valley', 'packages/maldives-aerial-speedboat', 'packages/dubai-marina-camels', 'packages/kerala-houseboat-boatman', 'packages/bali-nusa-penida-cliff', 'packages/goa-beach-umbrella'].map((x) => `assets/images/${x}`); // every option has 400 + 800 widths (offer cards + lightbox)
  const SECTIONS = [['dest-h', 'Featured destinations'], ['fd-h', 'Fixed departures'], ['tags-h', 'Travel themes'], ['offers-h', 'Seasonal offers'], ['why-h', 'Why choose us'], ['how-h', 'How it works'], ['hotels-h', 'Popular hotels'], ['rev-h', 'Google reviews'], ['gal-h', 'Traveller gallery'], ['cta-h', 'Enquiry band']];
  const PAGES = [['home', 'Home'], ['packages', 'Packages'], ['destinations', 'Destinations'], ['hotels', 'Hotels'], ['flights', 'Flights']];
  const STATIC = [['about', 'About us'], ['terms', 'Terms & conditions'], ['privacy', 'Privacy policy'], ['cancellation', 'Cancellation policy']];
  const status = () => { const o = ov(); $('[data-status]').innerHTML = o.updatedAt ? `${I('check')}<span>Last published ${fmt.ago(o.updatedAt)} by ${e(crm.who(o.by))}. <a class="link" href="../b2c/index.html" target="_blank" rel="noopener">Open the website</a> to see it.</span>` : `${I('info')}<span>The website shows the default content. Edit any section and press <strong>Publish</strong> — changes go live immediately (demo: stored in this browser).</span>`; };
  const publish = (part, value, what) => {
    store.set('content_overrides', { ...ov(), [part]: part === 'pages' ? { ...(ov().pages || {}), ...value } : { ...(ov()[part] || {}), ...value }, updatedAt: new Date().toISOString(), by: me.id });
    crm.audit('Published content', 'Website', part, what);
    status();
    ui.toast(`${what} published to the website.`, { type: 'success', title: 'Live' });
  };
  const resetPart = async (part, label) => {
    if (!(await ui.confirm({ title: `Restore default ${label}?`, message: 'Your published edits for this section are removed and the original content returns.', confirmText: 'Restore', danger: true }))) return false;
    const o = ov(); delete o[part]; store.set('content_overrides', o); crm.audit('Restored default', 'Website', part, label); status(); ui.toast(`${label} restored to default.`); return true;
  };
  const dateVal = (off) => { const d = fmt.toDate(off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const offOf = (v) => Math.round((new Date(v + 'T00:00:00') - fmt.toDate(0)) / 864e5);

  /* ---------------- Home ---------------- */
  function renderHome() {
    const h = home();
    const hidden = h.sectionsHidden || [];
    $('[data-p="home"]').innerHTML = `<form class="editor-grid" data-home novalidate>
      <section class="card-box stack"><h2 class="h5 m-0">Hero</h2>
        <div class="field"><label class="field__label" for="h-t">Headline *</label><input class="input" id="h-t" name="heroTitle" required maxlength="48" value="${e(h.heroTitle)}"><small class="field__hint" data-count="heroTitle"></small></div>
        <div class="field"><label class="field__label" for="h-s">Sub-headline *</label><textarea class="textarea" id="h-s" name="heroSubtitle" rows="3" required maxlength="160">${e(h.heroSubtitle)}</textarea><small class="field__hint" data-count="heroSubtitle"></small></div>
        <h3 class="h6 m-0 mt-2">Hero slides</h3>
        <ul class="slide-list">${h.slides.map((s, i) => `<li class="slide-row ${s.hidden ? 'is-off' : ''}"><img src="${img(s.image, 960)}" alt="" width="96" height="54" loading="lazy"><div class="form-grid"><div class="field"><label class="field__label" for="sc-${i}">${e(s.place)}</label><input class="input input--sm" id="sc-${i}" name="cap-${i}" value="${e(s.caption)}" maxlength="40"></div><div class="field"><label class="field__label" for="sp-${i}">From (₹)</label><input class="input input--sm" id="sp-${i}" name="price-${i}" type="number" min="0" step="500" value="${s.priceFrom}"></div></div>${i ? `<label class="switch"><input type="checkbox" name="show-${i}" ${s.hidden ? '' : 'checked'}> <span class="sr-only">Show ${e(s.place)}</span></label>` : `<span class="badge" title="Preloaded for page speed">Lead slide</span>`}</li>`).join('')}</ul>
      </section>
      <section class="card-box stack"><h2 class="h5 m-0">Home sections</h2><p class="text-sm text-muted m-0">Hide a section during a sale or while its content is refreshed.</p>
        <ul class="toggle-list">${SECTIONS.map(([k, l]) => `<li><span>${e(l)}</span><label class="switch"><input type="checkbox" name="sec-${k}" ${hidden.includes(k) ? '' : 'checked'}> <span class="sr-only">Show ${e(l)}</span></label></li>`).join('')}</ul>
        <div class="hero-prev" aria-hidden="true"><img src="${img(h.slides[0].image, 960)}" alt=""><div><strong data-prev-t>${e(h.heroTitle)}</strong><span data-prev-s>${e(h.heroSubtitle)}</span></div></div>
      </section>
      <div class="editor-foot span-all"><button class="btn btn--ghost" type="button" data-reset-part="home">${I('rotate-ccw')} Restore default</button><button class="btn btn--accent" type="submit">${I('upload')} Publish home page</button></div></form>`;
    const f = $('[data-home]');
    const counts = () => ['heroTitle', 'heroSubtitle'].forEach((n) => { $(`[data-count="${n}"]`).textContent = `${f[n].value.length}/${f[n].maxLength} characters`; });
    counts();
    f.addEventListener('input', () => { counts(); $('[data-prev-t]').textContent = f.heroTitle.value; $('[data-prev-s]').textContent = f.heroSubtitle.value; });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!f.heroTitle.value.trim() || !f.heroSubtitle.value.trim()) { ui.toast('Headline and sub-headline are required.', { type: 'error' }); (f.heroTitle.value.trim() ? f.heroSubtitle : f.heroTitle).focus(); return; }
      const slides = h.slides.map((s, i) => ({ ...s, caption: f[`cap-${i}`].value.trim() || s.caption, priceFrom: +f[`price-${i}`].value || s.priceFrom, hidden: i ? !f[`show-${i}`].checked : false }));
      publish('home', { heroTitle: f.heroTitle.value.trim(), heroSubtitle: f.heroSubtitle.value.trim(), slides, sectionsHidden: SECTIONS.map(([k]) => k).filter((k) => !f[`sec-${k}`].checked) }, 'Home page');
      renderHome();
    });
  }

  /* ---------------- Offers ---------------- */
  let offers;
  function renderOffers() {
    offers = offers || structuredClone(home().offers || []);
    $('[data-p="offers"]').innerHTML = `<div class="stack"><div class="offer-edit-grid">${offers.map((o, i) => `<article class="offer-edit ${o.hidden ? 'is-off' : ''}" data-i="${i}"><img src="${img(o.image)}" alt="" width="400" height="300" loading="lazy">
        <div class="offer-edit__body"><div class="cluster" style="justify-content:space-between"><strong>${e(o.title)}</strong>${o.hidden ? '<span class="badge">Hidden</span>' : o.endsOffset < 0 ? '<span class="badge badge--danger">Expired</span>' : `<span class="badge badge--success">Live · ${o.endsOffset} days left</span>`}</div>
        <p class="text-sm text-muted m-0">${e(o.text)}</p><p class="text-sm m-0"><code>${e(o.code)}</code> · ${e(o.discount)} · ends ${fmt.date(o.endsOffset)}</p>
        <div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-oedit="${i}">${I('pencil')} Edit</button><button class="btn btn--ghost btn--sm" type="button" data-ohide="${i}">${I(o.hidden ? 'eye' : 'eye-off')} ${o.hidden ? 'Show' : 'Hide'}</button><button class="icon-btn" type="button" data-omove="${i}" data-d="-1" aria-label="Move earlier" ${i ? '' : 'disabled'}>${I('arrow-up')}</button><button class="icon-btn" type="button" data-omove="${i}" data-d="1" aria-label="Move later" ${i < offers.length - 1 ? '' : 'disabled'}>${I('arrow-down')}</button><button class="icon-btn" type="button" data-odel="${i}" aria-label="Delete offer">${I('trash-2')}</button></div></div></article>`).join('')}
      <button class="offer-add" type="button" data-oadd>${I('plus', 'icon--lg')}<span>Add offer</span></button></div>
      <div class="editor-foot"><button class="btn btn--ghost" type="button" data-oreset>${I('rotate-ccw')} Restore default</button><button class="btn btn--accent" type="button" data-opub>${I('upload')} Publish offers</button></div></div>`;
  }
  function offerForm(i) {
    const o = i == null ? { title: '', text: '', code: '', discount: '', image: IMAGES[3], href: 'b2c/packages.html', endsOffset: 14 } : offers[i];
    const dr = crm.drawer('offer-drawer', i == null ? 'New offer' : 'Edit offer', `<div class="field"><label class="field__label" for="of-t">Title *</label><input class="input" id="of-t" name="title" required maxlength="40" value="${e(o.title)}"></div>
      <div class="field"><label class="field__label" for="of-x">Text *</label><textarea class="textarea" id="of-x" name="text" rows="2" required maxlength="120">${e(o.text)}</textarea></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="of-d">Badge *</label><input class="input" id="of-d" name="discount" required placeholder="₹5,000 off" value="${e(o.discount)}"></div><div class="field"><label class="field__label" for="of-c">Coupon code *</label><input class="input" id="of-c" name="code" required pattern="[A-Z0-9]{4,12}" data-msg="4–12 capital letters or digits." value="${e(o.code)}"></div></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="of-e">Ends on *</label><input class="input" id="of-e" name="ends" type="date" required min="${dateVal(0)}" value="${dateVal(Math.max(0, o.endsOffset))}"></div><div class="field"><label class="field__label" for="of-h">Links to *</label><select class="select" id="of-h" name="href">${crm.opts([['b2c/packages.html', 'All packages'], ['b2c/packages.html?destination=thailand', 'Thailand packages'], ['b2c/packages.html?destination=europe', 'Europe packages'], ['b2c/packages.html?destination=turkey', 'Turkey packages'], ['b2c/packages.html?destination=bali', 'Bali packages'], ['b2c/packages.html?destination=maldives', 'Maldives packages'], ['b2c/packages.html?tag=FD', 'Fixed departures']], o.href)}</select></div></div>
      <fieldset class="field"><legend class="field__label">Image</legend><div class="media-pick media-pick--sm">${IMAGES.map((p) => `<label><input type="radio" name="image" value="${p}" ${p === o.image ? 'checked' : ''}><img src="${img(p)}" alt="${e(p.split('/').pop().replace(/-/g, ' '))}" width="120" height="90" loading="lazy"></label>`).join('')}</div></fieldset>`, i == null ? 'Add offer' : 'Save offer');
    dr.querySelector('form').addEventListener('tcv:submit', ({ detail: { data } }) => {
      const rec = { ...o, id: o.id || `OF-${Date.now().toString(36).slice(-4).toUpperCase()}`, title: data.title.trim(), text: data.text.trim(), discount: data.discount.trim(), code: data.code.trim().toUpperCase(), href: data.href, image: data.image, endsOffset: offOf(data.ends) };
      if (i == null) offers.push(rec); else offers[i] = rec;
      ui.closeDrawer(dr); renderOffers(); ui.toast('Offer saved as draft — press Publish offers to go live.', { type: 'info' });
    });
  }

  /* ---------------- Promo lightbox ---------------- */
  function renderPromo() {
    const p = promo();
    const startOff = p.startsOffset ?? 0;
    $('[data-p="promo"]').innerHTML = `<form class="editor-grid" data-promo-form novalidate>
      <section class="card-box stack"><div class="cluster" style="justify-content:space-between"><h2 class="h5 m-0">Lightbox</h2><label class="switch"><input type="checkbox" name="enabled" ${p.enabled ? 'checked' : ''}> Show on website</label></div>
        <div class="form-grid"><div class="field"><label class="field__label" for="pl-b">Badge</label><input class="input" id="pl-b" name="badge" maxlength="20" value="${e(p.badge || '')}"></div><div class="field"><label class="field__label" for="pl-c">Coupon code</label><input class="input" id="pl-c" name="code" pattern="[A-Z0-9]{4,12}" data-msg="4–12 capital letters or digits." value="${e(p.code || '')}"></div></div>
        <div class="field"><label class="field__label" for="pl-t">Title *</label><input class="input" id="pl-t" name="title" required maxlength="40" value="${e(p.title)}"></div>
        <div class="field"><label class="field__label" for="pl-x">Message *</label><textarea class="textarea" id="pl-x" name="text" rows="3" required maxlength="140">${e(p.text)}</textarea></div>
        <div class="form-grid"><div class="field"><label class="field__label" for="pl-l">Button label *</label><input class="input" id="pl-l" name="ctaLabel" required value="${e(p.cta.label)}"></div><div class="field"><label class="field__label" for="pl-h">Button link *</label><select class="select" id="pl-h" name="ctaHref">${crm.opts([['b2c/packages.html?destination=europe', 'Europe packages'], ['b2c/packages.html?tag=FD', 'Fixed departures'], ['b2c/packages.html?tag=HONEYMOON', 'Honeymoon packages'], ['b2c/build-your-trip.html', 'Build your trip'], ['b2c/enquiry.html', 'Enquiry form']], p.cta.href)}</select></div></div>
        <fieldset class="field"><legend class="field__label">Image</legend><div class="media-pick media-pick--sm">${IMAGES.map((x) => `<label><input type="radio" name="image" value="${x}" ${x === p.image ? 'checked' : ''}><img src="${img(x)}" alt="${e(x.split('/').pop().replace(/-/g, ' '))}" width="120" height="90" loading="lazy"></label>`).join('')}</div></fieldset>
      </section>
      <section class="card-box stack"><h2 class="h5 m-0">When & where</h2>
        <div class="form-grid"><div class="field"><label class="field__label" for="pl-s">Starts *</label><input class="input" id="pl-s" name="starts" type="date" required value="${dateVal(startOff)}"></div><div class="field"><label class="field__label" for="pl-e">Ends *</label><input class="input" id="pl-e" name="ends" type="date" required value="${dateVal(p.endsOffset ?? 30)}"></div></div>
        <fieldset class="field"><legend class="field__label">Show on pages *</legend><div class="chip-radio">${PAGES.map(([k, l]) => `<label><input type="checkbox" name="pg" value="${k}" ${(p.pages || []).includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
        <div class="form-grid"><div class="field"><label class="field__label" for="pl-f">Frequency</label><select class="select" id="pl-f" name="frequency">${crm.opts([['once-per-session', 'Once per visit'], ['once', 'Once ever per visitor'], ['always', 'Every page view']], p.frequency)}</select></div><div class="field"><label class="field__label" for="pl-d">Delay (seconds)</label><input class="input" id="pl-d" name="delay" type="number" min="0" max="30" value="${Math.round((p.delayMs || 2500) / 1000)}"></div></div>
        <h3 class="h6 m-0">Preview</h3><div class="promo-prev" data-prev></div>
      </section>
      <div class="editor-foot span-all"><button class="btn btn--ghost" type="button" data-reset-part="promoLightbox">${I('rotate-ccw')} Restore default</button><a class="btn btn--outline" href="../b2c/index.html?promo" target="_blank" rel="noopener">${I('external-link')} Test on website</a><button class="btn btn--accent" type="submit">${I('upload')} Publish lightbox</button></div></form>`;
    const f = $('[data-promo-form]');
    const prev = () => { const d = new FormData(f); $('[data-prev]').innerHTML = `<div class="promo-prev__card ${f.enabled.checked ? '' : 'is-off'}"><img src="${img(d.get('image'))}" alt=""><div><span class="badge badge--gold">${e(d.get('badge') || 'Special offer')}</span><strong>${e(d.get('title'))}</strong><p>${e(d.get('text'))}</p>${d.get('code') ? `<code>${e(d.get('code'))}</code>` : ''}<span class="btn btn--accent btn--sm">${e(d.get('ctaLabel'))}</span></div></div>${f.enabled.checked ? '' : '<p class="text-sm text-muted m-0">Switched off — visitors won’t see it.</p>'}`; };
    prev();
    f.addEventListener('input', prev); f.addEventListener('change', prev);
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = new FormData(f), pages = d.getAll('pg');
      const s = offOf(d.get('starts')), en = offOf(d.get('ends'));
      if (!d.get('title').trim() || !d.get('text').trim() || !d.get('ctaLabel').trim()) { ui.toast('Title, message and button label are required.', { type: 'error' }); return; }
      if (en < s) { ui.toast('End date must be after the start date.', { type: 'error' }); f.ends.focus(); return; }
      if (en < 0) { ui.toast('End date is in the past.', { type: 'error' }); f.ends.focus(); return; }
      if (!pages.length) { ui.toast('Choose at least one page.', { type: 'error' }); return; }
      if (d.get('code') && !/^[A-Z0-9]{4,12}$/.test(d.get('code'))) { ui.toast('Coupon: 4–12 capital letters or digits.', { type: 'error' }); return; }
      publish('promoLightbox', { enabled: f.enabled.checked && s <= 0, scheduled: s > 0, title: d.get('title').trim(), text: d.get('text').trim(), badge: d.get('badge').trim(), code: d.get('code').trim(), cta: { label: d.get('ctaLabel').trim(), href: d.get('ctaHref') }, image: d.get('image'), pages, frequency: d.get('frequency'), delayMs: (+d.get('delay') || 0) * 1000, startsOffset: s, endsOffset: en }, s > 0 ? `Promo lightbox (scheduled from ${fmt.date(s)})` : 'Promo lightbox');
      store.remove('promo_dismissed_forever'); store.remove('promo_seen_once'); sessionStorage.removeItem('tcv_promo_seen');
    });
  }

  /* ---------------- Static pages ---------------- */
  let slug = 'about';
  const PAGE_FALLBACK = {
    about: { title: 'About us', html: '<h2>Crafted journeys since day one</h2><p>24 Carat Vacations designs premium holidays across India and the world with transparent pricing, day-wise itineraries and on-trip support.</p><h3>What we stand for</h3><ul><li>Trust — clear inclusions and GST invoices</li><li>Craft — itineraries that breathe</li><li>Care — 24×7 WhatsApp desk while you travel</li></ul>' },
    terms: { title: 'Terms of use', html: '<h2>Terms of use</h2><p>By using 24caratvacations.com you agree to book through authorised channels, provide accurate traveller details, and accept our cancellation and payment policies.</p><h3>Bookings</h3><p>A booking is confirmed only after payment is received and suppliers acknowledge allotment. Demo content only.</p>' },
    privacy: { title: 'Privacy policy', html: '<h2>Privacy policy</h2><p>We collect name, contact and travel details to fulfil bookings. Data is stored securely and shared only with suppliers needed to deliver your trip.</p><h3>Your rights</h3><p>Request a copy or correction of your data at hello@24caratvacations.com.</p>' },
    cancellation: { title: 'Cancellation policy', html: '<h2>Cancellation policy</h2><p>Cancellations are treated as requests until Operations confirm. Refunds (wallet or source) follow the package policy and supplier rules.</p><ul><li>30+ days before travel — typically low fee</li><li>15–29 days — partial retention</li><li>Under 14 days — higher retention / non-refundable components</li></ul>' },
  };
  const getBody = async (s) => {
    const o = ov().pages?.[s];
    if (o?.html) return { title: o.title, html: o.html };
    try {
      const res = await fetch(`../b2c/${s}.html`);
      if (!res.ok) throw new Error('fetch failed');
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const html = doc.querySelector('main .prose')?.innerHTML || doc.querySelector('main .about-body, main article')?.innerHTML || '';
      if (!html.trim()) throw new Error('empty');
      return { title: doc.querySelector('main h1')?.textContent.trim() || PAGE_FALLBACK[s]?.title, html };
    } catch {
      const fb = PAGE_FALLBACK[s] || { title: STATIC.find(([k]) => k === s)?.[1] || s, html: '<p>Edit this page and publish — content will appear on the website.</p>' };
      return { ...fb, offline: true };
    }
  };
  async function renderPages() {
    const cur = await getBody(slug);
    const o = ov().pages?.[slug] || {};
    const revs = (store.get('content_revisions') || []).filter((r) => r.slug === slug).slice(0, 5);
    $('[data-p="pages"]').innerHTML = `<div class="pages-ed">
      <nav class="pages-ed__nav" aria-label="Static pages">${STATIC.map(([k, l]) => `<button class="pages-ed__link ${k === slug ? 'is-active' : ''}" type="button" data-slug="${k}" ${k === slug ? 'aria-current="page"' : ''}>${I('file-text')} ${l}${ov().pages?.[k] ? ' <span class="badge badge--info">Edited</span>' : ''}</button>`).join('')}<a class="pages-ed__link" href="../b2c/faq.html" target="_blank" rel="noopener">${I('external-link')} FAQ (view)</a></nav>
      <form class="card-box stack" data-page-form novalidate>
        <div class="field"><label class="field__label" for="pg-t">Page title *</label><input class="input" id="pg-t" name="title" required value="${e(cur.title || '')}"></div>
        <div class="rte"><div class="rte__bar" role="toolbar" aria-label="Formatting">${[['bold', 'bold', 'Bold'], ['italic', 'italic', 'Italic'], ['h2', 'heading-2', 'Heading'], ['h3', 'heading-3', 'Sub-heading'], ['ul', 'list', 'Bulleted list'], ['ol', 'list-ordered', 'Numbered list'], ['link', 'link', 'Link'], ['undo', 'undo-2', 'Undo']].map(([c, ic, l]) => `<button class="icon-btn icon-btn--sm" type="button" data-cmd="${c}" aria-label="${l}" title="${l}">${I(ic)}</button>`).join('')}</div>
          <div class="rte__area prose" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Page content" data-rte>${cur.html || '<h2>Start writing</h2><p>Open this editor from a static server to load the current page text.</p>'}</div></div>
        <details class="seo-box"><summary>${I('search')} SEO</summary><div class="stack mt-3"><div class="field"><label class="field__label" for="pg-st">Search title</label><input class="input" id="pg-st" name="seoTitle" maxlength="60" value="${e(o.seoTitle || `${cur.title || ''} · 24 Carat Vacations`)}"></div><div class="field"><label class="field__label" for="pg-sd">Meta description</label><textarea class="textarea" id="pg-sd" name="seoDesc" rows="2" maxlength="160">${e(o.seoDesc || '')}</textarea></div></div></details>
        <div class="cluster" style="justify-content:space-between"><span class="text-sm text-muted" data-words></span><div class="cluster"><button class="btn btn--ghost" type="button" data-page-reset ${ov().pages?.[slug] ? '' : 'disabled'}>${I('rotate-ccw')} Restore original</button><a class="btn btn--outline" href="../b2c/${slug}.html" target="_blank" rel="noopener">${I('external-link')} View page</a><button class="btn btn--accent" type="submit">${I('upload')} Publish page</button></div></div>
        ${revs.length ? `<div><h3 class="h6">Revision history</h3><ul class="mini-list">${revs.map((r) => `<li><div><strong>${e(r.title)}</strong><small class="text-muted">${fmt.ago(r.at)} · ${e(crm.who(r.by))}</small></div><div class="mini-list__end"><button class="link text-sm" type="button" data-rev="${r.id}">Restore</button></div></li>`).join('')}</ul></div>` : ''}
      </form></div>`;
    const area = $('[data-rte]');
    const words = () => { $('[data-words]').textContent = `${area.innerText.trim().split(/\s+/).filter(Boolean).length} words`; };
    words(); area.addEventListener('input', words);
  }
  const cmd = (c) => {
    const area = $('[data-rte]'); area.focus();
    if (c === 'bold' || c === 'italic' || c === 'undo') document.execCommand(c);
    else if (c === 'h2' || c === 'h3') document.execCommand('formatBlock', false, c);
    else if (c === 'ul') document.execCommand('insertUnorderedList');
    else if (c === 'ol') document.execCommand('insertOrderedList');
    else if (c === 'link') {
      const sel = window.getSelection(); const range = sel.rangeCount ? sel.getRangeAt(0) : null;
      if (!range || range.collapsed) { ui.toast('Select some text first, then add the link.', { type: 'info' }); return; }
      const m = ui.modal({ title: 'Add link', body: `<form class="stack" data-lk novalidate><div class="field"><label class="field__label" for="lk-u">Address *</label><input class="input" id="lk-u" name="u" placeholder="https:// or b2c/contact.html" required></div><button class="btn btn--accent btn--block" type="submit">Add link</button></form>` });
      m.querySelector('[data-lk]').addEventListener('submit', (ev) => { ev.preventDefault(); const u = ev.target.u.value.trim(); if (!/^(https?:\/\/|b2c\/|\/|mailto:|tel:)/.test(u)) { ui.toast('Use a full https:// address or a site path.', { type: 'error' }); return; } ui.closeModal(m); sel.removeAllRanges(); sel.addRange(range); document.execCommand('createLink', false, u); });
    }
  };
  const clean = (html) => { const d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('script,style,iframe,object,embed,form').forEach((n) => n.remove()); d.querySelectorAll('img').forEach((n) => { if (!/^(https:\/\/|\.\.\/assets\/)/.test(n.getAttribute('src') || '')) n.remove(); }); d.querySelectorAll('*').forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name) || (a.name === 'href' && /^\s*javascript:/i.test(a.value)) || a.name === 'style') n.removeAttribute(a.name); })); return d.innerHTML; };

  /* ---------------- events ---------------- */
  const main = $('main');
  main.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.resetPart) { if (await resetPart(d.resetPart, d.resetPart === 'home' ? 'home page' : 'promo lightbox')) (d.resetPart === 'home' ? renderHome : renderPromo)(); }
    else if (d.oedit) offerForm(+d.oedit);
    else if (d.oadd !== undefined) offerForm(null);
    else if (d.ohide) { offers[+d.ohide].hidden = !offers[+d.ohide].hidden; renderOffers(); }
    else if (d.omove) { const i = +d.omove, j = i + +d.d; [offers[i], offers[j]] = [offers[j], offers[i]]; renderOffers(); }
    else if (d.odel) { if (await ui.confirm({ title: `Delete “${offers[+d.odel].title}”?`, message: 'It disappears from the website when you publish.', confirmText: 'Delete', danger: true })) { offers.splice(+d.odel, 1); renderOffers(); } }
    else if (d.opub !== undefined) { if (!offers.some((o) => !o.hidden)) { ui.toast('Keep at least one offer visible, or hide the whole “Seasonal offers” section in Home page.', { type: 'warning' }); return; } publish('home', { offers }, 'Offers'); renderOffers(); }
    else if (d.oreset !== undefined) { if (await resetPart('home', 'home page & offers')) { offers = null; renderOffers(); renderHome(); } }
    else if (d.slug) { slug = d.slug; renderPages(); }
    else if (d.cmd) cmd(d.cmd);
    else if (d.pageReset !== undefined) { if (await ui.confirm({ title: 'Restore original page?', message: 'The published edit is removed; the page returns to its original text.', confirmText: 'Restore', danger: true })) { const o = ov(); delete o.pages[slug]; store.set('content_overrides', o); crm.audit('Restored default', 'Website', slug, ''); status(); renderPages(); ui.toast('Original page restored.'); } }
    else if (d.rev) { const r = (store.get('content_revisions') || []).find((x) => x.id === d.rev); $('[data-rte]').innerHTML = r.html; $('[data-page-form]').title.value = r.title; ui.toast('Revision loaded into the editor — publish to make it live.', { type: 'info' }); }
  });
  main.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-page-form]')) return;
    ev.preventDefault();
    const f = ev.target, html = clean($('[data-rte]').innerHTML), title = f.title.value.trim();
    if (!title) { ui.toast('Page title is required.', { type: 'error' }); f.title.focus(); return; }
    if ($('[data-rte]').innerText.trim().length < 40) { ui.toast('The page needs at least a short paragraph.', { type: 'error' }); return; }
    const prev = ov().pages?.[slug];
    if (prev) store.push('content_revisions', { id: 'RV-' + Date.now().toString(36), slug, title: prev.title, html: prev.html, at: prev.at || new Date().toISOString(), by: prev.by || me.id });
    publish('pages', { [slug]: { title, html, seoTitle: f.seoTitle.value.trim(), seoDesc: f.seoDesc.value.trim(), at: new Date().toISOString(), by: me.id } }, STATIC.find(([k]) => k === slug)[1]);
    renderPages();
  });
  status(); renderHome(); renderOffers(); renderPromo(); renderPages();
  const tab = new URLSearchParams(location.search).get('tab');
  if (tab) $(`[data-tab="${tab}"]`)?.click();
});
