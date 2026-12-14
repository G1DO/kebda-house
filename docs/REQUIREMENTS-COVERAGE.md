# Kebda House — Requirements Coverage Map

This map links each item in the client scope (**Restaurant Management System — Features & Scope**) to something you can click in the demo. The same coverage map appears in the app at **`/#/demo` → Requirement coverage**.

> **Demo type:** front-end prototype. All data is stored in the browser. Paymob, the in-store terminal and Talabat are simulated. No real money moves and no card data is stored. The demo menu uses 14% VAT included in prices; change it in Settings → Delivery & operations.

## 1. Customer website

| Requirement | Where to see it |
| --- | --- |
| Restaurant name, logo, description, food photos, featured products | Home page; Admin → Settings → Restaurant profile |
| Contact details, address, map, opening hours, WhatsApp | Home page “Find the corner” section; footer; map link and embedded map |
| Browse categories and products with descriptions, prices and availability | `/#/menu`; category chips; search; sold-out state |
| Active website-only promotional offers visible and applied to the cart and checkout | Home page “Website-only offers”; cart drawer; checkout offer list; `WELCOME10` and `KEBDALOVE` |
| Search/filter the menu | `/#/menu` search and category chips |
| Sizes, extras, quantities and preparation notes | Open any sandwich → customizer; note field; quantity stepper |
| Change quantities or remove items | Cart drawer |
| Review item prices, extras, discounts, delivery fee and final total | Cart drawer and checkout summary; extras show their price and unit price |
| Guest checkout without an account | `/#/checkout` — no login |
| Delivery or pickup | Checkout step 1 |
| Name, phone, delivery address and notes | Checkout step 2; address is required only for delivery |
| Preferred delivery/pickup time, subject to confirmation | Checkout “Preferred time”; shows “Requested — awaiting confirmation”; staff confirm/decline it in the order drawer |
| Order number and status | Confirmation page; `/#/track`; live updates when admin/kitchen changes the order |
| Phone or WhatsApp contact | Order page and footer |
| Responsive mobile / tablet / desktop | Resize the browser; customer nav, product grid, cart and checkout stack cleanly |

## 2. Menu and restaurant information

| Requirement | Where to see it |
| --- | --- |
| Add, edit, hide, archive and restore categories | Admin → Menu → Categories; eye icon hides; archive/restore button archives or restores |
| Add, edit, hide, archive and restore products | Admin → Menu; availability switch; archive/restore actions; “Show archived” |
| Product names, descriptions, photos, prices | Admin → Menu → Edit product; photo URL overrides the illustration |
| Sizes, options and extras | Product editor → Customization; English and Arabic names |
| Available/unavailable, featured and best seller | Product editor and menu table switches |
| Restaurant contact, address, hours and website details | Admin → Settings → Restaurant profile; English and Arabic fields |
| Delivery areas and fees, flat or area-based | Admin → Settings → Delivery & operations → Delivery fee mode |
| Minimum order, prep time and delivery estimates | Same settings section; shown at checkout, the menu and the home page |
| Website-only offers with percentage/fixed value, expiry and minimum order | Admin → Offers & coupons; visible on the website offers section and checkout |
| Changes appear on website and POS | Edit a price or availability in Admin → Menu, then open the website/POS menu |

## 3. Order management

| Requirement | Where to see it |
| --- | --- |
| One dashboard for website, POS and Talabat | Admin → Orders; channel filter includes Talabat |
| Order number/time, source, type, customer and address | Orders table and order drawer |
| Items, quantities, sizes, extras and notes | Order drawer |
| Prices, discount, delivery fee and total | Order drawer and receipts |
| Payment method, payment status and order status | Orders table and drawer |
| Search by order number or phone | Orders search |
| Filter by date, source, type or status | Orders toolbar (today/7/30/all, website/POS/Talabat, order types, status chips) |
| New and delayed order highlighting | New rows are highlighted; active orders turn red after the delay threshold |
| Status flow New → Accepted → Preparing → Ready → Out for delivery → Completed | Order drawer “next” action; kitchen display |
| Reject or cancel with a recorded reason | Order drawer → Reject (new orders) or Cancel; reason is stored and shown to the customer |
| Price snapshot | Change a menu price after placing an order; the order drawer and report keep the old price; drawer says “Prices and options are locked at order time” |
| Talabat reference, duplicate protection and separate settlement | Orders toolbar → “Simulate Talabat order”; order drawer shows `TB-…` and settlement status; “Test duplicate guard” |
| Talabat menu/option mapping, sold-out sync, closure sync and status push | Orders → Talabat integration panel: mapping count, “Push menu availability”, “Push open/closed status”; Talabat order drawer → “Send status update”; “Record settlement” |

## 4. Cashier POS

| Requirement | Where to see it |
| --- | --- |
| Start a sale, select products, sizes, extras and quantities | `/#/pos` product grid and customizer |
| Dine-in, takeaway and delivery | POS order-type buttons |
| Customer details and notes | POS customer fields and ticket note |
| Staff-authorised in-store discount, separate from website offers | POS “Add discount”; no coupon field; website coupons are rejected by the channel guard |
| Record cash or in-store card payment | POS payment buttons |
| Card terminal approval and reference | Select Card terminal → Charge → enter reference → “Terminal approved” or “Terminal declined”; declined does not create a paid order |
| Confirm sale → shared order list and kitchen | Charge → sale appears in Admin → Orders and KDS |
| Search recent POS orders | POS → Recent; search by number/name/phone |
| Request cancellation or record refund when authorised | Order drawer from Recent: managers/owners cancel/refund; cashiers see “Request cancellation” |
| Print two receipts | Sale complete → “Print both receipts”; Recent → print icon; choose both/customer/restaurant |
| Reprint without a new order | Any print action only prints the stored order; no order/payment is created |
| Printer model, paper width and automatic printing | Settings → Receipts & printing: model, 58/80 mm, “Print both POS copies automatically”; POS success modal shows the active choice |

## 5. Customer receipt and restaurant copy

| Requirement | Where to see it |
| --- | --- |
| Customer receipt: restaurant contact, order no/date, items, qty, sizes, extras, prices, subtotal, discount, delivery, total, type, payment method/status | POS → Print both (customer copy) or website order → Print receipt |
| Restaurant copy: same order/items/totals + discount/delivery + payment method/status + customer details + cashier/staff + shift reference + payment/terminal reference | POS → Print both (restaurant copy); Admin order drawer → Print → internal copy |
| Matching totals and same sale | Both copies come from the same order snapshot |
| Reprint does not create a new order/payment | Print again from Recent or the order drawer |
| Website order online confirmation + internal copy | Customer confirmation page and Admin order drawer print |
| Talabat customer receipt stays with Talabat; internal copy printable | Admin → Talabat order → Print → internal copy |
| Separate Paymob terminal slip and kitchen ticket | Stated in Settings → Receipts & printing and in the print dialog; neither is merged into the two sales copies |
| Tax number, tax note and included/added tax wording | Settings → Delivery & operations → Tax display; both receipt copies show the tax line, tax note and tax number |
| Different footer wording per copy | Settings → Receipts & printing → customer footer and restaurant-copy footer, English and Arabic |

## 6. Kitchen screen

| Requirement | Where to see it |
| --- | --- |
| One shared screen for website, POS and Talabat | `/#/kds` |
| Order number/time, type/source, items, quantities, sizes, extras and notes | Kitchen tickets |
| Waiting time and current status | Ticket timers and status badges |
| Start preparing, mark ready, longest waiting | Incoming/preparing/ready columns; tickets sorted oldest-first |
| New order visual/sound alert | Fresh ticket animation, toast and sound toggle |
| Auto updates | Same-browser store subscription; timer refresh |
| Talabat source/reference | Talabat tickets show the `TB-…` reference |

## 7. Payments

| Requirement | Where to see it |
| --- | --- |
| Cash on delivery, cash at pickup, in-store cash | Website checkout Cash; POS Cash |
| Paymob online success, failure, pending, cancelled, refunded | Checkout → Pay online → Paymob demo: pay, simulate decline, pay later; retry from the confirmation page |
| Paid only after confirmation | Order is created pending; payment becomes paid only after the demo gateway success |
| Retry failed payment without duplicate | Confirmation page → Retry payment updates the same order (verified: one order only) |
| Refund recording | Admin order drawer → Record refund; choose Paymob refund (demo) or record-only for online orders; refund reference/channel stored |
| Payment cancelled result | Pending online order → Payment → Cancel payment; order stays open for another payment method |
| In-store terminal approved with reference; declined never paid | POS card flow; terminal reference is stored and printed on the restaurant copy |
| No card data stored | Demo card fields are display-only; only method/reference/status are stored |

## 8. Talabat

| Requirement | Where to see it |
| --- | --- |
| Incoming Talabat orders in the shared list and kitchen | Admin → Orders → Simulate Talabat order; order source is Talabat; KDS shows the ticket |
| Talabat reference retained | Order drawer and KDS show `TB-…` |
| Match Talabat menu items and options | Orders → Talabat integration → menu mapping count and option-group count; “Push menu availability” refreshes it |
| Update sold-out availability and temporary closure | Same panel: available-product count, “Push menu availability”, “Push open/closed status” |
| Send acceptance/rejection/status updates | Talabat order drawer → “Send status update”; last status and timestamp are stored |
| Keep settlement separate | Order payment method “Talabat settlement”; Reports → Talabat settlement card; never added to cash drawer; “Record settlement” on the order |
| Avoid duplicate orders | Store checks `sourceRef`; “Test duplicate guard” attempts to re-import the same reference and is blocked |
| Internal copy printable | Talabat order → Print → internal copy |
| Approval caveat | Orders toolbar note, Talabat panel, Demo requirements map, README and this document |

## 9. Staff accounts and permissions

| Requirement | Where to see it |
| --- | --- |
| Owner, Manager, Cashier, Kitchen roles | Demo roles; Owner and Manager are the two Admin accounts. Admin → Staff & roles |
| Role defaults, customised per person | Staff table → Edit → Individual permissions: grant or remove any capability; a “custom” badge appears on the account |
| Only staff-permitted Admins can manage accounts | Owner default; Manager is seeded with an individual `staff_manage` grant as the example; remove it to show view-only |
| Staff cannot change their own permissions | Edit your own account: role and all permission checkboxes are locked; store guard also ignores self-permission changes |
| Owner account protected from other Admins | Owner row shows “Owner only” to a manager; store rejects editing the owner account |
| Phone number + password sign-in | `/#/login`; one-click demo accounts |
| Restrict prices, discounts, cancellations, refunds, reports, shifts, staff | Permission matrix for role defaults, individual overrides and UI/store guards |
| Record who did what and when | Admin → Activity log; every sensitive action, including permission changes, adds an entry |

## 10. Cashier shifts

| Requirement | Where to see it |
| --- | --- |
| Open with starting cash | Admin → Shifts & cash → Open a shift |
| Record cash sales, card sales, refunds, cash in/out and expenses | Shift detail and Cash movement modal |
| Expected = opening + cash sales + cash in − cash refunds − cash out/expenses | Shift stats and close-shift preview |
| Card tracked separately | Card sales shown separately; not added to drawer |
| Compare expected and counted cash; show variance | Close shift → counted amount → variance preview and history |
| Owner/manager review | Shift history and reports shift reconciliation table |

## 11. Reports

| Requirement | Where to see it |
| --- | --- |
| Total sales and order count by day/date range | Admin → Reports KPI and “Sales by day” + “Orders by day” charts; Today/7/30/month/custom |
| Sales by source (website/POS/Talabat) | Sales by channel donut |
| Sales by order type and payment method | Order types and payment methods cards |
| Best-selling products | Best-selling products table |
| Orders by status | Order statuses card |
| Cancelled orders and reasons | Cancellations list with reason summary |
| Discounts used | Discounts used card (code, uses, amount) |
| Shift summaries and differences | Shift reconciliation table |
| No double counting | Paid, non-cancelled orders only; refunds excluded; Talabat settlement separate |
| Export | Export CSV includes source/reference/type/status/discount/cancel/payment/settlement fields |

## 12. Settings and notifications

| Requirement | Where to see it |
| --- | --- |
| Restaurant name, logo, contact, address, map and social links | Admin → Settings → Restaurant profile |
| Opening hours and temporary closures | Hours fields (English/Arabic) and “Temporary closure” switch + message |
| Currency and tax display | EGP prices; 14% VAT included by default; choose included in menu prices or added at checkout; tax number and tax note |
| Receipt printer model, connection, paper width and auto-print | Settings → Receipts & printing; USB/LAN/Bluetooth, 58/80 mm, POS auto-print toggle |
| Delivery areas, fees and minimum order | Delivery & operations; flat or area mode |
| Staff accounts and permissions | Admin → Staff & roles |
| Notification preferences | Kitchen sound, dashboard visual alert and delay-alert minutes |
| Provider status and caveats | Settings → Payments & integrations: Paymob online, Paymob terminal, Talabat demo approval, no card data stored |
| Auto updates in dashboard and kitchen | Open two tabs and place/advance an order |
| Customer status and contact | `/#/track` and order page |
| Data export/backups, error records and audit history | Settings → Export JSON; Settings → Error records; Admin → Activity log |
| No automatic WhatsApp/SMS | Only manual `wa.me` links are generated |

## 13. Arabic and English

| Requirement | Where to see it |
| --- | --- |
| Language switch across the system | “العربية / English” button in the customer header, login, admin top bar, POS and KDS |
| RTL layout | Switch to Arabic; the whole app mirrors, the sidebar moves right and Arabic fonts load |
| Arabic menu/content | Categories, products, descriptions, sizes/extras and restaurant copy are translated |
| Arabic receipts and messages | Print receipts and view toasts/modals in Arabic |
| Responsive | Test at mobile (390px), tablet and desktop widths in either language |

## 14. Daily process

1. Customer orders on the website, cashier creates a POS sale, or staff simulate a Talabat import.
2. One order record and total are created.
3. Staff accept the order and confirm the preferred time if requested.
4. The ticket appears on the shared kitchen screen.
5. Kitchen starts preparing and marks ready.
6. The order is handed to the driver or picked up.
7. Staff complete it.
8. Payment and sale appear in reports and, for POS cash, the shift summary.

## 15. Client inputs and launch checks

These are scope checklist items, not screens. The demo exposes the relevant controls so the restaurant can confirm them.

| Client input | Where to confirm it in the demo |
| --- | --- |
| Receipt printer brand/model, paper width and connection | Settings → Receipts & printing; USB/LAN/Bluetooth and 58/80 mm change the printed layout |
| Whether both POS copies print automatically | Same section → “Print both POS copies automatically” (test in POS) |
| Required footer wording for each copy | Customer footer and restaurant-copy footer, English and Arabic |
| Tax rate, included vs added, tax number and receipt wording | Delivery & operations → Tax rate, Tax display, Tax number, Tax note |
| Whether split/partial payments are needed | Not included by default; stated in scope boundaries on `/#/demo` |
| Cash drawer or kitchen-ticket printer | Not included; the print dialog explains these are separate documents |
| Paymob merchant account and enabled payment methods | Settings → Payments & integrations; demo gateway |
| Refund responsibility and Paymob refund enablement | Order drawer → Record refund → Paymob (demo) or record-only |
| Paymob terminal model and direct-connection support | POS card flow records an approved terminal reference; direct connection is provider-dependent |
| Talabat partner account, written approval and onboarding | Orders → Talabat integration panel; all sync actions are simulated |
| Staff list, roles and individual permissions | Admin → Staff & roles → Edit account |
| Customer-facing cancellation, refund and privacy wording | Not hard-coded; add it to the website copy/checkout content when supplied |
| Devices, internet, domain/hosting, data ownership and training | Listed as client inputs in the production notes; not simulated |

## 16. Not included (per scope)

Inventory/recipes/stock deduction, purchasing, waste, full accounting/payroll/tax filing, multiple branches, driver app/GPS, customer mobile app, loyalty automation, QR table ordering, multiple kitchen stations, offline POS, split payments, kitchen-ticket printing, automatic WhatsApp/SMS, direct Paymob terminal connection if unsupported, importing old data, extra languages/custom reports/special order rules, extra training/support, content/translation/photo work, or government e-invoicing.

## 17. Production notes

- Replace browser storage with the scoped production stack: Next.js/React/TypeScript, NestJS REST API, PostgreSQL + Prisma, Tailwind/shadcn, SSE live updates, Better Stack monitoring, Docker/GitHub Actions and S3-compatible image storage.
- Enforce permissions on the server; the front-end guards are a demo.
- Connect the real Paymob merchant account and terminal; Talabat requires approval and onboarding.
- Use secure public order tracking (token or verified phone/SMS) instead of a raw number/phone lookup.
- Confirm printer model/paper width and whether both copies print automatically.
- Confirm structured opening hours, tax wording, receipt footer and e-invoicing requirements with the client.
