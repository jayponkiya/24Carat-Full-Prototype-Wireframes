const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'crm');

const pages = [
  { file: 'movement.html', addon: 'movement', nav: 'movement', title: 'Tour movement calendar' },
  { file: 'visas.html', addon: 'visas', nav: 'visas', title: 'Visa management' },
  { file: 'suppliers.html', addon: 'suppliers', nav: 'suppliers', title: 'Supplier contracts' },
  { file: 'supplier-ledger.html', addon: 'supplier-ledger', nav: 'suppliers', title: 'Supplier ledger' },
  { file: 'lead-rules.html', addon: 'lead-rules', nav: 'lead-rules', title: 'Auto lead distribution' },
  { file: 'lead-capture.html', addon: 'lead-capture', nav: 'lead-capture', title: 'Lead capture integrations' },
  { file: 'check-in-out.html', addon: 'checkinout', nav: 'checkinout', title: 'Check-in / check-out' },
  { file: 'hotel-inquiries.html', addon: 'hotel-inquiries', nav: 'hotel-inquiries', title: 'Hotel inquiries' },
  { file: 'proforma.html', addon: 'proforma', nav: 'proforma', title: 'Proforma invoice' },
  { file: 'calls.html', addon: 'calls', nav: 'calls', title: 'Click-to-call log' },
];

function html(p) {
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${p.title} · CRM · 24 Carat Vacations</title>
  <meta name="description" content="24 Carat Vacations CRM ADDON — ${p.title}.">
  <meta name="robots" content="noindex, nofollow">
  <link rel="icon" href="../logo.png">
  <link rel="stylesheet" href="../assets/vendor/flatpickr/flatpickr.min.css">
  <link rel="stylesheet" href="../assets/css/bundle-crm.css">
  <link rel="stylesheet" href="../assets/css/pages/crm.css">
</head>
<body class="theme-crm" data-app="crm" data-auth="required" data-perm="addons" data-nav="${p.nav}" data-addon="${p.addon}">
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="app">
    <div data-include="sidebar-crm"></div>
    <div class="main">
      <div data-include="topbar"></div>
      <main id="main" class="page">
        <div class="page-head">
          <div>
            <nav aria-label="Breadcrumb"><ol class="breadcrumb" role="list">
              <li><a href="dashboard.html">Dashboard</a></li>
              <li><span aria-current="page">${p.title}</span></li>
            </ol></nav>
            <h1 data-h1>${p.title}</h1>
            <p class="page-head__sub" data-sub></p>
          </div>
        </div>
        <div class="addon-banner" role="note">
          <span class="badge badge--gold">ADDON</span>
          <span>Sembark-inspired module — <strong>not</strong> listed in <code>24Carat_Pages_and_Flows.pdf</code>. Keep only if the client approves.</span>
        </div>
        <section data-addon-root aria-live="polite"><div class="skeleton skeleton--card"></div></section>
      </main>
      <div data-include="app-footer"></div>
    </div>
  </div>
  <script src="../assets/vendor/lucide/icons.js"></script>
  <script src="../assets/vendor/gsap/gsap.min.js" defer></script>
  <script src="../assets/vendor/gsap/ScrollTrigger.min.js" defer></script>
  <script src="../assets/vendor/flatpickr/flatpickr.min.js" defer></script>
  <script src="../assets/js/core/paths.js" defer></script>
  <script src="../assets/js/core/store.js" defer></script>
  <script src="../assets/js/core/format.js" defer></script>
  <script src="../assets/js/core/api.js" defer></script>
  <script src="../assets/js/core/include.js" defer></script>
  <script src="../assets/js/core/router-guard.js" defer></script>
  <script src="../assets/js/core/ui.js" defer></script>
  <script src="../assets/js/core/roadmap.js" defer></script>
  <script src="../assets/js/core/motion.js" defer></script>
  <script src="../assets/js/modules/crm.js" defer></script>
  <script src="../assets/js/pages/crm-addons.js" defer></script>
  <script src="../assets/js/core/app.js" defer></script>
</body>
</html>
`;
}

pages.forEach((p) => {
  fs.writeFileSync(path.join(dir, p.file), html(p));
  console.log('wrote', p.file);
});
