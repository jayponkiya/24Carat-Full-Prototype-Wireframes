/** CRM staff login (role demo chips, ?next redirect, wrong-password + wrong-app errors) and forgot password. API: POST /api/v1/staff/login */
TCV.ready(({ ui, auth, paths, motion }) => {
  const $ = (s) => document.querySelector(s);
  const page = document.body.dataset.nav;
  const next = new URLSearchParams(location.search).get('next');
  if (window.gsap && !motion.reduced) gsap.from('.auth__card > *', { autoAlpha: 0, y: 16, stagger: 0.06, duration: 0.45, clearProps: 'all' });
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-pw-toggle]');
    if (!t) return;
    const inp = t.parentElement.querySelector('input');
    inp.type = inp.type === 'password' ? 'text' : 'password';
    t.setAttribute('aria-label', inp.type === 'password' ? 'Show password' : 'Hide password');
  });
  if (page === 'login') {
    const s = auth.session('crm');
    if (s) { ui.toast(`Already signed in as ${s.name}.`); setTimeout(() => (location.href = next ? paths.url(next) : paths.url('crm/dashboard.html')), 700); }
    const form = $('[data-login]');
    document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => { form.email.value = b.dataset.demo; form.password.value = 'Demo@123'; form.querySelector('[type=submit]').focus(); }));
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const err = $('[data-login-err]');
      err.hidden = true;
      const r = await ui.busy(form.querySelector('[type=submit]'), async () => { await new Promise((x) => setTimeout(x, 450)); return auth.login(data.email, data.password, 'crm'); });
      if (!r.ok) { err.textContent = r.error; err.hidden = false; form.password.value = ''; form.password.focus(); return; }
      TCV.store.push('created_audit', { id: 'AU-' + Date.now().toString(36), at: new Date().toISOString(), user: r.user.id, userName: r.user.name, role: r.user.role, action: 'Logged in', entity: 'Session', entityId: r.user.id, detail: 'CRM web' });
      location.href = next ? paths.url(next) : paths.url(r.landing);
    });
  }
  if (page === 'forgot-password') {
    const form = $('[data-forgot]');
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      await ui.busy(form.querySelector('[type=submit]'), () => new Promise((r) => setTimeout(r, 600)));
      $('[data-sent-to]').textContent = data.email;
      $('[data-state=form]').hidden = true;
      $('[data-state=sent]').hidden = false;
      $('[data-state=sent] h2').focus?.();
    });
  }
});
