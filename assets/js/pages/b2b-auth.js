/**
 * B2B auth: login (demo chips, ?next, pending → pending.html, rejected/suspended errors), forgot password,
 * register (agent / partner, GST + PAN validation → partner record "Pending approval" + user for the CRM queue),
 * check-email (verify link demo → auto sign-in), pending (status check; approval in CRM unlocks the portal).
 * API: POST /api/v1/b2b/auth/login · /register · /verify-email · GET /api/v1/b2b/me
 */
TCV.ready(async ({ ui, auth, paths, motion, api, store, fmt }) => {
  const $ = (s) => document.querySelector(s);
  const page = document.body.dataset.nav;
  const next = new URLSearchParams(location.search).get('next');
  if (window.gsap && !motion.reduced) {
    gsap.fromTo('.auth__card > *', { opacity: 0, y: 16 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.45, clearProps: 'all', ease: 'power2.out' });
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-pw-toggle]');
    if (!t) return;
    const inp = t.parentElement.querySelector('input');
    inp.type = inp.type === 'password' ? 'text' : 'password';
    t.setAttribute('aria-label', inp.type === 'password' ? 'Show password' : 'Hide password');
  });
  const dashFor = (u) => `b2b/${u.role === 'partner' ? 'partner' : 'agent'}-dashboard.html`;
  const go = (r) => {
    const dest = r.user.status === 'pending' ? 'b2b/pending.html' : (next && !/pending/i.test(next) ? next : r.landing);
    location.href = paths.url(dest.endsWith('.html') || dest.includes('.') ? dest : `${dest}.html`);
  };

  if (page === 'login') {
    const s = auth.session('b2b');
    if (s) { ui.toast(`Already signed in as ${s.name}.`); setTimeout(() => (location.href = paths.url(s.status === 'pending' ? 'b2b/pending.html' : dashFor(s))), 700); }
    const form = $('[data-login]');
    const fillDemo = (email) => { form.email.value = email; form.password.value = 'Demo@123'; form.querySelector('[type=submit]').focus(); };
    document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => fillDemo(b.dataset.demo)));
    // Coming from /b2b/pending without a session → prefill the pending demo account
    if (/pending/i.test(next || '')) fillDemo('pending@demo.24carat.in');
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      const err = $('[data-login-err]');
      err.hidden = true;
      const r = await ui.busy(form.querySelector('[type=submit]'), async () => { await new Promise((x) => setTimeout(x, 450)); return auth.login(data.email, data.password, 'b2b'); });
      if (!r.ok) { err.textContent = r.error; err.hidden = false; form.password.value = ''; form.password.focus(); return; }
      go(r);
    });
  }
  if (page === 'forgot-password') {
    const form = $('[data-forgot]');
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      await ui.busy(form.querySelector('[type=submit]'), () => new Promise((r) => setTimeout(r, 600)));
      $('[data-sent-to]').textContent = data.email;
      $('[data-state=form]').hidden = true; $('[data-state=sent]').hidden = false;
      $('[data-state=sent] h2').focus();
    });
  }
  if (page === 'register') {
    const form = $('[data-register]');
    const err = $('[data-reg-err]');
    form.gstin.addEventListener('input', () => { form.gstin.value = form.gstin.value.toUpperCase(); });
    form.pan.addEventListener('input', () => { form.pan.value = form.pan.value.toUpperCase(); });
    // Demo guide F6 (?demo=1) — prefill a fresh agency application (unique GST/email each open)
    if (new URLSearchParams(location.search).has('demo')) {
      const n = String(Date.now()).slice(-4);
      const pan = `AABCT${n}K`;
      form.kind.value = 'agent';
      form.querySelector('[name=kind][value=agent]').checked = true;
      form.company.value = 'Horizon Demo Travels';
      form.name.value = 'Karan Mehta';
      form.phone.value = '+91 98765 40123';
      form.email.value = `horizon.demo.${n}@skylineholidays.in`;
      form.gstin.value = `27${pan}1Z5`;
      form.pan.value = pan;
      form.city.value = 'Mumbai';
      form.password.value = 'Demo@123';
      form.terms.checked = true;
      ui.toast('Demo application pre-filled — review and submit.', { type: 'info', title: 'F6 · B2B onboarding' });
    }
    form.addEventListener('tcv:submit', async ({ detail: { data } }) => {
      err.hidden = true;
      const email = data.email.trim().toLowerCase();
      const [{ data: users }, { data: partners }] = await Promise.all([api.get('users', {}, { delay: false }), api.get('partners', {}, { delay: false })]);
      const bad = users.some((u) => u.email.toLowerCase() === email) ? 'An account with this email already exists. Sign in instead.' : data.gstin.slice(2, 12) !== data.pan ? 'The PAN must match characters 3–12 of the GSTIN.' : partners.some((p) => p.gstin === data.gstin) ? 'This GSTIN is already registered with us.' : '';
      if (bad) { err.textContent = bad; err.hidden = false; err.scrollIntoView({ block: 'center' }); return; }
      await ui.busy(form.querySelector('[type=submit]'), () => new Promise((r) => setTimeout(r, 700)));
      const pid = api.nextId('P-', 459);
      const type = data.kind === 'partner' ? 'Sales Partner' : 'Travel Agent';
      await api.create('partners', { id: pid, company: data.company.trim(), type, contact: data.name.trim(), email, phone: data.phone.trim(), city: data.city.trim(), gstin: data.gstin, pan: data.pan, status: 'Pending approval', pricingGroup: null, creditLimit: 0, joinedOffset: 0, createdAt: new Date().toISOString() });
      const uid = api.nextId('U-', 101);
      await api.create('users', { id: uid, email, password: data.password, role: data.kind, app: 'b2b', name: data.name.trim(), avatar: null, landing: 'b2b/pending.html', status: 'pending', company: data.company.trim(), refId: pid });
      store.push('created_audit', { id: 'AU-' + Date.now().toString(36), at: new Date().toISOString(), user: uid, userName: data.name.trim(), role: data.kind, action: 'Applied', entity: 'Partner', entityId: pid, detail: data.company.trim() });
      store.set('b2b_signup', { email, password: data.password, pid });
      location.href = paths.url('b2b/check-email.html');
    });
  }
  if (page === 'check-email') {
    const su = store.get('b2b_signup');
    if (su) $('[data-email]').textContent = su.email;
    $('[data-resend]').addEventListener('click', () => ui.toast(`Verification email re-sent${su ? ' to ' + su.email : ''}.`, { type: 'success' }));
    $('[data-verify]').addEventListener('click', async (ev) => {
      if (!su) { location.href = paths.url('b2b/login.html'); return; }
      const r = await ui.busy(ev.currentTarget, async () => { await new Promise((x) => setTimeout(x, 500)); return auth.login(su.email, su.password, 'b2b'); });
      store.remove('b2b_signup');
      if (r.ok) { ui.toast('Email verified.', { type: 'success' }); setTimeout(() => (location.href = paths.url(r.landing)), 500); } else ui.toast(r.error, { type: 'error' });
    });
  }
  if (page === 'pending') {
    // Open /b2b/pending directly: ensure a pending demo session (no blank redirect).
    let s = auth.session('b2b');
    if (!s) {
      const r = await auth.login('pending@demo.24carat.in', 'Demo@123', 'b2b');
      if (!r.ok) { location.href = paths.url('b2b/login.html?next=b2b/pending.html'); return; }
      s = auth.session('b2b');
      ui.toast(`Signed in as ${s.name} (pending demo).`, { type: 'info' });
    } else if (s.status === 'active') {
      ui.toast('Your account is already approved.');
      setTimeout(() => (location.href = paths.url(dashFor(s))), 600);
      return;
    } else if (s.status === 'rejected' || s.status === 'suspended') {
      // Still show the status panel so they can read the reason / sign out
    }

    const draw = async () => {
      const [{ data: ps }, { data: users }] = await Promise.all([
        api.get('partners', {}, { delay: false }),
        api.get('users', {}, { delay: false }),
      ]);
      const u = users.find((x) => x.id === s.id) || {};
      const p = ps.find((x) => x.id === (s.refId || u.refId)) || {};
      const status = p.status || (u.status === 'pending' ? 'Pending approval' : u.status === 'rejected' ? 'Rejected' : u.status === 'suspended' ? 'Suspended' : 'Pending approval');
      $('[data-company]').textContent = p.company || s.company || 'Your company';
      $('[data-app-status]').innerHTML = `<dt>Reference</dt><dd>${fmt.escape(p.id || s.refId || '—')}</dd><dt>Contact</dt><dd>${fmt.escape(s.name || p.contact || '')}</dd><dt>Status</dt><dd>${status === 'Rejected' ? '<span class="badge badge--danger">Rejected</span>' : status === 'Suspended' ? '<span class="badge badge--danger">Suspended</span>' : status === 'Active' ? '<span class="badge badge--success">Active</span>' : '<span class="badge badge--warning">Pending approval</span>'}</dd><dt>Applied</dt><dd>${fmt.date(fmt.toDate(p.joinedOffset ?? 0))}</dd>${p.rejectReason ? `<dt>Reason</dt><dd>${fmt.escape(p.rejectReason)}</dd>` : ''}${p.suspendReason ? `<dt>Reason</dt><dd>${fmt.escape(p.suspendReason)}</dd>` : ''}`;
      const steps = document.querySelectorAll('.pending-steps li');
      if (steps.length === 3) {
        steps.forEach((li) => li.classList.remove('is-done', 'is-active'));
        if (status === 'Active') { steps[0].classList.add('is-done'); steps[1].classList.add('is-done'); steps[2].classList.add('is-done', 'is-active'); }
        else if (status === 'Rejected' || status === 'Suspended') { steps[0].classList.add('is-done'); steps[1].classList.add('is-active'); }
        else { steps[0].classList.add('is-done'); steps[1].classList.add('is-active'); }
      }
      return { p, u, status };
    };

    await draw();
    $('[data-refresh]').addEventListener('click', async (ev) => {
      const result = await ui.busy(ev.currentTarget, async () => { await new Promise((x) => setTimeout(x, 500)); return draw(); });
      const { p, u, status } = result;
      if (status === 'Active' || u.status === 'active') {
        store.update('session', (all) => ({ ...(all || {}), b2b: { ...all.b2b, status: 'active' } }), {});
        ui.toast('Approved! Welcome aboard.', { type: 'success' });
        setTimeout(() => (location.href = paths.url(dashFor(s))), 700);
      } else if (status === 'Rejected' || u.status === 'rejected') {
        ui.toast('Your application was not approved. See the reason above.', { type: 'error' });
      } else {
        ui.toast('Still under review — we’ll email you once it’s approved.', { type: 'info' });
      }
    });
  }
});
