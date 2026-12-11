import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { getAudit, subscribe } from '../../store.js';
import { esc, fmtDateTime, timeAgo, num, isToday } from '../../utils.js';
import { emptyState } from '../../ui.js';

const ACTION_META = {
  'order.created': { label: 'Order created', icon: 'receipt', tone: 'red' },
  'order.status': { label: 'Order status changed', icon: 'refresh', tone: 'amber' },
  'order.cancelled': { label: 'Order cancelled', icon: 'x', tone: 'slate' },
  'order.payment': { label: 'Payment recorded', icon: 'cash', tone: 'green' },
  'order.refunded': { label: 'Refund recorded', icon: 'refresh', tone: 'violet' },
  'shift.opened': { label: 'Shift opened', icon: 'play', tone: 'green' },
  'shift.closed': { label: 'Shift closed', icon: 'lock', tone: 'blue' },
  'shift.movement': { label: 'Cash movement', icon: 'wallet', tone: 'amber' },
  'product.created': { label: 'Product created', icon: 'plus', tone: 'green' },
  'product.updated': { label: 'Product updated', icon: 'edit', tone: 'blue' },
  'product.price_changed': { label: 'Price changed', icon: 'tag', tone: 'amber' },
  'category.created': { label: 'Category created', icon: 'book', tone: 'green' },
  'category.updated': { label: 'Category updated', icon: 'edit', tone: 'blue' },
  'category.reordered': { label: 'Category reordered', icon: 'list', tone: 'slate' },
  'staff.created': { label: 'Staff account created', icon: 'users', tone: 'green' },
  'staff.updated': { label: 'Staff account updated', icon: 'shield', tone: 'amber' },
  'settings.updated': { label: 'Settings updated', icon: 'settings', tone: 'blue' },
  'coupon.created': { label: 'Coupon created', icon: 'tag', tone: 'green' },
  'coupon.updated': { label: 'Coupon updated', icon: 'tag', tone: 'amber' },
  'auth.login': { label: 'Signed in', icon: 'logout', tone: 'blue' },
  'auth.logout': { label: 'Signed out', icon: 'logout', tone: 'slate' },
};

export function renderAdminActivity(root) {
  let filter = 'all';
  let search = '';

  root.innerHTML = adminShell({
    active: 'activity',
    title: 'Activity log',
    subtitle: 'Who did what, and when',
    content: `
      <div class="kpi-grid" data-audit-kpis></div>
      <section class="card">
        <div class="card__head">
          <div><h2>Audit history</h2><p>Important actions across orders, menu, staff and cash.</p></div>
          <div class="audit-filters">
            <label class="search-field search-field--sm">${icon('search', 16)}<input type="search" placeholder="Search log…" data-audit-search></label>
            <select class="input input--sm" data-audit-filter>
              <option value="all">All events</option>
              <option value="orders">Orders</option>
              <option value="menu">Menu</option>
              <option value="staff">Staff</option>
              <option value="shifts">Shifts & cash</option>
              <option value="settings">Settings</option>
              <option value="auth">Sign-ins</option>
            </select>
          </div>
        </div>
        <div data-audit-list></div>
      </section>
      <p class="table-note">${icon('info', 14)} The log is append-only in this prototype, capped at 250 entries. Production would store this server-side.</p>
    `,
  });

  const kpis = root.querySelector('[data-audit-kpis]');
  const list = root.querySelector('[data-audit-list]');
  const searchInput = root.querySelector('[data-audit-search]');
  const filterSelect = root.querySelector('[data-audit-filter]');

  const matchCategory = (entry) => {
    if (filter === 'all') return true;
    if (filter === 'orders') return entry.action.startsWith('order.');
    if (filter === 'menu') return entry.action.startsWith('product.') || entry.action.startsWith('category.') || entry.action.startsWith('coupon.');
    if (filter === 'staff') return entry.action.startsWith('staff.');
    if (filter === 'shifts') return entry.action.startsWith('shift.');
    if (filter === 'settings') return entry.action.startsWith('settings.');
    if (filter === 'auth') return entry.action.startsWith('auth.');
    return true;
  };

  const paint = () => {
    const entries = getAudit();
    const today = entries.filter((e) => isToday(e.at));
    kpis.innerHTML = `
      <article class="kpi-card kpi-card--brick"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('list', 19)}</span></div><span class="kpi-card__label">Events today</span><strong class="kpi-card__value">${num(today.length)}</strong><span class="kpi-card__meta">${entries.length} total retained</span></article>
      <article class="kpi-card kpi-card--amber"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('clipboard', 19)}</span></div><span class="kpi-card__label">Order events</span><strong class="kpi-card__value">${num(today.filter((e) => e.action.startsWith('order.')).length)}</strong><span class="kpi-card__meta">today</span></article>
      <article class="kpi-card kpi-card--olive"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('lock', 19)}</span></div><span class="kpi-card__label">Sign-ins</span><strong class="kpi-card__value">${num(today.filter((e) => e.action === 'auth.login').length)}</strong><span class="kpi-card__meta">today</span></article>
      <article class="kpi-card kpi-card--slate"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('shield', 19)}</span></div><span class="kpi-card__label">Sensitive actions</span><strong class="kpi-card__value">${num(today.filter((e) => ['order.cancelled', 'order.refunded', 'staff.updated', 'settings.updated'].includes(e.action)).length)}</strong><span class="kpi-card__meta">cancellations, refunds, settings</span></article>
    `;

    const filtered = entries.filter((entry) => {
      if (!matchCategory(entry)) return false;
      if (!search) return true;
      const meta = ACTION_META[entry.action] || { label: entry.action };
      return `${meta.label} ${entry.actor} ${entry.details}`.toLowerCase().includes(search.toLowerCase());
    });
    list.innerHTML = filtered.length ? `
      <ol class="audit-list">
        ${filtered.map((entry) => {
          const meta = ACTION_META[entry.action] || { label: entry.action, icon: 'info', tone: 'slate' };
          return `
            <li>
              <span class="audit-list__icon audit-list__icon--${meta.tone}">${icon(meta.icon, 16)}</span>
              <div class="audit-list__body">
                <div class="audit-list__top">
                  <strong>${esc(meta.label)}</strong>
                  <span>${esc(timeAgo(entry.at))}</span>
                </div>
                <p>${esc(entry.details)}</p>
                <div class="audit-list__meta">
                  <span>${esc(entry.actor)}</span>
                  <span>${esc(entry.role || 'system')}</span>
                  <span>${esc(fmtDateTime(entry.at))}</span>
                </div>
              </div>
            </li>
          `;
        }).join('')}
      </ol>
    ` : emptyState({
      iconName: 'list',
      title: 'No matching log entries',
      text: 'Try a different search or filter.',
    });
  };

  paint();
  searchInput.addEventListener('input', () => {
    search = searchInput.value;
    paint();
  });
  filterSelect.addEventListener('change', () => {
    filter = filterSelect.value;
    paint();
  });
  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'demo.reset'].includes(meta.type)) paint();
  });

  return () => unsubscribe();
}
