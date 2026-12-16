/** Customised enquiry + Contact — validated forms that create a CRM lead (ENQ-/L- refs). */
TCV.ready(async ({ api, fmt, disc }) => {
  const $ = (s) => document.querySelector(s);
  const isContact = document.body.dataset.nav === 'contact';
  disc.crumbs($('[data-crumbs]'), [isContact ? { name: 'Contact', href: 'b2c/contact.html' } : { name: 'Plan my trip', href: 'b2c/enquiry.html' }]);
  const form = $('[data-enquiry-form]');
  const sel = $('[data-dest-options]');
  const p = disc.params();
  if (sel) {
    const { data: dest } = await api.get('destinations', {}, { delay: false });
    sel.insertAdjacentHTML('beforeend', dest.map((d) => `<option value="${fmt.escape(d.name)}">${fmt.escape(d.name)}</option>`).join('') + '<option>Somewhere new — suggest one</option>');
    const pre = dest.find((d) => d.slug === p.get('destination'));
    if (pre) sel.value = pre.name;
  }
  if (p.get('type') === 'flights') { const r = form.querySelector('[value="Flights only"]'); if (r) r.checked = true; }
  if (p.get('package')) {
    const { data: pkgs } = await api.get('packages', {}, { delay: false });
    const pk = pkgs.find((x) => x.slug === p.get('package'));
    if (pk) $('[data-enq-context]').textContent = `About: ${pk.title} (${pk.nights}N/${pk.days}D). Fields marked * are required.`;
  }
  disc.enquiryForm(form, { source: form.dataset.source || 'Website · Custom enquiry' }, () => window.scrollTo({ top: form.closest('.form-card').offsetTop - 120, behavior: 'smooth' }));
});
