import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getOrders, getOrder, subscribe, setOrderStatus, cancelOrder, markOrderPaid, refundOrder, currentStaff, getState, updateOrderCustomer,
  importTalabatOrder, requestCancellation, setPreferredTimeStatus, getTalabat, syncTalabatMenu, syncTalabatClosure,
  pushTalabatStatus, markTalabatSettled, setPaymentStatus,
} from '../../store.js';
import { STATUS, staffCan, SOURCES, ORDER_TYPES, PAYMENT_METHODS } from '../../data.js';
import {
  esc, money, fmtTime, fmtDateTime, fmtWaiting, fmtPhone, timeAgo, isToday, addDays, startOfDay, minutesSince,
} from '../../utils.js';
import {
  statusBadge, paymentBadge, sourceBadge, openPanel, openModal, toast, confirmDialog, openReceiptOptions, optionsSummary, emptyState, shiftReference, taxLabel,
} from '../../ui.js';
import { nextAction, paymentMethodLabel } from './common.js';
import {
  tt, pickText, labelOf, itemText, isArabic, customerNameText, orderAddressText, customerNoteText, preferredTimeText, preferredTimeStatusText,
} from '../../i18n.js';

const STATUS_FILTERS = [
  { key: 'all', label: 'All orders', labelAr: 'كل الطلبات' },
  { key: 'open', label: 'Open', labelAr: 'مفتوحة' },
  { key: 'new', label: 'New', labelAr: 'جديد' },
  { key: 'accepted', label: 'Accepted', labelAr: 'تم القبول' },
  { key: 'preparing', label: 'Preparing', labelAr: 'قيد التحضير' },
  { key: 'ready', label: 'Ready', labelAr: 'جاهز' },
  { key: 'out_for_delivery', label: 'Out for delivery', labelAr: 'في الطريق' },
  { key: 'completed', label: 'Completed', labelAr: 'مكتمل' },
  { key: 'cancelled', label: 'Cancelled', labelAr: 'ملغي' },
];

function talabatPanel(talabat, staff) {
  const products = getState().products.filter((p) => !p.archived && !p.hidden);
  const available = products.filter((p) => p.available);
  const optionGroups = products.reduce((total, p) => total + (p.options?.length || 0), 0);
  const canSync = staffCan(staff, 'orders_manage') || staffCan(staff, 'settings_view');
  const restaurant = getState().restaurant;
  const restaurantOpen = restaurant.isOpen && !restaurant.temporaryClosed;
  const log = talabat.log || [];
  return `
    <section class="card talabat-panel" data-talabat-panel>
      <div class="talabat-panel__head">
        <div class="talabat-panel__brand">
          <span class="talabat-panel__logo">${icon('bike', 20)}</span>
          <div>
            <h2>${tt('Talabat integration', 'تكامل طلبات')}</h2>
            <p>${tt('Simulated partner connection — production requires Talabat approval and onboarding.', 'اتصال شريك محاكاة — التشغيل الفعلي يحتاج موافقة طلبات والتأهيل.')}</p>
          </div>
        </div>
        <span class="badge badge--soft ${talabat.approved ? 'badge--green' : 'badge--slate'}">${talabat.approved ? tt('Approved (demo)', 'معتمد (تجريبي)') : tt('Not connected', 'غير متصل')} · ${esc(talabat.partnerRef || '—')}</span>
      </div>
      <div class="talabat-stats">
        <div><span>${tt('Menu mapping', 'ربط المنيو')}</span><strong>${products.length} / ${products.length}</strong><small>${optionGroups} ${tt('option groups matched', 'مجموعة خيارات مطابقة')}</small></div>
        <div><span>${tt('Sold-out sync', 'مزامنة النفاد')}</span><strong>${available.length} ${tt('available', 'متاح')}</strong><small>${talabat.menuSync ? tt('Synced', 'تمت المزامنة') : tt('Not synced', 'لم تتم')}</small></div>
        <div><span>${tt('Restaurant availability', 'إتاحة المطعم')}</span><strong>${restaurantOpen ? tt('Open', 'مفتوح') : tt('Closed', 'مغلق')}</strong><small>${talabat.lastClosureSyncAt ? `${tt('Synced', 'مزامن')} · ${esc(fmtDateTime(talabat.lastClosureSyncAt))}` : tt('Not synced', 'لم تتم المزامنة')}</small></div>
        <div><span>${tt('Payment & settlement', 'الدفع والتسوية')}</span><strong>${tt('Separate', 'منفصل')}</strong><small>${tt('Never added to the cash drawer', 'لا يُضاف لدرج النقدية')}</small></div>
      </div>
      <div class="talabat-panel__actions">
        ${canSync ? `
          <button type="button" class="btn btn--ghost btn--sm" data-sync-talabat-menu>${icon('refresh', 14)} ${tt('Push menu availability', 'إرسال إتاحة المنيو')}</button>
          <button type="button" class="btn btn--ghost btn--sm" data-sync-talabat-closure>${icon('clock', 14)} ${tt('Push open/closed status', 'إرسال حالة الفتح/الإغلاق')}</button>
        ` : `<span class="muted small">${tt('View only — a manager or owner can sync.', 'عرض فقط — المدير أو المالك يمكنه المزامنة.')}</span>`}
        <span class="talabat-panel__last">${icon('clock', 12)} ${tt('Last menu sync', 'آخر مزامنة منيو')}: ${talabat.lastMenuSyncAt ? esc(fmtDateTime(talabat.lastMenuSyncAt)) : '—'}</span>
      </div>
      <details class="talabat-log">
        <summary>${tt(`Sync log (${log.length})`, `سجل المزامنة (${log.length})`)}</summary>
        <ul>
          ${log.slice(0, 6).map((entry) => `<li><span>${esc(fmtDateTime(entry.at))}</span><strong>${esc(tt(entry.label, entry.labelAr))}</strong><small>${esc(tt(entry.detail, entry.detailAr))}</small></li>`).join('') || `<li class="muted">${tt('No sync events yet.', 'لا توجد أحداث مزامنة بعد.')}</li>`}
        </ul>
      </details>
    </section>
  `;
}

export function renderAdminOrders(root, { query = {} } = {}) {
  const staff = currentStaff();
  const lastTalabat = getOrders().find((o) => o.source === 'talabat');
  const filters = {
    status: query.status && STATUS_FILTERS.some((s) => s.key === query.status) ? query.status : 'all',
    source: 'all',
    type: 'all',
    range: '7d',
    search: '',
  };

  root.innerHTML = adminShell({
    active: 'orders',
    title: tt('Orders', 'الطلبات'),
    subtitle: tt('One queue for website, POS and Talabat', 'قائمة واحدة للموقع والكاشير وطلبات'),
    actions: [
      staffCan(staff, 'orders_manage') ? `<button type="button" class="btn btn--ghost btn--sm" data-import-talabat>${icon('bike', 15)} ${tt('Simulate Talabat order', 'محاكاة طلب طلبات')}</button>` : '',
      staffCan(staff, 'pos') ? `<a href="#/pos" class="btn btn--primary btn--sm">${icon('plus', 15)} ${tt('New POS sale', 'بيع كاشير جديد')}</a>` : '',
    ].join(''),
    content: `
      <section class="orders-toolbar card">
        <div class="orders-toolbar__row">
          <div class="chip-row chip-row--scroll" data-status-chips>
            ${STATUS_FILTERS.map((filter) => {
              const count = filterCount(filter.key);
              return `<button type="button" class="chip ${filters.status === filter.key ? 'is-active' : ''}" data-status="${filter.key}">${esc(tt(filter.label, filter.labelAr))}${count !== null ? ` <span>${count}</span>` : ''}</button>`;
            }).join('')}
          </div>
          <label class="search-field search-field--sm">
            ${icon('search', 16)}
            <input type="search" placeholder="${tt('Order number, name or phone…', 'رقم الطلب أو الاسم أو الهاتف…')}" data-order-search aria-label="${tt('Search orders', 'ابحث في الطلبات')}">
          </label>
        </div>
        <div class="orders-toolbar__row orders-toolbar__row--sub">
          <div class="filter-group">
            <label class="filter-select"><span>${tt('Source', 'المصدر')}</span>
              <select class="input input--sm" data-source-filter>
                <option value="all">${tt('All sources', 'كل المصادر')}</option>
                <option value="website">${tt('Website', 'الموقع')}</option>
                <option value="pos">${tt('POS', 'الكاشير')}</option>
                <option value="talabat">${tt('Talabat', 'طلبات')}</option>
              </select>
            </label>
            <label class="filter-select"><span>${tt('Type', 'النوع')}</span>
              <select class="input input--sm" data-type-filter>
                <option value="all">${tt('All types', 'كل الأنواع')}</option>
                <option value="delivery">${tt('Delivery', 'توصيل')}</option>
                <option value="pickup">${tt('Pickup', 'استلام')}</option>
                <option value="dine-in">${tt('Dine-in', 'في الصالة')}</option>
                <option value="takeaway">${tt('Takeaway', 'تيك أواي')}</option>
              </select>
            </label>
            <label class="filter-select"><span>${tt('Period', 'الفترة')}</span>
              <select class="input input--sm" data-range-filter>
                <option value="today">${tt('Today', 'اليوم')}</option>
                <option value="7d" selected>${tt('Last 7 days', 'آخر 7 أيام')}</option>
                <option value="30d">${tt('Last 30 days', 'آخر 30 يومًا')}</option>
                <option value="all">${tt('All time', 'كل الفترات')}</option>
              </select>
            </label>
          </div>
          <span class="orders-count" data-orders-count></span>
        </div>
        <p class="orders-toolbar__note">${icon('info', 13)} ${tt('Talabat is simulated in this demo. Production intake requires Talabat approval and technical onboarding.', 'طلبات محاكاة في هذا العرض. التشغيل الفعلي يحتاج موافقة طلبات والتأهيل التقني.')}
          ${lastTalabat && staffCan(staff, 'orders_manage') ? `<button type="button" class="link-btn" data-replay-talabat>${tt('Test duplicate guard', 'اختبر حماية التكرار')}</button>` : ''}
        </p>
      </section>
      ${talabatPanel(getTalabat(), staff)}
      <section class="card card--flush">
        <div class="table-wrap">
          <table class="table table--orders table--roomy">
            <thead>
              <tr><th>${tt('Order', 'الطلب')}</th><th>${tt('Customer', 'العميل')}</th><th>${tt('Channel', 'القناة')}</th><th>${tt('Type', 'النوع')}</th><th>${tt('Total', 'الإجمالي')}</th><th>${tt('Payment', 'الدفع')}</th><th>${tt('Status', 'الحالة')}</th><th></th></tr>
            </thead>
            <tbody data-orders-body></tbody>
          </table>
        </div>
        <div data-orders-empty></div>
      </section>
    `,
  });

  const body = root.querySelector('[data-orders-body]');
  const empty = root.querySelector('[data-orders-empty]');
  const countEl = root.querySelector('[data-orders-count]');
  const searchInput = root.querySelector('[data-order-search]');
  const chips = root.querySelector('[data-status-chips]');

  function matchesRange(order) {
    if (filters.range === 'all') return true;
    if (filters.range === 'today') return isToday(order.createdAt);
    const days = filters.range === '30d' ? 30 : 7;
    return new Date(order.createdAt) >= startOfDay(addDays(new Date(), -(days - 1)));
  }

  function filterCount(key) {
    if (key === 'all') return null;
    const base = getOrders().filter(matchesRange);
    if (key === 'open') return base.filter((o) => ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery'].includes(o.status)).length;
    return base.filter((o) => o.status === key).length;
  }

  const getFiltered = () => {
    const needle = filters.search.trim().toLowerCase();
    return getOrders().filter((order) => {
      if (!matchesRange(order)) return false;
      if (filters.source !== 'all' && order.source !== filters.source) return false;
      if (filters.type !== 'all' && order.type !== filters.type) return false;
      if (filters.status === 'open' && !['new', 'accepted', 'preparing', 'ready', 'out_for_delivery'].includes(order.status)) return false;
      if (!['all', 'open'].includes(filters.status) && order.status !== filters.status) return false;
      if (needle) {
        const haystack = `${order.number} ${order.customer.name} ${order.customer.phone} ${order.customer.phone ? fmtPhone(order.customer.phone) : ''}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  };

  const paint = () => {
    const filtered = getFiltered();
    const allCount = getOrders().length;
    countEl.textContent = tt(`${filtered.length} of ${allCount} orders`, `${filtered.length} من ${allCount} طلب`);
    body.innerHTML = filtered.map((order) => {
      const late = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery'].includes(order.status) && minutesSince(order.createdAt) >= 15;
      const name = customerNameText(order.customer) || tt('Guest', 'ضيف');
      return `
      <tr class="row-clickable order-row ${order.status === 'new' ? 'order-row--new' : ''} ${late ? 'order-row--late' : ''}" data-order-open="${esc(order.id)}" tabindex="0" role="button" aria-label="${tt('Open order', 'فتح الطلب')} ${esc(order.number)}">
        <td>
          <div class="order-ref">
            <span class="order-ref__number">${esc(order.number)}</span>
            <span class="order-ref__meta ${late ? 'is-late' : ''}">${esc(fmtTime(order.createdAt))} · ${esc(fmtWaiting(order.createdAt))}</span>
            ${order.sourceRef ? `<small class="order-ref__source">${esc(order.sourceRef)}</small>` : ''}
          </div>
        </td>
        <td>
          <div class="customer-cell">
            <span class="avatar avatar--sm">${esc((name || 'G').split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span>
            <div><strong>${esc(name)}</strong><small>${esc(fmtPhone(order.customer.phone) || '—')}</small></div>
          </div>
        </td>
        <td>${sourceBadge(order.source)}</td>
        <td><span class="type-cell">${icon({ delivery: 'bike', pickup: 'bag', 'dine-in': 'utensils', takeaway: 'package' }[order.type] || 'bag', 14)} ${esc(labelOf(ORDER_TYPES[order.type], order.type))}</span></td>
        <td><strong class="money-cell">${money(order.total)}</strong>${order.discount ? `<small class="discount-note">−${money(order.discount.amount)}</small>` : ''}</td>
        <td>${paymentBadge(order.payment.status)}<small class="payment-method">${esc(paymentMethodLabel(order.payment.method))}</small></td>
        <td>${statusBadge(order.status, { rejected: order.rejected })}</td>
        <td class="row-chevron">${icon('chevronRight', 16)}</td>
      </tr>
    `;
    }).join('');
    if (!filtered.length) {
      empty.innerHTML = emptyState({
        iconName: 'clipboard',
        title: tt('No orders match these filters', 'لا توجد طلبات مطابقة'),
        text: tt('Try a different status, period or search term.', 'جرب حالة أو فترة أو بحثًا مختلفًا.'),
        action: `<button type="button" class="btn btn--ghost" data-clear-order-filters>${tt('Clear filters', 'مسح الفلاتر')}</button>`,
      });
    } else {
      empty.innerHTML = '';
    }
  };

  const refreshChips = () => {
    chips.querySelectorAll('[data-status]').forEach((chip) => {
      const key = chip.dataset.status;
      chip.classList.toggle('is-active', key === filters.status);
      const count = filterCount(key);
      if (count !== null) {
        const span = chip.querySelector('span');
        if (span) span.textContent = count;
      }
    });
  };

  paint();

  chips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-status]');
    if (!chip) return;
    filters.status = chip.dataset.status;
    refreshChips();
    paint();
  });
  root.querySelector('[data-source-filter]').addEventListener('change', (event) => {
    filters.source = event.target.value;
    paint();
  });
  root.querySelector('[data-type-filter]').addEventListener('change', (event) => {
    filters.type = event.target.value;
    paint();
  });
  root.querySelector('[data-range-filter]').addEventListener('change', (event) => {
    filters.range = event.target.value;
    paint();
    refreshChips();
  });
  let searchTimer;
  searchInput.addEventListener('input', (event) => {
    clearTimeout(searchTimer);
    filters.search = event.target.value;
    searchTimer = setTimeout(paint, 130);
  });

  const paintTalabat = () => {
    const panel = root.querySelector('[data-talabat-panel]');
    if (panel) panel.outerHTML = talabatPanel(getTalabat(), staff);
  };

  const rootClick = (event) => {
    if (event.target.closest('[data-sync-talabat-menu]')) {
      const result = syncTalabatMenu();
      toast(result.message, { type: result.ok ? 'success' : 'error', title: tt('Talabat menu sync', 'مزامنة منيو طلبات') });
      if (result.ok) paintTalabat();
      return;
    }
    if (event.target.closest('[data-sync-talabat-closure]')) {
      const result = syncTalabatClosure();
      toast(result.message, { type: result.ok ? 'success' : 'error', title: tt('Talabat status sync', 'مزامنة حالة طلبات') });
      if (result.ok) paintTalabat();
      return;
    }
    if (event.target.closest('[data-replay-talabat]')) {
      const order = getOrders().find((o) => o.source === 'talabat');
      if (!order) return;
      const result = importTalabatOrder({ sourceRef: order.sourceRef });
      toast(result.message, { type: result.ok ? 'success' : 'info', title: result.ok ? tt('Talabat import', 'استيراد طلبات') : tt('Duplicate blocked', 'تم منع التكرار') });
      return;
    }
    if (event.target.closest('[data-import-talabat]')) {
      const result = importTalabatOrder();
      if (!result.ok) {
        toast(result.message, { type: result.duplicate ? 'info' : 'error', title: result.duplicate ? tt('Duplicate blocked', 'تم منع التكرار') : tt('Talabat import', 'استيراد طلبات') });
        return;
      }
      toast(result.message, { type: 'success', title: tt('Talabat order imported', 'تم استيراد طلب طلبات') });
      paint();
      refreshChips();
      return;
    }
    const row = event.target.closest('[data-order-open]');
    if (row) {
      openOrderDrawer(row.dataset.orderOpen);
      return;
    }
    if (event.target.closest('[data-clear-order-filters]')) {
      filters.status = 'all';
      filters.source = 'all';
      filters.type = 'all';
      filters.range = '7d';
      filters.search = '';
      searchInput.value = '';
      root.querySelector('[data-source-filter]').value = 'all';
      root.querySelector('[data-type-filter]').value = 'all';
      root.querySelector('[data-range-filter]').value = '7d';
      refreshChips();
      paint();
    }
  };
  root.addEventListener('click', rootClick);

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['order.created', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'order.payment_failed', 'order.cancel_requested', 'order.customer_updated', 'talabat.synced', 'sync', 'demo.reset'].includes(meta.type)) {
      paint();
      refreshChips();
      if (meta.type === 'talabat.synced' || meta.type === 'sync') paintTalabat();
    }
  });

  return () => {
    clearTimeout(searchTimer);
    unsubscribe();
    root.removeEventListener('click', rootClick);
  };
}

/* ------------------------------ Order drawer ------------------------------ */

function timeline(order) {
  const steps = ['new', 'accepted', 'preparing', 'ready', ...(order.type === 'delivery' ? ['out_for_delivery'] : []), 'completed'];
  if (order.status === 'cancelled') steps.push('cancelled');
  const historyMap = new Map();
  (order.statusHistory || []).forEach((entry) => {
    historyMap.set(entry.status, entry);
  });
  const currentStep = STATUS[order.status]?.step ?? 0;
  return `
    <ol class="order-timeline">
      ${steps.map((stepKey) => {
        const meta = STATUS[stepKey];
        const entry = historyMap.get(stepKey);
        const done = entry || (stepKey !== 'cancelled' && meta.step < currentStep) || order.status === 'completed' && stepKey !== 'cancelled';
        const current = order.status === stepKey;
        return `
          <li class="order-timeline__item ${done ? 'is-done' : ''} ${current ? 'is-current' : ''} ${stepKey === 'cancelled' ? 'is-cancelled' : ''}">
            <span class="order-timeline__dot">${done ? icon(stepKey === 'cancelled' ? 'x' : 'check', 11) : ''}</span>
            <div class="order-timeline__copy">
              <strong>${esc(stepKey === 'cancelled' && order.rejected ? tt('Rejected', 'مرفوض') : labelOf(meta, stepKey))}</strong>
              ${entry ? `<span>${esc(fmtTime(entry.at))} · ${esc(entry.by || tt('System', 'النظام'))}${entry.reason ? ` — ${esc(entry.reason)}` : ''}</span>` : `<span class="muted">${tt('Pending', 'في الانتظار')}</span>`}
            </div>
          </li>
        `;
      }).join('')}
    </ol>
  `;
}

function drawerBody(order, staff) {
  const action = nextAction(order);
  const canManage = staffCan(staff, 'orders_manage');
  const canCancel = staffCan(staff, 'cancel');
  const canRefund = staffCan(staff, 'refunds');
  const canPay = staffCan(staff, 'payments');
  const canSyncTalabat = staffCan(staff, 'orders_manage') || staffCan(staff, 'settings_view');
  const status = STATUS[order.status];
  const shift = getState().shifts.find((s) => s.id === order.shiftId);
  const shiftStaff = shift ? getState().staff.find((s) => s.id === shift.staffId) : null;
  const shiftName = pickText(shiftStaff, 'name') || shift?.staffName || '';
  const active = !['cancelled', 'completed'].includes(order.status);
  return `
    <div class="order-detail">
      <div class="order-detail__status order-detail__status--${order.rejected ? 'red' : status?.tone || 'slate'}">
        <div>
          <span class="order-detail__eyebrow">${esc(order.number)} ${order.sourceRef ? `· ${esc(order.sourceRef)}` : ''}</span>
          <h3>${esc(order.rejected ? tt('Rejected', 'مرفوض') : labelOf(status, order.status))}</h3>
          <p>${sourceBadge(order.source)} ${tt('placed', 'تم الطلب')} ${esc(fmtDateTime(order.createdAt))}</p>
        </div>
        <div class="order-detail__timer">
          <span>${icon('clock', 14)} ${tt('Waiting', 'الانتظار')}</span>
          <strong>${esc(fmtWaiting(order.createdAt))}</strong>
        </div>
      </div>

      ${order.cancellationRequested ? `
        <div class="cancel-banner cancel-banner--amber">
          ${icon('alert', 16)}
          <span><strong>${tt('Cancellation requested', 'طلب إلغاء')}:</strong> ${esc(order.cancellationRequested.reason)} — ${esc(order.cancellationRequested.by)}</span>
        </div>
      ` : ''}

      ${action && canManage && active ? `
        <div class="order-detail__actions">
          <button type="button" class="btn btn--primary" data-next-status="${esc(action.status)}">${icon(action.icon, 16)} ${esc({
            accepted: tt('Accept order', 'قبول الطلب'),
            preparing: tt('Start preparing', 'بدء التحضير'),
            ready: tt('Mark ready', 'تحديد كجاهز'),
            out_for_delivery: tt('Hand to driver', 'تسليم للسواق'),
            completed: order.type === 'delivery' ? tt('Mark delivered', 'تم التوصيل') : tt('Mark picked up', 'تم الاستلام'),
          }[action.status] || action.label)}</button>
          <button type="button" class="btn btn--ghost" data-print-options="${esc(order.id)}">${icon('printer', 16)} ${tt('Print', 'طباعة')}</button>
          ${canCancel ? `<button type="button" class="btn btn--danger-ghost" data-cancel-order>${icon('x', 15)} ${order.status === 'new' ? tt('Reject', 'رفض') : tt('Cancel', 'إلغاء')}</button>` : `<button type="button" class="btn btn--danger-ghost" data-request-cancel>${icon('x', 15)} ${tt('Request cancellation', 'طلب إلغاء')}</button>`}
        </div>
      ` : `
        <div class="order-detail__actions">
          <button type="button" class="btn btn--ghost" data-print-options="${esc(order.id)}">${icon('printer', 16)} ${tt('Print copies', 'طباعة النسخ')}</button>
          ${canCancel && active ? `<button type="button" class="btn btn--danger-ghost" data-cancel-order>${icon('x', 15)} ${tt('Cancel order', 'إلغاء الطلب')}</button>` : ''}
          ${!canCancel && active ? `<button type="button" class="btn btn--danger-ghost" data-request-cancel>${icon('x', 15)} ${tt('Request cancellation', 'طلب إلغاء')}</button>` : ''}
        </div>
      `}

      <div class="order-detail__grid">
        <section class="detail-block">
          <h4>${icon('receipt', 15)} ${tt('Order items', 'أصناف الطلب')}</h4>
          <ul class="detail-items">
            ${order.items.map((item) => `
              <li>
                <span class="detail-items__art"><img src="assets/img/food/${esc(item.art || 'kebda')}.svg" alt=""></span>
                <span class="detail-items__qty">${item.qty}×</span>
                <div class="detail-items__copy">
                  <strong>${esc(itemText(item))}</strong>
                  ${item.options?.length ? `<span>${optionsSummary(item.options)}</span>` : ''}
                  ${item.notes ? `<span class="detail-items__note">“${esc(item.notes)}”</span>` : ''}
                </div>
                <span class="detail-items__price">${money(item.lineTotal)}</span>
              </li>
            `).join('')}
          </ul>
          <div class="detail-totals">
            <div><span>${tt('Subtotal', 'المجموع الفرعي')}</span><span>${money(order.subtotal)}</span></div>
            ${order.discount ? `<div class="is-discount"><span>${tt('Discount', 'الخصم')} · ${esc(isArabic() && order.discount.codeAr ? order.discount.codeAr : order.discount.code)}</span><span>−${money(order.discount.amount)}</span></div>` : ''}
            ${order.deliveryFee ? `<div><span>${tt('Delivery', 'التوصيل')}</span><span>${money(order.deliveryFee)}</span></div>` : ''}
            ${order.tax ? `<div><span>${taxLabel()}</span><span>${money(order.tax)}</span></div>` : ''}
            <div class="detail-totals__grand"><span>${tt('Total', 'الإجمالي')}</span><span>${money(order.total)}</span></div>
          </div>
          <p class="detail-price-lock">${icon('lock', 12)} ${tt('Prices and options are locked at order time.', 'الأسعار والخيارات مثبتة وقت الطلب.')}</p>
        </section>

        <section class="detail-block">
          <h4>${icon('user', 15)} ${tt('Customer', 'العميل')} ${canManage && active ? `<button type="button" class="link-btn link-btn--muted" data-edit-customer>${icon('edit', 12)} ${tt('Edit', 'تعديل')}</button>` : ''}</h4>
          <div class="detail-customer">
            <strong>${esc(customerNameText(order.customer) || tt('Guest', 'ضيف'))}</strong>
            <a href="tel:${esc(order.customer.phone)}">${icon('phone', 14)} ${esc(fmtPhone(order.customer.phone) || tt('No phone', 'بدون هاتف'))}</a>
            ${order.type === 'delivery' ? `<p>${esc(orderAddressText(order, getState().restaurant))}</p>` : `<p>${esc(labelOf(ORDER_TYPES[order.type], order.type))} — ${tt('no delivery address', 'بدون عنوان توصيل')}</p>`}
            ${order.customer.notes ? `<p class="detail-customer__note">${tt('Note', 'ملاحظة')}: ${esc(customerNoteText(order))}</p>` : ''}
            ${order.preferredTime ? `
              <p class="detail-customer__meta">${tt('Preferred time', 'الوقت المطلوب')}: ${esc(preferredTimeText(order.preferredTime))}</p>
              <div class="preferred-time-row">
                <span class="badge badge--soft ${order.preferredTimeStatus === 'confirmed' ? 'badge--green' : order.preferredTimeStatus === 'declined' ? 'badge--red' : 'badge--amber'}">${esc(preferredTimeStatusText(order.preferredTimeStatus))}</span>
                ${canManage && order.preferredTime !== 'ASAP' && order.preferredTimeStatus !== 'confirmed' ? `<button type="button" class="link-btn" data-time-status="confirmed">${tt('Confirm time', 'تأكيد الوقت')}</button>` : ''}
                ${canManage && order.preferredTime !== 'ASAP' && order.preferredTimeStatus !== 'declined' ? `<button type="button" class="link-btn link-btn--muted" data-time-status="declined">${tt('Decline', 'رفض')}</button>` : ''}
              </div>
            ` : ''}
          </div>
          <div class="detail-meta">
            <span>${icon({ delivery: 'bike', pickup: 'bag', 'dine-in': 'utensils', takeaway: 'package' }[order.type] || 'bag', 14)} ${esc(labelOf(ORDER_TYPES[order.type], order.type))}</span>
            <span>${icon('wallet', 14)} ${esc(paymentMethodLabel(order.payment.method))}</span>
            ${shift ? `<span>${icon('cash', 14)} ${esc(tt(`${shift.staffName}'s shift`, `وردية ${shiftName}`))}</span>` : ''}
            <span>${icon('monitor', 14)} ${esc(isArabic() ? order.createdByNameAr || order.createdBy : order.createdBy || tt('Website', 'الموقع'))}</span>
            ${order.sourceRef ? `<span>${icon('bike', 14)} ${esc(order.sourceRef)}</span>` : ''}
          </div>
        </section>
      </div>

      <section class="detail-block">
        <h4>${icon('clock', 15)} ${tt('Status timeline', 'سجل الحالة')}</h4>
        ${timeline(order)}
      </section>

      <section class="detail-block detail-block--payment">
        <div class="detail-payment">
          <div>
            <h4>${icon('card', 15)} ${tt('Payment', 'الدفع')}</h4>
            <div class="detail-payment__row">
              ${paymentBadge(order.payment.status)}
              <span>${esc(paymentMethodLabel(order.payment.method))}${order.payment.reference ? ` · ${esc(order.payment.reference)}` : ''}</span>
            </div>
            ${order.payment.terminalRef ? `<p class="detail-payment__note">${tt('Terminal reference', 'مرجع الماكينة')}: ${esc(order.payment.terminalRef)}</p>` : ''}
            ${shift ? `<p class="detail-payment__note">${tt('Shift reference', 'مرجع الوردية')}: ${esc(shiftReference(order))} · ${esc(shiftName)}</p>` : ''}
            ${order.payment.settlement ? `<p class="detail-payment__note">${tt('Talabat settlement', 'تسوية طلبات')}: ${esc(order.payment.settlement.reference || order.sourceRef)} · ${esc(order.payment.settlement.status === 'settled' ? tt('Settled', 'تمت التسوية') : order.payment.settlement.status === 'cancelled' ? tt('Cancelled', 'ملغاة') : tt('Pending', 'معلقة'))}</p>` : ''}
            ${order.payment.status === 'failed' ? `<p class="detail-payment__note">${tt('Failed payment. The customer can retry from the order page without creating a duplicate.', 'فشل الدفع. يمكن للعميل إعادة المحاولة من صفحة الطلب بدون إنشاء طلب مكرر.')}</p>` : ''}
            ${order.payment.status === 'refunded' ? `<p class="detail-payment__note">${tt('Refunded', 'تم الاسترداد')} ${esc(timeAgo(order.payment.refundedAt))}${order.payment.refundNote ? ` — ${esc(order.payment.refundNote)}` : ''}${order.payment.refundChannel ? ` · ${esc(order.payment.refundChannel === 'paymob' ? tt('Paymob (demo)', 'Paymob (تجريبي)') : tt('Manual record', 'تسجيل يدوي'))}` : ''}${order.payment.refundReference ? ` · ${esc(order.payment.refundReference)}` : ''}</p>` : ''}
            ${order.payment.status === 'cancelled' ? `<p class="detail-payment__note">${tt('Payment cancelled. The order can still be paid another way.', 'تم إلغاء الدفع. يمكن دفع الطلب بطريقة أخرى.')}</p>` : ''}
          </div>
          <div class="detail-payment__actions">
            ${order.payment.status === 'pending' && canPay ? `<button type="button" class="btn btn--ghost btn--sm" data-mark-paid>${icon('check', 14)} ${tt('Mark paid', 'تأكيد الدفع')}</button>` : ''}
            ${order.payment.status === 'pending' && order.payment.method === 'online' && canPay ? `<button type="button" class="btn btn--ghost btn--sm" data-cancel-payment>${icon('x', 14)} ${tt('Cancel payment', 'إلغاء الدفع')}</button>` : ''}
            ${order.payment.status === 'paid' && canRefund && order.source !== 'talabat' ? `<button type="button" class="btn btn--ghost btn--sm" data-refund-order>${icon('refresh', 14)} ${tt('Record refund', 'تسجيل استرداد')}</button>` : ''}
          </div>
        </div>
      </section>

      ${order.source === 'talabat' ? `
        <section class="detail-block detail-block--talabat">
          <h4>${icon('bike', 15)} ${tt('Talabat sync & settlement', 'مزامنة وتسوية طلبات')}</h4>
          <div class="talabat-detail">
            <div>
              <p><strong>${tt('Talabat reference', 'مرجع طلبات')}:</strong> ${esc(order.sourceRef || '—')}</p>
              <p><strong>${tt('Last status sent', 'آخر حالة مُرسلة')}:</strong> ${order.talabatSync?.length ? `${esc(labelOf(STATUS[order.talabatSync[0].status], order.talabatSync[0].status))} · ${esc(fmtDateTime(order.talabatSync[0].at))}` : tt('Not sent yet', 'لم تُرسل بعد')}</p>
              <p><strong>${tt('Settlement', 'التسوية')}:</strong> ${esc(order.payment.settlement?.status === 'settled' ? tt('Settled', 'تمت التسوية') : order.payment.settlement?.status === 'cancelled' ? tt('Cancelled', 'ملغاة') : tt('Pending', 'معلقة'))} ${order.payment.settlement?.settledAt ? `· ${esc(fmtDateTime(order.payment.settlement.settledAt))}` : ''}</p>
            </div>
            <div class="talabat-detail__actions">
              ${canSyncTalabat ? `<button type="button" class="btn btn--ghost btn--sm" data-push-talabat>${icon('send', 14)} ${tt('Send status update', 'إرسال تحديث الحالة')}</button>` : ''}
              ${canPay && order.payment.settlement?.status === 'pending' ? `<button type="button" class="btn btn--ghost btn--sm" data-settle-talabat>${icon('check', 14)} ${tt('Record settlement', 'تسجيل التسوية')}</button>` : ''}
            </div>
          </div>
          <p class="table-note">${icon('info', 13)} ${tt('Status push and settlement are simulated. Talabat handles its customer receipt, marketplace refunds and settlement; the restaurant keeps the internal copy.', 'إرسال الحالة والتسوية محاكاة. طلبات مسؤولة عن إيصال عميلها واستردادات السوق والتسوية؛ ويحتفظ المطعم بالنسخة الداخلية.')}</p>
        </section>
      ` : ''}
      ${order.cancelReason ? `
        <div class="cancel-banner">${icon('alert', 16)} <span><strong>${order.rejected ? tt('Rejected', 'مرفوض') : tt('Cancelled', 'ملغي')}:</strong> ${esc(isArabic() ? order.cancelReasonAr || order.cancelReason : order.cancelReason)}</span></div>
      ` : ''}
    </div>
  `;
}

export function openOrderDrawer(orderId) {
  const staff = currentStaff();
  const initial = getOrder(orderId);
  if (!initial) {
    toast(tt('Order not found.', 'الطلب غير موجود.'), { type: 'error' });
    return;
  }
  let unsub = null;
  let closed = false;
  const panel = openPanel({
    title: tt(`Order ${initial.number}`, `الطلب ${initial.number}`),
    iconName: 'clipboard',
    width: 'lg',
    body: drawerBody(initial, staff),
    onMount(overlay, close) {
      const body = overlay.querySelector('.panel__body');
      const repaint = () => {
        const fresh = getOrder(orderId);
        if (!fresh) {
          if (!closed) {
            closed = true;
            close();
          }
          return;
        }
        body.innerHTML = drawerBody(fresh, staff);
        overlay.querySelector('.panel__head h2').textContent = tt(`Order ${fresh.number}`, `الطلب ${fresh.number}`);
      };
      unsub = subscribe((meta) => {
        if (!meta) return;
        if (['sync', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'order.payment_failed', 'order.cancel_requested', 'order.customer_updated', 'talabat.synced', 'demo.reset'].includes(meta.type)) repaint();
      });
      body.addEventListener('click', (event) => {
        const print = event.target.closest('[data-print-order], [data-print-options]');
        if (print) {
          const order = getOrder(print.dataset.printOrder || print.dataset.printOptions);
          if (order) openReceiptOptions(order);
          return;
        }
        if (event.target.closest('[data-request-cancel]')) {
          openRequestCancelModal(orderId);
          return;
        }
        const timeBtn = event.target.closest('[data-time-status]');
        if (timeBtn) {
          const result = setPreferredTimeStatus(orderId, timeBtn.dataset.timeStatus);
          if (!result.ok) toast(result.message, { type: 'error' });
          else toast(tt('Preferred time updated.', 'تم تحديث الوقت المطلوب.'), { type: 'success' });
          return;
        }
        if (event.target.closest('[data-edit-customer]')) {
          openEditCustomerModal(orderId);
          return;
        }
        const nextBtn = event.target.closest('[data-next-status]');
        if (nextBtn) {
          const order = getOrder(orderId);
          if (!order) return;
          const result = setOrderStatus(orderId, nextBtn.dataset.nextStatus);
          if (!result.ok) toast(result.message, { type: 'error' });
          else toast(`${order.number}: ${labelOf(STATUS[nextBtn.dataset.nextStatus], nextBtn.dataset.nextStatus)}`, { type: 'success' });
          return;
        }
        if (event.target.closest('[data-push-talabat]')) {
          const result = pushTalabatStatus(orderId);
          toast(result.message, { type: result.ok ? 'success' : 'error' });
          return;
        }
        if (event.target.closest('[data-settle-talabat]')) {
          const result = markTalabatSettled(orderId);
          toast(result.message || tt('Talabat settlement recorded.', 'تم تسجيل تسوية طلبات.'), { type: result.ok ? 'success' : 'error' });
          return;
        }
        if (event.target.closest('[data-cancel-payment]')) {
          openCancelPaymentModal(orderId);
          return;
        }
        if (event.target.closest('[data-cancel-order]')) {
          openCancelModal(orderId);
          return;
        }
        if (event.target.closest('[data-mark-paid]')) {
          openPaidModal(orderId);
          return;
        }
        if (event.target.closest('[data-refund-order]')) {
          openRefundModal(orderId);
        }
      });
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) cleanup();
      });
      overlay.querySelector('.panel__close').addEventListener('click', cleanup);
      function cleanup() {
        closed = true;
        unsub?.();
      }
      overlay._cleanup = cleanup;
    },
    onClose() {
      closed = true;
      unsub?.();
    },
  });
  return panel;
}

export function openEditCustomerModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  const areas = getState().restaurant.delivery.areas;
  openModal({
    title: tt(`Edit customer · ${order.number}`, `تعديل العميل · ${order.number}`),
    subtitle: tt('Correct the name, phone or delivery details before the order goes out.', 'صحح الاسم أو الهاتف أو بيانات التوصيل قبل خروج الطلب.'),
    size: 'sm',
    iconName: 'edit',
    body: `
      <form class="stack-form" data-customer-edit-form>
        <label class="field"><span>${tt('Customer name', 'اسم العميل')}</span><input class="input" name="name" value="${esc(order.customer.name)}" required style="direction:ltr"></label>
        <label class="field"><span>${tt('Phone', 'الهاتف')}</span><input class="input" type="tel" name="phone" value="${esc(order.customer.phone)}" required style="direction:ltr"></label>
        ${order.type === 'delivery' ? `
          <label class="field"><span>${tt('Delivery address', 'عنوان التوصيل')}</span><input class="input" name="address" value="${esc(order.customer.address)}" required></label>
          <label class="field"><span>${tt('Area', 'المنطقة')}</span>
            <select class="input" name="area">
              ${areas.map((a) => `<option value="${esc(a.name)}" ${order.customer.area === a.name ? 'selected' : ''}>${esc(pickText(a, 'name'))} — ${money(getState().restaurant.delivery.mode === 'flat' ? (Number(getState().restaurant.delivery.flatFee) || 0) : a.fee)}</option>`).join('')}
            </select>
          </label>
        ` : ''}
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
          <button type="submit" class="btn btn--primary">${tt('Save details', 'حفظ البيانات')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-customer-edit-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(event.target);
        const result = updateOrderCustomer(orderId, {
          name: data.get('name'),
          phone: data.get('phone'),
          address: data.get('address'),
          area: data.get('area'),
        });
        if (!result.ok) {
          toast(result.message, { type: 'error' });
          return;
        }
        toast(tt('Customer details updated.', 'تم تحديث بيانات العميل.'), { type: 'success' });
        closeModal();
      });
    },
  });
}

export function openCancelModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  const rejecting = order.status === 'new';
  const { close } = openModal({
    title: rejecting ? tt(`Reject ${order.number}?`, `رفض ${order.number}؟`) : tt(`Cancel ${order.number}?`, `إلغاء ${order.number}؟`),
    subtitle: tt('This cannot be undone. A reason is required and the customer will see it.', 'لا يمكن التراجع. السبب مطلوب وسيظهر للعميل.'),
    size: 'sm',
    iconName: 'alert',
    body: `
      <form class="stack-form" data-cancel-form>
        <label class="field">
          <span>${rejecting ? tt('Rejection reason', 'سبب الرفض') : tt('Cancellation reason', 'سبب الإلغاء')}</span>
          <select class="input" name="preset">
            <option value="Customer asked to cancel">${tt('Customer asked to cancel', 'العميل طلب الإلغاء')}</option>
            <option value="Item unavailable">${tt('Item unavailable', 'صنف غير متاح')}</option>
            <option value="Delivery area not covered">${tt('Delivery area not covered', 'منطقة التوصيل غير مغطاة')}</option>
            <option value="Duplicate order">${tt('Duplicate order', 'طلب مكرر')}</option>
            <option value="Other">${tt('Other', 'أخرى')}</option>
          </select>
        </label>
        <label class="field">
          <span>${tt('Details', 'تفاصيل')} <small>(${tt('optional', 'اختياري')})</small></span>
          <textarea class="input" name="details" rows="3" maxlength="240" placeholder="${tt('Add context for the team and the audit log', 'أضف سياقًا للفريق وسجل النشاط')}"></textarea>
        </label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-cancel-close>${tt('Keep order', 'الاحتفاظ بالطلب')}</button>
          <button type="submit" class="btn btn--danger">${icon('x', 15)} ${rejecting ? tt('Reject order', 'رفض الطلب') : tt('Cancel order', 'إلغاء الطلب')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-cancel-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-cancel-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(event.target);
        const preset = String(data.get('preset') || '');
        const presetAr = {
          'Customer asked to cancel': 'العميل طلب الإلغاء',
          'Item unavailable': 'صنف غير متاح',
          'Delivery area not covered': 'منطقة التوصيل غير مغطاة',
          'Duplicate order': 'طلب مكرر',
          Other: 'أخرى',
        }[preset] || preset;
        const details = String(data.get('details') || '').trim();
        const reason = `${preset}${details ? ` — ${details}` : ''}`;
        const reasonAr = `${presetAr}${details ? ` — ${details}` : ''}`;
        const result = cancelOrder(orderId, reason, { rejected: rejecting, reasonAr });
        if (!result.ok) {
          toast(result.message, { type: 'error' });
          return;
        }
        toast(tt(`${order.number} ${rejecting ? 'rejected' : 'cancelled'}.`, `${order.number} ${rejecting ? 'تم رفضه' : 'تم إلغاؤه'}.`), { type: 'info' });
        closeModal();
      });
    },
  });
  return close;
}

export function openRequestCancelModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  openModal({
    title: tt(`Request cancellation · ${order.number}`, `طلب إلغاء · ${order.number}`),
    subtitle: tt('The manager will review this request. The order stays active until then.', 'سيراجع المدير هذا الطلب. يظل الطلب نشطًا حتى ذلك الحين.'),
    size: 'sm',
    iconName: 'alert',
    body: `
      <form class="stack-form" data-request-cancel-form>
        <label class="field">
          <span>${tt('Reason for the manager', 'السبب للمدير')}</span>
          <textarea class="input" name="reason" rows="3" maxlength="240" required placeholder="${tt('e.g. customer changed their mind, duplicate ticket', 'مثال: العميل غير رأيه، تذكرة مكررة')}"></textarea>
        </label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>${tt('Back', 'رجوع')}</button>
          <button type="submit" class="btn btn--danger">${icon('send', 15)} ${tt('Send request', 'إرسال الطلب')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-request-cancel-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const reason = String(new FormData(event.target).get('reason') || '');
        const result = requestCancellation(orderId, reason);
        if (!result.ok) {
          toast(result.message, { type: 'error' });
          return;
        }
        toast(tt('Cancellation requested for manager review.', 'تم إرسال طلب الإلغاء لمراجعة المدير.'), { type: 'success' });
        closeModal();
      });
    },
  });
}

export function openPaidModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  openModal({
    title: tt(`Record payment · ${order.number}`, `تسجيل الدفع · ${order.number}`),
    subtitle: `${money(order.total)} ${tt('due', 'مطلوبة')}`,
    size: 'sm',
    iconName: 'cash',
    body: `
      <form class="stack-form" data-paid-form>
        <label class="field">
          <span>${tt('Payment method', 'طريقة الدفع')}</span>
          <select class="input" name="method">
            <option value="cash">${tt('Cash', 'كاش')}</option>
            <option value="card">${tt('Card terminal', 'ماكينة البطاقات')}</option>
            <option value="online">${tt('Paymob online', 'دفع أونلاين Paymob')}</option>
          </select>
        </label>
        <p class="form-hint">${icon('info', 14)} ${tt('This records the payment against the order and the active cashier shift.', 'يسجل الدفع على الطلب والوردية المفتوحة.')}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
          <button type="submit" class="btn btn--primary">${icon('check', 15)} ${tt('Mark as paid', 'تأكيد الدفع')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-paid-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const method = new FormData(event.target).get('method');
        const result = markOrderPaid(orderId, String(method));
        if (!result.ok) toast(result.message, { type: 'error' });
        else toast(tt(`${order.number} marked paid.`, `تم تأكيد دفع ${order.number}.`), { type: 'success' });
        closeModal();
      });
    },
  });
}

export function openCancelPaymentModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  confirmDialog({
    title: tt(`Cancel the online payment for ${order.number}?`, `إلغاء الدفع الأونلاين لـ ${order.number}؟`),
    message: tt('The payment will be recorded as cancelled. The order stays open so the customer can retry or pay another way.', 'سيُسجل الدفع كملغي. يبقى الطلب مفتوحًا حتى يتمكن العميل من إعادة المحاولة أو الدفع بطريقة أخرى.'),
    confirmLabel: tt('Cancel payment', 'إلغاء الدفع'),
    danger: true,
  }).then((ok) => {
    if (!ok) return;
    const result = setPaymentStatus(orderId, 'cancelled', { note: tt('Online payment cancelled by staff', 'ألغي الدفع الأونلاين بواسطة الموظف') });
    if (!result.ok) toast(result.message, { type: 'error' });
    else toast(tt(`${order.number} payment cancelled.`, `تم إلغاء دفع ${order.number}.`), { type: 'info' });
  });
}

export function openRefundModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  openModal({
    title: tt(`Refund ${order.number}?`, `استرداد ${order.number}؟`),
    subtitle: tt(`${money(order.total)} will be recorded as refunded.`, `سيتم تسجيل ${money(order.total)} كمستردة.`),
    size: 'sm',
    iconName: 'refresh',
    body: `
      <form class="stack-form" data-refund-form>
        ${order.payment.method === 'online' ? `
          <label class="field">
            <span>${tt('Refund route', 'مسار الاسترداد')}</span>
            <select class="input" name="channel">
              <option value="paymob">${tt('Refund through Paymob (demo)', 'استرداد عبر Paymob (تجريبي)')}</option>
              <option value="manual">${tt('Record as refunded only', 'تسجيل الاسترداد فقط')}</option>
            </select>
            <small>${tt('Paymob refunds depend on the restaurant account and provider support.', 'استرداد Paymob يعتمد على حساب المطعم ودعم المزود.')}</small>
          </label>
        ` : `<input type="hidden" name="channel" value="manual">`}
        <label class="field">
          <span>${tt('Refund note', 'ملاحظة الاسترداد')}</span>
          <textarea class="input" name="note" rows="3" maxlength="240" placeholder="${tt('e.g. customer complaint, duplicate payment', 'مثال: شكوى عميل، دفع مكرر')}"></textarea>
        </label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>${tt('Keep payment', 'الاحتفاظ بالدفع')}</button>
          <button type="submit" class="btn btn--danger">${icon('refresh', 15)} ${tt('Record refund', 'تسجيل الاسترداد')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-refund-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(event.target);
        const note = String(data.get('note') || '');
        const result = refundOrder(orderId, note, { channel: String(data.get('channel') || 'manual') });
        if (!result.ok) toast(result.message, { type: 'error' });
        else toast(tt(`${order.number} marked refunded.`, `تم تسجيل استرداد ${order.number}.`), { type: 'success' });
        closeModal();
      });
    },
  });
}
