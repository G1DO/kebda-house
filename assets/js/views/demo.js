import { customerHeader, customerFooter } from '../layout.js';
import { icon } from '../icons.js';
import { getRestaurant, currentStaff, login, logout } from '../store.js';
import { ROLE_META, CAP_LABELS, can } from '../data.js';
import { esc, initials } from '../utils.js';
import { toast } from '../ui.js';
import { navigate } from '../router.js';

const ROLE_HOME = {
  owner: '/admin',
  manager: '/admin',
  cashier: '/pos',
  kitchen: '/kds',
};

const DEMO_ROLES = [
  {
    key: 'customer',
    label: 'Customer',
    icon: 'monitor',
    tone: 'cream',
    blurb: 'The public restaurant website. No account, no staff tools — just the menu and an order.',
    bullets: ['Browse the menu and build a custom order', 'Guest checkout with delivery or pickup', 'Track the order live until it is completed'],
    action: 'Open customer site',
    href: '#/',
    note: 'No sign-in required',
  },
  {
    key: 'owner',
    label: 'Owner',
    icon: 'shield',
    tone: 'brick',
    blurb: 'Full control of the restaurant. Everything the other roles can do, plus staff and settings.',
    bullets: ['Every dashboard, order, menu and report screen', 'Staff accounts, roles and restaurant settings', 'Open or close the restaurant and manage data'],
    phone: '01001112233',
    password: 'owner123',
    note: 'Full access',
  },
  {
    key: 'manager',
    label: 'Manager',
    icon: 'settings',
    tone: 'amber',
    blurb: 'Runs day-to-day operations: menu, orders, shifts, customers and reports. Staff is view-only.',
    bullets: ['Manage menu, orders, discounts and cancellations', 'Open/close shifts and review reports', 'Cannot change restaurant settings or owner account'],
    phone: '01112223344',
    password: 'manager123',
    note: 'Operations',
  },
  {
    key: 'cashier',
    label: 'Cashier',
    icon: 'wallet',
    tone: 'blue',
    blurb: 'Works the POS and cash drawer. Sees orders and shifts, records payments, but cannot edit the menu.',
    bullets: ['Create POS sales and take cash/card payment', 'Open, run and close their cashier shift', 'No menu editing, refunds, cancellations or financial reports'],
    phone: '01223334455',
    password: 'cashier123',
    note: 'POS & cash',
  },
  {
    key: 'kitchen',
    label: 'Kitchen',
    icon: 'chef',
    tone: 'green',
    blurb: 'The shared kitchen display only. Sees preparation queue and updates tickets — nothing financial.',
    bullets: ['Incoming, preparing and ready tickets', 'Timers, delays and sound alert', 'Accept/prepare, mark ready and hand off'],
    phone: '01554445566',
    password: 'kitchen123',
    note: 'Kitchen display',
  },
];

function currentRoleCard(staff) {
  if (!staff) return '';
  const meta = ROLE_META[staff.role];
  const home = ROLE_HOME[staff.role] || '/admin';
  return `
    <div class="demo-session">
      <span class="avatar avatar--${meta.tone}">${esc(initials(staff.name))}</span>
      <div class="demo-session__copy">
        <span>Currently signed in as</span>
        <strong>${esc(staff.name)} <span class="badge badge--soft badge--${meta.tone}">${esc(meta.label)}</span></strong>
      </div>
      <a href="#${home}" class="btn btn--ghost btn--sm">Continue to ${esc(meta.label)} view ${icon('arrowRight', 14)}</a>
      <button type="button" class="link-btn link-btn--muted" data-demo-logout>Sign out</button>
    </div>
  `;
}

function roleCard(role, staff) {
  const isCustomer = role.key === 'customer';
  const isCurrent = staff && staff.role === role.key;
  return `
    <article class="demo-role demo-role--${role.tone} ${isCurrent ? 'is-current' : ''}">
      <div class="demo-role__top">
        <span class="demo-role__icon">${icon(role.icon, 22)}</span>
        <span class="demo-role__tag">${esc(role.note)}</span>
        ${isCurrent ? '<span class="demo-role__now">You are here</span>' : ''}
      </div>
      <h3>${esc(role.label)}</h3>
      <p class="demo-role__blurb">${esc(role.blurb)}</p>
      <ul class="demo-role__list">
        ${role.bullets.map((bullet) => `<li>${icon('check', 13)} ${esc(bullet)}</li>`).join('')}
      </ul>
      ${isCustomer ? `
        <a href="${role.href}" class="btn btn--dark btn--block">${icon('arrowRight', 15)} ${esc(role.action)}</a>
      ` : `
        <div class="demo-role__login">
          <span>${esc(role.phone)} &nbsp;/&nbsp; ${esc(role.password)}</span>
          <button type="button" class="btn btn--primary btn--block" data-role-login="${role.key}">
            Enter as ${esc(role.label)} ${icon('arrowRight', 15)}
          </button>
        </div>
      `}
    </article>
  `;
}

export function renderDemoRoles(root) {
  document.body.className = 'area-customer';
  const restaurant = getRestaurant();
  const staff = currentStaff();

  root.innerHTML = `
    ${customerHeader('')}
    <main id="main">
      <section class="demo-hero">
        <div class="container demo-hero__inner">
          <div>
            <p class="kicker">${icon('users', 15)} Demo access</p>
            <h1>One restaurant.<br><em>Five points of view.</em></h1>
            <p class="demo-hero__lede">Every person who touches ${esc(restaurant.name)} sees a different screen. Choose a role below to jump straight into that person's experience — or compare the permissions first.</p>
            <div class="demo-hero__actions">
              <a href="#/" class="btn btn--ghost">${icon('monitor', 16)} Customer website</a>
              <a href="#/login" class="btn btn--dark">${icon('lock', 15)} Normal staff sign-in</a>
            </div>
          </div>
          <div class="demo-hero__flow" aria-label="Order journey">
            <span class="demo-flow-chip">${icon('monitor', 15)} Customer orders</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('clipboard', 15)} Shared queue</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('chef', 15)} Kitchen prepares</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('wallet', 15)} Cashier settles</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('chart', 15)} Owner reviews</span>
          </div>
        </div>
      </section>

      <section class="demo-roles-section">
        <div class="container">
          ${currentRoleCard(staff)}
          <div class="demo-role-grid">
            ${DEMO_ROLES.map((role) => roleCard(role, staff)).join('')}
          </div>
          <p class="demo-hint">${icon('info', 14)} In this prototype each "Enter as" button switches the demo session instantly. There is no real authentication server, and staff data lives only in this browser.</p>
        </div>
      </section>

      <section class="demo-matrix-section">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="kicker">Who can do what</p>
              <h2>The same rules, visible at a glance.</h2>
            </div>
            <span class="badge badge--soft badge--slate">${icon('shield', 13)} Role-based access</span>
          </div>
          <div class="table-wrap demo-matrix">
            <table class="table">
              <thead>
                <tr>
                  <th>Capability</th>
                  ${['owner', 'manager', 'cashier', 'kitchen'].map((roleKey) => `<th>${esc(ROLE_META[roleKey].label)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${CAP_LABELS.map(([cap, label]) => `
                  <tr>
                    <td>${esc(label)}</td>
                    ${['owner', 'manager', 'cashier', 'kitchen'].map((roleKey) => `<td>${can(roleKey, cap) ? `<span class="matrix-yes">${icon('check', 14)}</span>` : `<span class="matrix-no">${icon('x', 13)}</span>`}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <p class="table-note">${icon('info', 14)} Sensitive actions — price edits, discounts, cancellations, refunds, reports, shifts and staff accounts — are restricted and recorded in the activity log. In production these rules must also be enforced on the server.</p>
        </div>
      </section>

      <section class="demo-cta-band">
        <div class="container demo-cta-band__inner">
          <div>
            <p class="kicker">Ready to try it?</p>
            <h2>Start as the customer,<br>then switch to the kitchen.</h2>
            <p>The fastest demo is two tabs: place a website order, then watch it arrive on the kitchen screen.</p>
          </div>
          <div class="demo-cta-band__actions">
            <a href="#/" class="btn btn--cream btn--lg">Open the customer site ${icon('arrowRight', 17)}</a>
            <button type="button" class="btn btn--outline-cream btn--lg" data-role-login="kitchen">${icon('chef', 17)} Enter as Kitchen</button>
          </div>
        </div>
      </section>
    </main>
    ${customerFooter()}
  `;

  root.querySelectorAll('[data-role-login]').forEach((button) => {
    button.addEventListener('click', () => {
      const role = DEMO_ROLES.find((item) => item.key === button.dataset.roleLogin);
      if (!role) return;
      const result = login(role.phone, role.password);
      if (!result.ok) {
        toast(result.message, { type: 'error' });
        return;
      }
      toast(`Now viewing as ${role.label}.`, { type: 'success' });
      navigate(ROLE_HOME[role.key] || '/admin');
    });
  });

  const logoutButton = root.querySelector('[data-demo-logout]');
  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      logout();
      toast('Signed out of the demo role.', { type: 'info' });
      navigate('/demo');
    });
  }

  return null;
}
