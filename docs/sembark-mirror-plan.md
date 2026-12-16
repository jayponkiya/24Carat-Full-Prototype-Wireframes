# Sembark live review → 24 Carat mirror plan

**Reviewed:** 16 Dec 2026 · `app.sembark.com` (hiren@itdh.in) · v1.189.2  
**Goal:** Make our CRM ops UX feel like Sembark where the client expects it, without deleting PDF/SOW CORE modules.

---

## 1. How Sembark is organised (live)

Top nav (ops-first, not catalogue-first):

| Nav | Default route | What it is |
|---|---|---|
| **Trips** | `/trips` | Queries / leads pipeline |
| **Bookings** | `/hotel-bookings` | Supplier hotel booking ops |
| **Accounting** | `/payments/incoming` | Money in / money out |
| **Services** | `/hotels` | Product masters + prices |
| **Suppliers** | `/suppliers/transport` | Vendor directory |

### Trips pipeline (sidebar)
`New Query` → `In Progress` → `Converted` → `On Trip` → `Past Trips` → `Canceled` → `Dropped` → `All`

**New Query** (`/trips/new`): Query Source · Reference ID · Sales Team · Tags · Destinations · Start · Nights · Adults · Children ages · FOC · Guest (salutation/name/phone/email/city) · Comments · CSV upload.

**Trip detail** → **Create Custom Quotation** (`/trips/{id}/new-quote`):

1. Basic Details (dest / dates / nights / pax) — editable per quote option  
2. **Hotels** (+ special hotel inclusions) · Get Prices  
3. **Transports & Activities** (Same Cab Type for All) · extras/sightseeing  
4. **Flight Details** (API or Manual)  
5. **Visa Details**  
6. Other special services  
7. Internal comments  
8. **Summary:** Pricing Strategy (Overall / Per-Person / Per-Component / Per-Component Per-Person) · Currency · FOC  
9. **Markup, Tax, Rounding:** % or amount · tax on Cost+Markup or Only Markup · GST included checkbox · remarks to customer  
10. Preview Final Package Price → **Save Quote**

### Bookings submenu
Hotel Bookings · Hotel Check-In/Outs · Operational Bookings (calendar) · Quote Bookings Diff · Visa Bookings  

Hotel booking statuses: `New` → `In Progress` → `Booked` → `On Trip` → `Past` → `Dropped`

### Accounting submenu
Incoming Payments · Outgoing Payments · Trip Check In/Out Report · Accounts · Transactions  

Incoming filters: Upcoming · Past 7 Days · Unverified · Paid · Overdue · All  
Row actions: Add Comment · **Log Payment** · Download

### Services submenu
Hotels · Hotel Prices · Transport · Transport Prices · Travel Activities · Activity Prices · Visa  
(Also: Hotel Groups · Notes · Merge · Payment Preferences)

### Suppliers submenu
Transport · Activity · Hotel · Visa (+ Merge)

---

## 2. Map to 24 Carat (CORE vs ADDON)

| Sembark | Our screen today | Scope | Mirror action |
|---|---|---|---|
| Trips / New Query | `crm/leads.html` + lead add | CORE | Keep Leads; add Trip-style fields (source, nights, FOC, tags) + pipeline labels option |
| Create Custom Quotation | `crm/custom-package-builder.html` | CORE | **Primary mirror** — sectioned Hotels / Transport / Flights / Visa / Other + markup/GST/FOC/strategy |
| Hotel Bookings pipeline | `crm/bookings.html` + ADDON `hotel-inquiries` / `check-in-out` | CORE+ADDON | Bookings stay CORE; deepen ADDON check-in/out + inquiries to match ops tabs |
| Operational calendar | ADDON `movement.html` | ADDON | Keep ADDON; enrich calendar UX |
| Incoming / Outgoing payments | `crm/wallet.html` + ADDON `supplier-ledger` / `proforma` | CORE+ADDON | Wallet = customer money; ADDON supplier ledger = outgoing; add Log Payment UX |
| Services catalogue | packages / hotels / vehicles / destinations | CORE | Keep; ADDON can add price-list style lists later |
| Suppliers | ADDON `suppliers.html` | ADDON | Already stubbed — expand contacts + service icons |
| Visa | ADDON `visas.html` | ADDON | Keep ADDON |
| Lead capture / rules / calls | ADDON pages | ADDON | Keep ADDON (Sembark has WhatsApp/API capture elsewhere) |

**Do not delete:** Packages editor, Partners, Roles, Website content, Reports, Documents queue, B2C/B2B funnels — those are PDF CORE and Sembark does not replace them.

---

## 3. Implementation order (approved direction: “do it that way”)

1. **Quote builder** — restructure `crm-cp-builder.js` to Sembark sections + pricing strategy / FOC / GST-included (CORE polish).  
2. **Leads → Trip query feel** — New Lead form fields + status chips closer to Trips pipeline (map onto existing Lead statuses).  
3. **ADDON deepen** — Hotel check-in/out, supplier list, payment log, movement calendar (yellow-tagged).  
4. **Optional CRM top IA** — secondary “Ops” group: Trips-like Leads · Bookings · Accounting · Services · Suppliers (without removing CORE menus).

---

## 4. Demo click-path (Sembark → ours)

| Step | Sembark | 24 Carat demo |
|---|---|---|
| 1 | Trips → Add New Query | CRM → Leads → Add lead |
| 2 | Open trip → Create Custom Quotation | Custom packages → Quote builder |
| 3 | Add hotel / cab / flight → Save Quote | Add Hotel / Transfer / Flight → Send quote |
| 4 | Bookings → Hotel Bookings | Bookings list (+ ADDON check-in/out) |
| 5 | Accounting → Log Payment | Wallet / booking payments (+ ADDON supplier ledger) |
