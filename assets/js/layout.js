import { icon, logoMark } from './icons.js';
import { getRestaurant, getOrders, currentStaff } from './store.js';
import { cartCount } from './cart.js';
import { esc, fmtFullDate, initials } from './utils.js';
import { ROLE_META, staffCan } from './data.js';
import {
  labelOf, pickText, tt, langToggleHtml,
} from './i18n.js';

export function brandGlyph(size = 42) {
  const restaurant = getRestaurant();
  if (restaurant.logoUrl) {
    return `<img class="brand-glyph" src="${esc(restaurant.logoUrl)}" width="${size}" height="${size}" alt="" onerror="this.remove()">`;
  }
  return logoMark(size);
}

export function brandLockup({ small = false } = {}) {
  const restaurant = getRestaurant();
  return `
    <span class="brand ${small ? 'brand--sm' : ''}">
      ${brandGlyph(small ? 34 : 42)}
      <span class="brand__text">
        <strong>${esc(pickText(restaurant, 'name'))}</strong>
        <small>${esc(pickText(restaurant, 'tagline'))}</small>
      </span>
    </span>
  `;
}

export function customerHeader(active = '') {
  const restaurant = getRestaurant();
  const count = cartCount();
  const isOpen = restaurant.isOpen && !restaurant.temporaryClosed;
  const closedText = pickText(restaurant, 'closureMessage');
  return `
    <div class="top-strip ${isOpen ? '' : 'top-strip--closed'}">
      <div class="container top-strip__inner">
        <span class="top-strip__dot"></span>
        <span>${isOpen ? esc(pickText(restaurant, 'announcement') || pickText(restaurant, 'tagline')) : esc(closedText)}</span>
        <a href="#/menu" class="top-strip__link">${tt('Order now', 'اطلب الآن')} ${icon('arrowRight', 13)}</a>
      </div>
    </div>
    <header class="site-header" data-site-header>
      <div class="container site-header__inner">
        <a class="brand-link" href="#/" aria-label="${esc(pickText(restaurant, 'name'))} ${tt('home', 'الرئيسية')}">${brandLockup()}</a>
        <nav class="site-nav" data-site-nav>
          <a href="#/" class="${active === 'home' ? 'is-active' : ''}">${tt('Home', 'الرئيسية')}</a>
          <a href="#/menu" class="${active === 'menu' ? 'is-active' : ''}">${tt('Menu', 'المنيو')}</a>
          <a href="#/track" class="${active === 'track' ? 'is-active' : ''}">${tt('Track order', 'تتبع الطلب')}</a>
          <a href="#/" class="site-nav__visit" data-scroll-link="visit">${tt('Visit us', 'زورونا')}</a>
        </nav>
        <div class="site-header__actions">
          <a href="#/demo" class="staff-link" title="${tt('Explore demo roles', 'استكشف أدوار العرض')}">${icon('users', 15)}<span>${tt('Demo roles', 'أدوار العرض')}</span></a>
          <a href="#/login" class="staff-link" title="${tt('Staff portal', 'بوابة الموظفين')}">${icon('lock', 15)}<span>${tt('Staff', 'الموظفون')}</span></a>
          ${langToggleHtml()}
          <button type="button" class="cart-btn" data-open-cart aria-label="${tt('Open cart', 'افتح السلة')}">
            ${icon('bag', 19)}
            <span class="cart-btn__label">${tt('Cart', 'السلة')}</span>
            <span class="cart-btn__count" data-cart-count ${count ? '' : 'hidden'}>${count}</span>
          </button>
          <button type="button" class="icon-btn nav-toggle" data-nav-toggle aria-label="${tt('Toggle navigation', 'فتح القائمة')}">${icon('menu', 21)}</button>
        </div>
      </div>
    </header>
  `;
}

export function customerFooter() {
  const restaurant = getRestaurant();
  return `
    <footer class="site-footer">
      <div class="container site-footer__grid">
        <div class="site-footer__brand">
          <a href="#/" class="brand-link">${brandLockup()}</a>
          <p>${esc(pickText(restaurant, 'description'))}</p>
          <div class="social-row">
            ${restaurant.instagram ? `<a href="${esc(restaurant.instagram)}" target="_blank" rel="noreferrer" aria-label="Instagram">${icon('instagram', 17)}</a>` : ''}
            ${restaurant.facebook ? `<a href="${esc(restaurant.facebook)}" target="_blank" rel="noreferrer" aria-label="Facebook">${icon('facebook', 17)}</a>` : ''}
            <a href="https://wa.me/${esc(restaurant.whatsapp)}" target="_blank" rel="noreferrer" aria-label="WhatsApp">${icon('message', 17)}</a>
            <a href="${esc(restaurant.mapUrl)}" target="_blank" rel="noreferrer" aria-label="${tt('Map', 'الخريطة')}">${icon('pin', 17)}</a>
          </div>
        </div>
        <div>
          <h4>${tt('Explore', 'استكشف')}</h4>
          <ul class="footer-links">
            <li><a href="#/menu">${tt('Full menu', 'المنيو كامل')}</a></li>
            <li><a href="#/track">${tt('Track an order', 'تتبع طلب')}</a></li>
            <li><a href="#/" data-scroll-link="visit">${tt('Find us', 'مكاننا')}</a></li>
            <li><a href="#/demo">${tt('Demo roles & access', 'أدوار العرض والصلاحيات')}</a></li>
            <li><a href="#/login">${tt('Staff portal', 'بوابة الموظفين')}</a></li>
          </ul>
        </div>
        <div>
          <h4>${tt('Visit', 'زورونا')}</h4>
          <ul class="footer-links footer-links--plain">
            <li>${icon('pin', 15)} ${esc(pickText(restaurant, 'address'))}</li>
            <li>${icon('clock', 15)} ${esc(pickText(restaurant, 'hours'))}</li>
            <li>${icon('phone', 15)} <a href="tel:${esc(restaurant.phone.replace(/\s/g, ''))}">${esc(restaurant.phone)}</a></li>
          </ul>
        </div>
        <div>
          <h4>${tt('Order', 'اطلب')}</h4>
          <ul class="footer-links footer-links--plain">
            <li>${icon('bike', 15)} ${tt('Delivery', 'توصيل')} ${esc(pickText(restaurant.delivery, 'eta'))}</li>
            <li>${icon('bag', 15)} ${tt('Pickup from Mohandessin', 'استلام من المهندسين')}</li>
            <li>${icon('cash', 15)} ${tt('Cash or online payment', 'كاش أو دفع أونلاين')}</li>
          </ul>
          <a href="#/menu" class="btn btn--primary btn--sm">${tt('Order now', 'اطلب الآن')}</a>
        </div>
      </div>
      <div class="container site-footer__bottom">
        <span>© ${new Date().getFullYear()} ${esc(pickText(restaurant, 'name'))}. ${tt('All rights reserved.', 'جميع الحقوق محفوظة.')}</span>
        <span class="prototype-note">${tt('Interactive prototype · demo data is stored in your browser', 'نموذج تفاعلي · بيانات العرض محفوظة في متصفحك')}</span>
      </div>
    </footer>
  `;
}

const ADMIN_NAV = [
  {
    label: 'Operate',
    labelAr: 'التشغيل',
    items: [
      { key: 'dashboard', href: '#/admin', label: 'Overview', labelAr: 'نظرة عامة', icon: 'grid', cap: 'dashboard' },
      { key: 'orders', href: '#/admin/orders', label: 'Orders', labelAr: 'الطلبات', icon: 'clipboard', cap: 'orders', showNew: true },
      { key: 'menu', href: '#/admin/menu', label: 'Menu', labelAr: 'المنيو', icon: 'book', cap: 'menu' },
      { key: 'offers', href: '#/admin/offers', label: 'Offers & coupons', labelAr: 'العروض والكوبونات', icon: 'tag', cap: 'menu' },
      { key: 'pos', href: '#/pos', label: 'POS', labelAr: 'الكاشير', icon: 'wallet', cap: 'pos' },
      { key: 'kds', href: '#/kds', label: 'Kitchen display', labelAr: 'شاشة المطبخ', icon: 'chef', cap: 'kds' },
    ],
  },
  {
    label: 'Manage',
    labelAr: 'الإدارة',
    items: [
      { key: 'shifts', href: '#/admin/shifts', label: 'Shifts & cash', labelAr: 'الورديات والنقدية', icon: 'cash', cap: 'shifts' },
      { key: 'reports', href: '#/admin/reports', label: 'Reports', labelAr: 'التقارير', icon: 'chart', cap: 'reports' },
      { key: 'customers', href: '#/admin/customers', label: 'Customers', labelAr: 'العملاء', icon: 'users', cap: 'customers' },
    ],
  },
  {
    label: 'Admin',
    labelAr: 'الإعدادات',
    items: [
      { key: 'staff', href: '#/admin/staff', label: 'Staff & roles', labelAr: 'الموظفون والصلاحيات', icon: 'shield', cap: 'staff_view' },
      { key: 'settings', href: '#/admin/settings', label: 'Settings', labelAr: 'الإعدادات', icon: 'settings', cap: 'settings_view' },
      { key: 'activity', href: '#/admin/activity', label: 'Activity log', labelAr: 'سجل النشاط', icon: 'list', cap: 'reports' },
    ],
  },
];

export function adminShell({ active = 'dashboard', title = '', subtitle = '', actions = '', content = '', bodyClass = '' }) {
  const staff = currentStaff();
  const restaurant = getRestaurant();
  const newOrders = getOrders().filter((o) => o.status === 'new').length;
  const role = staff?.role || 'owner';
  const roleMeta = ROLE_META[role];
  const open = restaurant.isOpen && !restaurant.temporaryClosed;

  const nav = ADMIN_NAV.map((group) => {
    const items = group.items.filter((item) => staffCan(staff, item.cap));
    if (!items.length) return '';
    return `
      <div class="side-nav__group">
        <p class="side-nav__label">${esc(tt(group.label, group.labelAr))}</p>
        ${items.map((item) => {
          const isExternal = item.key === 'pos' || item.key === 'kds';
          const badge = item.showNew && newOrders ? `<span class="side-nav__badge">${newOrders}</span>` : '';
          const externalIcon = isExternal ? `<span class="side-nav__ext">${icon('arrowUpRight', 12)}</span>` : '';
          return `
            <a href="${item.href}" class="side-nav__link ${active === item.key ? 'is-active' : ''}">
              <span class="side-nav__icon">${icon(item.icon, 18)}</span>
              <span>${esc(tt(item.label, item.labelAr))}</span>
              ${badge}${externalIcon}
            </a>
          `;
        }).join('')}
      </div>
    `;
  }).join('');

  return `
    <div class="admin-shell ${bodyClass}">
      <aside class="admin-sidebar" data-admin-sidebar>
        <div class="admin-sidebar__brand">
          <a href="#/admin" class="brand-link">${brandLockup({ small: true })}</a>
          <button type="button" class="icon-btn admin-sidebar__close" data-admin-nav-toggle aria-label="${tt('Close navigation', 'إغلاق القائمة')}">${icon('x', 18)}</button>
        </div>
        <div class="admin-sidebar__site">
          <span class="live-pill"><span class="live-pill__dot"></span> ${open ? tt('Accepting orders', 'يستقبل الطلبات') : tt('Closed', 'مغلق')}</span>
          <a href="#/" class="side-nav__link side-nav__link--subtle">${icon('external', 16)} ${tt('View website', 'عرض الموقع')}</a>
        </div>
        <nav class="side-nav">${nav}</nav>
        <div class="admin-sidebar__foot">
          <div class="admin-user">
            <span class="avatar avatar--${roleMeta?.tone || 'brick'}">${esc(initials(staff?.name || 'User'))}</span>
            <div>
              <strong>${esc(pickText(staff, 'name') || 'Guest')}</strong>
              <span>${esc(labelOf(roleMeta, 'Staff'))} · ${esc(staff?.phone || '')}</span>
            </div>
          </div>
          <button type="button" class="icon-btn" data-logout aria-label="${tt('Sign out', 'تسجيل الخروج')}">${icon('logout', 18)}</button>
        </div>
      </aside>
      <div class="admin-scrim" data-admin-nav-toggle></div>
      <div class="admin-workspace">
        <header class="admin-topbar">
          <div class="admin-topbar__left">
            <button type="button" class="icon-btn admin-topbar__burger" data-admin-nav-toggle aria-label="${tt('Open navigation', 'فتح القائمة')}">${icon('menu', 20)}</button>
            <div>
              <h1>${esc(title)}</h1>
              ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
            </div>
          </div>
          <div class="admin-topbar__right">
            <a href="#/demo" class="admin-role-chip" title="${tt('Switch demo user', 'تغيير مستخدم العرض')}">
              ${icon('users', 14)} <span>${tt('Viewing as', 'تظهر كـ')} ${esc(labelOf(roleMeta, 'Staff'))}</span>
            </a>
            <span class="admin-date">${icon('calendar', 14)} ${esc(fmtFullDate())}</span>
            ${langToggleHtml()}
            <a href="#/admin/orders" class="icon-btn notif-btn" aria-label="${tt('New orders', 'طلبات جديدة')}" title="${newOrders} ${tt('new orders', 'طلبات جديدة')}">
              ${icon('bell', 19)}
              ${newOrders ? `<span class="notif-btn__dot"></span>` : ''}
            </a>
            ${actions}
          </div>
        </header>
        <main id="main" class="admin-content">${content}</main>
      </div>
    </div>
  `;
}

export function pageHead({ kicker = '', title, subtitle = '', actions = '', className = '' }) {
  return `
    <div class="page-head ${className}">
      <div>
        ${kicker ? `<p class="kicker">${esc(kicker)}</p>` : ''}
        <h1>${title}</h1>
        ${subtitle ? `<p class="page-head__sub">${esc(subtitle)}</p>` : ''}
      </div>
      ${actions ? `<div class="page-head__actions">${actions}</div>` : ''}
    </div>
  `;
}

export function lockedContent({ title = tt('Restricted area', 'منطقة محظورة'), message = tt('You do not have permission to view this section.', 'ليس لديك صلاحية عرض هذا القسم.'), iconName = 'lock' } = {}) {
  return `
    <div class="locked-card">
      <span class="locked-card__icon">${icon(iconName, 28)}</span>
      <h2>${esc(title)}</h2>
      <p>${esc(message)}</p>
      <a href="#/admin" class="btn btn--primary">${tt('Back to overview', 'العودة للنظرة العامة')}</a>
    </div>
  `;
}
