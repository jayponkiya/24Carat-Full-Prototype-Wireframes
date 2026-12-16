/**
 * router-guard.js — fake auth + role-based access (demo only, no real security).
 *  <body data-app="crm" data-auth="required" data-perm="leads">
 * Sessions are stored per app in tcv_session = { b2c:{...}, b2b:{...}, crm:{...} }
 * so a presenter can be logged into all three apps at once.
 */
(function (TCV) {
  'use strict';
  const LOGIN = { b2c: 'b2c/login.html', b2b: 'b2b/login.html', crm: 'crm/login.html' };

  /** Default CRM permission matrix (PDF §9). Phase 8 Roles screen overrides via tcv_role_perms. */
  const DEFAULT_PERMS = {
    admin: ['dashboard', 'tasks', 'leads', 'customers', 'partners', 'packages', 'destinations', 'tags', 'custom_packages', 'vehicles', 'pricing', 'bookings', 'documents', 'wallet', 'content', 'reports', 'employees', 'roles', 'settings', 'audit', 'addons'],
    manager: ['dashboard', 'tasks', 'leads', 'customers', 'partners', 'packages', 'destinations', 'tags', 'custom_packages', 'vehicles', 'pricing', 'bookings', 'documents', 'wallet', 'content', 'reports', 'employees', 'audit', 'addons'],
    sales: ['dashboard', 'tasks', 'leads', 'customers', 'packages', 'custom_packages', 'bookings', 'reports', 'addons'],
    operations: ['dashboard', 'tasks', 'customers', 'partners', 'bookings', 'documents', 'wallet', 'vehicles', 'custom_packages', 'addons'],
  };

  const sessions = () => TCV.store.get('session', {}) || {};
  const perms = () => ({ ...DEFAULT_PERMS, ...(TCV.store.get('role_perms') || {}) });

  const auth = {
    DEFAULT_PERMS,
    session: (app = document.body.dataset.app) => sessions()[app] || null,
    can(perm, app = 'crm') {
      const s = auth.session(app);
      return !!s && (perms()[s.role] || []).includes(perm);
    },
    /** Returns { ok, user?, error? }. Credentials checked against data/users.json. */
    async login(email, password, app) {
      const { data: users } = await TCV.api.get('users');
      const user = users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
      if (!user || user.password !== password) return { ok: false, error: 'Incorrect email or password. Please try again.' };
      if (['rejected', 'suspended'].includes(user.status)) return { ok: false, error: user.status === 'rejected' ? 'This account application was not approved. Contact partners@24caratvacations.com.' : 'This account is suspended. Contact your relationship manager.' };
      if (app && user.app !== app) return { ok: false, error: `This account belongs to the ${user.app.toUpperCase()} app. Use the matching login page.` };
      const status = TCV.store.get('patched_users', {})[user.id]?.status || user.status;
      const s = { id: user.id, role: user.role, name: user.name, email: user.email, avatar: user.avatar, company: user.company || null, status, refId: user.refId || null, at: new Date().toISOString() };
      TCV.store.update('session', (all) => ({ ...(all || {}), [user.app]: s }), {});
      return { ok: true, user: { ...user, status }, landing: status === 'pending' ? 'b2b/pending.html' : /pending\.html$/.test(user.landing) ? `b2b/${user.role}-dashboard.html` : user.landing };
    },
    logout(app = document.body.dataset.app) {
      TCV.store.update('session', (all) => { const n = { ...(all || {}) }; delete n[app]; return n; }, {});
      location.href = TCV.paths.url(LOGIN[app] || 'index.html');
    },
    loginUrl: (app) => TCV.paths.url(LOGIN[app]) + '?next=' + encodeURIComponent(TCV.paths.current() + location.search),
    /** Run on every page load (sync, before includes, to avoid a flash). */
    check() {
      const b = document.body.dataset;
      if (b.auth !== 'required') return true;
      const s = auth.session(b.app);
      if (!s) { location.replace(auth.loginUrl(b.app)); return false; }
      if (b.app === 'b2b' && s.status === 'pending' && !/pending\.html$/.test(location.pathname)) {
        location.replace(TCV.paths.url('b2b/pending.html')); return false;
      }
      if (b.perm && b.app === 'crm' && !auth.can(b.perm)) {
        location.replace(TCV.paths.url('crm/dashboard.html') + '?denied=' + encodeURIComponent(b.perm)); return false;
      }
      return true;
    },
    /** Hide [data-perm] items the current role can't access (CRM sidebar, quick-add…). */
    applyPerms(scope = document) {
      if (document.body.dataset.app !== 'crm') return;
      scope.querySelectorAll('[data-perm]:not(body)').forEach((el) => { el.hidden = !auth.can(el.dataset.perm); });
    },
    /** Fill [data-session="name|email|role|company|initials"] and avatar images. */
    paintSession(scope = document) {
      const s = auth.session();
      if (s && document.body.dataset.app === 'b2c') {
        const saved = TCV.store.get('avatar_' + (s.refId || s.email || 'me'));
        if (saved) s.avatar = saved;
      }
      scope.querySelectorAll('[data-session]').forEach((el) => {
        const k = el.dataset.session;
        if (!s) return;
        if (k === 'avatar' && el.tagName === 'IMG') {
          if (s.avatar) el.src = String(s.avatar).startsWith('data:') ? s.avatar : TCV.paths.url(s.avatar);
          return;
        }
        el.textContent = k === 'initials' ? TCV.fmt.initials(s.name) : k === 'role' ? s.role.replace(/^\w/, (c) => c.toUpperCase()) : s[k] || '';
      });
      document.documentElement.classList.toggle('is-logged-in', !!s);
      // Bind once via delegation so every portal logout control works (topbar, sidebar, menus).
      if (!document.documentElement.dataset.logoutBound) {
        document.documentElement.dataset.logoutBound = '1';
        document.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-logout]');
          if (!btn) return;
          e.preventDefault();
          auth.logout(document.body.dataset.app);
        });
      }
    },
  };
  TCV.auth = auth;
})(window.TCV);
