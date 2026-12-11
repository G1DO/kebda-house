import { addDays, dayKey, endOfDay, startOfDay } from './utils.js';

export const DB_KEY = 'kebda_house_db_v1';
export const SESSION_KEY = 'kebda_house_session_v1';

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
  new: { label: 'New', tone: 'red', customer: 'Order received', step: 0 },
  accepted: { label: 'Accepted', tone: 'blue', customer: 'Order confirmed', step: 1 },
  preparing: { label: 'Preparing', tone: 'amber', customer: 'In the kitchen', step: 2 },
  ready: { label: 'Ready', tone: 'green', customer: 'Ready for pickup', step: 3 },
  out_for_delivery: { label: 'Out for delivery', tone: 'violet', customer: 'On the way', step: 4 },
  completed: { label: 'Completed', tone: 'slate', customer: 'Completed', step: 5 },
  cancelled: { label: 'Cancelled', tone: 'slate', customer: 'Cancelled', step: -1 },
};

export const ACTIVE_STATUSES = ['new', 'accepted', 'preparing', 'ready', 'out_for_delivery'];
export const KITCHEN_STATUSES = ['new', 'accepted', 'preparing', 'ready'];
export const OPEN_STATUSES = ['new', 'accepted', 'preparing', 'ready'];

export const ORDER_TYPES = {
  delivery: { label: 'Delivery', icon: 'bike' },
  pickup: { label: 'Pickup', icon: 'bag' },
  'dine-in': { label: 'Dine-in', icon: 'utensils' },
  takeaway: { label: 'Takeaway', icon: 'package' },
};

export const SOURCES = {
  website: { label: 'Website', icon: 'monitor' },
  pos: { label: 'POS', icon: 'wallet' },
};

export const PAYMENT_METHODS = {
  cash: { label: 'Cash', icon: 'cash' },
  card: { label: 'Card', icon: 'card' },
  online: { label: 'Online payment', icon: 'shield' },
};

export const PAYMENT_STATUS = {
  pending: { label: 'Pending', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
  refunded: { label: 'Refunded', tone: 'violet' },
};

export const ROLE_META = {
  owner: {
    label: 'Owner',
    blurb: 'Full access to menu, orders, staff, shifts, reports and settings.',
    tone: 'brick',
  },
  manager: {
    label: 'Manager',
    blurb: 'Runs the day to day: menu, orders, shifts and reports.',
    tone: 'amber',
  },
  cashier: {
    label: 'Cashier',
    blurb: 'Creates POS sales, takes payments and runs the cash drawer.',
    tone: 'blue',
  },
  kitchen: {
    label: 'Kitchen',
    blurb: 'Works the shared kitchen display and updates preparation.',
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
  ['menu_edit', 'Manage menu, prices & availability'],
  ['orders_manage', 'Accept, prepare and complete orders'],
  ['discounts', 'Apply discounts and coupons'],
  ['cancel', 'Cancel orders'],
  ['refunds', 'Record refunds & payment corrections'],
  ['payments', 'Record payments & mark orders paid'],
  ['reports', 'View financial reports'],
  ['shifts_manage', 'Open, close & reconcile shifts'],
  ['staff_view', 'View staff accounts'],
  ['settings_view', 'Edit settings & manage staff accounts'],
];

export function can(role, capability) {
  const caps = CAPABILITIES[role] || [];
  return caps.includes('*') || caps.includes(capability);
}

export function staffCan(staff, capability) {
  return !!staff && can(staff.role, capability);
}

const sandwichOptions = () => [
  {
    id: 'size',
    name: 'Size',
    type: 'single',
    required: true,
    choices: [
      { id: 'regular', name: 'Regular', price: 0 },
      { id: 'large', name: 'Large', price: 25 },
    ],
  },
  {
    id: 'extras',
    name: 'Extras',
    type: 'multi',
    required: false,
    max: 4,
    choices: [
      { id: 'cheese', name: 'Extra cheese', price: 15 },
      { id: 'tahini', name: 'Extra tahini', price: 8 },
      { id: 'egg', name: 'Fried egg', price: 12 },
      { id: 'spicy', name: 'Extra spicy', price: 0 },
    ],
  },
];

const platterOptions = () => [
  {
    id: 'portion',
    name: 'Portion',
    type: 'single',
    required: true,
    choices: [
      { id: 'one', name: 'For one', price: 0 },
      { id: 'two', name: 'For two', price: 120 },
    ],
  },
  {
    id: 'addons',
    name: 'Add-ons',
    type: 'multi',
    required: false,
    max: 3,
    choices: [
      { id: 'bread', name: 'Extra baladi bread', price: 10 },
      { id: 'salad', name: 'Extra salad', price: 20 },
      { id: 'tahini', name: 'Extra tahini', price: 8 },
    ],
  },
];

function product(id, categoryId, name, description, price, art, extra = {}) {
  return {
    id,
    categoryId,
    name,
    description,
    price,
    art,
    image: ART[art],
    photoUrl: '',
    available: true,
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
    product('kebda-classic', 'kebda', 'Classic Kebda Sandwich', 'Sautéed beef liver, tahini, pickles and fresh baladi bread.', 85, 'kebda', { featured: true, bestSeller: true, options: sandwichOptions() }),
    product('kebda-spicy', 'kebda', 'Spicy Kebda', 'Liver with green chili, cumin and our house spice mix.', 95, 'kebda', { options: sandwichOptions() }),
    product('kebda-overload', 'kebda', 'Kebda Overload', 'Double liver, melted cheese, pastrami and crispy onions.', 120, 'kebda', { options: sandwichOptions() }),
    product('kebda-meal', 'kebda', 'Kebda Meal', 'Classic kebda sandwich, fries and a soft drink.', 165, 'kebda', { bestSeller: true, options: sandwichOptions() }),

    product('sausage-classic', 'sausage', 'Sausage Sandwich', 'Grilled beef sausage, peppers, onion and tahini.', 80, 'sausage', { featured: true, bestSeller: true, options: sandwichOptions() }),
    product('sausage-spicy', 'sausage', 'Flaming Sausage', 'Sausage with harissa, jalapeño and smoked paprika.', 90, 'sausage', { options: sandwichOptions() }),
    product('sausage-egg', 'sausage', 'Sausage & Egg', 'Sausage, fried egg, cheese and tomato.', 95, 'sausage', { options: sandwichOptions() }),
    product('sausage-platter', 'sausage', 'Sausage Platter', 'Grilled sausage with rice, salad and baladi bread.', 185, 'platter', { options: platterOptions() }),

    product('hawawshi-classic', 'hawawshi', 'Classic Hawawshi', 'Minced beef, onion and peppers baked inside baladi bread.', 95, 'hawawshi', { featured: true, bestSeller: true, options: sandwichOptions() }),
    product('hawawshi-cheese', 'hawawshi', 'Cheese Hawawshi', 'Beef filling with mozzarella and cheddar.', 115, 'hawawshi', { options: sandwichOptions() }),
    product('hawawshi-fire', 'hawawshi', 'Hawawshi Fire', 'Spicy beef filling with chili and a tahini drizzle.', 110, 'hawawshi', { options: sandwichOptions() }),

    product('platter-mixed', 'platters', 'Mixed Grill Platter', 'Kebda, sausage and kofta with rice, salad and bread.', 320, 'platter', { featured: true, options: platterOptions() }),
    product('platter-kebda', 'platters', 'Kebda Tagine', 'Slow-cooked liver in a spiced tomato tagine, served with rice.', 210, 'platter', { options: platterOptions() }),
    product('platter-sausage', 'platters', 'Sausage Tagine', 'Sausage, peppers and onion in a rich tomato sauce.', 195, 'platter', { options: platterOptions() }),

    product('fries', 'sides', 'French Fries', 'Crispy golden fries with house seasoning.', 45, 'fries', { bestSeller: true }),
    product('cheese-fries', 'sides', 'Cheese Fries', 'Fries loaded with cheddar sauce and crispy onions.', 65, 'fries'),
    product('tahini-salad', 'sides', 'Tahini Salad', 'Creamy tahini, tomato, parsley and cumin.', 35, 'platter'),
    product('baladi-salad', 'sides', 'Baladi Salad', 'Tomato, cucumber, onion, parsley and lemon.', 40, 'platter'),

    product('lemonade', 'drinks', 'Mint Lemonade', 'Fresh lemon, mint and crushed ice.', 40, 'drink', { featured: true }),
    product('sugarcane', 'drinks', 'Sugarcane Juice', 'Cold-pressed sugarcane with a squeeze of lime.', 35, 'drink'),
    product('soda', 'drinks', 'Soft Drink', 'Pepsi, 7Up or Mirinda — served cold.', 25, 'drink'),
    product('water', 'drinks', 'Bottled Water', 'Chilled 600ml bottle.', 15, 'drink'),
  ];
}

function buildCategories() {
  return [
    { id: 'kebda', name: 'Kebda', description: 'Our namesake, grilled to order', emoji: '🥘', visible: true, sort: 1 },
    { id: 'sausage', name: 'Sausage', description: 'Smoky, spicy, straight off the grill', emoji: '🌭', visible: true, sort: 2 },
    { id: 'hawawshi', name: 'Hawawshi', description: 'Stuffed baladi bread, baked crisp', emoji: '🥙', visible: true, sort: 3 },
    { id: 'platters', name: 'Platters', description: 'Big plates made for sharing', emoji: '🍽️', visible: true, sort: 4 },
    { id: 'sides', name: 'Sides', description: 'The supporting cast', emoji: '🍟', visible: true, sort: 5 },
    { id: 'drinks', name: 'Drinks', description: 'Cold things to cool the fire', emoji: '🥤', visible: true, sort: 6 },
  ];
}

function buildStaff() {
  return [
    { id: 'staff_owner', name: 'Ahmed El-Sayed', phone: '01001112233', password: 'owner123', role: 'owner', active: true, createdAt: nowMinus(60 * 24 * 400) },
    { id: 'staff_manager', name: 'Mona Khalil', phone: '01112223344', password: 'manager123', role: 'manager', active: true, createdAt: nowMinus(60 * 24 * 320) },
    { id: 'staff_cashier', name: 'Karim Adel', phone: '01223334455', password: 'cashier123', role: 'cashier', active: true, createdAt: nowMinus(60 * 24 * 210) },
    { id: 'staff_kitchen', name: 'Hany Mostafa', phone: '01554445566', password: 'kitchen123', role: 'kitchen', active: true, createdAt: nowMinus(60 * 24 * 180) },
  ];
}

function buildCustomers() {
  return [
    { id: 'cust_1', name: 'Nour Hassan', phone: '01012345678', address: '18 Sharia Gameat El Dowal, Mohandessin', area: 'Mohandessin' },
    { id: 'cust_2', name: 'Omar Farouk', phone: '01123456789', address: '6 Sharia Tahrir, Dokki', area: 'Dokki' },
    { id: 'cust_3', name: 'Salma Ibrahim', phone: '01234567890', address: '22 Sharia 26 July, Zamalek', area: 'Zamalek' },
    { id: 'cust_4', name: 'Youssef Kamal', phone: '01555666777', address: '9 Sharia Abbas El Akkad, Nasr City', area: 'Nasr City' },
    { id: 'cust_5', name: 'Mariam Adel', phone: '01098765432', address: '14 Road 9, Maadi', area: 'Maadi' },
    { id: 'cust_6', name: 'Tarek Sami', phone: '01187654321', address: '3 Sharia El Nasr, New Cairo', area: 'New Cairo' },
    { id: 'cust_7', name: 'Farida Mostafa', phone: '01276543210', address: '31 Sharia Batal Ahmed Abdel Aziz, Mohandessin', area: 'Mohandessin' },
    { id: 'cust_8', name: 'Hassan Ali', phone: '01055544433', address: '7 Sharia Giza, Dokki', area: 'Dokki' },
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
};

export function computeShiftTotals(shift, orders) {
  const own = orders.filter((o) => o.shiftId === shift.id);
  const valid = own.filter((o) => o.status !== 'cancelled');
  const paidOrRefunded = valid.filter((o) => ['paid', 'refunded'].includes(o.payment.status));
  const cashSales = paidOrRefunded.filter((o) => o.payment.method === 'cash').reduce((s, o) => s + o.total, 0);
  const cardSales = paidOrRefunded.filter((o) => o.payment.method !== 'cash').reduce((s, o) => s + o.total, 0);
  const refunds = valid.filter((o) => o.payment.method === 'cash' && o.payment.status === 'refunded').reduce((s, o) => s + o.total, 0);
  const cashIn = (shift.movements || []).filter((m) => m.type === 'in').reduce((s, m) => s + m.amount, 0);
  const cashOut = (shift.movements || []).filter((m) => m.type !== 'in').reduce((s, m) => s + m.amount, 0);
  const expectedCash = shift.openingCash + cashSales + cashIn - cashOut - refunds;
  return {
    ordersCount: valid.length,
    cancelledCount: own.length - valid.length,
    cashSales,
    cardSales,
    refunds,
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
    logoUrl: '',
    description: 'Slow-grilled kebda, smoky sausage and crisp hawawshi — the Cairo street classics, made fresh every day.',
    phone: '+20 100 555 0180',
    whatsapp: '201005550180',
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    address: '14 Batal Ahmed Abdel Aziz St, Mohandessin, Giza',
    mapUrl: 'https://maps.google.com/?q=Mohandessin+Giza+Egypt',
    hours: 'Daily · 12:00 PM – 2:00 AM',
    closingNote: 'Kitchen closes at 1:30 AM',
    heroKicker: 'Cairo, since 1998',
    heroTitle: 'Kebda, the way Cairo likes it.',
    heroSub: 'Grilled to order, wrapped in warm baladi bread and finished with tahini. Order delivery or pickup — no account needed.',
    announcement: 'Free delivery on orders over EGP 300',
    isOpen: true,
    currency: 'EGP',
    taxRate: 0,
    delivery: {
      areas: [
        { id: 'area-mohandessin', name: 'Mohandessin', fee: 20 },
        { id: 'area-dokki', name: 'Dokki', fee: 25 },
        { id: 'area-zamalek', name: 'Zamalek', fee: 30 },
        { id: 'area-maadi', name: 'Maadi', fee: 40 },
        { id: 'area-nasr', name: 'Nasr City', fee: 45 },
        { id: 'area-newcairo', name: 'New Cairo', fee: 50 },
      ],
      minOrder: 100,
      freeOver: 300,
      eta: '35–45 min',
    },
    notifications: { sound: true },
    updatedAt: nowMinus(60 * 24 * 2),
  };

  const coupons = [
    { id: 'coupon_welcome', code: 'WELCOME10', type: 'percent', value: 10, minOrder: 100, active: true, expiresAt: null, createdAt: nowMinus(60 * 24 * 30) },
    { id: 'coupon_love', code: 'KEBDALOVE', type: 'fixed', value: 25, minOrder: 150, active: true, expiresAt: null, createdAt: nowMinus(60 * 24 * 20) },
    { id: 'coupon_eid', code: 'EID15', type: 'percent', value: 15, minOrder: 200, active: false, expiresAt: addDays(new Date(), -1).toISOString(), createdAt: nowMinus(60 * 24 * 60) },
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
        options.push({ groupId: group.id, groupName: group.name, choiceId: choice.id, choiceName: choice.name, price: choice.price });
      } else {
        for (const choice of group.choices.filter((c) => choices.includes(c.id))) {
          options.push({ groupId: group.id, groupName: group.name, choiceId: choice.id, choiceName: choice.name, price: choice.price });
        }
      }
    }
    const unitPrice = p.price + options.reduce((s, o) => s + o.price, 0);
    return {
      productId: p.id,
      name: p.name,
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
    const tax = Math.round(discountedSubtotal * (restaurant.taxRate / 100) * 100) / 100;
    const total = Math.round((discountedSubtotal + deliveryFee + tax) * 100) / 100;
    const createdAt = spec.createdAt;
    const history = [{ status: 'new', at: createdAt, by: spec.source === 'website' ? 'Website' : staffByRole.cashier.name }];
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
        by: spec.source === 'website' ? (i === targetIndex ? 'Website' : 'Dashboard') : staffByRole.cashier.name,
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
    const order = {
      id: `order_${seq}`,
      number,
      createdAt,
      source: spec.source,
      type: spec.type,
      customer: {
        name: customer.name,
        phone: customer.phone,
        address: spec.type === 'delivery' ? customer.address : '',
        area: spec.type === 'delivery' ? customer.area : '',
        notes: spec.notes || '',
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
        reference: spec.paymentMethod === 'online' ? `PAY-${number.replace('KB-', '')}` : '',
      },
      status: spec.status,
      statusHistory: history,
      shiftId: spec.shiftId || null,
      cancelReason: spec.cancelReason || '',
      preferredTime: '',
      createdBy: spec.source === 'pos' ? staffByRole.cashier.name : 'Website',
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
      const source = i % 4 === 2 ? 'pos' : (i === 3 && d % 2 === 0 ? 'pos' : 'website');
      const type = TYPES_BY_SOURCE[source][(dayIndex + i) % TYPES_BY_SOURCE[source].length];
      const [hh, mm] = times[i].split(':').map(Number);
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      dt.setHours(hh, mm, (dayIndex * 13 + i * 7) % 60, 0);
      const combo = COMBOS[(dayIndex * 4 + i) % COMBOS.length];
      const paymentMethod = source === 'pos' ? (i % 2 === 0 ? 'cash' : 'card') : (i % 3 === 0 ? 'online' : (i % 2 === 0 ? 'cash' : 'card'));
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
        coupon: i === 1 && d % 2 === 0 ? 'WELCOME10' : null,
        shiftId: source === 'pos' ? shiftByDay[d]?.id : null,
        cancelReason: status === 'cancelled' ? (i === 3 ? 'Customer asked to cancel' : 'Item unavailable') : '',
        notes: i === 2 ? 'Please go easy on the chili.' : '',
      });
    });
  });

  const todayMinutes = [95, 58, 38, 26, 17, 9, 4];
  const todayStatuses = ['completed', 'completed', 'out_for_delivery', 'ready', 'preparing', 'new', 'new'];
  const todaySpecs = [
    { source: 'website', type: 'delivery', items: COMBOS[0], method: 'online', pay: 'paid', customer: 0, coupon: 'KEBDALOVE' },
    { source: 'pos', type: 'dine-in', items: COMBOS[4], method: 'cash', pay: 'paid', customer: 1 },
    { source: 'website', type: 'delivery', items: COMBOS[8], method: 'online', pay: 'paid', customer: 2, notes: 'Ring the bell twice, please.' },
    { source: 'website', type: 'pickup', items: COMBOS[2], method: 'online', pay: 'paid', customer: 3 },
    { source: 'pos', type: 'takeaway', items: COMBOS[3], method: 'card', pay: 'paid', customer: 4 },
    { source: 'website', type: 'delivery', items: COMBOS[10], method: 'cash', pay: 'pending', customer: 5, notes: 'Extra napkins and bread.' },
    { source: 'website', type: 'pickup', items: COMBOS[6], method: 'online', pay: 'paid', customer: 6 },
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
    { id: 'audit_1', at: nowMinus(60 * 48), actor: 'Ahmed El-Sayed', role: 'owner', action: 'settings.updated', details: 'Updated delivery fee for New Cairo to EGP 50' },
    { id: 'audit_2', at: nowMinus(60 * 30), actor: 'Mona Khalil', role: 'manager', action: 'product.price_changed', details: 'Mixed Grill Platter: EGP 300 → EGP 320' },
    { id: 'audit_3', at: nowMinus(60 * 26), actor: 'Karim Adel', role: 'cashier', action: 'shift.opened', details: 'Opening cash EGP 500' },
    { id: 'audit_4', at: nowMinus(60 * 5), actor: 'Mona Khalil', role: 'manager', action: 'order.cancelled', details: `${orders.find((o) => o.cancelReason === 'Item unavailable')?.number || 'KB-1011'} cancelled — Item unavailable` },
    { id: 'audit_5', at: nowMinus(60 * 3), actor: 'Hany Mostafa', role: 'kitchen', action: 'order.ready', details: `${orders.find((o) => o.status === 'ready')?.number || 'KB-1028'} marked ready` },
  ];

  const state = {
    version: 1,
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
