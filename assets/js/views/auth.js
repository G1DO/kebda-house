import { brandGlyph } from '../layout.js';
import { icon } from '../icons.js';
import { getRestaurant, login, currentStaff } from '../store.js';
import { ROLE_META, can } from '../data.js';
import { esc, fmtPhone, greeting } from '../utils.js';
import { toast } from '../ui.js';

function defaultRoute(role) {
  if (role === 'kitchen') return '#/kds';
  if (role === 'cashier') return '#/pos';
  return '#/admin';
}

export function areaAllowed(role, path) {
  if (path.startsWith('/admin')) return ['owner', 'manager', 'cashier'].includes(role);
  if (path.startsWith('/pos')) return ['owner', 'manager', 'cashier'].includes(role);
  if (path.startsWith('/kds')) return ['owner', 'manager', 'kitchen'].includes(role);
  return true;
}

export function renderLogin(root, { query = {} } = {}) {
  const restaurant = getRestaurant();
  const staff = currentStaff();
  if (staff) {
    const next = query.next && areaAllowed(staff.role, query.next) ? query.next : defaultRoute(staff.role).replace('#', '');
    location.hash = `#${next}`;
    return null;
  }
  const demoAccounts = [
    { role: 'owner', phone: '01001112233', password: 'owner123', name: 'Ahmed El-Sayed' },
    { role: 'manager', phone: '01112223344', password: 'manager123', name: 'Mona Khalil' },
    { role: 'cashier', phone: '01223334455', password: 'cashier123', name: 'Karim Adel' },
    { role: 'kitchen', phone: '01554445566', password: 'kitchen123', name: 'Hany Mostafa' },
  ];

  document.body.className = 'area-auth';
  root.innerHTML = `
    <div class="auth-page">
      <section class="auth-visual">
        <a class="auth-brand brand-link" href="#/">${brandGlyph(40)}<span class="brand__text brand__text--light"><strong>${esc(restaurant.name)}</strong><small>Restaurant operations</small></span></a>
        <div class="auth-visual__art">
          <span class="auth-visual__ring"></span>
          <img src="assets/img/food/platter.svg" alt="Mixed grill platter illustration">
          <span class="auth-sticker auth-sticker--one">${icon('flame', 15)} One kitchen, one queue</span>
          <span class="auth-sticker auth-sticker--two">${icon('wifi', 15)} Live across every screen</span>
        </div>
        <div class="auth-visual__copy">
          <p class="kicker">${icon('shield', 15)} Staff access</p>
          <h1>The whole restaurant,<br>on one page.</h1>
          <p>Orders, POS, kitchen display, shifts and reports share the same live data. Sign in to take your station.</p>
          <ul class="auth-features">
            <li>${icon('clipboard', 16)} One order queue for website and POS</li>
            <li>${icon('chef', 16)} Live kitchen display with sound alerts</li>
            <li>${icon('chart', 16)} Daily sales and shift reconciliation</li>
          </ul>
        </div>
        <div class="auth-visual__foot">
          <span>© ${new Date().getFullYear()} ${esc(restaurant.name)}</span>
          <a href="#/">Back to the website ${icon('arrowRight', 14)}</a>
        </div>
      </section>

      <section class="auth-panel">
        <div class="auth-card">
          <div class="auth-card__top">
            <span class="auth-avatar">${icon('lock', 20)}</span>
            <span class="badge badge--soft badge--slate">${restaurant.isOpen ? 'Restaurant open' : 'Restaurant closed'}</span>
          </div>
          <h2>Welcome back.</h2>
          <p class="auth-card__sub">Sign in with your phone number and password.</p>
          <form class="auth-form" data-login-form novalidate>
            <label class="field">
              <span>Phone number</span>
              <input class="input" type="tel" name="phone" inputmode="tel" autocomplete="username" placeholder="0100 111 2233" required>
            </label>
            <label class="field">
              <span>Password</span>
              <div class="password-wrap">
                <input class="input" type="password" name="password" autocomplete="current-password" placeholder="Your password" required>
                <button type="button" class="password-toggle" data-toggle-password aria-label="Show password">${icon('eye', 17)}</button>
              </div>
            </label>
            <p class="auth-error" data-login-error hidden></p>
            <button type="submit" class="btn btn--primary btn--lg btn--block">Sign in ${icon('arrowRight', 17)}</button>
          </form>

          <div class="auth-divider"><span>or use a demo account</span></div>
          <div class="demo-accounts">
            ${demoAccounts.map((account) => {
              const meta = ROLE_META[account.role];
              return `
                <button type="button" class="demo-account" data-demo-phone="${account.phone}" data-demo-password="${account.password}">
                  <span class="demo-account__icon demo-account__icon--${meta.tone}">${icon(
                    account.role === 'owner' ? 'shield' : account.role === 'manager' ? 'settings' : account.role === 'cashier' ? 'wallet' : 'chef', 18
                  )}</span>
                  <span class="demo-account__copy">
                    <strong>${meta.label}</strong>
                    <small>${esc(account.name)}</small>
                  </span>
                  <span class="demo-account__arrow">${icon('arrowUpRight', 14)}</span>
                </button>
              `;
            }).join('')}
          </div>
          <a href="#/demo" class="auth-demo-link">${icon('users', 14)} Compare all five role views ${icon('arrowRight', 13)}</a>
          <p class="auth-note">${icon('info', 13)} Demo accounts are prefilled for this prototype. Staff data lives in this browser only.</p>
        </div>
        <p class="auth-footer">Restaurant Management System · interactive prototype</p>
      </section>
    </div>
  `;

  const form = root.querySelector('[data-login-form]');
  const errorEl = root.querySelector('[data-login-error]');

  const go = (member) => {
    const allowedNext = query.next && areaAllowed(member.role, query.next) ? query.next : null;
    location.hash = allowedNext ? `#${allowedNext}` : defaultRoute(member.role);
  };

  const attempt = (phone, password) => {
    const result = login(phone, password);
    if (!result.ok) {
      errorEl.hidden = false;
      errorEl.textContent = result.message;
      return;
    }
    toast(`${greeting()}, ${result.staff.name.split(' ')[0]}.`, { type: 'success' });
    go(result.staff);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    attempt(String(data.get('phone')), String(data.get('password')));
  });

  root.querySelectorAll('[data-demo-phone]').forEach((button) => {
    button.addEventListener('click', () => {
      attempt(button.dataset.demoPhone, button.dataset.demoPassword);
    });
  });

  root.querySelector('[data-toggle-password]').addEventListener('click', (event) => {
    const input = form.querySelector('[name="password"]');
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    event.currentTarget.innerHTML = icon(isPassword ? 'eye' : 'lock', 17);
    event.currentTarget.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
  });

  form.addEventListener('input', () => {
    errorEl.hidden = true;
  });

  return null;
}
