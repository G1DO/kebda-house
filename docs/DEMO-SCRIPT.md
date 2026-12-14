# Kebda House — guided demo (4–5 minutes)

Use this when presenting the prototype to the restaurant owner. The **Demo roles** page (`/#/demo`) now includes a requirement coverage map and a suggested walkthrough, so you can drive the whole scope from one screen.

## Before the customer arrives

1. Open **Settings → Data & backup → Reset demo** for a clean start.
2. Open **`/#/demo`** and keep it in the first tab.
3. Open the customer website in a second tab and staff login/owner in a third tab.
4. Keep the language in English for the first pass; switch to **العربية** near the end to show the RTL experience.

## 0. The scope map (30 seconds)

On **`/#/demo`**, point out:

- the five user types and “Enter as…” buttons;
- the **Requirement coverage** cards (customer website, menu, orders, POS/receipts, kitchen, payments/Talabat, staff/shifts, reports/settings, launch checks, Arabic/English);
- the role-default permission matrix, the note about individual overrides, the scope boundaries and the four-minute walkthrough.

This answers “does it cover every requirement?” before you click anything.

## 1. Customer experience + website-only offers (90 seconds)

1. Home page: point out the hero, opening hours, offers section, map, WhatsApp and footer.
2. Open **Menu**, choose a **Classic Kebda Sandwich**, pick **Large**, **Extra cheese**, quantity 2, add a kitchen note, and add to cart.
3. Open the cart: quantities, extras with prices, free-delivery progress and website offers.
4. **Checkout**:
   - choose Delivery and an area (or switch to Pickup);
   - enter name and phone and a delivery address;
   - choose a preferred time;
   - apply **WELCOME10** from the website offers;
   - choose **Pay online**.
5. Place the order. In the **Paymob demo** click **Simulate declined payment**. The order is saved with a failed payment, and the confirmation page shows **Retry payment**.
6. Click **Retry payment** and pay successfully. Point out that it is still the **same order number** and no duplicate was created.
7. Show the confirmation and live tracking page. The order status and preferred time are visible.

## 2. Restaurant side (60 seconds)

1. Switch to the admin tab. The new website order is on **Overview → Live order board** and **Orders**.
2. Open the order drawer:
   - items, sizes/extras, note, discount, delivery fee, total;
   - locked price snapshot;
   - preferred time **Requested** → click **Confirm time**;
   - payment reference and status.
3. Accept the order, then start preparing.
4. Switch to the **Kitchen Display**: the same ticket is there with a waiting timer. Start preparing → mark ready → hand off.
5. Switch back to the customer tracking tab; the status updates live.

## 3. Talabat (30 seconds)

1. In **Orders**, show the **Talabat integration** panel: approved (demo), menu mapping, option groups, sold-out sync, closure sync and separate settlement. Click **Push menu availability** and **Push open/closed status**.
2. Click **Simulate Talabat order**. Point out the Talabat source, `TB-…` reference and pending settlement.
3. Open it; the order drawer shows Talabat settlement separately from cash/Paymob, plus **Send status update** and **Record settlement**.
4. Click **Test duplicate guard**; the second import is blocked. Point out the approval caveat in the toolbar note and panel.
5. The Talabat ticket also appears on the kitchen screen with its reference.

## 4. POS, terminal and two receipts (60 seconds)

1. Open **POS**. Add a product, choose **Takeaway** (or Dine-in), and select **Card terminal**.
2. Charge. Show the **Paymob terminal (demo)** reference field and two outcomes:
   - click **Terminal declined** — no sale/payment is recorded;
   - charge again, click **Terminal approved** — sale is paid and linked to the open shift.
3. On the sale-complete modal click **Print both receipts**:
   - customer receipt = items, extras, totals, tax (included), payment method/status, customer footer;
   - restaurant copy = same numbers + customer details + cashier + shift reference + terminal/payment reference + restaurant footer;
   - both come from the same order and totals match; the terminal slip/kitchen ticket are explicitly separate.
4. From **Recent**, show a reprint of either copy; it does not create another sale.
5. As a cashier, the order drawer shows **Request cancellation**; as owner/manager, **Cancel**, **Record refund** (choose Paymob demo or record-only for online) and **Cancel payment** for a pending online payment.
6. Open **Settings → Receipts & printing**: printer model/connection, 58/80 mm paper, auto-print both copies, and separate customer/restaurant footers. Toggle auto-print on and make one more sale to show both copies print without a click.

## 5. Shifts, reports and setup (60 seconds)

1. **Shifts & cash**: opening float, cash/card sales, cash in/out, expenses, expected drawer, close with counted cash, variance and history. Use **Add cash movement**.
2. **Reports**: switch Today / 7 days / 30 days / custom; show:
   - sales and order counts by day;
   - sales by channel (Website / POS / Talabat);
   - order types, payment methods, statuses;
   - best sellers, cancellations with reasons, discounts used, Talabat settlement, shift reconciliation;
   - **Export CSV**.
3. **Menu**: toggle a product unavailable and show it as sold out on the website/POS; archive/restore a category and show it disappear/return everywhere.
4. **Offers & coupons**: show that offers are website-only and never appear at POS; edit an offer with Arabic/English titles.
5. **Settings**: restaurant profile in English/Arabic, temporary closure, flat or area delivery fee, prep/ETA times, tax display (14% VAT included), tax number/note, receipt printer model/connection/paper/auto-print, customer and restaurant footers, notification preferences, provider status, JSON backup, error records, reset demo.
6. **Staff & roles**: open a staff account and show **Individual permissions** — tick a capability the role does not have and save. Open your own account to show the role and permission checkboxes are locked. Point out the “custom” badge and the audit entry.

## 6. Arabic and RTL (30 seconds)

1. Use the language button in any header (or on `/#/demo`) to switch to **العربية**.
2. Show the mirrored RTL layout, Arabic menu/categories/options, Arabic cart/checkout, Arabic receipts and the admin/POS/kitchen screens.
3. Switch back to **English** with the same button.

## Close

- What is simulated: browser storage, Paymob online/terminal and Talabat. Production replaces these with a backend, real merchant/provider access and receipt printing.
- What is already real in the UI: shared menu/order model, full order lifecycle, two-copy receipt logic, permissions, shift maths, reports, Arabic/English and the live cross-screen updates.
- Ask for the restaurant’s real name/logo, menu and photos, delivery zones/fees, Paymob account/terminal, Talabat approval, printer model/paper width and final Arabic/English content.
- Use `docs/REQUIREMENTS-COVERAGE.md` for the line-by-line scope mapping.
