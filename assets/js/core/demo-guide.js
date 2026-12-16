/**
 * demo-guide.js — floating "Demo guide" for client presentations (loaded on demand by ui.js).
 *   • Top flows F1–F19 with a one-line click path and a Start button (auto-signs in as the right demo role)
 *   • Role quick-switcher: sign in as any demo user without typing credentials
 *   • Reset demo data
 * Everything here is demo-only; real auth replaces it in the live build.
 */
(function (TCV) {
  'use strict';
  const { ui, paths, auth, api, store } = TCV;
  const e = (s) => TCV.fmt.escape(s);
  const I = (n) => ui.icon(n, 'icon--sm');
  const PW = 'Demo@123';
  const USERS = {
    customer: ['customer@demo.24carat.in', 'b2c', 'Customer · Riya'],
    agent: ['agent@skylineholidays.in', 'b2b', 'Agent · Skyline'],
    partner: ['partner@demo.24carat.in', 'b2b', 'Partner · Wanderlust'],
    admin: ['admin@demo.24carat.in', 'crm', 'Admin · Dipesh'],
    manager: ['manager@demo.24carat.in', 'crm', 'Manager · Anjali'],
    sales: ['sales@demo.24carat.in', 'crm', 'Sales · Rakesh'],
    ops: ['ops@demo.24carat.in', 'crm', 'Operations · Pooja'],
  };
  const FLOWS = [
    { id: 'F1', app: 'b2c', as: 'customer', t: 'Discover → book a package', go: 'b2c/packages.html?tag=FD', s: 'Pick a fixed-departure package → choose a date → Book now → travellers → pay (fake gateway) → My Trips.' },
    { id: 'F2', app: 'b2c', as: 'customer', t: 'Custom package builder', go: 'b2c/build-your-trip.html', s: 'Destinations → dates → flights → hotels → vehicle → add-ons → Request quotation (appears in CRM Custom packages).' },
    { id: 'F3', app: 'b2c', t: 'Enquiry → CRM lead', go: 'b2c/enquiry.html', s: 'Send an enquiry; sign in to CRM as Sales → Leads shows it at the top.' },
    { id: 'F4', app: 'b2c', as: 'customer', t: 'Manage my trips', go: 'b2c/account/trips.html', s: 'Open a trip → upload a document → request a change → voucher & invoice.' },
    { id: 'F5', app: 'b2c', as: 'customer', t: 'Customer wallet', go: 'b2c/account/wallet.html', s: 'Balance and ledger, then use wallet or wallet + card at checkout.' },
    { id: 'F6', app: 'b2b', t: 'B2B onboarding', go: 'b2b/register.html?demo=1', s: 'Apply → verify email → awaiting approval. Approve in CRM › Agents & partners, then check status.' },
    { id: 'F7', app: 'b2b', as: 'agent', t: 'B2B booking (package / flight / hotel)', go: 'b2b/packages.html', s: 'Net price & margin → customer + travellers → supplier re-check → pay by wallet / credit / gateway.' },
    { id: 'F8', app: 'b2b', as: 'agent', t: 'Wallet top-up + credit', go: 'b2b/wallet.html', s: 'Offline top-up request → approve in CRM › Wallet & credit → balance updates. Credit page: repay, raise limit.' },
    { id: 'F9', app: 'b2b', as: 'agent', t: 'B2B enquiry → quote', go: 'b2b/enquiry-new.html', s: 'Send an enquiry (creates a CRM lead) → open a quoted enquiry → accept → pay.' },
    { id: 'F10', app: 'crm', as: 'sales', t: 'Employee daily work', go: 'crm/dashboard.html', s: 'My tasks, today’s follow-ups, new leads, quick-add from the top bar.' },
    { id: 'F11', app: 'crm', as: 'sales', t: 'Lead → booking', go: 'crm/leads.html', s: 'Open a lead → log a call → Won → convert to customer → New booking.' },
    { id: 'F12', app: 'crm', as: 'admin', t: 'Create & publish a package', go: 'crm/packages.html', s: 'New package → 7 tabs → Publish checklist → live on the website.' },
    { id: 'F13', app: 'crm', as: 'sales', t: 'Custom package review', go: 'crm/custom-packages.html', s: 'Open a request → Build quote (margin) → send → customer accepts → convert to booking.' },
    { id: 'F14', app: 'crm', as: 'admin', t: 'Partner approval + pricing group', go: 'crm/partners.html', s: 'Pending tab → KYC checklist → approve with group + credit limit → B2B login works.' },
    { id: 'F15', app: 'crm', as: 'ops', t: 'Booking management', go: 'crm/bookings.html', s: 'Needs-attention queue → confirm supplier → handle change / cancel request → refund.' },
    { id: 'F16', app: 'crm', as: 'ops', t: 'Document verification', go: 'crm/documents.html', s: 'Open the secure viewer (5:00 link, watermark) → verify or reject with a reason.' },
    { id: 'F17', app: 'crm', as: 'admin', t: 'Wallet & credit admin', go: 'crm/wallet.html', s: 'Approve top-ups, adjust with a reason, block/unblock credit, read the ledger.' },
    { id: 'F18', app: 'crm', as: 'manager', t: 'Tasks', go: 'crm/tasks.html', s: 'Drag board, new task drawer, team overview.' },
    { id: 'F19', app: 'crm', as: 'admin', t: 'Website content + promo lightbox', go: 'crm/content.html', s: 'Edit the home headline or promo → Publish → open the website (add ?promo to force the lightbox).' },
  ];
  const APP_NAME = { b2c: 'Customer website', b2b: 'Partner portal', crm: 'CRM & admin' };
  const here = document.body.dataset.app || 'b2c';

  async function signIn(key, dest) {
    const [email, app] = USERS[key];
    const r = await auth.login(email, PW, app);
    if (!r.ok) return ui.toast(r.error, { type: 'error' });
    location.href = paths.url(dest || r.landing);
  }

  function open() {
    const order = [here, ...['b2c', 'b2b', 'crm'].filter((a) => a !== here)];
    const sessions = store.get('session', {}) || {};
    const body = `<div class="dg">
      <section><h3 class="h6">Signed in now</h3><p class="dg__who">${['b2c', 'b2b', 'crm'].map((a) => `<span class="badge ${sessions[a] ? 'badge--success' : ''}">${a.toUpperCase()}: ${sessions[a] ? e(sessions[a].name) : 'signed out'}</span>`).join(' ')}</p>
      <h3 class="h6">Switch role</h3><div class="demo-chips">${Object.entries(USERS).map(([k, [, , l]]) => `<button class="demo-chip" type="button" data-as="${k}">${e(l)}</button>`).join('')}</div></section>
      <section><h3 class="h6">Top flows</h3>${order.map((a) => `<details class="dg__grp" ${a === here ? 'open' : ''}><summary>${APP_NAME[a]} <span class="badge">${FLOWS.filter((f) => f.app === a).length}</span></summary><ul class="dg__list" role="list">${FLOWS.filter((f) => f.app === a).map((f) => `<li><span class="badge badge--solid">${f.id}</span><div><strong>${e(f.t)}</strong><small class="text-muted">${e(f.s)}</small></div><button class="btn btn--outline btn--sm" type="button" data-flow="${f.id}">Start</button></li>`).join('')}</ul></details>`).join('')}</section>
      <section class="cluster"><a class="btn btn--ghost btn--sm" href="${paths.url('index.html')}">${I('layout-grid')} Launcher</a><button class="btn btn--ghost btn--sm" type="button" data-dg-reset>${I('rotate-ccw')} Reset demo data</button></section></div>`;
    const m = ui.modal({ title: 'Demo guide', size: 'lg', body });
    m.addEventListener('click', (ev) => {
      const a = ev.target.closest('[data-as]');
      if (a) return signIn(a.dataset.as);
      const f = ev.target.closest('[data-flow]');
      if (f) {
        const fl = FLOWS.find((x) => x.id === f.dataset.flow);
        if (fl.as) return signIn(fl.as, fl.go);
        ui.closeModal(m);
        // F6 starts unsigned — register form is prefilled via ?demo=1
        location.href = paths.url(fl.go);
      }
      if (ev.target.closest('[data-dg-reset]')) {
        ui.confirm({ title: 'Reset demo data?', message: 'Clears logins and every record created in this demo on this browser.', confirmText: 'Reset', danger: true }).then((ok) => { if (ok) { store.reset(); location.href = paths.url('index.html'); } });
      }
    });
  }
  TCV.demoGuide = { open, FLOWS };
  void api;
})(window.TCV);
