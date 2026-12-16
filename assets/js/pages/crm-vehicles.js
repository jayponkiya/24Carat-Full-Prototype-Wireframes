/** Vehicle master — photo cards with rates, filters, add/edit drawer, active toggle and rate-change log. API: GET/PUT /api/v1/admin/vehicles */
TCV.ready(async ({ fmt, crm, api, ui }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const PHOTOS = ['sedan-white-highway', 'suv-white-snow', 'van-classic-yellow', 'mini-coach-mountains', 'luxury-sedan-black', 'premium-suv-desert', 'coach-bus-highway'].map((x) => 'assets/images/vehicles/' + x);
  let list = [];
  let cat = '';
  const load = async () => { list = await crm.list('vehicles'); };
  const filters = () => { const c = (k) => list.filter((v) => !k || v.category === k).length; $('[data-vfilters]').innerHTML = `<div class="seg" role="group" aria-label="Vehicle category">${[['', 'All'], ['standard', 'Standard'], ['premium', 'Premium'], ['group', 'Group']].map(([k, l]) => `<button class="seg__btn ${cat === k ? 'is-active' : ''}" type="button" aria-pressed="${cat === k}" data-cat="${k}">${l} <small>${c(k)}</small></button>`).join('')}</div>`; };
  function render() {
    filters();
    const rows = list.filter((v) => !cat || v.category === cat);
    root.innerHTML = rows.map((v) => `<article class="veh-card ${v.status === 'Active' ? '' : 'is-off'}"><img src="${TCV.paths.url(v.image + '-800.webp')}" srcset="${TCV.paths.url(v.image + '-400.webp')} 400w, ${TCV.paths.url(v.image + '-800.webp')} 800w" sizes="(max-width:700px) 100vw, 320px" width="800" height="500" alt="${e(v.name)} — ${e(v.model)}" loading="lazy">
      <div class="veh-card__body"><div class="cluster" style="justify-content:space-between"><div><h2 class="h5 m-0">${e(v.name)}</h2><small class="text-muted">${v.id} · ${e(v.model)}</small></div><span class="badge badge--dot ${v.status === 'Active' ? 'badge--success' : ''}">${e(v.status)}</span></div>
      <div class="veh-card__specs"><span>${I('users')} ${v.seats} seats</span><span>${I('briefcase')} ${v.bags} bags</span><span>${I('snowflake')} ${v.ac ? 'AC' : 'Non-AC'}</span><span>${I('users')} ${v.minPax}–${v.maxPax} pax</span></div>
      <div class="veh-card__rates"><div><small>Per day</small><strong>${fmt.inr(v.ratePerDay)}</strong></div><div><small>Per km</small><strong>${fmt.inr(v.ratePerKm)}</strong></div><div><small>Driver allowance</small><strong>${fmt.inr(v.driverAllowance || 0)}/day</strong></div><div><small>Night charge</small><strong>${fmt.inr(v.nightCharge || 0)}</strong></div></div>
      <p class="text-xs text-muted m-0">${I('map-pin')} ${e((v.cities || []).join(', '))}</p>
      <div class="cluster" style="justify-content:space-between"><label class="switch"><input type="checkbox" data-active="${v.id}" ${v.status === 'Active' ? 'checked' : ''}> Available</label><button class="btn btn--outline btn--sm" type="button" data-edit="${v.id}">${I('pencil')} Edit</button></div></div></article>`).join('') || `<div class="empty"><p class="empty__title">No vehicles in this category</p></div>`;
  }
  function edit(v0) {
    const v = v0 || { name: '', model: '', seats: 4, bags: 2, ratePerKm: 14, ratePerDay: 3000, minPax: 1, maxPax: 3, category: 'standard', ac: true, driverAllowance: 400, nightCharge: 300, cities: ['All India'], status: 'Active', image: PHOTOS[0] };
    const n = (id, label, name, val, step = 1) => `<div class="field"><label class="field__label" for="${id}">${label}</label><input class="input" id="${id}" type="number" min="0" step="${step}" name="${name}" required value="${val}"></div>`;
    const dr = crm.drawer('veh-drawer', v0 ? `Edit ${e(v.name)}` : 'Add vehicle', `
      <div class="form-grid"><div class="field"><label class="field__label" for="vh-n">Name *</label><input class="input" id="vh-n" name="name" required value="${e(v.name)}"></div><div class="field"><label class="field__label" for="vh-c">Category</label><select class="select" id="vh-c" name="category">${crm.opts([['standard', 'Standard'], ['premium', 'Premium'], ['group', 'Group']], v.category)}</select></div></div>
      <div class="field"><label class="field__label" for="vh-m">Model(s) *</label><input class="input" id="vh-m" name="model" required value="${e(v.model)}"></div>
      <div class="form-grid">${n('vh-s', 'Seats', 'seats', v.seats)}${n('vh-b', 'Large bags', 'bags', v.bags)}${n('vh-min', 'Min group size', 'minPax', v.minPax)}${n('vh-max', 'Max group size', 'maxPax', v.maxPax)}</div>
      <h3 class="h6 m-0">Rates (₹)</h3>
      <div class="form-grid">${n('vh-d', 'Per day', 'ratePerDay', v.ratePerDay, 100)}${n('vh-k', 'Per km', 'ratePerKm', v.ratePerKm)}${n('vh-da', 'Driver allowance / day', 'driverAllowance', v.driverAllowance || 0, 50)}${n('vh-nc', 'Night charge', 'nightCharge', v.nightCharge || 0, 50)}</div>
      <div class="field"><label class="field__label" for="vh-ct">Cities / regions served</label><input class="input" id="vh-ct" name="cities" value="${e((v.cities || []).join(', '))}"></div>
      <fieldset class="field"><legend class="field__label">Photo</legend><div class="media-pick media-pick--sm">${PHOTOS.map((src) => `<label class="media-pick__item ${src === v.image ? 'is-hero' : ''}"><input class="sr-only" type="radio" name="image" value="${src}" ${src === v.image ? 'checked' : ''}><img src="${TCV.paths.url(src + '-400.webp')}" width="400" height="250" alt="" loading="lazy"></label>`).join('')}</div></fieldset>
      <label class="check"><input type="checkbox" name="ac" ${v.ac ? 'checked' : ''}> Air-conditioned</label>`, v0 ? 'Save vehicle' : 'Add vehicle');
    dr.addEventListener('change', (ev) => { if (ev.target.name === 'image') dr.querySelectorAll('.media-pick__item').forEach((x) => x.classList.toggle('is-hero', x.querySelector('input').checked)); });
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      if (+data.minPax > +data.maxPax) { ui.toast('Min group size can’t be more than max.', { type: 'error' }); return; }
      if (+data.maxPax > +data.seats) { ui.toast('Max group size can’t exceed the seats.', { type: 'error' }); return; }
      const patch = { name: data.name.trim(), model: data.model.trim(), category: data.category, seats: +data.seats, bags: +data.bags, minPax: +data.minPax, maxPax: +data.maxPax, ratePerDay: +data.ratePerDay, ratePerKm: +data.ratePerKm, driverAllowance: +data.driverAllowance, nightCharge: +data.nightCharge, cities: data.cities.split(',').map((x) => x.trim()).filter(Boolean), image: data.image, ac: !!data.ac };
      if (v0) {
        const changed = ['ratePerDay', 'ratePerKm'].filter((k) => v0[k] !== patch[k]).map((k) => `${k === 'ratePerDay' ? 'day' : 'km'} rate ${fmt.inr(v0[k])} → ${fmt.inr(patch[k])}`);
        await api.update('vehicles', v0.id, patch);
        crm.audit('Updated', 'Vehicle', v0.id, changed.join('; ') || patch.name);
        ui.toast(changed.length ? `Rates updated: ${changed.join(', ')}. New bookings use the new rates.` : `${patch.name} saved.`, { type: 'success' });
      } else {
        const id = api.nextId('VH-', 8);
        await api.create('vehicles', { id: id.replace(/-(\d)$/, '-0$1'), ...patch, status: 'Active' });
        crm.audit('Created', 'Vehicle', id, patch.name);
        ui.toast(`${patch.name} added to the fleet.`, { type: 'success' });
      }
      ui.closeDrawer(dr);
      await load(); render();
    });
  }
  $('[data-vfilters]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; render(); } });
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-edit]'); if (b) edit(list.find((v) => v.id === b.dataset.edit)); });
  root.addEventListener('change', async (ev) => {
    const a = ev.target.closest('[data-active]');
    if (!a) return;
    const v = list.find((x) => x.id === a.dataset.active);
    await api.update('vehicles', v.id, { status: a.checked ? 'Active' : 'Inactive' });
    crm.audit(a.checked ? 'Activated' : 'Deactivated', 'Vehicle', v.id, v.name);
    ui.toast(`${v.name} ${a.checked ? 'available again' : 'hidden from the trip builder and package options'}.`, { type: 'success' });
    await load(); render();
  });
  $('[data-new]').addEventListener('click', () => edit(null));
  await load();
  render();
});
