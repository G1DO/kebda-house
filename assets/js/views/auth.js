import { brandGlyph } from '../layout.js';
import { icon } from '../icons.js';
import { getRestaurant, login, currentStaff } from '../store.js';
import { ROLE_META, staffCan } from '../data.js';
import { esc, fmtPhone, greeting } from '../utils.js';
import { toast } from '../ui.js';
import { tt, labelOf, langToggleHtml, pickText } from '../i18n.js';

function defaultRoute(role) {
  if (role === 'kitchen') return '#/kds';
  if (role === 'cashier') return '#/pos';
  return '#/admin';
}

export function areaAllowed(staffOrRole, path) {
  const staff = typeof staffOrRole === 'string' ? { role: staffOrRole } : staffOrRole;
  if (!staff) return false;
  if (path.startsWith('/admin')) {
    return ['dashboard', 'orders', 'menu', 'pos', 'kds', 'shifts', 'reports', 'customers', 'staff_view', 'settings_view']
      .some((cap) => staffCan(staff, cap));
  }
  if (path.startsWith('/pos')) return staffCan(staff, 'pos');
  if (path.startsWith('/kds')) return staffCan(staff, 'kds');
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
    { role: 'owner', phone: '01001112233', password: 'owner123', name: 'Ahmed El-Sayed', nameAr: 'أحمد السيد' },
    { role: 'manager', phone: '01112223344', password: 'manager123', name: 'Mona Khalil', nameAr: 'منى خليل' },
    { role: 'cashier', phone: '01223334455', password: 'cashier123', name: 'Karim Adel', nameAr: 'كريم عادل' },
    { role: 'kitchen', phone: '01554445566', password: 'kitchen123', name: 'Hany Mostafa', nameAr: 'هاني مصطفى' },
  ];

  document.body.className = 'area-auth';
  root.innerHTML = `
    <div class="auth-page">
      <div class="auth-lang">${langToggleHtml()}</div>
      <section class="auth-visual">
        <a class="auth-brand brand-link" href="#/">${brandGlyph(40)}<span class="brand__text brand__text--light"><strong>${esc(pickText(restaurant, 'name'))}</strong><small>${tt('Restaurant operations', 'تشغيل المطعم')}</small></span></a>
        <div class="auth-visual__art">
          <span class="auth-visual__ring"></span>
          <img src="assets/img/food/platter.svg" alt="${tt('Mixed grill platter illustration', 'رسم طبق مشكل')}">
          <span class="auth-sticker auth-sticker--one">${icon('flame', 15)} ${tt('One kitchen, one queue', 'مطبخ واحد وقائمة واحدة')}</span>
          <span class="auth-sticker auth-sticker--two">${icon('wifi', 15)} ${tt('Live across every screen', 'مباشر على كل الشاشات')}</span>
        </div>
        <div class="auth-visual__copy">
          <p class="kicker">${icon('shield', 15)} ${tt('Staff access', 'دخول الموظفين')}</p>
          <h1>${tt('The whole restaurant,', 'المطعم كله،')}<br>${tt('on one page.', 'في صفحة واحدة.')}</h1>
          <p>${tt('Orders, POS, kitchen display, shifts and reports share the same live data. Sign in to take your station.', 'الطلبات والكاشير وشاشة المطبخ والورديات والتقارير تشترك في نفس البيانات الحية. سجّل الدخول لمحطتك.')}</p>
          <ul class="auth-features">
            <li>${icon('clipboard', 16)} ${tt('One order queue for website, POS and Talabat', 'قائمة طلبات واحدة للموقع والكاشير وطلبات')}</li>
            <li>${icon('chef', 16)} ${tt('Live kitchen display with sound alerts', 'شاشة مطبخ حية مع تنبيهات صوتية')}</li>
            <li>${icon('chart', 16)} ${tt('Daily sales and shift reconciliation', 'مبيعات يومية ومطابقة ورديات')}</li>
          </ul>
        </div>
        <div class="auth-visual__foot">
          <span>© ${new Date().getFullYear()} ${esc(pickText(restaurant, 'name'))}</span>
          <a href="#/">${tt('Back to the website', 'رجوع للموقع')} ${icon('arrowRight', 14)}</a>
        </div>
      </section>

      <section class="auth-panel">
        <div class="auth-card">
          <div class="auth-card__top">
            <span class="auth-avatar">${icon('lock', 20)}</span>
            <span class="badge badge--soft badge--slate">${restaurant.isOpen && !restaurant.temporaryClosed ? tt('Restaurant open', 'المطعم مفتوح') : tt('Restaurant closed', 'المطعم مغلق')}</span>
          </div>
          <h2>${tt('Welcome back.', 'أهلاً بعودتك.')}</h2>
          <p class="auth-card__sub">${tt('Sign in with your phone number and password.', 'سجّل الدخول برقم الهاتف وكلمة المرور.')}</p>
          <form class="auth-form" data-login-form novalidate>
            <label class="field">
              <span>${tt('Phone number', 'رقم الهاتف')}</span>
              <input class="input" type="tel" name="phone" inputmode="tel" autocomplete="username" placeholder="0100 111 2233" required>
            </label>
            <label class="field">
              <span>${tt('Password', 'كلمة المرور')}</span>
              <div class="password-wrap">
                <input class="input" type="password" name="password" autocomplete="current-password" placeholder="${tt('Your password', 'كلمة مرورك')}" required>
                <button type="button" class="password-toggle" data-toggle-password aria-label="${tt('Show password', 'إظهار كلمة المرور')}">${icon('eye', 17)}</button>
              </div>
            </label>
            <p class="auth-error" data-login-error hidden></p>
            <button type="submit" class="btn btn--primary btn--lg btn--block">${tt('Sign in', 'تسجيل الدخول')} ${icon('arrowRight', 17)}</button>
          </form>

          <div class="auth-divider"><span>${tt('or use a demo account', 'أو استخدم حسابًا تجريبيًا')}</span></div>
          <div class="demo-accounts">
            ${demoAccounts.map((account) => {
              const meta = ROLE_META[account.role];
              return `
                <button type="button" class="demo-account" data-demo-phone="${account.phone}" data-demo-password="${account.password}">
                  <span class="demo-account__icon demo-account__icon--${meta.tone}">${icon(
                    account.role === 'owner' ? 'shield' : account.role === 'manager' ? 'settings' : account.role === 'cashier' ? 'wallet' : 'chef', 18
                  )}</span>
                  <span class="demo-account__copy">
                    <strong>${esc(labelOf(meta, account.role))}</strong>
                    <small>${esc(pickText(account, 'name'))}</small>
                  </span>
                  <span class="demo-account__arrow">${icon('arrowUpRight', 14)}</span>
                </button>
              `;
            }).join('')}
          </div>
          <a href="#/demo" class="auth-demo-link">${icon('users', 14)} ${tt('Compare all five role views', 'قارن كل أدوار العرض')} ${icon('arrowRight', 13)}</a>
          <p class="auth-note">${icon('info', 13)} ${tt('Demo accounts are prefilled for this prototype. Staff data lives in this browser only.', 'حسابات العرض مجهزة مسبقًا. بيانات الموظفين في هذا المتصفح فقط.')}</p>
        </div>
        <p class="auth-footer">${tt('Restaurant Management System · interactive prototype', 'نظام إدارة مطعم · نموذج تفاعلي')}</p>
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
    toast(`${greeting()}, ${pickText(result.staff, 'name').split(' ')[0]}.`, { type: 'success' });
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
    event.currentTarget.setAttribute('aria-label', isPassword ? tt('Hide password', 'إخفاء كلمة المرور') : tt('Show password', 'إظهار كلمة المرور'));
  });

  form.addEventListener('input', () => {
    errorEl.hidden = true;
  });

  return null;
}
