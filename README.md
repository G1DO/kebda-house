# Kebda House — Restaurant Management System

An interactive, front-end prototype of a complete restaurant management system for a single-branch Egyptian **kebda & sausage** restaurant. Five connected areas share one live menu, one order queue and one sales record:

**Customer website · Admin dashboard · Cashier POS · Kitchen Display · Reports & shifts**

> **Live demo:** [https://g1do.github.io/kebda-house/](https://g1do.github.io/kebda-house/)  
> **Role explorer (recommended):** [https://g1do.github.io/kebda-house/#/demo](https://g1do.github.io/kebda-house/#/demo)  
> **Staff demo:** [https://g1do.github.io/kebda-house/#/login](https://g1do.github.io/kebda-house/#/login)

The **Demo roles** page shows all five user types side by side, what each one can access, and a one-click "Enter as…" button for every staff role. It also contains a **requirement coverage map** with links to every screen and a suggested four-minute walkthrough. It is the easiest way to explain the system in a sales call.

The **language switch** is in the customer header, login screen, admin top bar, POS and kitchen screen. Arabic switches the whole interface to RTL and translates menu items, options, receipts and messages.

---

## What this prototype shows

| Area | What you can try |
| --- | --- |
| **Customer website** | Browse the menu, customise sizes/extras, add notes, cart, guest checkout, delivery or pickup, preferred time, website-only offers and coupons, order confirmation and live tracking. Includes contact, map, WhatsApp and Arabic/English. |
| **Admin dashboard** | Today's sales, live order board across website/POS/Talabat, recent orders, top sellers and cashier shift status. |
| **Orders** | One queue for website, POS and Talabat orders; filters by status/source/type/date; search; full order details; requested/confirmed preferred time; status flow; rejection and cancellation reasons; payments and refunds; internal copies. Includes a simulated Talabat import with duplicate protection, menu/option mapping, sold-out and closure sync, status push and separate settlement. |
| **Menu manager** | Add/edit/archive/restore products and categories, configure sizes/extras in English and Arabic, update prices/photos/availability, hide/reorder categories and control featured items. Changes appear instantly on the website and POS. |
| **POS** | Touch-friendly product grid, sizes/extras, dine-in/takeaway/delivery, customer details, staff-only discounts, cash and Paymob terminal approval with reference, two receipt copies (auto-print optional), printer/paper settings and recent POS orders with authorised cancellation/refund actions. |
| **Kitchen Display** | Live website/POS/Talabat tickets, waiting timers, delayed-order highlighting, sound alerts, accept/start preparing/mark ready/hand off, and Talabat references. |
| **Payments** | Cash, simulated Paymob online success/failure/pending/cancelled/refund, retry a failed payment on the same order, refunds recorded manually or through Paymob (demo), and in-store terminal approval/decline. No card data is stored. |
| **Shifts & cash** | Open a shift with a float, record cash in/out and expenses, close the shift with a counted drawer, variance review and full shift history. Card and online sales are tracked separately from the drawer. |
| **Reports** | Sales and order counts by day/date range, source (website/POS/Talabat), order type and payment method; best sellers; statuses; cancellations with reasons; discount usage; tax figures in CSV; Talabat settlement; shift reconciliation; CSV export. |
| **Staff & permissions** | Phone + password login, Owner / Manager / Cashier / Kitchen roles, role-default capabilities plus individual grant/deny overrides per person, self-permission lock, owner-account protection and an audit log. |
| **Offers & coupons** | A separate owner/manager offers page for website-only percentage or fixed coupons, with minimum order, expiry, Arabic/English titles and visibility control. They never apply at POS. |
| **Settings** | Restaurant profile in English and Arabic, website copy, opening hours and temporary closure, delivery areas or flat fee, prep/ETA times, minimum order, free-delivery threshold, tax display (included/added), tax number/note, receipt printer model/connection, 58/80 mm paper, auto-print both copies, separate customer/restaurant footers, provider status, notification preferences, JSON backup, error records and demo reset. |
| **Arabic & English** | One-click language switch anywhere in the app, full RTL layout, Arabic typography, Arabic menu/categories/options, Arabic receipts and messages. |

The screenshots below are from the actual prototype (English version). Use the language switch in the app to see the Arabic/RTL version.

### Customer website
![Kebda House customer website](docs/screenshots/home-top.jpeg)

### Admin dashboard
![Admin dashboard](docs/screenshots/admin-dashboard.jpeg)

### Cashier POS
![Cashier POS](docs/screenshots/pos-ticket.jpeg)

### Kitchen display
![Kitchen display](docs/screenshots/kds.jpeg)

### Demo roles & permissions
![Demo roles explorer](docs/screenshots/demo-roles.jpeg)

### More screens

| Menu & customisation | Checkout | Order tracking |
| --- | --- | --- |
| ![Menu](docs/screenshots/menu.jpeg) | ![Checkout](docs/screenshots/checkout.jpeg) | ![Order tracking](docs/screenshots/track.jpeg) |

| Admin orders | Shifts & cash | Reports |
| --- | --- | --- |
| ![Admin orders](docs/screenshots/admin-orders.jpeg) | ![Shifts and cash](docs/screenshots/admin-shifts.jpeg) | ![Reports](docs/screenshots/admin-reports.jpeg) |

| Staff & permissions | Settings | Mobile |
| --- | --- | --- |
| ![Staff and permissions](docs/screenshots/admin-staff.jpeg) | ![Settings](docs/screenshots/admin-settings.jpeg) | ![Mobile website](docs/screenshots/mobile-home.jpeg) |

More screenshots are in [`docs/screenshots`](docs/screenshots).

---

## Demo accounts

The login screen has one-click demo buttons. The underlying credentials are:

| Role | Name | Phone | Password | Lands on |
| --- | --- | --- | --- | --- |
| Owner | Ahmed El-Sayed | `0100 111 2233` | `owner123` | Admin dashboard |
| Manager | Mona Khalil | `0111 222 3344` | `manager123` | Admin dashboard |
| Cashier | Karim Adel | `0122 333 4455` | `cashier123` | POS |
| Kitchen | Hany Mostafa | `0155 444 5566` | `kitchen123` | Kitchen display |

The customer website needs **no account**. Staff sign in from the **Staff** link in the site header or footer. Mona (Manager) is seeded with `staff_manage` as an individual permission override, so she can demonstrate per-person staff access; remove it in **Staff & roles → Edit** to show a view-only manager.

**Try these coupons at checkout:** `WELCOME10` (10% off, min EGP 100) and `KEBDALOVE` (EGP 25 off, min EGP 150).

---

## How the demo works

This is a **front-end prototype** with **no backend**. All demo data lives in the browser:

- `localStorage` acts as the shared database (menu, orders, staff, shifts, settings, audit).
- `BroadcastChannel` + the `storage` event make the website, POS and kitchen screen update **live across tabs** of the same browser.
- Each tab shows the same order queue; open the customer tracking page in one tab and change the order in the admin tab to see it update.
- Online payments are a **simulated gateway** — no money moves. Cash, card-terminal and online states are fully modelled.
- Sales reports and the dashboard count **paid** orders only. Pending cash orders appear in the order queue and can be recorded as paid (which links cash to the open shift) but are not included in net sales or customer spend until paid.
- The kitchen sound is generated with the browser audio API. Click anywhere on the kitchen screen once if the browser requires a gesture before playing audio.
- Data is per browser. Clearing site data resets the demo. **Settings → Data & backup → Reset demo** restores the seeded data instantly.
- JSON backup and orders CSV are available; no server, no database, no deployment secrets.

### Run locally

```bash
cd kebda-house
python3 -m http.server 4173
# open http://localhost:4173
```

No build step, no package manager and no dependencies are required. Any static file server works (GitHub Pages, Netlify, nginx, Apache, S3, etc.).

### Deploy to GitHub Pages

The repository is already configured for GitHub Pages from the `main` branch root. Pushing to `main` updates the live site (allow about a minute for Pages to publish).

---

## Project structure

```
index.html                  app shell, fonts, metadata
assets/
  css/styles.css            complete design system and all screens
  js/
    app.js                  route registration, guards, global interactions
    router.js               tiny hash router
    data.js                 scope constants, roles, Arabic fields, demo seed data
    store.js                localStorage store, orders, menu, shifts, auth, audit,
                            Talabat import, online payment states, error records
    i18n.js                 language state, Arabic/English helpers, RTL document
    cart.js                 customer cart + drawer
    components.js           product cards, customizer modal, product browser wiring
    ui.js                   modals, panels, toasts, badges, two-copy receipts
    layout.js               customer chrome + admin shell
    icons.js                inline SVG icon set and brand mark
    views/
      customer.js           home, menu, checkout, Paymob simulation, tracking
      auth.js               staff login and redirects
      pos.js                cashier POS and terminal payment flow
      kds.js                kitchen display
      admin/                dashboard, orders, menu, offers, staff, shifts,
                            reports, customers, settings, activity, helpers
  img/                      logo, favicon and custom SVG food illustrations
docs/screenshots/           product screenshots
docs/DEMO-SCRIPT.md         4–5 minute customer walkthrough
docs/REQUIREMENTS-COVERAGE.md  scope-to-demo coverage map
```

## Scope and status

The prototype covers the modules in the agreed [Restaurant Management System — Features & Scope](https://app.notion.com/p/Restaurant-Management-System-Features-Scope-4330a821b3cc81019a3dca80722d628c) document: customer website and guest checkout, shared menu and order records, order lifecycle, POS, kitchen display, payments/refunds, website-only offers, delivery settings, customer records, staff permissions, shifts/cash reconciliation, reports, settings, notifications, error records and audit history. It is fully bilingual in English and Arabic with an RTL layout.

**Talabat** is simulated in this front-end prototype: the orders screen can import a sample marketplace order, shows the Talabat reference, applies duplicate protection, exposes menu/option mapping, sold-out and closure sync, status push and keeps settlement separate from cash and Paymob. A production connection requires Talabat partner approval and technical onboarding. **Paymob online** and the **in-store terminal** are also simulated; no real money moves and no card data is stored.

The production target in the scope is one modular monolith: **Next.js/React/TypeScript** front end, **NestJS REST API**, **PostgreSQL + Prisma**, Tailwind/shadcn UI, **Server-Sent Events** for live kitchen/dashboard updates, Better Stack monitoring, Docker/GitHub Actions deployment and S3-compatible menu images. This prototype deliberately uses static files and browser storage so the client can click through every screen without setup.

Deliberately **not included** (per the agreed scope): inventory/recipes/stock deduction, purchasing, waste, full accounting/payroll/tax filing, multiple branches, driver app/GPS, customer mobile app, loyalty automation, QR table ordering, extra kitchen stations, offline POS, split payments, kitchen-ticket printing, automatic WhatsApp/SMS, direct Paymob terminal connection if unsupported, importing old data, extra languages/custom reports, content/translation work, or government e-invoicing.

### Prototype limitations to plan for production

- Replace `localStorage` with a real backend/database, server-side auth and role enforcement. UI permissions alone are **not** security.
- Replace the simulated online-payment step with the agreed provider (merchant account, credentials, fees and refund flow need client sign-off).
- Use server-side receipt/payment flows and a proper printing setup if browser printing is not enough.
- Move audit logs, backups and reporting to server-side storage with retention rules.
- Replace browser storage with transactional server writes. Two tabs can still race if they write at exactly the same moment; the demo merges late orders and refreshes the order counter, but it is not a multi-device database.
- Product images in the demo are custom illustrations; the menu manager accepts a photo URL so the restaurant’s real photos can replace them without a code change.
- Add verification for public order tracking. The demo looks up an order by its number or phone without an extra secret; production should use a tracking token or SMS/WhatsApp verification.
- Connect WhatsApp/SMS notifications once a provider and message workflow are chosen.
- This prototype is a single-branch model by design.

## Verification

The prototype went through two independent review passes: a product audit against the agreed scope and a technical QA review of state, payments, routing, and accessibility. The critical findings were fixed before launch, including paid-only revenue reporting, cash-on-delivery settlement and shift linkage, coupon caps, the kitchen acceptance step, POS delivery minimums and shift ownership, cart price refresh, editable customer/delivery details, stacked-dialog handling, and keyboard access to admin tables. A second scope reread added per-person permission overrides, tax display and receipt printer settings, Talabat menu/availability/closure/status sync, and Paymob refund/cancelled-payment detail.

The final build was exercised in Chromium at desktop (1600×1000) and mobile (390×844) sizes across the customer, admin, POS, kitchen and reports routes in both English and Arabic with no console errors. The bilingual run covers RTL layout, Arabic menu data, Arabic receipts, online-payment failure/retry, terminal decline/approval, two-copy receipts with tax and paper-width settings, Talabat import/duplicate guard plus menu/closure/status sync, individual permission grant/deny and self-lock, category archive/restore, flat delivery fees and error records. See [the demo script](docs/DEMO-SCRIPT.md) for a guided walkthrough and [the requirements coverage map](docs/REQUIREMENTS-COVERAGE.md) for the scope-to-demo mapping.

## Credits

- Brand, food illustrations, logo and UI: custom SVG and CSS built for this prototype.
- Typefaces: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts (with system fallbacks).

Built as an interactive sales prototype. All restaurant details, prices, staff and orders are demo data.
