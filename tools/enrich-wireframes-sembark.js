/**
 * Enrich full prototype wireframes:
 * - Mark PDF-confirmed screens as CORE
 * - Add Sembark-inspired CRM screens as ADDON (yellow tag)
 * - Client-friendly "How it works" notes in the side panel
 * - Scope filter (All / Core / Addon)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'docs', '24Carat-Full-Prototype-Wireframes.html');
const OUT_DOCS = SRC;
const OUT_DATA = 'D:/Dipeshbhai/data/24 Carat Vacations — Full Prototype Wireframes.html';

const W = 1280;
const H = 900;

const box = (x, y, w, h, fill, extra = {}) => ({ t: 'box', x, y, w, h, fill, ...extra });
const lbl = (x, y, w, h, s, o = {}) => ({ t: 'lbl', x, y, w, h, s, ...o });
const h1 = (x, y, w, h, s, o = {}) => ({ t: 'h1', x, y, w, h, s, ...o });
const p = (x, y, w, h, s, o = {}) => ({ t: 'p', x, y, w, h, s, ...o });
const btn = (x, y, w, h, s, o = {}) => ({ t: 'btn', x, y, w, h, s, ...o });
const lnk = (x, y, w, h, s, o = {}) => ({ t: 'lnk', x, y, w, h, s, ...o });
const inp = (x, y, w, h, s, o = {}) => ({ t: 'inp', x, y, w, h, s, ...o });
const sel = (x, y, w, h, s, o = {}) => ({ t: 'sel', x, y, w, h, s, ...o });
const date = (x, y, w, h, s, o = {}) => ({ t: 'date', x, y, w, h, s, ...o });
const srch = (x, y, w, h, s, o = {}) => ({ t: 'srch', x, y, w, h, s, ...o });
const pill = (x, y, w, h, s, o = {}) => ({ t: 'pill', x, y, w, h, s, ...o });
const img = (x, y, w, h, s = '') => ({ t: 'img', x, y, w, h, s });
const note = (x, y, w, h, s) => ({ t: 'note', x, y, w, h, s });
const grid = (x, y, w, h, rows, rowh, rh, cw) => ({ t: 'grid', x, y, w, h, rows, rowh, rh, cw });
const tabs = (x, y, w, h, items, selIdx, hrefs) => ({ t: 'tabs', x, y, w, h, items, sel: selIdx, hrefs });
const chk = (x, y, w, h, s, o = {}) => ({ t: 'chk', x, y, w, h, s, ...o });

function crmChrome(activeKey) {
  const items = [
    ['Dashboard', 'c-dashboard'],
    ['Tasks', 'c-tasks'],
    ['Leads', 'c-leads'],
    ['Customers', 'c-customers'],
    ['Partners', 'c-partners'],
    ['Packages', 'c-packages'],
    ['Bookings', 'c-bookings'],
    ['Documents', 'c-documents'],
    ['Reports', 'c-reports'],
    ['★ Movement', 'c-movement'],
    ['★ Visas', 'c-visas'],
    ['★ Suppliers', 'c-suppliers'],
  ];
  const els = [box(0, 0, 220, H, 'dark')];
  items.forEach(([label, key], i) => {
    const y = 70 + i * 36;
    if (key === activeKey) els.push(box(8, y - 6, 204, 32, 'mid'));
    els.push(lnk(24, y, 180, 22, label, { fs: 13, c: 'inv', href: key, b: key === activeKey }));
  });
  els.push(lbl(24, 30, 160, 22, '24 CARAT · CRM', { fs: 12, b: true, c: 'inv' }));
  return els;
}

function addonScreen(meta, bodyEls) {
  return {
    key: meta.key,
    app: 'CRM & Admin',
    section: meta.section,
    title: meta.title,
    route: meta.route,
    scope: 'addon',
    status: 'addon',
    notes: meta.notes,
    how: meta.how,
    w: W,
    h: H,
    els: [
      ...crmChrome(meta.key),
      box(220, 0, W - 220, 56, 'light'),
      lbl(240, 16, 400, 24, 'CRM · Add-on module', { fs: 12, c: 'm' }),
      pill(1000, 14, 90, 28, 'ADDON'),
      note(1080, 70, 170, 70, 'ADDON\nNot in PDF SOW\nSembark-style'),
      ...bodyEls,
    ],
  };
}

function buildAddonScreens() {
  return [
    addonScreen(
      {
        key: 'c-movement',
        section: 'Add-ons · Operations',
        title: 'Tour movement calendar',
        route: '/crm/movement',
        how: [
          'One colour-coded calendar of every confirmed trip for the day / week.',
          'Ops sees who is arriving, hotel check-ins, vehicle allotments and guides in one view.',
          'Click a trip bar → opens the booking detail. Drag is demo-only in the prototype.',
          'Inspired by Sembark “Tour Movement Chart”. Marked ADDON because Pages & Flows PDF does not list a calendar screen.',
        ],
        notes: [
          'ADDON — Sembark-style operations calendar (not in 24Carat_Pages_and_Flows.pdf).',
          'Synced from Confirmed / Paid bookings in the prototype.',
          'Colour by status: arrival / in-house / departure / transfer.',
        ],
      },
      [
        h1(240, 80, 500, 32, 'Tour movement calendar', { fs: 22 }),
        tabs(240, 120, 520, 32, ['Day', 'Week', 'Month'], 1),
        date(780, 120, 180, 32, '12 Jan 2027'),
        btn(980, 120, 120, 32, 'Export', { sm: true }),
        box(240, 170, 1000, 520, 'white'),
        lbl(260, 190, 200, 20, 'Mon 12', { fs: 12, b: true }),
        lbl(420, 190, 200, 20, 'Tue 13', { fs: 12, b: true }),
        lbl(580, 190, 200, 20, 'Wed 14', { fs: 12, b: true }),
        lbl(740, 190, 200, 20, 'Thu 15', { fs: 12, b: true }),
        lbl(900, 190, 200, 20, 'Fri 16', { fs: 12, b: true }),
        box(260, 230, 140, 50, 'mid'),
        lbl(270, 245, 120, 22, 'TCV-10542 Bali', { fs: 11, href: 'c-booking-detail' }),
        box(420, 300, 140, 50, 'light'),
        lbl(430, 315, 120, 22, 'TCV-10488 DXB', { fs: 11, href: 'c-booking-detail' }),
        box(580, 230, 140, 70, 'mid'),
        lbl(590, 250, 120, 30, 'Transfer\nAirport→Ubud', { fs: 11 }),
        box(740, 360, 140, 50, 'light'),
        lbl(750, 375, 120, 22, 'Checkout HTL', { fs: 11 }),
      ]
    ),

    addonScreen(
      {
        key: 'c-visas',
        section: 'Add-ons · Operations',
        title: 'Visa management',
        route: '/crm/visas',
        how: [
          'Track visa type, country, guest docs and application stage per traveller.',
          'Sales can add visa as a paid line on a custom quote; Ops updates status here.',
          'Guest uploads still use the existing Documents queue (PDF-confirmed).',
          'ADDON — Visa module is Sembark-like; not listed as its own CRM menu in the PDF.',
        ],
        notes: [
          'ADDON — Visa pipeline (Applied → Under process → Approved / Rejected).',
          'Links to customer + booking. Fee lines can feed quotation.',
        ],
      },
      [
        h1(240, 80, 400, 32, 'Visa management', { fs: 22 }),
        srch(240, 130, 280, 34, 'Search guest / booking'),
        sel(540, 130, 160, 34, 'Country'),
        sel(720, 130, 160, 34, 'Status'),
        btn(900, 130, 140, 34, 'New visa', { pr: true }),
        grid(
          240,
          190,
          1000,
          320,
          [
            ['Guest', 'Country', 'Type', 'Booking', 'Stage', ''],
            ['Ananya Shah', 'Indonesia', 'Tourist e-Visa', 'TCV-10542', '[Under process]', 'Open'],
            ['Rohan Shah', 'Indonesia', 'Tourist e-Visa', 'TCV-10542', '[Approved]', 'Open'],
            ['Meera Patel', 'UAE', 'Visit 30D', 'TCV-10488', '[Docs pending]', 'Open'],
          ],
          48,
          [null, 'c-customer-detail', 'c-customer-detail', 'c-customer-detail'],
          [0.2, 0.14, 0.18, 0.14, 0.18, 0.16]
        ),
      ]
    ),

    addonScreen(
      {
        key: 'c-suppliers',
        section: 'Add-ons · Suppliers',
        title: 'Supplier contracts & rates',
        route: '/crm/suppliers',
        how: [
          'Store hotel / transport / activity contracts with season rates.',
          'Sales itinerary builder can pull contracted rates for auto-costing (demo).',
          'PDF SOW only assumes ONE live supplier API (TBO/TripJack) for flights/hotels search — this contract library is an ADDON for DMC-style costing like Sembark.',
        ],
        notes: [
          'ADDON — Contract master + season prices.',
          'Bulk upload mock. Does not replace the single live supplier API decision.',
        ],
      },
      [
        h1(240, 80, 520, 32, 'Supplier contracts', { fs: 22 }),
        tabs(240, 130, 500, 32, ['Hotels', 'Transport', 'Activities'], 0),
        btn(1000, 130, 160, 34, 'Add contract', { pr: true }),
        grid(
          240,
          190,
          1000,
          280,
          [
            ['Supplier', 'City', 'Season', 'Room / service', 'Net rate', ''],
            ['Ubud Garden Resort', 'Bali', 'Peak', 'Deluxe double', '₹6,800', 'Edit'],
            ['Marina Transfers', 'Dubai', 'All year', 'Innova airport', '₹2,200', 'Edit'],
            ['Desert Safari Co', 'Dubai', 'Winter', 'Shared SIC', '₹3,450', 'Edit'],
          ],
          48,
          null,
          [0.24, 0.12, 0.12, 0.2, 0.14, 0.18]
        ),
        lnk(240, 500, 260, 22, 'Open supplier ledger →', { href: 'c-supplier-ledger' }),
      ]
    ),

    addonScreen(
      {
        key: 'c-supplier-ledger',
        section: 'Add-ons · Suppliers',
        title: 'Supplier ledger',
        route: '/crm/suppliers/ledger',
        how: [
          'Running balance of advances, invoices and payments to each supplier.',
          'Ops/Finance reconcile without Excel. Export demo → toast.',
          'ADDON — PDF wallet ledger covers customer/agent wallets only, not supplier payables.',
        ],
        notes: ['ADDON — Payable ledger per supplier.', 'Filter by date / type; export CSV demo.'],
      },
      [
        h1(240, 80, 400, 32, 'Supplier ledger', { fs: 22 }),
        sel(240, 130, 280, 34, 'Supplier: Ubud Garden'),
        date(540, 130, 160, 34, 'From'),
        date(720, 130, 160, 34, 'To'),
        btn(900, 130, 120, 34, 'Export', { sm: true }),
        lbl(240, 180, 300, 24, 'Outstanding ₹1,24,500', { fs: 16, b: true }),
        grid(
          240,
          220,
          1000,
          280,
          [
            ['Date', 'Type', 'Ref', 'Debit', 'Credit', 'Balance'],
            ['08 Jan', 'Advance', 'PO-881', '₹50,000', '—', '₹50,000'],
            ['12 Jan', 'Invoice', 'HTL-5521', '—', '₹68,000', '₹1,18,000'],
            ['14 Jan', 'Payment', 'UTR…992', '₹40,000', '—', '₹78,000'],
          ],
          48
        ),
      ]
    ),

    addonScreen(
      {
        key: 'c-lead-rules',
        section: 'Add-ons · Sales automation',
        title: 'Auto lead distribution',
        route: '/crm/leads/rules',
        how: [
          'Rules assign new website / B2B / ads leads to the right salesperson (round-robin or by destination).',
          'Core Leads list/board stays PDF-confirmed; this screen only configures routing.',
          'ADDON — Sembark “Auto-Lead Distribution”. Manual assign on lead detail remains available.',
        ],
        notes: [
          'ADDON — Distribution rules engine (demo toggles).',
          'Example: Bali → Priya; Dubai → Aman; else round-robin Sales team.',
        ],
      },
      [
        h1(240, 80, 500, 32, 'Lead distribution rules', { fs: 22 }),
        chk(240, 130, 400, 28, 'Enable auto-assign for Website leads', { on: true }),
        chk(240, 170, 400, 28, 'Enable auto-assign for B2B enquiries', { on: true }),
        box(240, 220, 900, 280, 'white'),
        lbl(260, 250, 600, 22, 'Rule 1 — Destination = Bali → assign Priya (Sales)', { fs: 14 }),
        lbl(260, 300, 600, 22, 'Rule 2 — Destination = Dubai → assign Aman (Sales)', { fs: 14 }),
        lbl(260, 350, 600, 22, 'Rule 3 — Else → Round robin among Sales role', { fs: 14 }),
        btn(260, 420, 180, 36, 'Add rule', { pr: true }),
        lnk(460, 428, 200, 22, 'Back to Leads', { href: 'c-leads' }),
      ]
    ),

    addonScreen(
      {
        key: 'c-lead-capture',
        section: 'Add-ons · Sales automation',
        title: 'Lead capture integrations',
        route: '/crm/leads/capture',
        how: [
          'Shows how Meta / Google / website form / WhatsApp webhooks would push into CRM Leads.',
          'Prototype: toggle “connected” and push a sample lead into the Leads list (localStorage).',
          'Real WhatsApp/OTP automation stays OUT OF SCOPE per PDF — this is a UI mock of API capture only.',
        ],
        notes: [
          'ADDON — Lead API integrations panel.',
          'PDF already has website + B2B enquiry → lead; this adds ads/API sources visually.',
        ],
      },
      [
        h1(240, 80, 520, 32, 'Lead capture sources', { fs: 22 }),
        box(240, 140, 300, 160, 'white'),
        lbl(260, 170, 240, 22, 'Website form', { fs: 15, b: true }),
        pill(260, 210, 100, 26, 'Connected'),
        btn(260, 250, 160, 32, 'Test push', { sm: true, href: 'c-leads' }),
        box(560, 140, 300, 160, 'white'),
        lbl(580, 170, 240, 22, 'Meta / Google Ads', { fs: 15, b: true }),
        pill(580, 210, 110, 26, 'Demo only'),
        btn(580, 250, 160, 32, 'Connect', { sm: true }),
        box(880, 140, 300, 160, 'white'),
        lbl(900, 170, 240, 22, 'WhatsApp webhook', { fs: 15, b: true }),
        pill(900, 210, 140, 26, 'Out of scope'),
        note(240, 340, 500, 90, 'OTP / live WhatsApp automation\n= OUT OF SCOPE (PDF).\nShow as coming-soon only.'),
      ]
    ),

    addonScreen(
      {
        key: 'c-checkinout',
        section: 'Add-ons · Operations',
        title: 'Check-in / check-out report',
        route: '/crm/reports/check-in-out',
        how: [
          'Daily list of hotel check-ins and check-outs across all live trips.',
          'Ops uses it for rooming lists and supplier coordination.',
          'ADDON — Sembark trip check-in/out report; PDF Reports hub has 7 reports but not this named view.',
        ],
        notes: ['ADDON — Filter by date / hotel / supplier.', 'Export CSV demo.'],
      },
      [
        h1(240, 80, 520, 32, 'Check-in / check-out', { fs: 22 }),
        date(240, 130, 180, 34, '12 Jan 2027'),
        sel(440, 130, 200, 34, 'All hotels'),
        tabs(660, 130, 280, 34, ['Check-in', 'Check-out'], 0),
        grid(
          240,
          190,
          1000,
          280,
          [
            ['Guest', 'Hotel', 'Booking', 'Rooms', 'Time', ''],
            ['Shah (2)', 'Ubud Garden', 'TCV-10542', '1 Deluxe', '14:00', 'Open'],
            ['Patel (3)', 'Taj Dubai', 'TCV-10488', '1 Suite', '15:00', 'Open'],
          ],
          48,
          [null, 'c-booking-detail', 'c-booking-detail'],
          [0.18, 0.22, 0.16, 0.14, 0.12, 0.18]
        ),
      ]
    ),

    addonScreen(
      {
        key: 'c-hotel-inq',
        section: 'Add-ons · Operations',
        title: 'Hotel inquiry desk',
        route: '/crm/hotel-inquiries',
        how: [
          'Central place for all hotel allotment / rate inquiries raised by Sales while quoting.',
          'Status: Open → Waiting supplier → Confirmed / Declined.',
          'ADDON — not a PDF menu; complements Custom package builder.',
        ],
        notes: ['ADDON — Internal hotel inquiry queue with notes.', 'Links to custom package / booking.'],
      },
      [
        h1(240, 80, 480, 32, 'Hotel inquiries', { fs: 22 }),
        btn(1000, 80, 160, 34, 'New inquiry', { pr: true }),
        grid(
          240,
          140,
          1000,
          320,
          [
            ['#', 'Hotel', 'Dates', 'Owner', 'Status', ''],
            ['HI-221', 'Ubud Garden', '12–18 Jan', 'Priya', '[Waiting]', 'Open'],
            ['HI-218', 'Taj Dubai', '5–9 Feb', 'Aman', '[Confirmed]', 'Open'],
            ['HI-210', 'Conrad Maldives', 'Mar', 'Priya', '[Declined]', 'Open'],
          ],
          48
        ),
      ]
    ),

    addonScreen(
      {
        key: 'c-proforma',
        section: 'Add-ons · Finance',
        title: 'Proforma invoice',
        route: '/crm/bookings/proforma',
        how: [
          'Generate a proforma from a Quoted custom package or Draft booking before payment.',
          'Customer / agent sees amount clarity; final tax invoice stays on confirmed payment (existing).',
          'ADDON — Sembark proforma; PDF lists voucher/invoice after booking, not a separate proforma screen.',
        ],
        notes: ['ADDON — Proforma PDF/print mock.', 'Convert to booking when accepted.'],
      },
      [
        h1(240, 80, 400, 32, 'Proforma INV-P-118', { fs: 22 }),
        box(240, 140, 700, 420, 'white'),
        lbl(270, 180, 500, 22, 'Bill to: Ananya Shah', { fs: 14, b: true }),
        lbl(270, 220, 500, 60, 'Custom Bali + Dubai · 8N\nValid till 20 Jan 2027', { fs: 13 }),
        lbl(270, 300, 400, 24, 'Total ₹1,12,770 (incl. GST)', { fs: 18, b: true }),
        btn(270, 360, 180, 40, 'Print / PDF', { pr: true }),
        btn(470, 360, 200, 40, 'Convert to booking', { href: 'c-booking-new' }),
        lnk(270, 430, 220, 22, '← Custom package', { href: 'c-custom-review' }),
      ]
    ),

    addonScreen(
      {
        key: 'c-call-log',
        section: 'Add-ons · Sales automation',
        title: 'Click-to-call log',
        route: '/crm/calls',
        how: [
          'Demo of calling a lead from CRM and auto-logging the outcome.',
          'No real telephony — buttons simulate Connected / Missed / Voicemail.',
          'ADDON — Sembark click-to-call; PDF has notes/follow-ups only.',
        ],
        notes: ['ADDON — Call activity timeline on lead.', 'Outcomes feed follow-up reminders.'],
      },
      [
        h1(240, 80, 400, 32, 'Call log', { fs: 22 }),
        btn(900, 80, 200, 36, 'Call lead L-2231', { pr: true, href: 'c-lead-detail' }),
        grid(
          240,
          140,
          1000,
          280,
          [
            ['Time', 'Lead', 'Agent', 'Duration', 'Outcome'],
            ['10:42', 'L-2231', 'Priya', '3m 12s', '[Connected]'],
            ['09:15', 'L-2201', 'Aman', '—', '[Missed]'],
            ['Yesterday', 'L-2188', 'Priya', '1m 05s', '[Voicemail]'],
          ],
          48
        ),
      ]
    ),
  ];
}

/** Client-friendly how-it-works for core CRM screens (PDF-confirmed). */
const CORE_HOW = {
  'c-dashboard': [
    'Start-of-day control room: KPIs for leads, tasks, bookings, revenue, pending docs and top-ups.',
    'Charts update from the shared demo data (same bookings you create on B2C/B2B).',
    'Role decides what cards you see (Sales vs Ops vs Admin).',
  ],
  'c-leads': [
    'Every website enquiry, B2B enquiry and manual walk-in lands here as a Lead.',
    'Use List or Pipeline board; drag stages New → Contacted → Quoted → Follow-up → Won/Lost.',
    'Open a lead to assign owner, add notes, create a custom package or convert to customer.',
  ],
  'c-lead-board': [
    'Kanban of the same leads. Dragging a card updates stage immediately (saved in browser).',
  ],
  'c-lead-detail': [
    'Single enquiry workspace: timeline, follow-ups, tasks, convert to customer, start custom package or booking.',
  ],
  'c-customers': [
    'Master list of passengers/customers with wallet balance and booking history.',
  ],
  'c-customer-detail': [
    '360° profile: trips, wallet, documents, linked leads and internal notes.',
  ],
  'c-partners': [
    'Travel agents & sales partners. Pending tab is where Admin approves new B2B registrations (F14).',
  ],
  'c-partner-detail': [
    'Approve / reject, set pricing group and credit limit, review KYC and activity.',
  ],
  'c-tasks': [
    'Work queue for the team. Link tasks to leads, bookings or customers; set due date and priority.',
  ],
  'c-task-board': [
    'Drag cards across To Do → In Progress → On Hold → Completed.',
  ],
  'c-packages': [
    'Catalogue of sellable packages (Draft / Published). Published ones appear on B2C and B2B.',
  ],
  'c-package-edit': [
    '7-tab editor: Basic → Itinerary → Inclusions → Departures → Pricing → Vehicles → Publish.',
  ],
  'c-custom-packages': [
    'Requests from website builder / B2B / staff. Quote, adjust margin, send, convert to booking (F13).',
  ],
  'c-custom-builder': [
    'Sales builds a tailored trip with component pricing — PDF-confirmed custom package builder.',
  ],
  'c-bookings': [
    'All channels in one list (Website, Agent, Partner, Employee) with status and payment filters.',
  ],
  'c-booking-detail': [
    'Source of truth after sale: travellers, services, supplier status, payments, timeline, amend/cancel.',
  ],
  'c-documents': [
    'Verification queue for passports and IDs uploaded by customers/agents. Secure viewer with expiry.',
  ],
  'c-wallets': [
    'Admin view of customer and B2B wallets, top-ups, credit limits, adjustments and ledger (F17).',
  ],
  'c-content-home': [
    'Edit home banners / sections; changes show on the B2C website via localStorage (F19).',
  ],
  'c-content-lightbox': [
    'Promo lightbox schedule and frequency. Use ?promo on B2C to force-show in demos.',
  ],
  'c-reports': [
    'Seven PDF-listed reports with date filter and CSV/Excel export demo.',
  ],
  'c-roles': [
    'Permission matrix. Toggles affect which CRM sidebar items a role sees in this prototype.',
  ],
  'c-settings': [
    'Company, GST %, email templates preview, masked gateway/supplier credentials, integration status.',
  ],
};

const CORE_PREFIXES = ['b-', 'c-', 'w-'];

function enrichExisting(screens) {
  return screens.map((s) => {
    const out = { ...s };
    if (!out.scope) {
      out.scope = s.key && s.key.startsWith('c-') && false ? 'core' : 'core';
      // Prototype launcher is meta
      if (s.app === 'Prototype') out.scope = 'core';
    }
    if (CORE_HOW[s.key]) out.how = CORE_HOW[s.key];
    else if (!out.how) {
      out.how = [
        `${s.title} — part of the confirmed Pages & Flows map (${s.app}).`,
        `Route: ${s.route}`,
        ...(s.notes || []).slice(0, 3),
      ];
    }
    // Tag existing notes that mention optional B2B builder etc.
    if (/optional/i.test(s.title) || /optional/i.test((s.notes || []).join(' '))) {
      if (!/ADDON/i.test((s.notes || []).join(' '))) {
        out.notes = [
          'OPTIONAL in PDF (change request if expanded) — shown in prototype for demo completeness.',
          ...(out.notes || []),
        ];
      }
    }
    return out;
  });
}

function patchShell(html) {
  // CSS for addon badges + scope filter
  const css = `
.tag-scope{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.04em;padding:2px 7px;border-radius:999px;margin-left:6px;vertical-align:middle}
.tag-core{background:#E6F6EF;color:#126A47}
.tag-addon{background:#FFF3A6;color:#7A5A00;border:1px solid #E0C84A}
.nav a .tag-scope{font-size:9px;padding:1px 5px;margin-left:4px}
.map .card .tag-scope{position:absolute;top:8px;right:8px;z-index:2}
.map .card{position:relative}
.side .scope-banner{display:inline-flex;align-items:center;gap:8px;margin:8px 0 4px;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700}
.side .scope-banner.core{background:#E6F6EF;color:#126A47}
.side .scope-banner.addon{background:#FFF3A6;color:#7A5A00}
.side .how li{margin:6px 0}
.legend{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 14px;font-size:13px;color:var(--mut)}
.legend span{display:inline-flex;align-items:center;gap:6px}
`;
  html = html.replace('</style>', css + '</style>');

  // Scope filter buttons next to app filter
  html = html.replace(
    `<button data-app="Prototype" aria-pressed="false">Launcher</button>
  </div>`,
    `<button data-app="Prototype" aria-pressed="false">Launcher</button>
  </div>
  <div class="seg" role="group" aria-label="Filter by scope">
    <button data-scope="all" aria-pressed="true">All scope</button>
    <button data-scope="core" aria-pressed="false">PDF Core</button>
    <button data-scope="addon" aria-pressed="false">ADDON</button>
  </div>`
  );

  // Patch JS: scope filter + how panel + badges
  const oldVis = 'function vis(s){return app===\'all\'||s.app===app}';
  const newVis = `let scope='all';
function vis(s){const appOk=app==='all'||s.app===app;const sc=s.scope||'core';const scopeOk=scope==='all'||sc===scope;return appOk&&scopeOk}`;
  if (!html.includes(oldVis)) throw new Error('vis() not found for patch');
  html = html.replace(oldVis, newVis);

  html = html.replace(
    `h+=\`<a href="#\${s.key}" class="\${s.key===cur?'on':''}"><small>\${s.n}</small>\${esc(s.title)}</a>\`});`,
    `h+=\`<a href="#\${s.key}" class="\${s.key===cur?'on':''}"><small>\${s.n}</small>\${esc(s.title)}\${(s.scope||'core')==='addon'?'<span class="tag-scope tag-addon">ADDON</span>':''}</a>\`});`
  );

  html = html.replace(
    `h+=\`<a class="card" href="#\${s.key}"><div class="th" data-k="\${s.key}"></div><b>\${s.n}. \${esc(s.title)}</b><small>\${esc(s.route)}</small></a>\`});`,
    `h+=\`<a class="card" href="#\${s.key}"><div class="th" data-k="\${s.key}"></div>\${(s.scope||'core')==='addon'?'<span class="tag-scope tag-addon">ADDON</span>':'<span class="tag-scope tag-core">CORE</span>'}<b>\${s.n}. \${esc(s.title)}</b><small>\${esc(s.route)}</small></a>\`});`
  );

  // Side panel: insert how + scope banner after title
  html = html.replace(
    `$('side').innerHTML=\`<h2>\${esc(s.title)}</h2><code>\${esc(s.route)}</code><div style="margin-top:6px;color:var(--mut);font-size:13px">\${esc(s.app)} · \${esc(s.section)}</div>
 <h4>UX and behaviour notes</h4><ul>\${s.notes.map(n=>\`<li>\${esc(n)}</li>\`).join('')}</ul>`,
    `$('side').innerHTML=\`<h2>\${esc(s.title)}</h2><code>\${esc(s.route)}</code><div style="margin-top:6px;color:var(--mut);font-size:13px">\${esc(s.app)} · \${esc(s.section)}</div>
 <div class="scope-banner \${(s.scope||'core')==='addon'?'addon':'core'}">\${(s.scope||'core')==='addon'?'ADDON · Sembark-style (not in PDF SOW)':'CORE · Confirmed in Pages & Flows PDF'}</div>
 <h4>How it works (for client review)</h4><ul class="how">\${(s.how||s.notes||[]).map(n=>\`<li>\${esc(n)}</li>\`).join('')}</ul>
 <h4>UX and behaviour notes</h4><ul>\${s.notes.map(n=>\`<li>\${esc(n)}</li>\`).join('')}</ul>`
  );

  // Map intro + legend
  html = html.replace(
    'wireframes covering the full static prototype — B2C website, B2B portal and CRM &amp; admin — matching built functionality A–Z. Open any screen and click through like the real product, or step through F1–F19',
    'wireframes for the full static prototype (B2C · B2B · CRM). <b>CORE</b> = confirmed in 24Carat_Pages_and_Flows.pdf. <b>ADDON</b> = Sembark-style extras for client approval (yellow tag). Click screens or step F1–F19'
  );

  html = html.replace(
    '<h2 style="margin:6px 0 8px;font-size:18px">Flows</h2>',
    `<div class="legend"><span><span class="tag-scope tag-core">CORE</span> PDF / SOW confirmed</span><span><span class="tag-scope tag-addon">ADDON</span> Sembark-inspired — approve to keep</span></div><h2 style="margin:6px 0 8px;font-size:18px">Flows</h2>`
  );

  // How-to side text
  html = html.replace(
    'Live premium UI lives in the prototype repo (b2c/ · b2b/ · crm/). This file is the A–Z clickable map of that build.',
    'Yellow <b>ADDON</b> = beyond Pages &amp; Flows PDF (Sembark-like). Green <b>CORE</b> = confirmed scope. Live UI: b2c/ · b2b/ · crm/ in the prototype repo.'
  );

  // Scope filter handlers
  html = html.replace(
    `document.querySelectorAll('.seg [data-app]').forEach(b=>b.onclick=()=>{app=b.dataset.app;document.querySelectorAll('.seg [data-app]').forEach(x=>x.setAttribute('aria-pressed',x===b));cur?list():map()});`,
    `document.querySelectorAll('.seg [data-app]').forEach(b=>b.onclick=()=>{app=b.dataset.app;document.querySelectorAll('.seg [data-app]').forEach(x=>x.setAttribute('aria-pressed',x===b));cur?list():map()});
document.querySelectorAll('.seg [data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;document.querySelectorAll('.seg [data-scope]').forEach(x=>x.setAttribute('aria-pressed',x===b));cur?list():map()});`
  );

  // Addon flows
  const flowInject = `
D.flows.A1={code:'A1',name:'ADDON · Movement calendar',actor:'Operations',steps:['c-bookings','c-booking-detail','c-movement']};
D.flows.A2={code:'A2',name:'ADDON · Visa + docs',actor:'Operations',steps:['c-visas','c-documents','c-document-view','c-customer-detail']};
D.flows.A3={code:'A3',name:'ADDON · Supplier costing',actor:'Admin / Sales',steps:['c-suppliers','c-supplier-ledger','c-custom-builder','c-proforma']};
D.flows.A4={code:'A4',name:'ADDON · Lead automation',actor:'Admin / Sales',steps:['c-lead-capture','c-lead-rules','c-leads','c-lead-detail','c-call-log']};
`;
  html = html.replace(
    'Object.values(D.flows).forEach(f=>{const o=document.createElement(\'option\');',
    flowInject + 'Object.values(D.flows).forEach(f=>{const o=document.createElement(\'option\');'
  );

  return html;
}

function main() {
  let html = fs.readFileSync(SRC, 'utf8');
  const m = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('data JSON missing — run build-full-wireframes.js first');
  const D = JSON.parse(m[1]);

  // Remove previous addon screens if re-run
  D.screens = D.screens.filter((s) => s.scope !== 'addon' && !String(s.key).match(/^c-(movement|visas|suppliers|supplier-ledger|lead-rules|lead-capture|checkinout|hotel-inq|proforma|call-log)$/));

  D.screens = enrichExisting(D.screens);
  const addons = buildAddonScreens();
  // Insert addons after CRM core block (end)
  D.screens = [...D.screens, ...addons];

  D.meta = {
    ...(D.meta || {}),
    enriched: '2026-12-16',
    scopeLegend: {
      core: 'Confirmed in 24Carat_Pages_and_Flows.pdf / SOW v1.0',
      addon: 'Sembark-inspired extra — not in PDF; client must approve',
    },
    reference: 'https://sembark.com/',
  };

  html = html.replace(m[0], `<script id="data" type="application/json">${JSON.stringify(D)}</script>`);
  html = patchShell(html);
  html = html.replace(
    '<title>24 Carat Vacations — Full Prototype Wireframes (B2C · B2B · CRM)</title>',
    '<title>24 Carat Vacations — Full Prototype Wireframes (CORE + Sembark ADDON)</title>'
  );

  fs.writeFileSync(OUT_DOCS, html);
  try {
    fs.writeFileSync(OUT_DATA, html);
  } catch (e) {
    console.warn(e.message);
  }

  const counts = { core: 0, addon: 0 };
  D.screens.forEach((s) => {
    counts[s.scope || 'core']++;
  });
  console.log('screens', D.screens.length, counts);
  console.log('addon keys', addons.map((a) => a.key).join(', '));
  console.log('wrote', OUT_DOCS);
}

main();
