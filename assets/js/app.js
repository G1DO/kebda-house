import { route, startRouter, navigate, resolveRoute } from './router.js';
import { currentStaff, subscribe, logout } from './store.js';
import { can } from './data.js';
import { icon } from './icons.js';
import { adminShell, customerHeader, customerFooter, lockedContent } from './layout.js';
import { closeAllOverlays, emptyState, toast } from './ui.js';
import { cartCount, openCartDrawer } from './cart.js';
import { renderHome, renderMenu, renderCheckout, renderTrack, renderConfirmation } from './views/customer.js';
import { renderLogin, areaAllowed } from './views/auth.js';
import { renderDemoRoles } from './views/demo.js';
import { renderAdminDashboard } from './views/admin/dashboard.js';
import { renderAdminOrders } from './views/admin/orders.js';
import { renderAdminMenu } from './views/admin/menu.js';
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

route('/', renderHome, { area: 'customer', title: 'Kebda House — Egyptian Street Kitchen' });
route('/menu', renderMenu, { area: 'customer', title: 'Menu — Kebda House' });
route('/checkout', renderCheckout, { area: 'customer', title: 'Checkout — Kebda House' });
route('/track', renderTrack, { area: 'customer', title: 'Track your order — Kebda House' });
route('/confirmation/:id', renderConfirmation, { area: 'customer', title: 'Order confirmed — Kebda House' });
route('/demo', renderDemoRoles, { area: 'customer', title: 'Demo roles & access — Kebda House' });
route('/login', renderLogin, { title: 'Staff sign in — Kebda House' });

route('/admin', renderAdminDashboard, { area: 'admin', cap: 'dashboard', active: 'dashboard', title: 'Overview — Kebda House Admin' });
route('/admin/orders', renderAdminOrders, { area: 'admin', cap: 'orders', active: 'orders', title: 'Orders — Kebda House Admin' });
route('/admin/menu', renderAdminMenu, { area: 'admin', cap: 'menu', active: 'menu', title: 'Menu — Kebda House Admin' });
route('/admin/staff', renderAdminStaff, { area: 'admin', cap: 'staff_view', active: 'staff', title: 'Staff & roles — Kebda House Admin' });
route('/admin/shifts', renderAdminShifts, { area: 'admin', cap: 'shifts', active: 'shifts', title: 'Shifts & cash — Kebda House Admin' });
route('/admin/reports', renderAdminReports, { area: 'admin', cap: 'reports', active: 'reports', title: 'Reports — Kebda House Admin' });
route('/admin/customers', renderAdminCustomers, { area: 'admin', cap: 'customers', active: 'customers', title: 'Customers — Kebda House Admin' });
route('/admin/settings', renderAdminSettings, { area: 'admin', cap: 'settings_view', active: 'settings', title: 'Settings — Kebda House Admin' });
route('/admin/activity', renderAdminActivity, { area: 'admin', cap: 'reports', active: 'activity', title: 'Activity log — Kebda House Admin' });

route('/pos', renderPos, { area: 'pos', cap: 'pos', title: 'POS — Kebda House' });
route('/kds', renderKds, { area: 'kds', cap: 'kds', title: 'Kitchen Display — Kebda House' });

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
          title: 'This page is not on the menu',
          text: 'The link may be old, or the page may have moved. Head back to the restaurant.',
          action: `<div class="button-row"><a class="btn btn--primary" href="#/">Back to home</a>${staff ? `<a class="btn btn--ghost" href="${defaultRouteFor(staff.role)}">Back to dashboard</a>` : ''}</div>`,
        })}
      </div>
    </main>
    ${customerFooter()}
  `;
  document.title = 'Page not found — Kebda House';
}

function renderFatal(error) {
  console.error(error);
  document.body.className = 'area-customer';
  app.innerHTML = `
    <div class="fatal-page">
      <span class="fatal-page__icon">${icon('alert', 30)}</span>
      <h1>Something went wrong</h1>
      <p>The prototype hit an unexpected error. Reloading usually fixes it.</p>
      <pre>${String(error?.message || error)}</pre>
      <a href="#/" class="btn btn--primary">Reload home</a>
    </div>
  `;
}

function renderLocked(resolved) {
  const staff = currentStaff();
  const meta = resolved.route.meta;
  document.body.className = 'area-admin';
  app.innerHTML = adminShell({
    active: meta.active || 'dashboard',
    title: 'Restricted area',
    subtitle: 'Your account does not have access',
    content: lockedContent({
      title: 'This section is restricted',
      message: `Your ${staff?.role || 'staff'} account does not have permission to open this page. Ask the owner if you need access.`,
    }),
  });
  document.title = 'Restricted — Kebda House Admin';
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
    if (!areaAllowed(staff.role, path)) {
      navigate(defaultRouteFor(staff.role));
      return;
    }
    if (entry.meta.cap && !can(staff.role, entry.meta.cap)) {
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
    document.title = entry.meta.title || 'Kebda House';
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

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.addEventListener('cart:change', updateCartBadges);

document.addEventListener('click', (event) => {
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
    toast(staff ? `Signed out. See you, ${staff.name.split(' ')[0]}.` : 'Signed out.', { type: 'info' });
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
    const path = resolveRoute().path;
    if (path.startsWith('/admin')) {
      toast(`New website order ${meta.orderNumber} is waiting.`, { type: 'info', title: 'New order' });
    } else if (path.startsWith('/pos')) {
      toast(`New website order ${meta.orderNumber} — open Orders to review it.`, { type: 'info', title: 'New website order' });
    }
  }
});

startRouter(handleRoute);
updateCartBadges();
