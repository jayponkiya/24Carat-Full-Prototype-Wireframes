# Demo script — click paths for flows F1–F19

Open `index.html`. Every page has a **Demo guide** button (bottom-right): it lists these flows, signs you in as the right demo role with **Start**, switches role in one click, and resets the data. All accounts use `Demo@123` (see `demo-credentials.md`). Sessions are per app, so you can be signed in to the website, the partner portal and the CRM at the same time. Dates are relative to today.

Tip: add `?promo` to a website URL to force the promo lightbox; add `?fallback=1` to test the double-click (`file://`) mode.

## Customer website

| Flow | Path | What crosses apps |
|---|---|---|
| **F1 Discover → book** | Guide → F1 (customer). *Packages → `?tag=FD`* → open a package → pick a departure → optionally tick **Add return flights** (city + cabin, live net price and margin) → **Book now** → travellers (saved travellers chip) → passport upload → price re-check modal → *Pay* (gateway: Success) → payment status with booking ref → **My Trips**. | Booking `TCV-105xx` appears in CRM › Bookings (channel *Website*) and its documents in CRM › Documents. |
| **F2 Custom builder** | *Build your trip*: destinations → dates/pax → flights → hotels → vehicle → add-ons → summary → **Request quotation**. | `CP-` request in CRM › Custom packages (status *Requested*) + a lead. |
| **F3 Enquiry → lead** | *Enquiry* (or any "Enquire" button) → submit. Then CRM as **Sales** → Leads: new `L-` at the top, source *Website*. | `L-` / `ENQ-` ids shared. |
| **F4 Manage trips** | Customer → My Trips → open a trip → upload/re-upload a document → *Request a change* → open voucher and invoice. | Change request becomes a CRM task and sets *Amendment requested / Cancel requested*; verifying/rejecting the document in CRM changes the badge in My Trips. |
| **F5 Wallet** | Customer → Wallet (₹4,500) → book and choose *Wallet* or *Wallet + card*. | Ledger row `LG-` also visible in CRM › Wallet & credit. |

## Partner portal (B2B)

| Flow | Path | What crosses apps |
|---|---|---|
| **F6 Onboarding** | *Partner login → Apply*: fill the form (GSTIN `24AABCB1234F1Z7`, PAN `AABCB1234F`) → check email → "I've clicked the link" → awaiting approval. Switch to **Admin** → Agents & partners → *Pending* → open it → tick KYC → **Approve** (pricing group + credit). Back on the pending page: **Check approval status** → dashboard. | Partner record `P-04xx` is created in CRM; approval unlocks the B2B login. The seeded `pending@demo.24carat.in` account behaves the same. |
| **F7 Book (package / flight / hotel)** | **Agent** → Packages → open one → pick a departure → **Book now** → customer + travellers → *Re-check & pay* (supplier re-check; every 3rd one raises the price) → Wallet / Credit / Gateway. Try a method that fails: credit over the limit, or wallet short. | Booking (channel *Partner*) in CRM › Bookings; wallet/credit ledger rows; travellers' documents in the CRM queue. Flights: select → fare re-check modal. |
| **F8 Top-up + credit** | Agent → Wallet → **Offline top-up request** (₹50,000, a new UTR) → shows *Pending*. Switch to **Admin** → Wallet & credit → Top-ups → **Approve**. Back in the portal the balance has grown. Credit account → *Repay from wallet*, *Request higher limit* (CRM task). | Same wallet and ledger in both apps. |
| **F9 Enquiry → quote** | Agent → Enquiries → **New enquiry**. Switch to **Sales** → Leads → open the new lead (source *B2B partner*) → set stage **Quoted**. Back in the portal: the enquiry shows the quotation (and a bell notification) → **Accept** → checkout → pay. | Lead stage drives the partner-side enquiry status: *Contacted → In review*, *Quoted → quotation*, *Lost → Rejected*, accept → lead *Won*. |

## CRM & admin

| Flow | Role | Path |
|---|---|---|
| **F10 Daily work** | Sales | Dashboard: my tasks (tick one), follow-ups, new leads; **New** menu → quick-add lead / task. |
| **F11 Lead → booking** | Sales | Leads → pipeline board (drag) → open a lead → log a call → **Won** → convert to customer → **New booking** (seat and partner-credit checks). |
| **F12 Publish a package** | Admin | Packages → New → 7 tabs → Publish checklist → **Publish** → it appears on the website (draft packages stay hidden). |
| **F13 Custom package** | Sales / Manager | Custom packages → open `CP-119` → *Build quote* (margin slider, warns below 8%) → send → in the customer's My Trips → **Accept** → *Convert to booking*. |
| **F14 Partner approval + pricing** | Admin | Agents & partners → Horizon Trips → KYC → approve with group + credit limit; also Pricing → seasons (try an overlapping season for the validation error). |
| **F15 Booking management** | Operations | Bookings → *Needs attention* → open → *Supplier confirmed* (enter ref) → approve a cancel request (charge from policy) → refund to wallet. |
| **F16 Document verification** | Operations | Documents → open → secure viewer (5:00 link, watermark, masked number) → **Verify** or **Reject** with a reason (booking becomes *Action required*, visible to customer and partner). |
| **F17 Wallet & credit admin** | Admin | Wallet & credit → approve top-ups, manual adjustment (reason required), block/unblock credit, ledger filter/export. |
| **F18 Tasks** | Manager | Tasks → board (drag), new-task drawer, task detail comments, Team overview. |
| **F19 Content + promo** | Admin | Website content → edit the home headline / offers / **Promo lightbox** → *Publish* → open the website (add `?promo`). |

## Ten-minute run order
F1 (3 min, customer) → F16 (1 min, ops rejects the passport; refresh My Trips) → F7 + F8 (3 min, partner books and tops up; admin approves) → F9 (1.5 min) → F19 (1 min, headline change shows live) → Roles & permissions toggle (0.5 min). Reset with the guide when done.
