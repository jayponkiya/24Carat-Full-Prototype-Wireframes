/**
 * Package editor (?id=PKG-xxxx or new) — 7 tabs: Basic · Itinerary (add / reorder / remove days) · Inclusions & policies ·
 * Departures (fixed dates + seats) · Pricing (season × price level) · Vehicles · Publish (checklist + preview + SEO).
 * Edits are saved to the catalogue and show on the B2C site immediately once published.
 * API: GET/PUT /api/v1/admin/packages/:id · POST /api/v1/admin/packages · POST /api/v1/admin/packages/:id/publish
 */
TCV.ready(async ({ fmt, crm, api, ui, motion }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  const [pkgs, dests, tags, vehicles, { data: pricing }] = await Promise.all(['packages', 'destinations', 'tags', 'vehicles'].map(crm.list).concat(api.get('pricing', {}, { delay: false })));
  const src = id ? pkgs.find((p) => p.id === id) : null;
  if (id && !src) { root.innerHTML = `<div class="card-box empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Package ${e(id)} not found</p><a class="btn btn--accent" href="packages.html">Back to packages</a></div>`; return; }
  const blank = { id: null, title: '', slug: '', destinationId: '', destination: '', type: 'international', tags: [], nights: 4, days: 5, cities: [], priceFrom: 0, originalPrice: 0, b2bPrice: 0, partnerPrice: 0, currency: 'INR', priceBasis: 'per person, twin sharing', rating: 0, reviewCount: 0, image: '', gallery: [], highlights: [], itinerary: [], inclusions: [], exclusions: [], policies: { cancellation: [{ window: '45+ days before departure', charge: '10% of package cost' }, { window: '30–44 days', charge: '25%' }, { window: '15–29 days', charge: '50%' }, { window: '0–14 days', charge: '100% (no refund)' }], payment: '25% advance to confirm, balance 21 days before departure.', notes: [] }, seasons: [], departures: [], vehicleOptions: ['SIC coach (shared)'], status: 'draft', featured: false, seo: {} };
  const P = structuredClone(src || blank);
  P.seo = P.seo || {};
  P.policies = P.policies || blank.policies;
  let dirty = false;
  const IMAGES = [...new Set([...pkgs.flatMap((p) => [p.image, ...(p.gallery || [])]), ...dests.map((d) => d.image)].filter(Boolean))];
  const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const mark = (on = true) => { dirty = on; $('[data-save-state]').innerHTML = on ? `<span class="badge badge--warning badge--dot">Unsaved changes</span>` : `<span class="badge badge--success badge--dot">Saved ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>`; };
  window.addEventListener('beforeunload', (ev) => { if (dirty) { ev.preventDefault(); ev.returnValue = ''; } });

  const TABS = [['basic', 'Basic', 'file-text'], ['itinerary', 'Itinerary', 'route'], ['inclusions', 'Inclusions & policies', 'list-checks'], ['departures', 'Departures', 'calendar-range'], ['pricing', 'Pricing', 'indian-rupee'], ['vehicles', 'Vehicles', 'car'], ['publish', 'Publish', 'rocket']];
  const field = (id2, label, input, hint = '') => `<div class="field"><label class="field__label" for="${id2}">${label}</label>${input}${hint ? `<small class="field__hint">${hint}</small>` : ''}</div>`;
  const lines = (arr) => e((arr || []).join('\n'));

  function header() {
    $('[data-h1]').textContent = P.title || 'New package';
    document.title = `${P.title || 'New package'} · Package editor · CRM`;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${P.id || 'New'}</span>`;
    const pv = $('[data-preview]');
    pv.href = P.slug ? `../b2c/package.html?id=${P.slug}` : '../b2c/packages.html';
    pv.hidden = !P.id;
    if ($('[data-publish]').disabled) return;
    $('[data-publish]').innerHTML = P.status === 'published' ? `${I('rocket')} Update live` : `${I('rocket')} Publish`;
  }

  function shell() {
    root.innerHTML = `<div class="editor__tabs tabs" data-tabs><div class="tabs__list" role="tablist" aria-label="Package editor sections">${TABS.map(([k, l, ic], i) => `<button class="tabs__tab" role="tab" id="et-${k}" aria-controls="ep-${k}" aria-selected="${i === 0}" data-tab="${k}">${I(ic)} ${l}<span class="tab-dot" data-dot="${k}" hidden></span></button>`).join('')}</div>
      ${TABS.map(([k], i) => `<div class="tabs__panel" role="tabpanel" id="ep-${k}" aria-labelledby="et-${k}" ${i ? 'hidden' : ''} data-panel="${k}"></div>`).join('')}</div>`;
    ui.bind(root);
    $('[data-tabs]').addEventListener('tcv:tab', (ev) => { draw(ev.detail.tab); history.replaceState(null, '', `?${P.id ? 'id=' + P.id + '&' : ''}tab=${ev.detail.tab}`); });
    TABS.forEach(([k]) => draw(k));
  }

  const R = {
    basic: () => `<div class="card-box"><div class="form-grid">
      <div class="span-all">${field('b-title', 'Package title *', `<input class="input" id="b-title" data-k="title" required value="${e(P.title)}" placeholder="e.g. Bali Bliss Honeymoon">`)}</div>
      ${field('b-slug', 'URL slug', `<div class="input-group input-group--prefix"><span>/package/</span><input class="input" id="b-slug" data-k="slug" value="${e(P.slug)}" pattern="[a-z0-9-]+"></div>`, 'Lower-case letters, numbers and hyphens.')}
      ${field('b-dest', 'Destination *', `<select class="select" id="b-dest" data-k="destinationId" required><option value="">Select</option>${dests.map((d) => `<option value="${d.id}" ${d.id === P.destinationId ? 'selected' : ''}>${e(d.name)}</option>`).join('')}</select>`)}
      ${field('b-type', 'Type', `<select class="select" id="b-type" data-k="type">${crm.opts([['international', 'International'], ['domestic', 'Domestic']], P.type)}</select>`)}
      ${field('b-n', 'Nights *', `<input class="input" id="b-n" type="number" min="1" max="30" data-k="nights" data-num value="${P.nights}">`, `${P.nights + 1} days — matches ${P.itinerary.length} itinerary day${P.itinerary.length === 1 ? '' : 's'}`)}
      ${field('b-cities', 'Cities covered', `<input class="input" id="b-cities" data-k="cities" data-csv value="${e((P.cities || []).join(', '))}" placeholder="Ubud, Kuta, Nusa Penida">`, 'Comma separated')}
      <fieldset class="span-all"><legend class="field__label">Vacation tags</legend><div class="chip-radio">${tags.map((t) => `<label><input type="checkbox" data-tag="${t.code}" ${P.tags.includes(t.code) ? 'checked' : ''}><span>${e(t.name)}</span></label>`).join('')}</div></fieldset>
      <div class="span-all">${field('b-hl', 'Highlights (one per line)', `<textarea class="textarea" id="b-hl" rows="4" data-k="highlights" data-lines>${lines(P.highlights)}</textarea>`)}</div>
      <label class="check span-all"><input type="checkbox" data-k="featured" data-bool ${P.featured ? 'checked' : ''}> Feature on the home page</label></div></div>
      <div class="card-box"><div class="card-box__head"><h2>Images</h2><span class="text-sm text-muted">Pick a hero image and up to 6 gallery photos from the media library</span></div>
      <div class="media-pick">${IMAGES.map((src2) => { const hero = src2 === P.image; const gal = (P.gallery || []).includes(src2); return `<div class="media-pick__item ${hero ? 'is-hero' : ''} ${gal ? 'is-gal' : ''}"><img src="${TCV.paths.url(src2 + '-400.webp')}" width="400" height="300" alt="" loading="lazy"><div class="media-pick__acts"><button type="button" class="btn btn--sm ${hero ? 'btn--accent' : 'btn--glass'}" data-hero="${src2}" aria-pressed="${hero}">${hero ? 'Hero' : 'Set hero'}</button><button type="button" class="btn btn--sm btn--glass" data-gal="${src2}" aria-pressed="${gal}">${gal ? I('check') + ' Gallery' : '+ Gallery'}</button></div></div>`; }).join('')}</div>
      <p class="text-xs text-muted mt-3">${I('upload')} Uploading new photos connects to the media storage in the live build (S3 / Cloudinary). The demo uses the optimised image library.</p></div>`,

    itinerary: () => `<div class="card-box"><div class="card-box__head"><div><h2>Day-by-day itinerary</h2><p class="text-sm text-muted m-0">Drag the handle or use the arrows to reorder. Day numbers update automatically.</p></div><button class="btn btn--accent btn--sm" type="button" data-add-day>${I('plus')} Add day</button></div>
      <ol class="days" data-days>${P.itinerary.map((d, i) => `<li class="day" data-i="${i}"><div class="day__bar"><span class="day__handle" aria-hidden="true">${I('grip-vertical')}</span><strong>Day ${i + 1}</strong><div class="cluster cluster--nowrap"><button class="icon-btn" type="button" data-up="${i}" aria-label="Move day ${i + 1} up" ${i ? '' : 'disabled'}>${I('arrow-up')}</button><button class="icon-btn" type="button" data-down="${i}" aria-label="Move day ${i + 1} down" ${i < P.itinerary.length - 1 ? '' : 'disabled'}>${I('arrow-down')}</button><button class="icon-btn" type="button" data-rm-day="${i}" aria-label="Remove day ${i + 1}">${I('trash-2')}</button></div></div>
        <div class="form-grid"><div class="field span-all"><label class="field__label" for="d-t-${i}">Title</label><input class="input" id="d-t-${i}" data-day="${i}" data-f="title" value="${e(d.title)}"></div><div class="field span-all"><label class="field__label" for="d-d-${i}">Description</label><textarea class="textarea" id="d-d-${i}" rows="2" data-day="${i}" data-f="description">${e(d.description)}</textarea></div><div class="field"><label class="field__label" for="d-m-${i}">Meals</label><select class="select" id="d-m-${i}" data-day="${i}" data-f="meals">${crm.opts(['—', 'Breakfast', 'Breakfast, Dinner', 'Breakfast, Lunch, Dinner', 'Dinner'], d.meals || '—')}</select></div></div></li>`).join('') || `<li class="empty"><p>No days yet — add the first day.</p></li>`}</ol></div>`,

    inclusions: () => `<div class="grid grid--2"><div class="card-box">${field('i-in', 'Inclusions (one per line)', `<textarea class="textarea" id="i-in" rows="9" data-k="inclusions" data-lines>${lines(P.inclusions)}</textarea>`)}</div><div class="card-box">${field('i-ex', 'Exclusions (one per line)', `<textarea class="textarea" id="i-ex" rows="9" data-k="exclusions" data-lines>${lines(P.exclusions)}</textarea>`)}</div></div>
      <div class="card-box"><div class="card-box__head"><h2>Cancellation policy</h2><button class="btn btn--ghost btn--sm" type="button" data-add-pol>${I('plus')} Add slab</button></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Window</th><th>Charge</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>${P.policies.cancellation.map((c, i) => `<tr><td><label class="sr-only" for="pw-${i}">Window</label><input class="input" id="pw-${i}" data-pol="${i}" data-f="window" value="${e(c.window)}"></td><td><label class="sr-only" for="pc-${i}">Charge</label><input class="input" id="pc-${i}" data-pol="${i}" data-f="charge" value="${e(c.charge)}"></td><td><button class="icon-btn" type="button" data-rm-pol="${i}" aria-label="Remove slab">${I('trash-2')}</button></td></tr>`).join('')}</tbody></table></div>
      <div class="form-grid mt-4"><div class="span-all">${field('i-pay', 'Payment terms', `<textarea class="textarea" id="i-pay" rows="2" data-pk="payment">${e(P.policies.payment || '')}</textarea>`)}</div><div class="span-all">${field('i-notes', 'Important notes (one per line)', `<textarea class="textarea" id="i-notes" rows="3" data-pk="notes" data-lines>${lines(P.policies.notes)}</textarea>`)}</div></div></div>`,

    departures: () => `<div class="card-box"><div class="card-box__head"><div><h2>Fixed departures</h2><p class="text-sm text-muted m-0">Guaranteed group dates with limited seats. Adding a departure tags the package as Fixed Departure.</p></div><button class="btn btn--accent btn--sm" type="button" data-add-dep>${I('plus')} Add departure</button></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Seats</th><th>Seats left</th><th>Price (₹ pp)</th><th>Status</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>${P.departures.length ? P.departures.map((d, i) => `<tr><td><label class="sr-only" for="dp-d-${i}">Date</label><input class="input" id="dp-d-${i}" data-dep="${i}" data-f="date" data-date="future" value="${fmt.iso(d.dateOffset)}"></td><td><label class="sr-only" for="dp-s-${i}">Seats</label><input class="input input--sm" id="dp-s-${i}" type="number" min="1" data-dep="${i}" data-f="seats" value="${d.seats}"></td><td><label class="sr-only" for="dp-l-${i}">Seats left</label><input class="input input--sm" id="dp-l-${i}" type="number" min="0" data-dep="${i}" data-f="seatsLeft" value="${d.seatsLeft}"><div class="progress mt-2"><div class="progress__bar" style="width:${Math.round((1 - d.seatsLeft / d.seats) * 100)}%"></div></div></td><td><label class="sr-only" for="dp-p-${i}">Price</label><input class="input" id="dp-p-${i}" type="number" min="0" step="500" data-dep="${i}" data-f="price" value="${d.price}"></td><td>${d.seatsLeft === 0 ? '<span class="badge badge--danger">Sold out</span>' : d.seatsLeft <= 6 ? '<span class="badge badge--warning">Filling fast</span>' : '<span class="badge badge--success">Available</span>'}</td><td><button class="icon-btn" type="button" data-rm-dep="${i}" aria-label="Remove departure">${I('trash-2')}</button></td></tr>`).join('') : `<tr><td colspan="6"><div class="empty"><p>No fixed departures — this package is sold on any date.</p></div></td></tr>`}</tbody></table></div></div>`,

    pricing: () => {
      const levels = pricing.groups;
      const base = +P.priceFrom || 0;
      const net = Math.round(base / 1.18);
      const ss = [{ name: 'Standard', mult: 1 }, ...(P.seasons || []).map((s) => ({ name: s.name, mult: s.multiplier }))];
      const price = (g, m) => (g.id === 'PG-2' && P.b2bPrice && m === 1 ? P.b2bPrice : g.id === 'PG-4' && P.partnerPrice && m === 1 ? P.partnerPrice : Math.round((net * (1 + g.markupPct / 100) * m) / 100) * 100);
      return `<div class="card-box"><div class="form-grid">${field('p-base', 'B2C price from (₹ per person) *', `<input class="input" id="p-base" type="number" min="0" step="500" data-k="priceFrom" data-num value="${P.priceFrom}">`, `Net cost ≈ ${fmt.inr(net)} at 18% retail markup`)}${field('p-mrp', 'Strike-through price (₹)', `<input class="input" id="p-mrp" type="number" min="0" step="500" data-k="originalPrice" data-num value="${P.originalPrice || ''}">`, P.originalPrice > P.priceFrom ? `Shows “Save ${fmt.inr(P.originalPrice - P.priceFrom)}”` : 'Optional')}${field('p-agent', 'Agent price override (₹)', `<input class="input" id="p-agent" type="number" min="0" step="100" data-k="b2bPrice" data-num value="${P.b2bPrice || ''}">`, 'Blank = calculated from Agent – Gold markup')}${field('p-part', 'Partner price override (₹)', `<input class="input" id="p-part" type="number" min="0" step="100" data-k="partnerPrice" data-num value="${P.partnerPrice || ''}">`)}</div>${P.b2bPrice && P.b2bPrice < net ? `<p class="alert alert--danger mt-4">${I('triangle-alert')} Agent price is below net cost (${fmt.inr(net)}) — you would sell at a loss.</p>` : ''}</div>
      <div class="card-box"><div class="card-box__head"><div><h2>Season × price level</h2><p class="text-sm text-muted m-0">Prices per person, rounded to ₹100. Markups come from <a class="link" href="pricing.html">Pricing groups</a>.</p></div></div>
        <div class="table-wrap"><table class="table price-matrix"><thead><tr><th>Season</th>${levels.map((g) => `<th class="cell-num">${e(g.name)}<br><small>+${g.markupPct}%</small></th>`).join('')}</tr></thead><tbody>${ss.map((s) => `<tr><th scope="row">${e(s.name)} <small class="text-muted">×${s.mult}</small></th>${levels.map((g) => `<td class="cell-num">${base ? fmt.inr(price(g, s.mult)) : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
      <div class="card-box"><div class="card-box__head"><h2>Package seasons</h2><button class="btn btn--ghost btn--sm" type="button" data-add-season>${I('plus')} Add season</button></div>
        ${(P.seasons || []).map((s, i) => `<div class="season-row"><div class="field"><label class="field__label" for="ps-n-${i}">Name</label><input class="input" id="ps-n-${i}" data-sea="${i}" data-f="name" value="${e(s.name)}"></div><div class="field"><label class="field__label" for="ps-m-${i}">Multiplier</label><input class="input" id="ps-m-${i}" type="number" step="0.01" min="0.5" max="2" data-sea="${i}" data-f="multiplier" value="${s.multiplier}"></div><fieldset class="field"><legend class="field__label">Months</legend><div class="month-picks">${['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].map((m, mi) => `<label title="${new Date(2027, mi, 1).toLocaleDateString('en-IN', { month: 'long' })}"><input type="checkbox" data-sea="${i}" data-month="${mi + 1}" ${(s.months || []).includes(mi + 1) ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div></fieldset><button class="icon-btn" type="button" data-rm-season="${i}" aria-label="Remove season">${I('trash-2')}</button></div>`).join('') || '<p class="text-sm text-muted m-0">No package-specific seasons — global seasonal rules still apply.</p>'}
        ${(() => { const used = {}; let clash = ''; (P.seasons || []).forEach((s) => (s.months || []).forEach((m) => { if (used[m]) clash = `${new Date(2027, m - 1, 1).toLocaleDateString('en-IN', { month: 'long' })} is in both “${used[m]}” and “${s.name}”.`; used[m] = s.name; })); return clash ? `<p class="alert alert--danger mt-4" role="alert">${I('triangle-alert')} Overlapping seasons: ${e(clash)} Each month can belong to one season only.</p>` : ''; })()}</div>`;
    },

    vehicles: () => `<div class="card-box"><div class="card-box__head"><div><h2>Transfer options</h2><p class="text-sm text-muted m-0">Choose what customers can pick at booking. Surcharge is per person on top of the package price.</p></div></div>
      <div class="veh-opts"><label class="veh-opt"><input type="checkbox" data-sic ${P.vehicleOptions.some((v) => /SIC/.test(v)) ? 'checked' : ''}><span class="veh-opt__img veh-opt__img--icon">${I('bus', 'icon--lg')}</span><span><strong>SIC coach (shared)</strong><small>Included in base price</small></span></label>
      ${vehicles.filter((v) => v.status !== 'Inactive').map((v) => { const on = P.vehicleOptions.find((o) => o.startsWith('Private ' + v.name.toLowerCase()) || o.includes(v.name)); const sur = on ? +(on.match(/₹([\d,]+)/)?.[1] || '0').replace(/,/g, '') : Math.round((v.ratePerDay * (P.days || 5)) / 2 / 500) * 500; return `<label class="veh-opt"><input type="checkbox" data-veh="${v.id}" ${on ? 'checked' : ''}><img class="veh-opt__img" src="${TCV.paths.url(v.image + '-400.webp')}" width="400" height="250" alt="" loading="lazy"><span><strong>${e(v.name)}</strong><small>${e(v.model)} · ${v.seats} seats</small></span><span class="veh-opt__price"><label class="sr-only" for="vs-${v.id}">Surcharge per person</label><input class="input input--sm" id="vs-${v.id}" type="number" min="0" step="500" data-vsur="${v.id}" value="${sur}"><small>₹ pp</small></span></label>`; }).join('')}</div></div>`,

    publish: () => {
      const checks = [
        ['Title and URL slug', !!P.title && !!P.slug, 'basic'], ['Destination selected', !!P.destinationId, 'basic'], ['Hero image', !!P.image, 'basic'], ['At least 3 gallery images', (P.gallery || []).length >= 3, 'basic'],
        [`Itinerary covers ${P.nights + 1} days`, P.itinerary.length === P.nights + 1, 'itinerary'], ['Inclusions and exclusions', P.inclusions.length > 0 && P.exclusions.length > 0, 'inclusions'], ['Cancellation policy', P.policies.cancellation.length > 0, 'inclusions'],
        ['B2C price set', P.priceFrom > 0, 'pricing'], ['SEO title and description', !!P.seo.title && !!P.seo.description, 'publish'],
      ];
      const ok = checks.filter((c) => c[1]).length;
      return `<div class="grid grid--2"><div class="card-box"><div class="card-box__head"><h2>Publish checklist</h2><span class="badge ${ok === checks.length ? 'badge--success' : 'badge--warning'}">${ok}/${checks.length} complete</span></div>
        <ul class="pub-checks">${checks.map(([l, pass, tab]) => `<li class="${pass ? 'is-ok' : ''}">${I(pass ? 'circle-check' : 'circle')}<span>${l}</span>${pass ? '' : `<button class="link text-sm" type="button" data-goto="${tab}">Fix</button>`}</li>`).join('')}</ul>
        <div class="form-grid mt-5">${field('pb-st', 'Status', `<select class="select" id="pb-st" data-k="status">${crm.opts([['draft', 'Draft — hidden from website'], ['published', 'Published — live'], ['archived', 'Archived']], P.status)}</select>`)}</div>
        <h3 class="h5 mt-5">SEO</h3><div class="stack">${field('pb-seot', 'Meta title', `<input class="input" id="pb-seot" data-seo="title" maxlength="70" value="${e(P.seo.title || '')}" placeholder="${e(P.title ? P.title + ' · ' + P.nights + 'N/' + (P.nights + 1) + 'D | 24 Carat Vacations' : '')}">`, `${(P.seo.title || '').length}/60 recommended`)}${field('pb-seod', 'Meta description', `<textarea class="textarea" id="pb-seod" rows="3" data-seo="description" maxlength="180">${e(P.seo.description || '')}</textarea>`, `${(P.seo.description || '').length}/155 recommended`)}<button class="btn btn--ghost btn--sm" type="button" data-seo-auto>${I('sparkles')} Generate from content</button></div></div>
        <div class="card-box"><div class="card-box__head"><h2>Preview</h2><span class="text-sm text-muted">As shown on the website</span></div>
          <article class="card card--hover pub-preview">${P.image ? `<div class="card__media"><img src="${TCV.paths.url(P.image + '-800.webp')}" width="800" height="600" alt=""></div>` : '<div class="card__media pub-preview__noimg">No hero image</div>'}<div class="card__body"><p class="card__meta">${e(P.destination || 'Destination')} · ${P.nights}N/${P.nights + 1}D</p><h3 class="card__title">${e(P.title || 'Package title')}</h3><p class="text-sm text-muted">${e((P.cities || []).join(' · '))}</p><div class="card__foot"><span class="card__price">${P.originalPrice > P.priceFrom ? `<s class="text-muted text-sm">${fmt.inr(P.originalPrice)}</s> ` : ''}<strong>${fmt.inr(P.priceFrom || 0)}</strong> <small>per person</small></span></div></div></article>
          <div class="serp mt-4" aria-label="Search result preview"><small>24caratvacations.com › package › ${e(P.slug || 'your-package')}</small><strong>${e(P.seo.title || (P.title ? P.title + ' · ' + P.nights + 'N/' + (P.nights + 1) + 'D | 24 Carat Vacations' : 'Meta title'))}</strong><p>${e(P.seo.description || 'Meta description appears here.')}</p></div></div></div>`;
    },
  };
  function draw(k) { const el = $(`[data-panel="${k}"]`); if (!el) return; el.innerHTML = R[k](); ui.bind(el); if (k === 'itinerary' && window.Sortable) Sortable.create($('[data-days]'), { handle: '.day__handle', animation: motion.reduced ? 0 : 150, onEnd: (ev) => { const [m] = P.itinerary.splice(ev.oldIndex, 1); P.itinerary.splice(ev.newIndex, 0, m); renumber(); } }); dots(); }
  const renumber = () => { P.itinerary = P.itinerary.map((d, i) => ({ ...d, day: i + 1 })); mark(); draw('itinerary'); draw('publish'); };
  function dots() { const bad = { basic: !P.title || !P.destinationId || !P.image, itinerary: P.itinerary.length !== P.nights + 1, inclusions: !P.inclusions.length, pricing: !(P.priceFrom > 0), publish: !(P.seo.title && P.seo.description) }; Object.entries(bad).forEach(([k, b]) => { const d = $(`[data-dot="${k}"]`); if (d) d.hidden = !b; }); }

  /* ---------- edits ---------- */
  root.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.dataset.k && !['SELECT'].includes(t.tagName) && t.type !== 'checkbox') {
      const k = t.dataset.k;
      P[k] = t.dataset.num !== undefined ? +t.value || 0 : t.dataset.csv !== undefined ? t.value.split(',').map((x) => x.trim()).filter(Boolean) : t.dataset.lines !== undefined ? t.value.split('\n').map((x) => x.trim()).filter(Boolean) : t.value;
      if (k === 'title' && (!src || !src.slug) && !t.form?.dataset.slugTouched) { P.slug = slugify(P.title); const s = $('#b-slug'); if (s) s.value = P.slug; }
      if (k === 'slug') P.slug = slugify(t.value);
      if (k === 'nights') P.days = P.nights + 1;
      mark(); header(); dots();
    }
    if (t.dataset.day) { P.itinerary[+t.dataset.day][t.dataset.f] = t.value; mark(); }
    if (t.dataset.pol) { P.policies.cancellation[+t.dataset.pol][t.dataset.f] = t.value; mark(); }
    if (t.dataset.pk) { P.policies[t.dataset.pk] = t.dataset.lines !== undefined ? t.value.split('\n').map((x) => x.trim()).filter(Boolean) : t.value; mark(); }
    if (t.dataset.seo) { P.seo[t.dataset.seo] = t.value; mark(); const h = t.closest('.field').querySelector('.field__hint'); if (h) h.textContent = `${t.value.length}/${t.dataset.seo === 'title' ? 60 : 155} recommended`; dots(); }
  });
  root.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.dataset.k && (t.tagName === 'SELECT' || t.type === 'checkbox')) {
      const k = t.dataset.k;
      P[k] = t.dataset.bool !== undefined ? t.checked : t.value;
      if (k === 'destinationId') { const d = dests.find((x) => x.id === t.value); P.destination = d?.name || ''; P.type = d?.type || P.type; const ty = $('#b-type'); if (ty) ty.value = P.type; }
      mark(); header(); dots();
      if (['nights', 'status'].includes(k)) draw('publish');
    }
    if (t.dataset.k === 'nights' || t.dataset.k === 'priceFrom' || t.dataset.k === 'b2bPrice' || t.dataset.k === 'partnerPrice' || t.dataset.k === 'originalPrice') { draw('pricing'); draw('publish'); }
    if (t.dataset.tag) { P.tags = t.checked ? [...new Set([...P.tags, t.dataset.tag])] : P.tags.filter((x) => x !== t.dataset.tag); mark(); }
    if (t.dataset.day && t.tagName === 'SELECT') { P.itinerary[+t.dataset.day].meals = t.value === '—' ? '' : t.value; mark(); }
    if (t.dataset.dep) { const d = P.departures[+t.dataset.dep]; const f = t.dataset.f; if (f === 'date') d.dateOffset = Math.round((new Date(t.value) - fmt.toDate(0)) / 864e5); else d[f] = +t.value; if (d.seatsLeft > d.seats) { d.seatsLeft = d.seats; ui.toast('Seats left can’t exceed total seats.', { type: 'warning' }); } d.status = d.seatsLeft === 0 ? 'sold-out' : 'available'; mark(); draw('departures'); }
    if (t.dataset.sea !== undefined) { const s = P.seasons[+t.dataset.sea]; if (t.dataset.month) s.months = t.checked ? [...new Set([...(s.months || []), +t.dataset.month])].sort((a, b) => a - b) : s.months.filter((m) => m !== +t.dataset.month); else s[t.dataset.f] = t.dataset.f === 'multiplier' ? +t.value : t.value; mark(); draw('pricing'); }
    if (t.dataset.veh || t.dataset.sic !== undefined || t.dataset.vsur) syncVehicles();
  });
  function syncVehicles() {
    const opts = [];
    if ($('[data-sic]')?.checked) opts.push('SIC coach (shared)');
    $$('[data-veh]').forEach((c) => { if (c.checked) { const v = vehicles.find((x) => x.id === c.dataset.veh); opts.push(`Private ${v.name.toLowerCase()} (+₹${fmt.num(+$(`[data-vsur="${v.id}"]`).value || 0)} pp)`); } });
    P.vehicleOptions = opts;
    mark();
  }
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.hero) { P.image = d.hero; if (!P.gallery.includes(d.hero)) P.gallery = [d.hero, ...P.gallery].slice(0, 6); mark(); draw('basic'); draw('publish'); }
    else if (d.gal) { P.gallery = P.gallery.includes(d.gal) ? P.gallery.filter((x) => x !== d.gal) : P.gallery.length >= 6 ? (ui.toast('Gallery holds up to 6 photos.', { type: 'warning' }), P.gallery) : [...P.gallery, d.gal]; mark(); draw('basic'); draw('publish'); }
    else if (d.addDay !== undefined) { P.itinerary.push({ day: P.itinerary.length + 1, title: '', description: '', meals: 'Breakfast' }); renumber(); setTimeout(() => $(`#d-t-${P.itinerary.length - 1}`)?.focus(), 50); }
    else if (d.up) { const i = +d.up; [P.itinerary[i - 1], P.itinerary[i]] = [P.itinerary[i], P.itinerary[i - 1]]; renumber(); }
    else if (d.down) { const i = +d.down; [P.itinerary[i + 1], P.itinerary[i]] = [P.itinerary[i], P.itinerary[i + 1]]; renumber(); }
    else if (d.rmDay) { P.itinerary.splice(+d.rmDay, 1); renumber(); }
    else if (d.addPol !== undefined) { P.policies.cancellation.push({ window: '', charge: '' }); mark(); draw('inclusions'); }
    else if (d.rmPol) { P.policies.cancellation.splice(+d.rmPol, 1); mark(); draw('inclusions'); }
    else if (d.addDep !== undefined) { const last = P.departures[P.departures.length - 1]; P.departures.push({ id: `DEP-${(P.id || 'NEW').slice(4)}-${P.departures.length + 1}`, dateOffset: last ? last.dateOffset + 14 : 30, seats: 30, seatsLeft: 30, price: P.priceFrom || 0, priceDelta: 0, status: 'available' }); if (!P.tags.includes('FD')) { P.tags.push('FD'); ui.toast('Tagged as Fixed Departure.', { type: 'info' }); } mark(); draw('departures'); draw('basic'); }
    else if (d.rmDep) { P.departures.splice(+d.rmDep, 1); mark(); draw('departures'); }
    else if (d.addSeason !== undefined) { P.seasons.push({ name: 'New season', months: [], multiplier: 1.1 }); mark(); draw('pricing'); }
    else if (d.rmSeason) { P.seasons.splice(+d.rmSeason, 1); mark(); draw('pricing'); }
    else if (d.goto) $(`[data-tab="${d.goto}"]`).click();
    else if (d.seoAuto !== undefined) { P.seo.title = `${P.title} · ${P.nights}N/${P.nights + 1}D ${P.destination} Package`.slice(0, 60); P.seo.description = `${P.nights}-night ${P.destination} holiday covering ${(P.cities || []).join(', ')}. ${(P.highlights || []).slice(0, 2).join('; ')}. From ${fmt.inr(P.priceFrom)} pp.`.slice(0, 155); mark(); draw('publish'); dots(); }
  });

  /* ---------- save / publish ---------- */
  function validate(forPublish) {
    const errs = [];
    if (!P.title.trim()) errs.push(['basic', 'Add a package title.']);
    if (!P.destinationId) errs.push(['basic', 'Choose a destination.']);
    if (forPublish) {
      if (!P.image) errs.push(['basic', 'Pick a hero image.']);
      if (P.itinerary.length !== P.nights + 1) errs.push(['itinerary', `Itinerary has ${P.itinerary.length} days but the package is ${P.nights + 1} days.`]);
      if (P.itinerary.some((d) => !d.title.trim())) errs.push(['itinerary', 'Every day needs a title.']);
      if (!(P.priceFrom > 0)) errs.push(['pricing', 'Set the B2C price.']);
      const used = {}; (P.seasons || []).forEach((s) => (s.months || []).forEach((m) => { if (used[m]) errs.push(['pricing', 'Package seasons overlap — fix the months.']); used[m] = 1; }));
      if (pkgs.some((p) => p.slug === P.slug && p.id !== P.id)) errs.push(['basic', 'Another package already uses this URL slug.']);
    }
    return errs;
  }
  async function persist(status) {
    const errs = validate(status === 'published');
    if (errs.length) { $(`[data-tab="${errs[0][0]}"]`).click(); ui.toast(errs.map((x) => x[1]).join(' '), { type: 'error', title: status === 'published' ? 'Can’t publish yet' : 'Can’t save yet', timeout: 6000 }); return false; }
    P.status = status || P.status;
    P.updatedAt = new Date().toISOString();
    if (!P.slug) P.slug = slugify(P.title);
    const lv = (pricing.groups.find((g) => g.id === 'PG-2') || {}).markupPct || 8;
    if (!P.b2bPrice && P.priceFrom) P.b2bPrice = Math.round((P.priceFrom / 1.18) * (1 + lv / 100) / 100) * 100;
    if (!P.partnerPrice && P.priceFrom) P.partnerPrice = Math.round((P.priceFrom / 1.18) * 1.12 / 100) * 100;
    P.itinerary = P.itinerary.map((d, i) => ({ ...d, day: i + 1 }));
    if (!P.id) { P.id = api.nextId('PKG-', 1100); P.createdAt = new Date().toISOString(); P.rating = 0; P.reviewCount = 0; await api.create('packages', P); crm.audit('Created', 'Package', P.id, P.title); history.replaceState(null, '', `?id=${P.id}`); }
    else { await api.update('packages', P.id, P); crm.audit(status === 'published' ? 'Published' : 'Saved', 'Package', P.id, P.title); } // API: PUT /api/v1/admin/packages/:id
    mark(false); header(); draw('publish');
    return true;
  }
  $('[data-save]').addEventListener('click', (ev) => ui.busy(ev.currentTarget, async () => { if (await persist()) ui.toast(`${P.id} saved as ${P.status}.`, { type: 'success' }); }));
  $('[data-publish]').addEventListener('click', (ev) => ui.busy(ev.currentTarget, async () => { if (await persist('published')) ui.toast(`${P.title} is live. <a class="link" href="../b2c/package.html?id=${P.slug}" target="_blank" rel="noopener">View on website</a>`, { type: 'success', html: true, title: 'Published', timeout: 7000 }); }));
  document.addEventListener('keydown', (ev) => { if ((ev.ctrlKey || ev.metaKey) && ev.key === 's') { ev.preventDefault(); $('[data-save]').click(); } });

  const canPublish = ['admin', 'manager'].includes(crm.me().role);
  if (!canPublish) { const pb = $('[data-publish]'); pb.disabled = true; pb.title = 'Only managers and admins can publish'; pb.insertAdjacentHTML('afterend', '<span class="text-xs text-muted">Publishing needs a manager</span>'); }
  header();
  shell();
  mark(false);
  $('[data-save-state]').innerHTML = P.id ? `<span class="badge badge--dot ${P.status === 'published' ? 'badge--success' : 'badge--warning'}">${P.status[0].toUpperCase() + P.status.slice(1)}</span>` : '<span class="badge badge--dot">New · not saved</span>';
  const tab = new URLSearchParams(location.search).get('tab');
  if (tab) $(`[data-tab="${tab}"]`)?.click();
});
