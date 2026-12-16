# Handover notes — 24 Carat Vacations prototype → production

*Design & Development by Letvar Solution.* This is a static, click-through prototype (HTML + CSS + vanilla JS + JSON). There is no backend; every network call goes through **one file** so the real API can be plugged in without touching the pages.

## 1. How it is wired

| Concern | File | What to replace for production |
|---|---|---|
| Data access | `assets/js/core/api.js` | `api.get(name, query)` reads `data/<name>.json` and merges records created in the demo (`tcv_created_<name>`) and edits (`tcv_patched_<name>`). Swap the body of `get / create / update / save / nextId` for `fetch('/api/v1/<name>')`. Responses already follow `{ data, meta }`. |
| Auth | `assets/js/core/router-guard.js` | Replace `auth.login` with the real login (JWT / session cookie). The three apps keep **separate sessions** (`tcv_session.b2c / b2b / crm`). Role permissions: `DEFAULT_PERMS` + the editable matrix `role_perms`. |
| Partials | `components/*.html`, `layouts/*.html`, `assets/js/core/include.js` | Become Next.js components / layouts. `components.bundle.js` is only for `file://` use. |
| State | `assets/js/core/store.js` | `localStorage` with the `tcv_` prefix (§3). |
| UI kit | `assets/js/core/ui.js`, `motion.js` | Toast, modal, drawer, tabs, accordion, validation, GSAP presets. |
| Page logic | `assets/js/pages/*.js` (one per page), `assets/js/modules/*.js` (shared: trip, wallet, crm, b2b, table, cards, discovery) | Each page's `// API:` comments mark the endpoint it should call. |

Open `index.html` (launcher) by double-click or any static server. After editing CSS run `node tools/bundle-css.js`; after editing components or JSON run `node tools/bundle-components.js` (both keep `file://` mode working). `node tools/serve.js` is a zero-dependency static server with gzip.

## 2. JSON file → future API

All ids follow the project formats: booking `TCV-10452`, lead `L-2231`, customer `C-5512`, partner `P-0388`, task `T-3381`, document `D-8812`, custom package `CP-118`, enquiry `ENQ-2231`, wallet ledger `LG-90001`, top-up `TU-5901`. Dates are stored as **day offsets from today** (`travelOffset`, `createdOffset`, `atOffset`) so the demo never looks stale; the API should return ISO dates.

| JSON | Rows | Suggested endpoint | Notes |
|---|---|---|---|
| `destinations` | 16 | `GET /api/v1/destinations`, `/destinations/{slug}` | SEO fields, gallery, best time, highlights |
| `tags` | 8 | `GET /api/v1/tags` | FD, Honeymoon, Family, Summer, Adventure… ordering editable in CRM |
| `packages` | 41 | `GET /api/v1/packages?destination&tag&duration&budget&month&sort&page` · `/packages/{slug}` | itinerary, inclusions, policies, seasons, fixed departures + seats, vehicle options, status Draft/Published |
| `hotels` | 30 | `GET /api/v1/hotels` · `/hotels/{slug}` | rooms, amenities; supplier later (TBO / TripJack) |
| `flights` | 31 | `POST /api/v1/flights/search`, `POST /flights/recheck` | fare re-check returns new price |
| `vehicles` | 7 | `GET /api/v1/vehicles` | rate per km / day, min pax |
| `reviews` | — | `GET /api/v1/reviews` | shape mirrors Google Places (`source:"google"`); `TODO` marker in code to swap for the Places API |
| `users` | 8 | `POST /api/v1/auth/login` | demo users only; passwords are plain text here |
| `roles` | — | `GET/PUT /api/v1/roles` | module × role permission matrix |
| `employees` | 8 | `/api/v1/employees` | CRM staff |
| `customers` | 30 | `/api/v1/customers` | profile, wallet balance, lifetime value |
| `leads` | 32 | `/api/v1/leads`, `/leads/{id}/activities` | stages New…Lost; source Website / B2B partner / WhatsApp… |
| `tasks` | 30 | `/api/v1/tasks` | To Do / In Progress / On Hold / Completed |
| `bookings` | 48 | `/api/v1/bookings`, `/bookings/{id}/timeline`, `/bookings/{id}/amend` | channel Website / Partner / Walk-in; full status lifecycle in §4 |
| `documents` | 35 | `/api/v1/documents`, `/documents/{id}/view-link` | secure viewer uses a 5-minute signed link |
| `custompackages` | 10 | `/api/v1/custom-packages`, `/{id}/quote` | Requested → Booked |
| `partners` | 16 | `/api/v1/partners`, `/partners/{id}/approve` | agents + sales partners, KYC, pricing group, credit |
| `enquiries` | 12 | `/api/v1/b2b/enquiries` | partner enquiry → CRM lead → quote |
| `wallets`, `ledger`, `topups` | 16 / 45 / 16 | `/api/v1/wallets`, `/ledger` (append-only), `/topups` | manual adjustments require a reason |
| `pricing` | — | `/api/v1/pricing/groups`, `/pricing/seasons` | seasons validate non-overlap |
| `content` | — | `/api/v1/content/{home,pages,promo}` | CRM edits go live on the website |
| `settings` | — | `/api/v1/settings` | company, GST/TCS, integrations (masked) |
| `audit` | 30 | `GET /api/v1/audit` | every CRM action writes `created_audit` locally |
| `metrics` | — | `/api/v1/reports/*` | seeded series for charts/reports |

## 3. localStorage keys (all prefixed `tcv_`)

`session` (per-app login) · `wishlist` · `cart`, `builder_draft` (trip builder) · `travellers` (saved) · `coupon` · `wallet` · `b2b_cart`, `b2b_checkout`, `b2b_recheck`, `b2b_signup` · `created_<collection>` and `patched_<collection>` (records added/edited in the demo, merged by `api.js`) · `seq_<prefix>` (id counters) · `content_overrides`, `content_revisions`, `role_perms`, `tag_order` (CRM admin edits) · `promo_seen`/`promo_seen_once`/`promo_dismissed_forever`, `a2hs` (one-time UI) · `preloader_at` (home preloader, shown again after 5 min) · view prefs: `leads_view`, `tasks_view`, `task_filters`, `pkg_view`, `filters_packages`, `sidebar_collapsed`, `kit_theme`, `last_search`, `recently_viewed`, `notif_read`, `flash`. **Reset demo data** (every footer + Demo guide) clears them all.

## 4. Status lifecycles (must be preserved)

Booking: Draft · Payment pending · Paid · Supplier pending · Confirmed · Amendment requested · Cancel requested · Cancelled · Completed · Action required. Payment: Initiated · Pending · Success · Failed · Partially paid · Refunded · Partially refunded. Lead: New · Contacted · Quoted · Follow-up · Won · Lost. Custom package: Requested · In review · Quoted · Accepted · Booked · Rejected · Expired. Task: To Do · In Progress · On Hold · Completed. B2B account: Pending approval · Active · Rejected · Suspended. Document: Uploaded · Under review · Verified · Rejected–re-upload. `node tools/lint-data.js` checks every seed row against these lists.

## 5. Components (HTML partials in `components/`)

`header` (mega menu, search overlay, mobile drawer) · `footer` (creative B2C footer) · `app-footer` (B2B/CRM) · `sidebar-crm` · `sidebar-b2b` · `topbar` · `package-card` · `hotel-card` · `destination-tile` · `review-card` · `kpi-card` · `empty-state`. Layouts: `b2c-layout`, `auth-layout`, `dashboard-layout`. Shared behaviours (modal, drawer, toast, tabs, accordion, date picker, stepper, table with sort/search/paginate/bulk, charts) live in `ui.js`, `modules/table.js`, `modules/cards.js`; the living reference is `docs/ui-kit.html`.

## 6. Business rules implemented in the prototype (re-implement server-side)

- Price: base × season multiplier × price level (B2C / agent / partner group markup) + GST 5 % (packages) / 18 % (services) + TCS on international packages; coupons.
- Booking: seats-left check on fixed departures; price re-check before payment (changed price is shown to the user, who must accept).
- Payment: gateway / wallet / wallet + gateway split / partner credit; credit limit and blocked-account checks; refunds to wallet or card; ledger is append-only.
- B2B: net price = retail ÷ (1 + B2C markup) × (1 + group markup); pending accounts cannot book; enquiry ↔ lead status mirroring.
- Documents: international trips need Passport/Aadhaar/PAN per traveller; viewer link expires in 5:00 with watermark; reject sets booking to *Action required*.
- Cancellation charge comes from the package policy windows.

## 7. Tools (`tools/`)

`bundle-components.js` (partials + JSON for `file://`) · `bundle-css.js` (one CSS file per app) · `build-icons.js` (Lucide sprite) · `optimize-images.js` (crop → WebP) · `lint-data.js` (statuses, ids, references) · `audit-site.js` (SEO, a11y basics, broken links, leftovers across 92 pages) · `audit-images.js` (budgets, unreferenced, credits, duplicates) · `serve.js` (static server with gzip).

## 8. Open client decisions (mocked neatly)

Supplier (TBO / TripJack) · payment gateway (Razorpay-style UI) · final CRM roles (Admin, Manager, Sales, Operations) · customer wallet top-ups (refunds/cashback/promo only) · B2B builder (brief form → enquiry) · email verification by link (screens present). Out of scope and **not built**: OTP/SMS/WhatsApp automation, second supplier, multi-level sub-agents/commission, multi-language, multi-currency, advanced BI.

## 9. Production checklist

Real auth + RBAC on the server · server-side price & availability · signed URLs for documents · supplier + gateway integration · Google Places API for reviews · move `sitemap.xml` / `robots.txt` (kept in `b2c/`) to the site root · serve with gzip/brotli and long cache headers on `/assets` · replace `components.bundle.js`/`data.bundle.js` fallbacks with the framework's own build.
