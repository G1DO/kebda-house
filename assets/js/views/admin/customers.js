import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { customerDirectory, getOrders, currentStaff, subscribe } from '../../store.js';
import { esc, money, num, fmtPhone, fmtDateTime, timeAgo, initials, normPhone, sum } from '../../utils.js';
import { openPanel, openModal, statusBadge, emptyState, whatsappLink } from '../../ui.js';
import { openOrderDrawer } from './orders.js';

export function renderAdminCustomers(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  let search = '';

  root.innerHTML = adminShell({
    active: 'customers',
    title: 'Customers',
    subtitle: 'Guest profiles built from order history',
    content: `
      <div class="kpi-grid" data-customer-kpis></div>
      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>Customer directory</h2><p>Recognised by phone number — no account needed.</p></div>
          <label class="search-field search-field--sm">
            ${icon('search', 16)}
            <input type="search" placeholder="Name or phone…" data-customer-search>
          </label>
        </div>
        <div class="table-wrap">
          <table class="table table--customers">
            <thead><tr><th>Customer</th><th>Area</th><th>Orders</th><th>Spend</th><th>Last order</th><th></th></tr></thead>
            <tbody data-customers-body></tbody>
          </table>
        </div>
        <div data-customers-empty></div>
      </section>
      <p class="table-note">${icon('info', 14)} Customer records are generated automatically from website and POS orders. Phone numbers are the unique identifier.</p>
    `,
  });

  const kpis = root.querySelector('[data-customer-kpis]');
  const body = root.querySelector('[data-customers-body]');
  const empty = root.querySelector('[data-customers-empty]');
  const searchInput = root.querySelector('[data-customer-search]');

  const paint = () => {
    const customers = customerDirectory();
    const repeat = customers.filter((c) => c.orders > 1).length;
    const totalSpend = sum(customers, (c) => c.spend);
    const activeThisMonth = customers.filter((c) => timeAgo(c.lastOrderAt) !== '—' && new Date(c.lastOrderAt) >= new Date(Date.now() - 30 * 86400000)).length;
    kpis.innerHTML = `
      <article class="kpi-card kpi-card--brick"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('users', 19)}</span></div><span class="kpi-card__label">Known customers</span><strong class="kpi-card__value">${num(customers.length)}</strong><span class="kpi-card__meta">by phone number</span></article>
      <article class="kpi-card kpi-card--amber"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('refresh', 19)}</span></div><span class="kpi-card__label">Repeat customers</span><strong class="kpi-card__value">${num(repeat)}</strong><span class="kpi-card__meta">${customers.length ? Math.round((repeat / customers.length) * 100) : 0}% of the directory</span></article>
      <article class="kpi-card kpi-card--olive"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('wallet', 19)}</span></div><span class="kpi-card__label">Lifetime spend tracked</span><strong class="kpi-card__value">${money(totalSpend)}</strong><span class="kpi-card__meta">across all guest orders</span></article>
      <article class="kpi-card kpi-card--slate"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('clock', 19)}</span></div><span class="kpi-card__label">Ordered in last 30 days</span><strong class="kpi-card__value">${num(activeThisMonth)}</strong><span class="kpi-card__meta">returning or new</span></article>
    `;

    const filtered = customers.filter((customer) => {
      if (!search) return true;
      const haystack = `${customer.name} ${customer.phone} ${fmtPhone(customer.phone)} ${customer.area}`.toLowerCase();
      return haystack.includes(search.toLowerCase());
    });
    body.innerHTML = filtered.map((customer) => `
      <tr class="row-clickable" data-customer-open="${esc(customer.phone)}" tabindex="0" role="button" aria-label="Open customer ${esc(customer.name)}">
        <td>
          <div class="customer-cell">
            <span class="avatar">${esc(initials(customer.name))}</span>
            <div><strong>${esc(customer.name)}</strong><small>${esc(fmtPhone(customer.phone))}</small></div>
          </div>
        </td>
        <td>${esc(customer.area || '—')}</td>
        <td><strong>${customer.orders}</strong>${customer.cancelled ? `<small>${customer.cancelled} cancelled</small>` : ''}</td>
        <td><strong>${money(customer.spend)}</strong></td>
        <td>${esc(timeAgo(customer.lastOrderAt))}</td>
        <td class="row-chevron">${icon('chevronRight', 16)}</td>
      </tr>
    `).join('');
    empty.innerHTML = filtered.length ? '' : emptyState({
      iconName: 'users',
      title: 'No customers found',
      text: 'Try a different name or phone number.',
    });
  };

  paint();
  searchInput.addEventListener('input', () => {
    search = searchInput.value;
    paint();
  });

  const clickHandler = (event) => {
    const row = event.target.closest('[data-customer-open]');
    if (row) openCustomerDrawer(row.dataset.customerOpen);
  };
  root.addEventListener('click', clickHandler);
  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'order.created', 'order.status', 'order.cancelled', 'demo.reset'].includes(meta.type)) paint();
  });

  return () => {
    unsubscribe();
    root.removeEventListener('click', clickHandler);
  };
}

function openCustomerDrawer(phone) {
  const orders = getOrders().filter((o) => o.customer.phone === phone).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  if (!orders.length) return;
  const customer = orders[0].customer;
  const spend = sum(orders.filter((o) => o.status !== 'cancelled'), (o) => o.total);
  const panel = openPanel({
    title: customer.name || 'Customer',
    iconName: 'users',
    width: 'md',
    body: `
      <div class="customer-drawer">
        <div class="customer-drawer__head">
          <span class="avatar avatar--lg">${esc(initials(customer.name || 'Guest'))}</span>
          <div>
            <h3>${esc(customer.name || 'Guest')}</h3>
            <p>${esc(fmtPhone(phone))} · ${esc(customer.area || 'No saved area')}</p>
          </div>
        </div>
        <div class="customer-drawer__actions">
          <a class="btn btn--ghost btn--sm" href="tel:${esc(phone)}">${icon('phone', 14)} Call</a>
          <a class="btn btn--ghost btn--sm" href="${whatsappLink(phone, `Hi ${customer.name || ''}, this is Kebda House.`)}" target="_blank" rel="noreferrer">${icon('message', 14)} WhatsApp</a>
        </div>
        <div class="customer-drawer__stats">
          <div><span>Orders</span><strong>${orders.length}</strong></div>
          <div><span>Lifetime spend</span><strong>${money(spend)}</strong></div>
          <div><span>Last order</span><strong>${esc(timeAgo(orders[0].createdAt))}</strong></div>
        </div>
        ${customer.address ? `<div class="customer-drawer__address">${icon('pin', 15)} ${esc(customer.address)}</div>` : ''}
        <h4 class="customer-drawer__sub">Order history</h4>
        <ul class="customer-orders">
          ${orders.map((order) => `
            <li>
              <button type="button" class="customer-order" data-customer-order="${esc(order.id)}">
                <span class="customer-order__ref"><strong>${esc(order.number)}</strong><span>${esc(fmtDateTime(order.createdAt))}</span></span>
                <span class="customer-order__mid">${statusBadge(order.status)}<small>${esc(order.type)} · ${esc(order.source)}</small></span>
                <strong>${money(order.total)}</strong>
                ${icon('chevronRight', 14)}
              </button>
            </li>
          `).join('')}
        </ul>
      </div>
    `,
    onMount(overlay) {
      overlay.addEventListener('click', (event) => {
        const orderBtn = event.target.closest('[data-customer-order]');
        if (orderBtn) openOrderDrawer(orderBtn.dataset.customerOrder);
      });
    },
  });
  return panel;
}
