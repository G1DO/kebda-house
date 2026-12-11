# Kebda House — Restaurant Management System

An interactive, front-end prototype of a complete restaurant management system for a single-branch Egyptian **kebda & sausage** restaurant. Five connected areas share one live menu, one order queue and one sales record:

**Customer website · Admin dashboard · Cashier POS · Kitchen Display · Reports & shifts**

> **Live demo:** [https://g1do.github.io/kebda-house/](https://g1do.github.io/kebda-house/)  
> **Role explorer (recommended):** [https://g1do.github.io/kebda-house/#/demo](https://g1do.github.io/kebda-house/#/demo)  
> **Staff demo:** [https://g1do.github.io/kebda-house/#/login](https://g1do.github.io/kebda-house/#/login)

The **Demo roles** page shows all five user types side by side, what each one can access, and a one-click "Enter as…" button for every staff role. It is the easiest way to explain the system in a sales call.

---

## What this prototype shows

| Area | What you can try |
| --- | --- |
| **Customer website** | Browse the menu, customise sizes/extras, add notes, cart, guest checkout, delivery or pickup, coupons, order confirmation and live order tracking. |
| **Admin dashboard** | Today's sales, live order board, recent orders, top sellers and cashier shift status. |
| **Orders** | One queue for website and POS orders, filters by status/source/type/date, search, full order details, status flow, cancellation reasons, payments and refunds. |
| **Menu manager** | Add/edit/archive products, configure option groups, update prices and availability, hide/reorder categories, control featured items. Changes appear instantly on the website and POS. |
| **POS** | Touch-friendly product grid, sizes/extras, order types (dine-in, takeaway, delivery), customer details, discounts, cash/card payment, receipt printing and recent POS orders. |
| **Kitchen Display** | Live tickets for website and POS orders, waiting timers, delayed-order highlighting, sound alerts, start preparing / mark ready / hand off. |
| **Shifts & cash** | Open a shift with a float, record cash in/out and expenses, close the shift with a counted drawer, variance review and full shift history. |
| **Reports** | Sales by day, source, order type and payment method; best sellers; cancellations with reasons; discounts; shift reconciliation; CSV export. |
| **Staff & permissions** | Phone + password login, Owner / Manager / Cashier / Kitchen roles, capability restrictions and an audit log. |
| **Settings** | Restaurant profile, website copy, delivery areas/fees, minimum order, free-delivery threshold, tax, coupons, notifications, JSON backup and demo reset. |

The screenshots below are from the actual prototype.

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

The customer website needs **no account**. Staff sign in from the **Staff** link in the site header or footer.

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
    data.js                 scope constants, roles, demo seed data
    store.js                localStorage store, orders, menu, shifts, auth, audit
    cart.js                 customer cart + drawer
    components.js           product cards, customizer modal, product browser wiring
    ui.js                   modals, panels, toasts, badges, receipts
    layout.js               customer chrome + admin shell
    icons.js                inline SVG icon set and brand mark
    views/
      customer.js           home, menu, checkout, confirmation, tracking
      auth.js               staff login and redirects
      pos.js                cashier POS
      kds.js                kitchen display
      admin/                dashboard, orders, menu, staff, shifts, reports,
                            customers, settings, activity, shared helpers
  img/                      logo, favicon and custom SVG food illustrations
docs/screenshots/           product screenshots
docs/DEMO-SCRIPT.md         3-minute customer walkthrough
```

## Scope and status

The prototype covers the modules in the agreed [Restaurant Management System — Features & Scope](https://app.notion.com/p/Restaurant-Management-System-Features-Scope-4330a821b3cc81019a3dca80722d628c) document: customer website and guest checkout, shared menu and order records, order lifecycle, POS, kitchen display, payments/refunds, coupons, delivery settings, customer records, staff permissions, shifts/cash reconciliation, reports, settings, notifications and audit history.

Deliberately **not included** (per the agreed scope): inventory/recipes/stock deduction, purchasing, waste, full accounting/payroll/tax filing, multiple branches, driver app/GPS, customer mobile app, loyalty automation, QR table ordering, multiple kitchen stations and offline POS.

### Prototype limitations to plan for production

- Replace `localStorage` with a real backend/database, server-side auth and role enforcement. UI permissions alone are **not** security.
- Replace the simulated online-payment step with the agreed provider (merchant account, credentials, fees and refund flow need client sign-off).
- Use server-side receipt/payment flows and a proper printing setup if browser printing is not enough.
- Move audit logs, backups and reporting to server-side storage with retention rules.
- Replace browser storage with transactional server writes. Two tabs can still race if they write at exactly the same moment; the demo merges late orders and refreshes the order counter, but it is not a multi-device database.
- Add verification for public order tracking. The demo looks up an order by its number or phone without an extra secret; production should use a tracking token or SMS/WhatsApp verification.
- Connect WhatsApp/SMS notifications once a provider and message workflow are chosen.
- This prototype is a single-branch model by design.

## Verification

The prototype went through two independent review passes: a product audit against the agreed scope and a technical QA review of state, payments, routing, and accessibility. The critical findings were fixed before launch, including paid-only revenue reporting, cash-on-delivery settlement and shift linkage, coupon caps, the kitchen acceptance step, POS delivery minimums and shift ownership, cart price refresh, editable customer/delivery details, stacked-dialog handling, and keyboard access to admin tables.

The final build was exercised in Chromium at desktop (1600×1000) and mobile (390×844) sizes across the customer, admin, POS, kitchen and reports routes with no console errors. See [the demo script](docs/DEMO-SCRIPT.md) for a guided walkthrough.

## Credits

- Brand, food illustrations, logo and UI: custom SVG and CSS built for this prototype.
- Typefaces: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts (with system fallbacks).

Built as an interactive sales prototype. All restaurant details, prices, staff and orders are demo data.
