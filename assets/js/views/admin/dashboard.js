import { adminShell, pageHead } from '../../layout.js';
import { icon } from '../../icons.js';
import { getOrders, getOpenShift, getShiftSummary, currentStaff, subscribe, getState } from '../../store.js';
import { STATUS, ACTIVE_STATUSES, can } from '../../data.js';
import {
  esc, money, num, sum, timeAgo, fmtTime, isToday, addDays, startOfDay, endOfDay,
  fmtWaiting, fmtDateTime,
} from '../../utils.js';
import { statusBadge, sourceBadge } from '../../ui.js';
import { kpiCard, barChart, daySeries, relativeDelta, nextAction, orderItemsSummary } from './common.js';
import { openOrderDrawer } from './orders.js';

export function renderAdminDashboard(root) {
  const staff = currentStaff();
  const role = staff?.role || 'owner';
  const firstName = (staff?.name || 'there').split(' ')[0];
  const canPos = can(role, 'pos');

  root.innerHTML = adminShell({
    active: 'dashboard',
    title: 'Overview',
    subtitle: 'Live restaurant pulse',
    actions: canPos ? `<a href="#/pos" class="btn btn--primary btn--sm">${icon('plus', 15)} New POS sale</a>` : '',
    content: '<div data-dashboard-content></div>',
  });

  const content = root.querySelector('[data-dashboard-content]');

  const paint = () => {
    const state = getState();
    const orders = getOrders();
    const yesterdayStart = startOfDay(addDays(new Date(), -1));
    const yesterdayEnd = endOfDay(addDays(new Date(), -1));
    const today = orders.filter((o) => isToday(o.createdAt));
    const todayValid = today.filter((o) => o.status !== 'cancelled');
    const todayPaid = todayValid.filter((o) => o.payment.status === 'paid');
    const yesterday = orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d >= yesterdayStart && d <= yesterdayEnd && o.status !== 'cancelled';
    });
    const yesterdayPaid = yesterday.filter((o) => o.payment.status === 'paid');
    const todaySales = sum(todayPaid, (o) => o.total);
    const yesterdaySales = sum(yesterdayPaid, (o) => o.total);
    const openOrders = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
    const newOrders = orders.filter((o) => o.status === 'new');
    const avgTicket = todayPaid.length ? todaySales / todayPaid.length : 0;
    const yesterdayAvg = yesterdayPaid.length ? yesterdaySales / yesterdayPaid.length : 0;
    const weekDays = daySeries(orders, addDays(new Date(), -6), new Date());
    const shift = getOpenShift();
    const shiftSummary = shift ? getShiftSummary(shift) : null;
    const topProducts = (() => {
      const since = startOfDay(addDays(new Date(), -6));
      const map = new Map();
      orders.filter((o) => o.status !== 'cancelled' && o.payment.status === 'paid' && new Date(o.createdAt) >= since).forEach((order) => {
        order.items.forEach((item) => {
          const entry = map.get(item.productId) || { name: item.name, art: item.art, qty: 0, revenue: 0 };
          entry.qty += item.qty;
          entry.revenue += item.lineTotal;
          map.set(item.productId, entry);
        });
      });
      return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
    })();
    const board = [
      { key: 'new', label: 'Incoming', icon: 'bell', statuses: ['new', 'accepted'], tone: 'red' },
      { key: 'preparing', label: 'On the grill', icon: 'flame', statuses: ['preparing'], tone: 'amber' },
      { key: 'ready', label: 'Ready / on the way', icon: 'checkCircle', statuses: ['ready', 'out_for_delivery'], tone: 'green' },
    ];
    const recent = orders.slice(0, 6);
    const restaurant = state.restaurant;

    content.innerHTML = `
      ${!restaurant.isOpen ? `
        <div class="alert-strip alert-strip--red">
          ${icon('alert', 17)}
          <span><strong>Restaurant is closed.</strong> The website is not accepting new orders until you reopen in Settings.</span>
          ${can(role, 'settings_view') ? '<a href="#/admin/settings" class="btn btn--sm btn--dark">Open settings</a>' : ''}
        </div>
      ` : ''}
      ${newOrders.length ? `
        <button type="button" class="alert-strip alert-strip--amber alert-strip--button" data-goto-orders>
          <span class="live-pill live-pill--amber"><span class="live-pill__dot"></span> Live</span>
          <span><strong>${newOrders.length} new ${newOrders.length === 1 ? 'order' : 'orders'}</strong> waiting to be accepted.</span>
          <span class="alert-strip__cta">Review now ${icon('arrowRight', 14)}</span>
        </button>
      ` : ''}

      <div class="dashboard-hello">
        <div>
          <p class="kicker">${icon('sun', 14)} ${esc(fmtDateTime(new Date()))}</p>
          <h2>${greetingLabel()}, ${esc(firstName)}.</h2>
          <p>Here's how the restaurant is running${shift ? ` — ${esc(shift.staffName.split(' ')[0])}'s shift has been open ${esc(timeAgo(shift.openedAt).replace(' ago', ''))}.` : '.'}</p>
        </div>
        <div class="dashboard-hello__actions">
          <a href="#/admin/orders" class="btn btn--ghost btn--sm">${icon('clipboard', 15)} All orders</a>
          ${can(role, 'kds') ? `<a href="#/kds" class="btn btn--ghost btn--sm">${icon('chef', 15)} Kitchen display</a>` : ''}
        </div>
      </div>

      <div class="kpi-grid">
        ${kpiCard({
          label: 'Sales today', value: money(todaySales), meta: `${todayPaid.length} paid · avg ${money(avgTicket)}`,
          iconName: 'chart', tone: 'brick', delta: relativeDelta(todaySales, yesterdaySales), deltaLabel: 'vs yesterday',
        })}
        ${kpiCard({
          label: 'Orders today', value: num(today.length), meta: `${num(openOrders.length)} still active`,
          iconName: 'clipboard', tone: 'amber', delta: relativeDelta(today.length, yesterday.length), deltaLabel: 'vs yesterday',
        })}
        ${kpiCard({
          label: 'Average ticket', value: money(avgTicket), meta: 'paid orders today',
          iconName: 'receipt', tone: 'olive', delta: relativeDelta(avgTicket, yesterdayAvg), deltaLabel: 'vs yesterday',
        })}
        ${kpiCard({
          label: 'Open now', value: num(openOrders.length), meta: `${newOrders.length} new · ${openOrders.filter((o) => o.status === 'preparing').length} preparing`,
          iconName: 'bell', tone: 'slate',
        })}
      </div>

      <section class="card live-board-card">
        <div class="card__head">
          <div>
            <h2>${icon('wifi', 18)} Live order board</h2>
            <p>Website and POS orders together. Click any ticket to open it.</p>
          </div>
          <span class="live-pill"><span class="live-pill__dot"></span> Updating live</span>
        </div>
        <div class="live-board">
          ${board.map((col) => {
            const colOrders = openOrders.filter((o) => col.statuses.includes(o.status));
            return `
              <div class="live-board__col live-board__col--${col.tone}">
                <header>
                  <span>${icon(col.icon, 15)} ${col.label}</span>
                  <strong>${colOrders.length}</strong>
                </header>
                <div class="live-board__list">
                  ${colOrders.length ? colOrders.slice(0, 4).map((order) => `
                    <button type="button" class="mini-ticket" data-order-open="${esc(order.id)}">
                      <span class="mini-ticket__top">
                        <strong>${esc(order.number)}</strong>
                        <span class="mini-ticket__time ${minutesSinceSafe(order.createdAt) > 12 ? 'is-late' : ''}">${esc(fmtWaiting(order.createdAt))}</span>
                      </span>
                      <span class="mini-ticket__meta">${esc(order.type)} · ${esc(order.customer.name || 'Guest')}</span>
                      <span class="mini-ticket__items">${esc(orderItemsSummary(order, { max: 2 }))}</span>
                      <span class="mini-ticket__bottom">${sourceBadge(order.source)}<strong>${money(order.total)}</strong></span>
                    </button>
                  `).join('') : `<p class="live-board__empty">${icon('checkCircle', 15)} All clear</p>`}
                  ${colOrders.length > 4 ? `<button type="button" class="link-btn link-btn--muted" data-goto-orders>+${colOrders.length - 4} more</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <div class="dash-grid">
        <section class="card">
          <div class="card__head">
            <div><h2>Sales · last 7 days</h2><p>${money(sum(weekDays, (d) => d.sales))} across ${num(sum(weekDays, (d) => d.orders))} orders</p></div>
            <a href="#/admin/reports" class="link-btn">Full report ${icon('arrowRight', 14)}</a>
          </div>
          ${barChart({ labels: weekDays.map((d) => d.label), values: weekDays.map((d) => d.sales), height: 200, valuePrefix: 'EGP ' })}
        </section>
        <section class="card">
          <div class="card__head">
            <div><h2>Top sellers</h2><p>Last 7 days</p></div>
            <a href="#/admin/menu" class="link-btn">Menu ${icon('arrowRight', 14)}</a>
          </div>
          <ol class="rank-list">
            ${topProducts.map((product, i) => `
              <li>
                <span class="rank-list__num">${String(i + 1).padStart(2, '0')}</span>
                <span class="rank-list__art"><img src="assets/img/food/${esc(product.art || 'kebda')}.svg" alt=""></span>
                <span class="rank-list__copy"><strong>${esc(product.name)}</strong><small>${num(product.qty)} sold</small></span>
                <span class="rank-list__value">${money(product.revenue)}</span>
              </li>
            `).join('') || '<li class="rank-list__empty">No sales yet.</li>'}
          </ol>
        </section>
      </div>

      <div class="dash-grid dash-grid--wide">
        <section class="card">
          <div class="card__head">
            <div><h2>Recent orders</h2><p>The latest tickets from every channel.</p></div>
            <a href="#/admin/orders" class="link-btn">View all ${icon('arrowRight', 14)}</a>
          </div>
          <div class="table-wrap">
            <table class="table table--orders">
              <thead><tr><th>Order</th><th>Customer</th><th>Type</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                ${recent.map((order) => `
                  <tr data-order-open="${esc(order.id)}" class="row-clickable" tabindex="0" role="button" aria-label="Open order ${esc(order.number)}">
                    <td><strong>${esc(order.number)}</strong><small>${esc(fmtTime(order.createdAt))} · ${esc(order.source)}</small></td>
                    <td>${esc(order.customer.name || 'Guest')}<small>${esc(order.customer.phone || '')}</small></td>
                    <td>${esc(order.type)}</td>
                    <td><strong>${money(order.total)}</strong><small>${paymentBadgeInline(order)}</small></td>
                    <td>${statusBadge(order.status)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
        <section class="card shift-glance">
          <div class="card__head"><div><h2>Cashier shift</h2><p>${shift ? 'Currently open' : 'No open shift'}</p></div><span class="shift-glance__icon">${icon('cash', 20)}</span></div>
          ${shift ? `
            <div class="shift-glance__person">
              <span class="avatar avatar--brick">${esc((shift.staffName || '?').split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span>
              <div><strong>${esc(shift.staffName)}</strong><span>Opened ${esc(fmtTime(shift.openedAt))} · float ${money(shift.openingCash)}</span></div>
            </div>
            <div class="shift-glance__stats">
              <div><span>Cash sales</span><strong>${money(shiftSummary.cashSales)}</strong></div>
              <div><span>Card sales</span><strong>${money(shiftSummary.cardSales)}</strong></div>
              <div><span>Expected drawer</span><strong>${money(shiftSummary.expectedCash)}</strong></div>
            </div>
            <a href="#/admin/shifts" class="btn btn--ghost btn--block btn--sm">Manage shift ${icon('arrowRight', 14)}</a>
          ` : `
            <p class="shift-glance__empty">Open a shift to start recording cash sales and reconciling the drawer.</p>
            <a href="#/admin/shifts" class="btn btn--primary btn--block btn--sm">${icon('play', 14)} Open a shift</a>
          `}
          <div class="quick-actions">
            <a href="#/pos">${icon('wallet', 17)} POS</a>
            ${can(role, 'kds') ? `<a href="#/kds">${icon('chef', 17)} Kitchen</a>` : ''}
            ${can(role, 'menu') ? `<a href="#/admin/menu">${icon('book', 17)} Menu</a>` : ''}
            ${can(role, 'reports') ? `<a href="#/admin/reports">${icon('chart', 17)} Reports</a>` : ''}
          </div>
        </section>
      </div>
    `;
  };

  paint();
  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['order.created', 'order.status', 'order.cancelled', 'sync', 'demo.reset', 'order.paid', 'order.refunded', 'order.customer_updated', 'shift.opened', 'shift.closed', 'shift.movement'].includes(meta.type)) {
      paint();
    }
  });

  const clickHandler = (event) => {
    const open = event.target.closest('[data-order-open]');
    if (open) {
      openOrderDrawer(open.dataset.orderOpen);
      return;
    }
    if (event.target.closest('[data-goto-orders]')) {
      location.hash = '#/admin/orders';
    }
  };
  root.addEventListener('click', clickHandler);
  return () => {
    unsubscribe();
    root.removeEventListener('click', clickHandler);
  };
}

function paymentBadgeInline(order) {
  const labels = { pending: 'Payment pending', paid: 'Paid', refunded: 'Refunded', cancelled: 'Cancelled' };
  return labels[order.payment.status] || order.payment.status;
}

function minutesSinceSafe(date) {
  return Math.floor((Date.now() - new Date(date).getTime()) / 60000);
}

function greetingLabel() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
