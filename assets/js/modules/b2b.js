/**
 * b2b.js — shared helpers + shell for the B2B portal (agents & sales partners).
 *   await TCV.b2b.ctx()   → { s: session, p: partner record, w: wallet, g: pricing group, mk: markup %, active, name }
 *   TCV.b2b.net(retail)   → partner net price from a retail (B2C) price: retail × (1 + group markup) / (1 + B2C markup)
 *   TCV.b2b.canBook(ctx)  → { ok, msg }  (account must be Active)
 *   TCV.b2b.rules(ctx, amount, method) → { ok, msg }  wallet / credit rule checks used by the pay step
 *   TCV.b2b.writeBooking(...) → creates the booking (channel B2B) + documents for the CRM
 * Shell: sidebar dashboard link by role, mobile scrim, wallet chip + notifications in the topbar, status banner.
 * API: GET /api/v1/b2b/me · /pricing · POST /api/v1/b2b/bookings
 */
(function (TCV) {
  'use strict';
  const { fmt, api, store, ui, paths } = TCV;
  const e = fmt.escape;
  const I = (n, c = 'icon--sm') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
  const session = () => TCV.auth.session('b2b') || {};
  let CTX;

  async function ctx(fresh) {
    if (CTX && !fresh) return CTX;
    const s = session();
    const [{ data: ps }, { data: pr }] = await Promise.all([api.get('partners', {}, { delay: false }), api.get('pricing', {}, { delay: false })]);
    const p = ps.find((x) => x.id === s.refId) || { id: s.refId, company: s.company, type: s.role === 'partner' ? 'Sales Partner' : 'Travel Agent', status: s.status === 'pending' ? 'Pending approval' : 'Active', pricingGroup: 'Agent – Gold' };
    const g = pr.groups.find((x) => x.name === p.pricingGroup) || pr.groups.find((x) => x.type === (s.role === 'partner' ? 'partner' : 'agent'));
    const retail = pr.groups.find((x) => x.type === 'b2c')?.markupPct ?? 18;
    const w = await TCV.wallet.get(p.id);
    CTX = { s, p, w, g, mk: g?.markupPct ?? 10, retail, active: p.status === 'Active', name: s.name, avail: Math.max(0, (w.credit || 0) - (w.creditUsed || 0)) };
    return CTX;
  }
  const refresh = () => ctx(true);
  const net = (retail, c = CTX) => Math.round((retail * (1 + (c?.mk ?? 10) / 100)) / (1 + (c?.retail ?? 18) / 100) / 10) * 10;
  const canBook = (c) => (c.active ? { ok: true } : { ok: false, msg: c.p.status === 'Suspended' ? 'Your account is suspended — bookings are disabled. Contact your relationship manager.' : `Your account is ${String(c.p.status).toLowerCase()} — you can book once it is approved.` });
  const rules = (c, amount, method) => {
    const b = canBook(c);
    if (!b.ok) return b;
    if (method === 'wallet' && (c.w.balance || 0) < amount) return { ok: false, msg: `Wallet balance ${fmt.inr(c.w.balance || 0)} is ₹${fmt.num(amount - (c.w.balance || 0))} short. Top up your wallet or pick another method.`, topup: true };
    if (method === 'credit') {
      if (c.w.blocked) return { ok: false, msg: 'Credit is blocked on your account (overdue repayment). Repay from the Credit account page.' };
      if (!c.w.credit) return { ok: false, msg: 'No credit limit is set on your account. Ask your account manager to enable credit.' };
      if (c.avail < amount) return { ok: false, msg: `Credit limit exceeded — this booking needs ${fmt.inr(amount)} but only ${fmt.inr(c.avail)} is available of ${fmt.inr(c.w.credit)}.`, credit: true };
    }
    return { ok: true };
  };

  /** Create a B2B booking from a prepared cart. pay = { method, status } */
  async function writeBooking({ cart, quote, customer, travellers, pay, c }) {
    const D = await TCV.trip.load();
    const info = TCV.trip.describe(cart, D);
    const id = api.nextId('TCV-', 10500);
    const startOffset = info.start ? Math.round((new Date(info.start) - new Date().setHours(0, 0, 0, 0)) / 864e5) : 30;
    const now = new Date().toISOString();
    const retailTotal = cart.retailTotal || quote.total;
    const rec = {
      id, channel: 'B2B', partnerId: c.p.id, customerId: null, customer: `${customer.name} (via ${c.p.company})`, email: customer.email, phone: customer.phone,
      packageId: cart.type === 'package' ? cart.id : null, flight: cart.flight || null, type: cart.type, title: info.title, image: info.image || null,
      travelDate: info.start || null, travelOffset: startOffset, nights: info.nights, pax: { adults: info.adults, children: info.children },
      amount: quote.total, paid: pay.paid ? quote.total : 0, due: pay.paid ? 0 : quote.total, payNow: quote.total, method: pay.label, walletUsed: pay.method === 'wallet' ? quote.total : 0, creditUsed: pay.method === 'credit' ? quote.total : 0,
      status: pay.paid ? 'Supplier pending' : 'Payment pending', paymentStatus: pay.paid ? 'Success' : 'Initiated', createdAt: now, createdOffset: 0,
      lines: quote.lines, gst: quote.gst, tcs: quote.tcs, discount: 0, retailTotal, margin: Math.max(0, retailTotal - quote.total),
      travellers, payments: pay.paid ? [{ id: 'pay_' + Math.random().toString(36).slice(2, 12).toUpperCase(), at: now, atOffset: 0, amount: quote.total, method: pay.label, status: 'Success' }] : [],
      timeline: [{ at: now, status: 'Draft', note: `Booking created by ${c.s.name} (${c.p.company})` }, ...(pay.paid ? [{ at: now, status: 'Paid', note: `${fmt.inr(quote.total)} paid via ${pay.label}` }, { at: now, status: 'Supplier pending', note: 'Hotels and transfers being confirmed (usually within 24 h)' }] : [{ at: now, status: 'Payment pending', note: `Awaiting ${fmt.inr(quote.total)} via ${pay.label}` }])],
      owner: 'U-012',
    };
    await api.create('bookings', rec); // API: POST /api/v1/b2b/bookings
    const docs = travellers.filter((t) => t.file);
    for (const t of docs) await api.create('documents', { id: api.nextId('D-', 8840), bookingId: id, customerId: null, customer: customer.name, traveller: t.name, type: t.docType || 'Passport', file: t.file, number: t.passport || '', status: 'Uploaded', uploadedOffset: 0, createdAt: now });
    if (cart.type === 'package' && cart.depId) {
      const p = D.packages.find((x) => x.id === cart.id);
      if (p) await api.update('packages', p.id, { departures: p.departures.map((d) => (d.id === cart.depId ? { ...d, seatsLeft: Math.max(0, d.seatsLeft - info.adults - info.children) } : d)) });
    }
    return rec;
  }

  /** CRM → partner: a lead created from a B2B enquiry drives that enquiry's status (sales moves the lead → partner sees it). */
  async function syncEnquiries(c) {
    const [{ data: es }, { data: ls }] = await Promise.all([api.get('enquiries', {}, { delay: false }), api.get('leads', {}, { delay: false })]);
    for (const x of es.filter((r) => r.partnerId === c.p.id && r.leadId && ['New', 'In review'].includes(r.status))) {
      const l = ls.find((y) => y.id === x.leadId);
      if (!l) continue;
      const th = (t) => [...x.thread, { by: 'staff', atOffset: 0, text: t }];
      if (l.stage === 'Contacted' && x.status === 'New') await api.update('enquiries', x.id, { status: 'In review', thread: th('Hi — a planner has picked this up and is shaping the itinerary.') });
      else if (l.stage === 'Quoted') {
        const total = Math.max(25000, Math.round(((x.budget || 150000) * 0.94) / 500) * 500), sub = Math.round(total / 1.05 / 10) * 10, a = Math.round((sub * 0.86) / 10) * 10;
        await api.update('enquiries', x.id, { status: 'Quoted', quote: { total, validOffset: 7, consultant: l.assignedTo || 'U-007', lines: [{ label: `${x.destination} · ${x.nights}N holiday (net)`, amount: a }, { label: 'Transfers & sightseeing', amount: sub - a }, { label: 'GST 5%', amount: total - sub }], note: 'Net rates for your pricing group. Hotels subject to availability at confirmation.' }, thread: th(`Quotation sent: ₹${total.toLocaleString('en-IN')} net. Valid for 7 days.`) });
      } else if (l.stage === 'Lost') await api.update('enquiries', x.id, { status: 'Rejected', thread: th(`Sorry — we can't take this one${l.lostReason ? ': ' + l.lostReason : '.'}`) });
    }
  }

  async function notifications(c) {
    const [{ data: bs }, { data: ts }] = await Promise.all([api.get('bookings', {}, { delay: false }), api.get('topups', {}, { delay: false })]);
    const mine = bs.filter((b) => b.partnerId === c.p.id).sort((a, b) => (b.createdOffset ?? 0) - (a.createdOffset ?? 0));
    const out = [];
    (await api.get('enquiries', {}, { delay: false })).data.filter((x) => x.partnerId === c.p.id && x.status === 'Quoted' && x.quote && x.quote.validOffset >= 0).slice(0, 3).forEach((x) => out.push({ i: 'file-text', t: `Quotation for ${x.id}`, d: `${x.customer} · ${fmt.inr(x.quote.total)} net`, href: `enquiry.html?id=${x.id}` }));
    mine.filter((b) => ['Action required', 'Amendment requested', 'Cancel requested'].includes(b.status)).forEach((b) => out.push({ i: 'triangle-alert', t: `${b.id} · ${b.status}`, d: b.actionNote || b.title, href: `booking.html?id=${b.id}` }));
    mine.filter((b) => b.status === 'Confirmed').slice(0, 2).forEach((b) => out.push({ i: 'badge-check', t: `${b.id} confirmed`, d: `${b.title} · voucher ready`, href: `booking.html?id=${b.id}` }));
    ts.filter((t) => t.partnerId === c.p.id).slice(0, 3).forEach((t) => out.push({ i: t.status === 'Approved' ? 'wallet' : 'clock', t: `Top-up ${t.status.toLowerCase()}`, d: `${fmt.inr(t.amount)} · ${t.mode}`, href: 'wallet.html' }));
    if (c.w.credit && c.avail / c.w.credit < 0.2) out.push({ i: 'credit-card', t: 'Credit almost used', d: `${fmt.inr(c.avail)} left of ${fmt.inr(c.w.credit)}`, href: 'credit.html' });
    return out;
  }

  async function shell() {
    if (document.body.dataset.app !== 'b2b' || !document.querySelector('.app')) return;
    const c = await ctx();
    await syncEnquiries(c);
    const app = document.querySelector('.app');
    const dash = document.querySelector('.sidebar__link[data-nav-link="dashboard"]');
    if (dash) dash.href = paths.url(`b2b/${c.s.role === 'partner' ? 'partner' : 'agent'}-dashboard.html`);
    const scrim = Object.assign(document.createElement('button'), { className: 'app-scrim', type: 'button' });
    scrim.setAttribute('aria-label', 'Close navigation');
    scrim.addEventListener('click', () => app.classList.remove('is-nav-open'));
    app.appendChild(scrim);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') app.classList.remove('is-nav-open'); });
    const acts = document.querySelector('.topbar__actions');
    acts.insertAdjacentHTML('afterbegin', `<a class="wallet-chip" href="${paths.url('b2b/wallet.html')}" aria-label="Wallet balance">${I('wallet')}<span><small>Wallet</small><strong>${fmt.inr(c.w.balance || 0)}</strong></span></a>`);
    const search = document.querySelector('[data-global-search]');
    if (search) { search.placeholder = 'Search packages, e.g. Bali, Dubai…'; search.closest('.input-group').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && search.value.trim()) location.href = paths.url(`b2b/packages.html?q=${encodeURIComponent(search.value.trim())}`); }); }
    const bell = acts.querySelector('[data-notifications]');
    const list = await notifications(c);
    if (bell && list.length) bell.insertAdjacentHTML('beforeend', `<span class="notif-dot" aria-hidden="true">${list.length}</span>`);
    bell?.addEventListener('click', () => ui.modal({ title: 'Notifications', body: list.length ? `<ul class="mini-list">${list.map((n) => `<li><div>${I(n.i)} <strong>${e(n.t)}</strong><small class="text-muted">${e(n.d)}</small></div><div class="mini-list__end"><a class="link text-sm" href="${n.href}">Open</a></div></li>`).join('')}</ul>` : '<p class="text-muted m-0">You’re all caught up.</p>' }));
    if (!c.active) document.querySelector('main')?.insertAdjacentHTML('afterbegin', `<p class="alert alert--danger" role="alert">${I('ban')} ${e(canBook(c).msg)}</p>`);
    ui.bind(acts);
  }
  TCV.ready(shell);
  const img = (base, w) => `${paths.url(base)}-${w}.webp`;
  /** Phones: wide tables become stacked cards — each cell carries its column name (see pages/b2b.css). */
  let labelQueued = false;
  const labelCells = () => {
    labelQueued = false;
    document.querySelectorAll('table.table').forEach((t) => {
      const heads = [...(t.tHead?.rows[0]?.cells || [])].map((c) => c.textContent.trim());
      t.querySelectorAll('tbody tr').forEach((tr) => [...tr.cells].forEach((td, i) => { if (!td.dataset.label && heads[i]) td.dataset.label = heads[i]; }));
    });
  };
  new MutationObserver(() => { if (!labelQueued) { labelQueued = true; requestAnimationFrame(labelCells); } }).observe(document.documentElement, { childList: true, subtree: true });
  /** The same cart priced at retail (what the customer pays) — net fields swapped for retail ones. */
  const retailCart = (cart) => ({ ...cart, pricePP: cart.retailPP ?? cart.pricePP, price: cart.retailPrice ?? cart.price, fare: cart.retailFare ?? cart.fare, flight: cart.flight ? { ...cart.flight, fare: cart.flight.retailFare ?? cart.flight.fare } : null });

  TCV.b2b = { retailCart, syncEnquiries, img, ctx, refresh, net, canBook, rules, writeBooking, I, session, notifications };
})(window.TCV);
