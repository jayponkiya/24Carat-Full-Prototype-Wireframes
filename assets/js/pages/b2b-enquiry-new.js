/** New B2B enquiry — requirement form → ENQ- record for the partner + a CRM lead (source "B2B partner"). API: POST /api/v1/b2b/enquiries */
TCV.ready(async ({ fmt, api, ui, paths }) => {
  const e = fmt.escape;
  const c = await TCV.b2b.ctx();
  const I = TCV.b2b.I;
  const P = new URLSearchParams(location.search);
  const [{ data: ds }, { data: pk }] = await Promise.all([api.get('destinations', {}, { delay: false }), api.get('packages', {}, { delay: false })]);
  const pkg = pk.find((p) => p.id === P.get('package'));
  const root = document.querySelector('[data-root]');
  const ok = TCV.b2b.canBook(c);
  root.innerHTML = `<form class="detail" data-validate data-form novalidate><div class="detail__main stack">${ok.ok ? '' : `<p class="alert alert--danger">${e(ok.msg)}</p>`}${pkg ? `<p class="alert alert--info">${I('package')} About package <strong>${e(pkg.title)}</strong> (${pkg.id})</p>` : ''}${P.get('booking') ? `<p class="alert alert--info">${I('ticket')} About booking <strong>${e(P.get('booking'))}</strong></p>` : ''}
    <section class="card-box stack"><h2 class="h4 m-0">Customer</h2><div class="form-grid"><div class="field"><label class="field__label" for="e-n">Customer name *</label><input class="input" id="e-n" name="customer" required minlength="3"></div><div class="field"><label class="field__label" for="e-p">Mobile *</label><input class="input" id="e-p" name="phone" type="tel" required pattern="\\+91 ?[6-9]\\d{4} ?\\d{5}" data-msg="Format: +91 98XXX XXXXX" value="+91 "></div></div></section>
    <section class="card-box stack"><h2 class="h4 m-0">Trip</h2><div class="form-grid"><div class="field"><label class="field__label" for="e-d">Destination *</label><select class="select" id="e-d" name="destination" required><option value="">Select</option>${ds.map((d) => `<option ${pkg && pkg.destinationId === d.id ? 'selected' : ''}>${e(d.name)}</option>`).join('')}<option>Multiple / not decided</option></select></div><div class="field"><label class="field__label" for="e-t">Travel date *</label><input class="input" id="e-t" name="date" type="date" required min="${fmt.iso(3)}" value="${fmt.iso(45)}"></div>
    <div class="field"><label class="field__label" for="e-nt">Nights *</label><input class="input" id="e-nt" name="nights" type="number" min="1" max="30" required value="${pkg ? pkg.nights : 5}"></div><div class="field"><label class="field__label" for="e-b">Budget (₹, total)</label><input class="input" id="e-b" name="budget" type="number" min="0" step="5000"></div>
    <div class="field"><label class="field__label" for="e-a">Adults *</label><input class="input" id="e-a" name="adults" type="number" min="1" max="30" required value="2"></div><div class="field"><label class="field__label" for="e-c">Children</label><input class="input" id="e-c" name="children" type="number" min="0" max="10" value="0"></div>
    <div class="field span-all"><label class="field__label" for="e-h">Hotel level</label><select class="select" id="e-h" name="hotel"><option>3-star</option><option selected>4-star</option><option>5-star / luxury</option><option>Mix</option></select></div></div>
    <div class="field"><label class="field__label" for="e-no">Requirements *</label><textarea class="textarea" id="e-no" name="notes" rows="4" required minlength="10" placeholder="Interests, must-do experiences, meal preferences, flights needed…">${pkg ? `Customised version of ${pkg.title}. ` : ''}${P.get('custom') ? 'Bespoke itinerary needed. ' : ''}</textarea></div></section>
    <div class="bookbar"><a class="btn btn--ghost" href="enquiries.html">Cancel</a><button class="btn btn--accent btn--lg" type="submit" ${ok.ok ? '' : 'disabled'}>${I('send')} Send enquiry</button></div></div>
    <aside class="detail__side"><div class="card-box"><h2 class="h5">What happens next</h2><ol class="text-sm" style="padding-left:1.1rem;display:grid;gap:6px"><li>A planner picks up your enquiry — usually within 4 working hours.</li><li>You get a quotation at your net rates, valid 7 days.</li><li>Accept it and pay from wallet or credit.</li></ol></div></aside></form>`;
  ui.bind(root);
  root.querySelector('[data-form]').addEventListener('tcv:submit', async ({ detail: { data, form } }) => {
    const id = api.nextId('ENQ-', 2240);
    const lid = api.nextId('L-', 2270);
    const now = new Date().toISOString();
    const adults = +data.adults, children = +data.children || 0;
    const travelOffset = Math.round((new Date(data.date) - new Date().setHours(0, 0, 0, 0)) / 864e5);
    await ui.busy(form.querySelector('[type=submit]'), async () => {
      await new Promise((r) => setTimeout(r, 600));
      await api.create('enquiries', { id, partnerId: c.p.id, partner: c.p.company, status: 'New', customer: data.customer.trim(), phone: data.phone.trim(), email: '', destination: data.destination, travelOffset, nights: +data.nights, pax: { adults, children }, budget: +data.budget || 0, notes: `${data.hotel} hotels. ${data.notes}`, packageId: pkg?.id || null, bookingId: P.get('booking') || null, createdOffset: 0, quote: null, thread: [{ by: 'partner', atOffset: 0, text: `${data.hotel} hotels. ${data.notes}` }], leadId: lid, createdAt: now });
      await api.create('leads', { id: lid, enquiryRef: id, name: data.customer.trim(), phone: data.phone.trim(), email: '', city: c.p.city || '', source: 'B2B partner', destination: data.destination, packageId: pkg?.id || null, pax: adults + children, travelOffset, budget: +data.budget || null, stage: 'New', assignedTo: 'U-007', createdOffset: 0, priority: 'Medium', nextFollowUpOffset: 0, lostReason: null, value: null, partnerId: c.p.id, notes: [{ atOffset: 0, by: 'system', text: `Enquiry ${id} from ${c.p.company}: ${data.notes}` }], activity: [{ atOffset: 0, type: 'created', text: `Lead created from B2B enquiry ${id} by ${c.p.company}` }], createdAt: now });
    });
    ui.toast(`Enquiry ${id} sent. A planner will reply soon.`, { type: 'success', title: 'Enquiry sent' });
    setTimeout(() => (location.href = paths.url(`b2b/enquiry.html?id=${id}`)), 700);
  });
});
