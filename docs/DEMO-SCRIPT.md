# Kebda House — 3-minute demo script

Use this when presenting the prototype to the restaurant owner. Open the live link on a laptop, then use two browser tabs for the "live" moment.

## Before the customer arrives

1. Open **Settings → Data & backup → Reset demo** so the demo starts clean.
2. Open the **Demo roles** page (`/#/demo`) so you can show the five user types and jump between them in one click.
2. Keep the customer website in Tab 1.
3. Open **Staff login → Owner** in Tab 2, then open the **Kitchen display** link.
4. Set the kitchen sound on (click the sound pill if needed).

## 0. Show the five user types (30 seconds)

Open the **Demo roles** page. Point out the cards for Customer, Owner, Manager, Cashier and Kitchen, and the permission matrix underneath. Explain that every role shares the same live orders and menu, but sees only the screens and actions allowed for that job. Each card has an "Enter as…" button, so there is no password typing during the demo.

## 1. The customer experience (60 seconds)

1. On the website, point out the hero, opening hours, delivery promise and category navigation.
2. Open **Menu → Kebda** and add a **Classic Kebda Sandwich**, choose **Large** and **Extra cheese**, quantity 2, add a kitchen note.
3. Open the cart, then **Continue to checkout**. Choose **Delivery**, keep Mohandessin, enter a name/phone/address (or use the demo values), apply `WELCOME10`, and choose **Pay online** to show the simulated gateway.
4. Place the order. Point out the generated order number, the total, the live-track link and the summary snapshot.
5. Keep this confirmation/tracking tab open.

## 2. The restaurant side (45 seconds)

1. Switch to the admin tab. The new website order is on the **Overview → Live order board** and in **Orders**.
2. Open the order, read the item options/notes, **Accept** it, then **Start preparing**. Point out the status history and the audit-friendly actor/time.
3. Switch to the kitchen tab — the same ticket is now on the board. Let the owner press **Start preparing** then **Mark ready**. Point out the waiting timer and colour escalation.
4. Switch back to the customer tab. The status has updated live to **Ready** without a refresh.

## 3. POS and cash (45 seconds)

1. From the sidebar open **POS**. Add a simple item and a customised sandwich, apply a 10% discount, choose **Cash**, and charge.
2. Show the receipt print button and the "expected drawer" figure in the confirmation.
3. Open **Shifts & cash** to show the opening float, cash sales, cash movements, expected drawer, closing count and variance workflow.
4. Use **Add cash movement** to show cash in/out and expenses.

## 4. Menu, reports and setup (30 seconds)

1. Open **Menu**, toggle a product unavailable. Switch to the customer menu tab and refresh: it is marked **Sold out today**. Toggle it back.
2. Open **Reports**, switch between Today / 7 days / 30 days, and show sales by day, channel, order type, payment method, top products, cancellations and shift reconciliation.
3. Open **Settings** and point out restaurant details, hero copy, delivery areas and fees, free-delivery threshold, tax, coupons and the JSON backup/reset.

## Close

- Mention what is intentionally simulated: browser storage, demo online payments and browser printing. The production plan replaces these with a backend, payment provider and receipt printer.
- Mention what is already real in the UI: the full order lifecycle, shared menu/order data, permissions, shift maths, reports and the live cross-screen update.
- Ask for the restaurant's real name, logo, menu prices, photos, delivery zones, payment provider and receipt printer model — those are the inputs needed to turn this into the production build.
