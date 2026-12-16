/** Launcher — app cards, demo-login chips, phase tracker. Update BUILD after each phase. */
TCV.ready(async ({ api, ui, paths }) => {
  const icon = ui.icon;
  const BUILD = { completedPhase: 12 }; // ← bump when a phase is delivered

  const APPS = [
    { key: 'b2c', name: 'B2C Website', who: 'Customers & travellers', desc: 'Discover destinations, book packages, hotels and flights, build a custom trip and manage bookings.', href: 'b2c/index.html', phase: 1, image: 'destinations/bali-ulun-danu-temple', icon: 'globe' },
    { key: 'b2b', name: 'B2B Portal', who: 'Travel agents & sales partners', desc: 'Partner pricing, wallet and credit, fare re-check, bookings, amendments and enquiries.', href: 'b2b/login.html', phase: 9, image: 'destinations/dubai-skyline-dusk', icon: 'briefcase' },
    { key: 'crm', name: 'CRM & Admin', who: 'Admin, manager, sales, operations', desc: 'Leads pipeline, tasks board, packages editor, bookings, documents, wallet ledger and reports.', href: 'crm/login.html', phase: 5, image: 'destinations/singapore-marina-bay', icon: 'layout-dashboard' },
  ];
  const img = (p) => paths.url(p.startsWith('assets/') ? p : 'assets/images/' + p);
  document.querySelector('[data-app-cards]').innerHTML = APPS.map((a, i) => {
    const live = BUILD.completedPhase >= a.phase;
    return `<article class="app-card" data-reveal style="--i:${i}">
      <div class="app-card__media"><img src="${img(a.image)}-800.webp" srcset="${img(a.image)}-400.webp 400w, ${img(a.image)}-800.webp 800w" sizes="(max-width: 700px) 92vw, 400px" width="800" height="600" loading="lazy" decoding="async" alt=""><span class="app-card__icon">${icon(a.icon, 'icon--lg')}</span></div>
      <div class="app-card__body">
        <p class="text-xs text-muted">${a.who}</p>
        <h3>${a.name}</h3>
        <p class="text-sm text-muted">${a.desc}</p>
        ${live ? `<a class="btn btn--accent" href="${paths.url(a.href)}">Open ${a.name} ${icon('arrow-right')}</a>`
               : `<button class="btn btn--outline" type="button" data-locked="${a.name}" data-phase="${a.phase}">${icon('lock')}Arrives in Phase ${a.phase}</button>`}
      </div></article>`;
  }).join('');
  document.querySelectorAll('[data-locked]').forEach((b) => b.addEventListener('click', () =>
    ui.toast(`The ${b.dataset.locked} is delivered in Phase ${b.dataset.phase}. Explore the UI kit meanwhile.`, { title: 'Coming in the next phases', type: 'info' })));

  // Demo login chips (copy to clipboard)
  const { data: users } = await api.get('users', {}, { delay: false });
  const appLabel = { b2c: 'B2C', b2b: 'B2B', crm: 'CRM' };
  const roleLabel = { customer: 'Customer', agent: 'Travel Agent', partner: 'Sales Partner', admin: 'Admin', manager: 'Manager', sales: 'Sales employee', operations: 'Operations' };
  document.querySelector('[data-login-chips]').innerHTML = users.map((u) => `
    <button class="login-chip" type="button" data-copy="${u.email}" data-reveal>
      <span class="avatar"><img src="${paths.url(u.avatar)}" width="40" height="40" alt=""></span>
      <span class="login-chip__text"><strong>${u.status === 'pending' ? 'Pending B2B' : roleLabel[u.role]}</strong><span>${u.email}</span></span>
      <span class="badge ${u.app === 'crm' ? 'badge--solid' : u.app === 'b2b' ? 'badge--primary' : 'badge--gold'}">${appLabel[u.app]}</span>
      ${icon('copy', 'login-chip__copy')}
    </button>`).join('');
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); ui.toast(`${b.dataset.copy} copied. Password: Demo@123`, { type: 'success', title: 'Copied' }); }
    catch { ui.toast(`Email: ${b.dataset.copy} · Password: Demo@123`, { title: 'Demo login' }); }
  }));

  // Phase tracker
  const PHASES = ['Foundation', 'B2C shell + Home', 'Discovery', 'Builder + Checkout', 'Customer account', 'CRM core', 'CRM catalogue & pricing', 'CRM operations & money', 'CRM admin', 'B2B portal', 'Cross-app integration', 'Creative footer + mobile app', 'Polish & handover'];
  document.querySelector('[data-phases]').innerHTML = PHASES.map((p, i) => {
    const st = i <= BUILD.completedPhase ? 'done' : i === BUILD.completedPhase + 1 ? 'next' : 'todo';
    const label = { done: 'Delivered', next: 'Up next', todo: 'Planned' }[st];
    return `<li class="phase phase--${st}" data-reveal><span class="phase__num">${i}</span><span class="phase__name">${p}</span><span class="badge ${st === 'done' ? 'badge--success' : st === 'next' ? 'badge--gold' : ''}">${label}</span></li>`;
  }).join('');
  TCV.motion.refresh();
});
