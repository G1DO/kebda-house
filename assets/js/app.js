import { route, startRouter, navigate, resolveRoute } from './router.js';
import { currentStaff, subscribe, logout, addErrorRecord, getRestaurant } from './store.js';
import { staffCan, ROLE_META } from './data.js';
import { icon } from './icons.js';
import { initLang, isArabic, toggleLang, tt, labelOf } from './i18n.js';
import { adminShell, customerHeader, customerFooter, lockedContent } from './layout.js';
import { closeAllOverlays, emptyState, toast } from './ui.js';
import { cartCount, openCartDrawer } from './cart.js';
import { renderHome, renderMenu, renderCheckout, renderTrack, renderConfirmation } from './views/customer.js';
import { renderLogin, areaAllowed } from './views/auth.js';
import { renderDemoRoles } from './views/demo.js';
import { renderAdminDashboard } from './views/admin/dashboard.js';
import { renderAdminOrders } from './views/admin/orders.js';
import { renderAdminMenu } from './views/admin/menu.js';
import { renderAdminOffers } from './views/admin/offers.js';
import { renderAdminStaff } from './views/admin/staff.js';
import { renderAdminShifts } from './views/admin/shifts.js';
import { renderAdminReports } from './views/admin/reports.js';
import { renderAdminCustomers } from './views/admin/customers.js';
import { renderAdminSettings } from './views/admin/settings.js';
import { renderAdminActivity } from './views/admin/activity.js';
import { renderPos } from './views/pos.js';
import { renderKds } from './views/kds.js';

const app = document.getElementById('app');
let cleanup = null;
let pendingScroll = null;

route('/', renderHome, { area: 'customer', title: 'Kebda House — Egyptian Street Kitchen', titleAr: 'بيت الكبدة — مطبخ الشارع المصري' });
route('/menu', renderMenu, { area: 'customer', title: 'Menu — Kebda House', titleAr: 'المنيو — بيت الكبدة' });
route('/checkout', renderCheckout, { area: 'customer', title: 'Checkout — Kebda House', titleAr: 'إتمام الطلب — بيت الكبدة' });
route('/track', renderTrack, { area: 'customer', title: 'Track your order — Kebda House', titleAr: 'تتبع طلبك — بيت الكبدة' });
route('/confirmation/:id', renderConfirmation, { area: 'customer', title: 'Order confirmed — Kebda House', titleAr: 'تم تأكيد الطلب — بيت الكبدة' });
route('/demo', renderDemoRoles, { area: 'customer', title: 'Demo roles & access — Kebda House', titleAr: 'أدوار العرض والمميزات — بيت الكبدة' });
route('/login', renderLogin, { title: 'Staff sign in — Kebda House', titleAr: 'دخول الموظفين — بيت الكبدة' });

route('/admin', renderAdminDashboard, { area: 'admin', cap: 'dashboard', active: 'dashboard', title: 'Overview — Kebda House Admin', titleAr: 'نظرة عامة — إدارة بيت الكبدة' });
route('/admin/orders', renderAdminOrders, { area: 'admin', cap: 'orders', active: 'orders', title: 'Orders — Kebda House Admin', titleAr: 'الطلبات — إدارة بيت الكبدة' });
route('/admin/menu', renderAdminMenu, { area: 'admin', cap: 'menu', active: 'menu', title: 'Menu — Kebda House Admin', titleAr: 'المنيو — إدارة بيت الكبدة' });
route('/admin/offers', renderAdminOffers, { area: 'admin', cap: 'menu', active: 'offers', title: 'Offers & coupons — Kebda House Admin', titleAr: 'العروض والكوبونات — إدارة بيت الكبدة' });
route('/admin/staff', renderAdminStaff, { area: 'admin', cap: 'staff_view', active: 'staff', title: 'Staff & roles — Kebda House Admin', titleAr: 'الموظفون والصلاحيات — إدارة بيت الكبدة' });
route('/admin/shifts', renderAdminShifts, { area: 'admin', cap: 'shifts', active: 'shifts', title: 'Shifts & cash — Kebda House Admin', titleAr: 'الورديات والنقدية — إدارة بيت الكبدة' });
route('/admin/reports', renderAdminReports, { area: 'admin', cap: 'reports', active: 'reports', title: 'Reports — Kebda House Admin', titleAr: 'التقارير — إدارة بيت الكبدة' });
route('/admin/customers', renderAdminCustomers, { area: 'admin', cap: 'customers', active: 'customers', title: 'Customers — Kebda House Admin', titleAr: 'العملاء — إدارة بيت الكبدة' });
route('/admin/settings', renderAdminSettings, { area: 'admin', cap: 'settings_view', active: 'settings', title: 'Settings — Kebda House Admin', titleAr: 'الإعدادات — إدارة بيت الكبدة' });
route('/admin/activity', renderAdminActivity, { area: 'admin', cap: 'reports', active: 'activity', title: 'Activity log — Kebda House Admin', titleAr: 'سجل النشاط — إدارة بيت الكبدة' });

route('/pos', renderPos, { area: 'pos', cap: 'pos', title: 'POS — Kebda House', titleAr: 'الكاشير — بيت الكبدة' });
route('/kds', renderKds, { area: 'kds', cap: 'kds', title: 'Kitchen Display — Kebda House', titleAr: 'شاشة المطبخ — بيت الكبدة' });

function defaultRouteFor(role) {
  if (role === 'kitchen') return '/kds';
  if (role === 'cashier') return '/pos';
  return '/admin';
}

function isProtectedPath(path) {
  return path.startsWith('/admin') || path.startsWith('/pos') || path.startsWith('/kds');
}

function renderNotFound() {
  const staff = currentStaff();
  document.body.className = 'area-customer';
  app.innerHTML = `
    ${customerHeader('')}
    <main id="main" class="simple-page">
      <div class="container container--narrow">
        ${emptyState({
          iconName: 'search',
          title: tt('This page is not on the menu', 'هذه الصفحة ليست على المنيو'),
          text: tt('The link may be old, or the page may have moved. Head back to the restaurant.', 'قد يكون الرابط قديمًا أو الصفحة انتقلت. ارجع للمطعم.'),
          action: `<div class="button-row"><a class="btn btn--primary" href="#/">${tt('Back to home', 'رجوع للرئيسية')}</a>${staff ? `<a class="btn btn--ghost" href="${defaultRouteFor(staff.role)}">${tt('Back to dashboard', 'رجوع للوحة التحكم')}</a>` : ''}</div>`,
        })}
      </div>
    </main>
    ${customerFooter()}
  `;
  document.title = tt('Page not found — Kebda House', 'الصفحة غير موجودة — بيت الكبدة');
}

function renderFatal(error) {
  console.error(error);
  document.body.className = 'area-customer';
  app.innerHTML = `
    <div class="fatal-page">
      <span class="fatal-page__icon">${icon('alert', 30)}</span>
      <h1>${tt('Something went wrong', 'حدث خطأ ما')}</h1>
      <p>${tt('The prototype hit an unexpected error. Reloading usually fixes it.', 'واجه النموذج خطأ غير متوقع. إعادة التحميل عادةً تحل المشكلة.')}</p>
      <pre>${String(error?.message || error)}</pre>
      <a href="#/" class="btn btn--primary">${tt('Reload home', 'إعادة تحميل الرئيسية')}</a>
    </div>
  `;
}

function renderLocked(resolved) {
  const staff = currentStaff();
  const meta = resolved.route.meta;
  document.body.className = 'area-admin';
  app.innerHTML = adminShell({
    active: meta.active || 'dashboard',
    title: tt('Restricted area', 'منطقة محظورة'),
    subtitle: tt('Your account does not have access', 'حسابك لا يملك صلاحية الوصول'),
    content: lockedContent({
      title: tt('This section is restricted', 'هذا القسم محظور'),
      message: tt(`Your ${labelOf(ROLE_META[staff?.role], staff?.role || 'staff')} account does not have permission to open this page. Ask an Admin with staff permission if you need access.`, `حساب ${labelOf(ROLE_META[staff?.role], 'الموظف')} لا يملك صلاحية فتح هذه الصفحة. اطلب من مدير يملك صلاحية الموظفين منحك الوصول.`),
    }),
  });
  document.title = tt('Restricted — Kebda House Admin', 'محظور — إدارة بيت الكبدة');
}

function handleRoute(resolved) {
  if (typeof cleanup === 'function') {
    try {
      cleanup();
    } catch (err) {
      console.error('View cleanup failed', err);
    }
  }
  cleanup = null;
  closeAllOverlays();
  document.body.classList.remove('no-scroll');

  const { route: entry, params, query, path, fullPath } = resolved;
  if (!entry) {
    renderNotFound();
    return;
  }

  if (entry.meta.area && entry.meta.area !== 'customer') {
    const staff = currentStaff();
    if (!staff) {
      navigate(`/login?next=${encodeURIComponent(fullPath)}`);
      return;
    }
    if (!areaAllowed(staff, path)) {
      navigate(defaultRouteFor(staff.role));
      return;
    }
    if (entry.meta.cap && !staffCan(staff, entry.meta.cap)) {
      renderLocked(resolved);
      return;
    }
  }

  try {
    document.body.className = `area-${entry.meta.area || 'customer'}`;
    const viewRoot = document.createElement('div');
    viewRoot.id = 'view-root';
    app.replaceChildren(viewRoot);
    const result = entry.view(viewRoot, { params, query, path });
    cleanup = typeof result === 'function' ? result : null;
    document.title = (isArabic() ? entry.meta.titleAr : entry.meta.title) || entry.meta.title || 'Kebda House';
    window.scrollTo(0, 0);
    if (pendingScroll) {
      const target = pendingScroll;
      pendingScroll = null;
      setTimeout(() => {
        document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  } catch (error) {
    renderFatal(error);
  }
}

function updateCartBadges() {
  const count = cartCount();
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = String(count);
    el.hidden = !count;
  });
}

function syncStaticCopy() {
  const skip = document.querySelector('.skip-link');
  if (skip) skip.textContent = tt('Skip to content', 'انتقل إلى المحتوى');
}

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.addEventListener('cart:change', updateCartBadges);

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-lang-toggle]')) {
    event.preventDefault();
    toggleLang();
    return;
  }
  if (event.target.closest('.skip-link')) {
    event.preventDefault();
    const main = document.getElementById('main');
    if (main) {
      main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
      main.scrollIntoView({ block: 'start' });
    }
    return;
  }
  if (event.target.closest('[data-open-cart]')) {
    event.preventDefault();
    openCartDrawer();
    return;
  }
  if (event.target.closest('[data-nav-toggle]')) {
    document.querySelector('[data-site-header]')?.classList.toggle('is-open');
    return;
  }
  if (event.target.closest('[data-admin-nav-toggle]')) {
    document.querySelector('.admin-shell')?.classList.toggle('admin-shell--nav-open');
    return;
  }
  if (event.target.closest('[data-logout]')) {
    event.preventDefault();
    const staff = currentStaff();
    logout();
    toast(staff ? tt(`Signed out. See you, ${staff.name.split(' ')[0]}.`, `تم تسجيل الخروج. إلى اللقاء، ${staff.name.split(' ')[0]}.`) : tt('Signed out.', 'تم تسجيل الخروج.'), { type: 'info' });
    navigate('/login');
    return;
  }
  const scrollLink = event.target.closest('[data-scroll-link]');
  if (scrollLink) {
    event.preventDefault();
    const id = scrollLink.dataset.scrollLink;
    document.querySelector('[data-site-header]')?.classList.remove('is-open');
    if (resolveRoute().path === '/') scrollToId(id);
    else {
      pendingScroll = id;
      navigate('/');
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const target = event.target.closest('[data-order-open], [data-customer-open], [data-view-shift]');
  if (!target || target.closest('button, a, input, select, textarea')) return;
  event.preventDefault();
  target.click();
});

window.addEventListener('lang:change', () => {
  const y = window.scrollY;
  syncStaticCopy();
  handleRoute(resolveRoute());
  updateCartBadges();
  requestAnimationFrame(() => window.scrollTo(0, y));
});

subscribe((meta) => {
  if (!meta) return;
  if (meta.type === 'auth') {
    const staff = currentStaff();
    const resolved = resolveRoute();
    if (!staff && isProtectedPath(resolved.path)) {
      navigate(`/login?next=${encodeURIComponent(resolved.fullPath)}`);
    }
    return;
  }
  if (meta.type === 'order.created' && meta.source === 'website') {
    if (getRestaurant().notifications?.visual === false) return;
    const path = resolveRoute().path;
    if (path.startsWith('/admin')) {
      toast(tt(`New website order ${meta.orderNumber} is waiting.`, `طلب موقع جديد ${meta.orderNumber} في الانتظار.`), { type: 'info', title: tt('New order', 'طلب جديد') });
    } else if (path.startsWith('/pos')) {
      toast(tt(`New website order ${meta.orderNumber} — open Orders to review it.`, `طلب موقع جديد ${meta.orderNumber} — افتح الطلبات لمراجعته.`), { type: 'info', title: tt('New website order', 'طلب موقع جديد') });
    }
  }
});

window.addEventListener('error', (event) => {
  if (!event.message) return;
  addErrorRecord(event.message, `${event.filename || ''}:${event.lineno || 0}`);
});

window.addEventListener('unhandledrejection', (event) => {
  addErrorRecord(event.reason?.message || event.reason || 'Unhandled promise rejection', 'promise');
});

initLang();
syncStaticCopy();
startRouter(handleRoute);
updateCartBadges();
