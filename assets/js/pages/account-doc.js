/** Printable travel voucher / GST tax invoice for one booking (?id=TCV-xxxxx). Save-as-PDF via the print dialog. */
TCV.ready(async ({ ui, fmt, acct, api }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = acct.I;
  const root = $('[data-doc-root]');
  const kind = /invoice/.test(location.pathname) ? 'invoice' : 'voucher';
  const id = new URLSearchParams(location.search).get('id');
  const b = await acct.booking(id);
  $('[data-back]').href = b ? `trip.html?id=${b.id}` : 'trips.html';
  $('[data-print]').addEventListener('click', () => window.print());
  $('[data-download]').addEventListener('click', () => { ui.toast('Choose “Save as PDF” in the print dialog.', { title: 'Download PDF' }); setTimeout(() => window.print(), 600); });
  if (!b) { root.innerHTML = `<h1>Document not available</h1><p>We couldn’t find booking ${e(id || '')} on your account.</p><a class="btn btn--accent" href="trips.html">Back to My trips</a>`; return; }
  const { data: S } = await api.get('settings', {}, { delay: false });
  const co = S.company;
  const { data: pkgs } = await api.get('packages', {}, { delay: false });
  const pkg = pkgs.find((p) => p.id === b.packageId);
  const tr = b.travellers?.length ? b.travellers : [{ first: b.customer, last: '', type: 'adult' }];
  document.title = `${kind === 'invoice' ? 'Tax invoice' : 'Voucher'} ${b.id} | 24 Carat Vacations`;
  const head = (title, sub) => `<header class="doc-head"><div><img src="${TCV.paths.url('logo.png')}" alt="24 Carat Vacations" width="160" height="56"><p class="text-xs text-muted">${e(co.legalName)}<br>${e(co.address)}<br>GSTIN ${e(co.gstin)} · ${e(co.phone)}</p></div><div class="doc-head__title"><h1>${title}</h1><p>${sub}</p></div></header>`;

  if (kind === 'voucher') {
    const ok = ['Confirmed', 'Completed', 'Action required'].includes(b.status) || b.paymentStatus === 'Success';
    root.innerHTML = `${head('Travel voucher', `Booking <strong>${b.id}</strong> · issued ${fmt.date(0)}`)}
      <div class="doc-grid"><div><h2>Lead traveller</h2><p><strong>${e(b.customer)}</strong><br>${e(b.email || '')}<br>${fmt.plural(b.pax.adults, 'adult')}${b.pax.children ? ', ' + fmt.plural(b.pax.children, 'child', 'children') : ''}</p></div>
      <div><h2>Trip</h2><p><strong>${e(b.title)}</strong><br>${fmt.date(b.start)}${b.nights ? ' – ' + fmt.date(b.end) : ''}<br>${b.nights ? `${b.nights} nights` : ''}</p></div>
      <div><h2>Status</h2><p>${ok ? `<span class="doc-stamp">${I('badge-check')} Confirmed</span>` : `<span class="doc-stamp doc-stamp--due">${e(b.status)}</span>`}<br>Supplier ref: <strong>${e(b.supplierRef || 'Awaiting')}</strong></p></div></div>
      <h2>Travellers</h2><table class="doc-table"><thead><tr><th>#</th><th>Name</th><th>Type</th><th>Document</th></tr></thead><tbody>${tr.map((t, i) => `<tr><td>${i + 1}</td><td>${e(t.title || '')} ${e(t.first)} ${e(t.last)}</td><td>${t.type === 'child' ? 'Child' : 'Adult'}</td><td>${t.passport ? 'Passport ' + e(t.passport.replace(/^(.).{4}/, '$1••••')) : 'Govt. photo ID'}</td></tr>`).join('')}</tbody></table>
      <h2>Services</h2><table class="doc-table"><thead><tr><th>Service</th><th>Details</th></tr></thead><tbody>${(b.lines || []).map((l) => `<tr><td>${e(l.label)}</td><td>${e(l.detail || '')}</td></tr>`).join('')}</tbody></table>
      ${pkg?.itinerary ? `<h2>Day plan</h2><table class="doc-table"><thead><tr><th>Day</th><th>Date</th><th>Plan</th></tr></thead><tbody>${pkg.itinerary.map((d) => `<tr><td>${d.day}</td><td>${fmt.date(new Date(b.start.getTime() + (d.day - 1) * 864e5), { short: true })}</td><td><strong>${e(d.title)}</strong><small>${e(d.meals || '')}</small></td></tr>`).join('')}</tbody></table>` : ''}
      <div class="doc-contacts"><div><small>24×7 trip support</small><strong>${e(co.phone)}</strong></div><div><small>WhatsApp</small><strong>${e(co.whatsapp)}</strong></div><div><small>Email</small><strong>${e(co.email)}</strong></div></div>
      <p class="doc-note">Carry this voucher (printed or on phone) with a valid photo ID${pkg?.type === 'international' ? ' and passport with 6 months’ validity' : ''}. Hotel check-in 2 PM, check-out 11 AM. Inclusions as listed on your booking; anything not listed is excluded. Cancellation as per policy at 24caratvacations.com/cancellation.</p>`;
    return;
  }
  // Tax invoice
  const sub = (b.lines || []).reduce((a, l) => a + l.amount, 0) - (b.discount || 0);
  const gstRate = b.gstRate || (b.lines?.some((l) => /hotel|flight/i.test(l.group || '')) && !pkg ? 18 : 5);
  const words = (n) => {
    const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const t = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const two = (x) => (x < 20 ? a[x] : t[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : ''));
    const three = (x) => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + two(x % 100) : '') : two(x));
    n = Math.round(n);
    const parts = [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']];
    let out = '';
    parts.forEach(([v, l]) => { if (n >= v) { out += three(Math.floor(n / v)) + ' ' + l + ' '; n %= v; } });
    return (out + three(n)).trim() || 'Zero';
  };
  const half = Math.round((b.gst || 0) / 2);
  const intra = /Gujarat|Ahmedabad|Surat|Vadodara/i.test(b.city || 'Ahmedabad');
  root.innerHTML = `${head('Tax invoice', `Invoice <strong>INV-${b.id.slice(4)}</strong> · ${fmt.date(b.created)}`)}
    <div class="doc-grid"><div><h2>Billed to</h2><p><strong>${e(b.customer)}</strong><br>${e(b.email || '')}<br>Place of supply: Gujarat (24)</p></div><div><h2>Booking</h2><p>${b.id}<br>${e(b.title)}<br>Travel ${fmt.date(b.start)}</p></div><div><h2>SAC</h2><p>998552 — Tour operator services<br>${gstRate === 5 ? 'GST 5% without ITC' : 'GST 18%'}</p></div></div>
    <table class="doc-table"><thead><tr><th>#</th><th>Description</th><th class="num">Amount</th></tr></thead><tbody>${(b.lines || []).map((l, i) => `<tr><td>${i + 1}</td><td>${e(l.label)}<small>${e(l.detail || '')}</small></td><td class="num">${fmt.inr(l.amount)}</td></tr>`).join('')}${b.discount ? `<tr><td></td><td>Discount ${e(b.coupon || '')}</td><td class="num">− ${fmt.inr(b.discount)}</td></tr>` : ''}</tbody>
    <tfoot><tr><td></td><td>Taxable value</td><td class="num">${fmt.inr(sub)}</td></tr>${intra ? `<tr><td></td><td>CGST ${gstRate / 2}%</td><td class="num">${fmt.inr(half)}</td></tr><tr><td></td><td>SGST ${gstRate / 2}%</td><td class="num">${fmt.inr((b.gst || 0) - half)}</td></tr>` : `<tr><td></td><td>IGST ${gstRate}%</td><td class="num">${fmt.inr(b.gst || 0)}</td></tr>`}${b.tcs ? `<tr><td></td><td>TCS u/s 206C(1G) 5%</td><td class="num">${fmt.inr(b.tcs)}</td></tr>` : ''}<tr><td></td><td>Invoice total</td><td class="num">${fmt.inr(b.amount)}</td></tr></tfoot></table>
    <p class="doc-words">Amount in words: Indian Rupees ${words(b.amount)} only</p>
    <table class="doc-table"><thead><tr><th>Payment date</th><th>Transaction</th><th>Method</th><th class="num">Amount</th></tr></thead><tbody>${b.payments.filter((p) => p.status === 'Success' || p.status === 'Refunded').map((p) => `<tr><td>${fmt.date(p.date)}</td><td>${e(p.id)}</td><td>${e(p.method)}${p.status === 'Refunded' ? ' (refund)' : ''}</td><td class="num">${p.status === 'Refunded' ? '− ' : ''}${fmt.inr(p.amount)}</td></tr>`).join('') || '<tr><td colspan="4">No payments received yet.</td></tr>'}</tbody><tfoot><tr><td colspan="3">Balance due</td><td class="num">${fmt.inr(b.due)}</td></tr></tfoot></table>
    <p class="doc-note">This is a computer-generated invoice and does not require a signature. TCS collected is reflected in Form 26AS against the PAN provided and can be claimed in your income-tax return. Subject to Ahmedabad jurisdiction.</p>`;
});
