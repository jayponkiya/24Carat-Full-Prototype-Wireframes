/**
 * CRM Sembark-style ADDON pages (not in Pages & Flows PDF).
 * data-addon on <body> selects the view.
 */
(function (TCV) {
  'use strict';

  const ADDONS = {
    movement: {
      title: 'Tour movement calendar',
      sub: 'ADDON · Sembark-style ops calendar of confirmed trips (not in PDF menu list).',
      render(root) {
        const days = ['Mon 12', 'Tue 13', 'Wed 14', 'Thu 15', 'Fri 16', 'Sat 17', 'Sun 18'];
        const trips = [
          { day: 0, label: 'TCV-10542 · Bali arrival', href: 'booking.html?id=TCV-10542', tone: 'info' },
          { day: 1, label: 'TCV-10488 · Dubai in-house', href: 'booking.html?id=TCV-10488', tone: 'success' },
          { day: 2, label: 'Airport → Ubud transfer', href: 'booking.html?id=TCV-10542', tone: 'warning' },
          { day: 4, label: 'TCV-10542 · Checkout', href: 'booking.html?id=TCV-10542', tone: 'danger' },
        ];
        root.innerHTML = `
          <div class="cluster" style="justify-content:space-between;margin-bottom:var(--sp-4)">
            <div class="seg" role="group">${['Day', 'Week', 'Month'].map((t, i) => `<button type="button" aria-pressed="${i === 1}">${t}</button>`).join('')}</div>
            <button type="button" class="btn btn--ghost btn--sm" data-export>Export (demo)</button>
          </div>
          <div class="addon-cal" role="grid" aria-label="Week movement">
            ${days
              .map(
                (d, i) => `<div class="addon-cal__col" role="gridcell"><h3>${d}</h3>${trips
                  .filter((t) => t.day === i)
                  .map((t) => `<a class="addon-cal__chip badge badge--${t.tone}" href="${t.href}">${t.label}</a>`)
                  .join('') || '<p class="text-sm text-muted">—</p>'}</div>`
              )
              .join('')}
          </div>`;
      },
    },
    visas: {
      title: 'Visa management',
      sub: 'ADDON · Track visa stages per guest. Doc uploads still use the CORE Documents queue.',
      render(root) {
        const rows = [
          ['Ananya Shah', 'Indonesia', 'Tourist e-Visa', 'TCV-10542', 'Under process'],
          ['Rohan Shah', 'Indonesia', 'Tourist e-Visa', 'TCV-10542', 'Approved'],
          ['Meera Patel', 'UAE', 'Visit 30D', 'TCV-10488', 'Docs pending'],
        ];
        root.innerHTML = table(
          ['Guest', 'Country', 'Type', 'Booking', 'Stage', ''],
          rows.map((r) => [...r, '<button type="button" class="btn btn--ghost btn--sm" data-toast="Visa detail (demo)">Open</button>'])
        );
      },
    },
    suppliers: {
      title: 'Supplier contracts & rates',
      sub: 'ADDON · Contract library for auto-costing. Live search still uses ONE supplier API (PDF).',
      render(root) {
        root.innerHTML =
          `<div class="cluster" style="margin-bottom:var(--sp-4)"><a class="btn btn--primary btn--sm" href="supplier-ledger.html">Supplier ledger</a>
          <button type="button" class="btn btn--ghost btn--sm" data-toast="Contract saved (demo)">Add contract</button></div>` +
          table(
            ['Supplier', 'City', 'Season', 'Service', 'Net rate'],
            [
              ['Ubud Garden Resort', 'Bali', 'Peak', 'Deluxe double', '₹6,800'],
              ['Marina Transfers', 'Dubai', 'All year', 'Innova airport', '₹2,200'],
              ['Desert Safari Co', 'Dubai', 'Winter', 'Shared SIC', '₹3,450'],
            ]
          );
      },
    },
    'supplier-ledger': {
      title: 'Supplier ledger',
      sub: 'ADDON · Payables / advances per supplier (separate from customer wallet ledger).',
      render(root) {
        root.innerHTML =
          `<p class="kpi-inline"><strong>Outstanding</strong> ₹1,24,500</p>` +
          table(
            ['Date', 'Type', 'Ref', 'Debit', 'Credit', 'Balance'],
            [
              ['08 Jan 2027', 'Advance', 'PO-881', '₹50,000', '—', '₹50,000'],
              ['12 Jan 2027', 'Invoice', 'HTL-5521', '—', '₹68,000', '₹1,18,000'],
              ['14 Jan 2027', 'Payment', 'UTR…992', '₹40,000', '—', '₹78,000'],
            ]
          );
      },
    },
    'lead-rules': {
      title: 'Auto lead distribution',
      sub: 'ADDON · Rules that assign new leads (round-robin / by destination). Core Leads board stays unchanged.',
      render(root) {
        root.innerHTML = `
          <label class="chk"><input type="checkbox" checked> Enable auto-assign for Website leads</label>
          <label class="chk"><input type="checkbox" checked> Enable auto-assign for B2B enquiries</label>
          <ol class="addon-rules">
            <li>Destination = <strong>Bali</strong> → assign <strong>Priya</strong> (Sales)</li>
            <li>Destination = <strong>Dubai</strong> → assign <strong>Aman</strong> (Sales)</li>
            <li>Else → Round robin among Sales role</li>
          </ol>
          <div class="cluster"><button type="button" class="btn btn--primary" data-toast="Rule saved (demo)">Add rule</button>
          <a class="btn btn--ghost" href="leads.html">Back to Leads</a></div>`;
      },
    },
    'lead-capture': {
      title: 'Lead capture integrations',
      sub: 'ADDON · API / ads sources into CRM Leads. Live WhatsApp automation remains OUT OF SCOPE per PDF.',
      render(root) {
        root.innerHTML = `
          <div class="addon-cards">
            <article class="card"><h3>Website form</h3><span class="badge badge--success">Connected</span>
              <button type="button" class="btn btn--sm btn--primary" data-push-lead>Test push lead</button></article>
            <article class="card"><h3>Meta / Google Ads</h3><span class="badge badge--warning">Demo only</span>
              <button type="button" class="btn btn--sm btn--ghost" data-toast="Connect flow (demo)">Connect</button></article>
            <article class="card"><h3>WhatsApp webhook</h3><span class="badge badge--danger">Out of scope</span>
              <p class="text-sm text-muted">OTP / WhatsApp automation = PDF out of scope.</p></article>
          </div>`;
      },
    },
    checkinout: {
      title: 'Check-in / check-out report',
      sub: 'ADDON · Daily rooming list across live trips for operations.',
      render(root) {
        root.innerHTML = table(
          ['Guest', 'Hotel', 'Booking', 'Rooms', 'Time'],
          [
            ['Shah (2)', 'Ubud Garden', 'TCV-10542', '1 Deluxe', '14:00'],
            ['Patel (3)', 'Taj Dubai', 'TCV-10488', '1 Suite', '15:00'],
          ]
        );
      },
    },
    'hotel-inquiries': {
      title: 'Hotel inquiry desk',
      sub: 'ADDON · Allotment / rate inquiries raised while quoting.',
      render(root) {
        root.innerHTML = table(
          ['#', 'Hotel', 'Dates', 'Owner', 'Status'],
          [
            ['HI-221', 'Ubud Garden', '12–18 Jan', 'Priya', 'Waiting'],
            ['HI-218', 'Taj Dubai', '5–9 Feb', 'Aman', 'Confirmed'],
            ['HI-210', 'Conrad Maldives', 'Mar', 'Priya', 'Declined'],
          ]
        );
      },
    },
    proforma: {
      title: 'Proforma invoice',
      sub: 'ADDON · Amount clarity before payment. Final tax invoice remains on confirmed booking.',
      render(root) {
        root.innerHTML = `
          <div class="card addon-proforma">
            <p class="eyebrow">Proforma INV-P-118</p>
            <h3>Bill to: Ananya Shah</h3>
            <p>Custom Bali + Dubai · 8N · Valid till 20 Jan 2027</p>
            <p class="price">Total ₹1,12,770 <span class="text-muted">(incl. GST)</span></p>
            <div class="cluster">
              <button type="button" class="btn btn--primary" data-toast="Print / PDF (demo)">Print / PDF</button>
              <a class="btn btn--ghost" href="booking-new.html">Convert to booking</a>
              <a class="btn btn--ghost" href="custom-package.html">← Custom package</a>
            </div>
          </div>`;
      },
    },
    calls: {
      title: 'Click-to-call log',
      sub: 'ADDON · Simulated call outcomes on leads (no real telephony).',
      render(root) {
        root.innerHTML =
          `<div class="cluster" style="margin-bottom:var(--sp-4)"><button type="button" class="btn btn--primary" data-toast="Calling L-2231… Connected (demo)">Call lead L-2231</button>
          <a class="btn btn--ghost" href="lead.html">Open lead</a></div>` +
          table(
            ['Time', 'Lead', 'Agent', 'Duration', 'Outcome'],
            [
              ['10:42', 'L-2231', 'Priya', '3m 12s', 'Connected'],
              ['09:15', 'L-2201', 'Aman', '—', 'Missed'],
              ['Yesterday', 'L-2188', 'Priya', '1m 05s', 'Voicemail'],
            ]
          );
      },
    },
  };

  function table(headers, rows) {
    return `<div class="table-wrap"><table class="table"><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>`;
  }

  function boot() {
    const key = document.body.dataset.addon;
    const cfg = ADDONS[key];
    if (!cfg) return;
    const h1 = document.querySelector('[data-h1]');
    const sub = document.querySelector('[data-sub]');
    const root = document.querySelector('[data-addon-root]');
    if (h1) h1.textContent = cfg.title;
    if (sub) sub.innerHTML = `<span class="badge badge--gold">ADDON</span> ${cfg.sub}`;
    if (root) cfg.render(root);

    document.body.addEventListener('click', (e) => {
      if (e.target.closest('[data-export]')) {
        e.preventDefault();
        TCV.ui.toast('Exported (demo)', { type: 'success' });
      }
      if (e.target.closest('[data-push-lead]')) {
        e.preventDefault();
        const leads = TCV.store.get('created_leads', []) || [];
        const id = `L-${2200 + leads.length + 1}`;
        leads.unshift({
          id,
          name: 'Ads Demo Lead',
          email: 'ads.demo@example.com',
          phone: '+91 90000 00000',
          source: 'Meta Ads (addon)',
          stage: 'New',
          owner: 'Priya',
          createdAt: new Date().toISOString(),
        });
        TCV.store.set('created_leads', leads);
        TCV.ui.toast(`${id} pushed to Leads`, { type: 'success' });
        setTimeout(() => {
          location.href = 'leads.html';
        }, 600);
      }
    });
  }

  if (typeof TCV.ready === 'function') TCV.ready(boot);
  else document.addEventListener('DOMContentLoaded', boot);
})(window.TCV || (window.TCV = {}));
