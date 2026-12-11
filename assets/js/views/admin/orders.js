import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getOrders, getOrder, subscribe, setOrderStatus, cancelOrder, markOrderPaid, refundOrder, currentStaff, getState, updateOrderCustomer,
} from '../../store.js';
import { STATUS, can } from '../../data.js';
import {
  esc, money, fmtTime, fmtDateTime, fmtWaiting, fmtPhone, timeAgo, isToday, addDays, startOfDay, sum, minutesSince,
} from '../../utils.js';
import {
  statusBadge, paymentBadge, sourceBadge, openPanel, openModal, toast, confirmDialog, printReceipt, optionsSummary, emptyState,
} from '../../ui.js';
import { nextAction, paymentMethodLabel } from './common.js';

const STATUS_FILTERS = [
  { key: 'all', label: 'All orders' },
  { key: 'open', label: 'Open' },
  { key: 'new', label: 'New' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'out_for_delivery', label: 'Out for delivery' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function renderAdminOrders(root, { query = {} } = {}) {
  const staff = currentStaff();
  const role = staff?.role || 'owner';
  const filters = {
    status: query.status && STATUS_FILTERS.some((s) => s.key === query.status) ? query.status : 'all',
    source: 'all',
    type: 'all',
    range: '7d',
    search: '',
  };

  root.innerHTML = adminShell({
    active: 'orders',
    title: 'Orders',
    subtitle: 'One queue for website and POS',
    actions: can(role, 'pos') ? `<a href="#/pos" class="btn btn--primary btn--sm">${icon('plus', 15)} New POS sale</a>` : '',
    content: `
      <section class="orders-toolbar card">
        <div class="orders-toolbar__row">
          <div class="chip-row chip-row--scroll" data-status-chips>
            ${STATUS_FILTERS.map((filter) => {
              const count = filterCount(filter.key);
              return `<button type="button" class="chip ${filters.status === filter.key ? 'is-active' : ''}" data-status="${filter.key}">${esc(filter.label)}${count !== null ? ` <span>${count}</span>` : ''}</button>`;
            }).join('')}
          </div>
          <label class="search-field search-field--sm">
            ${icon('search', 16)}
            <input type="search" placeholder="Order number, name or phone…" data-order-search aria-label="Search orders">
          </label>
        </div>
        <div class="orders-toolbar__row orders-toolbar__row--sub">
          <div class="filter-group">
            <label class="filter-select"><span>Source</span>
              <select class="input input--sm" data-source-filter>
                <option value="all">All sources</option>
                <option value="website">Website</option>
                <option value="pos">POS</option>
              </select>
            </label>
            <label class="filter-select"><span>Type</span>
              <select class="input input--sm" data-type-filter>
                <option value="all">All types</option>
                <option value="delivery">Delivery</option>
                <option value="pickup">Pickup</option>
                <option value="dine-in">Dine-in</option>
                <option value="takeaway">Takeaway</option>
              </select>
            </label>
            <label class="filter-select"><span>Period</span>
              <select class="input input--sm" data-range-filter>
                <option value="today">Today</option>
                <option value="7d" selected>Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="all">All time</option>
              </select>
            </label>
          </div>
          <span class="orders-count" data-orders-count></span>
        </div>
      </section>
      <section class="card card--flush">
        <div class="table-wrap">
          <table class="table table--orders table--roomy">
            <thead>
              <tr><th>Order</th><th>Customer</th><th>Channel</th><th>Type</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr>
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
    countEl.textContent = `${filtered.length} of ${allCount} orders`;
    body.innerHTML = filtered.map((order) => {
      const late = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery'].includes(order.status) && minutesSince(order.createdAt) >= 15;
      return `
      <tr class="row-clickable order-row ${order.status === 'new' ? 'order-row--new' : ''} ${late ? 'order-row--late' : ''}" data-order-open="${esc(order.id)}" tabindex="0" role="button" aria-label="Open order ${esc(order.number)}">
        <td>
          <div class="order-ref">
            <span class="order-ref__number">${esc(order.number)}</span>
            <span class="order-ref__meta ${late ? 'is-late' : ''}">${esc(fmtTime(order.createdAt))} · ${esc(fmtWaiting(order.createdAt))}</span>
          </div>
        </td>
        <td>
          <div class="customer-cell">
            <span class="avatar avatar--sm">${esc((order.customer.name || 'G').split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span>
            <div><strong>${esc(order.customer.name || 'Guest')}</strong><small>${esc(fmtPhone(order.customer.phone) || '—')}</small></div>
          </div>
        </td>
        <td>${sourceBadge(order.source)}</td>
        <td><span class="type-cell">${icon({ delivery: 'bike', pickup: 'bag', 'dine-in': 'utensils', takeaway: 'package' }[order.type] || 'bag', 14)} ${esc(order.type)}</span></td>
        <td><strong class="money-cell">${money(order.total)}</strong>${order.discount ? `<small class="discount-note">−${money(order.discount.amount)}</small>` : ''}</td>
        <td>${paymentBadge(order.payment.status)}<small class="payment-method">${esc(paymentMethodLabel(order.payment.method))}</small></td>
        <td>${statusBadge(order.status)}</td>
        <td class="row-chevron">${icon('chevronRight', 16)}</td>
      </tr>
    `;
    }).join('');
    if (!filtered.length) {
      empty.innerHTML = emptyState({
        iconName: 'clipboard',
        title: 'No orders match these filters',
        text: 'Try a different status, period or search term.',
        action: '<button type="button" class="btn btn--ghost" data-clear-order-filters>Clear filters</button>',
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

  const rootClick = (event) => {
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
    if (['order.created', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'order.customer_updated', 'sync', 'demo.reset'].includes(meta.type)) {
      paint();
      refreshChips();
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
              <strong>${esc(meta?.label || stepKey)}</strong>
              ${entry ? `<span>${esc(fmtTime(entry.at))} · ${esc(entry.by || 'System')}${entry.reason ? ` — ${esc(entry.reason)}` : ''}</span>` : '<span class="muted">Pending</span>'}
            </div>
          </li>
        `;
      }).join('')}
    </ol>
  `;
}

function drawerBody(order, role) {
  const action = nextAction(order);
  const canManage = can(role, 'orders_manage');
  const canCancel = can(role, 'cancel');
  const canRefund = can(role, 'refunds');
  const canPay = can(role, 'payments');
  const status = STATUS[order.status];
  const shift = getState().shifts.find((s) => s.id === order.shiftId);
  return `
    <div class="order-detail">
      <div class="order-detail__status order-detail__status--${status?.tone || 'slate'}">
        <div>
          <span class="order-detail__eyebrow">${esc(order.number)}</span>
          <h3>${esc(status?.label || order.status)}</h3>
          <p>${sourceBadge(order.source)} placed ${esc(fmtDateTime(order.createdAt))}</p>
        </div>
        <div class="order-detail__timer">
          <span>${icon('clock', 14)} Waiting</span>
          <strong>${esc(fmtWaiting(order.createdAt))}</strong>
        </div>
      </div>

      ${action && canManage && order.status !== 'cancelled' ? `
        <div class="order-detail__actions">
          <button type="button" class="btn btn--primary" data-next-status="${esc(action.status)}">${icon(action.icon, 16)} ${esc(action.label)}</button>
          <button type="button" class="btn btn--ghost" data-print-order="${esc(order.id)}">${icon('printer', 16)} Print</button>
          ${canCancel ? `<button type="button" class="btn btn--danger-ghost" data-cancel-order>${icon('x', 15)} Cancel</button>` : ''}
        </div>
      ` : `
        <div class="order-detail__actions">
          <button type="button" class="btn btn--ghost" data-print-order="${esc(order.id)}">${icon('printer', 16)} Print receipt</button>
          ${canCancel && !['cancelled', 'completed'].includes(order.status) ? `<button type="button" class="btn btn--danger-ghost" data-cancel-order>${icon('x', 15)} Cancel order</button>` : ''}
        </div>
      `}

      <div class="order-detail__grid">
        <section class="detail-block">
          <h4>${icon('receipt', 15)} Order items</h4>
          <ul class="detail-items">
            ${order.items.map((item) => `
              <li>
                <span class="detail-items__art"><img src="assets/img/food/${esc(item.art || 'kebda')}.svg" alt=""></span>
                <span class="detail-items__qty">${item.qty}×</span>
                <div class="detail-items__copy">
                  <strong>${esc(item.name)}</strong>
                  ${item.options?.length ? `<span>${optionsSummary(item.options)}</span>` : ''}
                  ${item.notes ? `<span class="detail-items__note">“${esc(item.notes)}”</span>` : ''}
                </div>
                <span class="detail-items__price">${money(item.lineTotal)}</span>
              </li>
            `).join('')}
          </ul>
          <div class="detail-totals">
            <div><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
            ${order.discount ? `<div class="is-discount"><span>Discount · ${esc(order.discount.code)}</span><span>−${money(order.discount.amount)}</span></div>` : ''}
            ${order.deliveryFee ? `<div><span>Delivery</span><span>${money(order.deliveryFee)}</span></div>` : ''}
            ${order.tax ? `<div><span>Tax</span><span>${money(order.tax)}</span></div>` : ''}
            <div class="detail-totals__grand"><span>Total</span><span>${money(order.total)}</span></div>
          </div>
        </section>

        <section class="detail-block">
          <h4>${icon('user', 15)} Customer ${canManage && !['completed', 'cancelled'].includes(order.status) ? `<button type="button" class="link-btn link-btn--muted" data-edit-customer>${icon('edit', 12)} Edit</button>` : ''}</h4>
          <div class="detail-customer">
            <strong>${esc(order.customer.name || 'Guest')}</strong>
            <a href="tel:${esc(order.customer.phone)}">${icon('phone', 14)} ${esc(fmtPhone(order.customer.phone) || 'No phone')}</a>
            ${order.type === 'delivery' ? `<p>${esc(order.customer.address)}${order.customer.area ? `, ${esc(order.customer.area)}` : ''}</p>` : `<p>${esc(order.type)} — no delivery address</p>`}
            ${order.customer.notes ? `<p class="detail-customer__note">Note: ${esc(order.customer.notes)}</p>` : ''}
            ${order.preferredTime ? `<p class="detail-customer__meta">Preferred time: ${esc(order.preferredTime)}</p>` : ''}
          </div>
          <div class="detail-meta">
            <span>${icon({ delivery: 'bike', pickup: 'bag', 'dine-in': 'utensils', takeaway: 'package' }[order.type] || 'bag', 14)} ${esc(order.type)}</span>
            <span>${icon('wallet', 14)} ${esc(paymentMethodLabel(order.payment.method))}</span>
            ${shift ? `<span>${icon('cash', 14)} ${esc(shift.staffName)}'s shift</span>` : ''}
            <span>${icon('monitor', 14)} ${esc(order.createdBy || 'Website')}</span>
          </div>
        </section>
      </div>

      <section class="detail-block">
        <h4>${icon('clock', 15)} Status timeline</h4>
        ${timeline(order)}
      </section>

      <section class="detail-block detail-block--payment">
        <div class="detail-payment">
          <div>
            <h4>${icon('card', 15)} Payment</h4>
            <div class="detail-payment__row">
              ${paymentBadge(order.payment.status)}
              <span>${esc(paymentMethodLabel(order.payment.method))}${order.payment.reference ? ` · ${esc(order.payment.reference)}` : ''}</span>
            </div>
            ${order.payment.status === 'refunded' ? `<p class="detail-payment__note">Refunded ${esc(timeAgo(order.payment.refundedAt))}${order.payment.refundNote ? ` — ${esc(order.payment.refundNote)}` : ''}</p>` : ''}
          </div>
          <div class="detail-payment__actions">
            ${order.payment.status === 'pending' && canPay ? `<button type="button" class="btn btn--ghost btn--sm" data-mark-paid>${icon('check', 14)} Mark paid</button>` : ''}
            ${order.payment.status === 'paid' && canRefund ? `<button type="button" class="btn btn--ghost btn--sm" data-refund-order>${icon('refresh', 14)} Record refund</button>` : ''}
          </div>
        </div>
      </section>

      ${order.cancelReason ? `
        <div class="cancel-banner">${icon('alert', 16)} <span><strong>Cancelled:</strong> ${esc(order.cancelReason)}</span></div>
      ` : ''}
    </div>
  `;
}

export function openOrderDrawer(orderId) {
  const staff = currentStaff();
  const role = staff?.role || 'owner';
  const initial = getOrder(orderId);
  if (!initial) {
    toast('Order not found.', { type: 'error' });
    return;
  }
  let unsub = null;
  let closed = false;
  const panel = openPanel({
    title: `Order ${initial.number}`,
    iconName: 'clipboard',
    width: 'lg',
    body: drawerBody(initial, role),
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
        body.innerHTML = drawerBody(fresh, role);
        overlay.querySelector('.panel__head h2').textContent = `Order ${fresh.number}`;
      };
      unsub = subscribe((meta) => {
        if (!meta) return;
        if (['sync', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'order.customer_updated', 'demo.reset'].includes(meta.type)) repaint();
      });
      body.addEventListener('click', (event) => {
        const print = event.target.closest('[data-print-order]');
        if (print) {
          const order = getOrder(print.dataset.printOrder);
          if (order) printReceipt(order);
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
          else toast(`${order.number}: ${STATUS[nextBtn.dataset.nextStatus].label}`, { type: 'success' });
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
    title: `Edit customer · ${order.number}`,
    subtitle: 'Correct the name, phone or delivery details before the order goes out.',
    size: 'sm',
    iconName: 'edit',
    body: `
      <form class="stack-form" data-customer-edit-form>
        <label class="field"><span>Customer name</span><input class="input" name="name" value="${esc(order.customer.name)}" required></label>
        <label class="field"><span>Phone</span><input class="input" type="tel" name="phone" value="${esc(order.customer.phone)}" required></label>
        ${order.type === 'delivery' ? `
          <label class="field"><span>Delivery address</span><input class="input" name="address" value="${esc(order.customer.address)}" required></label>
          <label class="field"><span>Area</span>
            <select class="input" name="area">
              ${areas.map((a) => `<option value="${esc(a.name)}" ${order.customer.area === a.name ? 'selected' : ''}>${esc(a.name)} — ${money(a.fee)}</option>`).join('')}
            </select>
          </label>
        ` : ''}
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>Cancel</button>
          <button type="submit" class="btn btn--primary">Save details</button>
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
        toast('Customer details updated.', { type: 'success' });
        closeModal();
      });
    },
  });
}

export function openCancelModal(orderId) {  const order = getOrder(orderId);
  if (!order) return;
  const { close } = openModal({
    title: `Cancel ${order.number}?`,
    subtitle: 'This cannot be undone. A reason is required and the customer will see the cancellation.',
    size: 'sm',
    iconName: 'alert',
    body: `
      <form class="stack-form" data-cancel-form>
        <label class="field">
          <span>Cancellation reason</span>
          <select class="input" name="preset">
            <option>Customer asked to cancel</option>
            <option>Item unavailable</option>
            <option>Delivery area not covered</option>
            <option>Duplicate order</option>
            <option>Other</option>
          </select>
        </label>
        <label class="field">
          <span>Details <small>(optional)</small></span>
          <textarea class="input" name="details" rows="3" maxlength="240" placeholder="Add context for the team and the audit log"></textarea>
        </label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-cancel-close>Keep order</button>
          <button type="submit" class="btn btn--danger">${icon('x', 15)} Cancel order</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-cancel-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-cancel-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(event.target);
        const reason = `${data.get('preset')}${data.get('details') ? ` — ${data.get('details')}` : ''}`;
        const result = cancelOrder(orderId, reason);
        if (!result.ok) {
          toast(result.message, { type: 'error' });
          return;
        }
        toast(`${order.number} cancelled.`, { type: 'info' });
        closeModal();
      });
    },
  });
  return close;
}

export function openPaidModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  openModal({
    title: `Record payment · ${order.number}`,
    subtitle: `${money(order.total)} due`,
    size: 'sm',
    iconName: 'cash',
    body: `
      <form class="stack-form" data-paid-form>
        <label class="field">
          <span>Payment method</span>
          <select class="input" name="method">
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="online">Online</option>
          </select>
        </label>
        <p class="form-hint">${icon('info', 14)} This records the payment against the order and the active cashier shift.</p>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>Cancel</button>
          <button type="submit" class="btn btn--primary">${icon('check', 15)} Mark as paid</button>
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
        else toast(`${order.number} marked paid.`, { type: 'success' });
        closeModal();
      });
    },
  });
}

export function openRefundModal(orderId) {
  const order = getOrder(orderId);
  if (!order) return;
  openModal({
    title: `Refund ${order.number}?`,
    subtitle: `${money(order.total)} will be recorded as refunded.`,
    size: 'sm',
    iconName: 'refresh',
    body: `
      <form class="stack-form" data-refund-form>
        <label class="field">
          <span>Refund note</span>
          <textarea class="input" name="note" rows="3" maxlength="240" placeholder="e.g. customer complaint, duplicate payment"></textarea>
        </label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>Keep payment</button>
          <button type="submit" class="btn btn--danger">${icon('refresh', 15)} Record refund</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-refund-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const note = String(new FormData(event.target).get('note') || '');
        const result = refundOrder(orderId, note);
        if (!result.ok) toast(result.message, { type: 'error' });
        else toast(`${order.number} marked refunded.`, { type: 'success' });
        closeModal();
      });
    },
  });
}
