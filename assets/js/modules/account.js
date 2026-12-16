/**
 * account.js — shared customer-account helpers (B2C "My Account" area).
 *   TCV.acct.bookings()      → the signed-in customer's bookings (seed + created + patches), normalised
 *   TCV.acct.bucket(b)       → 'upcoming' | 'past' | 'cancelled'
 *   TCV.acct.badge(status)   → status badge HTML (booking / payment / document / custom-package lifecycles)
 *   TCV.acct.shell(active)   → sidebar (desktop) + bottom tab bar (mobile) + notifications bell
 *   TCV.acct.notifications() / wallet() / ledger()
 * API: GET /api/v1/me/bookings · /me/wallet · /me/notifications · /me/custom-packages
 */
(function (TCV) {
  'use strict';
  const { fmt, store, api, paths } = TCV;
  const e = fmt.escape;
  const I = (n, c = 'icon--sm') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;

  const me = () => TCV.auth.session('b2c') || {};
  const mine = (r) => r.customerId === me().refId || (!!r.email && r.email === me().email);
  const at = (x) => (x.at ? new Date(x.at) : fmt.toDate(x.atOffset ?? 0));

  function normalise(b) {
    const start = b.travelDate ? new Date(b.travelDate) : fmt.toDate(b.travelOffset ?? 30);
    const end = new Date(start.getTime() + (b.nights || 0) * 864e5);
    return { ...b, start, end, timeline: (b.timeline || []).map((t) => ({ ...t, date: at(t) })), payments: (b.payments || []).map((p) => ({ ...p, date: at(p) })), created: b.createdAt ? new Date(b.createdAt) : fmt.toDate(b.createdOffset ?? 0), due: b.due ?? Math.max(0, (b.amount || 0) - (b.paid || 0)) };
  }
  async function bookings() {
    const { data } = await api.get('bookings', {}, { delay: false });
    return data.filter(mine).map(normalise).sort((a, b) => a.start - b.start);
  }
  async function booking(id) {
    const { data } = await api.get('bookings', {}, { delay: false });
    const b = data.find((x) => x.id === id);
    return b && mine(b) ? normalise(b) : null;
  }
  function bucket(b) {
    if (['Cancelled'].includes(b.status)) return 'cancelled';
    if (b.status === 'Completed' || b.end < fmt.toDate(0)) return 'past';
    return 'upcoming';
  }
  async function quotes() {
    const { data } = await api.get('custompackages', {}, { delay: false });
    return data.filter(mine).map((c) => ({ ...c, created: c.createdAt ? new Date(c.createdAt) : fmt.toDate(c.createdOffset ?? 0), start: fmt.toDate(c.travelOffset ?? 30) }));
  }

  const TONE = {
    Confirmed: 'success', Completed: 'primary', Paid: 'success', Success: 'success', Verified: 'success', Accepted: 'success', Booked: 'success', Active: 'success',
    'Payment pending': 'warning', 'Supplier pending': 'info', 'Partially paid': 'warning', Pending: 'warning', Initiated: 'warning', 'Under review': 'info', 'In review': 'info', Uploaded: 'info', Requested: 'info', Quoted: 'gold',
    'Action required': 'danger', Failed: 'danger', Rejected: 'danger', 'Rejected–re-upload': 'danger', Cancelled: 'danger', Expired: '', Draft: '',
    'Amendment requested': 'warning', 'Cancel requested': 'warning', Refunded: 'primary', 'Partially refunded': 'primary',
  };
  const badge = (s) => `<span class="badge badge--${TONE[s] || 'primary'} badge--dot">${e(s)}</span>`;

  // Demo: only the seeded customer has wallet credits; new sign-ups start at ₹0.
  function wallet() { return me().refId === 'C-5512' ? store.get('wallet', { balance: 4500 }) : { balance: 0 }; }
  async function ledger() {
    const { data } = await api.get('ledger', {}, { delay: false });
    const seed = data.filter((l) => l.wallet === 'W-' + (me().refId || 'C-5512')).map((l) => ({ ...l, date: l.createdAt ? new Date(l.createdAt) : fmt.toDate(l.at) }));
    const local = (store.get('created_ledger', []) || []).filter((l) => l.owner === me().refId && !l.wallet).map((l) => ({ id: l.id, type: l.type === 'debit' ? 'Debit' : 'Credit', reason: l.note, amount: l.amount, ref: l.ref, date: new Date(l.createdAt) }));
    return [...local, ...seed].sort((a, b) => b.date - a.date);
  }

  /* ---------- notifications ---------- */
  async function notifications() {
    const bs = await bookings();
    const qs = await quotes();
    const n = [];
    bs.forEach((b) => {
      const last = b.timeline[b.timeline.length - 1];
      if (b.status === 'Action required') n.push({ id: 'n-' + b.id + '-act', icon: 'triangle-alert', tone: 'danger', title: `Action needed on ${b.id}`, text: b.actionNote || 'Please check your trip', href: `trip.html?id=${b.id}&tab=travellers`, date: last?.date || b.created });
      else if (bucket(b) === 'upcoming' && last) n.push({ id: 'n-' + b.id + '-' + last.status, icon: 'circle-check', tone: 'success', title: `${b.title}: ${last.status}`, text: last.note, href: `trip.html?id=${b.id}`, date: last.date });
      if (b.due > 0 && bucket(b) === 'upcoming') n.push({ id: 'n-' + b.id + '-due', icon: 'wallet', tone: 'warning', title: `Balance ${fmt.inr(b.due)} due`, text: `${b.title} · pay by ${fmt.date(new Date(b.start.getTime() - 21 * 864e5))}`, href: `trip.html?id=${b.id}&tab=payments`, date: b.created });
    });
    qs.filter((q) => q.status === 'Quoted').forEach((q) => n.push({ id: 'n-' + q.id, icon: 'file-text', tone: 'gold', title: `Quotation ready · ${q.id}`, text: `${fmt.inr(q.quoteAmount)} · valid ${q.quote ? 'till ' + fmt.date(q.quote.validOffset) : '7 days'}`, href: `quote.html?id=${q.id}`, date: fmt.toDate(q.quote?.sentOffset ?? -1) }));
    n.push({ id: 'n-wallet-cb', icon: 'gift', tone: 'primary', title: '₹2,500 credited to your wallet', text: 'Refund for TCV-10447 — use it on your next booking', href: 'wallet.html', date: fmt.toDate(-11) });
    const read = store.get('notif_read', []);
    return n.sort((a, b) => b.date - a.date).slice(0, 8).map((x) => ({ ...x, read: read.includes(x.id) }));
  }

  /* ---------- shell ---------- */
  const NAV = [
    ['trips', 'My trips', 'luggage', 'trips.html'],
    ['quotes', 'Quotations', 'file-text', 'trips.html?tab=custom'],
    ['wallet', 'Wallet', 'wallet', 'wallet.html'],
    ['wishlist', 'Wishlist', 'heart', 'wishlist.html'],
    ['profile', 'Profile & travellers', 'user', 'profile.html'],
  ];
  async function shell(active) {
    const s = me();
    const side = document.querySelector('[data-acct-side]');
    const w = wallet();
    if (side) {
      side.innerHTML = `<div class="acct-card"><img class="avatar avatar--lg" src="${paths.url(s.avatar || 'assets/images/avatars/avatar-f-02-160.webp')}" width="64" height="64" alt=""><div><strong>${e(s.name || '')}</strong><small>${e(s.email || '')}</small></div></div>
        <a class="acct-wallet" href="wallet.html">${I('wallet')}<span><small>Wallet balance</small><strong>${fmt.inr(w.balance)}</strong></span>${I('chevron-right')}</a>
        <nav aria-label="My account"><ul class="acct-nav" role="list">${NAV.map(([k, l, ic, h]) => `<li><a href="${h}" ${k === active ? 'aria-current="page"' : ''}>${I(ic, '')}${l}</a></li>`).join('')}<li><button type="button" data-logout>${I('log-out', '')}Log out</button></li></ul></nav>
        <div class="acct-help">${I('headset', '')}<div><strong>Need help?</strong><small>24×7 · <a href="tel:+919825024024">+91 98250 24024</a></small></div></div>`;
      side.querySelector('[data-logout]').addEventListener('click', () => TCV.auth.logout('b2c'));
    }
    const bar = document.createElement('nav');
    bar.className = 'acct-tabbar';
    bar.setAttribute('aria-label', 'Account sections');
    bar.innerHTML = [['trips', 'Trips', 'luggage', 'trips.html'], ['wallet', 'Wallet', 'wallet', 'wallet.html'], ['wishlist', 'Saved', 'heart', 'wishlist.html'], ['profile', 'Profile', 'user', 'profile.html']].map(([k, l, ic, h]) => `<a href="${h}" ${k === active ? 'aria-current="page"' : ''}>${I(ic, '')}<span>${l}</span></a>`).join('');
    document.body.appendChild(bar);
    document.body.classList.add('has-tabbar');
    await bell();
  }
  async function bell() {
    const host = document.querySelector('[data-notif]');
    if (!host) return;
    const list = await notifications();
    const unread = list.filter((x) => !x.read).length;
    host.innerHTML = `<div class="dropdown notif" data-dropdown><button class="icon-btn icon-btn--count" type="button" data-dropdown-toggle aria-label="Notifications${unread ? `, ${unread} unread` : ''}">${I('bell', '')}${unread ? `<span class="count-badge">${unread}</span>` : ''}</button>
      <div class="dropdown__menu notif__menu" role="menu"><div class="notif__head"><strong>Notifications</strong>${unread ? '<button type="button" class="link" data-read-all>Mark all read</button>' : ''}</div>
      ${list.map((n) => `<a class="dropdown__item notif__item ${n.read ? '' : 'is-unread'}" role="menuitem" href="${n.href}" data-nid="${n.id}"><span class="notif__ico notif__ico--${n.tone}">${I(n.icon)}</span><span><strong>${e(n.title)}</strong><small>${e(n.text || '')}</small><small class="notif__time">${fmt.ago(n.date)}</small></span></a>`).join('')}</div></div>`;
    TCV.ui.bind(host);
    host.addEventListener('click', (ev) => {
      const item = ev.target.closest('[data-nid]');
      if (item) store.update('notif_read', (r) => [...new Set([...(r || []), item.dataset.nid])], []);
      if (ev.target.closest('[data-read-all]')) { ev.preventDefault(); store.set('notif_read', list.map((x) => x.id)); bell(); TCV.ui.toast('All caught up.', { type: 'success' }); }
    }, { once: true });
  }

  TCV.acct = { bookings, booking, bucket, quotes, badge, wallet, ledger, notifications, shell, normalise, me, I };
})(window.TCV);
