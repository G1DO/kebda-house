import {
  createSeedState,
  computeShiftTotals,
  DB_KEY,
  SESSION_KEY,
  STATUS,
  can,
} from './data.js';
import { normPhone, nowIso, uid, sum } from './utils.js';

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
    return parsed && parsed.version === 1 ? parsed : createSeedState();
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

export function getCategories({ visibleOnly = false } = {}) {
  const cats = [...state.categories].sort((a, b) => a.sort - b.sort);
  return visibleOnly ? cats.filter((c) => c.visible) : cats;
}

export function getProducts({ includeArchived = false } = {}) {
  return state.products.filter((p) => includeArchived || !p.archived);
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
  if (!staff) return { ok: false, message: 'No staff account matches that phone number.' };
  if (!staff.active) return { ok: false, message: 'This staff account is disabled. Contact the owner.' };
  if (staff.password !== password) return { ok: false, message: 'Incorrect password. Try again.' };
  try {
    localStorage.setItem(SESSION_KEY, staff.id);
  } catch {
    return { ok: false, message: 'This browser is blocking local storage.' };
  }
  addAuditEntry('auth.login', `${staff.name} signed in`);
  persist();
  publish({ type: 'auth' });
  return { ok: true, staff };
}

export function logout() {
  const staff = currentStaff();
  if (staff) addAuditEntry('auth.logout', `${staff.name} signed out`);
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
  return !!staff && can(staff.role, capability);
}

export function addAuditEntry(action, details) {
  const staff = currentStaff();
  state.audit.unshift({
    id: uid('audit'),
    at: nowIso(),
    actor: staff?.name || 'System',
    role: staff?.role || 'system',
    action,
    details,
  });
  state.audit = state.audit.slice(0, 250);
}

function auditAndCommit(action, details, meta) {
  addAuditEntry(action, details);
  commit(meta);
}

export function validateCoupon(code, subtotal) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return { ok: false, message: 'Enter a coupon code.', coupon: null, amount: 0 };
  const coupon = state.coupons.find((c) => c.code.toUpperCase() === clean);
  if (!coupon) return { ok: false, message: 'That coupon code was not found.', coupon: null, amount: 0 };
  if (!coupon.active) return { ok: false, message: 'This coupon is not active.', coupon, amount: 0 };
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { ok: false, message: 'This coupon has expired.', coupon, amount: 0 };
  }
  if (subtotal < coupon.minOrder) {
    return { ok: false, message: `Minimum order for ${coupon.code} is EGP ${coupon.minOrder}.`, coupon, amount: 0 };
  }
  const amount = coupon.type === 'percent'
    ? Math.round(subtotal * (Math.min(100, coupon.value) / 100) * 100) / 100
    : Math.min(coupon.value, subtotal);
  return { ok: true, message: `${coupon.code} applied`, coupon, amount };
}

export function quoteOrder({ items, type, areaName, couponCode, taxRate, manualDiscount }) {
  const subtotal = Math.round(sum(items, (i) => i.lineTotal) * 100) / 100;
  let discount = null;
  const manualValue = Number(manualDiscount?.value) || 0;
  if (manualValue > 0) {
    const amount = manualDiscount.type === 'percent'
      ? Math.round(subtotal * (Math.min(100, manualValue) / 100) * 100) / 100
      : Math.min(manualValue, subtotal);
    discount = {
      code: 'POS DISCOUNT',
      type: manualDiscount.type === 'percent' ? 'percent' : 'fixed',
      value: manualValue,
      amount,
    };
  } else if (couponCode) {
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
    const area = restaurant.delivery.areas.find((a) => a.name === areaName) || restaurant.delivery.areas[0];
    deliveryFee = area?.fee || 0;
    if (restaurant.delivery.freeOver > 0 && subtotal >= restaurant.delivery.freeOver) deliveryFee = 0;
  }
  const taxable = Math.max(0, subtotal - (discount?.amount || 0)) + deliveryFee;
  const rate = Number(taxRate ?? restaurant.taxRate) || 0;
  const tax = Math.round(taxable * (rate / 100) * 100) / 100;
  const total = Math.max(0, Math.round((subtotal - (discount?.amount || 0) + deliveryFee + tax) * 100) / 100);
  const minOrder = restaurant.delivery.minOrder;
  const minOrderMet = type !== 'delivery' || subtotal >= minOrder;
  return { subtotal, discount, deliveryFee, tax, total, minOrder, minOrderMet };
}

function mergeLatestOrders() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return;
    const latest = JSON.parse(raw);
    if (!latest || latest.version !== 1) return;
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
  mergeLatestOrders();
  const staff = currentStaff();
  const restaurant = state.restaurant;
  const items = input.items.map((item) => ({
    productId: item.productId,
    name: item.name,
    art: item.art,
    qty: Math.max(1, Number(item.qty) || 1),
    options: item.options || [],
    unitPrice: Number(item.unitPrice) || 0,
    lineTotal: Number(item.lineTotal) || 0,
    notes: item.notes || '',
  }));
  const totals = quoteOrder({
    items,
    type: input.type,
    areaName: input.area,
    couponCode: input.couponCode,
    manualDiscount: input.manualDiscount,
  });
  const now = nowIso();
  state.counters.order = (state.counters.order || 1000) + 1;
  const number = `KB-${state.counters.order}`;
  const openShift = getOpenShift();
  const paymentMethod = input.paymentMethod || 'cash';
  const paymentStatus = input.paymentStatus
    || (input.source === 'pos' ? 'paid' : (paymentMethod === 'online' ? 'paid' : 'pending'));
  const order = {
    id: uid('order'),
    number,
    createdAt: now,
    source: input.source,
    type: input.type,
    customer: {
      name: (input.customer?.name || '').trim(),
      phone: normPhone(input.customer?.phone),
      address: input.type === 'delivery' ? (input.customer?.address || '').trim() : '',
      area: input.type === 'delivery' ? (input.customer?.area || '') : '',
      notes: (input.customer?.notes || '').trim(),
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
      reference: paymentMethod === 'online' ? `PAY-${number.replace('KB-', '')}-${Math.floor(Math.random() * 900 + 100)}` : '',
    },
    status: 'new',
    statusHistory: [{
      status: 'new',
      at: now,
      by: input.source === 'website' ? 'Website' : (staff?.name || 'POS'),
    }],
    shiftId: input.source === 'pos' ? (input.shiftId || openShift?.id || null) : null,
    cancelReason: '',
    preferredTime: input.preferredTime || '',
    createdBy: input.source === 'website' ? 'Website' : (staff?.name || 'POS'),
    rating: null,
  };

  state.orders.push(order);
  upsertCustomer(order);
  addAuditEntry('order.created', `${number} created via ${input.source === 'website' ? 'website' : 'POS'} — EGP ${order.total}`);
  if (totals.discount) {
    addAuditEntry('order.discount', `${number}: ${totals.discount.code} discount of EGP ${totals.discount.amount} applied`);
  }
  commit({ type: 'order.created', orderId: order.id, orderNumber: order.number, source: order.source });
  return order;
}

function upsertCustomer(order) {
  if (!order.customer.phone) return;
  const existing = state.customers.find((c) => c.phone === order.customer.phone);
  if (existing) {
    existing.name = order.customer.name || existing.name;
    if (order.customer.address) existing.address = order.customer.address;
    if (order.customer.area) existing.area = order.customer.area;
    existing.lastOrderAt = order.createdAt;
  } else {
    state.customers.push({
      id: uid('cust'),
      name: order.customer.name || 'Guest',
      phone: order.customer.phone,
      address: order.customer.address || '',
      area: order.customer.area || '',
      lastOrderAt: order.createdAt,
    });
  }
}

export function setOrderStatus(orderId, status, options = {}) {
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: 'Order not found.' };
  if (!STATUS[status] || status === 'cancelled') return { ok: false, message: 'Invalid status.' };
  if (order.status === 'cancelled') return { ok: false, message: 'Cancelled orders cannot be updated.' };
  if (order.status === status) return { ok: false, message: 'Order is already at that status.' };
  const staff = currentStaff();
  order.status = status;
  order.statusHistory.push({
    status,
    at: nowIso(),
    by: options.by || staff?.name || 'System',
    ...(options.reason ? { reason: options.reason } : {}),
  });
  if (status === 'completed' && order.payment.status === 'pending') {
    order.payment.status = 'paid';
    order.payment.paidAt = nowIso();
    attachCashToOpenShift(order);
  }
  addAuditEntry('order.status', `${order.number} moved to ${STATUS[status].label}${options.reason ? ` — ${options.reason}` : ''}`);
  commit({ type: 'order.status', orderId: order.id, orderNumber: order.number, status });
  return { ok: true, order };
}

export function cancelOrder(orderId, reason) {
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: 'Order not found.' };
  if (order.status === 'cancelled') return { ok: false, message: 'This order is already cancelled.' };
  const clean = String(reason || '').trim();
  if (!clean) return { ok: false, message: 'A cancellation reason is required.' };
  const staff = currentStaff();
  order.status = 'cancelled';
  order.cancelReason = clean;
  if (order.payment.status === 'paid') {
    order.payment.status = 'refunded';
    order.payment.refundedAt = nowIso();
  } else if (order.payment.status === 'pending') {
    order.payment.status = 'cancelled';
  }
  order.statusHistory.push({ status: 'cancelled', at: nowIso(), by: staff?.name || 'System', reason: clean });
  addAuditEntry('order.cancelled', `${order.number} cancelled — ${clean}`);
  commit({ type: 'order.cancelled', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

function attachCashToOpenShift(order) {
  if (order.payment.method !== 'cash' || order.shiftId) return;
  const open = getOpenShift();
  if (open) order.shiftId = open.id;
}

export function markOrderPaid(orderId, method) {
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: 'Order not found.' };
  order.payment.status = 'paid';
  order.payment.paidAt = nowIso();
  if (method) order.payment.method = method;
  attachCashToOpenShift(order);
  addAuditEntry('order.payment', `${order.number} marked paid (${order.payment.method})`);
  commit({ type: 'order.paid', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

export function refundOrder(orderId, note = '') {
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: 'Order not found.' };
  if (order.payment.status !== 'paid') return { ok: false, message: 'Only paid orders can be refunded.' };
  order.payment.status = 'refunded';
  order.payment.refundedAt = nowIso();
  order.payment.refundNote = note;
  addAuditEntry('order.refunded', `${order.number} refunded${note ? ` — ${note}` : ''}`);
  commit({ type: 'order.refunded', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

export function openShift({ staffId, openingCash }) {
  const existing = getOpenShift();
  if (existing) return { ok: false, message: `A shift is already open for ${existing.staffName}. Close it first.` };
  const staff = state.staff.find((s) => s.id === (staffId || currentStaff()?.id));
  if (!staff) return { ok: false, message: 'Choose a cashier.' };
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
  addAuditEntry('shift.opened', `${staff.name} opened a shift with EGP ${shift.openingCash} float`);
  commit({ type: 'shift.opened', shiftId: shift.id });
  return { ok: true, shift };
}

export function addShiftMovement(shiftId, { type, amount, note }) {
  const shift = getShift(shiftId);
  if (!shift || shift.status !== 'open') return { ok: false, message: 'Shift is not open.' };
  const value = Math.round((Number(amount) || 0) * 100) / 100;
  if (value <= 0) return { ok: false, message: 'Enter an amount greater than zero.' };
  if (!['in', 'out', 'expense'].includes(type)) return { ok: false, message: 'Invalid movement type.' };
  shift.movements.push({ id: uid('mv'), type, amount: value, note: String(note || '').trim(), at: nowIso() });
  addAuditEntry('shift.movement', `${shift.staffName}: cash ${type} EGP ${value}${note ? ` — ${note}` : ''}`);
  commit({ type: 'shift.movement', shiftId });
  return { ok: true, shift };
}

export function closeShift(shiftId, { closingCash, note }) {
  const shift = getShift(shiftId);
  if (!shift || shift.status !== 'open') return { ok: false, message: 'Shift is not open.' };
  const counted = Math.round((Number(closingCash) || 0) * 100) / 100;
  if (closingCash === '' || closingCash === null || Number.isNaN(Number(closingCash))) {
    return { ok: false, message: 'Enter the counted cash amount.' };
  }
  const totals = computeShiftTotals(shift, state.orders);
  shift.closingCash = counted;
  shift.expectedCash = Math.round(totals.expectedCash * 100) / 100;
  shift.variance = Math.round((counted - shift.expectedCash) * 100) / 100;
  shift.summary = totals;
  shift.closedAt = nowIso();
  shift.status = 'closed';
  shift.notes = String(note || '').trim();
  addAuditEntry('shift.closed', `${shift.staffName} closed shift — variance EGP ${shift.variance}`);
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
  const staff = currentStaff();
  if (!staff || !can(staff.role, 'menu_edit')) return { ok: false, message: 'You do not have permission to edit the menu.' };
  const existing = data.id ? getProduct(data.id) : null;
  if (existing) {
    const oldPrice = existing.price;
    Object.assign(existing, data, { price: Number(data.price) || 0 });
    existing.photoUrl = String(data.photoUrl || '').trim();
    existing.image = existing.photoUrl || `assets/img/food/${existing.art}.svg`;
    addAuditEntry('product.updated', `${existing.name} updated${oldPrice !== existing.price ? ` — price EGP ${oldPrice} → EGP ${existing.price}` : ''}`);
  } else {
    const newProduct = {
      id: uid('prod'),
      categoryId: data.categoryId,
      name: data.name,
      description: data.description || '',
      price: Number(data.price) || 0,
      art: data.art || 'kebda',
      photoUrl: String(data.photoUrl || '').trim(),
      image: '',
      available: data.available !== false,
      archived: false,
      featured: !!data.featured,
      bestSeller: !!data.bestSeller,
      options: data.options || [],
      createdAt: nowIso(),
    };
    newProduct.image = newProduct.photoUrl || `assets/img/food/${newProduct.art}.svg`;
    state.products.push(newProduct);
    addAuditEntry('product.created', `${newProduct.name} added to the menu at EGP ${newProduct.price}`);
  }
  commit({ type: 'menu.updated' });
  return { ok: true };
}

export function toggleProduct(productId, field) {
  const product = getProduct(productId);
  if (!product) return { ok: false, message: 'Product not found.' };
  if (!['available', 'featured', 'bestSeller', 'archived'].includes(field)) return { ok: false };
  product[field] = !product[field];
  addAuditEntry('product.updated', `${product.name}: ${field} set to ${product[field] ? 'on' : 'off'}`);
  commit({ type: 'menu.updated' });
  return { ok: true, product };
}

export function saveCategory(data) {
  const existing = data.id ? state.categories.find((c) => c.id === data.id) : null;
  if (existing) {
    Object.assign(existing, { name: data.name, description: data.description || '', emoji: data.emoji || existing.emoji });
    addAuditEntry('category.updated', `Category ${existing.name} updated`);
  } else {
    state.categories.push({
      id: uid('cat'),
      name: data.name,
      description: data.description || '',
      emoji: data.emoji || '🍽️',
      visible: data.visible !== false,
      sort: state.categories.length + 1,
    });
    addAuditEntry('category.created', `Category ${data.name} created`);
  }
  commit({ type: 'menu.updated' });
  return { ok: true };
}

export function toggleCategory(categoryId) {
  const category = state.categories.find((c) => c.id === categoryId);
  if (!category) return { ok: false };
  category.visible = !category.visible;
  addAuditEntry('category.updated', `${category.name} ${category.visible ? 'shown' : 'hidden'} on the website`);
  commit({ type: 'menu.updated' });
  return { ok: true };
}

export function moveCategory(categoryId, direction) {
  const sorted = [...state.categories].sort((a, b) => a.sort - b.sort);
  const index = sorted.findIndex((c) => c.id === categoryId);
  const swap = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || swap < 0 || swap >= sorted.length) return { ok: false };
  const a = sorted[index];
  const b = sorted[swap];
  const temp = a.sort;
  a.sort = b.sort;
  b.sort = temp;
  addAuditEntry('category.reordered', `${a.name} moved ${direction}`);
  commit({ type: 'menu.updated' });
  return { ok: true };
}

export function saveStaff(data) {
  const staff = currentStaff();
  if (!staff || !can(staff.role, 'settings_view')) {
    return { ok: false, message: 'Only the owner can manage staff accounts.' };
  }
  if (data.id && data.id === staff.id && (data.role !== 'owner' || data.active === false)) {
    return { ok: false, message: 'You cannot change your own owner role or disable your own account.' };
  }
  const phone = normPhone(data.phone);
  if (phone.length < 10) return { ok: false, message: 'Enter a valid phone number.' };
  const duplicate = state.staff.find((s) => normPhone(s.phone) === phone && s.id !== data.id);
  if (duplicate) return { ok: false, message: 'Another staff account already uses that phone number.' };
  if (!data.name || !data.name.trim()) return { ok: false, message: 'Enter the staff member’s name.' };
  if (!data.id && (!data.password || data.password.length < 6)) {
    return { ok: false, message: 'Set a password with at least 6 characters.' };
  }
  if (data.id) {
    const existing = state.staff.find((s) => s.id === data.id);
    if (!existing) return { ok: false, message: 'Staff account not found.' };
    existing.name = data.name.trim();
    existing.phone = phone;
    existing.role = data.role;
    existing.active = data.active !== false;
    if (data.password) existing.password = data.password;
    addAuditEntry('staff.updated', `${existing.name} updated (${data.role})`);
  } else {
    state.staff.push({
      id: uid('staff'),
      name: data.name.trim(),
      phone,
      password: data.password,
      role: data.role,
      active: data.active !== false,
      createdAt: nowIso(),
    });
    addAuditEntry('staff.created', `${data.name} added as ${data.role}`);
  }
  commit({ type: 'staff.updated' });
  return { ok: true };
}

export function toggleStaffActive(staffId) {
  const staff = currentStaff();
  if (!staff || !can(staff.role, 'settings_view')) return { ok: false, message: 'Only the owner can manage staff accounts.' };
  const target = state.staff.find((s) => s.id === staffId);
  if (!target) return { ok: false, message: 'Staff account not found.' };
  if (target.id === staff.id) return { ok: false, message: 'You cannot disable your own account.' };
  target.active = !target.active;
  addAuditEntry('staff.updated', `${target.name} ${target.active ? 'enabled' : 'disabled'}`);
  commit({ type: 'staff.updated' });
  return { ok: true };
}

export function saveRestaurant(patch) {
  const staff = currentStaff();
  if (!staff || !can(staff.role, 'settings_view')) return { ok: false, message: 'Only the owner can edit settings.' };
  Object.assign(state.restaurant, patch, { updatedAt: nowIso() });
  addAuditEntry('settings.updated', 'Restaurant settings updated');
  commit({ type: 'settings.updated' });
  return { ok: true };
}

export function saveCoupon(data) {
  const existing = data.id ? state.coupons.find((c) => c.id === data.id) : null;
  const code = String(data.code || '').trim().toUpperCase();
  if (!code) return { ok: false, message: 'Enter a coupon code.' };
  const duplicate = state.coupons.find((c) => c.code.toUpperCase() === code && c.id !== data.id);
  if (duplicate) return { ok: false, message: 'That coupon code already exists.' };
  const isPercent = data.type !== 'fixed';
  const rawValue = Math.max(0, Number(data.value) || 0);
  const payload = {
    code,
    type: isPercent ? 'percent' : 'fixed',
    value: isPercent ? Math.min(100, rawValue) : rawValue,
    minOrder: Math.max(0, Number(data.minOrder) || 0),
    active: data.active !== false,
    expiresAt: data.expiresAt || null,
  };
  if (existing) {
    Object.assign(existing, payload);
    addAuditEntry('coupon.updated', `Coupon ${code} updated`);
  } else {
    state.coupons.push({ id: uid('coupon'), createdAt: nowIso(), ...payload });
    addAuditEntry('coupon.created', `Coupon ${code} created`);
  }
  commit({ type: 'coupons.updated' });
  return { ok: true };
}

export function toggleCoupon(couponId) {
  const coupon = state.coupons.find((c) => c.id === couponId);
  if (!coupon) return { ok: false };
  coupon.active = !coupon.active;
  addAuditEntry('coupon.updated', `Coupon ${coupon.code} ${coupon.active ? 'activated' : 'paused'}`);
  commit({ type: 'coupons.updated' });
  return { ok: true };
}

export function updateOrderCustomer(orderId, customer) {
  const order = getOrder(orderId);
  if (!order) return { ok: false, message: 'Order not found.' };
  const staff = currentStaff();
  const name = String(customer.name || '').trim();
  const phone = normPhone(customer.phone);
  if (!name) return { ok: false, message: 'Customer name is required.' };
  if (phone.length < 10) return { ok: false, message: 'Enter a valid phone number.' };
  if (order.type === 'delivery' && !String(customer.address || '').trim()) {
    return { ok: false, message: 'Delivery orders need an address.' };
  }
  order.customer.name = name;
  order.customer.phone = phone;
  if (order.type === 'delivery') {
    const previousArea = order.customer.area;
    order.customer.address = String(customer.address || '').trim();
    order.customer.area = String(customer.area || '').trim();
    if (previousArea !== order.customer.area) {
      const area = state.restaurant.delivery.areas.find((a) => a.name === order.customer.area);
      let fee = area?.fee ?? order.deliveryFee;
      if (state.restaurant.delivery.freeOver > 0 && order.subtotal >= state.restaurant.delivery.freeOver) fee = 0;
      order.deliveryFee = fee;
      const taxable = Math.max(0, order.subtotal - (order.discount?.amount || 0)) + fee;
      order.tax = Math.round(taxable * ((state.restaurant.taxRate || 0) / 100) * 100) / 100;
      order.total = Math.max(0, Math.round((order.subtotal - (order.discount?.amount || 0) + fee + order.tax) * 100) / 100);
    }
  }
  addAuditEntry('order.customer_updated', `${order.number}: customer/delivery details corrected`);
  commit({ type: 'order.customer_updated', orderId: order.id, orderNumber: order.number });
  return { ok: true, order };
}

export function customerDirectory() {
  const map = new Map();
  state.orders.forEach((order) => {
    const phone = order.customer.phone;
    if (!phone) return;
    const entry = map.get(phone) || {
      name: order.customer.name || 'Guest',
      phone,
      orders: 0,
      spend: 0,
      lastOrderAt: order.createdAt,
      address: order.customer.address || '',
      area: order.customer.area || '',
      completed: 0,
      cancelled: 0,
    };
    entry.name = order.customer.name || entry.name;
    entry.orders += 1;
    if (order.status === 'cancelled') entry.cancelled += 1;
    else {
      if (order.payment.status === 'paid') entry.spend += order.total;
      if (order.status === 'completed') entry.completed += 1;
    }
    if (new Date(order.createdAt) > new Date(entry.lastOrderAt)) {
      entry.lastOrderAt = order.createdAt;
      if (order.customer.address) entry.address = order.customer.address;
      if (order.customer.area) entry.area = order.customer.area;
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
