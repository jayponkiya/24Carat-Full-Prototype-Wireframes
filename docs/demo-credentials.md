# Demo credentials — 24 Carat Vacations prototype

> Fake accounts for client demos. There is **no real authentication**: login only sets
> `tcv_session` in localStorage. Every login page shows these as one-click chips and a "Demo mode" badge.

Password for every account: **`Demo@123`**

| Role | Email | App | Lands on |
|---|---|---|---|
| Customer | `customer@demo.24carat.in` | B2C | `b2c/account/trips.html` |
| Travel Agent (Skyline Holidays, P-0388) | `agent@skylineholidays.in` | B2B | `b2b/agent-dashboard.html` |
| Sales Partner (Wanderlust Partners, P-0412) | `partner@demo.24carat.in` | B2B | `b2b/partner-dashboard.html` |
| Pending B2B (Horizon Trips, P-0457) | `pending@demo.24carat.in` | B2B | `b2b/pending.html` |
| Admin | `admin@demo.24carat.in` | CRM | `crm/dashboard.html` |
| Manager | `manager@demo.24carat.in` | CRM | `crm/dashboard.html` |
| Sales employee | `sales@demo.24carat.in` | CRM | `crm/dashboard.html` |
| Operations | `ops@demo.24carat.in` | CRM | `crm/dashboard.html` |

- A wrong password shows the real error state ("Incorrect email or password").
- An account used on the wrong app's login page is rejected with a hint.
- Sessions are stored per app, so a presenter can be logged into B2C, B2B and CRM at the same time.
- CRM menu items are filtered by role (matrix in `data/roles.json`, editable later in CRM › Roles).
- The floating **Demo guide** button (every page, all three apps) switches between these accounts in one click and lists the flows F1–F19 (see `demo-script.md`).
- **Reset demo data** (footer of every app) clears all `tcv_*` keys.

Source: `data/users.json`.
