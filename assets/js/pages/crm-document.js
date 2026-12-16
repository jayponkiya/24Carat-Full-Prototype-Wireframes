/**
 * Secure document viewer (?id=D-xxxx): time-limited view link (5:00 countdown → content hidden), dynamic watermark
 * with viewer name + time, zoom / rotate, downloads blocked, masked ID number with audited reveal, verification
 * checklist → Verify, or Reject with reason (booking → Action required, customer sees "re-upload" in My Trips).
 * API: GET /api/v1/admin/documents/:id/signed-url (expires 300 s) · PATCH /api/v1/admin/documents/:id
 */
TCV.ready(async ({ fmt, crm, api, ui }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const root = $('[data-root]');
  const id = new URLSearchParams(location.search).get('id');
  const me = crm.me();
  let all = await crm.list('documents');
  let d = all.find((x) => x.id === id);
  if (!d) { root.innerHTML = `<div class="card-box empty"><span class="empty__icon">${I('search-x', 'icon--xl')}</span><p class="empty__title">Document ${e(id || '')} not found</p><a class="btn btn--accent" href="documents.html">Back to queue</a></div>`; return; }
  const bookings = await crm.list('bookings');
  const b = bookings.find((x) => x.id === d.bookingId);
  const back = b ? fmt.toDate((b.travelOffset ?? 0) + (b.nights || 0)) : null;
  const REASONS = ['Photo page is blurred or cut off', 'Name does not match the booking', 'Passport expires within 6 months of return', 'Wrong document type uploaded', 'Back side missing (Aadhaar / DL)'];
  if (d.status === 'Uploaded') { await api.update('documents', d.id, { status: 'Under review', reviewer: me.id }); d = { ...d, status: 'Under review' }; }
  crm.audit('Viewed', 'Document', d.id, `${d.type} · ${d.traveller}`);
  let zoom = 1, rot = 0, left = 300, revealed = false, timer;
  const queue = all.filter((x) => ['Uploaded', 'Under review'].includes(x.status) && x.id !== d.id);
  const mask = (n = '') => n.replace(/[A-Z0-9](?=[A-Z0-9 ]{4})/g, '•');
  const exp = d.type === 'Passport' ? (d.expiry ? new Date(d.expiry) : new Date(fmt.toDate(0).getFullYear() + (d.id.charCodeAt(5) % 2 ? 6 : 1), 3, 12)) : null;
  const expShort = exp && back && exp < new Date(back.getTime() + 182 * 864e5);

  /** A rendered specimen of the ID (seed data has no real scans; customer uploads show their actual image). */
  const specimen = () => {
    const [first, ...rest] = d.traveller.split(' ');
    const dob = new Date(1975 + (d.id.charCodeAt(4) % 25), d.id.charCodeAt(5) % 12, 1 + (d.id.charCodeAt(3) % 27));
    const title = { Passport: 'REPUBLIC OF INDIA · PASSPORT', Aadhaar: 'GOVERNMENT OF INDIA · AADHAAR', PAN: 'INCOME TAX DEPARTMENT · PAN', 'Driving licence': 'UNION OF INDIA · DRIVING LICENCE', 'Voter ID': 'ELECTION COMMISSION OF INDIA' }[d.type] || d.type.toUpperCase();
    return `<div class="idcard idcard--${d.type === 'Passport' ? 'pp' : 'id'}"><div class="idcard__top"><span class="idcard__emblem">${I(d.type === 'Passport' ? 'globe' : 'landmark')}</span><strong>${title}</strong></div>
      <div class="idcard__body"><div class="idcard__photo" aria-hidden="true">${e(fmt.initials(d.traveller))}</div><dl><dt>Surname</dt><dd>${e((rest.join(' ') || first).toUpperCase())}</dd><dt>Given name</dt><dd>${e(first.toUpperCase())}</dd><dt>Date of birth</dt><dd>${fmt.date(dob)}</dd><dt>${d.type === 'Passport' ? 'Passport no.' : 'Number'}</dt><dd data-num>${e(revealed ? d.number || '—' : mask(d.number || ''))}</dd>${exp ? `<dt>Date of expiry</dt><dd class="${expShort ? 'text-danger' : ''}">${fmt.date(exp)}</dd>` : ''}</dl></div>
      ${d.type === 'Passport' ? `<p class="idcard__mrz">P&lt;IND${e((rest.join('') || first).toUpperCase())}&lt;&lt;${e(first.toUpperCase())}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</p>` : ''}<span class="idcard__spec">Specimen render · demo data</span></div>`;
  };
  function render() {
    $('[data-h1]').textContent = `${d.type} · ${d.traveller}`;
    $('[data-sub]').innerHTML = `${d.id} · booking <a class="link" href="booking.html?id=${d.bookingId}">${d.bookingId}</a> · uploaded ${fmt.ago(d.createdAt || fmt.toDate(d.uploadedOffset ?? d.createdOffset ?? 0))}`;
    document.title = `${d.id} · Secure viewer · CRM`;
    $('[data-crumbs]').lastElementChild.innerHTML = `<span aria-current="page">${d.id}</span>`;
    const done = ['Verified', 'Rejected–re-upload'].includes(d.status);
    root.innerHTML = `<div class="detail__main"><section class="card-box viewer">
        <div class="viewer__bar"><span class="viewer__timer ${left < 60 ? 'is-low' : ''}" data-timer role="timer" aria-live="off">${I('timer')} Link expires in <strong>${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</strong></span>
          <div class="cluster cluster--nowrap"><button class="icon-btn" type="button" data-z="-1" aria-label="Zoom out">${I('zoom-out')}</button><button class="icon-btn" type="button" data-z="1" aria-label="Zoom in">${I('zoom-in')}</button><button class="icon-btn" type="button" data-rot aria-label="Rotate">${I('rotate-cw')}</button><button class="icon-btn" type="button" data-dl aria-label="Download">${I('download')}</button></div></div>
        <div class="viewer__stage" data-stage ${left <= 0 ? 'data-expired' : ''}><div class="viewer__doc" style="transform:scale(${zoom}) rotate(${rot}deg)">${d.preview ? `<img src="${d.preview}" alt="${e(d.type)} uploaded by ${e(d.traveller)}">` : specimen()}</div>
          <div class="viewer__wm" aria-hidden="true">${Array.from({ length: 12 }, () => `<span>24 CARAT VACATIONS · CONFIDENTIAL · ${e(me.name)} · ${new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>`).join('')}</div>
          ${left <= 0 ? `<div class="viewer__expired"><span>${I('lock', 'icon--xl')}</span><p><strong>View link expired</strong><br>Secure links last 5 minutes.</p><button class="btn btn--accent" type="button" data-renew>${I('rotate-ccw')} Get a new link</button></div>` : ''}</div>
        <p class="text-xs text-muted m-0">${I('shield-check')} Signed link · watermarked · screenshots discouraged · every view is written to the audit log.</p></section></div>
      <aside class="detail__side">
        <section class="card-box"><div class="cluster" style="justify-content:space-between"><h2 class="h5 m-0">Status</h2>${crm.badge(d.status)}</div>${d.rejectReason ? `<p class="text-sm text-danger m-0 mt-2">${e(d.rejectReason)}</p>` : ''}${d.verifiedBy ? `<p class="text-sm text-muted m-0 mt-2">Verified by ${e(crm.who(d.verifiedBy))}</p>` : ''}
          <dl class="kv mt-3"><dt>Traveller</dt><dd>${e(d.traveller)}</dd><dt>Number</dt><dd><span data-num>${e(revealed ? d.number || '—' : mask(d.number || '—'))}</span> <button class="link text-sm" type="button" data-reveal>${revealed ? 'Hide' : 'Reveal'}</button></dd>${b ? `<dt>Trip</dt><dd>${e(b.title)}</dd><dt>Travel</dt><dd>${fmt.date(fmt.toDate(b.travelOffset ?? 0))} → ${fmt.date(back)}</dd>` : ''}</dl></section>
        <section class="card-box"><h2 class="h5">Checks</h2><form class="stack" data-checks novalidate>
          ${[['name', `Name matches booking (${e(d.traveller)})`], ['clear', 'All corners visible, text readable'], ['photo', 'Photo matches age / gender on booking'], ...(d.type === 'Passport' ? [['expiry', `Valid 6 months after return${expShort ? ' — <strong class="text-danger">fails</strong>' : ''}`]] : [])].map(([k, l]) => `<label class="check"><input type="checkbox" name="${k}" ${done ? 'disabled' : ''} ${d.status === 'Verified' ? 'checked' : ''}> <span>${l}</span></label>`).join('')}
          ${done ? '' : `<div class="cluster"><button class="btn btn--accent" type="submit">${I('badge-check')} Verify</button><button class="btn btn--outline" type="button" data-reject>${I('file-x')} Reject</button></div>`}
          ${done ? `<button class="btn btn--ghost btn--sm" type="button" data-reopen>${I('rotate-ccw')} Reopen review</button>` : ''}</form></section>
        <section class="card-box"><h2 class="h5">Queue</h2><p class="text-sm m-0">${queue.length} more waiting</p>${queue[0] ? `<a class="btn btn--outline btn--block mt-3" href="document.html?id=${queue[0].id}">${I('arrow-right')} Next: ${e(queue[0].type)} · ${e(queue[0].traveller)}</a>` : ''}<a class="link text-sm mt-2" href="documents.html">Back to queue</a></section></aside>`;
  }
  const tick = () => { left -= 1; const t = $('[data-timer] strong'); if (t) t.textContent = `${Math.floor(Math.max(0, left) / 60)}:${String(Math.max(0, left) % 60).padStart(2, '0')}`; if (left === 59) $('[data-timer]')?.classList.add('is-low'); if (left <= 0) { clearInterval(timer); render(); crm.audit('Link expired', 'Document', d.id, ''); } };
  const start = () => { clearInterval(timer); timer = setInterval(tick, 1000); };
  async function settle(status, extra, msg) {
    await api.update('documents', d.id, { status, ...extra, reviewedAt: new Date().toISOString() });
    crm.audit(status === 'Verified' ? 'Verified' : status === 'Rejected–re-upload' ? 'Rejected' : 'Reopened', 'Document', d.id, extra.rejectReason || '');
    if (b) {
      all = await crm.list('documents');
      const rejected = all.filter((x) => x.bookingId === b.id && x.status === 'Rejected–re-upload');
      const now = new Date().toISOString();
      if (status === 'Rejected–re-upload' && b.status !== 'Cancelled') await api.update('bookings', b.id, { status: 'Action required', actionNote: `${d.type} for ${d.traveller}: ${extra.rejectReason}. Please re-upload.`, timeline: [...(b.timeline || []), { at: now, status: 'Action required', note: `${d.type} rejected — ${extra.rejectReason}`, by: me.id }] });
      if (status === 'Verified' && b.status === 'Action required' && !rejected.length) await api.update('bookings', b.id, { status: 'Confirmed', actionNote: null, timeline: [...(b.timeline || []), { at: now, status: 'Confirmed', note: 'All documents verified', by: me.id }] });
    }
    d = { ...d, status, ...extra };
    render();
    ui.toast(msg, { type: status === 'Verified' ? 'success' : 'warning' });
  }
  root.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button');
    if (!t) return;
    if (t.dataset.z) { zoom = Math.min(2.5, Math.max(0.6, zoom + 0.25 * +t.dataset.z)); $('.viewer__doc').style.transform = `scale(${zoom}) rotate(${rot}deg)`; }
    else if (t.dataset.rot !== undefined) { rot = (rot + 90) % 360; $('.viewer__doc').style.transform = `scale(${zoom}) rotate(${rot}deg)`; }
    else if (t.dataset.dl !== undefined) { crm.audit('Download blocked', 'Document', d.id, ''); ui.toast('Downloads are disabled for identity documents. Share the booking voucher instead.', { type: 'warning', title: 'Blocked by policy' }); }
    else if (t.dataset.renew !== undefined) { left = 300; render(); start(); crm.audit('Link renewed', 'Document', d.id, ''); ui.toast('New 5-minute link issued.', { type: 'info' }); }
    else if (t.dataset.reveal !== undefined) { revealed = !revealed; if (revealed) crm.audit('Number revealed', 'Document', d.id, d.type); document.querySelectorAll('[data-num]').forEach((n) => { n.textContent = revealed ? d.number || '—' : mask(d.number || '—'); }); t.textContent = revealed ? 'Hide' : 'Reveal'; }
    else if (t.dataset.reopen !== undefined) await settle('Under review', { rejectReason: null, verifiedBy: null }, 'Back under review.');
    else if (t.dataset.reject !== undefined) {
      const m = ui.modal({ title: `Reject ${d.type}`, body: `<form class="stack" data-rj novalidate><fieldset class="field"><legend class="field__label">Reason (sent to the customer) *</legend><div class="stack">${REASONS.map((r, i) => `<label class="check"><input type="radio" name="r" value="${e(r)}" ${expShort && i === 2 ? 'checked' : ''}> ${e(r)}</label>`).join('')}</div></fieldset><div class="field"><label class="field__label" for="rj-x">Extra note</label><input class="input" id="rj-x" name="x" placeholder="Optional"></div><p class="text-sm text-muted m-0">The booking moves to <strong>Action required</strong> and the customer is asked to re-upload in My Trips.</p><button class="btn btn--danger btn--block" type="submit">Reject & request re-upload</button></form>` });
      m.querySelector('[data-rj]').addEventListener('submit', async (e2) => { e2.preventDefault(); const r = e2.target.r.value; if (!r) { ui.toast('Choose a reason.', { type: 'warning' }); return; } ui.closeModal(m); await settle('Rejected–re-upload', { rejectReason: r + (e2.target.x.value ? ` — ${e2.target.x.value}` : ''), verifiedBy: null }, `Rejected. ${d.customer} has been asked to re-upload.`); });
    }
  });
  root.addEventListener('submit', async (ev) => {
    if (!ev.target.matches('[data-checks]')) return;
    ev.preventDefault();
    const boxes = [...ev.target.querySelectorAll('input[type=checkbox]')];
    if (boxes.some((x) => !x.checked)) { ui.toast('Tick every check before verifying — or reject the document.', { type: 'warning' }); boxes.find((x) => !x.checked).focus(); return; }
    if (expShort) { ui.toast('This passport expires too soon after return. Reject it instead.', { type: 'error' }); return; }
    await settle('Verified', { verifiedBy: me.id, rejectReason: null }, `${d.type} verified.`);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) crm.audit('Viewer hidden', 'Document', d.id, ''); });
  window.addEventListener('pagehide', () => clearInterval(timer));
  render();
  start();
});
