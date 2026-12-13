import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { getAudit, subscribe, getState } from '../../store.js';
import { esc, fmtDateTime, timeAgo, num, isToday } from '../../utils.js';
import { emptyState } from '../../ui.js';
import { tt, labelOf, pickText, isArabic } from '../../i18n.js';
import { ROLE_META } from '../../data.js';

const ACTION_META = {
  'order.created': { label: 'Order created', labelAr: 'تم إنشاء طلب', icon: 'receipt', tone: 'red' },
  'order.status': { label: 'Order status changed', labelAr: 'تغيرت حالة الطلب', icon: 'refresh', tone: 'amber' },
  'order.ready': { label: 'Order marked ready', labelAr: 'تم تحديد الطلب كجاهز', icon: 'checkCircle', tone: 'green' },
  'order.preferred_time': { label: 'Preferred time updated', labelAr: 'تم تحديث الوقت المطلوب', icon: 'clock', tone: 'amber' },
  'order.customer_updated': { label: 'Customer details corrected', labelAr: 'تم تصحيح بيانات العميل', icon: 'edit', tone: 'blue' },
  'order.cancelled': { label: 'Order cancelled', labelAr: 'تم إلغاء طلب', icon: 'x', tone: 'slate' },
  'order.rejected': { label: 'Order rejected', labelAr: 'تم رفض طلب', icon: 'x', tone: 'red' },
  'order.cancel_requested': { label: 'Cancellation requested', labelAr: 'طلب إلغاء', icon: 'alert', tone: 'amber' },
  'order.payment': { label: 'Payment recorded', labelAr: 'تم تسجيل دفع', icon: 'cash', tone: 'green' },
  'order.payment_failed': { label: 'Payment failed', labelAr: 'فشل الدفع', icon: 'alert', tone: 'red' },
  'order.refunded': { label: 'Refund recorded', labelAr: 'تم تسجيل استرداد', icon: 'refresh', tone: 'violet' },
  'shift.opened': { label: 'Shift opened', labelAr: 'تم فتح وردية', icon: 'play', tone: 'green' },
  'shift.closed': { label: 'Shift closed', labelAr: 'تم إغلاق وردية', icon: 'lock', tone: 'blue' },
  'shift.movement': { label: 'Cash movement', labelAr: 'حركة نقدية', icon: 'wallet', tone: 'amber' },
  'product.created': { label: 'Product created', labelAr: 'تم إنشاء منتج', icon: 'plus', tone: 'green' },
  'product.updated': { label: 'Product updated', labelAr: 'تم تحديث منتج', icon: 'edit', tone: 'blue' },
  'product.price_changed': { label: 'Price changed', labelAr: 'تم تغيير السعر', icon: 'tag', tone: 'amber' },
  'category.created': { label: 'Category created', labelAr: 'تم إنشاء قسم', icon: 'book', tone: 'green' },
  'category.updated': { label: 'Category updated', labelAr: 'تم تحديث قسم', icon: 'edit', tone: 'blue' },
  'category.reordered': { label: 'Category reordered', labelAr: 'تم إعادة ترتيب قسم', icon: 'list', tone: 'slate' },
  'staff.created': { label: 'Staff account created', labelAr: 'تم إنشاء حساب موظف', icon: 'users', tone: 'green' },
  'staff.updated': { label: 'Staff account updated', labelAr: 'تم تحديث حساب موظف', icon: 'shield', tone: 'amber' },
  'settings.updated': { label: 'Settings updated', labelAr: 'تم تحديث الإعدادات', icon: 'settings', tone: 'blue' },
  'coupon.created': { label: 'Coupon created', labelAr: 'تم إنشاء كوبون', icon: 'tag', tone: 'green' },
  'coupon.updated': { label: 'Coupon updated', labelAr: 'تم تحديث كوبون', icon: 'tag', tone: 'amber' },
  'talabat.imported': { label: 'Talabat order imported', labelAr: 'تم استيراد طلب طلبات', icon: 'bike', tone: 'amber' },
  'auth.login': { label: 'Signed in', labelAr: 'تسجيل دخول', icon: 'logout', tone: 'blue' },
  'auth.logout': { label: 'Signed out', labelAr: 'تسجيل خروج', icon: 'logout', tone: 'slate' },
};

export function renderAdminActivity(root) {
  let filter = 'all';
  let search = '';

  root.innerHTML = adminShell({
    active: 'activity',
    title: tt('Activity log', 'سجل النشاط'),
    subtitle: tt('Who did what, and when', 'من فعل ماذا ومتى'),
    content: `
      <div class="kpi-grid" data-audit-kpis></div>
      <section class="card">
        <div class="card__head">
          <div><h2>${tt('Audit history', 'سجل التدقيق')}</h2><p>${tt('Important actions across orders, menu, staff and cash.', 'إجراءات مهمة على الطلبات والمنيو والموظفين والنقدية.')}</p></div>
          <div class="audit-filters">
            <label class="search-field search-field--sm">${icon('search', 16)}<input type="search" placeholder="${tt('Search log…', 'ابحث في السجل…')}" data-audit-search></label>
            <select class="input input--sm" data-audit-filter>
              <option value="all">${tt('All events', 'كل الأحداث')}</option>
              <option value="orders">${tt('Orders', 'الطلبات')}</option>
              <option value="menu">${tt('Menu', 'المنيو')}</option>
              <option value="staff">${tt('Staff', 'الموظفون')}</option>
              <option value="shifts">${tt('Shifts & cash', 'الورديات والنقدية')}</option>
              <option value="settings">${tt('Settings', 'الإعدادات')}</option>
              <option value="auth">${tt('Sign-ins', 'الدخول')}</option>
            </select>
          </div>
        </div>
        <div data-audit-list></div>
      </section>
      <p class="table-note">${icon('info', 14)} ${tt('The log is append-only in this prototype, capped at 250 entries. Production would store this server-side.', 'السجل إضافي فقط في النموذج، بحد 250 إدخالًا. الإنتاج يخزنه على الخادم.')}</p>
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
      <article class="kpi-card kpi-card--brick"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('list', 19)}</span></div><span class="kpi-card__label">${tt('Events today', 'أحداث اليوم')}</span><strong class="kpi-card__value">${num(today.length)}</strong><span class="kpi-card__meta">${tt(`${entries.length} total retained`, `${entries.length} إجمالي محفوظ`)}</span></article>
      <article class="kpi-card kpi-card--amber"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('clipboard', 19)}</span></div><span class="kpi-card__label">${tt('Order events', 'أحداث الطلبات')}</span><strong class="kpi-card__value">${num(today.filter((e) => e.action.startsWith('order.')).length)}</strong><span class="kpi-card__meta">${tt('today', 'اليوم')}</span></article>
      <article class="kpi-card kpi-card--olive"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('lock', 19)}</span></div><span class="kpi-card__label">${tt('Sign-ins', 'تسجيلات الدخول')}</span><strong class="kpi-card__value">${num(today.filter((e) => e.action === 'auth.login').length)}</strong><span class="kpi-card__meta">${tt('today', 'اليوم')}</span></article>
      <article class="kpi-card kpi-card--slate"><div class="kpi-card__top"><span class="kpi-card__icon">${icon('shield', 19)}</span></div><span class="kpi-card__label">${tt('Sensitive actions', 'الإجراءات الحساسة')}</span><strong class="kpi-card__value">${num(today.filter((e) => ['order.cancelled', 'order.rejected', 'order.refunded', 'staff.updated', 'settings.updated'].includes(e.action)).length)}</strong><span class="kpi-card__meta">${tt('cancellations, refunds, settings', 'إلغاءات واستردادات وإعدادات')}</span></article>
    `;

    const filtered = entries.filter((entry) => {
      if (!matchCategory(entry)) return false;
      if (!search) return true;
      const meta = ACTION_META[entry.action] || { label: entry.action };
      return `${meta.label} ${meta.labelAr || ''} ${entry.actor} ${entry.details} ${entry.detailsAr || ''}`.toLowerCase().includes(search.toLowerCase());
    });
    list.innerHTML = filtered.length ? `
      <ol class="audit-list">
        ${filtered.map((entry) => {
          const meta = ACTION_META[entry.action] || { label: entry.action, icon: 'info', tone: 'slate' };
          const staffMember = getState().staff.find((s) => s.name === entry.actor);
          const actorName = entry.actor === 'System' ? tt('System', 'النظام') : (pickText(staffMember, 'name') || entry.actor);
          return `
            <li>
              <span class="audit-list__icon audit-list__icon--${meta.tone}">${icon(meta.icon, 16)}</span>
              <div class="audit-list__body">
                <div class="audit-list__top">
                  <strong>${esc(tt(meta.label, meta.labelAr || meta.label))}</strong>
                  <span>${esc(timeAgo(entry.at))}</span>
                </div>
                <p>${esc(isArabic() ? entry.detailsAr || entry.details : entry.details)}</p>
                <div class="audit-list__meta">
                  <span>${esc(actorName)}</span>
                  <span>${esc(entry.role === 'system' ? tt('System', 'النظام') : labelOf(ROLE_META[entry.role], entry.role || 'system'))}</span>
                  <span>${esc(fmtDateTime(entry.at))}</span>
                </div>
              </div>
            </li>
          `;
        }).join('')}
      </ol>
    ` : emptyState({
      iconName: 'list',
      title: tt('No matching log entries', 'لا إدخالات مطابقة'),
      text: tt('Try a different search or filter.', 'جرب بحثًا أو فلترًا آخر.'),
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
