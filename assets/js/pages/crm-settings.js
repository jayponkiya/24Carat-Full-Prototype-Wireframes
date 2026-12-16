/**
 * Settings (Admin) — 5 tabs, each a validated form saved with api.save('settings') + audit:
 *  Company · Taxes & invoices (GST %, TCS, invoice numbering, live invoice preview) · Email templates (variables,
 *  live preview, send test) · Integrations (gateway / supplier / reviews — masked credentials, audited reveal,
 *  test connection, test↔live switch) · Booking rules (advance %, balance due, payment hold, document deadline).
 * API: GET/PUT /api/v1/admin/settings/:section
 */
TCV.ready(async ({ fmt, crm, api, ui }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const me = crm.me();
  const DEF = {
    tax: { gstPackages: 5, gstServices: 18, tcsUnder: 5, tcsOver: 20, tcsThreshold: 700000, invoicePrefix: 'TCV/26-27/', nextInvoice: 1184, sac: '998555', placeOfSupply: 'Gujarat (24)' },
    templates: [
      { key: 'booking', name: 'Booking confirmed', subject: 'Your {{trip}} is confirmed — {{booking_ref}}', body: 'Hi {{first_name}},\n\nGreat news — your {{trip}} from {{travel_date}} is confirmed. Your voucher and invoice are in My Trips.\n\nAmount paid: {{amount_paid}}\nBalance due: {{balance_due}}\n\nYour consultant {{consultant}} is a WhatsApp away.\n\nHappy travels,\nTeam 24 Carat Vacations' },
      { key: 'receipt', name: 'Payment receipt', subject: 'Payment received for {{booking_ref}}', body: 'Hi {{first_name}},\n\nWe have received {{amount_paid}} for {{trip}}. Balance due: {{balance_due}}.\n\nThank you,\nTeam 24 Carat Vacations' },
      { key: 'quote', name: 'Quotation sent', subject: 'Your custom {{trip}} quotation', body: 'Hi {{first_name}},\n\nYour personalised quotation for {{trip}} is ready. It is valid for 7 days — accept it in My Trips to lock the price.\n\n{{consultant}}' },
      { key: 'docreject', name: 'Document needs re-upload', subject: 'Action needed: re-upload a document for {{booking_ref}}', body: 'Hi {{first_name}},\n\nWe could not verify one of the documents for {{trip}}: {{reason}}.\n\nPlease upload a clear copy in My Trips so we can confirm your services.\n\nTeam 24 Carat Vacations' },
      { key: 'partner', name: 'Partner account approved', subject: 'Welcome to 24 Carat Vacations B2B, {{company}}', body: 'Hi {{first_name}},\n\nYour B2B account for {{company}} is approved. Log in at the partner portal to see net rates, top up your wallet and book.\n\nPricing group: {{pricing_group}}\nCredit limit: {{credit_limit}}\n\nTeam 24 Carat Vacations' },
      { key: 'reset', name: 'Password reset', subject: 'Reset your 24 Carat Vacations password', body: 'Hi {{first_name}},\n\nUse the link below to set a new password. It expires in 30 minutes.\n\n{{reset_link}}\n\nIf you did not ask for this, ignore this email.' },
    ],
    integrations: [
      { key: 'gateway', name: 'Payment gateway', vendor: 'Razorpay-style', status: 'Test mode', mode: 'test', keyId: 'rzp_test_K8aV2mQ71Q2k', secret: 'sk_test_9f31c0a8e2b74d6fa11c', webhook: 'Healthy · last event 4 min ago', icon: 'credit-card' },
      { key: 'supplier', name: 'Supplier API (flights & hotels)', vendor: 'TBO / TripJack — pending decision', status: 'Pending decision', mode: 'test', keyId: 'tbo_agency_24CARAT_STG', secret: 'tbo_pw_3c91e7a22f', webhook: 'Sandbox only', icon: 'plane' },
      { key: 'reviews', name: 'Google reviews', vendor: 'Static JSON (Places API later)', status: 'Static JSON', mode: 'test', keyId: 'AIzaSy-demo-places-key-0000', secret: '', webhook: 'Synced from data/reviews.json', icon: 'star' },
      { key: 'whatsapp', name: 'WhatsApp / SMS automation', vendor: 'Out of scope for v1', status: 'Coming soon', mode: '', keyId: '', secret: '', webhook: '', icon: 'message-circle', soon: true },
    ],
    booking: { advancePct: 25, balanceDays: 30, holdMinutes: 30, docDays: 21, creditOverdueDays: 45, refundDays: 7, allowB2cTopup: false },
  };
  const raw = (await api.get('settings', {}, { delay: false })).data;
  let S = { ...raw, tax: { ...DEF.tax, ...(raw.tax || {}), gstPackages: raw.gst?.packages ?? DEF.tax.gstPackages, gstServices: raw.gst?.services ?? DEF.tax.gstServices, ...(raw.tax || {}) }, templates: raw.templates || DEF.templates, integrations: (raw.integrations || []).length && raw.integrations[0].key ? raw.integrations : DEF.integrations, booking: { ...DEF.booking, ...(raw.booking || {}) } };
  const save = async (part, value, what) => { S = { ...S, [part]: value, ...(part === 'tax' ? { gst: { packages: value.gstPackages, services: value.gstServices } } : {}) }; await api.save('settings', S); crm.audit('Updated settings', 'Settings', part, what); ui.toast(`${what} saved.`, { type: 'success' }); };
  const mask = (v) => (v ? `${v.slice(0, 8)}${'•'.repeat(Math.max(4, v.length - 12))}${v.slice(-4)}` : '—');
  const field = (id, label, input, hint = '') => `<div class="field"><label class="field__label" for="${id}">${label}</label>${input}${hint ? `<small class="field__hint">${hint}</small>` : ''}</div>`;

  /* ---------- Company ---------- */
  function company() {
    const c = S.company;
    $('[data-p="company"]').innerHTML = `<form class="editor-grid" data-f="company" novalidate><section class="card-box stack"><h2 class="h5 m-0">Business details</h2>
      ${field('c-n', 'Brand name *', `<input class="input" id="c-n" name="name" required value="${e(c.name)}">`)}
      ${field('c-l', 'Legal name *', `<input class="input" id="c-l" name="legalName" required value="${e(c.legalName)}">`, 'Printed on invoices and vouchers')}
      <div class="form-grid">${field('c-g', 'GSTIN *', `<input class="input" id="c-g" name="gstin" required pattern="\\d{2}[A-Z]{5}\\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]" data-msg="15-character GSTIN, e.g. 24AAFCT2412C1Z9" value="${e(c.gstin)}">`)}${field('c-p', 'PAN', `<input class="input" id="c-p" name="pan" readonly value="${e(c.gstin.slice(2, 12))}">`, 'Taken from the GSTIN')}</div>
      ${field('c-a', 'Registered address *', `<textarea class="textarea" id="c-a" name="address" rows="2" required>${e(c.address)}</textarea>`)}</section>
      <section class="card-box stack"><h2 class="h5 m-0">Customer contact</h2>
      <div class="form-grid">${field('c-ph', 'Phone *', `<input class="input" id="c-ph" name="phone" required pattern="\\+91 ?[6-9]\\d{4} ?\\d{5}" data-msg="Format: +91 98XXX XXXXX" value="${e(c.phone)}">`)}${field('c-w', 'WhatsApp *', `<input class="input" id="c-w" name="whatsapp" required pattern="\\+91 ?[6-9]\\d{4} ?\\d{5}" data-msg="Format: +91 98XXX XXXXX" value="${e(c.whatsapp)}">`)}</div>
      ${field('c-e', 'Support email *', `<input class="input" id="c-e" name="email" type="email" required value="${e(c.email)}">`)}
      ${field('c-h', 'Support hours', `<input class="input" id="c-h" name="hours" value="${e(c.hours || 'Mon–Sat, 9:30 am – 7:30 pm IST')}">`)}
      <div class="brand-prev"><img src="../logo.png" alt="24 Carat Vacations logo" width="140" height="56"><div><strong>${e(c.legalName)}</strong><small class="text-muted">${e(c.address)}</small></div></div></section>
      <div class="editor-foot span-all"><button class="btn btn--accent" type="submit">${I('check')} Save company details</button></div></form>`;
  }
  /* ---------- Tax ---------- */
  function tax() {
    const t = S.tax;
    $('[data-p="tax"]').innerHTML = `<form class="editor-grid" data-f="tax" novalidate><section class="card-box stack"><h2 class="h5 m-0">GST & TCS</h2>
      <div class="form-grid">${field('t-gp', 'GST on holiday packages (%) *', `<select class="select" id="t-gp" name="gstPackages">${crm.opts([['5', '5% (without ITC)'], ['18', '18% (with ITC)']], String(t.gstPackages))}</select>`, 'Tour operator services, SAC 998555')}${field('t-gs', 'GST on service fees (%) *', `<select class="select" id="t-gs" name="gstServices">${crm.opts([['18', '18%'], ['12', '12%']], String(t.gstServices))}</select>`, 'Flight / hotel booking convenience fees')}</div>
      <div class="form-grid">${field('t-t1', 'TCS up to threshold (%)', `<input class="input" id="t-t1" name="tcsUnder" type="number" min="0" max="20" step="0.5" value="${t.tcsUnder}">`)}${field('t-t2', 'TCS above threshold (%)', `<input class="input" id="t-t2" name="tcsOver" type="number" min="0" max="20" step="0.5" value="${t.tcsOver}">`)}</div>
      ${field('t-th', 'TCS threshold per PAN per year (₹)', `<input class="input" id="t-th" name="tcsThreshold" type="number" min="0" step="50000" value="${t.tcsThreshold}">`, 'International packages only (Sec 206C(1G))')}
      ${field('t-pl', 'Place of supply', `<input class="input" id="t-pl" name="placeOfSupply" value="${e(t.placeOfSupply)}">`)}</section>
      <section class="card-box stack"><h2 class="h5 m-0">Invoice numbering</h2>
      <div class="form-grid">${field('t-ip', 'Prefix *', `<input class="input" id="t-ip" name="invoicePrefix" required pattern="[A-Z0-9/\\-]{2,14}" data-msg="2–14 capitals, digits, / or -" value="${e(t.invoicePrefix)}">`)}${field('t-in', 'Next number *', `<input class="input" id="t-in" name="nextInvoice" type="number" min="${t.nextInvoice}" required value="${t.nextInvoice}">`, 'Can only move forward')}</div>
      <div class="inv-prev" data-inv aria-live="polite"></div></section>
      <div class="editor-foot span-all"><button class="btn btn--accent" type="submit">${I('check')} Save tax settings</button></div></form>`;
    const f = $('[data-f="tax"]');
    const prev = () => { const g = +f.gstPackages.value, base = 100000, gst = Math.round(base * g / 100), tcs = Math.round((base + gst) * (+f.tcsUnder.value) / 100); $('[data-inv]').innerHTML = `<p class="text-xs text-muted m-0">Preview · international package worth ₹1,00,000</p><dl class="kv"><dt>Invoice no.</dt><dd><code>${e(f.invoicePrefix.value)}${String(f.nextInvoice.value).padStart(5, '0')}</code></dd><dt>Package</dt><dd>${fmt.inr(base)}</dd><dt>GST ${g}%</dt><dd>${fmt.inr(gst)}</dd><dt>TCS ${f.tcsUnder.value}%</dt><dd>${fmt.inr(tcs)}</dd><dt><strong>Total</strong></dt><dd><strong>${fmt.inr(base + gst + tcs)}</strong></dd></dl>`; };
    prev(); f.addEventListener('input', prev); f.addEventListener('change', prev);
  }
  /* ---------- Email templates ---------- */
  let tpl = 'booking';
  const SAMPLE = { first_name: 'Riya', trip: 'Bali Bliss Honeymoon', booking_ref: 'TCV-10452', travel_date: fmt.date(18), amount_paid: '₹1,23,898', balance_due: '₹0', consultant: 'Rakesh Nair', reason: 'Photo page is blurred', company: 'Horizon Trips Pvt Ltd', pricing_group: 'Agent – Standard', credit_limit: '₹1,00,000', reset_link: 'https://24caratvacations.com/reset?t=…' };
  const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in SAMPLE ? SAMPLE[k] : m));
  function email() {
    const t = S.templates.find((x) => x.key === tpl);
    $('[data-p="email"]').innerHTML = `<div class="pages-ed"><nav class="pages-ed__nav" aria-label="Email templates">${S.templates.map((x) => `<button class="pages-ed__link ${x.key === tpl ? 'is-active' : ''}" type="button" data-tpl="${x.key}" ${x.key === tpl ? 'aria-current="page"' : ''}>${I('mail')} ${e(x.name)}</button>`).join('')}</nav>
      <div class="editor-grid" style="padding-top:0"><form class="card-box stack" data-f="email" novalidate>
        ${field('e-s', 'Subject *', `<input class="input" id="e-s" name="subject" required maxlength="90" value="${e(t.subject)}">`)}
        ${field('e-b', 'Body *', `<textarea class="textarea mono" id="e-b" name="body" rows="12" required>${e(t.body)}</textarea>`)}
        <p class="text-xs text-muted m-0">Variables: ${Object.keys(SAMPLE).map((k) => `<button class="chip-var" type="button" data-var="${k}">{{${k}}}</button>`).join(' ')}</p>
        <div class="cluster"><button class="btn btn--ghost btn--sm" type="button" data-test>${I('send')} Send test to me</button><button class="btn btn--accent" type="submit">${I('check')} Save template</button></div></form>
        <section class="card-box"><h2 class="h6">Preview</h2><div class="mail-prev"><div class="mail-prev__head"><img src="../logo.png" alt="" width="110" height="44"><span>To: riya.sharma@… · From: ${e(S.company.email)}</span></div><strong data-ps></strong><div data-pb class="mail-prev__body"></div><p class="mail-prev__foot">${e(S.company.legalName)} · ${e(S.company.phone)} · GSTIN ${e(S.company.gstin)}</p></div></section></div></div>`;
    const f = $('[data-f="email"]');
    const prev = () => { $('[data-ps]').textContent = fill(f.subject.value); $('[data-pb]').textContent = fill(f.body.value); const bad = [...(f.subject.value + f.body.value).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).filter((k) => !(k in SAMPLE)); f.body.setCustomValidity(bad.length ? `Unknown variable: ${bad[0]}` : ''); };
    prev(); f.addEventListener('input', prev);
  }
  /* ---------- Integrations ---------- */
  const revealed = new Set();
  function integrations() {
    $('[data-p="integrations"]').innerHTML = `<div class="int-grid">${S.integrations.map((x) => `<article class="int-card ${x.soon ? 'is-soon' : ''}"><div class="cluster" style="justify-content:space-between"><span class="int-card__ico">${I(x.icon)}</span><span class="badge badge--${{ 'Live': 'success', 'Test mode': 'warning', 'Pending decision': 'info', 'Static JSON': 'info', 'Coming soon': '' }[x.status] ?? ''}">${e(x.status)}</span></div>
      <div><h2 class="h6 m-0">${e(x.name)}</h2><small class="text-muted">${e(x.vendor)}</small></div>
      ${x.soon ? '<p class="text-sm text-muted m-0">OTP, SMS and WhatsApp automation are planned after launch (out of scope for v1).</p>' : `<dl class="kv"><dt>Key</dt><dd><code>${e(revealed.has(x.key) ? x.keyId : mask(x.keyId))}</code></dd>${x.secret ? `<dt>Secret</dt><dd><code>${revealed.has(x.key) ? e(x.secret) : '••••••••••••'}</code></dd>` : ''}<dt>Status</dt><dd class="text-sm">${e(x.webhook)}</dd></dl>
      <div class="cluster"><button class="btn btn--outline btn--sm" type="button" data-ping="${x.key}">${I('activity')} Test connection</button><button class="btn btn--ghost btn--sm" type="button" data-reveal="${x.key}">${I(revealed.has(x.key) ? 'eye-off' : 'eye')} ${revealed.has(x.key) ? 'Hide' : 'Reveal'}</button>${x.key === 'gateway' ? `<label class="switch"><input type="checkbox" data-live ${x.mode === 'live' ? 'checked' : ''}> Live mode</label>` : ''}<button class="btn btn--ghost btn--sm" type="button" data-rotate="${x.key}">${I('key-round')} Update keys</button></div>`}</article>`).join('')}</div>
      <p class="text-xs text-muted mt-3">${I('lock')} Keys are stored encrypted on the server; this demo uses fake test values. Every reveal is written to the audit log.</p>`;
  }
  /* ---------- Booking rules ---------- */
  function booking() {
    const b = S.booking;
    $('[data-p="booking"]').innerHTML = `<form class="editor-grid" data-f="booking" novalidate><section class="card-box stack"><h2 class="h5 m-0">Payments</h2>
      <div class="form-grid">${field('b-a', 'Advance to confirm (%) *', `<input class="input" id="b-a" name="advancePct" type="number" min="10" max="100" step="5" required value="${b.advancePct}">`, 'Customers can pay this much to confirm')}${field('b-d', 'Balance due before travel (days) *', `<input class="input" id="b-d" name="balanceDays" type="number" min="7" max="90" required value="${b.balanceDays}">`)}</div>
      <div class="form-grid">${field('b-h', 'Hold seats while paying (minutes) *', `<input class="input" id="b-h" name="holdMinutes" type="number" min="10" max="120" step="5" required value="${b.holdMinutes}">`, 'After this, "Payment pending" bookings release seats')}${field('b-r', 'Refund processing (working days) *', `<input class="input" id="b-r" name="refundDays" type="number" min="1" max="21" required value="${b.refundDays}">`)}</div>
      <label class="switch"><input type="checkbox" name="allowB2cTopup" ${b.allowB2cTopup ? 'checked' : ''}> Let customers add money to their wallet</label><p class="text-xs text-muted m-0">Off by default — customer wallets hold refunds, cashback and promo credit only.</p></section>
      <section class="card-box stack"><h2 class="h5 m-0">Documents & credit</h2>
      ${field('b-doc', 'Documents due before travel (days) *', `<input class="input" id="b-doc" name="docDays" type="number" min="3" max="60" required value="${b.docDays}">`, 'Bookings without verified documents show in "Needs attention"')}
      ${field('b-c', 'Partner credit overdue after (days) *', `<input class="input" id="b-c" name="creditOverdueDays" type="number" min="7" max="90" required value="${b.creditOverdueDays}">`, 'Overdue partners are flagged for suspension')}
      <p class="text-sm m-0">Cancellation charges follow the <a class="link" href="../b2c/cancellation.html" target="_blank" rel="noopener">published policy</a> (edit it in Website content → Static pages).</p></section>
      <div class="editor-foot span-all"><button class="btn btn--accent" type="submit">${I('check')} Save booking rules</button></div></form>`;
  }

  /* ---------- events ---------- */
  const main = document.querySelector('main');
  main.addEventListener('submit', async (ev) => {
    const f = ev.target.closest('[data-f]');
    if (!f) return;
    ev.preventDefault();
    const bad = [...f.querySelectorAll('input,textarea,select')].find((x) => !x.checkValidity());
    if (bad) { bad.focus(); ui.toast(bad.validationMessage && !bad.dataset.msg ? bad.validationMessage : bad.dataset.msg || 'Check the highlighted field.', { type: 'error' }); bad.setAttribute('aria-invalid', 'true'); return; }
    f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
    const d = Object.fromEntries(new FormData(f));
    const k = f.dataset.f;
    if (k === 'company') { await save('company', { ...S.company, ...d }, 'Company details'); company(); }
    else if (k === 'tax') { if (+d.tcsOver < +d.tcsUnder) { ui.toast('TCS above the threshold can’t be lower than below it.', { type: 'error' }); return; } await save('tax', { ...S.tax, ...d, gstPackages: +d.gstPackages, gstServices: +d.gstServices, tcsUnder: +d.tcsUnder, tcsOver: +d.tcsOver, tcsThreshold: +d.tcsThreshold, nextInvoice: +d.nextInvoice }, 'Tax settings'); tax(); }
    else if (k === 'email') { await save('templates', S.templates.map((x) => (x.key === tpl ? { ...x, subject: d.subject, body: d.body } : x)), `Email template “${S.templates.find((x) => x.key === tpl).name}”`); }
    else if (k === 'booking') { await save('booking', { advancePct: +d.advancePct, balanceDays: +d.balanceDays, holdMinutes: +d.holdMinutes, refundDays: +d.refundDays, docDays: +d.docDays, creditOverdueDays: +d.creditOverdueDays, allowB2cTopup: !!d.allowB2cTopup }, 'Booking rules'); }
  });
  main.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.tpl) { tpl = d.tpl; email(); }
    else if (d.var) { const ta = $('[data-f="email"]').body; const s = ta.selectionStart; ta.setRangeText(`{{${d.var}}}`, s, ta.selectionEnd, 'end'); ta.focus(); ta.dispatchEvent(new Event('input', { bubbles: true })); }
    else if (d.test !== undefined) ui.toast(`Test email sent to ${crm.emp(me.id)?.email || 'you'} (demo — nothing leaves this browser).`, { type: 'success' });
    else if (d.reveal) { if (revealed.has(d.reveal)) revealed.delete(d.reveal); else { revealed.add(d.reveal); crm.audit('Revealed credentials', 'Integration', d.reveal, ''); } integrations(); }
    else if (d.ping) { const x = S.integrations.find((i) => i.key === d.ping); await ui.busy(b, () => new Promise((r) => setTimeout(r, 900))); ui.toast(x.key === 'supplier' ? 'Sandbox reachable (212 ms). Production credentials arrive once the supplier is chosen.' : `${x.name}: connection OK (${140 + x.key.length * 9} ms).`, { type: x.key === 'supplier' ? 'info' : 'success', title: 'Test connection' }); }
    else if (d.rotate) {
      const x = S.integrations.find((i) => i.key === d.rotate);
      const m = ui.modal({ title: `Update keys · ${e(x.name)}`, body: `<form class="stack" data-rot novalidate>${field('r-k', 'Key ID *', `<input class="input" id="r-k" name="k" required minlength="10" autocomplete="off" placeholder="${e(x.keyId.slice(0, 9))}…">`)}${x.secret ? field('r-s', 'Secret *', `<input class="input" id="r-s" name="s" type="password" required minlength="10" autocomplete="new-password">`) : ''}<p class="text-xs text-muted m-0">Paste test keys only in this demo. Old keys stop working immediately.</p><button class="btn btn--accent btn--block" type="submit">Save keys</button></form>` });
      m.querySelector('[data-rot]').addEventListener('submit', async (e2) => { e2.preventDefault(); const f2 = e2.target; if (f2.k.value.trim().length < 10 || (f2.s && f2.s.value.length < 10)) { ui.toast('Keys look too short.', { type: 'error' }); return; } await save('integrations', S.integrations.map((i) => (i.key === x.key ? { ...i, keyId: f2.k.value.trim(), ...(f2.s ? { secret: f2.s.value } : {}) } : i)), `${x.name} keys`); ui.closeModal(m); integrations(); });
    }
  });
  main.addEventListener('change', async (ev) => {
    if (!ev.target.matches('[data-live]')) return;
    const on = ev.target.checked;
    if (on && !(await ui.confirm({ title: 'Switch the gateway to live mode?', message: 'Customers will be charged real money. Do this only after the gateway account is activated and tested.', confirmText: 'Go live', danger: true }))) { ev.target.checked = false; return; }
    await save('integrations', S.integrations.map((i) => (i.key === 'gateway' ? { ...i, mode: on ? 'live' : 'test', status: on ? 'Live' : 'Test mode' } : i)), `Payment gateway ${on ? 'live' : 'test'} mode`);
    integrations();
  });
  company(); tax(); email(); integrations(); booking();
  const tab = new URLSearchParams(location.search).get('tab');
  if (tab) $(`[data-tab="${tab}"]`)?.click();
});
