import { addDays, dayKey, endOfDay, startOfDay } from './utils.js';

export const DB_KEY = 'kebda_house_db_v4';
export const SESSION_KEY = 'kebda_house_session_v4';

export const ART = {
  kebda: 'assets/img/food/kebda.svg',
  sausage: 'assets/img/food/sausage.svg',
  hawawshi: 'assets/img/food/hawawshi.svg',
  platter: 'assets/img/food/platter.svg',
  fries: 'assets/img/food/fries.svg',
  drink: 'assets/img/food/drink.svg',
};

export const CATEGORY_ART = {
  kebda: 'kebda',
  sausage: 'sausage',
  hawawshi: 'hawawshi',
  platters: 'platter',
  sides: 'fries',
  drinks: 'drink',
};

export const STATUS = {
  new: { label: 'New', labelAr: 'جديد', tone: 'red', customer: 'Order received', customerAr: 'تم استلام الطلب', step: 0 },
  accepted: { label: 'Accepted', labelAr: 'تم القبول', tone: 'blue', customer: 'Order confirmed', customerAr: 'تم تأكيد الطلب', step: 1 },
  preparing: { label: 'Preparing', labelAr: 'قيد التحضير', tone: 'amber', customer: 'In the kitchen', customerAr: 'في المطبخ', step: 2 },
  ready: { label: 'Ready', labelAr: 'جاهز', tone: 'green', customer: 'Ready for pickup', customerAr: 'جاهز للاستلام', step: 3 },
  out_for_delivery: { label: 'Out for delivery', labelAr: 'في الطريق', tone: 'violet', customer: 'On the way', customerAr: 'في الطريق إليك', step: 4 },
  completed: { label: 'Completed', labelAr: 'مكتمل', tone: 'slate', customer: 'Completed', customerAr: 'مكتمل', step: 5 },
  cancelled: { label: 'Cancelled', labelAr: 'ملغي', tone: 'slate', customer: 'Cancelled', customerAr: 'ملغي', step: -1 },
  rejected: { label: 'Rejected', labelAr: 'مرفوض', tone: 'red', customer: 'Rejected', customerAr: 'مرفوض', step: -1 },
};

export const ACTIVE_STATUSES = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery'];
export const KITCHEN_STATUSES = ['new', 'accepted', 'preparing', 'ready'];
export const OPEN_STATUSES = ['new', 'accepted', 'preparing', 'ready'];

export const ORDER_TYPES = {
  delivery: { label: 'Delivery', labelAr: 'توصيل', icon: 'bike' },
  pickup: { label: 'Pickup', labelAr: 'استلام', icon: 'bag' },
  'dine-in': { label: 'Dine-in', labelAr: 'في الصالة', icon: 'utensils' },
  takeaway: { label: 'Takeaway', labelAr: 'تيك أواي', icon: 'package' },
};

export const SOURCES = {
  website: { label: 'Website', labelAr: 'الموقع', icon: 'monitor' },
  pos: { label: 'POS', labelAr: 'الكاشير', icon: 'wallet' },
  talabat: { label: 'Talabat', labelAr: 'طلبات', icon: 'bike' },
};

export const PAYMENT_METHODS = {
  cash: { label: 'Cash', labelAr: 'كاش', icon: 'cash' },
  card: { label: 'Card terminal', labelAr: 'بطاقة — الماكينة', icon: 'card' },
  online: { label: 'Paymob online', labelAr: 'دفع أونلاين Paymob', icon: 'shield' },
  talabat: { label: 'Talabat settlement', labelAr: 'تسوية طلبات', icon: 'bike' },
};

export const PAYMENT_STATUS = {
  pending: { label: 'Pending', labelAr: 'معلق', tone: 'amber' },
  paid: { label: 'Paid', labelAr: 'مدفوع', tone: 'green' },
  failed: { label: 'Failed', labelAr: 'فشل', tone: 'red' },
  cancelled: { label: 'Cancelled', labelAr: 'ملغي', tone: 'slate' },
  refunded: { label: 'Refunded', labelAr: 'مسترد', tone: 'violet' },
};

export const ROLE_META = {
  owner: {
    label: 'Owner',
    labelAr: 'المالك',
    blurb: 'Full access to menu, orders, staff, shifts, reports and settings.',
    blurbAr: 'صلاحية كاملة على المنيو والطلبات والموظفين والورديات والتقارير والإعدادات.',
    tone: 'brick',
  },
  manager: {
    label: 'Manager',
    labelAr: 'المدير',
    blurb: 'Runs the day to day: menu, orders, shifts and reports. Staff access is granted per person.',
    blurbAr: 'يدير التشغيل اليومي: المنيو والطلبات والورديات والتقارير. صلاحية الموظفين تُمنح لكل شخص على حدة.',
    tone: 'amber',
  },
  cashier: {
    label: 'Cashier',
    labelAr: 'الكاشير',
    blurb: 'Creates POS sales, takes payments and runs the cash drawer.',
    blurbAr: 'يسجل مبيعات الكاشير ويستلم المدفوعات ويدير درج النقدية.',
    tone: 'blue',
  },
  kitchen: {
    label: 'Kitchen',
    labelAr: 'المطبخ',
    blurb: 'Works the shared kitchen display and updates preparation.',
    blurbAr: 'يعمل على شاشة المطبخ المشتركة ويحدّث حالة التحضير.',
    tone: 'green',
  },
};

export const CAPABILITIES = {
  owner: ['*'],
  manager: [
    'dashboard', 'orders', 'orders_manage', 'menu', 'menu_edit', 'customers', 'staff_view',
    'shifts', 'shifts_manage', 'reports', 'pos', 'kds', 'discounts', 'refunds', 'cancel', 'print', 'payments',
  ],
  cashier: ['dashboard', 'orders', 'shifts', 'pos', 'print', 'discounts', 'payments'],
  kitchen: ['kds'],
};

export const CAP_LABELS = [
  ['dashboard', 'Open the admin overview', 'فتح النظرة العامة للإدارة'],
  ['orders', 'View the shared order list', 'عرض قائمة الطلبات المشتركة'],
  ['orders_manage', 'Accept, prepare and complete orders', 'قبول الطلبات وتحضيرها وإكمالها'],
  ['menu', 'View the menu manager', 'عرض إدارة المنيو'],
  ['menu_edit', 'Manage menu, prices, offers & availability', 'إدارة المنيو والأسعار والعروض والإتاحة'],
  ['pos', 'Open the cashier POS', 'فتح شاشة الكاشير'],
  ['kds', 'Open the shared kitchen screen', 'فتح شاشة المطبخ المشتركة'],
  ['payments', 'Record payments & mark orders paid', 'تسجيل المدفوعات وتأكيد دفع الطلبات'],
  ['discounts', 'Apply staff-authorised discounts', 'تطبيق الخصومات المصرح بها للموظفين'],
  ['cancel', 'Cancel or reject orders', 'إلغاء أو رفض الطلبات'],
  ['refunds', 'Record refunds & payment corrections', 'تسجيل المبالغ المستردة وتصحيح المدفوعات'],
  ['print', 'Print customer and restaurant receipts', 'طباعة إيصال العميل ونسخة المطعم'],
  ['shifts', 'View cashier shifts', 'عرض ورديات الكاشير'],
  ['shifts_manage', 'Open, close & reconcile shifts', 'فتح وإغلاق وتسوية الورديات'],
  ['customers', 'View customer records', 'عرض سجلات العملاء'],
  ['reports', 'View financial reports & activity', 'عرض التقارير المالية وسجل النشاط'],
  ['staff_view', 'View staff accounts', 'عرض حسابات الموظفين'],
  ['staff_manage', 'Create staff accounts & set permissions', 'إنشاء حسابات الموظفين وتحديد الصلاحيات'],
  ['settings_view', 'View & edit restaurant settings', 'عرض وتعديل إعدادات المطعم'],
];

export function can(role, capability) {
  const caps = CAPABILITIES[role] || [];
  return caps.includes('*') || caps.includes(capability);
}

/** Role defaults, plus grants/denies set on the individual staff account. */
export function staffCan(staff, capability) {
  if (!staff) return false;
  const base = CAPABILITIES[staff.role] || [];
  if (base.includes('*')) return true;
  const overrides = staff.permissionOverrides || {};
  if (Array.isArray(overrides.deny) && overrides.deny.includes(capability)) return false;
  if (Array.isArray(overrides.grant) && overrides.grant.includes(capability)) return true;
  return base.includes(capability);
}

export function customPermissionCount(staff) {
  const overrides = staff?.permissionOverrides || {};
  return (overrides.grant?.length || 0) + (overrides.deny?.length || 0);
}

const sandwichOptions = () => [
  {
    id: 'size',
    name: 'Size',
    nameAr: 'الحجم',
    type: 'single',
    required: true,
    choices: [
      { id: 'regular', name: 'Regular', nameAr: 'عادي', price: 0 },
      { id: 'large', name: 'Large', nameAr: 'كبير', price: 25 },
    ],
  },
  {
    id: 'extras',
    name: 'Extras',
    nameAr: 'إضافات',
    type: 'multi',
    required: false,
    max: 4,
    choices: [
      { id: 'cheese', name: 'Extra cheese', nameAr: 'جبنة إضافية', price: 15 },
      { id: 'tahini', name: 'Extra tahini', nameAr: 'طحينة إضافية', price: 8 },
      { id: 'egg', name: 'Fried egg', nameAr: 'بيضة مقلية', price: 12 },
      { id: 'spicy', name: 'Extra spicy', nameAr: 'حار زيادة', price: 0 },
    ],
  },
];

const platterOptions = () => [
  {
    id: 'portion',
    name: 'Portion',
    nameAr: 'الحجم',
    type: 'single',
    required: true,
    choices: [
      { id: 'one', name: 'For one', nameAr: 'فرد', price: 0 },
      { id: 'two', name: 'For two', nameAr: 'فردين', price: 120 },
    ],
  },
  {
    id: 'addons',
    name: 'Add-ons',
    nameAr: 'إضافات',
    type: 'multi',
    required: false,
    max: 3,
    choices: [
      { id: 'bread', name: 'Extra baladi bread', nameAr: 'عيش بلدي إضافي', price: 10 },
      { id: 'salad', name: 'Extra salad', nameAr: 'سلطة إضافية', price: 20 },
      { id: 'tahini', name: 'Extra tahini', nameAr: 'طحينة إضافية', price: 8 },
    ],
  },
];

function product(id, categoryId, name, description, price, art, extra = {}) {
  return {
    id,
    categoryId,
    name,
    nameAr: '',
    description,
    descriptionAr: '',
    price,
    art,
    image: ART[art],
    photoUrl: '',
    available: true,
    hidden: false,
    archived: false,
    featured: false,
    bestSeller: false,
    options: [],
    createdAt: nowMinus(60 * 24 * 120),
    ...extra,
  };
}

function nowMinus(mins) {
  return new Date(Date.now() - mins * 60000).toISOString();
}

function buildProducts() {
  return [
    product('kebda-classic', 'kebda', 'Classic Kebda Sandwich', 'Sautéed beef liver, tahini, pickles and fresh baladi bread.', 85, 'kebda', { nameAr: 'ساندوتش كبدة كلاسيك', descriptionAr: 'كبدة بقري مقلية مع طحينة ومخلل وعيش بلدي طازج.', featured: true, bestSeller: true, options: sandwichOptions() }),
    product('kebda-spicy', 'kebda', 'Spicy Kebda', 'Liver with green chili, cumin and our house spice mix.', 95, 'kebda', { nameAr: 'كبدة حارة', descriptionAr: 'كبدة مع فلفل أخضر وكمون وخلطة البهارات الخاصة.', options: sandwichOptions() }),
    product('kebda-overload', 'kebda', 'Kebda Overload', 'Double liver, melted cheese, pastrami and crispy onions.', 120, 'kebda', { nameAr: 'كبدة أوفرلود', descriptionAr: 'كبدة مزدوجة وجبنة سايحة وبسطرمة وبصل مقرمش.', options: sandwichOptions() }),
    product('kebda-meal', 'kebda', 'Kebda Meal', 'Classic kebda sandwich, fries and a soft drink.', 165, 'kebda', { nameAr: 'وجبة كبدة', descriptionAr: 'ساندوتش كبدة كلاسيك + بطاطس + مشروب غازي.', bestSeller: true, options: sandwichOptions() }),

    product('sausage-classic', 'sausage', 'Sausage Sandwich', 'Grilled beef sausage, peppers, onion and tahini.', 80, 'sausage', { nameAr: 'ساندوتش سجق', descriptionAr: 'سجق بقري مشوي مع فلفل وبصل وطحينة.', featured: true, bestSeller: true, options: sandwichOptions() }),
    product('sausage-spicy', 'sausage', 'Flaming Sausage', 'Sausage with harissa, jalapeño and smoked paprika.', 90, 'sausage', { nameAr: 'سجق حار', descriptionAr: 'سجق مع هريسة وجالابينو وبابريكا مدخنة.', options: sandwichOptions() }),
    product('sausage-egg', 'sausage', 'Sausage & Egg', 'Sausage, fried egg, cheese and tomato.', 95, 'sausage', { nameAr: 'سجق وبيض', descriptionAr: 'سجق وبيض مقلي وجبنة وطماطم.', options: sandwichOptions() }),
    product('sausage-platter', 'sausage', 'Sausage Platter', 'Grilled sausage with rice, salad and baladi bread.', 185, 'platter', { nameAr: 'طبق سجق', descriptionAr: 'سجق مشوي مع رز وسلطة وعيش بلدي.', options: platterOptions() }),

    product('hawawshi-classic', 'hawawshi', 'Classic Hawawshi', 'Minced beef, onion and peppers baked inside baladi bread.', 95, 'hawawshi', { nameAr: 'هواوشي كلاسيك', descriptionAr: 'لحم مفروم وبصل وفلفل مخبوز جوه عيش بلدي.', featured: true, bestSeller: true, options: sandwichOptions() }),
    product('hawawshi-cheese', 'hawawshi', 'Cheese Hawawshi', 'Beef filling with mozzarella and cheddar.', 115, 'hawawshi', { nameAr: 'هواوشي بالجبنة', descriptionAr: 'حشوة لحم مع موزاريلا وشيدر.', options: sandwichOptions() }),
    product('hawawshi-fire', 'hawawshi', 'Hawawshi Fire', 'Spicy beef filling with chili and a tahini drizzle.', 110, 'hawawshi', { nameAr: 'هواوشي نار', descriptionAr: 'حشوة لحم حارة مع شطة وطحينة.', options: sandwichOptions() }),

    product('platter-mixed', 'platters', 'Mixed Grill Platter', 'Kebda, sausage and kofta with rice, salad and bread.', 320, 'platter', { nameAr: 'طبق مشكل', descriptionAr: 'كبدة وسجق وكفتة مع رز وسلطة وعيش.', featured: true, options: platterOptions() }),
    product('platter-kebda', 'platters', 'Kebda Tagine', 'Slow-cooked liver in a spiced tomato tagine, served with rice.', 210, 'platter', { nameAr: 'طاجن كبدة', descriptionAr: 'كبدة مطهوة ببطء في صلصة طماطم متبلة مع رز.', options: platterOptions() }),
    product('platter-sausage', 'platters', 'Sausage Tagine', 'Sausage, peppers and onion in a rich tomato sauce.', 195, 'platter', { nameAr: 'طاجن سجق', descriptionAr: 'سجق وفلفل وبصل في صلصة طماطم غنية.', options: platterOptions() }),

    product('fries', 'sides', 'French Fries', 'Crispy golden fries with house seasoning.', 45, 'fries', { nameAr: 'بطاطس مقلية', descriptionAr: 'بطاطس ذهبية مقرمشة بتوابل البيت.', bestSeller: true }),
    product('cheese-fries', 'sides', 'Cheese Fries', 'Fries loaded with cheddar sauce and crispy onions.', 65, 'fries', { nameAr: 'بطاطس بالجبنة', descriptionAr: 'بطاطس مغطاة بصوص الشيدر وبصل مقرمش.' }),
    product('tahini-salad', 'sides', 'Tahini Salad', 'Creamy tahini, tomato, parsley and cumin.', 35, 'platter', { nameAr: 'سلطة طحينة', descriptionAr: 'طحينة كريمية وطماطم وبقدونس وكمون.' }),
    product('baladi-salad', 'sides', 'Baladi Salad', 'Tomato, cucumber, onion, parsley and lemon.', 40, 'platter', { nameAr: 'سلطة بلدي', descriptionAr: 'طماطم وخيار وبصل وبقدونس وليمون.' }),

    product('lemonade', 'drinks', 'Mint Lemonade', 'Fresh lemon, mint and crushed ice.', 40, 'drink', { nameAr: 'ليمونادة بالنعناع', descriptionAr: 'ليمون طازج ونعناع وثلج مجروش.', featured: true }),
    product('sugarcane', 'drinks', 'Sugarcane Juice', 'Cold-pressed sugarcane with a squeeze of lime.', 35, 'drink', { nameAr: 'عصير قصب', descriptionAr: 'قصب معصور بارد مع لمسة ليمون.' }),
    product('soda', 'drinks', 'Soft Drink', 'Pepsi, 7Up or Mirinda — served cold.', 25, 'drink', { nameAr: 'مشروب غازي', descriptionAr: 'بيبسي أو 7Up أو ميرندا — ساقع.' }),
    product('water', 'drinks', 'Bottled Water', 'Chilled 600ml bottle.', 15, 'drink', { nameAr: 'مياه معدنية', descriptionAr: 'زجاجة 600 مل باردة.' }),
  ];
}

function buildCategories() {
  return [
    { id: 'kebda', name: 'Kebda', nameAr: 'كبدة', description: 'Our namesake, grilled to order', descriptionAr: 'نجم المنيو، تُشوى عند الطلب', emoji: '🥘', visible: true, archived: false, sort: 1 },
    { id: 'sausage', name: 'Sausage', nameAr: 'سجق', description: 'Smoky, spicy, straight off the grill', descriptionAr: 'مدخن وحار، طازج من الشواية', emoji: '🌭', visible: true, archived: false, sort: 2 },
    { id: 'hawawshi', name: 'Hawawshi', nameAr: 'هواوشي', description: 'Stuffed baladi bread, baked crisp', descriptionAr: 'عيش بلدي محشي، مقرمش من الفرن', emoji: '🥙', visible: true, archived: false, sort: 3 },
    { id: 'platters', name: 'Platters', nameAr: 'أطباق', description: 'Big plates made for sharing', descriptionAr: 'أطباق كبيرة للمشاركة', emoji: '🍽️', visible: true, archived: false, sort: 4 },
    { id: 'sides', name: 'Sides', nameAr: 'مقبلات', description: 'The supporting cast', descriptionAr: 'اللي بيكمل الوجبة', emoji: '🍟', visible: true, archived: false, sort: 5 },
    { id: 'drinks', name: 'Drinks', nameAr: 'مشروبات', description: 'Cold things to cool the fire', descriptionAr: 'حاجات ساقعة تكسر الحرارة', emoji: '🥤', visible: true, archived: false, sort: 6 },
  ];
}

function buildStaff() {
  return [
    { id: 'staff_owner', name: 'Ahmed El-Sayed', nameAr: 'أحمد السيد', phone: '01001112233', password: 'owner123', role: 'owner', active: true, permissionOverrides: { grant: [], deny: [] }, createdAt: nowMinus(60 * 24 * 400) },
    { id: 'staff_manager', name: 'Mona Khalil', nameAr: 'منى خليل', phone: '01112223344', password: 'manager123', role: 'manager', active: true, permissionOverrides: { grant: ['staff_manage'], deny: [] }, createdAt: nowMinus(60 * 24 * 320) },
    { id: 'staff_cashier', name: 'Karim Adel', nameAr: 'كريم عادل', phone: '01223334455', password: 'cashier123', role: 'cashier', active: true, permissionOverrides: { grant: [], deny: [] }, createdAt: nowMinus(60 * 24 * 210) },
    { id: 'staff_kitchen', name: 'Hany Mostafa', nameAr: 'هاني مصطفى', phone: '01554445566', password: 'kitchen123', role: 'kitchen', active: true, permissionOverrides: { grant: [], deny: [] }, createdAt: nowMinus(60 * 24 * 180) },
  ];
}

function buildCustomers() {
  return [
    { id: 'cust_1', name: 'Nour Hassan', nameAr: 'نور حسن', phone: '01012345678', address: '18 Sharia Gameat El Dowal, Mohandessin', addressAr: '18 شارع جامعة الدول، المهندسين', area: 'Mohandessin' },
    { id: 'cust_2', name: 'Omar Farouk', nameAr: 'عمر فاروق', phone: '01123456789', address: '6 Sharia Tahrir, Dokki', addressAr: '6 شارع التحرير، الدقي', area: 'Dokki' },
    { id: 'cust_3', name: 'Salma Ibrahim', nameAr: 'سلمى إبراهيم', phone: '01234567890', address: '22 Sharia 26 July, Zamalek', addressAr: '22 شارع 26 يوليو، الزمالك', area: 'Zamalek' },
    { id: 'cust_4', name: 'Youssef Kamal', nameAr: 'يوسف كمال', phone: '01555666777', address: '9 Sharia Abbas El Akkad, Nasr City', addressAr: '9 شارع عباس العقاد، مدينة نصر', area: 'Nasr City' },
    { id: 'cust_5', name: 'Mariam Adel', nameAr: 'مريم عادل', phone: '01098765432', address: '14 Road 9, Maadi', addressAr: '14 طريق 9، المعادي', area: 'Maadi' },
    { id: 'cust_6', name: 'Tarek Sami', nameAr: 'طارق سامي', phone: '01187654321', address: '3 Sharia El Nasr, New Cairo', addressAr: '3 شارع النصر، القاهرة الجديدة', area: 'New Cairo' },
    { id: 'cust_7', name: 'Farida Mostafa', nameAr: 'فريدة مصطفى', phone: '01276543210', address: '31 Sharia Batal Ahmed Abdel Aziz, Mohandessin', addressAr: '31 شارع بطل أحمد عبد العزيز، المهندسين', area: 'Mohandessin' },
    { id: 'cust_8', name: 'Hassan Ali', nameAr: 'حسن علي', phone: '01055544433', address: '7 Sharia Giza, Dokki', addressAr: '7 شارع الجيزة، الدقي', area: 'Dokki' },
  ];
}

const COMBOS = [
  [['kebda-classic', 2], ['fries', 1], ['lemonade', 2]],
  [['sausage-classic', 2], ['cheese-fries', 1], ['soda', 2]],
  [['hawawshi-classic', 1], ['tahini-salad', 1], ['soda', 2]],
  [['platter-mixed', 1], ['lemonade', 1]],
  [['kebda-spicy', 2], ['baladi-salad', 1], ['sugarcane', 1]],
  [['sausage-egg', 1], ['fries', 1], ['sugarcane', 1]],
  [['hawawshi-cheese', 2], ['soda', 2]],
  [['kebda-meal', 1], ['water', 1]],
  [['sausage-platter', 1], ['tahini-salad', 1], ['lemonade', 1]],
  [['kebda-classic', 1], ['sausage-classic', 1], ['fries', 1], ['lemonade', 2]],
  [['platter-kebda', 1], ['baladi-salad', 1]],
  [['hawawshi-fire', 2], ['cheese-fries', 1], ['soda', 1]],
];

const TYPES_BY_SOURCE = {
  website: ['delivery', 'pickup'],
  pos: ['dine-in', 'takeaway', 'dine-in', 'delivery'],
  talabat: ['delivery'],
};

export function computeShiftTotals(shift, orders) {
  const own = orders.filter((o) => o.shiftId === shift.id);
  const valid = own.filter((o) => o.status !== 'cancelled');
  const paidOrRefunded = own.filter((o) => ['paid', 'refunded'].includes(o.payment.status));
  const sumMethod = (method) => paidOrRefunded.filter((o) => o.payment.method === method).reduce((s, o) => s + o.total, 0);
  const cashSales = sumMethod('cash');
  const cardSales = sumMethod('card');
  const onlineSales = sumMethod('online');
  const refunds = own.filter((o) => o.payment.method === 'cash' && o.payment.status === 'refunded').reduce((s, o) => s + o.total, 0);
  const cardRefunds = own.filter((o) => o.payment.method === 'card' && o.payment.status === 'refunded').reduce((s, o) => s + o.total, 0);
  const onlineRefunds = own.filter((o) => o.payment.method === 'online' && o.payment.status === 'refunded').reduce((s, o) => s + o.total, 0);
  const cashIn = (shift.movements || []).filter((m) => m.type === 'in').reduce((s, m) => s + m.amount, 0);
  const cashOut = (shift.movements || []).filter((m) => m.type !== 'in').reduce((s, m) => s + m.amount, 0);
  const expectedCash = shift.openingCash + cashSales + cashIn - cashOut - refunds;
  return {
    ordersCount: valid.length,
    cancelledCount: own.length - valid.length,
    cashSales,
    cardSales: cardSales - cardRefunds,
    onlineSales: onlineSales - onlineRefunds,
    cashGrossSales: cashSales,
    cardGrossSales: cardSales,
    onlineGrossSales: onlineSales,
    refunds,
    cardRefunds,
    onlineRefunds,
    cashIn,
    cashOut,
    expectedCash,
  };
}

function buildSeed() {
  const products = buildProducts();
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const customers = buildCustomers();
  const staff = buildStaff();
  const categories = buildCategories();

  const restaurant = {
    name: 'Kebda House',
    nameAr: 'بيت الكبدة',
    tagline: 'Egyptian street kitchen',
    taglineAr: 'مطبخ الشارع المصري',
    logoUrl: '',
    description: 'Slow-grilled kebda, smoky sausage and crisp hawawshi — the Cairo street classics, made fresh every day.',
    descriptionAr: 'كبدة مشوية على نار هادئة، سجق مدخن وهواوشي مقرمش — كلاسيكيات شارع القاهرة، طازجة كل يوم.',
    phone: '+20 100 555 0180',
    whatsapp: '201005550180',
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    address: '14 Batal Ahmed Abdel Aziz St, Mohandessin, Giza',
    addressAr: '14 شارع بطل أحمد عبد العزيز، المهندسين، الجيزة',
    mapUrl: 'https://maps.google.com/?q=Mohandessin+Giza+Egypt',
    hours: 'Daily · 12:00 PM – 2:00 AM',
    hoursAr: 'يوميًا · 12:00 ظهرًا – 2:00 صباحًا',
    closingNote: 'Kitchen closes at 1:30 AM',
    closingNoteAr: 'المطبخ يغلق 1:30 صباحًا',
    heroKicker: 'Cairo, since 1998',
    heroKickerAr: 'القاهرة، منذ 1998',
    heroTitle: 'Kebda, the way Cairo likes it.',
    heroTitleAr: 'الكبدة زي ما القاهرة بتحبها.',
    heroSub: 'Grilled to order, wrapped in warm baladi bread and finished with tahini. Order delivery or pickup — no account needed.',
    heroSubAr: 'تُشوى عند الطلب، تُلف في عيش بلدي دافئ وتُزين بالطحينة. اطلب توصيل أو استلام — بدون حساب.',
    announcement: 'Free delivery on orders over EGP 300',
    announcementAr: 'توصيل مجاني للطلبات فوق 300 ج.م',
    isOpen: true,
    temporaryClosed: false,
    closureMessage: 'We are temporarily closed. You can still browse the menu and order when we reopen.',
    closureMessageAr: 'المطبخ مغلق مؤقتًا. تقدر تتصفح المنيو وتطلب لما نفتح.',
    currency: 'EGP',
    currencyAr: 'ج.م',
    taxRate: 14,
    taxMode: 'inclusive',
    taxNumber: '100-123-456',
    taxNote: 'Prices include 14% VAT',
    taxNoteAr: 'الأسعار تشمل ضريبة القيمة المضافة 14%',
    receiptFooter: 'Shukran! Thank you for eating with us.',
    receiptFooterAr: 'شكرًا! نورتنا.',
    receipt: {
      printerModel: 'Epson TM-T20III (demo)',
      connection: 'USB',
      paperWidth: '80',
      autoPrint: false,
      customerFooter: 'Shukran! Thank you for eating with us.',
      customerFooterAr: 'شكرًا! نورتنا.',
      restaurantFooter: 'Restaurant copy — keep with the shift records.',
      restaurantFooterAr: 'نسخة المطعم — احتفظ بها مع سجلات الوردية.',
      autoPrintHint: 'Print both copies automatically after every confirmed POS sale.',
      autoPrintHintAr: 'اطبع النسختين تلقائيًا بعد كل عملية بيع مؤكدة في الكاشير.',
    },
    talabat: {
      approved: true,
      partnerRef: 'TB-PARTNER-2041',
      menuSync: true,
      availabilitySync: true,
      closureSync: true,
      statusSync: true,
      lastMenuSyncAt: nowMinus(180),
      lastClosureSyncAt: nowMinus(180),
      log: [
        {
          id: 'talabat_seed_1',
          at: nowMinus(180),
          action: 'menu_sync',
          label: 'Menu availability pushed',
          labelAr: 'تم إرسال إتاحة المنيو',
          detail: '22 of 22 available products mapped; 28 option groups matched.',
          detailAr: 'تم ربط 22 من 22 منتجًا متاحًا؛ و28 مجموعة خيارات مطابقة.',
        },
        {
          id: 'talabat_seed_2',
          at: nowMinus(180),
          action: 'closure_sync',
          label: 'Restaurant status pushed',
          labelAr: 'تم إرسال حالة المطعم',
          detail: 'Restaurant marked open for Talabat orders.',
          detailAr: 'المطعم مفتوح لطلبات طلبات.',
        },
      ],
    },
    prepTime: '15–20 min',
    prepTimeAr: '15–20 دقيقة',
    delivery: {
      areas: [
        { id: 'area-mohandessin', name: 'Mohandessin', nameAr: 'المهندسين', fee: 20 },
        { id: 'area-dokki', name: 'Dokki', nameAr: 'الدقي', fee: 25 },
        { id: 'area-zamalek', name: 'Zamalek', nameAr: 'الزمالك', fee: 30 },
        { id: 'area-maadi', name: 'Maadi', nameAr: 'المعادي', fee: 40 },
        { id: 'area-nasr', name: 'Nasr City', nameAr: 'مدينة نصر', fee: 45 },
        { id: 'area-newcairo', name: 'New Cairo', nameAr: 'القاهرة الجديدة', fee: 50 },
      ],
      minOrder: 100,
      freeOver: 300,
      eta: '35–45 min',
      etaAr: '35–45 دقيقة',
      mode: 'areas',
      flatFee: 25,
    },
    notifications: { sound: true, visual: true, delayMinutes: 15 },
    updatedAt: nowMinus(60 * 24 * 2),
  };

  const coupons = [
    {
      id: 'coupon_welcome', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 100, active: true, expiresAt: null,
      showOnWebsite: true, title: 'First order treat', titleAr: 'هدية أول طلب',
      description: '10% off your first website order.', descriptionAr: 'خصم 10% على أول طلب من الموقع.',
      createdAt: nowMinus(60 * 24 * 30),
    },
    {
      id: 'coupon_love', code: 'KEBDALOVE', type: 'fixed', value: 25, minOrder: 150, active: true, expiresAt: null,
      showOnWebsite: true, title: 'Feast for the table', titleAr: 'سفرة كبيرة',
      description: 'EGP 25 off orders over EGP 150.', descriptionAr: 'خصم 25 ج.م على الطلبات فوق 150 ج.م.',
      createdAt: nowMinus(60 * 24 * 20),
    },
    {
      id: 'coupon_eid', code: 'EID15', type: 'percent', value: 15, minOrder: 200, active: false, expiresAt: addDays(new Date(), -1).toISOString(),
      showOnWebsite: true, title: 'Eid celebration', titleAr: 'فرحة العيد',
      description: '15% off Eid orders over EGP 200.', descriptionAr: 'خصم 15% على طلبات العيد فوق 200 ج.م.',
      createdAt: nowMinus(60 * 24 * 60),
    },
  ];

  const orders = [];
  const shifts = [];
  let seq = 1000;

  const staffByRole = {
    cashier: staff.find((s) => s.role === 'cashier'),
    manager: staff.find((s) => s.role === 'manager'),
    owner: staff.find((s) => s.role === 'owner'),
    kitchen: staff.find((s) => s.role === 'kitchen'),
  };

  function resolveItem([productId, qty, choices = []]) {
    const p = productMap[productId];
    if (!p) throw new Error(`Unknown seed product ${productId}`);
    const options = [];
    for (const group of p.options) {
      if (group.type === 'single') {
        const choice = group.choices.find((c) => choices.includes(c.id)) || group.choices[0];
        options.push({ groupId: group.id, groupName: group.name, groupNameAr: group.nameAr, choiceId: choice.id, choiceName: choice.name, choiceNameAr: choice.nameAr, price: choice.price });
      } else {
        for (const choice of group.choices.filter((c) => choices.includes(c.id))) {
          options.push({ groupId: group.id, groupName: group.name, groupNameAr: group.nameAr, choiceId: choice.id, choiceName: choice.name, choiceNameAr: choice.nameAr, price: choice.price });
        }
      }
    }
    const unitPrice = p.price + options.reduce((s, o) => s + o.price, 0);
    return {
      productId: p.id,
      name: p.name,
      nameAr: p.nameAr,
      art: p.art,
      qty,
      options,
      unitPrice,
      lineTotal: unitPrice * qty,
      notes: '',
    };
  }

  function addOrder(spec) {
    seq += 1;
    const number = `KB-${seq}`;
    const items = spec.items.map(resolveItem);
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const customer = customers[spec.customer % customers.length];
    const restaurantArea = restaurant.delivery.areas.find((a) => a.name === customer.area);
    let deliveryFee = 0;
    if (spec.type === 'delivery') {
      deliveryFee = restaurant.delivery.freeOver > 0 && subtotal >= restaurant.delivery.freeOver ? 0 : (restaurantArea?.fee ?? 25);
    }
    let discount = null;
    if (spec.coupon) {
      const coupon = coupons.find((c) => c.code === spec.coupon && c.active);
      if (coupon && subtotal >= coupon.minOrder) {
        const amount = coupon.type === 'percent' ? Math.round(subtotal * (coupon.value / 100) * 100) / 100 : coupon.value;
        discount = { code: coupon.code, type: coupon.type, value: coupon.value, amount };
      }
    }
    const discountedSubtotal = subtotal - (discount?.amount || 0);
    const taxable = discountedSubtotal + deliveryFee;
    const tax = restaurant.taxMode === 'inclusive'
      ? Math.round(taxable * (restaurant.taxRate / (100 + restaurant.taxRate)) * 100) / 100
      : Math.round(taxable * (restaurant.taxRate / 100) * 100) / 100;
    const total = restaurant.taxMode === 'inclusive'
      ? Math.round(taxable * 100) / 100
      : Math.round((taxable + tax) * 100) / 100;
    const createdAt = spec.createdAt;
    const isTalabat = spec.source === 'talabat';
    const actor = spec.source === 'website' ? 'Website' : isTalabat ? 'Talabat' : staffByRole.cashier.name;
    const history = [{ status: 'new', at: createdAt, by: actor }];
    const chain = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed'];
    const offsets = [0, 2, 5, 12, 18, 28];
    const targetIndex = spec.status === 'cancelled' ? 0 : chain.indexOf(spec.status);
    for (let i = 1; i <= targetIndex; i += 1) {
      if (spec.type !== 'delivery' && chain[i] === 'out_for_delivery') continue;
      const at = new Date(new Date(createdAt).getTime() + offsets[i] * 60000);
      if (at.getTime() > Date.now()) break;
      history.push({
        status: chain[i],
        at: at.toISOString(),
        by: isTalabat ? (i === targetIndex ? 'Talabat' : 'Dashboard') : spec.source === 'website' ? (i === targetIndex ? 'Website' : 'Dashboard') : staffByRole.cashier.name,
      });
    }
    if (spec.status === 'cancelled') {
      history.push({
        status: 'cancelled',
        at: new Date(new Date(createdAt).getTime() + 4 * 60000).toISOString(),
        by: staffByRole.manager.name,
        reason: spec.cancelReason || 'Cancelled by restaurant',
      });
    }

    const paymentStatus = spec.paymentStatus || (spec.paymentMethod === 'cash' ? (spec.status === 'completed' ? 'paid' : 'pending') : 'paid');
    const area = restaurant.delivery.areas.find((a) => a.name === customer.area);
    const sourceRef = isTalabat ? (spec.sourceRef || `TB-${480000 + seq}`) : (spec.sourceRef || '');
    const order = {
      id: `order_${seq}`,
      number,
      createdAt,
      source: spec.source,
      sourceRef,
      type: spec.type,
      customer: {
        name: customer.name,
        nameAr: customer.nameAr,
        phone: customer.phone,
        address: spec.type === 'delivery' ? customer.address : '',
        addressAr: spec.type === 'delivery' ? customer.addressAr : '',
        area: spec.type === 'delivery' ? customer.area : '',
        areaAr: spec.type === 'delivery' ? (area?.nameAr || customer.area) : '',
        notes: spec.notes || '',
        notesAr: spec.notesAr || {
          'Please go easy on the chili.': 'خفف الشطة، لو سمحت.',
          'Ring the bell twice, please.': 'رن الجرس مرتين، لو سمحت.',
          'Extra napkins and bread.': 'مناديل وعيش زيادة.',
          'Demo: failed online payment — retry from the order page.': 'تجريبي: فشل الدفع الأونلاين — أعد المحاولة من صفحة الطلب.',
          'Talabat order — imported after approval.': 'طلب طلبات — مستورد بعد الموافقة.',
          'Talabat order — imported for the demo.': 'طلب طلبات — مستورد للعرض.',
        }[spec.notes] || '',
      },
      items,
      subtotal,
      deliveryFee,
      discount,
      tax,
      total,
      payment: {
        method: spec.paymentMethod,
        status: spec.status === 'cancelled' && paymentStatus === 'paid' ? 'refunded' : paymentStatus,
        paidAt: paymentStatus === 'paid' ? new Date(new Date(createdAt).getTime() + 2 * 60000).toISOString() : null,
        reference: spec.paymentMethod === 'online'
          ? `PAY-${number.replace('KB-', '')}`
          : spec.paymentMethod === 'card'
            ? (spec.terminalRef || `PMT-${number.replace('KB-', '')}`)
            : isTalabat
              ? sourceRef
              : '',
        terminalRef: spec.terminalRef || '',
        ...(isTalabat ? {
          settlement: {
            provider: 'talabat',
            status: spec.settlementStatus || 'pending',
            reference: sourceRef,
            settledAt: spec.settlementStatus === 'settled' ? new Date(new Date(createdAt).getTime() + 86400000).toISOString() : null,
          },
        } : {}),
      },
      status: spec.status,
      rejected: !!spec.rejected,
      statusHistory: history,
      shiftId: spec.shiftId || null,
      cancelReason: spec.cancelReason || '',
      cancelReasonAr: spec.cancelReasonAr || ({
        'Customer asked to cancel': 'العميل طلب الإلغاء',
        'Item unavailable': 'صنف غير متاح',
        'Delivery area not covered': 'منطقة التوصيل غير مغطاة',
        'Duplicate order': 'طلب مكرر',
        'Cancelled by restaurant': 'ألغي بواسطة المطعم',
      }[spec.cancelReason] || ''),
      preferredTime: spec.preferredTime || '',
      preferredTimeStatus: spec.preferredTime && spec.preferredTime !== 'ASAP' ? 'requested' : 'none',
      createdBy: spec.source === 'pos' ? staffByRole.cashier.name : isTalabat ? 'Talabat' : 'Website',
      createdByNameAr: spec.source === 'pos' ? staffByRole.cashier.nameAr : isTalabat ? 'طلبات' : 'الموقع',
      rating: null,
    };
    orders.push(order);
  }

  const shiftByDay = {};
  for (let d = 6; d >= 1; d -= 1) {
    const opened = new Date(Date.now() - d * 86400000);
    opened.setHours(11, 30, 0, 0);
    const shift = {
      id: `shift_${d}`,
      staffId: staffByRole.cashier.id,
      staffName: staffByRole.cashier.name,
      openedAt: opened.toISOString(),
      closedAt: null,
      openingCash: 500,
      closingCash: null,
      expectedCash: null,
      variance: null,
      movements: d % 2 === 0
        ? [{ id: `mv_${d}_1`, type: 'expense', amount: 40, note: 'Gas refill', at: new Date(opened.getTime() + 3600000).toISOString() }]
        : [{ id: `mv_${d}_1`, type: 'in', amount: 100, note: 'Float top-up', at: new Date(opened.getTime() + 5400000).toISOString() }],
      status: 'open',
      notes: '',
    };
    shifts.push(shift);
    shiftByDay[d] = shift;
  }

  const openShift = {
    id: 'shift_today',
    staffId: staffByRole.cashier.id,
    staffName: staffByRole.cashier.name,
    openedAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    closedAt: null,
    openingCash: 500,
    closingCash: null,
    expectedCash: null,
    variance: null,
    movements: [
      { id: 'mv_today_1', type: 'expense', amount: 40, note: 'Gas refill', at: new Date(Date.now() - 2 * 3600000).toISOString() },
      { id: 'mv_today_2', type: 'in', amount: 100, note: 'Float top-up', at: new Date(Date.now() - 60 * 60000).toISOString() },
    ],
    status: 'open',
    notes: '',
  };
  shifts.push(openShift);

  const historyPlans = [
    { d: 6, statuses: ['completed', 'completed', 'completed', 'cancelled'] },
    { d: 5, statuses: ['completed', 'completed', 'completed', 'completed'] },
    { d: 4, statuses: ['completed', 'completed', 'cancelled', 'completed'] },
    { d: 3, statuses: ['completed', 'completed', 'completed', 'completed'] },
    { d: 2, statuses: ['completed', 'completed', 'completed', 'cancelled'] },
    { d: 1, statuses: ['completed', 'completed', 'completed', 'completed'] },
  ];

  historyPlans.forEach(({ d, statuses }, dayIndex) => {
    const times = ['12:45', '14:20', '19:10', '22:05'];
    statuses.forEach((status, i) => {
      const source = i === 2 ? 'talabat' : i === 1 || (i === 3 && d % 2 === 0) ? 'pos' : 'website';
      const type = source === 'talabat' ? 'delivery' : TYPES_BY_SOURCE[source][(dayIndex + i) % TYPES_BY_SOURCE[source].length];
      const [hh, mm] = times[i].split(':').map(Number);
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      dt.setHours(hh, mm, (dayIndex * 13 + i * 7) % 60, 0);
      const combo = COMBOS[(dayIndex * 4 + i) % COMBOS.length];
      const paymentMethod = source === 'talabat' ? 'talabat' : source === 'pos' ? (i % 2 === 0 ? 'cash' : 'card') : (i % 3 === 0 ? 'online' : (i % 2 === 0 ? 'cash' : 'card'));
      const paymentStatus = status === 'cancelled' ? (paymentMethod === 'cash' ? 'cancelled' : 'refunded') : 'paid';
      addOrder({
        createdAt: dt.toISOString(),
        source,
        type,
        status,
        items: combo,
        customer: (d * 3 + i) % customers.length,
        paymentMethod,
        paymentStatus,
        coupon: source === 'website' && i === 1 && d % 2 === 0 ? 'WELCOME10' : null,
        shiftId: source === 'pos' ? shiftByDay[d]?.id : null,
        sourceRef: source === 'talabat' ? `TB-${480100 + dayIndex * 10 + i}` : '',
        settlementStatus: source === 'talabat' ? (d % 2 === 0 ? 'settled' : 'pending') : undefined,
        terminalRef: source === 'pos' && paymentMethod === 'card' ? `PMT-${490100 + dayIndex * 10 + i}` : '',
        cancelReason: status === 'cancelled' ? (i === 3 ? 'Customer asked to cancel' : 'Item unavailable') : '',
        notes: i === 2 ? 'Please go easy on the chili.' : '',
      });
    });
  });

  const todayMinutes = [110, 72, 48, 33, 24, 16, 11, 7, 2];
  const todayStatuses = ['completed', 'completed', 'out_for_delivery', 'ready', 'preparing', 'accepted', 'new', 'preparing', 'new'];
  const todaySpecs = [
    { source: 'website', type: 'delivery', items: COMBOS[0], method: 'online', pay: 'paid', customer: 0, coupon: 'KEBDALOVE', preferredTime: 'ASAP' },
    { source: 'pos', type: 'dine-in', items: COMBOS[4], method: 'cash', pay: 'paid', customer: 1 },
    { source: 'website', type: 'delivery', items: COMBOS[8], method: 'online', pay: 'paid', customer: 2, notes: 'Ring the bell twice, please.', preferredTime: '30 minutes' },
    { source: 'website', type: 'pickup', items: COMBOS[2], method: 'online', pay: 'paid', customer: 3, preferredTime: '15 minutes' },
    { source: 'pos', type: 'takeaway', items: COMBOS[3], method: 'card', pay: 'paid', customer: 4, terminalRef: 'PMT-882104' },
    { source: 'website', type: 'delivery', items: COMBOS[10], method: 'cash', pay: 'pending', customer: 5, notes: 'Extra napkins and bread.' },
    { source: 'website', type: 'pickup', items: COMBOS[6], method: 'online', pay: 'failed', customer: 6, notes: 'Demo: failed online payment — retry from the order page.' },
    { source: 'talabat', type: 'delivery', items: COMBOS[1], method: 'talabat', pay: 'paid', customer: 7, sourceRef: 'TB-482193', settlementStatus: 'pending', notes: 'Talabat order — imported after approval.' },
    { source: 'talabat', type: 'delivery', items: COMBOS[5], method: 'talabat', pay: 'paid', customer: 2, sourceRef: 'TB-482194', settlementStatus: 'pending' },
  ];
  todaySpecs.forEach((spec, i) => {
    addOrder({
      createdAt: new Date(Date.now() - todayMinutes[i] * 60000).toISOString(),
      source: spec.source,
      type: spec.type,
      status: todayStatuses[i],
      items: spec.items,
      customer: spec.customer,
      paymentMethod: spec.method,
      paymentStatus: spec.pay,
      coupon: spec.coupon,
      shiftId: spec.source === 'pos' ? openShift.id : null,
      sourceRef: spec.sourceRef,
      settlementStatus: spec.settlementStatus,
      terminalRef: spec.terminalRef,
      preferredTime: spec.preferredTime || '',
      notes: spec.notes || '',
    });
  });

  orders.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  orders.forEach((o, i) => {
    o.number = `KB-${1001 + i}`;
    o.id = `order_${1001 + i}`;
  });

  shifts.forEach((shift) => {
    if (shift.status !== 'open' || shift.id === openShift.id) return;
    const totals = computeShiftTotals(shift, orders);
    const variance = [15, 0, -10, 5, 0, -20][Number(shift.id.split('_')[1]) - 1] ?? 0;
    shift.expectedCash = Math.round(totals.expectedCash);
    shift.closingCash = shift.expectedCash + variance;
    shift.variance = variance;
    shift.closedAt = new Date(new Date(shift.openedAt).setHours(23, 30, 0, 0)).toISOString();
    shift.status = 'closed';
    shift.summary = totals;
    shift.notes = 'End of day close';
  });

  const audit = [
    { id: 'audit_1', at: nowMinus(60 * 48), actor: 'Ahmed El-Sayed', role: 'owner', action: 'settings.updated', details: 'Updated delivery fee for New Cairo to EGP 50', detailsAr: 'تم تحديث رسوم توصيل القاهرة الجديدة إلى 50 ج.م' },
    { id: 'audit_2', at: nowMinus(60 * 30), actor: 'Mona Khalil', role: 'manager', action: 'product.price_changed', details: 'Mixed Grill Platter: EGP 300 → EGP 320', detailsAr: 'طبق مشكل: 300 ج.م → 320 ج.م' },
    { id: 'audit_3', at: nowMinus(60 * 26), actor: 'Karim Adel', role: 'cashier', action: 'shift.opened', details: 'Opening cash EGP 500', detailsAr: 'العهدة الافتتاحية 500 ج.م' },
    { id: 'audit_4', at: nowMinus(60 * 5), actor: 'Mona Khalil', role: 'manager', action: 'order.cancelled', details: `${orders.find((o) => o.cancelReason === 'Item unavailable')?.number || 'KB-1011'} cancelled — Item unavailable`, detailsAr: `${orders.find((o) => o.cancelReason === 'Item unavailable')?.number || 'KB-1011'} تم إلغاؤه — صنف غير متاح` },
    { id: 'audit_5', at: nowMinus(60 * 3), actor: 'Hany Mostafa', role: 'kitchen', action: 'order.ready', details: `${orders.find((o) => o.status === 'ready')?.number || 'KB-1028'} marked ready`, detailsAr: `${orders.find((o) => o.status === 'ready')?.number || 'KB-1028'} تم تحديده كجاهز` },
    { id: 'audit_6', at: nowMinus(60 * 2), actor: 'System', role: 'system', action: 'talabat.imported', details: `${orders.find((o) => o.source === 'talabat')?.number || 'KB-1029'} imported from Talabat (TB-482193)`, detailsAr: `${orders.find((o) => o.source === 'talabat')?.number || 'KB-1029'} تم استيراده من طلبات (TB-482193)` },
  ];

  const state = {
    version: 4,
    rev: 1,
    createdAt: new Date().toISOString(),
    restaurant,
    categories,
    products,
    staff,
    customers,
    orders,
    coupons,
    shifts,
    audit,
    errors: [],
    counters: { order: 1001 + orders.length - 1 },
    lastOrderId: orders[orders.length - 1]?.id || null,
  };
  return state;
}

export function createSeedState() {
  return buildSeed();
}

export function dateRangeFor(range, custom = {}) {
  const end = endOfDay(custom.to ? new Date(custom.to) : new Date());
  let start;
  if (range === 'today') start = startOfDay(new Date());
  else if (range === '7d') start = startOfDay(addDays(new Date(), -6));
  else if (range === '30d') start = startOfDay(addDays(new Date(), -29));
  else if (range === 'month') start = startOfDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  else start = startOfDay(custom.from ? new Date(custom.from) : addDays(new Date(), -6));
  return { start, end, startKey: dayKey(start), endKey: dayKey(end) };
}
