/** Profile — personal details, saved travellers (CRUD, tcv_travellers), change password, preferences, delete account. */
TCV.ready(async ({ ui, fmt, disc, acct, api, store, auth }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const e = fmt.escape;
  const I = acct.I;
  const root = $('[data-profile-root]');
  disc.crumbs($('[data-crumbs]'), [{ name: 'My account', href: 'b2c/account/profile.html' }, { name: 'Profile', href: 'b2c/account/profile.html' }]);
  acct.shell('profile');
  const s = acct.me();
  const { data: users } = await api.get('users', {}, { delay: false });
  const u = users.find((x) => x.email === s.email) || {};
  const prof = store.get('profile_' + (s.refId || 'me'), { name: s.name, email: s.email, phone: u.phone || '+91 98765 43210', dob: '', gender: '', city: 'Ahmedabad', address: '', pan: '' });
  const SEED = [{ id: 'TR-1', title: 'Ms', first: 'Riya', last: 'Sharma', type: 'adult', dob: '1993-04-12', passport: 'Z4821937', expiry: '2031-08-20' }, { id: 'TR-2', title: 'Mr', first: 'Arjun', last: 'Sharma', type: 'adult', dob: '1990-11-03', passport: 'Z5310284', expiry: '2029-02-14' }, { id: 'TR-3', title: 'Mstr', first: 'Aarav', last: 'Sharma', type: 'child', dob: '2018-06-21', passport: '', expiry: '' }];
  const trav = () => store.get('travellers', s.refId === 'C-5512' ? SEED : []);
  const prefs = store.get('prefs', { whatsapp: true, email: true, offers: false, twofa: false });
  const filled = ['name', 'email', 'phone', 'dob', 'city', 'pan'].filter((k) => prof[k]).length;
  const pct = Math.round((filled / 6) * 100);

  root.innerHTML = `<section class="box"><div class="profile-top"><div class="profile-top__ava"><img src="${TCV.paths.url(s.avatar || 'assets/images/avatars/avatar-f-02-160.webp')}" width="88" height="88" alt="" data-ava><label aria-label="Change photo">${I('camera')}<input type="file" accept="image/*" data-ava-in></label></div>
      <div><h2 class="m-0">${e(prof.name)}</h2><p class="text-muted m-0">Customer since ${fmt.date(-420)} · ${e(s.refId || '')}</p></div>
      <div class="complete"><small>Profile ${pct}% complete</small><div class="pay-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Profile completeness"><i style="width:${pct}%"></i></div></div></div></section>
    <section class="box"><div class="box__head"><div><h2>Personal details</h2><p>Used on vouchers and invoices.</p></div></div>
      <form class="form-grid" data-validate data-pf novalidate>
        <div class="field"><label class="field__label" for="pf-name">Full name</label><input class="input" id="pf-name" name="name" required value="${e(prof.name)}" autocomplete="name"></div>
        <div class="field"><label class="field__label" for="pf-email">Email</label><input class="input" id="pf-email" name="email" type="email" required value="${e(prof.email)}" readonly aria-describedby="pf-email-h"><small class="field__hint" id="pf-email-h">${I('badge-check')} Verified · contact us to change</small></div>
        <div class="field"><label class="field__label" for="pf-phone">Mobile</label><input class="input" id="pf-phone" name="phone" type="tel" required value="${e(prof.phone)}" autocomplete="tel"></div>
        <div class="field"><label class="field__label" for="pf-dob">Date of birth</label><input class="input" id="pf-dob" name="dob" data-date="past" value="${e(prof.dob)}" placeholder="Select date"></div>
        <div class="field"><label class="field__label" for="pf-city">City</label><input class="input" id="pf-city" name="city" value="${e(prof.city)}" autocomplete="address-level2"></div>
        <div class="field"><label class="field__label" for="pf-pan">PAN <span class="text-muted">(for TCS on international trips)</span></label><input class="input" id="pf-pan" name="pan" data-rule="pan" value="${e(prof.pan)}" placeholder="ABCDE1234F" maxlength="10"></div>
        <div class="field span-all"><label class="field__label" for="pf-addr">Address</label><textarea class="textarea" id="pf-addr" name="address" rows="2" autocomplete="street-address">${e(prof.address)}</textarea></div>
        <div class="span-all"><button class="btn btn--primary" type="submit">Save changes</button></div></form></section>
    <section class="box" id="travellers"><div class="box__head"><div><h2>Saved travellers</h2><p>Add family once — fill checkout in one tap.</p></div></div><div class="trav-cards" data-trav></div></section>
    <section class="box"><div class="box__head"><div><h2>Change password</h2></div></div>
      <form class="form-grid" data-validate data-pw novalidate>
        <div class="field span-all"><label class="field__label" for="pw-cur">Current password</label><input class="input" id="pw-cur" name="current" type="password" required autocomplete="current-password"></div>
        <div class="field"><label class="field__label" for="pw-new">New password</label><input class="input" id="pw-new" name="password" type="password" required minlength="8" data-rule="strong" autocomplete="new-password"></div>
        <div class="field"><label class="field__label" for="pw-new2">Confirm new password</label><input class="input" id="pw-new2" name="password2" type="password" required data-match="pw-new" data-msg="Passwords don’t match" autocomplete="new-password"></div>
        <p class="field__error span-all" data-pw-err hidden></p><div class="span-all"><button class="btn btn--outline" type="submit">Update password</button></div></form></section>
    <section class="box"><div class="box__head"><div><h2>Preferences</h2></div></div>
      ${[['whatsapp', 'Trip updates on WhatsApp', 'Vouchers, reminders and driver details'], ['email', 'Email notifications', 'Booking confirmations and invoices'], ['offers', 'Deals & festive offers', 'At most 2 emails a month'], ['twofa', 'Login alerts', 'Get notified of new sign-ins']].map(([k, t, d]) => `<div class="pref-row"><div><strong>${t}</strong><small>${d}</small></div><label class="switch"><input type="checkbox" data-pref="${k}" ${prefs[k] ? 'checked' : ''}><span class="switch__track" aria-hidden="true"></span><span class="sr-only">${t}</span></label></div>`).join('')}</section>
    <section class="box danger-zone"><div class="box__head"><div><h2>Delete account</h2><p>Removes your profile and saved travellers. Bookings are retained for 8 years as required by GST law.</p></div><button class="btn btn--danger btn--sm" type="button" data-del>${I('trash-2')} Delete account</button></div></section>`;
  ui.bind(root);

  const paintTrav = () => {
    const t = trav();
    $('[data-trav]').innerHTML = t.map((x) => `<div class="trav-card"><div class="trav-card__top"><strong>${e(x.title)} ${e(x.first)} ${e(x.last)}</strong><span class="badge">${x.type === 'child' ? 'Child' : 'Adult'}</span></div><small>${x.dob ? 'Born ' + fmt.date(x.dob) : 'DOB not added'}</small><small>${x.passport ? `Passport ${e(x.passport.replace(/^(.).{4}/, '$1••••'))} · exp ${fmt.date(x.expiry)}` : 'No passport saved'}</small><div class="cluster"><button class="btn btn--ghost btn--sm" type="button" data-edit="${x.id}">${I('pencil')} Edit</button><button class="btn btn--ghost btn--sm" type="button" data-rm="${x.id}">${I('trash-2')} Remove</button></div></div>`).join('') + `<button class="trav-card__add" type="button" data-add>${I('user-plus', 'icon--lg')}<span>Add traveller</span></button>`;
  };
  paintTrav();
  const travModal = (x = {}) => {
    const m = ui.modal({ title: x.id ? 'Edit traveller' : 'Add traveller', body: `<form class="form-grid" data-validate data-tf novalidate>
      <div class="field"><label class="field__label" for="tf-title">Title</label><select class="select" id="tf-title" name="title">${['Mr', 'Ms', 'Mrs', 'Mstr', 'Miss'].map((t) => `<option ${x.title === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="field"><label class="field__label" for="tf-type">Type</label><select class="select" id="tf-type" name="type"><option value="adult">Adult (12+)</option><option value="child" ${x.type === 'child' ? 'selected' : ''}>Child (2–11)</option></select></div>
      <div class="field"><label class="field__label" for="tf-first">First name</label><input class="input" id="tf-first" name="first" required value="${e(x.first || '')}"></div>
      <div class="field"><label class="field__label" for="tf-last">Last name</label><input class="input" id="tf-last" name="last" required value="${e(x.last || '')}"></div>
      <div class="field"><label class="field__label" for="tf-dob">Date of birth</label><input class="input" id="tf-dob" name="dob" data-date="past" required value="${e(x.dob || '')}"></div>
      <div class="field"><label class="field__label" for="tf-pp">Passport no. <span class="text-muted">(optional)</span></label><input class="input" id="tf-pp" name="passport" pattern="[A-Za-z][0-9]{7}" data-msg="Format: 1 letter + 7 digits" value="${e(x.passport || '')}"></div>
      <div class="field"><label class="field__label" for="tf-exp">Passport expiry</label><input class="input" id="tf-exp" name="expiry" data-date="future" value="${e(x.expiry || '')}"></div>
      <div class="span-all"><button class="btn btn--accent btn--block" type="submit">${x.id ? 'Save traveller' : 'Add traveller'}</button></div></form>` });
    ui.bind(m);
    const f = m.querySelector('[data-tf]');
    f.addEventListener('tcv:submit', ({ detail: { data } }) => {
      const rec = { ...x, ...data, passport: (data.passport || '').toUpperCase(), id: x.id || 'TR-' + Date.now().toString(36) };
      store.set('travellers', x.id ? trav().map((t) => (t.id === x.id ? rec : t)) : [...trav(), rec]);
      ui.closeModal(m);
      paintTrav();
      ui.toast(`${rec.first} ${x.id ? 'updated' : 'added to saved travellers'}.`, { type: 'success' });
    });
  };
  root.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-add]')) return travModal();
    const ed = ev.target.closest('[data-edit]');
    if (ed) return travModal(trav().find((t) => t.id === ed.dataset.edit));
    const rm = ev.target.closest('[data-rm]');
    if (rm) {
      const t = trav().find((x) => x.id === rm.dataset.rm);
      if (await ui.confirm({ title: `Remove ${t.first}?`, message: 'They’ll no longer appear at checkout. Existing bookings are not affected.', confirmText: 'Remove', danger: true })) { store.set('travellers', trav().filter((x) => x.id !== t.id)); paintTrav(); ui.toast(`${t.first} removed.`, { type: 'info' }); }
      return;
    }
    if (ev.target.closest('[data-del]')) {
      if (await ui.confirm({ title: 'Delete your account?', message: 'This is a demo — your session will end and saved travellers will be cleared. Bookings stay in the CRM.', confirmText: 'Delete account', danger: true })) { store.remove('travellers'); ui.toast('Account deleted (demo).', { type: 'info' }); setTimeout(() => auth.logout('b2c'), 800); }
    }
  });
  $('[data-pf]').addEventListener('tcv:submit', async ({ detail: { data } }) => {
    await ui.busy($('[data-pf] [type=submit]'), () => new Promise((r) => setTimeout(r, 500)));
    store.set('profile_' + (s.refId || 'me'), { ...prof, ...data, pan: (data.pan || '').toUpperCase() });
    if (data.name !== s.name) { store.update('session', (all) => ({ ...all, b2c: { ...all.b2c, name: data.name } }), {}); }
    ui.toast('Profile saved.', { type: 'success' }); // API: PATCH /api/v1/me
  });
  $('[data-pw]').addEventListener('tcv:submit', async ({ detail: { data, form } }) => {
    const err = $('[data-pw-err]');
    err.hidden = true;
    const cur = (await api.get('users', {}, { delay: false })).data.find((x) => x.email === s.email);
    if (!cur || cur.password !== data.current) { err.textContent = 'Current password is incorrect.'; err.hidden = false; form.current.focus(); return; }
    await ui.busy(form.querySelector('[type=submit]'), () => api.update('users', cur.id, { password: data.password }));
    form.reset();
    ui.toast('Password updated. Use it next time you log in.', { type: 'success' }); // API: POST /api/v1/me/password
  });
  root.addEventListener('change', (ev) => {
    const p = ev.target.closest('[data-pref]');
    if (p) { store.update('prefs', (o) => ({ ...(o || prefs), [p.dataset.pref]: p.checked }), prefs); ui.toast('Preference saved.', { type: 'success' }); }
    const a = ev.target.closest('[data-ava-in]');
    if (a?.files[0]) {
      const fr = new FileReader();
      fr.onload = () => {
        const dataUrl = fr.result;
        $('[data-ava]').src = dataUrl;
        store.set('avatar_' + (s.refId || s.email || 'me'), dataUrl);
        store.update('session', (all) => ({ ...all, b2c: { ...all.b2c, avatar: dataUrl } }), {});
        store.update('patched_users', (all) => {
          const u = Object.values(all || {}).find((x) => x.email === s.email);
          const id = s.id || Object.keys(all || {}).find((k) => (all[k] || {}).email === s.email);
          if (!id && !u) return { ...(all || {}), [s.email]: { email: s.email, avatar: dataUrl } };
          const key = id || s.email;
          return { ...(all || {}), [key]: { ...((all || {})[key] || {}), avatar: dataUrl, email: s.email } };
        }, {});
        document.querySelectorAll('[data-session="avatar"]').forEach((el) => { if (el.tagName === 'IMG') el.src = dataUrl; });
        ui.toast('Photo saved on this device.', { type: 'success' });
      };
      fr.readAsDataURL(a.files[0]);
    }
  });
  // Restore persisted avatar
  const savedAva = store.get('avatar_' + (s.refId || s.email || 'me'));
  if (savedAva) {
    $('[data-ava]').src = savedAva;
    store.update('session', (all) => (all?.b2c ? { ...all, b2c: { ...all.b2c, avatar: savedAva } } : all), {});
  }
  if (location.hash === '#travellers') $('#travellers').scrollIntoView();
});
