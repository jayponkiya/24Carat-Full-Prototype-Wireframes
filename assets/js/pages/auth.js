/**
 * B2C auth — login (redirects back to ?next), register → check-email → verify → welcome,
 * forgot password → email sent → reset (token expiry) → done. Demo only: accounts live in localStorage.
 * API: POST /api/v1/auth/login · /auth/register · /auth/verify · /auth/forgot · /auth/reset
 */
TCV.ready(async ({ ui, api, auth, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const page = document.body.dataset.nav;
  const params = new URLSearchParams(location.search);
  const next = params.get('next');
  const state = (name) => $$('[data-state]').forEach((el) => {
    el.hidden = el.dataset.state !== name;
    if (!el.hidden) { const h = $('h1, h2', el); h?.setAttribute('tabindex', '-1'); h?.focus(); if (window.gsap && !TCV.motion.reduced) gsap.from(el.children, { autoAlpha: 0, y: 14, stagger: 0.05, duration: 0.4, clearProps: 'all' }); }
  });
  const goNext = (landing = 'b2c/account/trips.html') => { location.href = next ? paths.url(next) : paths.url(landing); };
  $$('[data-keep-next]').forEach((a) => { if (next) a.href += '?next=' + encodeURIComponent(next); });
  if (window.gsap && !TCV.motion.reduced) { gsap.from('.auth__card > *', { autoAlpha: 0, y: 18, stagger: 0.06, duration: 0.5, clearProps: 'all' }); gsap.from('.auth__visual img', { scale: 1.12, duration: 2.4, ease: 'power2.out' }); }

  /* Show / hide password + strength meter */
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-pw-toggle]');
    if (!t) return;
    const inp = t.parentElement.querySelector('input');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    t.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    t.innerHTML = `<svg class="icon icon--sm" aria-hidden="true"><use href="#i-${show ? 'eye-off' : 'eye'}"></use></svg>`;
  });
  const meter = $('[data-pw-meter]');
  if (meter) {
    const inp = $('[data-rule="strong"]');
    const LBL = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
    inp.addEventListener('input', () => {
      const v = inp.value;
      const s = !v ? 0 : Math.min(4, (v.length >= 8) + /[a-z]/.test(v) * 0.5 + /[A-Z]/.test(v) * 0.5 + /\d/.test(v) + /[^\w]/.test(v) + (v.length >= 12));
      const n = Math.floor(s);
      meter.dataset.level = n;
      $('small', meter).textContent = v ? `${LBL[n]} password` : 'Use 8+ characters with a number and a symbol';
    });
  }
  const findUser = async (email) => { const { data } = await api.get('users', {}, { delay: false }); return data.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase()); };

  /* ---------- login ---------- */
  if (page === 'login') {
    const s = auth.session('b2c');
    if (s && !params.get('switch')) { ui.toast(`You’re already signed in as ${s.name}.`, { title: 'Welcome back' }); setTimeout(() => goNext(), 900); }
    if (params.get('reset') === 'done') ui.toast('Password updated — log in with your new password.', { type: 'success' });
    const form = $('[data-login]');
    if (params.get('email')) form.email.value = params.get('email');
    $('[data-demo]').addEventListener('click', (ev) => { form.email.value = ev.currentTarget.dataset.demo; form.password.value = 'Demo@123'; form.password.focus(); });
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const err = $('[data-login-err]');
      err.hidden = true;
      const r = await ui.busy(form.querySelector('[type=submit]'), async () => { await new Promise((x) => setTimeout(x, 500)); return auth.login(data.email, data.password, 'b2c'); });
      if (!r.ok) {
        const u = await findUser(data.email);
        err.innerHTML = r.error + (u?.app && u.app !== 'b2c' ? ` <a class="link" href="${paths.url(u.app + '/login.html')}">Go to ${u.app.toUpperCase()} login</a>` : '');
        err.hidden = false;
        form.password.value = '';
        form.password.focus();
        return;
      }
      if (r.user.status === 'unverified') {
        store.update('session', (all) => { const n = { ...(all || {}) }; delete n.b2c; return n; }, {});
        err.innerHTML = 'Please verify your email first. <a class="link" href="register.html">Start again</a>';
        err.hidden = false;
        return;
      }
      ui.toast(`Welcome back, ${r.user.name.split(' ')[0]}!`, { type: 'success' });
      setTimeout(() => goNext(r.landing), 400);
    });
  }

  /* ---------- register ---------- */
  if (page === 'register') {
    const form = $('[data-register]');
    let user;
    let resendT;
    const startResend = () => {
      let n = 30;
      const b = $('[data-resend]');
      b.disabled = true;
      clearInterval(resendT);
      resendT = setInterval(() => { n -= 1; $('[data-resend-timer]').textContent = n > 0 ? `in ${n}s` : ''; if (n <= 0) { clearInterval(resendT); b.disabled = false; } }, 1000);
    };
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const err = $('[data-reg-err]');
      err.hidden = true;
      if (await findUser(data.email)) { err.innerHTML = `An account with this email already exists. <a class="link" href="login.html?email=${encodeURIComponent(data.email)}">Log in instead</a>`; err.hidden = false; return; }
      await ui.busy(form.querySelector('[type=submit]'), async () => {
        const refId = api.nextId('C-', 5600);
        user = { id: api.nextId('U-', 100), email: data.email.trim().toLowerCase(), password: data.password, role: 'customer', app: 'b2c', name: data.name.trim(), phone: data.phone, avatar: null, landing: 'b2c/account/trips.html', status: 'unverified', refId };
        await api.create('users', user);
        await api.create('customers', { id: refId, name: user.name, email: user.email, phone: data.phone, city: '', createdOffset: 0, bookings: 0, lifetimeValue: 0, walletBalance: 0, tags: ['New', 'Website signup'], marketing: !!data.offers });
      });
      $('[data-sent-to]').textContent = user.email;
      $('[data-sent-name]').textContent = user.name.split(' ')[0];
      state('sent');
      startResend();
    });
    $('[data-resend]').addEventListener('click', () => { ui.toast(`Verification email re-sent to ${user.email}.`, { type: 'success' }); startResend(); });
    $('[data-change-email]').addEventListener('click', () => state('form'));
    $('[data-verify]').addEventListener('click', async (ev) => {
      await ui.busy(ev.currentTarget, async () => {
        await api.update('users', user.id, { status: 'active', verifiedAt: new Date().toISOString() });
        await auth.login(user.email, user.password, 'b2c');
      });
      $('[data-welcome-name]').textContent = user.name.split(' ')[0];
      if (next) $('[data-welcome-next]').href = paths.url(next), ($('[data-welcome-next]').textContent = 'Continue to checkout');
      state('welcome');
      ui.toast('Email verified — you’re signed in.', { type: 'success' });
    });
    $('[data-copy-code]').addEventListener('click', () => { navigator.clipboard?.writeText('FIRSTTRIP'); store.set('coupon', 'FIRSTTRIP'); ui.toast('FIRSTTRIP copied — it’ll be applied at checkout.', { type: 'success' }); });
  }

  /* ---------- forgot ---------- */
  if (page === 'forgot-password') {
    const form = $('[data-forgot]');
    if (params.get('email')) form.email.value = params.get('email');
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      await ui.busy(form.querySelector('[type=submit]'), () => new Promise((r) => setTimeout(r, 700)));
      $('[data-sent-to]').textContent = data.email;
      $('[data-reset-link]').href = `reset-password.html?email=${encodeURIComponent(data.email)}&token=${Date.now().toString(36)}`;
      state('sent');
    });
  }

  /* ---------- reset ---------- */
  if (page === 'reset-password') {
    const email = params.get('email');
    const token = params.get('token');
    const issued = token ? parseInt(token, 36) : 0;
    if (!email || !issued || Date.now() - issued > 30 * 60e3) { state('expired'); return; }
    $('[data-reset-email]').textContent = email;
    const form = $('[data-reset]');
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      await ui.busy(form.querySelector('[type=submit]'), async () => {
        const u = await findUser(email);
        if (u) await api.update('users', u.id, { password: data.password });
      });
      $('[data-login-after]').href = `login.html?email=${encodeURIComponent(email)}&reset=done`;
      state('done');
    });
  }
});
