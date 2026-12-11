import { icon, logoMark } from './icons.js';
import { getRestaurant, getOrders, currentStaff, canCurrent } from './store.js';
import { cartCount } from './cart.js';
import { esc, fmtFullDate, initials } from './utils.js';
import { ROLE_META, can } from './data.js';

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
        <strong>${esc(restaurant.name)}</strong>
        <small>${esc(restaurant.tagline)}</small>
      </span>
    </span>
  `;
}

export function customerHeader(active = '') {
  const restaurant = getRestaurant();
  const count = cartCount();
  return `
    <div class="top-strip ${restaurant.isOpen ? '' : 'top-strip--closed'}">
      <div class="container top-strip__inner">
        <span class="top-strip__dot"></span>
        <span>${restaurant.isOpen ? esc(restaurant.announcement || restaurant.tagline) : 'We are currently closed for orders'}</span>
        <a href="#/menu" class="top-strip__link">Order now ${icon('arrowRight', 13)}</a>
      </div>
    </div>
    <header class="site-header" data-site-header>
      <div class="container site-header__inner">
        <a class="brand-link" href="#/" aria-label="Kebda House home">${brandLockup()}</a>
        <nav class="site-nav" data-site-nav>
          <a href="#/" class="${active === 'home' ? 'is-active' : ''}">Home</a>
          <a href="#/menu" class="${active === 'menu' ? 'is-active' : ''}">Menu</a>
          <a href="#/track" class="${active === 'track' ? 'is-active' : ''}">Track order</a>
          <a href="#/" class="site-nav__visit" data-scroll-link="visit">Visit us</a>
        </nav>
        <div class="site-header__actions">
          <a href="#/demo" class="staff-link" title="Explore demo roles">${icon('users', 15)}<span>Demo roles</span></a>
          <a href="#/login" class="staff-link" title="Staff portal">${icon('lock', 15)}<span>Staff</span></a>
          <button type="button" class="cart-btn" data-open-cart aria-label="Open cart">
            ${icon('bag', 19)}
            <span class="cart-btn__label">Cart</span>
            <span class="cart-btn__count" data-cart-count ${count ? '' : 'hidden'}>${count}</span>
          </button>
          <button type="button" class="icon-btn nav-toggle" data-nav-toggle aria-label="Toggle navigation">${icon('menu', 21)}</button>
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
          <p>${esc(restaurant.description)}</p>
          <div class="social-row">
            ${restaurant.instagram ? `<a href="${esc(restaurant.instagram)}" target="_blank" rel="noreferrer" aria-label="Instagram">${icon('instagram', 17)}</a>` : ''}
            ${restaurant.facebook ? `<a href="${esc(restaurant.facebook)}" target="_blank" rel="noreferrer" aria-label="Facebook">${icon('facebook', 17)}</a>` : ''}
            <a href="https://wa.me/${esc(restaurant.whatsapp)}" target="_blank" rel="noreferrer" aria-label="WhatsApp">${icon('message', 17)}</a>
            <a href="${esc(restaurant.mapUrl)}" target="_blank" rel="noreferrer" aria-label="Map">${icon('pin', 17)}</a>
          </div>
        </div>
        <div>
          <h4>Explore</h4>
          <ul class="footer-links">
            <li><a href="#/menu">Full menu</a></li>
            <li><a href="#/track">Track an order</a></li>
            <li><a href="#/" data-scroll-link="visit">Find us</a></li>
            <li><a href="#/demo">Demo roles & access</a></li>
            <li><a href="#/login">Staff portal</a></li>
          </ul>
        </div>
        <div>
          <h4>Visit</h4>
          <ul class="footer-links footer-links--plain">
            <li>${icon('pin', 15)} ${esc(restaurant.address)}</li>
            <li>${icon('clock', 15)} ${esc(restaurant.hours)}</li>
            <li>${icon('phone', 15)} <a href="tel:${esc(restaurant.phone.replace(/\s/g, ''))}">${esc(restaurant.phone)}</a></li>
          </ul>
        </div>
        <div>
          <h4>Order</h4>
          <ul class="footer-links footer-links--plain">
            <li>${icon('bike', 15)} Delivery ${esc(restaurant.delivery.eta)}</li>
            <li>${icon('bag', 15)} Pickup from Mohandessin</li>
            <li>${icon('cash', 15)} Cash or online payment</li>
          </ul>
          <a href="#/menu" class="btn btn--primary btn--sm">Order now</a>
        </div>
      </div>
      <div class="container site-footer__bottom">
        <span>© ${new Date().getFullYear()} ${esc(restaurant.name)}. All rights reserved.</span>
        <span class="prototype-note">Interactive prototype · demo data is stored in your browser</span>
      </div>
    </footer>
  `;
}

const ADMIN_NAV = [
  {
    label: 'Operate',
    items: [
      { key: 'dashboard', href: '#/admin', label: 'Overview', icon: 'grid', cap: 'dashboard' },
      { key: 'orders', href: '#/admin/orders', label: 'Orders', icon: 'clipboard', cap: 'orders', showNew: true },
      { key: 'menu', href: '#/admin/menu', label: 'Menu', icon: 'book', cap: 'menu' },
      { key: 'pos', href: '#/pos', label: 'POS', icon: 'wallet', cap: 'pos' },
      { key: 'kds', href: '#/kds', label: 'Kitchen display', icon: 'chef', cap: 'kds' },
    ],
  },
  {
    label: 'Manage',
    items: [
      { key: 'shifts', href: '#/admin/shifts', label: 'Shifts & cash', icon: 'cash', cap: 'shifts' },
      { key: 'reports', href: '#/admin/reports', label: 'Reports', icon: 'chart', cap: 'reports' },
      { key: 'customers', href: '#/admin/customers', label: 'Customers', icon: 'users', cap: 'customers' },
    ],
  },
  {
    label: 'Admin',
    items: [
      { key: 'staff', href: '#/admin/staff', label: 'Staff & roles', icon: 'shield', cap: 'staff_view' },
      { key: 'settings', href: '#/admin/settings', label: 'Settings', icon: 'settings', cap: 'settings_view' },
      { key: 'activity', href: '#/admin/activity', label: 'Activity log', icon: 'list', cap: 'reports' },
    ],
  },
];

export function adminShell({ active = 'dashboard', title = '', subtitle = '', actions = '', content = '', bodyClass = '' }) {
  const staff = currentStaff();
  const restaurant = getRestaurant();
  const newOrders = getOrders().filter((o) => o.status === 'new').length;
  const role = staff?.role || 'owner';
  const roleMeta = ROLE_META[role];

  const nav = ADMIN_NAV.map((group) => {
    const items = group.items.filter((item) => can(role, item.cap));
    if (!items.length) return '';
    return `
      <div class="side-nav__group">
        <p class="side-nav__label">${esc(group.label)}</p>
        ${items.map((item) => {
          const isExternal = item.key === 'pos' || item.key === 'kds';
          const badge = item.showNew && newOrders ? `<span class="side-nav__badge">${newOrders}</span>` : '';
          const externalIcon = isExternal ? `<span class="side-nav__ext">${icon('arrowUpRight', 12)}</span>` : '';
          return `
            <a href="${item.href}" class="side-nav__link ${active === item.key ? 'is-active' : ''}">
              <span class="side-nav__icon">${icon(item.icon, 18)}</span>
              <span>${esc(item.label)}</span>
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
          <button type="button" class="icon-btn admin-sidebar__close" data-admin-nav-toggle aria-label="Close navigation">${icon('x', 18)}</button>
        </div>
        <div class="admin-sidebar__site">
          <span class="live-pill"><span class="live-pill__dot"></span> ${restaurant.isOpen ? 'Accepting orders' : 'Closed'}</span>
          <a href="#/" class="side-nav__link side-nav__link--subtle">${icon('external', 16)} View website</a>
        </div>
        <nav class="side-nav">${nav}</nav>
        <div class="admin-sidebar__foot">
          <div class="admin-user">
            <span class="avatar avatar--${roleMeta?.tone || 'brick'}">${esc(initials(staff?.name || 'User'))}</span>
            <div>
              <strong>${esc(staff?.name || 'Guest')}</strong>
              <span>${esc(roleMeta?.label || 'Staff')} · ${esc(staff?.phone || '')}</span>
            </div>
          </div>
          <button type="button" class="icon-btn" data-logout aria-label="Sign out">${icon('logout', 18)}</button>
        </div>
      </aside>
      <div class="admin-scrim" data-admin-nav-toggle></div>
      <div class="admin-workspace">
        <header class="admin-topbar">
          <div class="admin-topbar__left">
            <button type="button" class="icon-btn admin-topbar__burger" data-admin-nav-toggle aria-label="Open navigation">${icon('menu', 20)}</button>
            <div>
              <h1>${esc(title)}</h1>
              ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
            </div>
          </div>
          <div class="admin-topbar__right">
            <a href="#/demo" class="admin-role-chip" title="Switch demo user">
              ${icon('users', 14)} <span>Viewing as ${esc(roleMeta?.label || 'Staff')}</span>
            </a>
            <span class="admin-date">${icon('calendar', 14)} ${esc(fmtFullDate())}</span>
            <a href="#/admin/orders" class="icon-btn notif-btn" aria-label="New orders" title="${newOrders} new orders">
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

export function lockedContent({ title = 'Restricted area', message = 'You do not have permission to view this section.', iconName = 'lock' } = {}) {
  return `
    <div class="locked-card">
      <span class="locked-card__icon">${icon(iconName, 28)}</span>
      <h2>${esc(title)}</h2>
      <p>${esc(message)}</p>
      <a href="#/admin" class="btn btn--primary">Back to overview</a>
    </div>
  `;
}
