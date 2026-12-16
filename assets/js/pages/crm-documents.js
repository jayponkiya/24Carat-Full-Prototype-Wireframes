/** Document queue — status strip, filters (type / status / age), search (?q=TCV-xxxx), quick open into the secure viewer. API: GET /api/v1/admin/documents */
TCV.ready(async ({ fmt, crm, table }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = crm.I;
  const ST = ['Uploaded', 'Under review', 'Verified', 'Rejected–re-upload'];
  const params = new URLSearchParams(location.search);
  let status = params.get('status') || '';
  const bookings = await crm.list('bookings');
  const rows = (await crm.list('documents')).map((d) => {
    const b = bookings.find((x) => x.id === d.bookingId);
    const up = d.createdAt ? new Date(d.createdAt) : fmt.toDate(d.uploadedOffset ?? d.createdOffset ?? 0);
    return { ...d, up, travel: b ? fmt.toDate(b.travelOffset ?? 0) : null, travelIn: b?.travelOffset ?? 999, title: b?.title || '' };
  });
  const strip = () => { $('[data-stage-strip]').innerHTML = ST.map((s) => { const r = rows.filter((x) => x.status === s); const urgent = r.filter((x) => x.travelIn <= 21).length; return `<button class="stage-tile ${status === s ? 'is-active' : ''}" type="button" data-stage="${s}" aria-pressed="${status === s}"><span class="stage-tile__label">${s === 'Rejected–re-upload' ? 'Awaiting re-upload' : s}</span><strong>${r.length}</strong><small>${['Uploaded', 'Under review'].includes(s) && urgent ? `${urgent} travel in 3 weeks` : '&nbsp;'}</small></button>`; }).join(''); };
  $('[data-filters]').innerHTML = `<label class="sr-only" for="f-t">Type</label><select class="select select--sm" id="f-t" data-ft><option value="">All document types</option>${crm.opts([...new Set(rows.map((r) => r.type))].sort())}</select><label class="sr-only" for="f-u">Urgency</label><select class="select select--sm" id="f-u" data-fu><option value="">Any travel date</option><option value="21">Travelling in 3 weeks</option><option value="60">Travelling in 2 months</option></select>`;
  $('[data-bulk-actions]').innerHTML = '<span class="text-sm">Open each document in the secure viewer to verify — bulk verification is disabled by policy.</span>';
  const filt = () => { const t = $('[data-ft]').value, u = +$('[data-fu]').value; return rows.filter((r) => (!status || r.status === status) && (!t || r.type === t) && (!u || r.travelIn <= u)).sort((a, b) => (ST.indexOf(a.status) - ST.indexOf(b.status)) || a.travelIn - b.travelIn); };
  const tb = table($('[data-table]'), {
    rows: filt(), perPage: 12, searchKeys: ['id', 'traveller', 'customer', 'bookingId', 'type'],
    columns: [
      { key: 'id', label: 'Document', sort: true, render: (d) => `<a class="cell-strong" href="document.html?id=${d.id}">${d.id}</a><br><small class="text-muted">${I('file-text')} ${e(d.type)}</small>` },
      { key: 'traveller', label: 'Traveller', sort: true, render: (d) => `${e(d.traveller)}<br><small class="text-muted">${e(d.customer)}</small>` },
      { key: 'bookingId', label: 'Booking', sort: true, render: (d) => `<a href="booking.html?id=${d.bookingId}">${d.bookingId}</a><br><small class="text-muted">${e(d.title)}</small>` },
      { key: 'travelIn', label: 'Travel', sort: true, render: (d) => (d.travel ? `${fmt.date(d.travel, { short: true })}<br><small class="${d.travelIn <= 21 && d.status !== 'Verified' ? 'text-danger' : 'text-muted'}">${d.travelIn < 0 ? 'travelled' : `in ${d.travelIn} days`}</small>` : '—') },
      { key: 'up', label: 'Uploaded', sort: true, render: (d) => fmt.ago(d.up) },
      { key: 'status', label: 'Status', sort: true, render: (d) => `${crm.badge(d.status)}${d.rejectReason ? `<br><small class="text-muted">${e(d.rejectReason)}</small>` : ''}` },
      { key: 'x', label: '<span class="sr-only">Open</span>', render: (d) => `<a class="btn btn--${['Uploaded', 'Under review'].includes(d.status) ? 'accent' : 'outline'} btn--sm" href="document.html?id=${d.id}">${I('shield-check')} ${['Uploaded', 'Under review'].includes(d.status) ? 'Review' : 'View'}</a>` },
    ],
  });
  strip();
  $('[data-stage-strip]').addEventListener('click', (ev) => { const b = ev.target.closest('[data-stage]'); if (!b) return; status = status === b.dataset.stage ? '' : b.dataset.stage; strip(); tb.setRows(filt()); });
  ['[data-ft]', '[data-fu]'].forEach((s) => $(s).addEventListener('change', () => tb.setRows(filt())));
  if (params.get('q')) { const s = $('[data-table-search]'); s.value = params.get('q'); s.dispatchEvent(new Event('input', { bubbles: true })); }
});
