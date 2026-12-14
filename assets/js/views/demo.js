import { customerHeader, customerFooter } from '../layout.js';
import { icon } from '../icons.js';
import { getRestaurant, currentStaff, login, logout } from '../store.js';
import { ROLE_META, CAP_LABELS, can } from '../data.js';
import { esc, initials } from '../utils.js';
import { toast } from '../ui.js';
import { navigate } from '../router.js';
import { tt, pickText, labelOf } from '../i18n.js';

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
    labelAr: 'العميل',
    icon: 'monitor',
    tone: 'cream',
    blurb: 'The public restaurant website. No account, no staff tools — just the menu and an order.',
    blurbAr: 'موقع المطعم العام. بدون حساب أو أدوات موظفين — المنيو والطلب فقط.',
    bullets: ['Browse the menu and build a custom order', 'Guest checkout with delivery or pickup', 'Track the order live until it is completed'],
    bulletsAr: ['تصفح المنيو وابنِ طلبك المخصص', 'إتمام الطلب كضيف مع توصيل أو استلام', 'تتبع الطلب مباشرة حتى الاكتمال'],
    action: 'Open customer site',
    actionAr: 'افتح موقع العميل',
    href: '#/',
    note: 'No sign-in required',
    noteAr: 'بدون تسجيل دخول',
  },
  {
    key: 'owner',
    label: 'Owner',
    labelAr: 'المالك',
    icon: 'shield',
    tone: 'brick',
    blurb: 'Full control of the restaurant. Everything the other roles can do, plus staff and settings.',
    blurbAr: 'تحكم كامل في المطعم. كل ما يمكن للأدوار الأخرى فعله، بالإضافة للموظفين والإعدادات.',
    bullets: ['Every dashboard, order, menu and report screen', 'Staff accounts, roles and restaurant settings', 'Open or close the restaurant and manage data'],
    bulletsAr: ['كل شاشات اللوحة والطلبات والمنيو والتقارير', 'حسابات الموظفين والأدوار وإعدادات المطعم', 'فتح أو إغلاق المطعم وإدارة البيانات'],
    phone: '01001112233',
    password: 'owner123',
    note: 'Full access',
    noteAr: 'صلاحية كاملة',
  },
  {
    key: 'manager',
    label: 'Manager',
    labelAr: 'المدير',
    icon: 'settings',
    tone: 'amber',
    blurb: 'Runs day-to-day operations: menu, orders, shifts, customers and reports. Staff access is granted per person.',
    blurbAr: 'يدير التشغيل اليومي: المنيو والطلبات والورديات والعملاء والتقارير. صلاحية الموظفين تُمنح لكل شخص.',
    bullets: ['Manage menu, orders, discounts and cancellations', 'Open/close shifts and review reports', 'Individual permissions can be added or removed per staff account'],
    bulletsAr: ['إدارة المنيو والطلبات والخصومات والإلغاءات', 'فتح/إغلاق الورديات ومراجعة التقارير', 'يمكن منح أو سحب صلاحيات فردية لكل حساب موظف'],
    phone: '01112223344',
    password: 'manager123',
    note: 'Operations',
    noteAr: 'التشغيل',
  },
  {
    key: 'cashier',
    label: 'Cashier',
    labelAr: 'الكاشير',
    icon: 'wallet',
    tone: 'blue',
    blurb: 'Works the POS and cash drawer. Sees orders and shifts, records payments, but cannot edit the menu.',
    blurbAr: 'يعمل على الكاشير ودرج النقدية. يرى الطلبات والورديات ويسجل المدفوعات، لكنه لا يعدل المنيو.',
    bullets: ['Create POS sales and take cash/card payment', 'Open, run and close their cashier shift', 'No menu editing, refunds, cancellations or financial reports'],
    bulletsAr: ['إنشاء مبيعات الكاشير وتحصيل كاش/بطاقة', 'فتح وتشغيل وإغلاق وردية الكاشير', 'بدون تعديل منيو أو استرداد أو إلغاء أو تقارير مالية'],
    phone: '01223334455',
    password: 'cashier123',
    note: 'POS & cash',
    noteAr: 'الكاشير والنقدية',
  },
  {
    key: 'kitchen',
    label: 'Kitchen',
    labelAr: 'المطبخ',
    icon: 'chef',
    tone: 'green',
    blurb: 'The shared kitchen display only. Sees preparation queue and updates tickets — nothing financial.',
    blurbAr: 'شاشة المطبخ المشتركة فقط. يرى قائمة التحضير ويحدث التذاكر — بدون أي بيانات مالية.',
    bullets: ['Incoming, preparing and ready tickets', 'Timers, delays and sound alert', 'Accept/prepare, mark ready and hand off'],
    bulletsAr: ['تذاكر واردة وقيد التحضير وجاهزة', 'مؤقتات وتأخير وتنبيه صوتي', 'قبول/تحضير ثم جاهز وتسليم'],
    phone: '01554445566',
    password: 'kitchen123',
    note: 'Kitchen display',
    noteAr: 'شاشة المطبخ',
  },
];

const COVERAGE = [
  {
    icon: 'monitor',
    title: 'Customer website',
    titleAr: 'موقع العملاء',
    items: ['Menu with photos, prices, sizes and extras', 'Website-only offers and coupon codes', 'Guest delivery or pickup, preferred time, live tracking', 'WhatsApp, phone, address and a responsive layout'],
    itemsAr: ['منيو بالصور والأسعار والأحجام والإضافات', 'عروض وكوبونات للموقع فقط', 'توصيل أو استلام كضيف، وقت مفضل، وتتبع حي', 'واتساب وهاتف وعنوان وتصميم متجاوب'],
    href: '#/menu',
    link: 'Open menu',
    linkAr: 'افتح المنيو',
  },
  {
    icon: 'book',
    title: 'Menu & restaurant info',
    titleAr: 'المنيو وبيانات المطعم',
    items: ['Add, edit, hide, archive and restore categories/products', 'Photos, descriptions, prices, sizes, extras and availability', 'Website-only percentage/fixed offers, coupon expiry and minimum order', 'Delivery areas or flat fee, minimum order, prep/ETA times; changes reach website and POS'],
    itemsAr: ['إضافة وتعديل وإخفاء وأرشفة واستعادة الأقسام/المنتجات', 'صور ووصف وأسعار وأحجام وإضافات وتوفر', 'عروض الموقع فقط بنسبة أو مبلغ، مع انتهاء وحد أدنى للكوبون', 'مناطق توصيل أو رسوم ثابتة وحد أدنى ووقت تحضير/توصيل؛ والتغييرات تصل للموقع والكاشير'],
    href: '#/admin/menu',
    link: 'Open menu manager',
    linkAr: 'افتح إدارة المنيو',
  },
  {
    icon: 'clipboard',
    title: 'Shared order management',
    titleAr: 'إدارة طلبات مشتركة',
    items: ['Website, POS and Talabat in one queue', 'Search by number/phone and filter by date/source/type/status', 'Full status flow with rejection/cancellation reasons and price snapshots', 'Talabat reference, menu mapping, availability/closure sync, status push and separate settlement'],
    itemsAr: ['الموقع والكاشير وطلبات في قائمة واحدة', 'بحث بالرقم/الهاتف وفلترة بالتاريخ/المصدر/النوع/الحالة', 'مسار حالات كامل مع أسباب الرفض/الإلغاء وتثبيت الأسعار', 'مرجع طلبات وربط منيو ومزامنة إتاحة/إغلاق وإرسال حالة وتسوية منفصلة'],
    href: '#/admin/orders',
    link: 'Open orders',
    linkAr: 'افتح الطلبات',
  },
  {
    icon: 'wallet',
    title: 'Cashier POS & receipts',
    titleAr: 'كاشير ونظام إيصالات',
    items: ['Dine-in, takeaway and delivery from the same menu', 'Staff-authorised discounts only — no website coupons', 'Cash and card terminal approval with a reference', 'Two receipts with printer model, paper width, auto-print option and tax line; reprint freely'],
    itemsAr: ['صالة وتيك أواي وتوصيل من نفس المنيو', 'خصومات الموظفين فقط — بدون كوبونات الموقع', 'كاش وموافقة ماكينة البطاقة مع مرجع', 'إيصالان مع موديل الطابعة وعرض الورق وخيار الطباعة التلقائية وسطر الضريبة؛ وإعادة طباعة'],
    href: '#/pos',
    link: 'Open POS',
    linkAr: 'افتح الكاشير',
  },
  {
    icon: 'chef',
    title: 'Kitchen display',
    titleAr: 'شاشة المطبخ',
    items: ['One shared screen for all channels', 'Items, quantities, sizes, extras and notes', 'Waiting timers, late highlighting and sound alert', 'Accept, start preparing, mark ready and hand off'],
    itemsAr: ['شاشة مشتركة واحدة لكل القنوات', 'الأصناف والكميات والأحجام والإضافات والملاحظات', 'مؤقتات انتظار وإبراز التأخير وتنبيه صوتي', 'قبول وبدء التحضير وتحديد كجاهز وتسليم'],
    href: '#/kds',
    link: 'Open kitchen display',
    linkAr: 'افتح شاشة المطبخ',
  },
  {
    icon: 'card',
    title: 'Payments & Talabat',
    titleAr: 'المدفوعات وطلبات',
    items: ['Paymob online success/failure/pending/cancelled and retry', 'Paid only after confirmation, no duplicate orders', 'Refund recorded manually or through Paymob (demo); no card data stored', 'Talabat import, duplicate guard, status sync and separate settlement'],
    itemsAr: ['Paymob أونلاين نجاح/فشل/معلق/ملغي وإعادة المحاولة', 'الدفع بعد التأكيد فقط، بدون طلبات مكررة', 'استرداد يدوي أو عبر Paymob (تجريبي)؛ بدون تخزين بيانات البطاقة', 'استيراد طلبات وحماية تكرار ومزامنة حالة وتسوية منفصلة'],
    href: '#/admin/orders',
    link: 'Try Talabat import',
    linkAr: 'جرب استيراد طلبات',
  },
  {
    icon: 'shield',
    title: 'Staff, shifts & permissions',
    titleAr: 'الموظفون والورديات والصلاحيات',
    items: ['Owner, manager, cashier and kitchen roles', 'Role defaults plus individual grant/deny permissions per person', 'Staff cannot change their own permissions; only staff-permitted Admins can', 'Shift open/close, cash in/out, expenses, variance and audit log'],
    itemsAr: ['أدوار المالك والمدير والكاشير والمطبخ', 'صلاحيات افتراضية للدور مع منح/سحب فردي لكل شخص', 'الموظف لا يغير صلاحياته بنفسه؛ فقط مدير يملك صلاحية الموظفين', 'فتح/إغلاق وردية وكاش داخل/خارج ومصروفات وفرق وسجل تدقيق'],
    href: '#/admin/staff',
    link: 'Open staff & roles',
    linkAr: 'افتح الموظفين والصلاحيات',
  },
  {
    icon: 'chart',
    title: 'Reports & settings',
    titleAr: 'التقارير والإعدادات',
    items: ['Sales by day/source/type/payment method', 'Best sellers, statuses, cancellations and discounts', 'Shift summaries, cash differences and CSV export', 'Restaurant, delivery, tax display, receipts/printing, notifications and backups'],
    itemsAr: ['المبيعات حسب اليوم/المصدر/النوع/طريقة الدفع', 'الأكثر مبيعًا والحالات والإلغاءات والخصومات', 'ملخصات الورديات وفروق النقدية وتصدير CSV', 'المطعم والتوصيل وعرض الضريبة والإيصالات/الطباعة والتنبيهات والنسخ الاحتياطي'],
    href: '#/admin/reports',
    link: 'Open reports',
    linkAr: 'افتح التقارير',
  },
  {
    icon: 'clipboard',
    title: 'Launch checks & client inputs',
    titleAr: 'فحوصات الإطلاق ومدخلات العميل',
    items: ['Printer model, paper width and auto-print confirmation', 'Tax wording, tax number and Paymob merchant account', 'Talabat partner approval and technical onboarding', 'Device, hosting, data ownership and staff handover checks'],
    itemsAr: ['تأكيد موديل الطابعة وعرض الورق والطباعة التلقائية', 'صيغة الضريبة والرقم الضريبي وحساب Paymob', 'موافقة طلبات والتأهيل التقني', 'فحوصات الأجهزة والاستضافة وملكية البيانات وتسليم الموظفين'],
    href: '#/admin/settings',
    link: 'Open settings',
    linkAr: 'افتح الإعدادات',
  },
  {
    icon: 'globe',
    title: 'Arabic & English',
    titleAr: 'العربية والإنجليزية',
    items: ['One-click language switch across the whole system', 'Full RTL layout and Arabic typography', 'Arabic menu, categories, options, receipts and messages', 'Works on mobile, tablet and desktop'],
    itemsAr: ['تبديل اللغة بضغطة واحدة في كل النظام', 'تخطيط RTL كامل وخطوط عربية', 'منيو وأقسام وخيارات وإيصالات ورسائل بالعربي', 'يعمل على الموبايل والتابلت والكمبيوتر'],
    href: '#/demo',
    link: 'Switch language above',
    linkAr: 'بدّل اللغة من الأعلى',
    toggle: true,
  },
];

const SCOPE_EXCLUSIONS = [
  ['Inventory, recipes, stock deduction, purchasing or waste tracking', 'المخزون والوصفات والخصم الآلي من المخزون والمشتريات والهالك'],
  ['Full accounting, payroll or tax filing', 'المحاسبة الكاملة والرواتب والإقرارات الضريبية'],
  ['Multiple branches, driver app or live driver tracking', 'فروع متعددة أو تطبيق سواق أو تتبع مباشر'],
  ['Customer mobile app, loyalty programme or table reservations', 'تطبيق عملاء أو برنامج ولاء أو حجز طاولات'],
  ['QR table ordering, extra kitchen stations or offline POS', 'طلب بالـ QR أو محطات مطبخ إضافية أو كاشير دون إنترنت'],
  ['Split payments, kitchen-ticket printing or automatic WhatsApp/SMS', 'دفع مقسم أو طباعة تذاكر مطبخ أو واتساب/SMS تلقائي'],
  ['Direct Paymob terminal connection, if the provider does not support it', 'الربط المباشر بماكينة Paymob إذا لم يدعمه المزود'],
  ['Importing existing products, customers or order history', 'استيراد منتجات أو عملاء أو سجل طلبات قديم'],
  ['Extra languages, custom reports, special order rules or extra training/support', 'لغات إضافية أو تقارير مخصصة أو قواعد طلب خاصة أو تدريب/دعم إضافي'],
  ['Content writing, translation or photo editing', 'كتابة المحتوى أو الترجمة أو تعديل الصور'],
  ['Government/third-party e-invoicing connection', 'ربط بمنظومة الفاتورة الإلكترونية الحكومية'],
];

function currentRoleCard(staff) {
  if (!staff) return '';
  const meta = ROLE_META[staff.role];
  const home = ROLE_HOME[staff.role] || '/admin';
  return `
    <div class="demo-session">
      <span class="avatar avatar--${meta.tone}">${esc(initials(staff.name))}</span>
      <div class="demo-session__copy">
        <span>${tt('Currently signed in as', 'مسجل الدخول الآن كـ')}</span>
        <strong>${esc(pickText(staff, 'name'))} <span class="badge badge--soft badge--${meta.tone}">${esc(labelOf(meta, staff.role))}</span></strong>
      </div>
      <a href="#${home}" class="btn btn--ghost btn--sm">${tt('Continue to', 'انتقل إلى')} ${esc(labelOf(meta, staff.role))} ${icon('arrowRight', 14)}</a>
      <button type="button" class="link-btn link-btn--muted" data-demo-logout>${tt('Sign out', 'تسجيل الخروج')}</button>
    </div>
  `;
}

function roleCard(role, staff) {
  const isCustomer = role.key === 'customer';
  const isCurrent = staff && staff.role === role.key;
  const bullets = tt(role.bullets.join('|'), role.bulletsAr.join('|')).split('|');
  return `
    <article class="demo-role demo-role--${role.tone} ${isCurrent ? 'is-current' : ''}">
      <div class="demo-role__top">
        <span class="demo-role__icon">${icon(role.icon, 22)}</span>
        <span class="demo-role__tag">${esc(tt(role.note, role.noteAr))}</span>
        ${isCurrent ? `<span class="demo-role__now">${tt('You are here', 'أنت هنا')}</span>` : ''}
      </div>
      <h3>${esc(tt(role.label, role.labelAr))}</h3>
      <p class="demo-role__blurb">${esc(tt(role.blurb, role.blurbAr))}</p>
      <ul class="demo-role__list">
        ${bullets.map((bullet) => `<li>${icon('check', 13)} ${esc(bullet)}</li>`).join('')}
      </ul>
      ${isCustomer ? `
        <a href="${role.href}" class="btn btn--dark btn--block">${icon('arrowRight', 15)} ${esc(tt(role.action, role.actionAr))}</a>
      ` : `
        <div class="demo-role__login">
          <span>${esc(role.phone)} &nbsp;/&nbsp; ${esc(role.password)}</span>
          <button type="button" class="btn btn--primary btn--block" data-role-login="${role.key}">
            ${tt('Enter as', 'ادخل كـ')} ${esc(tt(role.label, role.labelAr))} ${icon('arrowRight', 15)}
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
            <p class="kicker">${icon('users', 15)} ${tt('Demo access', 'دخول العرض')}</p>
            <h1>${tt('One restaurant.', 'مطعم واحد.')}<br><em>${tt('Five points of view.', 'خمس وجهات نظر.')}</em></h1>
            <p class="demo-hero__lede">${tt(`Every person who touches ${restaurant.name} sees a different screen. Choose a role below to jump straight into that person's experience — or compare the permissions first.`, `كل شخص يتعامل مع ${pickText(restaurant, 'name')} يرى شاشة مختلفة. اختر دورًا للدخول مباشرة لتجربته — أو قارن الصلاحيات أولًا.`)}</p>
            <div class="demo-hero__actions">
              <a href="#/" class="btn btn--ghost">${icon('monitor', 16)} ${tt('Customer website', 'موقع العميل')}</a>
              <a href="#/login" class="btn btn--dark">${icon('lock', 15)} ${tt('Normal staff sign-in', 'دخول الموظفين العادي')}</a>
            </div>
          </div>
          <div class="demo-hero__flow" aria-label="${tt('Order journey', 'رحلة الطلب')}">
            <span class="demo-flow-chip">${icon('monitor', 15)} ${tt('Customer orders', 'العميل يطلب')}</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('clipboard', 15)} ${tt('Shared queue', 'قائمة مشتركة')}</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('chef', 15)} ${tt('Kitchen prepares', 'المطبخ يحضر')}</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('wallet', 15)} ${tt('Cashier settles', 'الكاشير يحصّل')}</span>
            <span class="demo-flow-line"></span>
            <span class="demo-flow-chip">${icon('chart', 15)} ${tt('Owner reviews', 'المالك يراجع')}</span>
          </div>
        </div>
      </section>

      <section class="demo-roles-section">
        <div class="container">
          ${currentRoleCard(staff)}
          <div class="demo-role-grid">
            ${DEMO_ROLES.map((role) => roleCard(role, staff)).join('')}
          </div>
          <p class="demo-hint">${icon('info', 14)} ${tt('In this prototype each "Enter as" button switches the demo session instantly. There is no real authentication server, and staff data lives only in this browser.', 'في هذا النموذج كل زر «ادخل كـ» يبدل جلسة العرض فورًا. لا يوجد خادم مصادقة حقيقي، وبيانات الموظفين في هذا المتصفح فقط.')}</p>
        </div>
      </section>

      <section class="demo-coverage-section" id="coverage">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="kicker">${icon('checkCircle', 14)} ${tt('Requirement coverage', 'تغطية المتطلبات')}</p>
              <h2>${tt('Everything in the agreed scope, clickable.', 'كل ما في النطاق المتفق عليه، قابل للتجربة.')}</h2>
              <p class="section-head__sub">${tt('Use this map to walk the client through every requirement in the two scope documents.', 'استخدم هذه الخريطة لشرح كل متطلب في مستندي النطاق للعميل.')}</p>
            </div>
            <span class="badge badge--soft badge--green">${icon('checkCircle', 13)} ${tt('Frontend demo', 'عرض واجهة أمامية')}</span>
          </div>
          <div class="coverage-grid">
            ${COVERAGE.map((group) => `
              <article class="coverage-card">
                <div class="coverage-card__top">
                  <span class="coverage-card__icon">${icon(group.icon, 20)}</span>
                  <h3>${esc(tt(group.title, group.titleAr))}</h3>
                </div>
                <ul>
                  ${(tt(group.items.join('|'), group.itemsAr.join('|')).split('|')).map((item) => `<li>${icon('check', 12)} <span>${esc(item)}</span></li>`).join('')}
                </ul>
                ${group.toggle
                  ? `<button type="button" class="link-btn link-btn--muted" data-lang-toggle>${esc(tt(group.link, group.linkAr))} ${icon('globe', 13)}</button>`
                  : `<a href="${group.href}" class="link-btn link-btn--muted">${esc(tt(group.link, group.linkAr))} ${icon('arrowRight', 13)}</a>`}
              </article>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="demo-walkthrough-section">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="kicker">${tt('Suggested 4-minute walkthrough', 'جولة مقترحة في 4 دقائق')}</p>
              <h2>${tt('Place an order, cook it, settle it, review it.', 'اطلب، حضر، حصّل، راجع.')}</h2>
            </div>
          </div>
          <ol class="walkthrough">
            <li><span>01</span><div><strong>${tt('Customer orders', 'العميل يطلب')}</strong><p>${tt('Open the menu, customise a sandwich, apply WELCOME10, choose delivery and place an order. Try paying online and decline once, then retry from the order page.', 'افتح المنيو، خصص ساندوتش، طبق WELCOME10، اختر التوصيل واطلب. جرب الدفع الأونلاين وارفض مرة ثم أعد المحاولة من صفحة الطلب.')}</p></div><a href="#/menu">${tt('Menu', 'المنيو')}</a></li>
            <li><span>02</span><div><strong>${tt('Kitchen prepares', 'المطبخ يحضر')}</strong><p>${tt('Switch to Kitchen, accept the ticket, start preparing and mark ready. Watch the waiting timer and sound alert.', 'انتقل للمطبخ، اقبل التذكرة، ابدأ التحضير وحددها جاهزة. راقب المؤقت والتنبيه الصوتي.')}</p></div><a href="#/kds">${tt('Kitchen', 'المطبخ')}</a></li>
            <li><span>03</span><div><strong>${tt('Cashier sells & prints', 'الكاشير يبيع ويطبع')}</strong><p>${tt('Open POS, create a card sale, approve the terminal with a reference, then print both receipts. Reprint from Recent without a new sale.', 'افتح الكاشير، أنشئ بيع بطاقة، وافق على الماكينة مع مرجع، ثم اطبع النسختين. أعد الطباعة من الأخيرة بدون بيع جديد.')}</p></div><a href="#/pos">${tt('POS', 'الكاشير')}</a></li>
            <li><span>04</span><div><strong>${tt('Manager reviews', 'المدير يراجع')}</strong><p>${tt('Check the live board, Talabat import, reports by source/payment, shifts and the audit log. Then switch to العربية to show the full RTL experience.', 'راجع اللوحة الحية واستيراد طلبات والتقارير حسب المصدر/الدفع والورديات وسجل التدقيق. ثم بدّل للعربية لعرض RTL كامل.')}</p></div><a href="#/admin">${tt('Dashboard', 'اللوحة')}</a></li>
          </ol>
        </div>
      </section>

      <section class="demo-matrix-section">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="kicker">${tt('Who can do what', 'من يفعل ماذا')}</p>
              <h2>${tt('The same rules, visible at a glance.', 'نفس القواعد، واضحة بنظرة.')}</h2>
            </div>
            <span class="badge badge--soft badge--slate">${icon('shield', 13)} ${tt('Role defaults + per-person overrides', 'افتراضي الدور + صلاحيات فردية')}</span>
          </div>
          <div class="table-wrap demo-matrix">
            <table class="table">
              <thead>
                <tr>
                  <th>${tt('Capability', 'الصلاحية')}</th>
                  ${['owner', 'manager', 'cashier', 'kitchen'].map((roleKey) => `<th>${esc(labelOf(ROLE_META[roleKey], roleKey))}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${CAP_LABELS.map(([cap, label, labelAr]) => `
                  <tr>
                    <td>${esc(tt(label, labelAr))}</td>
                    ${['owner', 'manager', 'cashier', 'kitchen'].map((roleKey) => `<td>${can(roleKey, cap) ? `<span class="matrix-yes">${icon('check', 14)}</span>` : `<span class="matrix-no">${icon('x', 13)}</span>`}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <p class="table-note">${icon('info', 14)} ${tt('This table shows role defaults. Open Staff & roles to grant or remove capabilities for one person. Staff cannot change their own permissions, and sensitive actions are recorded in the activity log. In production these rules must also be enforced on the server.', 'هذا الجدول يعرض صلاحيات الدور الافتراضية. افتح الموظفين والصلاحيات لمنح أو سحب صلاحيات لشخص واحد. الموظف لا يغير صلاحياته بنفسه، والإجراءات الحساسة تُسجل في سجل النشاط. في الإنتاج يجب تطبيقها على الخادم أيضًا.')}</p>
        </div>
      </section>

      <section class="demo-exclusions-section">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="kicker">${icon('info', 14)} ${tt('Scope boundaries', 'حدود النطاق')}</p>
              <h2>${tt('Deliberately not included.', 'غير مشمول بقصد.')}</h2>
              <p class="section-head__sub">${tt('These stay outside the starting scope unless the restaurant selects them separately.', 'هذه خارج النطاق الأساسي إلا إذا اختارها المطعم بشكل منفصل.')}</p>
            </div>
          </div>
          <ul class="scope-exclusions">
            ${SCOPE_EXCLUSIONS.map(([en, ar]) => `<li>${icon('x', 12)} <span>${esc(tt(en, ar))}</span></li>`).join('')}
          </ul>
        </div>
      </section>

      <section class="demo-cta-band">
        <div class="container demo-cta-band__inner">
          <div>
            <p class="kicker">${tt('Ready to try it?', 'جاهز للتجربة؟')}</p>
            <h2>${tt('Start as the customer,', 'ابدأ كعميل،')}<br>${tt('then switch to the kitchen.', 'ثم انتقل للمطبخ.')}</h2>
            <p>${tt('The fastest demo is two tabs: place a website order, then watch it arrive on the kitchen screen.', 'أسرع عرض هو تبويبان: اطلب من الموقع ثم شاهد الطلب يصل لشاشة المطبخ.')}</p>
          </div>
          <div class="demo-cta-band__actions">
            <a href="#/" class="btn btn--cream btn--lg">${tt('Open the customer site', 'افتح موقع العميل')} ${icon('arrowRight', 17)}</a>
            <button type="button" class="btn btn--outline-cream btn--lg" data-role-login="kitchen">${icon('chef', 17)} ${tt('Enter as Kitchen', 'ادخل كمطبخ')}</button>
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
      toast(tt(`Now viewing as ${role.label}.`, `أنت الآن تشاهد كـ ${role.labelAr}.`), { type: 'success' });
      navigate(ROLE_HOME[role.key] || '/admin');
    });
  });

  const logoutButton = root.querySelector('[data-demo-logout]');
  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      logout();
      toast(tt('Signed out of the demo role.', 'تم تسجيل الخروج من دور العرض.'), { type: 'info' });
      navigate('/demo');
    });
  }

  return null;
}
