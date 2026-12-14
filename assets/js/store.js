import {
  createSeedState,
  computeShiftTotals,
  DB_KEY,
  SESSION_KEY,
  STATUS,
  staffCan,
  CAPABILITIES,
  SOURCES,
} from './data.js';
import { normPhone, nowIso, uid, sum } from './utils.js';
import { tt } from './i18n.js';

let state = loadState();
const subscribers = new Set();
let channel = null;
try {
  channel = 'BroadcastChannel' in window ? new BroadcastChannel('kebda-house') : null;
} catch {
  channel = null;
}

function loadState() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      const seed = createSeedState();
      localStorage.setItem(DB_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return parsed && parsed.version === 4 ? parsed : createSeedState();
  } catch {
    return createSeedState();
  }
}

function persist() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Unable to persist demo data', err);
  }
}

function publish(meta = {}) {
  const payload = { type: meta.type || 'change', ...meta };
  subscribers.forEach((fn) => {
    try {
      fn(payload);
    } catch (err) {
      console.error('Store subscriber failed', err);
    }
  });
  if (channel) {
    try {
      channel.postMessage({ type: 'db-sync', meta: payload });
    } catch {
      /* noop */
    }
  }
}

function commit(meta) {
  state.rev = (state.rev || 0) + 1;
  persist();
  publish(meta);
}

function deny(capability, english, arabic) {
  const staff = currentStaff();
  if (staff && staffCan(staff, capability)) return null;
  return { ok: false, message: tt(english, arabic) };
}

function staffFor(capabilities = []) {
  const staff = currentStaff();
  if (!staff) return null;
  return capabilities.some((cap) => staffCan(staff, cap)) ? staff : null;
}

if (channel) {
  channel.onmessage = (event) => {
    if (event.data?.type !== 'db-sync') return;
    const fresh = loadState();
    state = fresh;
    sendSubscribers({ type: 'sync', ...(event.data.meta || {}) });
  };
}

window.addEventListener('storage', (event) => {
  if (event.key === DB_KEY && event.newValue) {
    try {
      state = JSON.parse(event.newValue);
      sendSubscribers({ type: 'sync' });
    } catch {
      /* ignore */
    }
  }
  if (event.key === SESSION_KEY) {
    publish({ type: 'auth' });
  }
});

function sendSubscribers(meta) {
  subscribers.forEach((fn) => {
    try {
      fn(meta);
    } catch (err) {
      console.error('Store subscriber failed', err);
    }
  });
}

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function getState() {
  return state;
}

export function getRestaurant() {
  return state.restaurant;
}

export function getCategories({ visibleOnly = false, includeArchived = false } = {}) {
  const cats = [...state.categories]
    .filter((c) => includeArchived || !c.archived)
    .sort((a, b) => a.sort - b.sort);
  return visibleOnly ? cats.filter((c) => c.visible) : cats;
}

export function getProducts({ includeArchived = false } = {}) {
  const archivedCategories = new Set(
    state.categories.filter((c) => c.archived).map((c) => c.id)
  );
  return state.products.filter((p) => (includeArchived || !p.archived)
    && (includeArchived || !archivedCategories.has(p.categoryId)));
}

export function getProduct(id) {
  return state.products.find((p) => p.id === id) || null;
}

export function getOrders() {
  return [...state.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function getOrder(id) {
  return state.orders.find((o) => o.id === id) || state.orders.find((o) => o.number === id) || null;
}

export function getOrderByNumber(number) {
  return state.orders.find((o) => o.number.toLowerCase() === String(number).trim().toLowerCase()) || null;
}

export function getStaff() {
  return [...state.staff];
}

export function getCoupons() {
  return [...state.coupons];
}

export function getShifts() {
  return [...state.shifts].sort((a, b) => new Date(b.openedAt) - new Date(a.openedAt));
}

export function getOpenShift() {
  return state.shifts.find((s) => s.status === 'open') || null;
}

export function getShift(id) {
  return state.shifts.find((s) => s.id === id) || null;
}

export function getAudit() {
  return [...state.audit].sort((a, b) => new Date(b.at) - new Date(a.at));
}

export function currentStaff() {
  let id = null;
  try {
    id = localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
  if (!id) return null;
  const staff = state.staff.find((s) => s.id === id);
  if (!staff || !staff.active) {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    return null;
  }
  return staff;
}

export function login(phone, password) {
  const normalized = normPhone(phone);
  const staff = state.staff.find((s) => normPhone(s.phone) === normalized);
  if (!staff) return { ok: false, message: tt('No staff account matches that phone number.', 'لا يوجد حساب موظف بهذا رقم الهاتف.') };
  if (!staff.active) return { ok: false, message: tt('This staff account is disabled. Contact the owner.', 'هذا الحساب معطل. تواصل مع المالك.') };
  if (staff.password !== password) return { ok: false, message: tt('Incorrect password. Try again.', 'كلمة المرور غير صحيحة. حاول مرة أخرى.') };
  try {
    localStorage.setItem(SESSION_KEY, staff.id);
  } catch {
    return { ok: false, message: tt('This browser is blocking local storage.', 'المتصفح يمنع التخزين المحلي.') };
  }
  addAuditEntry('auth.login', `${staff.name} signed in`, `تسجيل دخول ${staff.nameAr || staff.name}`);
  persist();
  publish({ type: 'auth' });
  return { ok: true, staff };
}

export function logout() {
  const staff = currentStaff();
  if (staff) addAuditEntry('auth.logout', `${staff.name} signed out`, `تسجيل خروج ${staff.nameAr || staff.name}`);
  persist();
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  publish({ type: 'auth' });
}

export function canCurrent(capability) {
  const staff = currentStaff();
  return !!staff && staffCan(staff, capability);
}

export function getErrors() {
  return [...(state.errors || [])].sort((a, b) => new Date(b.at) - new Date(a.at));
}

export function addErrorRecord(message, context = '') {
  state.errors = state.errors || [];
  state.errors.unshift({
    id: uid('err'),
    at: nowIso(),
    message: String(message || 'Unknown error').slice(0, 300),
    context: String(context || '').slice(0, 300),
    actor: currentStaff()?.name || 'System',
  });
  state.errors = state.errors.slice(0, 50);
  persist();
}

export function clearErrorRecords() {
  state.errors = [];
  commit({ type: 'errors.cleared' });
}

export function addAuditEntry(action, details, detailsAr = '') {
  const staff = currentStaff();
  state.audit.unshift({
    id: uid('audit'),
    at: nowIso(),
    actor: staff?.name || 'System',
    role: staff?.role || 'system',
    action,
    details,
    detailsAr,
  });
  state.audit = state.audit.slice(0, 250);
}



export function validateCoupon(code, subtotal) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return { ok: false, message: tt('Enter a coupon code.', 'أدخل كود الخصم.'), coupon: null, amount: 0 };
  const coupon = state.coupons.find((c) => c.code.toUpperCase() === clean);
  if (!coupon) return { ok: false, message: tt('That coupon code was not found.', 'كود الخصم غير موجود.'), coupon: null, amount: 0 };
  if (!coupon.active) return { ok: false, message: tt('This coupon is not active.', 'هذا الكوبون غير مفعّل.'), coupon, amount: 0 };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { ok: false, message: tt('This coupon has expired.', 'انتهت صلاحية هذا الكوبون.'), coupon, amount: 0 };
  }
  if (subtotal < coupon.minOrder) {
    return {
      ok: false,
      message: tt(`Minimum order for ${coupon.code} is EGP ${coupon.minOrder}.`, `الحد الأدنى لاستخدام ${coupon.code} هو ${coupon.minOrder} ج.م.`),
      coupon,
      amount: 0,
    };
  }
  const amount = coupon.type === 'percent'
    ? Math.round(subtotal * (Math.min(100, coupon.value) / 100) * 100) / 100
    : Math.min(coupon.value, subtotal);
  return { ok: true, message: tt(`${coupon.code} applied`, `تم تطبيق ${coupon.code}`), coupon, amount };
}

export function getActiveOffers() {
  return state.coupons
    .filter((c) => c.showOnWebsite !== false && c.active)
    .filter((c) => !c.expiresAt || new Date(c.expiresAt).getTime() > Date.now())
    .sort((a, b) => (a.minOrder || 0) - (b.minOrder || 0));
}

export function quoteOrder({ items, type, areaName, couponCode, taxRate, manualDiscount, channel = 'website' }) {
  const subtotal = Math.round(sum(items, (i) => i.lineTotal) * 100) / 100;
  let discount = null;
  const manualValue = Number(manualDiscount?.value) || 0;
  if (manualValue > 0) {
    const amount = manualDiscount.type === 'percent'
      ? Math.round(subtotal * (Math.min(100, manualValue) / 100) * 100) / 100
      : Math.min(manualValue, subtotal);
    discount = {
      code: 'POS DISCOUNT',
      codeAr: 'خصم كاشير',
      type: manualDiscount.type === 'percent' ? 'percent' : 'fixed',
      value: manualValue,
      amount,
    };
  } else if (couponCode && channel === 'website') {
    const result = validateCoupon(couponCode, subtotal);
    if (result.ok) {
      discount = {
        code: result.coupon.code,
        type: result.coupon.type,
        value: result.coupon.value,
        amount: result.amount,
      };
    }
  }
  const restaurant = state.restaurant;
  let deliveryFee = 0;
  if (type === 'delivery') {
    if (restaurant.delivery.mode === 'flat') {
      deliveryFee = Number(restaurant.delivery.flatFee) || 0;
    } else {
      const area = restaurant.delivery.areas.find((a) => a.name === areaName) || restaurant.delivery.areas[0];
      deliveryFee = area?.fee || 0;
    }
    if (restaurant.delivery.freeOver > 0 && subtotal >= restaurant.delivery.freeOver) deliveryFee = 0;
  }
  const taxable = Math.max(0, subtotal - (discount?.amount || 0)) + deliveryFee;
  const rate = Number(taxRate ?? restaurant.taxRate) || 0;
  const inclusive = restaurant.taxMode === 'inclusive';
  const tax = inclusive
    ? Math.round(taxable * (rate / (100 + rate)) * 100) / 100
    : Math.round(taxable * (rate / 100) * 100) / 100;
  const total = Math.max(0, Math.round((inclusive ? taxable : taxable + tax) * 100) / 100);
  const minOrder = restaurant.delivery.minOrder;
  const minOrderMet = type !== 'delivery' || subtotal >= minOrder;
  return { subtotal, discount, deliveryFee, tax, total, minOrder, minOrderMet, taxMode: restaurant.taxMode || 'exclusive' };
}

function mergeLatestOrders() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return;
    const latest = JSON.parse(raw);
    if (!latest || latest.version !== 3) return;
    const ids = new Set(state.orders.map((o) => o.id));
    (latest.orders || []).forEach((order) => {
      if (!ids.has(order.id)) {
        state.orders.push(order);
        ids.add(order.id);
      }
    });
    state.counters.order = Math.max(state.counters.order || 0, latest.counters?.order || 0);
  } catch {
    /* local storage unavailable — continue with in-memory state */
  }
}

export function createOrder(input) {
  if (input.source === 'pos') {
    const denied = deny('pos', 'You do not have permission to create POS sales.', 'ليس لديك صلاحية تسجيل مبيعات الكاشير.');
    if (denied) throw new Error(denied.message);
  }
  if (input.source === 'talabat' && !staffFor(['orders_manage', 'settings_view'])) {
    throw new Error(tt('Only a manager or owner can import Talabat orders.', 'المدير أو المالك فقط يمكنه استيراد طلبات طلبات.'));
  }
  mergeLatestOrders();
  const staff = currentStaff();
  const restaurant = state.restaurant;
  const items = input.items.map((item) => {
    const product = state.products.find((p) => p.id === item.productId);
    return {
      productId: item.productId,
      name: item.name,
      nameAr: item.nameAr || product?.nameAr || '',
      art: item.art,
      qty: Math.max(1, Number(item.qty) || 1),
      options: (item.options || []).map((option) => {
        const group = product?.options?.find((g) => g.id === option.groupId);
        const choice = group?.choices?.find((c) => c.id === option.choiceId);
        return {
          ...option,
          groupNameAr: option.groupNameAr || group?.nameAr || '',
          choiceNameAr: option.choiceNameAr || choice?.nameAr || '',
        };
      }),
      unitPrice: Number(item.unitPrice) || 0,
      lineTotal: Number(item.lineTotal) || 0,
      notes: item.notes || '',
    };
  });
  const totals = quoteOrder({
    items,
    type: input.type,
    areaName: input.area,
    couponCode: input.couponCode,
    manualDiscount: input.manualDiscount,
    channel: input.source,
  });
  const now = nowIso();
  if (input.sourceRef) {
    const duplicate = state.orders.find((o) => o.sourceRef && o.sourceRef === input.sourceRef);
    if (duplicate) {
      throw new Error(tt(`Talabat order ${input.sourceRef} was already imported as ${duplicate.number}.`, `طلب طلبات ${input.sourceRef} تم استيراده بالفعل برقم ${duplicate.number}.`));
    }
  }
  state.counters.order = (state.counters.order || 1000) + 1;
  const number = `KB-${state.counters.order}`;
  const openShift = getOpenShift();
  const paymentMethod = input.paymentMethod || 'cash';
  const paymentStatus = input.paymentStatus
    || (paymentMethod === 'cash' && input.source === 'website' ? 'pending' : input.source === 'website' && paymentMethod === 'online' ? 'pending' : 'paid');
  const area = restaurant.delivery.areas.find((a) => a.name === input.customer?.area);
  const sourceRef = input.sourceRef || '';
  const transactionRef = input.terminalRef
    || (paymentMethod === 'online' && paymentStatus === 'paid' ? `PAY-${number.replace('KB-', '')}-${Math.floor(Math.random() * 900 + 100)}` : '');
  const order = {
    id: uid('order'),
    number,
    createdAt: now,
    source: input.source,
    sourceRef,
    type: input.type,
    customer: {
      name: (input.customer?.name || '').trim(),
      nameAr: (input.customer?.nameAr || '').trim(),
      phone: normPhone(input.customer?.phone),
      address: input.type === 'delivery' ? (input.customer?.address || '').trim() : '',
      addressAr: input.type === 'delivery' ? (input.customer?.addressAr || '').trim() : '',
      area: input.type === 'delivery' ? (input.customer?.area || '') : '',
      areaAr: input.type === 'delivery' ? (area?.nameAr || input.customer?.areaAr || '') : '',
      notes: (input.customer?.notes || '').trim(),
      notesAr: (input.customer?.notesAr || '').trim(),
    },
    items,
    subtotal: totals.subtotal,
    deliveryFee: totals.deliveryFee,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total,
    payment: {
      method: paymentMethod,
      status: paymentStatus,
      paidAt: paymentStatus === 'paid' ? now : null,
      reference: transactionRef,
      terminalRef: input.terminalRef || '',
      ...(input.source === 'talabat' ? {
        settlement: {
          provider: 'talabat',
          status: input.settlementStatus || 'pending',
          reference: sourceRef,
          settledAt: input.settlementStatus === 'settled' ? now : null,
        },
      } : {}),
    },
    status: 'new',
    rejected: false,
    statusHistory: [{
      status: 'new',
      at: now,
      by: input.source === 'website' ? 'Website' : input.source === 'talabat' ? 'Talabat' : (staff?.name || 'POS'),
    }],
    shiftId: input.source === 'pos' ? (input.shiftId || openShift?.id || null) : null,
    cancelReason: '',
    cancelReasonAr: '',
    preferredTime: input.preferredTime || '',
    preferredTimeStatus: input.preferredTime && input.preferredTime !== 'ASAP' ? 'requested' : 'none',
    createdBy: input.source === 'website' ? 'Website' : input.source === 'talabat' ? 'Talabat' : (staff?.name || 'POS'),
    createdByNameAr: input.source === 'website' ? 'الموقع' : input.source === 'talabat' ? 'طلبات' : (staff?.nameAr || staff?.name || 'الكاشير'),
    rating: null,
  };

  state.orders.push(order);
  upsertCustomer(order);
  const sourceLabel = SOURCES[input.source]?.label || input.source;
  addAuditEntry('order.created', `${number} created via ${sourceLabel} — EGP ${order.total}`, `${number} تم إنشاؤه عبر ${SOURCES[input.source]?.labelAr || sourceLabel} — ${order.total} ج.م`);
  if (totals.discount) {
    addAuditEntry('order.discount', `${number}: ${totals.discount.code} discount of EGP ${totals.discount.amount} applied`, `${number}: تم تطبيق خصم ${totals.discount.code} بقيمة ${totals.discount.amount} ج.م`);
  }
  commit({ type: 'order.created', orderId: order.id, orderNumber: order.number, source: order.source });
  return order;
}

function upsertCustomer(order) {
  if (!order.customer.phone) return;
  const existing = state.customers.find((c) => c.phone === order.customer.phone);
  if (existing) {
    existing.name = order.customer.name || existing.name;
    if (order.customer.nameAr) existing.nameAr = order.customer.nameAr;
    if (order.customer.address) existing.address = order.customer.address;
    if (order.customer.addressAr) existing.addressAr = order.customer.addressAr;
    if (order.customer.area) existing.area = order.customer.area;
    if (order.customer.areaAr) existing.areaAr = order.customer.areaAr;
    existing.lastOrderAt = order.createdAt;
  } else {
    state.customers.push({
      id: uid('cust'),
      name: order.customer.name || 'Guest',
      nameAr: order.customer.nameAr || '',
      phone: order.customer.phone,
      address: order.customer.address || '',
      addressAr: order.customer.addressAr || '',
      area: order.customer.area || '',
      areaAr: order.customer.areaAr || '',
      lastOrderAt: order.createdAt,
    });
  }
}

const NEXT_STATUS = {
  new: ['accepted'],
  accepted: ['preparing'],
  preparing: ['ready'],
  ready: ['out_for_delivery', 'completed'],
  out_for_delivery: ['completed'],
};

export function setOrderStatus(orderId, status, options = {}) {
  const staff = currentStaff();
  if (staff && !staffCan(staff, 'orders_manage') && !staffCan(staff, 'kds')) {
    return { ok: false, message: tt('You do not have permission to update orders.', 'ليس لديك صلاحية تحديث الطلبات.') };
  }
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  if (!STATUS[status] || status === 'cancelled') return { ok: false, message: tt('Invalid status.', 'حالة غير صالحة.') };
  if (order.status === 'cancelled') return { ok: false, message: tt('Cancelled orders cannot be updated.', 'لا يمكن تحديث الطلبات الملغاة.') };
  if (order.status === status) return { ok: false, message: tt('Order is already at that status.', 'الطلب بالفعل في هذه الحالة.') };
  const allowed = NEXT_STATUS[order.status] || [];
  if (!allowed.includes(status)) {
    return { ok: false, message: tt('Orders must move through the status flow in order.', 'يجب أن يمر الطلب بمراحل الحالة بالترتيب.') };
  }
  order.status = status;
  order.statusHistory.push({
    status,
    at: nowIso(),
    by: options.by || staff?.name || 'System',
    ...(options.reason ? { reason: options.reason } : {}),
  });
  if (status === 'completed' && order.payment.status === 'pending' && order.payment.method !== 'online') {
    order.payment.status = 'paid';
    order.payment.paidAt = nowIso();
    attachCashToOpenShift(order);
  }
  addAuditEntry('order.status', `${order.number} moved to ${STATUS[status].label}${options.reason ? ` — ${options.reason}` : ''}`, `${order.number} انتقل إلى ${STATUS[status].labelAr || STATUS[status].label}${options.reason ? ` — ${options.reason}` : ''}`);
  commit({ type: 'order.status', orderId: order.id, orderNumber: order.number, status });
  return { ok: true, order };
}

export function cancelOrder(orderId, reason, options = {}) {
  const denied = deny('cancel', 'You do not have permission to cancel orders.', 'ليس لديك صلاحية إلغاء الطلبات.');
  if (denied) return denied;
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  if (order.status === 'cancelled') return { ok: false, message: tt('This order is already cancelled.', 'هذا الطلب ملغي بالفعل.') };
  const clean = String(reason || '').trim();
  if (!clean) return { ok: false, message: tt('A cancellation reason is required.', 'سبب الإلغاء مطلوب.') };
  const staff = currentStaff();
  order.status = 'cancelled';
  order.cancelReason = clean;
  order.cancelReasonAr = String(options.reasonAr || '').trim();
  if (options.rejected) {
    order.rejected = true;
    order.rejectedAt = nowIso();
  }
  if (order.payment.method === 'talabat') {
    order.payment.status = 'cancelled';
    if (order.payment.settlement) order.payment.settlement.status = 'cancelled';
  } else if (order.payment.status === 'paid') {
    order.payment.status = 'refunded';
    order.payment.refundedAt = nowIso();
    order.payment.refundNote = clean;
  } else if (order.payment.status === 'pending') {
    order.payment.status = 'cancelled';
  }
  order.statusHistory.push({ status: 'cancelled', at: nowIso(), by: staff?.name || 'System', reason: clean });
  addAuditEntry(
    options.rejected ? 'order.rejected' : 'order.cancelled',
    `${order.number} ${options.rejected ? 'rejected' : 'cancelled'} — ${clean}`,
    `${order.number} ${options.rejected ? 'تم رفضه' : 'تم إلغاؤه'} — ${options.reasonAr || clean}`
  );
  commit({ type: 'order.cancelled', orderId: order.id, orderNumber: order.number, rejected: !!options.rejected });
  return { ok: true, order };
}

export function requestCancellation(orderId, reason) {
  const staff = currentStaff();
  if (!staff) return { ok: false, message: tt('Sign in to request a cancellation.', 'سجّل الدخول لطلب الإلغاء.') };
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  if (order.status === 'cancelled') return { ok: false, message: tt('This order is already cancelled.', 'هذا الطلب ملغي بالفعل.') };
  const clean = String(reason || '').trim();
  if (!clean) return { ok: false, message: tt('Add a short reason for the manager.', 'أضف سببًا مختصرًا للمدير.') };
  order.cancellationRequested = { by: staff.name, role: staff.role, at: nowIso(), reason: clean };
  addAuditEntry('order.cancel_requested', `${order.number}: cancellation requested by ${staff.name} — ${clean}`, `${order.number}: طلب إلغاء من ${staff.nameAr || staff.name} — ${clean}`);
  commit({ type: 'order.cancel_requested', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

function attachCashToOpenShift(order) {
  if (order.source !== 'pos' || order.payment.method !== 'cash' || order.shiftId) return;
  const open = getOpenShift();
  if (open) order.shiftId = open.id;
}

export function markOrderPaid(orderId, method, options = {}) {
  const denied = deny('payments', 'You do not have permission to record payments.', 'ليس لديك صلاحية تسجيل المدفوعات.');
  if (denied) return denied;
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  order.payment.status = 'paid';
  order.payment.paidAt = nowIso();
  if (method) order.payment.method = method;
  if (options.reference) order.payment.reference = options.reference;
  if (options.terminalRef) order.payment.terminalRef = options.terminalRef;
  attachCashToOpenShift(order);
  addAuditEntry('order.payment', `${order.number} marked paid (${order.payment.method})`, `${order.number} تم تأكيد دفعه (${order.payment.method})`);
  commit({ type: 'order.paid', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

export function setPaymentStatus(orderId, status, options = {}) {
  const staff = currentStaff();
  if (staff && !staffCan(staff, 'payments') && !staffCan(staff, 'refunds')) {
    return { ok: false, message: tt('You do not have permission to change payments.', 'ليس لديك صلاحية تعديل المدفوعات.') };
  }
  if (!['pending', 'paid', 'failed', 'cancelled', 'refunded'].includes(status)) {
    return { ok: false, message: tt('Invalid payment status.', 'حالة دفع غير صالحة.') };
  }
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  order.payment.status = status;
  if (status === 'paid') {
    order.payment.paidAt = nowIso();
    if (options.reference) order.payment.reference = options.reference;
    attachCashToOpenShift(order);
  }
  if (status === 'refunded') order.payment.refundedAt = nowIso();
  if (status === 'cancelled') order.payment.cancelledAt = nowIso();
  if (options.reference) order.payment.reference = options.reference;
  if (options.note) order.payment.note = options.note;
  addAuditEntry('order.payment', `${order.number} payment ${status}${options.reference ? ` — ${options.reference}` : ''}`, `${order.number} حالة الدفع ${status}${options.reference ? ` — ${options.reference}` : ''}`);
  commit({ type: 'order.paid', orderId: order.id, orderNumber: order.number, status });
  return { ok: true, order };
}

/** Customer-side Paymob retry: only applies to website online orders, never creates a new sale. */
export function completeOnlinePayment(orderId, { success = true, reference = '', note = '' } = {}) {
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  if (order.source !== 'website' || order.payment.method !== 'online') {
    return { ok: false, message: tt('This is not an online website order.', 'هذا ليس طلبًا أونلاين من الموقع.') };
  }
  if (order.status === 'cancelled') return { ok: false, message: tt('This order was cancelled.', 'هذا الطلب ملغي.') };
  const ref = reference || order.payment.reference || `PAY-${order.number.replace('KB-', '')}-${Math.floor(Math.random() * 9000 + 1000)}`;
  if (success) {
    order.payment.status = 'paid';
    order.payment.paidAt = nowIso();
    order.payment.reference = ref;
    order.payment.failureReason = '';
    addAuditEntry('order.payment', `${order.number} paid online — ${ref}`, `${order.number} تم دفعه أونلاين — ${ref}`);
    commit({ type: 'order.paid', orderId: order.id, orderNumber: order.number });
  } else {
    order.payment.status = 'failed';
    order.payment.reference = ref;
    order.payment.failureReason = note || 'Demo payment declined';
    addAuditEntry('order.payment_failed', `${order.number} online payment failed — ${order.payment.failureReason}`, `${order.number} فشل الدفع الأونلاين — ${order.payment.failureReason}`);
    commit({ type: 'order.payment_failed', orderId: order.id, orderNumber: order.number });
  }
  return { ok: true, order };
}

export function refundOrder(orderId, note = '', { channel = 'manual' } = {}) {
  const denied = deny('refunds', 'You do not have permission to record refunds.', 'ليس لديك صلاحية تسجيل المبالغ المستردة.');
  if (denied) return denied;
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  if (order.payment.status !== 'paid') return { ok: false, message: tt('Only paid orders can be refunded.', 'يمكن استرداد الطلبات المدفوعة فقط.') };
  order.payment.status = 'refunded';
  order.payment.refundedAt = nowIso();
  order.payment.refundNote = note;
  order.payment.refundChannel = order.payment.method === 'online' && channel === 'paymob' ? 'paymob' : 'manual';
  order.payment.refundReference = order.payment.refundChannel === 'paymob'
    ? `RF-${order.number.replace('KB-', '')}-${Math.floor(Math.random() * 900 + 100)}`
    : '';
  addAuditEntry(
    'order.refunded',
    `${order.number} refunded${order.payment.refundChannel === 'paymob' ? ' through Paymob (demo)' : ''}${note ? ` — ${note}` : ''}`,
    `${order.number} تم استرداده${order.payment.refundChannel === 'paymob' ? ' عبر Paymob (تجريبي)' : ''}${note ? ` — ${note}` : ''}`
  );
  commit({ type: 'order.refunded', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

/** Demo-only Talabat intake. Production requires an approved Talabat integration. */
export function importTalabatOrder(spec = {}) {
  const staff = currentStaff();
  if (!staff || !staffCan(staff, 'orders_manage') && !staffCan(staff, 'settings_view')) {
    return { ok: false, message: tt('Only a manager or owner can import Talabat orders.', 'المدير أو المالك فقط يمكنه استيراد طلبات طلبات.') };
  }
  const products = state.products.filter((p) => !p.archived && p.available);
  if (!products.length) return { ok: false, message: tt('No available products to import.', 'لا توجد منتجات متاحة للاستيراد.') };
  const ref = spec.sourceRef || `TB-${Math.floor(480000 + Math.random() * 9000)}`;
  const existing = state.orders.find((o) => o.sourceRef === ref);
  if (existing) {
    return {
      ok: false,
      duplicate: true,
      message: tt(`Duplicate blocked: ${ref} is already ${existing.number}. No new order was created.`, `تم منع التكرار: ${ref} موجود بالفعل برقم ${existing.number}. لم يتم إنشاء طلب جديد.`),
    };
  }
  const picks = products.slice(0, 2);
  const items = picks.map((product, i) => {
    const qty = i === 0 ? 2 : 1;
    return {
      productId: product.id,
      name: product.name,
      nameAr: product.nameAr,
      art: product.art,
      qty,
      options: [],
      unitPrice: product.price,
      lineTotal: product.price * qty,
      notes: '',
    };
  });
  const customer = state.customers[Math.floor(Math.random() * state.customers.length)];
  const order = createOrder({
    source: 'talabat',
    type: 'delivery',
    items,
    customer: {
      name: customer.name,
      nameAr: customer.nameAr,
      phone: customer.phone,
      address: customer.address,
      addressAr: customer.addressAr,
      area: customer.area,
      notes: 'Talabat order — imported for the demo.',
      notesAr: 'طلب طلبات — مستورد للعرض.',
    },
    paymentMethod: 'talabat',
    paymentStatus: 'paid',
    sourceRef: ref,
    settlementStatus: 'pending',
  });
  addAuditEntry('talabat.imported', `${ref} imported as ${order.number}`, `تم استيراد ${ref} برقم ${order.number}`);
  commit({ type: 'order.created', orderId: order.id, orderNumber: order.number, source: 'talabat' });
  return { ok: true, order, message: tt(`${ref} imported as ${order.number}. Duplicate protection is active.`, `تم استيراد ${ref} برقم ${order.number}. حماية التكرار مفعّلة.`) };
}

function logTalabat(action, label, labelAr, detail, detailAr) {
  const talabat = state.restaurant.talabat || (state.restaurant.talabat = { log: [] });
  talabat.log = talabat.log || [];
  talabat.log.unshift({ id: uid('talabat'), at: nowIso(), action, label, labelAr, detail, detailAr });
  talabat.log = talabat.log.slice(0, 25);
}

export function getTalabat() {
  return state.restaurant.talabat || { approved: false, log: [] };
}

export function syncTalabatMenu() {
  const staff = currentStaff();
  if (!staff || !staffCan(staff, 'orders_manage') && !staffCan(staff, 'settings_view')) {
    return { ok: false, message: tt('Only a manager or owner can sync the Talabat menu.', 'المدير أو المالك فقط يمكنه مزامنة منيو طلبات.') };
  }
  const talabat = state.restaurant.talabat || (state.restaurant.talabat = { log: [] });
  const products = state.products.filter((p) => !p.archived && !p.hidden);
  const available = products.filter((p) => p.available);
  const optionGroups = products.reduce((total, p) => total + (p.options?.length || 0), 0);
  talabat.lastMenuSyncAt = nowIso();
  talabat.menuSync = true;
  talabat.availabilitySync = true;
  const detail = `${products.length} products mapped, ${available.length} available, ${optionGroups} option groups matched.`;
  const detailAr = `${products.length} منتجًا مربوط، ${available.length} متاح، و${optionGroups} مجموعة خيارات مطابقة.`;
  logTalabat('menu_sync', 'Menu availability pushed', 'تم إرسال إتاحة المنيو', detail, detailAr);
  addAuditEntry('talabat.menu_sync', `Talabat menu sync — ${detail}`, `مزامنة منيو طلبات — ${detailAr}`);
  commit({ type: 'talabat.synced' });
  return { ok: true, message: tt(`Talabat menu sync complete. ${detail}`, `تمت مزامنة منيو طلبات. ${detailAr}`) };
}

export function syncTalabatClosure() {
  const staff = currentStaff();
  if (!staff || !staffCan(staff, 'orders_manage') && !staffCan(staff, 'settings_view')) {
    return { ok: false, message: tt('Only a manager or owner can sync Talabat availability.', 'المدير أو المالك فقط يمكنه مزامنة إتاحة طلبات.') };
  }
  const restaurant = state.restaurant;
  const talabat = restaurant.talabat || (restaurant.talabat = { log: [] });
  const open = restaurant.isOpen && !restaurant.temporaryClosed;
  talabat.lastClosureSyncAt = nowIso();
  talabat.closureSync = true;
  const detail = open ? 'Restaurant marked open for Talabat orders.' : `Restaurant marked closed for Talabat orders${restaurant.closureMessage ? ` — ${restaurant.closureMessage}` : ''}.`;
  const detailAr = open ? 'المطعم مفتوح لطلبات طلبات.' : `المطعم مغلق أمام طلبات${restaurant.closureMessageAr ? ` — ${restaurant.closureMessageAr}` : ''}.`;
  logTalabat('closure_sync', open ? 'Restaurant status pushed: open' : 'Restaurant status pushed: closed', open ? 'تم إرسال حالة المطعم: مفتوح' : 'تم إرسال حالة المطعم: مغلق', detail, detailAr);
  addAuditEntry('talabat.closure_sync', `Talabat availability sync — ${detail}`, `مزامنة إتاحة طلبات — ${detailAr}`);
  commit({ type: 'talabat.synced' });
  return { ok: true, open, message: tt(detail, detailAr) };
}

export function pushTalabatStatus(orderId) {
  const staff = currentStaff();
  if (!staff || !staffCan(staff, 'orders_manage') && !staffCan(staff, 'settings_view')) {
    return { ok: false, message: tt('Only a manager or owner can send Talabat updates.', 'المدير أو المالك فقط يمكنه إرسال تحديثات طلبات.') };
  }
  const order = getOrder(orderId);
  if (!order || order.source !== 'talabat') {
    return { ok: false, message: tt('This is not a Talabat order.', 'هذا ليس طلب طلبات.') };
  }
  order.talabatSync = order.talabatSync || [];
  order.talabatSync.unshift({ at: nowIso(), status: order.status, by: staff.name });
  order.talabatSyncStatus = order.status;
  const label = STATUS[order.status]?.label || order.status;
  const labelAr = STATUS[order.status]?.labelAr || label;
  logTalabat('status_push', `Status update sent: ${label}`, `تم إرسال تحديث الحالة: ${labelAr}`, `${order.number} · Talabat reference ${order.sourceRef || '—'}`, `${order.number} · مرجع طلبات ${order.sourceRef || '—'}`);
  addAuditEntry('talabat.status_push', `${order.number} status sent to Talabat — ${label}`, `${order.number} تم إرسال الحالة إلى طلبات — ${labelAr}`);
  commit({ type: 'talabat.synced', orderId: order.id, orderNumber: order.number });
  return { ok: true, message: tt(`${order.number} status sent to Talabat.`, `تم إرسال حالة ${order.number} إلى طلبات.`) };
}

export function markTalabatSettled(orderId) {
  const denied = deny('payments', 'You do not have permission to record settlements.', 'ليس لديك صلاحية تسجيل التسويات.');
  if (denied) return denied;
  const order = getOrder(orderId);
  if (!order || !order.payment.settlement) {
    return { ok: false, message: tt('This order has no Talabat settlement.', 'لا توجد تسوية طلبات لهذا الطلب.') };
  }
  order.payment.settlement.status = 'settled';
  order.payment.settlement.settledAt = nowIso();
  addAuditEntry('talabat.settled', `${order.number} Talabat settlement recorded`, `${order.number} تم تسجيل تسوية طلبات`);
  commit({ type: 'order.paid', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

export function openShift({ staffId, openingCash }) {
  const operator = currentStaff();
  if (!operator || !staffCan(operator, 'shifts')) {
    return { ok: false, message: tt('You do not have permission to open a shift.', 'ليس لديك صلاحية فتح وردية.') };
  }
  const existing = getOpenShift();
  if (existing) return { ok: false, message: tt(`A shift is already open for ${existing.staffName}. Close it first.`, `توجد وردية مفتوحة بالفعل لـ ${existing.staffName}. أغلقها أولًا.`) };
  const staff = state.staff.find((s) => s.id === (staffId || operator.id));
  if (!staff) return { ok: false, message: tt('Choose a cashier.', 'اختر كاشير.') };
  if (!staffCan(operator, 'shifts_manage') && staff.id !== operator.id) {
    return { ok: false, message: tt('You can only open your own shift.', 'يمكنك فتح ورديتك فقط.') };
  }
  const shift = {
    id: uid('shift'),
    staffId: staff.id,
    staffName: staff.name,
    openedAt: nowIso(),
    closedAt: null,
    openingCash: Math.max(0, Number(openingCash) || 0),
    closingCash: null,
    expectedCash: null,
    variance: null,
    movements: [],
    status: 'open',
    notes: '',
  };
  state.shifts.push(shift);
  addAuditEntry('shift.opened', `${staff.name} opened a shift with EGP ${shift.openingCash} float`, `${staff.nameAr || staff.name} فتح وردية بعهدة ${shift.openingCash} ج.م`);
  commit({ type: 'shift.opened', shiftId: shift.id });
  return { ok: true, shift };
}

export function addShiftMovement(shiftId, { type, amount, note }) {
  const operator = currentStaff();
  if (!operator || !staffCan(operator, 'shifts')) {
    return { ok: false, message: tt('You do not have permission to move cash.', 'ليس لديك صلاحية تسجيل حركة نقدية.') };
  }
  const shift = getShift(shiftId);
  if (!shift || shift.status !== 'open') return { ok: false, message: tt('Shift is not open.', 'الوردية غير مفتوحة.') };
  if (!staffCan(operator, 'shifts_manage') && shift.staffId !== operator.id) {
    return { ok: false, message: tt('This is not your shift.', 'هذه ليست ورديتك.') };
  }
  const value = Math.round((Number(amount) || 0) * 100) / 100;
  if (value <= 0) return { ok: false, message: tt('Enter an amount greater than zero.', 'أدخل مبلغًا أكبر من صفر.') };
  if (!['in', 'out', 'expense'].includes(type)) return { ok: false, message: tt('Invalid movement type.', 'نوع حركة غير صالح.') };
  shift.movements.push({ id: uid('mv'), type, amount: value, note: String(note || '').trim(), at: nowIso() });
  addAuditEntry('shift.movement', `${shift.staffName}: cash ${type} EGP ${value}${note ? ` — ${note}` : ''}`, `${shift.staffName}: حركة نقدية ${type} ${value} ج.م${note ? ` — ${note}` : ''}`);
  commit({ type: 'shift.movement', shiftId });
  return { ok: true, shift };
}

export function closeShift(shiftId, { closingCash, note }) {
  const operator = currentStaff();
  if (!operator || !staffCan(operator, 'shifts')) {
    return { ok: false, message: tt('You do not have permission to close a shift.', 'ليس لديك صلاحية إغلاق الوردية.') };
  }
  const shift = getShift(shiftId);
  if (!shift || shift.status !== 'open') return { ok: false, message: tt('Shift is not open.', 'الوردية غير مفتوحة.') };
  if (!staffCan(operator, 'shifts_manage') && shift.staffId !== operator.id) {
    return { ok: false, message: tt('You can only close your own shift.', 'يمكنك إغلاق ورديتك فقط.') };
  }
  const counted = Math.round((Number(closingCash) || 0) * 100) / 100;
  if (closingCash === '' || closingCash === null || Number.isNaN(Number(closingCash))) {
    return { ok: false, message: tt('Enter the counted cash amount.', 'أدخل النقدية المعدودة.') };
  }
  const totals = computeShiftTotals(shift, state.orders);
  shift.closingCash = counted;
  shift.expectedCash = Math.round(totals.expectedCash * 100) / 100;
  shift.variance = Math.round((counted - shift.expectedCash) * 100) / 100;
  shift.summary = totals;
  shift.closedAt = nowIso();
  shift.status = 'closed';
  shift.notes = String(note || '').trim();
  addAuditEntry('shift.closed', `${shift.staffName} closed shift — variance EGP ${shift.variance}`, `${shift.staffName} أغلق الوردية — الفرق ${shift.variance} ج.م`);
  commit({ type: 'shift.closed', shiftId });
  return { ok: true, shift };
}

export function getShiftSummary(shift) {
  if (shift.status === 'closed' && shift.summary) {
    return { ...shift.summary, expectedCash: shift.expectedCash };
  }
  return computeShiftTotals(shift, state.orders);
}

export function saveProduct(data) {
  const denied = deny('menu_edit', 'You do not have permission to edit the menu.', 'ليس لديك صلاحية تعديل المنيو.');
  if (denied) return denied;
  const existing = data.id ? getProduct(data.id) : null;
  if (existing) {
    const oldPrice = existing.price;
    Object.assign(existing, data, { price: Number(data.price) || 0 });
    existing.nameAr = String(data.nameAr || existing.nameAr || '').trim();
    existing.descriptionAr = String(data.descriptionAr || existing.descriptionAr || '').trim();
    if (typeof data.hidden === 'boolean') existing.hidden = data.hidden;
    existing.photoUrl = String(data.photoUrl || '').trim();
    existing.image = existing.photoUrl || `assets/img/food/${existing.art}.svg`;
    addAuditEntry('product.updated', `${existing.name} updated${oldPrice !== existing.price ? ` — price EGP ${oldPrice} → EGP ${existing.price}` : ''}`, `تم تحديث ${existing.name}${oldPrice !== existing.price ? ` — السعر ${oldPrice} → ${existing.price} ج.م` : ''}`);
  } else {
    const newProduct = {
      id: uid('prod'),
      categoryId: data.categoryId,
      name: data.name,
      nameAr: String(data.nameAr || '').trim(),
      description: data.description || '',
      descriptionAr: String(data.descriptionAr || '').trim(),
      price: Number(data.price) || 0,
      art: data.art || 'kebda',
      photoUrl: String(data.photoUrl || '').trim(),
      image: '',
      available: data.available !== false,
      hidden: !!data.hidden,
      archived: false,
      featured: !!data.featured,
      bestSeller: !!data.bestSeller,
      options: data.options || [],
      createdAt: nowIso(),
    };
    newProduct.image = newProduct.photoUrl || `assets/img/food/${newProduct.art}.svg`;
    state.products.push(newProduct);
    addAuditEntry('product.created', `${newProduct.name} added to the menu at EGP ${newProduct.price}`, `تمت إضافة ${newProduct.name} للمنيو بسعر ${newProduct.price} ج.م`);
  }
  commit({ type: 'menu.updated' });
  return { ok: true };
}

export function toggleProduct(productId, field) {
  const denied = deny('menu_edit', 'You do not have permission to edit the menu.', 'ليس لديك صلاحية تعديل المنيو.');
  if (denied) return denied;
  const product = getProduct(productId);
  if (!product) return { ok: false, message: tt('Product not found.', 'المنتج غير موجود.') };
  if (!['available', 'featured', 'bestSeller', 'hidden', 'archived'].includes(field)) return { ok: false };
  product[field] = !product[field];
  addAuditEntry('product.updated', `${product.name}: ${field} set to ${product[field] ? 'on' : 'off'}`, `تم تحديث ${product.name}`);
  commit({ type: 'menu.updated' });
  return { ok: true, product };
}

export function saveCategory(data) {
  const denied = deny('menu_edit', 'You do not have permission to edit the menu.', 'ليس لديك صلاحية تعديل المنيو.');
  if (denied) return denied;
  const existing = data.id ? state.categories.find((c) => c.id === data.id) : null;
  if (existing) {
    Object.assign(existing, {
      name: data.name,
      nameAr: String(data.nameAr || existing.nameAr || '').trim(),
      description: data.description || '',
      descriptionAr: String(data.descriptionAr || existing.descriptionAr || '').trim(),
      emoji: data.emoji || existing.emoji,
    });
    addAuditEntry('category.updated', `Category ${existing.name} updated`, `تم تحديث القسم ${existing.name}`);
  } else {
    state.categories.push({
      id: uid('cat'),
      name: data.name,
      nameAr: String(data.nameAr || '').trim(),
      description: data.description || '',
      descriptionAr: String(data.descriptionAr || '').trim(),
      emoji: data.emoji || '🍽️',
      visible: data.visible !== false,
      archived: false,
      sort: state.categories.length + 1,
    });
    addAuditEntry('category.created', `Category ${data.name} created`, `تم إنشاء القسم ${data.name}`);
  }
  commit({ type: 'menu.updated' });
  return { ok: true };
}

export function toggleCategory(categoryId) {
  const denied = deny('menu_edit', 'You do not have permission to edit the menu.', 'ليس لديك صلاحية تعديل المنيو.');
  if (denied) return denied;
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return { ok: false };
  category.visible = !category.visible;
  addAuditEntry('category.updated', `${category.name} ${category.visible ? 'shown' : 'hidden'} on the website`, `${category.name} ${category.visible ? 'ظاهر' : 'مخفي'} على الموقع`);
  commit({ type: 'menu.updated' });
  return { ok: true };
}

export function toggleCategoryArchive(categoryId) {
  const denied = deny('menu_edit', 'You do not have permission to edit the menu.', 'ليس لديك صلاحية تعديل المنيو.');
  if (denied) return denied;
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return { ok: false };
  category.archived = !category.archived;
  addAuditEntry('category.updated', `${category.name} ${category.archived ? 'archived' : 'restored'}`, `${category.name} ${category.archived ? 'تمت أرشفته' : 'تمت استعادته'}`);
  commit({ type: 'menu.updated' });
  return { ok: true, category };
}

export function moveCategory(categoryId, direction) {
  const denied = deny('menu_edit', 'You do not have permission to edit the menu.', 'ليس لديك صلاحية تعديل المنيو.');
  if (denied) return denied;
  const sorted = [...state.categories].sort((a, b) => a.sort - b.sort);
  const index = sorted.findIndex((c) => c.id === categoryId);
  const swap = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || swap < 0 || swap >= sorted.length) return { ok: false };
  const a = sorted[index];
  const b = sorted[swap];
  const temp = a.sort;
  a.sort = b.sort;
  b.sort = temp;
  addAuditEntry('category.reordered', `${a.name} moved ${direction}`, `تم نقل القسم ${a.name} ${direction === 'up' ? 'لأعلى' : 'لأسفل'}`);
  commit({ type: 'menu.updated' });
  return { ok: true };
}

function normaliseOverrides(role, overrides, selectedCaps) {
  if (!overrides && !selectedCaps) return { grant: [], deny: [] };
  if (overrides && !selectedCaps) {
    return {
      grant: [...new Set(overrides.grant || [])],
      deny: [...new Set(overrides.deny || [])],
    };
  }
  const roleCaps = new Set(CAPABILITIES[role] || []);
  if (roleCaps.has('*')) return { grant: [], deny: [] };
  const selected = new Set(selectedCaps || []);
  return {
    grant: [...selected].filter((cap) => !roleCaps.has(cap)),
    deny: [...roleCaps].filter((cap) => cap !== '*' && !selected.has(cap)),
  };
}

export function saveStaff(data) {
  const staff = currentStaff();
  if (!staff || !staffCan(staff, 'staff_manage')) {
    return { ok: false, message: tt('Only an Admin with staff permission can manage staff accounts.', 'المدير الذي يملك صلاحية الموظفين فقط يمكنه إدارة الحسابات.') };
  }
  const editingSelf = !!data.id && data.id === staff.id;
  if (editingSelf && (data.role !== staff.role || data.active === false)) {
    return { ok: false, message: tt('You cannot change your own role or disable your own account.', 'لا يمكنك تغيير دورك أو تعطيل حسابك.') };
  }
  const phone = normPhone(data.phone);
  if (phone.length < 10) return { ok: false, message: tt('Enter a valid phone number.', 'أدخل رقم هاتف صالحًا.') };
  const duplicate = state.staff.find((s) => normPhone(s.phone) === phone && s.id !== data.id);
  if (duplicate) return { ok: false, message: tt('Another staff account already uses that phone number.', 'حساب موظف آخر يستخدم هذا الرقم بالفعل.') };
  if (!data.name || !data.name.trim()) return { ok: false, message: tt('Enter the staff member’s name.', 'أدخل اسم الموظف.') };
  if (!data.id && (!data.password || data.password.length < 6)) {
    return { ok: false, message: tt('Set a password with at least 6 characters.', 'عيّن كلمة مرور من 6 أحرف على الأقل.') };
  }
  if (data.id) {
    const existing = state.staff.find((s) => s.id === data.id);
    if (!existing) return { ok: false, message: tt('Staff account not found.', 'حساب الموظف غير موجود.') };
    if (existing.role === 'owner' && staff.role !== 'owner') {
      return { ok: false, message: tt('Only the owner can edit the owner account.', 'المالك فقط يمكنه تعديل حساب المالك.') };
    }
    const oldRole = existing.role;
    existing.name = data.name.trim();
    existing.nameAr = String(data.nameAr || existing.nameAr || '').trim();
    existing.phone = phone;
    existing.role = data.role;
    existing.active = data.active !== false;
    if (!editingSelf) {
      existing.permissionOverrides = normaliseOverrides(data.role, data.permissionOverrides, data.selectedCaps);
    }
    if (data.password) existing.password = data.password;
    addAuditEntry('staff.updated', `${existing.name} updated (${oldRole === data.role ? data.role : `${oldRole} → ${data.role}`})`, `تم تحديث ${existing.nameAr || existing.name} (${oldRole === data.role ? data.role : `${oldRole} → ${data.role}`})`);
    if (!editingSelf && data.selectedCaps) {
      addAuditEntry('staff.permissions', `${existing.name}'s individual permissions updated`, `تم تحديث صلاحيات ${existing.nameAr || existing.name}`);
    }
  } else {
    state.staff.push({
      id: uid('staff'),
      name: data.name.trim(),
      nameAr: String(data.nameAr || '').trim(),
      phone,
      password: data.password,
      role: data.role,
      active: data.active !== false,
      permissionOverrides: normaliseOverrides(data.role, data.permissionOverrides, data.selectedCaps),
      createdAt: nowIso(),
    });
    addAuditEntry('staff.created', `${data.name} added as ${data.role}`, `تمت إضافة ${data.nameAr || data.name} كـ ${data.role}`);
  }
  commit({ type: 'staff.updated' });
  return { ok: true };
}

export function toggleStaffActive(staffId) {
  const staff = currentStaff();
  if (!staff || !staffCan(staff, 'staff_manage')) return { ok: false, message: tt('Only an Admin with staff permission can manage staff accounts.', 'المدير الذي يملك صلاحية الموظفين فقط يمكنه إدارة الحسابات.') };
  const target = state.staff.find((s) => s.id === staffId);
  if (!target) return { ok: false, message: tt('Staff account not found.', 'حساب الموظف غير موجود.') };
  if (target.id === staff.id) return { ok: false, message: tt('You cannot disable your own account.', 'لا يمكنك تعطيل حسابك.') };
  if (target.role === 'owner' && staff.role !== 'owner') return { ok: false, message: tt('Only the owner can change the owner account.', 'المالك فقط يمكنه تعديل حساب المالك.') };
  target.active = !target.active;
  addAuditEntry('staff.updated', `${target.name} ${target.active ? 'enabled' : 'disabled'}`, `${target.nameAr || target.name} ${target.active ? 'تم تفعيله' : 'تم تعطيله'}`);
  commit({ type: 'staff.updated' });
  return { ok: true };
}

export function saveRestaurant(patch) {
  const staff = currentStaff();
  if (!staff || !staffCan(staff, 'settings_view')) return { ok: false, message: tt('Only an Admin with settings permission can edit settings.', 'المدير الذي يملك صلاحية الإعدادات فقط يمكنه تعديلها.') };
  Object.assign(state.restaurant, patch, { updatedAt: nowIso() });
  addAuditEntry('settings.updated', 'Restaurant settings updated', 'تم تحديث إعدادات المطعم');
  commit({ type: 'settings.updated' });
  return { ok: true };
}

export function saveCoupon(data) {
  const denied = deny('menu_edit', 'You do not have permission to manage offers.', 'ليس لديك صلاحية إدارة العروض.');
  if (denied) return denied;
  const existing = data.id ? state.coupons.find((c) => c.id === data.id) : null;
  const code = String(data.code || '').trim().toUpperCase();
  if (!code) return { ok: false, message: tt('Enter a coupon code.', 'أدخل كود الخصم.') };
  const duplicate = state.coupons.find((c) => c.code.toUpperCase() === code && c.id !== data.id);
  if (duplicate) return { ok: false, message: tt('That coupon code already exists.', 'كود الخصم موجود بالفعل.') };
  const isPercent = data.type !== 'fixed';
  const rawValue = Math.max(0, Number(data.value) || 0);
  const payload = {
    code,
    type: isPercent ? 'percent' : 'fixed',
    value: isPercent ? Math.min(100, rawValue) : rawValue,
    minOrder: Math.max(0, Number(data.minOrder) || 0),
    active: data.active !== false,
    expiresAt: data.expiresAt || null,
    showOnWebsite: data.showOnWebsite !== false,
    websiteOnly: true,
    title: String(data.title || '').trim(),
    titleAr: String(data.titleAr || '').trim(),
    description: String(data.description || '').trim(),
    descriptionAr: String(data.descriptionAr || '').trim(),
  };
  if (existing) {
    Object.assign(existing, payload);
    addAuditEntry('coupon.updated', `Coupon ${code} updated`, `تم تحديث الكوبون ${code}`);
  } else {
    state.coupons.push({ id: uid('coupon'), createdAt: nowIso(), ...payload });
    addAuditEntry('coupon.created', `Coupon ${code} created`, `تم إنشاء الكوبون ${code}`);
  }
  commit({ type: 'coupons.updated' });
  return { ok: true };
}

export function toggleCoupon(couponId) {
  const denied = deny('menu_edit', 'You do not have permission to manage offers.', 'ليس لديك صلاحية إدارة العروض.');
  if (denied) return denied;
  const coupon = state.coupons.find((c) => c.id === couponId);
  if (!coupon) return { ok: false };
  coupon.active = !coupon.active;
  addAuditEntry('coupon.updated', `Coupon ${coupon.code} ${coupon.active ? 'activated' : 'paused'}`, `الكوبون ${coupon.code} ${coupon.active ? 'تم تفعيله' : 'تم إيقافه'}`);
  commit({ type: 'coupons.updated' });
  return { ok: true };
}

export function updateOrderCustomer(orderId, customer) {
  const denied = deny('orders_manage', 'You do not have permission to edit order details.', 'ليس لديك صلاحية تعديل بيانات الطلب.');
  if (denied) return denied;
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  const staff = currentStaff();
  const name = String(customer.name || '').trim();
  const phone = normPhone(customer.phone);
  if (!name) return { ok: false, message: tt('Customer name is required.', 'اسم العميل مطلوب.') };
  if (phone.length < 10) return { ok: false, message: tt('Enter a valid phone number.', 'أدخل رقم هاتف صالحًا.') };
  if (order.type === 'delivery' && !String(customer.address || '').trim()) {
    return { ok: false, message: tt('Delivery orders need an address.', 'طلبات التوصيل تحتاج عنوانًا.') };
  }
  order.customer.name = name;
  order.customer.phone = phone;
  if (order.type === 'delivery') {
    const previousArea = order.customer.area;
    order.customer.address = String(customer.address || '').trim();
    order.customer.area = String(customer.area || '').trim();
    const area = state.restaurant.delivery.areas.find((a) => a.name === order.customer.area);
    order.customer.areaAr = area?.nameAr || order.customer.area;
    if (previousArea !== order.customer.area || state.restaurant.delivery.mode === 'flat') {
      let fee = state.restaurant.delivery.mode === 'flat'
        ? (Number(state.restaurant.delivery.flatFee) || 0)
        : (area?.fee ?? order.deliveryFee);
      if (state.restaurant.delivery.freeOver > 0 && order.subtotal >= state.restaurant.delivery.freeOver) fee = 0;
      order.deliveryFee = fee;
      const taxable = Math.max(0, order.subtotal - (order.discount?.amount || 0)) + fee;
      const rate = state.restaurant.taxRate || 0;
      const inclusive = state.restaurant.taxMode === 'inclusive';
      order.tax = inclusive
        ? Math.round(taxable * (rate / (100 + rate)) * 100) / 100
        : Math.round(taxable * (rate / 100) * 100) / 100;
      order.total = Math.max(0, Math.round((inclusive ? taxable : taxable + order.tax) * 100) / 100);
    }
  }
  const customerRecord = state.customers.find((c) => c.phone === phone || c.phone === order.customer.phone);
  if (customerRecord) {
    customerRecord.name = name;
    customerRecord.phone = phone;
    if (order.customer.address) customerRecord.address = order.customer.address;
    if (order.customer.area) customerRecord.area = order.customer.area;
  }
  addAuditEntry('order.customer_updated', `${order.number}: customer/delivery details corrected`, `${order.number}: تم تصحيح بيانات العميل أو التوصيل`);
  commit({ type: 'order.customer_updated', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

export function setPreferredTimeStatus(orderId, status, note = '') {
  const denied = deny('orders_manage', 'You do not have permission to confirm order times.', 'ليس لديك صلاحية تأكيد أوقات الطلبات.');
  if (denied) return denied;
  if (!['requested', 'confirmed', 'declined'].includes(status)) {
    return { ok: false, message: tt('Invalid preferred-time status.', 'حالة وقت غير صالحة.') };
  }
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: tt('Order not found.', 'الطلب غير موجود.') };
  order.preferredTimeStatus = status;
  order.preferredTimeNote = String(note || '').trim();
  addAuditEntry('order.preferred_time', `${order.number} preferred time ${status}${note ? ` — ${note}` : ''}`, `${order.number} الوقت المطلوب ${status === 'confirmed' ? 'تم تأكيده' : status === 'declined' ? 'تم رفضه' : 'قيد الانتظار'}${note ? ` — ${note}` : ''}`);
  commit({ type: 'order.status', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

export function customerDirectory() {
  const map = new Map();
  state.orders.forEach((order) => {
    const phone = order.customer.phone;
    if (!phone) return;
    const entry = map.get(phone) || {
      name: order.customer.name || 'Guest',
      nameAr: order.customer.nameAr || '',
      phone,
      orders: 0,
      spend: 0,
      lastOrderAt: order.createdAt,
      address: order.customer.address || '',
      addressAr: order.customer.addressAr || '',
      area: order.customer.area || '',
      areaAr: order.customer.areaAr || '',
      completed: 0,
      cancelled: 0,
    };
    entry.name = order.customer.name || entry.name;
    if (order.customer.nameAr) entry.nameAr = order.customer.nameAr;
    entry.orders += 1;
    if (order.status === 'cancelled') entry.cancelled += 1;
    else {
      if (order.payment.status === 'paid') entry.spend += order.total;
      if (order.status === 'completed') entry.completed += 1;
    }
    if (new Date(order.createdAt) > new Date(entry.lastOrderAt)) {
      entry.lastOrderAt = order.createdAt;
      if (order.customer.address) entry.address = order.customer.address;
      if (order.customer.addressAr) entry.addressAr = order.customer.addressAr;
      if (order.customer.area) entry.area = order.customer.area;
      if (order.customer.areaAr) entry.areaAr = order.customer.areaAr;
    }
    map.set(phone, entry);
  });
  return [...map.values()].sort((a, b) => new Date(b.lastOrderAt) - new Date(a.lastOrderAt));
}

export function resetDemo() {
  state = createSeedState();
  state.rev = (state.rev || 0) + 1;
  persist();
  publish({ type: 'demo.reset' });
  return state;
}

export function exportBackup() {
  return JSON.stringify(state, null, 2);
}

export function isDbEmpty() {
  return !state.orders.length && !state.products.length;
}
