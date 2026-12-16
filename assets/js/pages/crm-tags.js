/** Vacation tags — cards with drag-to-reorder (sets website order), add/edit drawer, active toggle. API: GET/PUT /api/v1/admin/tags */
TCV.ready(async ({ fmt, crm, api, ui, motion, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const pk = await crm.list('packages');
  const ICONS = ['calendar-check', 'sun', 'heart', 'users', 'mountain', 'zap', 'gem', 'tree-palm', 'plane', 'ship', 'snowflake', 'camera'];
  let tags = [];
  const load = async () => { tags = (await crm.list('tags')).map((t) => ({ ...t, sort: (store.get('tag_order') || []).indexOf(t.id) >= 0 ? store.get('tag_order').indexOf(t.id) : t.sort })).sort((a, b) => a.sort - b.sort); };
  function render() {
    root.innerHTML = tags.map((t) => { const n = pk.filter((p) => (p.tags || []).includes(t.code) && p.status === 'published').length; return `<article class="tag-card ${t.active ? '' : 'is-off'}" data-id="${t.id}"><span class="day__handle" title="Drag to reorder">${I('grip-vertical')}</span><span class="tag-card__ico">${I(t.icon)}</span><div><h3>${e(t.name)} <span class="badge">${e(t.code)}</span></h3><p>${e(t.description)}</p></div><div class="tag-card__foot"><span class="text-sm"><strong>${n}</strong> live package${n === 1 ? '' : 's'} · <a class="link" href="../b2c/packages.html?tag=${t.code}" target="_blank" rel="noopener">Landing page</a></span><div class="cluster cluster--nowrap"><label class="switch"><input type="checkbox" data-active="${t.id}" ${t.active ? 'checked' : ''} aria-label="${e(t.name)} visible on website"></label><button class="icon-btn" type="button" data-edit="${t.id}" aria-label="Edit ${e(t.name)}">${I('pencil')}</button><button class="icon-btn" type="button" data-mv="-1" data-mvid="${t.id}" aria-label="Move ${e(t.name)} earlier">${I('arrow-up')}</button><button class="icon-btn" type="button" data-mv="1" data-mvid="${t.id}" aria-label="Move ${e(t.name)} later">${I('arrow-down')}</button></div></div></article>`; }).join('');
    if (window.Sortable) Sortable.create(root, { handle: '.day__handle', animation: motion.reduced ? 0 : 150, onEnd: () => saveOrder([...root.children].map((c) => c.dataset.id)) });
  }
  function saveOrder(ids) { store.set('tag_order', ids); ids.forEach((id, i) => { const t = tags.find((x) => x.id === id); t.sort = i + 1; }); tags.sort((a, b) => a.sort - b.sort); crm.audit('Reordered', 'Tag', 'all', ids.join(' → ')); ui.toast('Tag order saved — the website menu and home chips follow this order.', { type: 'success' }); } // API: PUT /api/v1/admin/tags/order
  function edit(t0) {
    const t = t0 || { code: '', name: '', description: '', icon: 'plane', active: true };
    const dr = crm.drawer('tag-drawer', t0 ? `Edit ${e(t.name)}` : 'Add vacation tag', `
      <div class="form-grid"><div class="field"><label class="field__label" for="tg-n">Name *</label><input class="input" id="tg-n" name="name" required value="${e(t.name)}"></div><div class="field"><label class="field__label" for="tg-c">Code *</label><input class="input" id="tg-c" name="code" required pattern="[A-Z0-9]{2,12}" data-msg="2–12 capital letters or numbers, e.g. CRUISE" value="${e(t.code)}" ${t0 ? 'readonly' : ''}><small class="field__hint">Used in URLs: packages?tag=CODE</small></div></div>
      <div class="field"><label class="field__label" for="tg-d">Description *</label><textarea class="textarea" id="tg-d" name="description" rows="3" required>${e(t.description)}</textarea></div>
      <fieldset class="field"><legend class="field__label">Icon</legend><div class="chip-radio">${ICONS.map((ic) => `<label><input type="radio" name="icon" value="${ic}" ${ic === t.icon ? 'checked' : ''}><span aria-label="${ic}">${I(ic)}</span></label>`).join('')}</div></fieldset>
      <label class="check"><input type="checkbox" name="active" ${t.active ? 'checked' : ''}> Visible on the website</label>`, t0 ? 'Save tag' : 'Add tag');
    dr.querySelector('#tg-c').addEventListener('input', (ev) => { ev.target.value = ev.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const patch = { name: data.name.trim(), description: data.description.trim(), icon: data.icon || 'plane', active: !!data.active };
      if (t0) await api.update('tags', t0.id, patch);
      else {
        if (tags.some((x) => x.code === data.code)) { ui.toast(`Tag code ${data.code} already exists.`, { type: 'error' }); return; }
        const id = api.nextId('TAG-', 20);
        await api.create('tags', { id, code: data.code, slug: patch.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), ...patch, sort: tags.length + 1 });
      }
      crm.audit(t0 ? 'Updated' : 'Created', 'Tag', t0?.id || data.code, patch.name);
      ui.toast(`${patch.name} ${t0 ? 'saved' : 'added'}.`, { type: 'success' });
      ui.closeDrawer(dr);
      await load(); render();
    });
  }
  root.addEventListener('click', (ev) => {
    const ed = ev.target.closest('[data-edit]');
    if (ed) return edit(tags.find((x) => x.id === ed.dataset.edit));
    const mv = ev.target.closest('[data-mv]');
    if (mv) { const ids = tags.map((x) => x.id); const i = ids.indexOf(mv.dataset.mvid); const j = i + +mv.dataset.mv; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; saveOrder(ids); render(); root.querySelector(`[data-mvid="${mv.dataset.mvid}"][data-mv="${mv.dataset.mv}"]`)?.focus(); }
  });
  root.addEventListener('change', async (ev) => {
    const a = ev.target.closest('[data-active]');
    if (!a) return;
    const t = tags.find((x) => x.id === a.dataset.active);
    const n = pk.filter((p) => (p.tags || []).includes(t.code) && p.status === 'published').length;
    if (!a.checked && n && !(await ui.confirm({ title: `Hide ${t.name}?`, message: `${n} live packages keep the tag, but the ${t.name} chip and landing page disappear from the website.`, confirmText: 'Hide tag' }))) { a.checked = true; return; }
    await api.update('tags', t.id, { active: a.checked });
    t.active = a.checked;
    a.closest('.tag-card').classList.toggle('is-off', !a.checked);
    ui.toast(`${t.name} ${a.checked ? 'shown' : 'hidden'} on the website.`, { type: 'success' });
  });
  $('[data-new]').addEventListener('click', () => edit(null));
  await load();
  render();
});
