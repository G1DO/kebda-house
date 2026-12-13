import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { customerDirectory, getOrders, currentStaff, subscribe } from '../../store.js';
import { ORDER_TYPES } from '../../data.js';
import { esc, money, num, fmtPhone, fmtDateTime, timeAgo, initials, normPhone, sum } from '../../utils.js';
import { openPanel, openModal, statusBadge, emptyState, whatsappLink } from '../../ui.js';
import { openOrderDrawer } from './orders.js';
import { tt, pickText, labelOf, areaText, customerNameText, customerAddressText } from '../../i18n.js';

export function renderAdminCustomers(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  let search = '';

  root.innerHTML = adminShell({
    active: 'customers',
    title: tt('Customers', 'العملاء'),
    subtitle: tt('Guest profiles built from order history', 'ملفات الضيوف مبنية من سجل الطلبات'),
    content: `
      <div class="kpi-grid" data-customer-kpis></div>
      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>${tt('Customer directory', 'دليل العملاء')}</h2><p>${tt('Recognised by phone number — no account needed.', 'يُعرف برقم الهاتف — بدون حساب.')}</p></div>
          <label class="search-field search-field--sm">
            ${icon('search', 16)}
            <input type="search" placeholder="${tt('Name or phone…', 'الاسم أو الهاتف…')}" data-customer-search>
          </label>
        </div>
        <div class="table-wrap">
          <table class="table table--customers">
            <thead><tr><th>${tt('Customer', 'العميل')}</th><th>${tt('Area', 'المنطقة')}</th><th>${tt('Orders', 'الطلبات')}</th><th>${tt('Spend', 'الإنفاق')}</th><th>${tt('Last order', 'آخر طلب')}</th><th></th></tr></thead>
            <tbody data-customers-body></tbody>
          </table>
        </div>
        <div data-customers-empty></div>
      </section>
      <p class="table-note">${icon('info', 14)} ${tt('Customer records are generated automatically from website and POS orders. Phone numbers are the unique identifier.', 'سجلات العملاء تُنشأ تلقائيًا من طلبات الموقع والكاشير. رقم الهاتف هو المعرف الفريد.')}</p>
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
      <article class="kpi-card kpi-card--brick"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('users', 19)}</span></div><span class="kpi-card__label">${tt('Known customers', 'العملاء المعروفون')}</span><strong class="kpi-card__value">${num(customers.length)}</strong><span class="kpi-card__meta">${tt('by phone number', 'برقم الهاتف')}</span></article>
      <article class="kpi-card kpi-card--amber"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('refresh', 19)}</span></div><span class="kpi-card__label">${tt('Repeat customers', 'العملاء المتكررون')}</span><strong class="kpi-card__value">${num(repeat)}</strong><span class="kpi-card__meta">${tt(`${customers.length ? Math.round((repeat / customers.length) * 100) : 0}% of the directory`, `${customers.length ? Math.round((repeat / customers.length) * 100) : 0}% من الدليل`)}</span></article>
      <article class="kpi-card kpi-card--olive"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('wallet', 19)}</span></div><span class="kpi-card__label">${tt('Lifetime spend tracked', 'إجمالي الإنفاق المتتبع')}</span><strong class="kpi-card__value">${money(totalSpend)}</strong><span class="kpi-card__meta">${tt('across all guest orders', 'عبر كل طلبات الضيوف')}</span></article>
      <article class="kpi-card kpi-card--slate"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('clock', 19)}</span></div><span class="kpi-card__label">${tt('Ordered in last 30 days', 'طلبوا في آخر 30 يومًا')}</span><strong class="kpi-card__value">${num(activeThisMonth)}</strong><span class="kpi-card__meta">${tt('returning or new', 'عائدون أو جدد')}</span></article>
    `;

    const filtered = customers.filter((customer) => {
      if (!search) return true;
      const haystack = `${customer.name} ${customer.nameAr || ''} ${customer.phone} ${fmtPhone(customer.phone)} ${customer.area} ${customer.areaAr || ''}`.toLowerCase();
      return haystack.includes(search.toLowerCase());
    });
    body.innerHTML = filtered.map((customer) => `
      <tr class="row-clickable" data-customer-open="${esc(customer.phone)}" tabindex="0" role="button" aria-label="${tt('Open customer', 'فتح العميل')} ${esc(pickText(customer, 'name'))}">
        <td>
          <div class="customer-cell">
            <span class="avatar">${esc(initials(pickText(customer, 'name')))}</span>
            <div><strong>${esc(pickText(customer, 'name'))}</strong><small>${esc(fmtPhone(customer.phone))}</small></div>
          </div>
        </td>
        <td>${esc(pickText(customer, 'area') || '—')}</td>
        <td><strong>${customer.orders}</strong>${customer.cancelled ? `<small>${tt(`${customer.cancelled} cancelled`, `${customer.cancelled} ملغي`)}</small>` : ''}</td>
        <td><strong>${money(customer.spend)}</strong></td>
        <td>${esc(timeAgo(customer.lastOrderAt))}</td>
        <td class="row-chevron">${icon('chevronRight', 16)}</td>
      </tr>
    `).join('');
    empty.innerHTML = filtered.length ? '' : emptyState({
      iconName: 'users',
      title: tt('No customers found', 'لا عملاء مطابقون'),
      text: tt('Try a different name or phone number.', 'جرب اسمًا أو رقم هاتف آخر.'),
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
    title: pickText(customer, 'name') || tt('Customer', 'عميل'),
    iconName: 'users',
    width: 'md',
    body: `
      <div class="customer-drawer">
        <div class="customer-drawer__head">
          <span class="avatar avatar--lg">${esc(initials(pickText(customer, 'name') || 'Guest'))}</span>
          <div>
            <h3>${esc(pickText(customer, 'name') || tt('Guest', 'ضيف'))}</h3>
            <p>${esc(fmtPhone(phone))} · ${esc(pickText(customer, 'area') || tt('No saved area', 'لا منطقة محفوظة'))}</p>
          </div>
        </div>
        <div class="customer-drawer__actions">
          <a class="btn btn--ghost btn--sm" href="tel:${esc(phone)}">${icon('phone', 14)} ${tt('Call', 'اتصال')}</a>
          <a class="btn btn--ghost btn--sm" href="${whatsappLink(phone, tt(`Hi ${customer.name || ''}, this is Kebda House.`, `أهلاً ${customer.nameAr || customer.name || ''}، معك بيت الكبدة.`))}" target="_blank" rel="noreferrer">${icon('message', 14)} WhatsApp</a>
        </div>
        <div class="customer-drawer__stats">
          <div><span>${tt('Orders', 'الطلبات')}</span><strong>${orders.length}</strong></div>
          <div><span>${tt('Lifetime spend', 'إجمالي الإنفاق')}</span><strong>${money(spend)}</strong></div>
          <div><span>${tt('Last order', 'آخر طلب')}</span><strong>${esc(timeAgo(orders[0].createdAt))}</strong></div>
        </div>
        ${customer.address ? `<div class="customer-drawer__address">${icon('pin', 15)} ${esc(pickText(customer, 'address'))}</div>` : ''}
        <h4 class="customer-drawer__sub">${tt('Order history', 'سجل الطلبات')}</h4>
        <ul class="customer-orders">
          ${orders.map((order) => `
            <li>
              <button type="button" class="customer-order" data-customer-order="${esc(order.id)}">
                <span class="customer-order__ref"><strong>${esc(order.number)}</strong><span>${esc(fmtDateTime(order.createdAt))}</span></span>
                <span class="customer-order__mid">${statusBadge(order.status, { rejected: order.rejected })}<small>${esc(labelOf(ORDER_TYPES[order.type], order.type))}</small></span>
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
