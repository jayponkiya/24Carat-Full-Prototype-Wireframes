/** B2B checkout step 1 — customer + travellers (+ passport upload for international). Saves `b2b_checkout`, continues to pay.html.
 *  API: POST /api/v1/b2b/checkout/customer */
TCV.ready(async ({ fmt, api, ui, store, paths, trip }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const c = await TCV.b2b.ctx();
  const cart = store.get('b2b_cart');
  const root = $('[data-root]');
  if (!cart) { root.innerHTML = `<div class="empty"><span class="empty__icon">${I('shopping-cart', 'icon--xl')}</span><p class="empty__title">Nothing to check out</p><p class="empty__text">Pick a package, flight or hotel first.</p><div class="cluster"><a class="btn btn--accent" href="packages.html">Packages</a><a class="btn btn--outline" href="flights.html">Flights</a><a class="btn btn--outline" href="hotels.html">Hotels</a></div></div>`; return; }
  const D = await trip.load();
  const q = trip.price(cart, D);
  const intl = q.intl;
  const adults = cart.adults || cart.guests || 1, kids = cart.children || 0;
  const saved = store.get('b2b_checkout') || {};
  const ok = TCV.b2b.canBook(c);
  const tr = (i, type) => { const t = saved.travellers?.[i] || {}; const n = `t${i}`; return `<fieldset class="trav"><div class="trav__head"><legend class="h5 m-0">${type === 'child' ? 'Child' : 'Adult'} ${type === 'child' ? i - adults + 1 : i + 1}${i === 0 ? ' · lead traveller' : ''}</legend></div>
    <div class="form-grid"><div class="field"><label class="field__label" for="${n}f">First name *</label><input class="input" id="${n}f" name="${n}-first" required value="${e(t.first || '')}"></div><div class="field"><label class="field__label" for="${n}l">Last name *</label><input class="input" id="${n}l" name="${n}-last" required value="${e(t.last || '')}"></div>
    <div class="field"><label class="field__label" for="${n}d">Date of birth *</label><input class="input" id="${n}d" name="${n}-dob" type="date" required max="${fmt.iso(0)}" value="${t.dob || ''}"></div>
    ${intl ? `<div class="field"><label class="field__label" for="${n}p">Passport number *</label><input class="input" id="${n}p" name="${n}-passport" required pattern="[A-Z][0-9]{7}" data-msg="Format: A1234567" style="text-transform:uppercase" value="${e(t.passport || '')}"></div><div class="field span-all"><label class="field__label" for="${n}u">Passport photo page (optional now)</label><input class="input" id="${n}u" name="${n}-file" type="file" accept="image/*,.pdf" data-prev="${n}"><small class="field__hint" data-prevtxt="${n}">${t.file ? 'Uploaded: ' + e(t.file) : 'JPG, PNG or PDF · you can also upload later from the booking page.'}</small></div>` : ''}</div></fieldset>`; };
  const sum = () => { const retail = trip.price(TCV.b2b.retailCart(cart), D).total; return { q, retail, margin: Math.max(0, retail - q.total) }; };
  const S = sum();
  root.innerHTML = `<form class="detail__main stack" data-validate data-form novalidate>
    ${ok.ok ? '' : `<p class="alert alert--danger" role="alert">${e(ok.msg)}</p>`}
    <section class="card-box stack"><h2 class="h4 m-0">Customer</h2><div class="form-grid"><div class="field"><label class="field__label" for="c-n">Customer name *</label><input class="input" id="c-n" name="name" required minlength="3" value="${e(saved.customer?.name || '')}" autocomplete="off"></div><div class="field"><label class="field__label" for="c-p">Mobile *</label><input class="input" id="c-p" name="phone" type="tel" required pattern="\\+91 ?[6-9]\\d{4} ?\\d{5}" data-msg="Format: +91 98XXX XXXXX" value="${e(saved.customer?.phone || '+91 ')}"></div><div class="field span-all"><label class="field__label" for="c-e">Email *</label><input class="input" id="c-e" name="email" type="email" required value="${e(saved.customer?.email || '')}"><small class="field__hint">Voucher and invoice go to your email by default; the customer is not contacted unless you choose.</small></div></div></section>
    <section class="stack"><h2 class="h4 m-0">Travellers</h2>${Array.from({ length: adults }, (_, i) => tr(i, 'adult')).join('')}${Array.from({ length: kids }, (_, k) => tr(adults + k, 'child')).join('')}</section>
    <section class="card-box stack"><div class="field"><label class="field__label" for="c-r">Special requests</label><textarea class="textarea" id="c-r" name="notes" rows="3" placeholder="Meal preference, anniversary, early check-in…">${e(saved.notes || '')}</textarea></div></section>
    <div class="bookbar"><a class="btn btn--ghost" href="${cart.type === 'package' ? 'package.html?id=' + cart.id : cart.type === 'hotel' ? 'hotel.html?id=' + cart.id : 'flights.html'}">${I('arrow-left')} Change selection</a><button class="btn btn--accent btn--lg" type="submit" ${ok.ok ? '' : 'disabled'}>Continue to re-check &amp; pay ${I('arrow-right')}</button></div></form>
    <aside class="detail__side"><div class="card-box sum-card">${cart.image ? `<img src="${TCV.b2b.img(cart.image, 400)}" width="400" height="300" alt="" style="border-radius:var(--r-md);width:100%;aspect-ratio:16/9;object-fit:cover">` : ''}<h2 class="h5 m-0">${e(cart.title)}</h2><p class="text-sm text-muted m-0">${cart.date ? fmt.date(new Date(cart.date)) : ''} · ${adults} adult${adults > 1 ? 's' : ''}${kids ? ` + ${kids} child` : ''}</p>
      <dl>${q.lines.map((l) => `<dt>${e(l.label)}</dt><dd>${fmt.inr(l.amount)}</dd>`).join('')}<dt>GST ${q.gstRate}%</dt><dd>${fmt.inr(q.gst)}</dd>${q.tcs ? `<dt>TCS 5%</dt><dd>${fmt.inr(q.tcs)}</dd>` : ''}<dt class="total">Net payable</dt><dd class="total">${fmt.inr(q.total)}</dd></dl>
      <div class="margin-box"><div><small>Customer price</small><strong>${fmt.inr(S.retail)}</strong></div><div><small>Your margin</small><strong class="text-success">${fmt.inr(S.margin)}</strong></div><div><small>Wallet</small><strong>${fmt.inr(c.w.balance || 0)}</strong></div></div></div></aside>`;
  ui.bind(root);
  document.addEventListener('change', (ev) => { const i = ev.target.closest('[data-prev]'); if (i && i.files[0]) $(`[data-prevtxt="${i.dataset.prev}"]`).textContent = `Selected: ${i.files[0].name} (${Math.round(i.files[0].size / 1024)} KB)`; });
  $('[data-form]').addEventListener('tcv:submit', ({ detail: { data, form } }) => {
    const travellers = Array.from({ length: adults + kids }, (_, i) => ({ title: i < adults ? 'Mr' : 'Mstr', first: data[`t${i}-first`].trim(), last: data[`t${i}-last`].trim(), dob: data[`t${i}-dob`], type: i < adults ? 'adult' : 'child', passport: (data[`t${i}-passport`] || '').toUpperCase(), file: form.elements[`t${i}-file`]?.files[0]?.name || saved.travellers?.[i]?.file || '' }));
    store.set('b2b_checkout', { customer: { name: data.name.trim(), phone: data.phone.trim(), email: data.email.trim() }, travellers, notes: data.notes || '' });
    location.href = paths.url('b2b/pay.html');
  });
  void api; void ui;
});
