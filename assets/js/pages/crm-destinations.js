/** Destinations master — table + edit drawer (content, highlights, image, SEO, featured). Changes show on B2C destination pages. API: GET/PUT /api/v1/admin/destinations */
TCV.ready(async ({ fmt, crm, api, ui, table }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  let rows = [];
  const pk = await crm.list('packages');
  const load = async () => { rows = (await crm.list('destinations')).map((d) => ({ ...d, live: pk.filter((p) => p.destinationId === d.id && p.status === 'published').length, drafts: pk.filter((p) => p.destinationId === d.id && p.status === 'draft').length })); };
  await load();
  const regions = [...new Set(rows.map((r) => r.region))].sort();
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-r">Region</label><select class="select select--sm" id="f-r" data-fr><option value="">All regions</option>${crm.opts(regions)}</select><label class="sr-only" for="f-t">Type</label><select class="select select--sm" id="f-t" data-ft><option value="">Domestic + international</option><option value="domestic">Domestic</option><option value="international">International</option></select>`;
  $('[data-bulk-actions]').innerHTML = `<button class="btn btn--glass btn--sm" type="button" data-feat="1">${I('star')} Feature</button><button class="btn btn--glass btn--sm" type="button" data-feat="0">Unfeature</button>`;
  const filt = () => rows.filter((r) => (!$('[data-fr]').value || r.region === $('[data-fr]').value) && (!$('[data-ft]').value || r.type === $('[data-ft]').value));
  const seoScore = (d) => { let s = 0; if (d.seo?.title && d.seo.title.length <= 60) s++; if (d.seo?.description && d.seo.description.length <= 160) s++; if ((d.about || '').length > 120) s++; if ((d.highlights || []).length >= 3) s++; return s; };
  const t = table($('[data-table]'), {
    rows: filt(), perPage: 10, searchKeys: ['name', 'country', 'region', 'id'],
    columns: [
      { key: 'name', label: 'Destination', sort: true, render: (d) => `<span class="cell-user"><img class="thumb" src="${TCV.paths.url(d.image + '-400.webp')}" width="64" height="48" alt="" loading="lazy"><span><button class="link cell-strong" type="button" data-edit="${d.id}">${e(d.name)}</button><br><small class="text-muted">${d.id} · ${e(d.country)}</small></span></span>` },
      { key: 'region', label: 'Region', sort: true, render: (d) => `${e(d.region)}<br><small class="text-muted">${d.type === 'domestic' ? 'Domestic' : 'International'}</small>` },
      { key: 'live', label: 'Packages', sort: true, render: (d) => `${d.live} live${d.drafts ? ` <span class="text-muted">· ${d.drafts} draft</span>` : ''}` },
      { key: 'startingPrice', label: 'From', sort: true, className: 'cell-num', render: (d) => fmt.inr(d.startingPrice) },
      { key: 'seo', label: 'SEO', render: (d) => { const s = seoScore(d); return `<span class="badge ${s === 4 ? 'badge--success' : s >= 2 ? 'badge--warning' : 'badge--danger'}">${s}/4</span>`; } },
      { key: 'featured', label: 'Home page', sort: true, render: (d) => `<label class="switch"><input type="checkbox" data-feature="${d.id}" ${d.featured ? 'checked' : ''} aria-label="Feature ${e(d.name)} on home page"></label>` },
      { key: 'id', label: '<span class="sr-only">Actions</span>', render: (d) => `<div class="cluster cluster--nowrap"><button class="icon-btn" type="button" data-edit="${d.id}" aria-label="Edit ${e(d.name)}">${I('pencil')}</button><a class="icon-btn" href="../b2c/destination.html?id=${d.slug}" target="_blank" rel="noopener" aria-label="View ${e(d.name)} on website">${I('external-link')}</a></div>` },
    ],
  });
  const refresh = async () => { await load(); t.setRows(filt()); };
  ['[data-fr]', '[data-ft]'].forEach((s) => $(s).addEventListener('change', () => t.setRows(filt())));
  const IMGS = [...new Set(rows.map((r) => r.image).concat(pk.map((p) => p.image)))];

  function edit(d0) {
    const d = d0 || { name: '', country: 'India', region: 'North India', type: 'domestic', tagline: '', about: '', bestTime: '', startingPrice: 0, highlights: [], visa: '', image: IMGS[0], featured: false, seo: {} };
    const dr = crm.drawer('dest-drawer', d0 ? `Edit ${e(d.name)}` : 'Add destination', `
      <div class="field"><label class="field__label" for="dd-n">Name *</label><input class="input" id="dd-n" name="name" required value="${e(d.name)}"></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="dd-c">Country *</label><input class="input" id="dd-c" name="country" required value="${e(d.country)}"></div><div class="field"><label class="field__label" for="dd-r">Region</label><input class="input" id="dd-r" name="region" list="dd-regions" value="${e(d.region)}"><datalist id="dd-regions">${regions.map((r) => `<option value="${e(r)}">`).join('')}</datalist></div>
      <div class="field"><label class="field__label" for="dd-t">Type</label><select class="select" id="dd-t" name="type">${crm.opts([['domestic', 'Domestic'], ['international', 'International']], d.type)}</select></div><div class="field"><label class="field__label" for="dd-p">Starting price (₹)</label><input class="input" id="dd-p" name="startingPrice" type="number" min="0" step="500" value="${d.startingPrice}"></div></div>
      <div class="field"><label class="field__label" for="dd-tg">Tagline</label><input class="input" id="dd-tg" name="tagline" maxlength="70" value="${e(d.tagline)}"></div>
      <div class="field"><label class="field__label" for="dd-a">About *</label><textarea class="textarea" id="dd-a" name="about" rows="4" required data-msg="Write a short introduction for the destination page.">${e(d.about)}</textarea></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="dd-b">Best time to visit</label><input class="input" id="dd-b" name="bestTime" value="${e(d.bestTime)}"></div><div class="field"><label class="field__label" for="dd-v">Visa note</label><input class="input" id="dd-v" name="visa" value="${e(d.visa || '')}"></div></div>
      <div class="field"><label class="field__label" for="dd-h">Highlights (one per line)</label><textarea class="textarea" id="dd-h" name="highlights" rows="3">${e((d.highlights || []).join('\n'))}</textarea></div>
      <fieldset class="field"><legend class="field__label">Cover image</legend><div class="media-pick media-pick--sm">${IMGS.slice(0, 24).map((src) => `<label class="media-pick__item ${src === d.image ? 'is-hero' : ''}"><input class="sr-only" type="radio" name="image" value="${src}" ${src === d.image ? 'checked' : ''}><img src="${TCV.paths.url(src + '-400.webp')}" width="400" height="300" alt="" loading="lazy"></label>`).join('')}</div></fieldset>
      <h3 class="h5 m-0">SEO</h3>
      <div class="field"><label class="field__label" for="dd-st">Meta title</label><input class="input" id="dd-st" name="seoTitle" maxlength="70" value="${e(d.seo?.title || '')}"><small class="field__hint">Up to 60 characters</small></div>
      <div class="field"><label class="field__label" for="dd-sd">Meta description</label><textarea class="textarea" id="dd-sd" name="seoDescription" rows="2" maxlength="180">${e(d.seo?.description || '')}</textarea><small class="field__hint">Up to 160 characters</small></div>
      <label class="check"><input type="checkbox" name="featured" ${d.featured ? 'checked' : ''}> Show in “Featured destinations” on the home page</label>`, d0 ? 'Save changes' : 'Add destination');
    dr.addEventListener('change', (ev) => { if (ev.target.name === 'image') dr.querySelectorAll('.media-pick__item').forEach((x) => x.classList.toggle('is-hero', x.querySelector('input').checked)); });
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const patch = { name: data.name.trim(), country: data.country.trim(), region: data.region.trim(), type: data.type, tagline: data.tagline, about: data.about, bestTime: data.bestTime, visa: data.visa, startingPrice: +data.startingPrice || 0, highlights: (data.highlights || '').split('\n').map((x) => x.trim()).filter(Boolean), image: data.image, featured: !!data.featured, seo: { title: data.seoTitle, description: data.seoDescription } };
      if (d0) { await api.update('destinations', d0.id, patch); crm.audit('Updated', 'Destination', d0.id, patch.name); ui.toast(`${patch.name} updated — live on the website.`, { type: 'success' }); }
      else {
        const slug = patch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (rows.some((r) => r.slug === slug)) { ui.toast(`${patch.name} already exists.`, { type: 'error' }); return; }
        const id = api.nextId('DST-', 120);
        await api.create('destinations', { id, slug, ...patch, rating: 0, tile: patch.image, packageCount: 0 });
        crm.audit('Created', 'Destination', id, patch.name);
        ui.toast(`${patch.name} added. Create its first package next.`, { type: 'success' });
      }
      ui.closeDrawer(dr);
      refresh();
    });
  }
  document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-edit]'); if (b) edit(rows.find((r) => r.id === b.dataset.edit)); });
  $('[data-new]').addEventListener('click', () => edit(null));
  $('[data-table-body]').addEventListener('change', async (ev) => {
    const c = ev.target.closest('[data-feature]');
    if (!c) return;
    await api.update('destinations', c.dataset.feature, { featured: c.checked });
    ui.toast(`${rows.find((r) => r.id === c.dataset.feature).name} ${c.checked ? 'now featured' : 'removed from'} on the home page.`, { type: 'success' });
    refresh();
  });
  $('[data-bulk-actions]').addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-feat]');
    if (!b) return;
    const ids = t.selected();
    for (const id of ids) await api.update('destinations', id, { featured: b.dataset.feat === '1' });
    ui.toast(`${ids.length} destination${ids.length > 1 ? 's' : ''} updated.`, { type: 'success' });
    t.clearSelection();
    refresh();
  });
  if (new URLSearchParams(location.search).get('new')) edit(null);
});
