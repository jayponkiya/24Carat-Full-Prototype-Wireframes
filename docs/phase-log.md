# Phase log

## Phase 0 — Foundation · delivered 15 Dec 2026

### Built
- **Folder tree** per CLAUDE.md §4. Root holds only `logo.png`, `index.html`, `CLAUDE.md` (+ `.claude/launch.json` for the local preview server).
- **Brand tokens** eyedropped from `logo.png`: navy `#2F678A` (deep `#1B4668`, ink `#102F47`), gold `#FACF0E`, sky `#89D4EC` → `assets/css/base/tokens.css`. No colour literals anywhere else.
- **CSS:** `core.css` (imports base: tokens, fonts, reset, typography, utilities + components: buttons, forms, cards, badges, tables, navigation, overlays, feedback). Themes `themes/b2c|b2b|crm.css` set each app's mood and import their layout (`layouts/site.css`, `layouts/dashboard.css`); `layouts/auth.css` for login screens.
- **Fonts:** Outfit 500–800 (headings) + Inter 400–700 (body), self-hosted WOFF2, `font-display: swap`.
- **Vendor libs (local):** GSAP 3.15 + ScrollTrigger, Lenis 1.3, Swiper 14.5, Chart.js 4.6, Flatpickr 4.6, SortableJS 1.15, Lucide 1.92 (147-icon inline sprite via `tools/build-icons.js`). Versions in `assets/vendor/VERSIONS.txt`.
- **Core JS** (`assets/js/core`): `paths` (namespace + depth-independent URLs), `store` (`tcv_` localStorage, cross-tab sync), `format` (INR, dates, relative offsets), `api` (`{data, meta}`, query/sort/paginate, simulated 400–800 ms latency, demo create/update persisted to localStorage), `include` (partials + `{{root}}`), `router-guard` (fake per-app auth, role permissions, redirects), `ui` (toast, modal, confirm, drawer, tabs, accordion, dropdown, tooltip, validation, pagination, skeleton, reset-demo, date pickers), `motion` (Lenis on B2C, reveals, word-split, counters, parallax, Ken Burns, magnetic, ripple, page curtain, reduced-motion, cleanup), `app` (boot order).
- **Modules:** `cards.js` (JSON → component templates, wishlist), `table.js` (search, filter, sort, pagination, bulk select, export toast).
- **Components** (`/components`): header, footer, sidebar-crm (role-filtered via `data-perm`), sidebar-b2b, topbar, app-footer, package-card, destination-tile, hotel-card, review-card, kpi-card, empty-state. **Layouts** (`/layouts`): b2c, dashboard (CRM/B2B), auth page shells.
- **file:// support:** `tools/bundle-components.js` → `assets/js/bundles/components.bundle.js` + `data.bundle.js`. Over http, `?fallback=1` forces this path for QA.
- **Seed data** (`/data`, 21 files): destinations (15), tags (8), packages (14, full day-wise itineraries, inclusions/exclusions, cancellation policy, seasonal multipliers, fixed departures with seats, B2B/partner prices), reviews (Google-shaped, 12, 4★/5★ only), users (8 demo logins), roles (4 roles × 20 modules); skeleton seeds for hotels, flights, vehicles, customers, leads, bookings, tasks, partners, wallets, ledger, documents, pricing, content, settings, audit.
- **Images:** 41 credited image entries (39 distinct Unsplash photos; 2 re-cropped as banners for the launcher/auth screens only) → 93 optimised WebP files (cards 800/400 at 4:3, tiles 600 at 3:4, banners 1920/960 at 16:9, avatars 160 at 1:1). All within size budgets. Credits in `docs/image-credits.json`. Optimiser: `tools/optimize-images.js`.
- **Pages:** `index.html` launcher (hero, 3 app cards, 8 copy-to-clipboard demo-login chips, 13-phase tracker) and `docs/ui-kit.html` (every component, live from JSON, B2C/B2B/CRM theme switch).

### Decisions (deviations noted)
- **Classic deferred scripts + one `window.TCV` namespace instead of ES modules.** Browsers block `<script type="module">` and `fetch()` on `file://`; CLAUDE.md requires double-click to work. Files stay one-responsibility "modules"; only `TCV` is global. Swap to ES modules when the real Next.js build starts.
- **Icons as an inline sprite** (external `sprite.svg#id` references are blocked on `file://`).
- **Dates in JSON are offsets in days** (`dateOffset`, `travelOffset`…) resolved by `TCV.fmt.date(offset)` so the demo never looks stale.
- **Demo-mode marker** is a small gold pill bottom-left (a corner ribbon covered the logo).
- Launcher app cards stay locked ("Arrives in Phase N" toast) until their phase is delivered — bump `BUILD.completedPhase` in `assets/js/pages/launcher.js`.
- Source docs (`24Carat_Pages_and_Flows.pdf`, wireframes HTML) are not in the repo; CLAUDE.md page lists were used as authoritative.

### QA
- Launcher + UI kit: 0 console errors over http; no broken images; no horizontal scroll at 360 / 768 / desktop (fixed a grid min-content overflow).
- File:// fallback verified via `?fallback=1` (bundles load, all cards/table/empty state render). Headless browsers are blocked in the build sandbox, so a real double-click test is listed below.
- Verified: table sort/search/bulk/export, form validation (inline errors), modal focus trap + Esc, wishlist persistence, theme switch, demo login (ok / wrong password / pending / role permissions), INR + date formatting.

### Known gaps (carried forward)
- Double-click `file://` check in a real browser still to do by a person (code path verified via `?fallback`).
- Vehicle images, hotel galleries and more destination/package photos arrive in Phases 1–2/6 (`vehicles.json` has `image: null` until then — not rendered anywhere yet).
- B2C header/footer are Phase 0 shells; mega menu and mobile drawer are Phase 1; creative footer Phase 11.
- Photographer names are not yet in `image-credits.json` (Unsplash License doesn't require them); fill during the Phase 12 audit.

---

## Phase 1 — B2C shell + Home · delivered 15 Dec 2026

### Built
- **Header** (`components/header.html`, `assets/js/modules/site-header.js`, `assets/css/layouts/site.css`):
  - Utility bar (offer, phone, WhatsApp, partner login) and a sticky header that starts transparent over the hero, turns solid on scroll and hides when scrolling down.
  - Four animated mega menus built from JSON: Destinations by region, Packages (themes + destination image tiles + FD promo), Hotels by city, Flights (popular routes). They open on hover, on tap (touch) and with ArrowDown; Esc closes and returns focus.
  - Search overlay (`/` shortcut, live results across destinations, packages and themes, arrow keys).
  - Mobile drawer with accordion nav; wishlist count; guest Login versus logged-in user menu.
- **Footer** (basic): newsletter (validates and is stored as `subscribers`), link columns, contact, payment chips, legal links, Reset demo data, Letvar credit.
- **Home** (`b2c/index.html`, `assets/css/pages/home.css`, `assets/js/pages/home.js`):
  - Hero: 4-slide fade slider with Ken Burns, progress dots, place chip and parallax.
  - Tabbed quick search: Holidays (destination, date, travellers popover, theme chips), Hotels (city, date range, rooms) and Flights (one-way/return/multi, swap, airports, cabin), with validation. The trust counters sit under it.
  - Featured destinations (International/India tabs), Fixed-Departure carousel (next date, seats-left bar), 8 theme cards with live counts.
  - Seasonal offers with copy-coupon (`tcv_coupon`).
  - Why-us with counters; how-it-works with a plane that follows the route on scroll.
  - Popular hotels; Google reviews (summary, distribution, carousel, read-more, "Write a review on Google", `TODO` for the Places API).
  - Traveller gallery with lightbox; enquiry CTA (creates CRM lead `L-22xx` in `tcv_created_leads`).
- **Promo lightbox** (`assets/js/modules/promo.js`):
  - Reads `content.json → promoLightbox`, then CRM overrides (`tcv_content_overrides`).
  - Shows once per session after 2.5 s, with a countdown and "Don't show again". Add `?promo` to the URL to force it during a demo.
- **Roadmap guard** (`assets/js/core/roadmap.js`): links to pages from later phases show a "Coming in Phase N" toast instead of a 404. Each phase removes its own entries.
- **SEO:** unique title and meta, canonical, Open Graph and Twitter tags, and JSON-LD (Organization, TravelAgency with AggregateRating, WebSite SearchAction). `b2c/robots.txt` and `b2c/sitemap.xml` are kept inside `b2c/` to keep the root clean; in production they are served at the site root.
- **Data:** `content.json` home slides, offers, gallery and promo; `hotels.json` has 12 hotels.
- **Images:** 40 new real Unsplash images (5 hero/CTA banners, newsletter, 4 offers, 2 section images, 10 gallery, 12 hotels, 6 avatars), credited with `phase: 1`.

### Fixes to earlier code
- `[hidden]` lost to component `display` rules. Fixed in reset.css with a doubled-attribute selector, without `!important`.
- The modal overlay sat above the dialog. Fixed with the z-index in `overlays.css`.
- Reveal transforms caused horizontal scroll. Fixed with `overflow-x: clip` on `main` and the footer.

### QA
- Tested over http and in `?fallback` (file://) mode at 375, 1024 and 1440 px: no console errors, no broken images, no horizontal scroll.
- Enquiry (validation, then lead created), coupon, drawer, search overlay, quick search (route and saved search), keyboard mega menu and the logged-in header all work.

### Known gaps
- The quick search, cards and mega links point to Phase 2–4 pages; until those exist they show the roadmap toast.
- `hero-kashmir-meadow-1920.webp` is 210 KB (budget 200 KB); it will be re-encoded in Phase 12.
- 1440/360 checks were run with the emulated viewport; still to do: a real-device pass and a double-click `file://` check in a real browser.

---

## Phase 2 — Discovery pages · delivered 15 Dec 2026

### Built (16 new B2C pages, all in `b2c/`)
- **Destinations** (`destinations.html`): search, All/India/International tabs (`?type=`), region chips, grouped animated grid with package counts.
- **Destination detail** (`destination.html?id=<slug>`): hero, about, facts (best time / visa / price), highlights, gallery lightbox, packages, hotels, reviews, and an enquiry card that creates a CRM lead. Has TouristDestination JSON-LD.
- **Packages** (`packages.html`):
  - Filters: search, destination, theme, duration, budget slider, travel month (seasonal price shown for that month), India/International.
  - Sort, grid/list toggle (saved), 9-per-page pagination, removable filter chips, URL-synced state, empty state.
  - The filters panel becomes a bottom sheet below 1024 px.
  - **Tag landing**: `?tag=FD|HONEYMOON|FAMILY|…` changes the H1, meta, breadcrumbs and adds an SEO copy block (also for `?destination=`).
- **Package detail** (`package.html?id=<slug>`):
  - Gallery lightbox, share/save, sticky section nav, facts, day-wise itinerary (expand all).
  - **Date-based price calendar** (seasonal low/peak colouring; fixed-departure dates only for FD), fixed departures with seats-left bars.
  - Vehicle options (price add-on), inclusions/exclusions, policy accordion, reviews.
  - Sticky booking card: adults/children, GST 5%, advance amount, live totals.
  - **Book now** saves `tcv_cart` and goes to checkout (Phase 3). **Enquire** opens a modal that creates a CRM lead. **Customise** goes to the builder (Phase 3).
  - Similar packages, mobile sticky CTA, Product/TouristTrip JSON-LD.
- **Hotels** (`hotels.html`): search strip (city, date range, rooms), filters (stars, price, rating, amenities), sort, list/static-map view with price pins, pagination, per-stay totals.
- **Hotel detail** (`hotel.html?id=<slug>`): gallery, score, amenities, 3 room types with size, bed, board and refundability, occupancy checks, live stay total with GST 12/18%, reserve saves `tcv_cart`. Has Hotel JSON-LD.
- **Flights** (`flights.html`):
  - One-way/return/multi-city search; the cheapest-date strip shows ±3 days.
  - Filters (stops, departure slot, airline, refundable); Cheapest/Fastest/Earliest tabs.
  - Fare-details drawer (breakup, baggage, rules).
  - **Fare re-check modal**: every 3rd non-refundable re-check returns a higher fare for the demo. Continue saves `tcv_cart`.
- **Enquiry** (`enquiry.html`, accepts `?destination=` / `?type=flights` / `?package=`) and **Contact** (`contact.html`, offices, map, TravelAgency JSON-LD). Both create `L-`/`ENQ-` leads in `tcv_created_leads` for the CRM.
- **About, FAQ** (category filter, live search with highlights, FAQPage JSON-LD), **Terms, Privacy, Cancellation** (sticky table of contents with scroll-spy), **404** (search box, animated plane), **500** (retry + error reference).

### Shared code
- `assets/js/modules/discovery.js`: params, image URLs, breadcrumbs + BreadcrumbList JSON-LD, SEO meta, cart, enquiry-form → lead, filter sheet, lightbox, seasonal `priceOn`, stars.
- `assets/css/pages/discovery.css`: one stylesheet for all discovery pages.
- Section heads moved from `home.css` to `site.css`; `fieldset` reset; `.mt-3/.mb-3/.mt-8` utilities.

### Data
- `packages.json` 41 (+27, with itineraries, departures and seasons).
- `destinations.json` 16 (+Sikkim & Darjeeling).
- `hotels.json` 30 (+18; every hotel has 3 rooms, size/bed/refundable, description, distance).
- `flights.json` 31 across 11 routes and 10 airlines.
- Seed script kept outside the repo; JSON is the source of truth.

### Images
- +42 real Unsplash photos (24 package, 18 hotel) and 1 destination tile, WebP, credited `phase: 2`; ≈ 241 WebP files total.

### Other
- Roadmap guard: Phase 2 entries removed; builder/checkout (3) and auth/account (4) still show the "coming" toast.
- `b2c/sitemap.xml` extended with all discovery URLs.

### QA
- All 16 pages loaded at 375 px: no JS errors, no broken images, no horizontal scroll, one `<h1>` each. Unknown `?id=` shows a friendly not-found state.
- Flows checked: FD sort, package date and pax totals and Book now, hotel room select and reserve, flight details and re-check, enquiry validation creating `L-2241/ENQ-2241` (in `?fallback` file mode), FAQ search.

### Known gaps
- Hotel/flight maps are illustrative static images (by design until a Maps API key exists).
- Room photos reuse hotel imagery from the same library.
- Checkout, builder and login targets are Phase 3/4.
- `maldives-aerial-speedboat-800.webp` is 94 KB (card budget 90 KB); it will be re-encoded in Phase 12.

---

## Phase 3 — Custom Package Builder + Checkout · delivered 15 Dec 2026

### Built (5 new B2C pages, all in `b2c/`)
- **Trip builder** (`build-your-trip.html`, also `?from=<package-slug>` / `?dest=<slug>` / `?step=n`): 7-step wizard.
  - Steps: destinations (up to 4, nights each) → dates + travellers + rooms + departure city → flights (cheapest first, return toggle, skip, switch-origin suggestions) → hotels per destination with room-type chips → transfers (vehicle auto-suggested by group size; vehicles too small are disabled) → add-ons (international-only items hidden for domestic trips) → review with Edit links.
  - A live price sidebar becomes a bottom sheet with a sticky total bar on mobile.
  - The draft autosaves to `tcv_builder_draft`; completed steps can be reopened from the stepper.
- **Trip summary** (`trip-summary.html`):
  - Itemised breakup with per-group Edit links, GST 5%, TCS 5% (international), coupons (FIRSTTRIP / ISLAND6K / EUROEARLY / BALLOONLOVE), auto day-by-day plan.
  - **Book now** goes to checkout. **Request quotation** opens a validated modal that creates `CP-1xx` (status *Requested*) in `tcv_created_custompackages` plus a linked `L-` lead, then shows a success screen with next steps.
- **Checkout** (`checkout.html`; source `tcv_cart` from package/hotel/flight pages, or the builder via `?src=builder`):
  - Inline **login gate** (demo chip, wrong-password error).
  - **Travellers**: saved-traveller chips, lead contact, saves to `tcv_travellers`.
  - **Documents**: international trips need passport no. + expiry (checked for 6 months' validity after return), passport upload with preview, and PAN for TCS. Domestic trips need a government ID; "upload later" is allowed.
  - **Price re-check**: animated supplier checks. The first re-check of a package or custom trip returns a ~1.8% increase, shown in a changed-price modal (Accept / Go back).
  - **Payment**: full or 25% advance (≥30 days to travel); gateway / wallet (blocked when balance is too low) / split with meter; coupons; terms required.
- **Fake gateway** (`payment.html?booking=`): Razorpay-style UPI (generated demo QR) / Card (formatting + brand detection + validation) / Net banking.
  - 10-minute session timer; cancel confirmation.
  - Demo buttons: **Success / Failed / Pending**.
- **Payment status** (`payment-status.html`):
  - Success: confetti, copyable `TCV-104xx` reference, next-steps timeline, printable receipt; clears cart, coupon and builder draft.
  - Failed: reason, retry, WhatsApp support link.
  - Pending: 30-second auto-check and a "Check status now" button that clears it to success.

### Data flow (for My Trips / CRM later)
- Each payment writes to `tcv_created_bookings`: status *Payment pending*, then *Supplier pending* after success, with paymentStatus Initiated → Success / Partially paid / Failed / Pending, a timeline, travellers, lines and taxes.
- Updates are applied through `api.update` patches.
- Uploaded documents go to `tcv_created_documents` (status *Uploaded*).
- Wallet debits update `tcv_wallet` and append to `tcv_created_ledger`.
- New seed file `data/custompackages.json` (10 rows, every custom-package status).

### Shared code
- `assets/js/modules/trip.js`: one pricing engine (lines, coupons, GST/TCS, re-check delta), summary card, `createBooking`, `settle`.
- `assets/css/pages/booking.css`: funnel styles, tokens only.
- `ui.js` form validator gained `pattern` / `data-msg` / `future` / `past` rules.
- `store.session.remove`.
- New tokens: `--brand-sky-100`, `--scrim-strong`, `--glass-dark`, `--font-mono`.
- 8 new icons.
- Roadmap: builder and checkout are now live; account pages (Phase 4) still show the "coming" toast.

### QA
- Full click-through at 1440 px:
  - builder (Bali+Dubai) → summary → coupon → quotation (CP-120 + lead);
  - package → checkout → gate (wrong + demo login) → travellers → passport upload preview → price change → split payment → gateway failed → retry → pending → success (booking, document and wallet ledger written).
- Hotel checkout (domestic ID, GST 18%) at 375 px, including the bottom-sheet summary.
- All 5 pages at 375 px: no JS errors, no overflow, one `<h1>`. Fallback (`?fallback=1`) mode is fine.

### Known gaps
- "View in My Trips", the register link and forgot-password land in Phase 4 (roadmap toast).
- The demo flight inventory covers selected routes; the builder offers to switch origin or lets the team quote.
- Infants are captured in notes only.

## Phase 4 — Customer account (15 Dec 2026)
**Built:** `b2c/login`, `register` (check-email → verify → welcome + FIRSTTRIP), `forgot-password`, `reset-password` (30-min token, expired state); `b2c/account/` trips (Upcoming / Past / Cancelled / Custom plans tabs, stats, rate-trip modal), trip (overview + status timeline, itinerary, travellers & document upload/re-upload, payments + pay balance, vouchers & invoices, change/cancel modal with policy charge), quote (accept → checkout, ask changes → In review, decline → Rejected), wallet (ledger, filter, export, how-it-works), wishlist, profile (details, saved travellers CRUD, change password, preferences, delete), printable voucher + GST invoice.
**Files:** `assets/js/modules/account.js` (shell sidebar + mobile tab bar + notifications), `assets/js/pages/auth.js`, `account-*.js`, `assets/css/pages/account.css`; seed data for C-5512 in bookings/documents/ledger/custompackages; 3 auth banner images.
**Decisions:** only the demo customer (C-5512) has wallet credits; new sign-ups start at ₹0. Customer wallet top-up shown as "coming soon" (CLAUDE.md §14 default). Change requests also create a CRM task (`created_tasks`).
**QA:** login redirect (?next), wrong password, register → verify → welcome, forgot → reset → login with new password, doc re-upload clears "Action required", cancel request with charge, quote → checkout, voucher/invoice; 375 / 800 / 1440 px, fallback mode, no console errors.
**Known gaps:** avatar change is session-only; review submissions are stored locally (Google hand-off text only).

## Phase 5 — CRM core (15 Dec 2026)
**Built:** `crm/login` (one-click Admin / Manager / Sales / Ops chips, ?next, wrong-password error), `forgot-password`, `dashboard` (4 KPIs with 7/30/90-day switch, revenue trend by channel, leads by stage — click-through, bookings by channel, team activity, my tasks with tick-to-complete, pending approvals, recent bookings), `leads` (stage strip, list with search/filters/sort/bulk assign + stage/export, drag pipeline board with persisted order, Lost reason modal, Won → convert), `lead` (stage path, activity composer, timeline, follow-up, owner, notes, tasks, edit, convert to customer), `customers` + `customer` (KPIs, tags, bulk tag, add drawer, 360° tabs: bookings, wallet, documents, leads, tasks, notes), `tasks` (drag board + list, mine/team, filters, bulk), `task` (status, assignee, priority, due, reminder, checklist, comments, delete), `team` (workload per employee, managers only).
**Shell:** `assets/js/modules/crm.js` — role-based sidebar with counts, mobile scrim, quick-add (lead / task / customer), global search (press `/`, arrow keys), notifications drawer, demo role switcher, access-denied toast, audit entries (`tcv_created_audit`).
**Data:** `employees.json` (8), 32 leads, 30 customers, 30 tasks, 28 bookings, `metrics.json` (12-month aggregates for charts). One new image (`banners/crm-team-workspace`).
**Fixes:** consultant name unified to Rakesh Nair; B2C change requests now create proper CRM tasks; dashboard grid no longer overflows on phones (`.page>*{min-width:0}`); toasts accept links (`html:true`).
**Known gaps:** links to Phase 6–8 screens (bookings, documents, partners, custom packages, reports) show "coming in Phase N". Drag-and-drop also has a keyboard/select fallback on every card.

## Phase 6 — CRM catalogue & pricing (15 Dec 2026)
**Built (9 pages in `crm/`):**
- `packages` — status tabs (All / Published / Draft / Archived), filters (destination, tag, type), bulk publish / unpublish / archive, duplicate to draft.
- `package-edit` — 7-tab editor: Basic (title, slug, destination, tags, highlights, hero + gallery from the media library) · Itinerary (add / remove / drag or arrow-reorder days) · Inclusions & policies (cancellation slabs, payment terms, notes) · Departures (dates, seats, seats left, price; adding one tags the package FD) · Pricing (B2C / agent / partner prices, season × price-level matrix, package seasons with month-overlap error) · Vehicles (transfer options with surcharge) · Publish (checklist, status, SEO with auto-fill, card + Google-result preview). Save draft / Publish (Ctrl+S), unsaved-changes guard, publish validation jumps to the failing tab. Only admins and managers can publish.
- `destinations` (table, SEO score, featured toggle, edit / add drawer), `tags` (cards, drag or arrow reorder, show / hide with confirm, add / edit with icon picker), `vehicles` (photo cards, category filter, rates, availability toggle, add / edit with validation).
- `pricing` — groups (markup %, assign partners), seasonal rules (12-month timeline, overlap validation in the drawer and table, drafts skip the check), price calculator (net → every level + season + GST).
- `custom-packages` (7-status strip, filters, bulk assign), `custom-package` (request vs. quote, internal net + margin, history + notes, assign, start review, extend validity, reminder, mark accepted, reject with reason, **convert to booking** → `TCV-xxxx` Payment pending), `custom-package-builder` (services at net cost from flights / hotels / vehicles / add-ons / custom lines, margin slider with 8% floor warning, GST + TCS, budget check, customer-view preview, autosaved draft, Send quote → shows in B2C My Trips › quotation).

**Data:** 7 vehicles with real photos (`assets/images/vehicles/`, credited), richer `pricing.json` (5 groups, 6 seasons), 3 packages set to Draft and 1 Archived.
**Cross-app:** B2C package lists now show only published packages; package edits show on the website straight away; the trip builder shows vehicle photos and hides inactive vehicles; CRM quotes use the same `quote` shape B2C already reads.
**Decisions:** `api.save(name, obj)` added for settings-style objects (pricing now, settings/content in Phase 8). Global seasonal rules are managed and validated here; package prices on B2C still use each package's own month-based seasons (wire-up to global rules is a backend job). Image upload in editors picks from the optimised library (real upload = media storage in the live build).
**Known gaps:** booking links from custom packages open "Coming in Phase 7". The sedan photo is a generic modern sedan, not a Dzire.

## Phase 7 — CRM operations & money (15 Dec 2026)

**Built (8 CRM pages):** `crm/bookings.html`, `booking.html`, `booking-new.html`, `documents.html`, `document.html`, `wallet.html`, `partners.html`, `partner.html` + page JS `crm-bookings/booking/booking-new/documents/document/wallet/partners/partner.js`.
- **Shared money module** `assets/js/modules/wallet.js` (`TCV.wallet`): every wallet/credit movement posts an append-only ledger row (mandatory reason, no negative balances, credit vs wallet account). Keeps the B2C wallet in sync for C-5512.
- **Bookings:** queue tabs (attention / payment / upcoming / mine), channel/status/payment filters, bulk owner + reminders. Detail: timeline, services + supplier ref (→ Confirmed), travellers with document chips, payments (record incl. partner wallet/credit, payment link, refund to source or wallet), amend/cancel approval with policy-based charge, notes, owner, status override with reason. Create booking: customer/partner, package + departure seats, extras, pay by link / recorded / wallet / credit with limit + block checks; `?customer=`, `?package=`, `?lead=`.
- **Documents:** status strip, type/urgency filters. Secure viewer: 5:00 expiring link (content blurs, renew), viewer-name watermark, zoom/rotate, downloads blocked, masked number with audited reveal, checklist, passport 6-month validity check, verify / reject with reason → booking Action required / back to Confirmed when all clear, next-in-queue.
- **Wallet & credit:** KPIs; Wallets table; Top-ups (approve/reject offline requests, receipt view, record offline with duplicate-UTR check); Credit limits (change with reason, block/unblock, record repayment); Ledger (type/account/period filters, export); manual adjustment drawer (reason mandatory, large non-admin adjustments flagged in audit).
- **Agents & partners:** status tabs, type/group filters. Detail: GSTIN/PAN format + PAN-in-GSTIN checks, KYC checklist (must be complete to approve), approve with pricing group + credit limit, reject/suspend with reason, reactivate/reopen, pricing group change (updates pricing groups), bookings, wallet activity, portal logins.

**Cross-app:** approving a partner activates its B2B login (pending demo login now lands on the agent dashboard); rejected/suspended logins get a clear error; document rejection shows in My Trips as "re-upload".
**Data:** partners 16 (added P-0412 for the demo partner login), wallets 16, ledger 45, documents 35 (legacy "Rejected" normalised to "Rejected–re-upload"), new `topups.json` (16).
**QA:** all 8 pages at 1280 + 375 and in `?fallback=1` mode: no errors, no broken images, one h1, no horizontal scroll. Role checks: sales blocked from wallet/documents/partners; operations allowed. Flows tested: cancel approval + refund to wallet, partner-credit payment + supplier confirm, document reject/verify, top-up approve, offline top-up + duplicate block, credit block, partner approval → B2B login.
**Known gaps:** ID scans in seed data are rendered specimens (customer uploads show the real file); B2B pages that consume approval/credit arrive in Phase 9.

## Phase 8 — CRM admin (15 Dec 2026)

**Built (6 CRM pages):** `crm/content.html`, `reports.html`, `employees.html`, `roles.html`, `settings.html`, `audit.html` + page JS `crm-content/reports/employees/roles/settings/audit.js`.
- **Website content** (stored in `tcv_content_overrides`, read by the B2C site):
  - Home page: hero headline/sub-headline (live preview), hero slide captions/prices/visibility, show/hide any of 10 home sections.
  - Offers: edit, hide, reorder, add, delete; draft until "Publish offers".
  - Promo lightbox: on/off, copy, coupon, CTA, image, pages (home, packages, destinations, hotels, flights), frequency, delay, start/end dates with validation, live preview, "Test on website".
  - Static pages (About, Terms, Privacy, Cancellation): rich-text editor (bold, italic, headings, lists, links), SEO title/description, revision history + restore; HTML is sanitised before publishing.
- **Reports hub:** 7 reports (sales & revenue, leads & conversion, bookings by channel, package performance, partner performance, wallet & credit, task productivity), each with KPIs, a chart, a table, date range (30/90/180/365 days), CSV download, Excel (demo) and print. Monthly history from `metrics.json`; row-level tables from live records.
- **Employees:** KPIs, filters, workload and quarter-target progress, add (company email + phone validation, invite), edit, role/status change (deactivating suspends the CRM login), password reset, bulk office move.
- **Roles & permissions:** module × role grid (admin and dashboard locked), unsaved-change summary, sensitive-grant warning, save → sidebar + page guards change immediately; restore defaults.
- **Settings:** company (GSTIN validation; feeds B2C invoices/vouchers), taxes & invoice numbering with invoice preview, 6 email templates with variables + live preview + unknown-variable check, integrations (masked keys, audited reveal, test connection, update keys, gateway live-mode confirm; WhatsApp/SMS shown as out of scope), booking rules.
- **Audit log:** 30 seeded entries + every CRM action from this demo; filters (person, area, period, sensitive only), search, export, detail modal with link to the record.

**B2C changes:** `home.js` honours hidden sections/slides/offers and the edited headline; `static.js` applies published page edits (title, body, last-updated date); promo lightbox now also on packages/destinations/hotels/flights (CSS moved to `themes/b2c.css`) and respects start/end dates.
**Fixes:** KPI cards no longer show an empty trend arrow; dashboard "overdue" trend no longer shows a minus sign; seed GSTIN replaced with a valid-format one (`24AAFCT2412C1Z9`).
**QA:** all 6 pages at 1280 + 375 and in `?fallback=1` mode: no errors or broken images, one h1, no horizontal scroll (Reports fixed at 375). Tested: home/offer/promo/page publish → visible on B2C; validation errors; employee add; roles change → sales loses Reports (sidebar + page guard) → restore; settings save + validation; audit filters.
**Known gaps:** opened by double-click (`file://`), the static-page editor can't load the current page text (browser blocks reading files) and shows a starter text instead — use a static server for that screen. Settings are stored but GST %/booking rules don't yet change prices in the demo booking engine.

## Phase 9 — B2B Portal (15 Dec 2026)

**Built (24 pages in `b2b/`):** `login`, `forgot-password`, `register`, `check-email`, `pending`, `agent-dashboard`, `partner-dashboard`, `packages`, `package`, `flights`, `hotels`, `hotel`, `build-your-trip`, `checkout`, `pay`, `booking-result`, `bookings`, `booking`, `enquiries`, `enquiry-new`, `enquiry`, `wallet`, `credit`, `profile` (+ the fare re-check, amend/cancel and offline top-up modals) — the 27 screens in CLAUDE.md §8.2. Page JS `assets/js/pages/b2b-*.js`, shared shell/helpers `assets/js/modules/b2b.js`, CSS `assets/css/pages/b2b.css` (reuses the CRM page classes), new seed `data/enquiries.json` (12 rows) and 20 more B2B bookings (TCV-10475…10494, four partners).
- **Auth:** one-click demo chips (agent / partner / pending), wrong-password error, `?next` return. Register (agent or sales partner) validates GSTIN/PAN (PAN must match the GSTIN, no duplicate GSTIN/email) and creates a *Pending approval* partner + user, so it appears in the CRM approval queue → check-email (verify link demo, auto sign-in) → awaiting-approval page with a status check; once CRM approves, the same page sends the partner to their dashboard.
- **Dashboards (agent / partner):** wallet, credit gauge, KPI cards (partner sees commission instead of booking count), quick search over packages / flights / hotels, 6-month Chart.js chart, today & departing-soon bookings, open enquiries, recent bookings. Opening the other role's dashboard redirects to your own.
- **Net pricing:** `TCV.b2b.net(retail)` = retail × (1 + group markup) ÷ (1 + B2C markup), so Gold (8%) sees ≈ 8.5% under retail. Cards, package/room/flight pages and checkout all show net price, the customer (retail) price and the partner's margin.
- **Search & book:** packages (text / destination / type / duration / month / sort, pagination); package detail (fixed departures with seats, or a date picker priced by season when there are none; adults/children; live net, GST/TCS and margin); flights (route/date/pax/cabin, partner fare = 3% off, sort + non-stop filter) with a **fare re-check modal** (every 3rd non-refundable check returns a higher fare); hotels list + hotel detail with rooms (stay dates, guests, rooms, "too small" warning). Optional builder = a briefing page that routes into an enquiry (the full interactive builder stays on B2C).
- **Checkout:** step 1 customer + travellers (passport number/upload for international); step 2 **supplier re-check** (every 3rd package/hotel check adds 3% → accept/decline) then Wallet / Credit limit / Gateway. Rules: account must be Active; wallet shortfall blocks with a top-up link; credit blocks when over the limit, when blocked for overdue repayment, or not enabled. Wallet/credit post append-only ledger rows (credit moves *used*); gateway reuses the B2C fake gateway and returns to `b2b/booking-result.html`. Bookings are written with `channel: 'B2B'`, partner id, margin, supplier-pending status and travellers' documents (→ CRM document queue); fixed-departure seats are decremented.
- **Bookings:** history (KPIs, queue tabs, status/payment/type filters, search, sort, pagination); detail with status timeline, price + margin, payments, travellers + document upload/re-upload (clears *Action required*), printable voucher (after confirmation) and GST invoice, **amend / cancel modal** (cancel shows the charge by days-to-travel and the estimated wallet refund) → *Amendment requested* / *Cancel requested* + a CRM task.
- **Enquiries:** list with status tabs; new enquiry (also from a package or booking) creates `ENQ-` and a CRM lead with source "B2B partner"; detail with the quotation, accept (→ checkout at the quoted price; enquiry becomes *Booked* after payment) / ask for changes / decline, and a message thread.
- **Wallet:** KPIs, append-only transactions, top-up requests, online top-up (demo gateway, instant credit), **offline top-up request** (duplicate-UTR check → *Pending* in the CRM top-up queue). **Credit:** limit gauge, repayment due date, repay from wallet, request a higher limit (CRM task), bookings on credit. **Profile:** contact details, change password, locked GSTIN/PAN, pricing group, KYC status.

**Other changes:** `payment.js` now returns B2B bookings to the portal; new-booking counters start at `TCV-10500` (seeded bookings occupy 10475–10494); roadmap placeholder removed — nothing says "Coming in Phase N" any more.
**QA:** all 24 pages at 1280 and 375 plus `?fallback=1`: no broken images, one h1, no horizontal scroll, content rendered. Click-throughs verified: package → checkout → wallet payment (wallet −₹28,245, ledger row, booking visible in history); gateway payment returning to the portal; quote accept → pay; rule checks for wallet shortfall, credit over limit, credit blocked, pending account; cancel request; new enquiry → CRM lead; offline + online top-up; credit repayment; register → verify → approval → dashboard; partner login and role redirect.
**Known gaps:** the optional custom builder is a brief form, not the full wizard; supplier prices are the same demo data as B2C (no live TBO/TripJack); the B2B booking voucher is a printable page, not a PDF file; flights cover the 11 demo routes only.

## Phase 10 — Cross-app integration (15 Dec 2026)

**Built:**
- **Demo guide** (`assets/js/core/demo-guide.js`, loaded on demand by the button that `ui.js` adds to every page of all three apps): signed-in status per app, **role quick-switcher** (7 demo users), 19 flow cards F1–F19 (current app first) with a one-line click path and **Start** (signs in as the right role, jumps to the first screen), **Reset demo data**, link to the launcher. Works in `file://` mode.
- **CRM → partner enquiry loop:** a B2B enquiry creates a CRM lead; moving that lead (CRM) now drives the enquiry the partner sees — *Contacted → In review*, *Quoted → a quotation (net, valid 7 days) + bell notification*, *Lost → Rejected with reason*; accepting the quote marks the lead *Won*.
- **Consistency pass:** ID counters unified above the seeded ranges (leads from `L-2270`, tasks `T-3420`, documents `D-8840`, top-ups `TU-5920`, ledger `LG-90100`, bookings `TCV-10500`) — new B2B/B2C/CRM records could previously collide with seed rows (e.g. `L-2241`, `T-3391`). Duplicate seed ids fixed (documents `D-8812/8813`, ledger `LG-90011/12`). New `tools/lint-data.js` checks every status against the lifecycles in CLAUDE.md §8.4, unique ids, and customer / partner / owner / booking / lead references — currently clear.
- **Docs:** `docs/demo-script.md` (click path per flow + 10-minute run order), `demo-credentials.md` mentions the guide.

**Already shared before this phase (re-verified):** website enquiry / quotation request → CRM lead / custom package; website and partner bookings → CRM bookings, customer/partner history and wallet ledger; CRM status changes, document verify/reject and change-request decisions → My Trips and partner booking pages; document uploads → CRM queue; partner approval → B2B login; offline top-up → CRM approval → partner wallet; home/offer/promo/page edits → website.
**QA:** guide opened and used on website, partner portal and CRM (also `?fallback=1`); switched roles; F9 run across partner → sales → partner (new lead `L-2271`, quote appeared, bell count updated); `node tools/lint-data.js` clear.
**Known gaps:** a partner reply in an enquiry thread does not notify the CRM (no CRM inbox in scope); the guide's "Start" for F6 doesn't pre-fill the form.

## Phase 11 — Creative footer + Mobile app view (16 Dec 2026)

**Built:**
- **Creative footer** (`components/footer.html`, CSS appended to `layouts/site.css`): animated dashed route line with a plane flying Ahmedabad → Bali → Dubai (CSS `offset-path`, static under reduced motion), newsletter, 4-column links, popular-destination chips, 4 trust badges (secure payments, 24×7 support, 4.8★ Google, since 2012), green **Plan my trip on WhatsApp** pill (pre-filled message), payment badges, outlined giant **24 CARAT** wordmark, Letvar credit. On phones the columns divide with hairlines, the route shrinks and extra bottom padding clears the tab bar.
- **Website as a native app below 768 px** (`assets/js/modules/app-shell.js` + `layouts/app-shell.css`, loaded on B2C pages by `ui.js`):
  - Bottom **tab bar** Home · Explore · Trips · Wallet · Account with gold active marker, icon lift and safe-area inset; hidden on checkout, payment, login/register/reset, voucher/invoice and trip-summary so funnels stay focused. It replaces the old 4-item account bar on phones (the 768–1023 range keeps that bar).
  - Compact app top bar (utility strip hidden, 56 px header) with a **back button** on inner pages.
  - **Splash** (logo, once per session) and a mock **Add to home screen** banner on Home (dismissal remembered).
  - Every modal and the travellers picker become **bottom sheets** with a grab handle and backdrop; drawers slide up from the bottom; the package/hotel **sticky CTA** sits above the tab bar; tap targets ≥ 44 px; theme chips swipe sideways.
- **Partner portal on phones:** tables become stacked **cards** (each cell labelled with its column), KPI cards go 2-up.
- **Tablet CRM (768–1023 px):** table cells stay on one line and the table scrolls inside its card instead of wrapping into cramped columns; toolbar search goes full width.
- Launcher phase tracker → 11.

**QA:** 13 website pages at 375 px signed out and 5 signed in (customer): tab bar present with the right active tab, no horizontal scroll, back button on inner pages, tab bar hidden on funnel pages; travellers sheet and backdrop; B2B bookings / enquiries / wallet / dashboard cards; all 19 CRM pages at 820 px — no horizontal overflow; footer at 1440 and 375 px, and website page in `?fallback=1` mode; no console errors from the new code.
**Known gaps:** not tried on a physical phone (touch gestures, notch insets and the install banner are simulated in a desktop browser); date pickers use the browser's own sheet on phones rather than a custom bottom sheet; booking cards in the partner portal are tall (about 315 px per row).

## Phase 12 — Polish & handover (16 Dec 2026)

**Done:**
- **Audits as tools** (`tools/audit-site.js`, `audit-images.js`, `lint-data.js`, all passing): 92 pages checked for SEO, structure, a11y basics, broken links, leftovers; 263 images for budgets, orphans, credits, duplicates; seed data for lifecycles and references. Fixed: hotel page meta description, `!important` in app-shell CSS, hero image over budget (Kashmir 210 → 188 KB), Maldives card (94 → 90 KB), orphan tile image removed, credit entry for the Sikkim tile, unused `lenis.css` removed.
- **Performance:** one flattened **CSS bundle per app** (`assets/css/bundle-{b2c,b2b,crm}.css`, built by `tools/bundle-css.js`; all 96 pages now use it instead of a 15-file `@import` chain); header placeholder and results areas reserve space, hero text slots and the destination hero keep their height, so loading JSON no longer jolts the page; `tools/serve.js` added (gzip + cache headers) to measure like a real host.
- **Accessibility:** muted text token darkened to ≥ 4.5:1 on the tinted backgrounds, footer eyebrow and WhatsApp button contrast, star ratings exposed as `role="img"`, named Demo-guide button, heading order on list pages. Lighthouse accessibility is **100** on the tested pages (was 94–97).
- **Lighthouse** (Chrome, mobile profile + gzip): Home 97, Destinations 95, Hotels 92, Packages 88, Destination detail 81, Package detail about 72 (see the correction at the end of this log); best-practices and SEO 100 throughout. Desktop profile: Home 99, Packages 92.
- **Docs:** `docs/handover-notes.md` (architecture, JSON → API map, localStorage keys, lifecycles, business rules, tools, production checklist), `docs/client-demo-script.md` (10-minute walkthrough), QA checklist sign-off, `docs/demo-script.md` (Phase 10), image credits note.

**Known gaps / deviations from CLAUDE.md:**
- Mobile Lighthouse performance is 81–88 on the Destination-detail, Package and Packages pages (target 90): their hero and listings are drawn by JavaScript after the JSON arrives, which delays the largest paint on the slow-4G test profile. Server-rendering them in the Next.js build removes this; the prototype cannot.
- Pages use classic deferred scripts under one `TCV` object rather than ES modules (so double-click `file://` works) — see Phase 0.
- Mobile app behaviour was verified in a desktop browser at phone sizes, not on a physical device. Keyboard-only passes were done on the shared menu/modal/drawer components, not page by page.
- `sitemap.xml` and `robots.txt` live in `b2c/` (root stays clean); in production they belong at the site root.

## Change request — Flight add-on on package booking (16 Dec 2026)

- **Package page:** the booking card has an **Add return flights** toggle with a live per-person price. Choose the departure city (8 cities) and cabin (Economy / Premium Economy / Business); the flight row, GST and the total update instantly, with airline, flight number, timings and baggage shown. The fare is a static demo table (domestic ₹7,200 / international ₹19,800 base × city × cabin × peak month × weekend × days-to-travel) in `disc.flightQuote` (`modules/discovery.js`); the API will replace it (`POST /api/v1/flights/quote`). The sticky mobile bar shows the price including flights.
- **Booking:** the flight travels with the cart into checkout (summary, supplier re-check list, price-changed step, GST/TCS), is saved on the booking (`flight` + a "Flights" line), and shows in My Trips (overview fact, "Your flights" box on the itinerary tab, price breakup), the voucher, the invoice and the CRM booking detail.
- **Tested:** Dubai package, Mumbai · Economy: ₹99,998 + flights ₹55,000 → total ₹1,70,885 at checkout, ₹1,73,972 after the demo price re-check → paid → booking TCV-10501 with the flight in all of the above; Delhi · Premium Economy and a domestic package also checked at 375 and 1440 px.
- **Correction to Phase 12:** my earlier "Package detail" runtime and Lighthouse checks used a slug that does not exist, so they measured the not-found page. On real package pages mobile Lighthouse is about 72 performance (accessibility 94–97, best-practices and SEO 100), mainly because the page content is drawn by JavaScript after the data loads. I reduced the layout shift (title block, breadcrumb and hero slots keep their size; the Demo guide button moved clear of the sticky bar), but package detail is still below the 90 target on the throttled mobile profile.

- **Fix (auth layout):** the B2B and CRM sign-in pages (login, register, forgot password, check email, awaiting approval) were missing `layouts/auth.css`, so they showed unstyled; added the link to all 7 pages and fixed the squashed logo. Checked at 1280 px: two-column layout, no overflow.

- **Alignment pass (all apps):** sign-in pages made self-contained (centred card, chips and fields styled on B2B/CRM, no right-side clipping); KPI rows balance into 4 or 2 columns instead of 3 + 1; form fields in a row no longer stretch to different heights (Settings GSTIN/PAN); dashboard sections use one 24 px gap (B2B dashboards had 40 px); account cards use the same 24 px padding and radius as CRM/B2B cards; trip overview tiles are equal width. Automated check at 1440 px over ~50 pages: no misaligned rows, no overflow at 375/820 px.

- **Fix (status/sign-in screens):** photo panel now stays fixed while the form scrolls; headings sized to fit (no more two-line giant title); status screens (awaiting approval, check email) fully centred with a tidy Reference/Status card; footer links wrapped on one row. Checkbox labels that contain a link (partner terms, checkout terms) are wrapped in a span so the sentence stays on one line (`.check` is a flex row).

- **Fix (customer sign-in):** on Forgot password the logo no longer centres while the form is left-aligned (centred only on the "check your inbox" state), and "Back to log in" keeps its arrow on the same line as the text (all auth pages).

## Change request — Flight add-on in B2B package booking (16 Dec 2026)

- **Partner package page:** same **Add return flights** option (departure city, cabin, airline/timings note). The flight fare gets the partner group price, so the card shows flights net, GST/TCS, **You pay**, **Customer price** and **Your margin** live. Customer price matches the website total for the same trip (e.g. Dubai, Mumbai Economy: ₹1,70,885).
- **Shared code:** the fare logic moved from `discovery.js` to `TCV.trip.flightQuote` (`modules/trip.js`, used by both apps); add-on styles moved to core `components/cards.css`; new `TCV.b2b.retailCart()` prices a cart at retail for checkout, pay and the package card (fixes the package-card margin ignoring TCS on international trips).
- **Flow:** the flight travels through checkout, re-check, payment (wallet / credit / gateway rules unchanged), booking result and the booking record (`flight` + "Flights" line). It shows in the partner booking detail, the GST invoice, the voucher (flight, timings, baggage) and the CRM booking page.
- **Tested:** Dubai package, Mumbai Economy, paid from the credit limit (wallet was short) as TCV-10501; website version re-checked after the refactor; domestic and international, 1440 and 375 px, and bundle (`?fallback=1`) mode.

## Change request — Flight add-on on quotation booking (16 Dec 2026)

- **Where:** when a quotation has **no flights** (a land-only quote), the *Accept* step now shows **Add flights?** with city and cabin, the live fare for the travel date and a "new total" line. Customer side: My trips, quotation, *Accept & pay*. Partner side: Enquiries, quoted enquiry, *Accept & continue* (partner group fare). Quotes the sales team already priced with flights (for example CP-118 as seeded) do not show it, and quotes built in the CRM builder keep their own flight lines.
- **Flow:** the flight is added to the accepted quote as a "Flights" line (adults x fare + children x 90% fare), carried through checkout, re-check and payment, and saved on the booking (`flight` + line). It appears in My Trips, the partner booking, voucher, invoice and the CRM booking page. The "new total" shown equals the checkout total (tested: customer 1,70,447; partner Dubai quote 6,07,000 to 7,22,505, where the credit-limit rule correctly blocked credit payment and it was paid by gateway). Tax treatment follows the quote itself (the partner quote carries GST only).
- **Code:** `TCV.trip.quoteFlightAddon` (shared markup and live numbers) and `flightLine()` shared by package and quote carts; the add-on header icon now sits inline in all three places.
- **Tested:** customer and partner, international and domestic, at 375, 820 and 1440 px and in bundle (`?fallback=1`) mode.

## Change request — Preloaders removed (16 Dec 2026)

- **Page curtain removed:** the navy curtain that swept over the screen on every link click (B2C and B2B) is gone. Links now open straight away. Removed from `core/motion.js`, `feedback.css` and the `tcv_curtain` session flag.
- **Mobile splash removed:** the logo splash screen on the first phone visit is gone (`modules/app-shell.js`, `app-shell.css`). The tab bar and the add-to-home-screen banner are unchanged.
- **Kept:** the small skeleton shimmer that fills a list while its data renders, and the scroll reveal animations. These are not full-screen preloaders; say if you want the skeleton delay shortened or removed too.

## Change request — Home-page preloader (16 Dec 2026)

- **What:** a creative preloader that plays only when the home page opens (every open). Navy split-curtain with the logo card, a plane flying a gold route from Ahmedabad to "Your next trip", destination words cycling (Bali, Dubai, Maldives, Kashmir), a progress bar with a percentage, and a Skip button. At about 2.6 s the curtain splits open to the hero, whose headline animation now waits for it.
- **Where:** markup at the top of `b2c/index.html`; styles at the end of `assets/css/pages/home.css`; `assets/js/modules/preloader.js` (percentage, curtain lift, removal); `core/motion.js` delays the hero headline while a `.preloader` exists. No other page has it.
- **Safety:** page scroll is locked only while it plays; it hides itself after 6 s even if scripts fail; with scripts off or reduced motion it is hidden or shortened to about 0.5 s. Tested at 1440 and 375 px and with `?fallback=1`.

- **Preloader frequency (16 Dec 2026):** the home preloader now plays once, not on every home visit. Coming back to Home from another page skips it; it plays again only after 5 minutes (timestamp in `tcv_preloader_at`, decided by a small script in the home page head). "Reset demo data" clears it, and `index.html?preloader` forces it for demos.

## CORE leftovers closed — Addon excluded (16 Dec 2026)

Implemented remaining **PDF / SOW CORE** gaps (Sembark ADDON modules left as optional stubs only):

| ID | Item | Done |
|---|---|---|
| A1 | B2B Custom Package Builder = full 7-step wizard | `b2b/build-your-trip.html` + shared `builder.js` (net rates, book / request quote → ENQ + CP + lead) |
| A2 | CRM Settings GST % → live prices | `trip.load()` always refreshes `settings`; `price()` uses `gst.packages` / `tax.gstPackages` |
| A4 | Demo guide F6 → prefill register | `?demo=1` fills Horizon Demo Travels form |
| A5 | B2B enquiry reply → CRM | `crm_notifications` + lead note + Sales task |
| A6 | Static-page editor offline | Fallback HTML when `file://` / fetch fails |
| A7 | Avatar persist | `tcv_avatar_*` + session + header images (data URLs) |
| A8 | Photographer names | `docs/image-credits.json` filled (124 previously missing) |
| B5 | B2B mobile booking cards | Denser card padding / row height |

**Not changed (by design):** A3 customer wallet top-up stays “coming soon” — SOW default is refunds/cashback/promo only. ADDON CRM pages (movement, visas, suppliers…) remain optional and tagged.

## Sembark live review + quote builder mirror (16 Dec 2026)

Logged into live `app.sembark.com` and mapped Trips / New Query / Custom Quotation / Hotel Bookings / Incoming Payments / Hotels / Transport Suppliers (+ full submenu IA).

- Plan: `docs/sembark-mirror-plan.md` (CORE keep + ADDON deepen + quote as primary mirror).
- **Done now:** CRM `custom-package-builder` restructured like Sembark New Quote — sections Hotels (+ inclusions), Transport (+ sightseeing, Same Cab), Flights, Visa, Other; Summary with Pricing Strategy, FOC, tax-on, GST included, Get Prices demo toast.
- **Next:** Leads form Trip-query fields; deepen ADDON check-in/out, suppliers, payment log.

## Instruction manual PDF (16 Dec 2026)

Client/ops guide with screenshots: where to enter data and how each module is managed (B2C · B2B · CRM · quote builder · statuses · cross-app matrix).

- HTML: `docs/instruction-manual.html`
- PDF: `docs/24Carat-Instruction-Manual.pdf` (~1.7 MB)
- Shots: `docs/instruction-shots/*.jpg` (capture via `tools/capture-instruction-shots.mjs`)
