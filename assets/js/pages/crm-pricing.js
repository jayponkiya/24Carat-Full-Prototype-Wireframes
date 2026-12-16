/**
 * Pricing — three tabs:
 *  1. Pricing groups (B2C / agent / partner / corporate levels, markup %, assign partners)
 *  2. Seasonal rules (date ranges × multiplier) with overlap validation and a 12-month timeline
 *  3. Price calculator (net cost → every level, with season + GST)
 * API: GET/PUT /api/v1/admin/pricing/groups · /api/v1/admin/pricing/seasons
 */
TCV.ready(async ({ fmt, crm, api, ui }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const { data } = await api.get('pricing', {}, { delay: false });
  const P = structuredClone(data);
  const partners = await crm.list('partners');
  const canEdit = TCV.auth.can('pricing');
  const save = async (what, detail) => { await api.save('pricing', P); crm.audit('Updated', 'Pricing', what, detail); };
  const TYPE = { b2c: ['Customer', 'badge--info'], agent: ['Agent', 'badge--gold'], partner: ['Partner', 'badge--success'] };
  const day = (o) => fmt.toDate(o);
  const span = (s) => `${fmt.date(day(s.fromOffset))} – ${fmt.date(day(s.toOffset))}`;
  const nights = (s) => s.toOffset - s.fromOffset + 1;

  /* ---------- 1 · groups ---------- */
  function groups() {
    $('[data-groups]').innerHTML = `<div class="card-box__head"><p class="text-sm text-muted m-0">Every price shown to a customer, agent or partner is <strong>net cost × (1 + markup)</strong>, then the season multiplier, then GST.</p><button class="btn btn--accent btn--sm" type="button" data-new-group>${I('plus')} New group</button></div>
      <div class="group-grid">${P.groups.map((g) => { const mem = g.members.map((id) => partners.find((p) => p.id === id)).filter(Boolean); return `<article class="group-card"><div class="cluster" style="justify-content:space-between"><span class="badge ${TYPE[g.type][1]}">${TYPE[g.type][0]}</span>${g.default ? '<span class="badge">Default</span>' : ''}</div>
        <div><h2 class="h5 m-0">${e(g.name)}</h2><p class="text-sm text-muted m-0">${e(g.description || '')}</p></div>
        <div class="cluster" style="align-items:baseline"><span class="group-card__pct">+${g.markupPct}%</span><span class="text-sm text-muted">markup on net · ₹1,00,000 net → ${fmt.inr(100000 * (1 + g.markupPct / 100))}</span></div>
        ${g.type === 'b2c' ? '<p class="text-xs text-muted m-0">Applies to website customers automatically.</p>' : `<div><p class="text-xs text-muted m-0 mb-1">${mem.length} member${mem.length === 1 ? '' : 's'}</p><div class="group-card__members">${mem.map((p) => `<a class="badge" href="partner.html?id=${p.id}">${e(p.company)}</a>`).join('') || '<span class="text-sm text-muted">No partners yet</span>'}</div></div>`}
        <div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-edit-group="${g.id}" ${canEdit ? '' : 'disabled'}>${I('pencil')} Edit</button>${g.type !== 'b2c' ? `<button class="btn btn--ghost btn--sm" type="button" data-assign="${g.id}" ${canEdit ? '' : 'disabled'}>${I('users')} Assign partners</button>` : ''}</div></article>`; }).join('')}</div>`;
  }
  function editGroup(g0) {
    const g = g0 || { name: '', type: 'agent', markupPct: 10, description: '', members: [] };
    const dr = crm.drawer('grp-drawer', g0 ? `Edit ${e(g.name)}` : 'New pricing group', `
      <div class="field"><label class="field__label" for="pg-n">Group name *</label><input class="input" id="pg-n" name="name" required value="${e(g.name)}"></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="pg-t">Applies to</label><select class="select" id="pg-t" name="type" ${g0?.default ? 'disabled' : ''}>${crm.opts([['b2c', 'Customers (B2C)'], ['agent', 'Travel agents'], ['partner', 'Sales partners']], g.type)}</select></div>
      <div class="field"><label class="field__label" for="pg-m">Markup on net (%) *</label><input class="input" id="pg-m" name="markupPct" type="number" min="0" max="60" step="0.5" required value="${g.markupPct}" data-msg="Enter a markup between 0 and 60%."></div></div>
      <div class="field"><label class="field__label" for="pg-d">Description</label><textarea class="textarea" id="pg-d" name="description" rows="2">${e(g.description || '')}</textarea></div>
      <p class="alert alert--info text-sm" data-preview></p>`, g0 ? 'Save group' : 'Create group');
    const pv = () => { const m = +dr.querySelector('#pg-m').value || 0; dr.querySelector('[data-preview]').innerHTML = `${I('info')} A package with ₹50,000 net cost sells at <strong>${fmt.inr(Math.round(50000 * (1 + m / 100)))}</strong> + GST for this group.${m < 5 ? ' <strong>Very thin margin.</strong>' : ''}`; };
    dr.querySelector('#pg-m').addEventListener('input', pv); pv();
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data: d } }) => {
      if (P.groups.some((x) => x.name.toLowerCase() === d.name.trim().toLowerCase() && x.id !== g0?.id)) { ui.toast('A group with this name already exists.', { type: 'error' }); return; }
      const patch = { name: d.name.trim(), markupPct: +d.markupPct, description: d.description, ...(g0?.default ? {} : { type: d.type }) };
      if (g0) Object.assign(g0, patch); else P.groups.push({ id: `PG-${P.groups.length + 1 + Math.floor(Math.random() * 90)}`, members: [], ...patch });
      await save(g0?.id || 'new group', `${patch.name} +${patch.markupPct}%`);
      ui.toast(`${patch.name} saved. Agent and partner prices update everywhere.`, { type: 'success' });
      ui.closeDrawer(dr); groups(); calc();
    });
  }
  function assign(g) {
    const pool = partners.filter((p) => (g.type === 'agent' ? /agent/i.test(p.type) : true));
    const dr = crm.drawer('asg-drawer', `Assign partners · ${e(g.name)}`, `<p class="text-sm text-muted m-0">A partner belongs to one pricing group. Moving them here removes them from their current group.</p>
      <div class="stack">${pool.map((p) => { const cur = P.groups.find((x) => x.members.includes(p.id)); return `<label class="check"><input type="checkbox" name="m" value="${p.id}" ${g.members.includes(p.id) ? 'checked' : ''}> <span><strong>${e(p.company)}</strong> <small class="text-muted">${p.id} · ${e(p.status)}${cur && cur.id !== g.id ? ` · now in ${e(cur.name)}` : ''}</small></span></label>`; }).join('') || '<p>No partners yet.</p>'}</div>`, 'Save members');
    dr.querySelector('form').addEventListener('tcv:submit', async () => {
      const ids = [...dr.querySelectorAll('[name="m"]:checked')].map((x) => x.value);
      P.groups.forEach((x) => { x.members = x.members.filter((m) => !ids.includes(m)); });
      g.members = ids;
      for (const id of ids) await api.update('partners', id, { pricingGroup: g.name });
      await save(g.id, `members: ${ids.join(', ') || 'none'}`);
      ui.toast(`${ids.length} partner${ids.length === 1 ? '' : 's'} in ${g.name}.`, { type: 'success' });
      ui.closeDrawer(dr); groups();
    });
  }

  /* ---------- 2 · seasons ---------- */
  const overlaps = (list) => { const out = []; const act = list.filter((s) => s.status === 'Active'); act.forEach((a, i) => act.slice(i + 1).forEach((b) => { if ((a.appliesTo === 'All' || b.appliesTo === 'All' || a.appliesTo === b.appliesTo) && a.fromOffset <= b.toOffset && b.fromOffset <= a.toOffset) out.push([a, b]); })); return out; };
  function seasons() {
    const clashes = overlaps(P.seasons);
    const clashIds = new Set(clashes.flat().map((s) => s.id));
    const yr = 365;
    const sorted = [...P.seasons].sort((a, b) => a.fromOffset - b.fromOffset);
    const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(fmt.toDate(0)); d.setMonth(d.getMonth() + i, 1); return d.toLocaleDateString('en-IN', { month: 'short' }); });
    $('[data-seasons]').innerHTML = `<div class="card-box"><div class="card-box__head"><div><h2>Next 12 months</h2><p class="text-sm text-muted m-0">Gold = price up, sky = price down, dashed = draft. Overlapping active seasons are not allowed.</p></div><button class="btn btn--accent btn--sm" type="button" data-new-season ${canEdit ? '' : 'disabled'}>${I('plus')} Add season</button></div>
      <div class="season-bar"><div class="timeline-yr" role="img" aria-label="Season timeline">${sorted.filter((s) => s.toOffset >= 0 && s.fromOffset <= yr).map((s) => `<span class="timeline-yr__seg ${s.multiplier >= 1 ? 'is-up' : ''} ${clashIds.has(s.id) ? 'is-clash' : ''} ${s.status === 'Draft' ? 'is-draft' : ''}" style="left:${(Math.max(0, s.fromOffset) / yr) * 100}%;width:${Math.max(1.2, (nights(s) / yr) * 100)}%" title="${e(s.name)} · ${span(s)} · ×${s.multiplier}">${e(s.name)}</span>`).join('')}</div><div class="timeline-yr__months">${months.map((m) => `<span>${m}</span>`).join('')}</div></div>
      ${clashes.length ? `<p class="alert alert--danger mt-4" role="alert">${I('triangle-alert')} ${clashes.map(([a, b]) => `<strong>${e(a.name)}</strong> overlaps <strong>${e(b.name)}</strong>`).join('; ')}. Fix the dates — overlapping seasons would double-apply.</p>` : ''}</div>
      <div class="card-box"><div class="table-wrap"><table class="table"><thead><tr><th>Season</th><th>Dates</th><th>Nights</th><th>Applies to</th><th class="cell-num">Price change</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>
      ${sorted.map((s) => `<tr class="${clashIds.has(s.id) ? 'is-error' : ''}"><td><strong>${e(s.name)}</strong><br><small class="text-muted">${s.id}</small></td><td>${span(s)}</td><td>${nights(s)}</td><td>${e(s.appliesTo)}</td><td class="cell-num"><span class="${s.multiplier >= 1 ? 'text-danger' : 'text-success'}">${s.multiplier >= 1 ? '+' : '−'}${Math.round(Math.abs(s.multiplier - 1) * 100)}%</span></td><td><span class="badge badge--dot ${s.status === 'Active' ? 'badge--success' : ''}">${e(s.status)}</span>${clashIds.has(s.id) ? ' <span class="badge badge--danger">Overlap</span>' : ''}</td><td><div class="cluster cluster--nowrap"><button class="icon-btn" type="button" data-edit-season="${s.id}" aria-label="Edit ${e(s.name)}" ${canEdit ? '' : 'disabled'}>${I('pencil')}</button><button class="icon-btn" type="button" data-del-season="${s.id}" aria-label="Delete ${e(s.name)}" ${canEdit ? '' : 'disabled'}>${I('trash-2')}</button></div></td></tr>`).join('')}</tbody></table></div></div>`;
  }
  function editSeason(s0) {
    const s = s0 || { name: '', fromOffset: 30, toOffset: 40, multiplier: 1.1, appliesTo: 'All', status: 'Active' };
    const dr = crm.drawer('sea-drawer', s0 ? `Edit ${e(s.name)}` : 'Add season', `
      <div class="field"><label class="field__label" for="sn-n">Season name *</label><input class="input" id="sn-n" name="name" required value="${e(s.name)}" placeholder="e.g. Durga Puja peak"></div>
      <div class="form-grid"><div class="field"><label class="field__label" for="sn-f">From *</label><input class="input" id="sn-f" name="from" required data-date value="${fmt.iso(s.fromOffset)}"></div><div class="field"><label class="field__label" for="sn-t">To *</label><input class="input" id="sn-t" name="to" required data-date value="${fmt.iso(s.toOffset)}"></div>
      <div class="field"><label class="field__label" for="sn-m">Price multiplier *</label><input class="input" id="sn-m" name="multiplier" type="number" min="0.5" max="2" step="0.01" required value="${s.multiplier}"><small class="field__hint" data-mhint></small></div>
      <div class="field"><label class="field__label" for="sn-a">Applies to</label><select class="select" id="sn-a" name="appliesTo">${crm.opts(['All', 'Domestic', 'International'], s.appliesTo)}</select></div></div>
      <div class="field"><label class="field__label" for="sn-s">Status</label><select class="select" id="sn-s" name="status">${crm.opts(['Active', 'Draft'], s.status)}</select><small class="field__hint">Drafts are not applied and skip the overlap check.</small></div>
      <div data-clash aria-live="polite"></div>`, s0 ? 'Save season' : 'Add season');
    const off = (v) => Math.round((new Date(v) - fmt.toDate(0)) / 864e5);
    const check = () => {
      const m = +dr.querySelector('#sn-m').value || 1;
      dr.querySelector('[data-mhint]').textContent = `${m >= 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}% · ₹40,000 becomes ${fmt.inr(Math.round(40000 * m))}`;
      const f = off(dr.querySelector('#sn-f').value), t = off(dr.querySelector('#sn-t').value);
      const cand = { id: s0?.id || 'NEW', name: dr.querySelector('#sn-n').value || 'This season', fromOffset: f, toOffset: t, appliesTo: dr.querySelector('#sn-a').value, status: dr.querySelector('#sn-s').value };
      const box = dr.querySelector('[data-clash]');
      if (t < f) { box.innerHTML = `<p class="alert alert--danger" role="alert">${I('triangle-alert')} End date is before the start date.</p>`; return false; }
      const hit = overlaps([...P.seasons.filter((x) => x.id !== cand.id), cand]).filter((pair) => pair.includes(cand)).map((pair) => pair.find((x) => x !== cand));
      box.innerHTML = hit.length ? `<p class="alert alert--danger" role="alert">${I('triangle-alert')} Overlaps ${hit.map((h) => `<strong>${e(h.name)}</strong> (${span(h)})`).join(', ')}. Change the dates, narrow “Applies to” or save as Draft.</p>` : `<p class="alert alert--success">${I('circle-check')} No overlap · ${t - f + 1} nights.</p>`;
      return !hit.length;
    };
    dr.addEventListener('input', check); dr.addEventListener('change', check); check();
    dr.querySelector('form').addEventListener('tcv:submit', async ({ detail: { data: d } }) => {
      if (!check()) { ui.toast('Fix the overlap before saving.', { type: 'error' }); return; }
      const patch = { name: d.name.trim(), fromOffset: off(d.from), toOffset: off(d.to), multiplier: +d.multiplier, appliesTo: d.appliesTo, status: d.status };
      if (s0) Object.assign(s0, patch); else P.seasons.push({ id: `SN-${Math.max(...P.seasons.map((x) => +x.id.slice(3))) + 1}`, ...patch });
      await save(s0?.id || 'new season', `${patch.name} ×${patch.multiplier}`);
      ui.toast(`${patch.name} saved.`, { type: 'success' });
      ui.closeDrawer(dr); seasons(); calc();
    });
  }

  /* ---------- 3 · calculator ---------- */
  let cs = { net: 45000, season: '', gst: 5 };
  function calc() {
    const s = P.seasons.find((x) => x.id === cs.season);
    const m = s ? s.multiplier : 1;
    $('[data-calc]').innerHTML = `<div class="card-box calc"><div class="stack"><h2 class="h5 m-0">Inputs</h2>
      <div class="field"><label class="field__label" for="c-net">Net cost per person (₹)</label><input class="input" id="c-net" type="number" min="0" step="500" data-c="net" value="${cs.net}"><small class="field__hint">What we pay hotels, transfers and suppliers</small></div>
      <div class="field"><label class="field__label" for="c-s">Season</label><select class="select" id="c-s" data-c="season"><option value="">Standard (×1)</option>${P.seasons.filter((x) => x.status === 'Active').map((x) => `<option value="${x.id}" ${x.id === cs.season ? 'selected' : ''}>${e(x.name)} (×${x.multiplier})</option>`).join('')}</select></div>
      <div class="field"><label class="field__label" for="c-g">GST</label><select class="select" id="c-g" data-c="gst">${crm.opts([['5', '5% (tour package)'], ['18', '18% (services)']], String(cs.gst))}</select></div></div>
      <div class="calc__out"><h2 class="h5">Selling price per person</h2><div class="table-wrap"><table class="table"><thead><tr><th>Group</th><th class="cell-num">Before GST</th><th class="cell-num">GST</th><th class="cell-num">Final</th><th class="cell-num">Margin</th></tr></thead><tbody>${P.groups.map((g) => { const pre = Math.round(cs.net * (1 + g.markupPct / 100) * m / 100) * 100; const gst = Math.round(pre * cs.gst / 100); return `<tr><td>${e(g.name)}</td><td class="cell-num">${fmt.inr(pre)}</td><td class="cell-num">${fmt.inr(gst)}</td><td class="cell-num"><strong>${fmt.inr(pre + gst)}</strong></td><td class="cell-num text-success">${fmt.inr(pre - cs.net)}</td></tr>`; }).join('')}</tbody></table></div></div></div>`;
  }
  $('[data-calc]').addEventListener('input', (ev) => { const c = ev.target.dataset.c; if (!c) return; cs[c] = c === 'season' ? ev.target.value : +ev.target.value; const id = ev.target.id; calc(); const el = document.getElementById(id); el?.focus(); if (el?.type === 'number') el.setSelectionRange?.(99, 99); });

  /* ---------- events ---------- */
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || !$('main').contains(b)) return;
    const d = b.dataset;
    if (d.newGroup !== undefined) editGroup(null);
    else if (d.editGroup) editGroup(P.groups.find((g) => g.id === d.editGroup));
    else if (d.assign) assign(P.groups.find((g) => g.id === d.assign));
    else if (d.newSeason !== undefined) editSeason(null);
    else if (d.editSeason) editSeason(P.seasons.find((s) => s.id === d.editSeason));
    else if (d.delSeason) {
      const s = P.seasons.find((x) => x.id === d.delSeason);
      if (!(await ui.confirm({ title: `Delete ${s.name}?`, message: 'Prices in these dates go back to standard. Existing bookings keep their price.', confirmText: 'Delete season', danger: true }))) return;
      P.seasons = P.seasons.filter((x) => x !== s);
      await save(s.id, 'deleted');
      ui.toast(`${s.name} deleted.`, { type: 'success' });
      seasons(); calc();
    }
  });
  if (!canEdit) $('[data-actions]').innerHTML = '<span class="badge">View only</span>';
  groups(); seasons(); calc();
  const tab = new URLSearchParams(location.search).get('tab');
  if (tab) $(`[data-tab="${tab}"]`)?.click();
});
