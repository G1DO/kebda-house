import { adminShell, pageHead } from '../../layout.js';
import { icon } from '../../icons.js';
import { getOrders, getOpenShift, getShiftSummary, currentStaff, subscribe, getState } from '../../store.js';
import { STATUS, ACTIVE_STATUSES, staffCan, ORDER_TYPES, SOURCES } from '../../data.js';
import {
  esc, money, num, sum, timeAgo, fmtTime, isToday, addDays, startOfDay, endOfDay,
  fmtWaiting, fmtDateTime,
} from '../../utils.js';
import { statusBadge, sourceBadge } from '../../ui.js';
import { kpiCard, barChart, daySeries, relativeDelta, nextAction, orderItemsSummary } from './common.js';
import { openOrderDrawer } from './orders.js';
import { tt, labelOf, itemText, pickText, isArabic, customerNameText } from '../../i18n.js';

export function renderAdminDashboard(root) {
  const staff = currentStaff();
  const role = staff?.role || 'owner';
  const firstName = (pickText(staff, 'name') || tt('there', 'صديقي')).split(' ')[0];
  const canPos = staffCan(staff, 'pos');

  root.innerHTML = adminShell({
    active: 'dashboard',
    title: tt('Overview', 'نظرة عامة'),
    subtitle: tt('Live restaurant pulse', 'نبض المطعم المباشر'),
    actions: canPos ? `<a href="#/pos" class="btn btn--primary btn--sm">${icon('plus', 15)} ${tt('New POS sale', 'بيع كاشير جديد')}</a>` : '',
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
    const shiftStaff = shift ? state.staff.find((s) => s.id === shift.staffId) : null;
    const shiftName = pickText(shiftStaff, 'name') || shift?.staffName || '';
    const topProducts = (() => {
      const since = startOfDay(addDays(new Date(), -6));
      const map = new Map();
      orders.filter((o) => o.status !== 'cancelled' && o.payment.status === 'paid' && new Date(o.createdAt) >= since).forEach((order) => {
        order.items.forEach((item) => {
          const entry = map.get(item.productId) || { name: item.name, nameAr: item.nameAr, art: item.art, qty: 0, revenue: 0 };
          entry.qty += item.qty;
          entry.revenue += item.lineTotal;
          map.set(item.productId, entry);
        });
      });
      return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
    })();
    const board = [
      { key: 'new', label: tt('Incoming', 'واردة'), icon: 'bell', statuses: ['new', 'accepted'], tone: 'red' },
      { key: 'preparing', label: tt('On the grill', 'على الشواية'), icon: 'flame', statuses: ['preparing'], tone: 'amber' },
      { key: 'ready', label: tt('Ready / on the way', 'جاهز / في الطريق'), icon: 'checkCircle', statuses: ['ready', 'out_for_delivery'], tone: 'green' },
    ];
    const recent = orders.slice(0, 6);
    const restaurant = state.restaurant;

    content.innerHTML = `
      ${!restaurant.isOpen || restaurant.temporaryClosed ? `
        <div class="alert-strip alert-strip--red">
          ${icon('alert', 17)}
          <span><strong>${tt('Restaurant is closed.', 'المطعم مغلق.')}</strong> ${tt('The website is not accepting new orders until you reopen in Settings.', 'الموقع لا يستقبل طلبات جديدة حتى تعيد الفتح من الإعدادات.')}</span>
          ${staffCan(staff, 'settings_view') ? `<a href="#/admin/settings" class="btn btn--sm btn--dark">${tt('Open settings', 'فتح الإعدادات')}</a>` : ''}
        </div>
      ` : ''}
      ${newOrders.length ? `
        <button type="button" class="alert-strip alert-strip--amber alert-strip--button" data-goto-orders>
          <span class="live-pill live-pill--amber"><span class="live-pill__dot"></span> ${tt('Live', 'مباشر')}</span>
          <span><strong>${tt(`${newOrders.length} new ${newOrders.length === 1 ? 'order' : 'orders'}`, `${newOrders.length} طلب جديد`)}</strong> ${tt('waiting to be accepted.', 'في انتظار القبول.')}</span>
          <span class="alert-strip__cta">${tt('Review now', 'راجع الآن')} ${icon('arrowRight', 14)}</span>
        </button>
      ` : ''}

      <div class="dashboard-hello">
        <div>
          <p class="kicker">${icon('sun', 14)} ${esc(fmtDateTime(new Date()))}</p>
          <h2>${greetingLabel()}${isArabic() ? '،' : ','} ${esc(firstName)}.</h2>
          <p>${tt('Here\'s how the restaurant is running', 'إليك كيف يسير المطعم')}${shift ? tt(` — ${shift.staffName.split(' ')[0]}'s shift has been open ${timeAgo(shift.openedAt).replace(' ago', '')}.`, ` — وردية ${shiftName.split(' ')[0]} مفتوحة منذ ${timeAgo(shift.openedAt).replace('قبل ', '')}.`) : '.'}</p>
        </div>
        <div class="dashboard-hello__actions">
          <a href="#/admin/orders" class="btn btn--ghost btn--sm">${icon('clipboard', 15)} ${tt('All orders', 'كل الطلبات')}</a>
          ${staffCan(staff, 'kds') ? `<a href="#/kds" class="btn btn--ghost btn--sm">${icon('chef', 15)} ${tt('Kitchen display', 'شاشة المطبخ')}</a>` : ''}
        </div>
      </div>

      <div class="kpi-grid">
        ${kpiCard({
          label: tt('Sales today', 'مبيعات اليوم'), value: money(todaySales), meta: tt(`${todayPaid.length} paid · avg ${money(avgTicket)}`, `${todayPaid.length} مدفوع · متوسط ${money(avgTicket)}`),
          iconName: 'chart', tone: 'brick', delta: relativeDelta(todaySales, yesterdaySales), deltaLabel: tt('vs yesterday', 'مقارنة بالأمس'),
        })}
        ${kpiCard({
          label: tt('Orders today', 'طلبات اليوم'), value: num(today.length), meta: tt(`${num(openOrders.length)} still active`, `${num(openOrders.length)} نشط`),
          iconName: 'clipboard', tone: 'amber', delta: relativeDelta(today.length, yesterday.length), deltaLabel: tt('vs yesterday', 'مقارنة بالأمس'),
        })}
        ${kpiCard({
          label: tt('Average ticket', 'متوسط الفاتورة'), value: money(avgTicket), meta: tt('paid orders today', 'طلبات مدفوعة اليوم'),
          iconName: 'receipt', tone: 'olive', delta: relativeDelta(avgTicket, yesterdayAvg), deltaLabel: tt('vs yesterday', 'مقارنة بالأمس'),
        })}
        ${kpiCard({
          label: tt('Open now', 'مفتوح الآن'), value: num(openOrders.length), meta: tt(`${newOrders.length} new · ${openOrders.filter((o) => o.status === 'preparing').length} preparing`, `${newOrders.length} جديد · ${openOrders.filter((o) => o.status === 'preparing').length} قيد التحضير`),
          iconName: 'bell', tone: 'slate',
        })}
      </div>

      <section class="card live-board-card">
        <div class="card__head">
          <div>
            <h2>${icon('wifi', 18)} ${tt('Live order board', 'لوحة الطلبات الحية')}</h2>
            <p>${tt('Website, POS and Talabat orders together. Click any ticket to open it.', 'طلبات الموقع والكاشير وطلبات معًا. اضغط أي تذكرة لفتحها.')}</p>
          </div>
          <span class="live-pill"><span class="live-pill__dot"></span> ${tt('Updating live', 'تحديث مباشر')}</span>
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
                      <span class="mini-ticket__meta">${esc(labelOf(ORDER_TYPES[order.type], order.type))} · ${esc(customerNameText(order.customer) || tt('Guest', 'ضيف'))}</span>
                      <span class="mini-ticket__items">${esc(orderItemsSummary(order, { max: 2 }))}</span>
                      <span class="mini-ticket__bottom">${sourceBadge(order.source)}<strong>${money(order.total)}</strong></span>
                    </button>
                  `).join('') : `<p class="live-board__empty">${icon('checkCircle', 15)} ${tt('All clear', 'كله تمام')}</p>`}
                  ${colOrders.length > 4 ? `<button type="button" class="link-btn link-btn--muted" data-goto-orders>+${colOrders.length - 4} ${tt('more', 'أخرى')}</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <div class="dash-grid">
        <section class="card">
          <div class="card__head">
            <div><h2>${tt('Sales · last 7 days', 'المبيعات · آخر 7 أيام')}</h2><p>${tt(`${money(sum(weekDays, (d) => d.sales))} across ${num(sum(weekDays, (d) => d.orders))} orders`, `${money(sum(weekDays, (d) => d.sales))} عبر ${num(sum(weekDays, (d) => d.orders))} طلب`)}</p></div>
            <a href="#/admin/reports" class="link-btn">${tt('Full report', 'التقرير الكامل')} ${icon('arrowRight', 14)}</a>
          </div>
          ${barChart({ labels: weekDays.map((d) => d.label), values: weekDays.map((d) => d.sales), height: 200, valuePrefix: isArabic ? '' : 'EGP ' })}
        </section>
        <section class="card">
          <div class="card__head">
            <div><h2>${tt('Top sellers', 'الأكثر مبيعًا')}</h2><p>${tt('Last 7 days', 'آخر 7 أيام')}</p></div>
            <a href="#/admin/menu" class="link-btn">${tt('Menu', 'المنيو')} ${icon('arrowRight', 14)}</a>
          </div>
          <ol class="rank-list">
            ${topProducts.map((product, i) => `
              <li>
                <span class="rank-list__num">${String(i + 1).padStart(2, '0')}</span>
                <span class="rank-list__art"><img src="assets/img/food/${esc(product.art || 'kebda')}.svg" alt=""></span>
                <span class="rank-list__copy"><strong>${esc(isArabic() && product.nameAr ? product.nameAr : product.name)}</strong><small>${tt(`${num(product.qty)} sold`, `${num(product.qty)} مبيع`)}</small></span>
                <span class="rank-list__value">${money(product.revenue)}</span>
              </li>
            `).join('') || `<li class="rank-list__empty">${tt('No sales yet.', 'لا مبيعات بعد.')}</li>`}
          </ol>
        </section>
      </div>

      <div class="dash-grid dash-grid--wide">
        <section class="card">
          <div class="card__head">
            <div><h2>${tt('Recent orders', 'أحدث الطلبات')}</h2><p>${tt('The latest tickets from every channel.', 'أحدث التذاكر من كل القنوات.')}</p></div>
            <a href="#/admin/orders" class="link-btn">${tt('View all', 'عرض الكل')} ${icon('arrowRight', 14)}</a>
          </div>
          <div class="table-wrap">
            <table class="table table--orders">
              <thead><tr><th>${tt('Order', 'الطلب')}</th><th>${tt('Customer', 'العميل')}</th><th>${tt('Type', 'النوع')}</th><th>${tt('Total', 'الإجمالي')}</th><th>${tt('Status', 'الحالة')}</th></tr></thead>
              <tbody>
                ${recent.map((order) => `
                  <tr data-order-open="${esc(order.id)}" class="row-clickable" tabindex="0" role="button" aria-label="${tt('Open order', 'فتح الطلب')} ${esc(order.number)}">
                    <td><strong>${esc(order.number)}</strong><small>${esc(fmtTime(order.createdAt))} · ${esc(labelOf(SOURCES[order.source], order.source))}</small></td>
                    <td>${esc(customerNameText(order.customer) || tt('Guest', 'ضيف'))}<small>${esc(order.customer.phone || '')}</small></td>
                    <td>${esc(labelOf(ORDER_TYPES[order.type], order.type))}</td>
                    <td><strong>${money(order.total)}</strong><small>${paymentBadgeInline(order)}</small></td>
                    <td>${statusBadge(order.status, { rejected: order.rejected })}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
        <section class="card shift-glance">
          <div class="card__head"><div><h2>${tt('Cashier shift', 'وردية الكاشير')}</h2><p>${shift ? tt('Currently open', 'مفتوحة الآن') : tt('No open shift', 'لا توجد وردية مفتوحة')}</p></div><span class="shift-glance__icon">${icon('cash', 20)}</span></div>
          ${shift ? `
            <div class="shift-glance__person">
              <span class="avatar avatar--brick">${esc((shiftName || '?').split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span>
              <div><strong>${esc(shiftName)}</strong><span>${tt('Opened', 'افتُتحت')} ${esc(fmtTime(shift.openedAt))} · ${tt('float', 'عهدة')} ${money(shift.openingCash)}</span></div>
            </div>
            <div class="shift-glance__stats">
              <div><span>${tt('Cash sales', 'مبيعات كاش')}</span><strong>${money(shiftSummary.cashSales)}</strong></div>
              <div><span>${tt('Card sales', 'مبيعات بطاقة')}</span><strong>${money(shiftSummary.cardSales)}</strong></div>
              <div><span>${tt('Expected drawer', 'الدرج المتوقع')}</span><strong>${money(shiftSummary.expectedCash)}</strong></div>
            </div>
            <a href="#/admin/shifts" class="btn btn--ghost btn--block btn--sm">${tt('Manage shift', 'إدارة الوردية')} ${icon('arrowRight', 14)}</a>
          ` : `
            <p class="shift-glance__empty">${tt('Open a shift to start recording cash sales and reconciling the drawer.', 'افتح وردية لبدء تسجيل مبيعات الكاش ومطابقة الدرج.')}</p>
            <a href="#/admin/shifts" class="btn btn--primary btn--block btn--sm">${icon('play', 14)} ${tt('Open a shift', 'فتح وردية')}</a>
          `}
          <div class="quick-actions">
            <a href="#/pos">${icon('wallet', 17)} ${tt('POS', 'الكاشير')}</a>
            ${staffCan(staff, 'kds') ? `<a href="#/kds">${icon('chef', 17)} ${tt('Kitchen', 'المطبخ')}</a>` : ''}
            ${staffCan(staff, 'menu') ? `<a href="#/admin/menu">${icon('book', 17)} ${tt('Menu', 'المنيو')}</a>` : ''}
            ${staffCan(staff, 'reports') ? `<a href="#/admin/reports">${icon('chart', 17)} ${tt('Reports', 'التقارير')}</a>` : ''}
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
  const labels = {
    pending: tt('Payment pending', 'الدفع معلق'),
    paid: tt('Paid', 'مدفوع'),
    failed: tt('Payment failed', 'فشل الدفع'),
    refunded: tt('Refunded', 'مسترد'),
    cancelled: tt('Cancelled', 'ملغي'),
  };
  return labels[order.payment.status] || order.payment.status;
}

function minutesSinceSafe(date) {
  return Math.floor((Date.now() - new Date(date).getTime()) / 60000);
}

function greetingLabel() {
  const h = new Date().getHours();
  if (h < 12) return tt('Good morning', 'صباح الخير');
  if (h < 18) return tt('Good afternoon', 'مساء الخير');
  return tt('Good evening', 'مساء الخير');
}
