# Client demo — 10-minute walkthrough

**Before you start:** open `index.html`; press **Reset demo data** in the Demo guide (bottom-right button on any page). Keep the browser at desktop width; have a phone-size window ready for step 7. Every login is one click (Demo guide → role, or the chips on each login page). Password for all demo accounts: `Demo@123`.

| Min | Scene | Say / show |
|---|---|---|
| 0:00 | **Launcher** | "Three connected apps — website, partner portal, CRM — all running on one shared demo dataset." Click *Customer website*. |
| 0:30 | **Website home** | Animated hero and search, mega menu (Packages by theme with photo tiles), fixed departures, Google reviews, the promo lightbox. Use **Build Your Trip** only as a teaser. |
| 1:30 | **Discover → book (F1)** | Packages → *Fixed departures* → open Bali → pick a date on the price calendar → **Book now** → travellers → passport upload → price re-check ("price changed" modal) → pay on the test gateway (**Success**) → confetti, booking `TCV-105xx`. |
| 3:00 | **My Trips** | Same booking appears; open it: timeline, documents, payments, voucher and invoice (print). Mention wallet and change/cancel requests. |
| 3:45 | **CRM — the other side (F15/F16)** | Demo guide → *Operations · Pooja*. Bookings: the new booking is there. Documents → open the passport in the **secure viewer** (5:00 link, watermark) → **Reject** with a reason. Switch back to the customer: the trip shows *Action required*; re-upload fixes it. |
| 5:00 | **Leads & pipeline (F3/F11)** | Demo guide → *Sales · Rakesh*. Submit the website **Enquiry** first (or show L-2271) → Leads → pipeline board drag → open lead → log call → **Won**. Dashboard KPIs and charts. |
| 6:00 | **Partner portal (F7–F9)** | Demo guide → *Agent · Skyline*. Net price + margin on a package → book from the **wallet**; show credit limit rules. New **enquiry** → Sales moves the lead to *Quoted* → quote appears with a notification → accept. |
| 7:30 | **Mobile app view** | Narrow the window below 768 px (or open on a phone): bottom tab bar, app top bar, bottom sheets, sticky Book bar and the install banner, swipeable chips. |
| 8:30 | **Admin power (F12/F14/F19)** | Demo guide → *Admin · Dipesh*. Packages: 7-tab editor and publish checklist. Partners: approve a pending partner (KYC, pricing group, credit). **Website content**: change the home headline → Publish → open the website, it is live. Roles & permissions: toggle a module and watch the sidebar. |
| 9:30 | **Close** | Reports hub (7 reports, CSV/Excel), audit log. "Everything you saw is real UI on sample data; the next step is wiring it to the supplier, gateway and database." |

**If something goes wrong:** Demo guide → *Reset demo data*. A wrong password shows a real error state (useful to demonstrate validation). The detailed click-path for every flow F1–F19 is in `docs/demo-script.md`.
