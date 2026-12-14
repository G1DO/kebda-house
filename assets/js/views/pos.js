import { icon } from '../icons.js';
import {
  getState, getProducts, getCategories, getRestaurant, currentStaff, getOpenShift, getShiftSummary,
  getOrders, createOrder, quoteOrder, subscribe,
} from '../store.js';
import { staffCan, ROLE_META, CATEGORY_ART, PAYMENT_METHODS, ORDER_TYPES } from '../data.js';
import {
  esc, money, sum, fmtTime, fmtWaiting, timeAgo, fmtPhone, normPhone, initials,
} from '../utils.js';
import {
  toast, openModal, openPanel, openReceiptOptions, statusBadge, paymentBadge, optionsSummary, printReceipt, taxLabel,
} from '../ui.js';
import { openProductModal } from '../components.js';
import { openShiftModal } from './admin/common.js';
import { openOrderDrawer } from './admin/orders.js';
import { brandGlyph } from '../layout.js';
import { tt, pickText, labelOf, itemText, langToggleHtml } from '../i18n.js';

export function renderPos(root) {
  document.body.className = 'area-pos';
  const me = currentStaff();
  const role = me?.role || 'cashier';
  const canManagePos = staffCan(me, 'pos');
  if (!canManagePos) {
    location.hash = '#/login';
    return null;
  }

  const restaurant = getRestaurant();
  const categories = getCategories();
  const ticket = {
    items: [],
    type: 'dine-in',
    name: '',
    phone: '',
    address: '',
    area: restaurant.delivery.areas[0]?.name || '',
    notes: '',
    discount: null,
    payment: 'cash',
  };
  let activeCat = 'all';
  let search = '';

  root.innerHTML = `
    <div class="pos-shell">
      <header class="pos-topbar">
        <a href="#/admin" class="pos-brand" aria-label="${tt('Back to admin', 'رجوع للإدارة')}">
          ${brandGlyph(36)}
          <span class="pos-brand__copy"><strong>${esc(pickText(restaurant, 'name'))}</strong><small>${tt('Point of sale', 'نقطة البيع')}</small></span>
          <span class="pos-brand__tag">POS</span>
        </a>
        <div class="pos-topbar__center">
          <span class="pos-clock">${icon('clock', 15)} <span data-pos-clock>${esc(fmtTime(new Date()))}</span></span>
          <span data-shift-slot></span>
        </div>
        <div class="pos-topbar__actions">
          ${langToggleHtml()}
          <button type="button" class="pos-top-btn" data-recent-orders>${icon('receipt', 16)} <span>${tt('Recent', 'الأخيرة')}</span></button>
          <a href="#/demo" class="pos-top-btn" title="${tt('Switch demo role', 'تغيير دور العرض')}">${icon('users', 16)} <span>${tt('Switch', 'تبديل')}</span></a>
          <a href="#/admin" class="pos-top-btn">${icon('grid', 16)} <span>${tt('Admin', 'الإدارة')}</span></a>
          <div class="pos-user">
            <span class="avatar avatar--${ROLE_META[role]?.tone || 'brick'}">${esc(initials(me?.name || ''))}</span>
            <span><strong>${esc(pickText(me, 'name') || '')}</strong><small>${esc(labelOf(ROLE_META[role], role))}</small></span>
          </div>
          <button type="button" class="icon-btn pos-logout" data-logout aria-label="${tt('Sign out', 'تسجيل الخروج')}">${icon('logout', 18)}</button>
        </div>
      </header>

      <main id="main" class="pos-main" tabindex="-1">
        <section class="pos-catalog">
          <div class="pos-catalog__head">
            <div>
              <p class="kicker">${tt('New sale', 'بيع جديد')}</p>
              <h1>${tt('Tap to add', 'اضغط للإضافة')}</h1>
            </div>
            <label class="search-field search-field--pos">
              ${icon('search', 17)}
              <input type="search" placeholder="${tt('Search products…', 'ابحث في المنتجات…')}" data-pos-search aria-label="${tt('Search products', 'ابحث في المنتجات')}">
            </label>
          </div>
          <div class="pos-categories" data-pos-cats></div>
          <div class="pos-grid" data-pos-grid></div>
        </section>

        <aside class="pos-ticket">
          <div class="pos-ticket__head">
            <div><span class="kicker">${tt('Current ticket', 'التذكرة الحالية')}</span><h2>${tt('New sale', 'بيع جديد')}</h2></div>
            <button type="button" class="link-btn link-btn--muted" data-clear-ticket>${icon('trash', 14)} ${tt('Clear', 'مسح')}</button>
          </div>

          <div class="pos-types" data-pos-types>
            <button type="button" class="pos-type ${ticket.type === 'dine-in' ? 'is-active' : ''}" data-pos-type="dine-in">${icon('utensils', 17)}<span>${tt('Dine-in', 'في الصالة')}</span></button>
            <button type="button" class="pos-type ${ticket.type === 'takeaway' ? 'is-active' : ''}" data-pos-type="takeaway">${icon('package', 17)}<span>${tt('Takeaway', 'تيك أواي')}</span></button>
            <button type="button" class="pos-type ${ticket.type === 'delivery' ? 'is-active' : ''}" data-pos-type="delivery">${icon('bike', 17)}<span>${tt('Delivery', 'توصيل')}</span></button>
          </div>

          <div class="pos-customer">
            <div class="pos-customer__row">
              <label class="pos-field"><span>${tt('Customer name', 'اسم العميل')}</span><input class="pos-input" data-field="name" value="" placeholder="${ticket.type === 'delivery' ? tt('Required', 'مطلوب') : tt('Walk-in', 'زائر')}"></label>
              <label class="pos-field"><span>${tt('Phone', 'الهاتف')}</span><input class="pos-input" data-field="phone" value="" placeholder="${ticket.type === 'delivery' ? tt('Required', 'مطلوب') : tt('Optional', 'اختياري')}" inputmode="tel"></label>
            </div>
            <div class="pos-customer__delivery" data-delivery-block ${ticket.type === 'delivery' ? '' : 'hidden'}>
              <label class="pos-field"><span>${tt('Delivery address', 'عنوان التوصيل')}</span><input class="pos-input" data-field="address" placeholder="${tt('Building, street, floor', 'العمارة، الشارع، الدور')}"></label>
              <label class="pos-field pos-field--area"><span>${tt('Area', 'المنطقة')}</span>
                <select class="pos-input" data-field="area">
                  ${restaurant.delivery.areas.map((a) => `<option value="${esc(a.name)}">${esc(pickText(a, 'name'))} — ${money(restaurant.delivery.mode === 'flat' ? (Number(restaurant.delivery.flatFee) || 0) : a.fee)}</option>`).join('')}
                </select>
              </label>
            </div>
          </div>

          <div class="pos-items" data-pos-items></div>
          <div class="pos-note">
            <input class="pos-input" data-field="notes" placeholder="${tt('Ticket note (e.g. no spicy, extra napkins)', 'ملاحظة على التذكرة (مثال: بدون شطة، مناديل زيادة)')}">
          </div>
          <div class="pos-ticket__foot">
            <div class="pos-discount-line">
              <button type="button" class="link-btn" data-add-discount>${icon('tag', 14)} ${tt('Add discount', 'إضافة خصم')}</button>
              <span data-discount-chip></span>
            </div>
            <div class="pos-totals" data-pos-totals></div>
            <div class="pos-pay" data-pos-pay>
              <button type="button" class="pos-pay-btn ${ticket.payment === 'cash' ? 'is-active' : ''}" data-pay="cash">${icon('cash', 18)} ${tt('Cash', 'كاش')}</button>
              <button type="button" class="pos-pay-btn ${ticket.payment === 'card' ? 'is-active' : ''}" data-pay="card">${icon('card', 18)} ${tt('Card terminal', 'ماكينة البطاقات')}</button>
            </div>
            <button type="button" class="pos-charge" data-pos-charge>
              <span>${tt('Charge', 'تحصيل')} <strong data-charge-total>${money(0)}</strong></span>
              ${icon('arrowRight', 20)}
            </button>
            <p class="pos-footnote">${icon('shield', 12)} ${tt('Cash is recorded against the open shift. Card sales require terminal approval.', 'الكاش يُسجل على الوردية المفتوحة. مبيعات البطاقة تحتاج موافقة الماكينة.')}</p>
          </div>
        </aside>
      </main>
    </div>
  `;

  const catsEl = root.querySelector('[data-pos-cats]');
  const gridEl = root.querySelector('[data-pos-grid]');
  const itemsEl = root.querySelector('[data-pos-items]');
  const totalsEl = root.querySelector('[data-pos-totals]');
  const discountChip = root.querySelector('[data-discount-chip]');
  const deliveryBlock = root.querySelector('[data-delivery-block]');
  const shiftSlot = root.querySelector('[data-shift-slot]');
  const searchInput = root.querySelector('[data-pos-search]');
  const chargeBtn = root.querySelector('[data-pos-charge]');
  const chargeTotal = root.querySelector('[data-charge-total]');

  const quote = () => quoteOrder({
    items: ticket.items,
    type: ticket.type,
    areaName: ticket.area,
    manualDiscount: ticket.discount,
    channel: 'pos',
  });

  function paintShift() {
    const shift = getOpenShift();
    if (!shift) {
      shiftSlot.innerHTML = `
        <span class="pos-shift pos-shift--closed">${icon('cash', 14)} ${tt('No shift open', 'لا توجد وردية مفتوحة')}</span>
        <button type="button" class="pos-shift-btn" data-open-pos-shift>${tt('Open shift', 'فتح وردية')}</button>
      `;
      return;
    }
    const summary = getShiftSummary(shift);
    const shiftStaff = getState().staff.find((s) => s.id === shift.staffId);
    const shiftName = pickText(shiftStaff, 'name') || shift.staffName;
    shiftSlot.innerHTML = `
      <a href="#/admin/shifts" class="pos-shift">
        <span class="live-pill live-pill--green"><span class="live-pill__dot"></span> ${tt('Shift open', 'الوردية مفتوحة')}</span>
        <span>${esc(shiftName.split(' ')[0])} · ${tt('expected', 'المتوقع')} <strong>${money(summary.expectedCash)}</strong></span>
      </a>
    `;
  }

  function paintCategories() {
    const all = getProducts();
    catsEl.innerHTML = `
      <button type="button" class="pos-cat ${activeCat === 'all' ? 'is-active' : ''}" data-pos-cat="all">${icon('grid', 15)} ${tt('All', 'الكل')}</button>
      ${categories.map((cat) => `
        <button type="button" class="pos-cat ${activeCat === cat.id ? 'is-active' : ''}" data-pos-cat="${esc(cat.id)}">
          <img class="pos-cat__art" src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""> ${esc(pickText(cat, 'name'))}
        </button>
      `).join('')}
    `;
  }

  function paintProducts() {
    paintCategories();
    const products = getProducts().filter((p) => {
      if (activeCat !== 'all' && p.categoryId !== activeCat) return false;
      if (search) {
        const cat = categories.find((c) => c.id === p.categoryId);
        if (!`${p.name} ${p.nameAr || ''} ${p.description} ${p.descriptionAr || ''} ${cat?.name || ''} ${cat?.nameAr || ''}`.toLowerCase().includes(search.toLowerCase())) return false;
      }
      return true;
    });
    gridEl.innerHTML = products.map((product) => `
      <button type="button" class="pos-product ${!product.available ? 'is-unavailable' : ''}" data-pos-add="${esc(product.id)}" ${!product.available ? 'disabled' : ''}>
        <span class="pos-product__art tint--${esc(product.categoryId)}">
          <img src="${esc(product.image || `assets/img/food/${esc(product.art || 'kebda')}.svg`)}" alt="" loading="lazy">
          ${product.options?.length ? `<span class="pos-product__options">${icon('edit', 11)} ${tt('options', 'خيارات')}</span>` : ''}
          ${!product.available ? '<span class="pos-product__soldout">86</span>' : ''}
        </span>
        <span class="pos-product__body">
          <strong>${esc(pickText(product, 'name'))}</strong>
          <span>${money(product.price)}</span>
        </span>
      </button>
    `).join('') || `<div class="pos-grid__empty">${tt('No products match that search.', 'لا توجد منتجات مطابقة.')}</div>`;
  }

  function paintItems() {
    if (!ticket.items.length) {
      itemsEl.innerHTML = `
        <div class="pos-items__empty">
          <span>${icon('bag', 26)}</span>
          <p>${tt('No items yet', 'لا توجد أصناف بعد')}</p>
          <small>${tt('Tap a product to start the ticket.', 'اضغط على منتج لبدء التذكرة.')}</small>
        </div>
      `;
    } else {
      itemsEl.innerHTML = ticket.items.map((item) => `
        <div class="pos-item">
          <span class="pos-item__art"><img src="assets/img/food/${esc(item.art || 'kebda')}.svg" alt=""></span>
          <div class="pos-item__main">
            <div class="pos-item__top">
              <strong>${esc(itemText(item))}</strong>
              <span>${money(item.lineTotal)}</span>
            </div>
            ${item.options?.length ? `<p class="pos-item__opts">${optionsSummary(item.options)}</p>` : ''}
            ${item.notes ? `<p class="pos-item__opts">“${esc(item.notes)}”</p>` : ''}
            <div class="pos-item__bottom">
              <div class="stepper stepper--xs">
                <button type="button" data-pos-qty="dec" data-key="${esc(item.key)}">${icon('minus', 13)}</button>
                <span>${item.qty}</span>
                <button type="button" data-pos-qty="inc" data-key="${esc(item.key)}">${icon('plus', 13)}</button>
              </div>
              <button type="button" class="link-btn link-btn--muted" data-pos-remove="${esc(item.key)}">${tt('Remove', 'إزالة')}</button>
            </div>
          </div>
        </div>
      `).join('');
    }
    paintTotals();
  }

  function paintTotals() {
    const q = quote();
    totalsEl.innerHTML = `
      <div><span>${tt('Subtotal', 'المجموع الفرعي')}</span><span>${money(q.subtotal)}</span></div>
      ${q.discount ? `<div class="is-discount"><span>${tt('Discount', 'الخصم')}${q.discount.type === 'percent' ? ` (${q.discount.value}%)` : ''}</span><span>−${money(q.discount.amount)}</span></div>` : ''}
      ${ticket.type === 'delivery' ? `<div><span>${tt('Delivery', 'التوصيل')} · ${esc(pickText(restaurant.delivery.areas.find((a) => a.name === ticket.area), 'name'))}</span><span>${q.deliveryFee ? money(q.deliveryFee) : tt('Free', 'مجاني')}</span></div>` : ''}
      ${q.tax ? `<div><span>${taxLabel()}</span><span>${money(q.tax)}</span></div>` : ''}
      <div class="pos-totals__grand"><span>${tt('Total', 'الإجمالي')}</span><strong>${money(q.total)}</strong></div>
    `;
    chargeTotal.textContent = money(q.total);
    discountChip.innerHTML = ticket.discount
      ? `<span class="discount-chip">${icon('tag', 12)} ${ticket.discount.type === 'percent' ? `${ticket.discount.value}%` : money(ticket.discount.value)} ${tt('off', 'خصم')} <button type="button" data-remove-discount aria-label="${tt('Remove discount', 'إزالة الخصم')}">${icon('x', 11)}</button></span>`
      : '';
    chargeBtn.disabled = !ticket.items.length;
  }

  function setType(type) {
    ticket.type = type;
    root.querySelectorAll('[data-pos-type]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.posType === type));
    deliveryBlock.hidden = type !== 'delivery';
    root.querySelectorAll('[data-field="name"], [data-field="phone"]').forEach((input) => {
      input.placeholder = type === 'delivery' ? tt('Required', 'مطلوب') : input.dataset.field === 'name' ? tt('Walk-in', 'زائر') : tt('Optional', 'اختياري');
    });
    paintTotals();
  }

  function addToTicket({ product, selectedOptions = [], qty = 1, notes = '' }) {
    const key = `${product.id}|${selectedOptions.map((o) => o.choiceId).sort().join(',')}|${notes}`;
    const existing = ticket.items.find((item) => item.key === key);
    const unitPrice = product.price + sum(selectedOptions, (o) => o.price);
    if (existing) {
      existing.qty += qty;
      existing.lineTotal = Math.round(existing.unitPrice * existing.qty * 100) / 100;
    } else {
      ticket.items.push({
        key,
        productId: product.id,
        name: product.name,
        nameAr: product.nameAr,
        art: product.art,
        qty,
        unitPrice,
        lineTotal: Math.round(unitPrice * qty * 100) / 100,
        options: selectedOptions,
        notes,
      });
    }
    paintItems();
    toast(tt(`${product.name} added`, `تمت إضافة ${itemText(product)}`), { type: 'success' });
  }

  paintShift();
  paintProducts();
  paintItems();

  const clickHandler = (event) => {
    const openShiftBtn = event.target.closest('[data-open-pos-shift]');
    if (openShiftBtn) {
      openShiftModal({ onOpened: paintShift });
      return;
    }
    const cat = event.target.closest('[data-pos-cat]');
    if (cat) {
      activeCat = cat.dataset.posCat;
      paintProducts();
      return;
    }
    const typeBtn = event.target.closest('[data-pos-type]');
    if (typeBtn) {
      setType(typeBtn.dataset.posType);
      return;
    }
    const productBtn = event.target.closest('[data-pos-add]');
    if (productBtn) {
      const product = getProducts().find((p) => p.id === productBtn.dataset.posAdd);
      if (!product) return;
      if (!product.available) {
        toast(tt(`${product.name} is marked unavailable.`, `${itemText(product)} غير متاح.`), { type: 'error' });
        return;
      }
      if (product.options?.length) {
        openProductModal(product, addToTicket);
      } else {
        addToTicket({ product, selectedOptions: [], qty: 1, notes: '' });
      }
      return;
    }
    const qtyBtn = event.target.closest('[data-pos-qty]');
    if (qtyBtn) {
      const item = ticket.items.find((i) => i.key === qtyBtn.dataset.key);
      if (!item) return;
      item.qty = Math.max(0, item.qty + (qtyBtn.dataset.posQty === 'inc' ? 1 : -1));
      if (item.qty === 0) ticket.items = ticket.items.filter((i) => i.key !== item.key);
      else item.lineTotal = Math.round(item.unitPrice * item.qty * 100) / 100;
      paintItems();
      return;
    }
    const remove = event.target.closest('[data-pos-remove]');
    if (remove) {
      ticket.items = ticket.items.filter((i) => i.key !== remove.dataset.posRemove);
      paintItems();
      return;
    }
    if (event.target.closest('[data-clear-ticket]')) {
      if (!ticket.items.length) return;
      ticket.items = [];
      ticket.discount = null;
      ticket.notes = '';
      root.querySelector('[data-field="notes"]').value = '';
      paintItems();
      toast(tt('Ticket cleared.', 'تم مسح التذكرة.'), { type: 'info' });
      return;
    }
    const payBtn = event.target.closest('[data-pay]');
    if (payBtn) {
      ticket.payment = payBtn.dataset.pay;
      root.querySelectorAll('[data-pay]').forEach((btn) => btn.classList.toggle('is-active', btn === payBtn));
      return;
    }
    if (event.target.closest('[data-add-discount]')) {
      openDiscountModal();
      return;
    }
    if (event.target.closest('[data-remove-discount]')) {
      ticket.discount = null;
      paintTotals();
      return;
    }
    if (event.target.closest('[data-pos-charge]')) {
      openChargeModal();
      return;
    }
    if (event.target.closest('[data-recent-orders]')) {
      openRecentOrders();
    }
  };
  root.addEventListener('click', clickHandler);

  root.querySelectorAll('[data-field]').forEach((input) => {
    if (input.dataset.field === 'area') {
      input.value = ticket.area;
    }
    input.addEventListener('input', () => {
      ticket[input.dataset.field] = input.value;
      if (input.dataset.field === 'area') paintTotals();
    });
    input.addEventListener('change', () => {
      ticket[input.dataset.field] = input.value;
      if (input.dataset.field === 'area') paintTotals();
      if (input.dataset.field === 'phone') {
        const customer = getState().customers.find((c) => c.phone === normPhone(ticket.phone));
        if (customer) {
          if (!ticket.name && customer.name) {
            ticket.name = customer.name;
            root.querySelector('[data-field="name"]').value = customer.name;
          }
          if (ticket.type === 'delivery') {
            if (!ticket.address && customer.address) {
              ticket.address = customer.address;
              root.querySelector('[data-field="address"]').value = customer.address;
            }
            if (customer.area) {
              ticket.area = customer.area;
              root.querySelector('[data-field="area"]').value = customer.area;
              paintTotals();
            }
          }
          toast(tt(`Returning customer: ${customer.name}`, `عميل عائد: ${customer.nameAr || customer.name}`), { type: 'success' });
        }
      }
    });
  });

  function openDiscountModal() {
    if (!staffCan(me, 'discounts')) {
      toast(tt('You do not have permission to apply discounts.', 'ليس لديك صلاحية تطبيق الخصومات.'), { type: 'error' });
      return;
    }
    const q = quote();
    openModal({
      title: tt('Apply a discount', 'تطبيق خصم'),
      subtitle: tt(`Subtotal ${money(q.subtotal)} · recorded in the audit log`, `المجموع الفرعي ${money(q.subtotal)} · يُسجل في سجل النشاط`),
      size: 'sm',
      iconName: 'tag',
      body: `
        <form class="stack-form" data-discount-form>
          <div class="field-row">
            <label class="field"><span>${tt('Discount type', 'نوع الخصم')}</span>
              <select class="input" name="type">
                <option value="percent">${tt('Percentage %', 'نسبة مئوية %')}</option>
                <option value="fixed">${tt('Fixed EGP', 'مبلغ ثابت ج.م')}</option>
              </select>
            </label>
            <label class="field"><span>${tt('Value', 'القيمة')}</span><input class="input" type="number" name="value" min="0" step="1" placeholder="0" required></label>
          </div>
          <div class="discount-presets">
            ${[5, 10, 15, 20].map((v) => `<button type="button" data-discount-preset="${v}">${v}%</button>`).join('')}
          </div>
          <p class="form-hint">${icon('info', 14)} ${tt('Website coupons and offers cannot be applied at the POS. Use a staff-authorised discount instead.', 'كوبونات وعروض الموقع لا تنطبق على الكاشير. استخدم خصمًا مصرحًا به من الموظف.')}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
            <button type="submit" class="btn btn--primary">${tt('Apply discount', 'تطبيق الخصم')}</button>
          </div>
        </form>
      `,
      onMount(overlay, closeModal) {
        const typeSelect = overlay.querySelector('[name="type"]');
        const valueInput = overlay.querySelector('[name="value"]');
        overlay.querySelectorAll('[data-discount-preset]').forEach((btn) => {
          btn.addEventListener('click', () => {
            typeSelect.value = 'percent';
            valueInput.value = btn.dataset.discountPreset;
          });
        });
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        overlay.querySelector('[data-discount-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(event.target);
          const value = Number(data.get('value'));
          if (!value || value <= 0) {
            toast(tt('Enter a discount value.', 'أدخل قيمة الخصم.'), { type: 'error' });
            return;
          }
          if (data.get('type') === 'percent' && value > 100) {
            toast(tt('Percentage cannot exceed 100%.', 'النسبة لا يمكن أن تتجاوز 100%.'), { type: 'error' });
            return;
          }
          ticket.discount = { type: String(data.get('type')), value };
          paintTotals();
          toast(tt('Discount applied.', 'تم تطبيق الخصم.'), { type: 'success' });
          closeModal();
        });
      },
    });
  }

  function openChargeModal() {
    if (!ticket.items.length) {
      toast(tt('Add at least one item before charging.', 'أضف صنفًا واحدًا على الأقل قبل التحصيل.'), { type: 'error' });
      return;
    }
    if (!staffCan(me, 'payments')) {
      toast(tt('You do not have permission to record payments.', 'ليس لديك صلاحية تسجيل المدفوعات.'), { type: 'error' });
      return;
    }
    const shift = getOpenShift();
    if (!shift) {
      toast(tt('Open a cashier shift before charging.', 'افتح وردية كاشير قبل التحصيل.'), { type: 'info' });
      openShiftModal({
        onOpened: () => {
          paintShift();
          openChargeModal();
        },
      });
      return;
    }
    if (!staffCan(me, 'shifts_manage') && shift.staffId !== me?.id) {
      toast(tt('Another cashier has the open shift. Ask a manager to close it first.', 'يوجد كاشير آخر على الوردية. اطلب من المدير إغلاقها أولًا.'), { type: 'error' });
      return;
    }
    if (ticket.type === 'delivery') {
      if (!ticket.name.trim() || !ticket.phone.trim() || !ticket.address.trim()) {
        toast(tt('Delivery needs a name, phone and address.', 'التوصيل يحتاج اسمًا ورقم هاتف وعنوانًا.'), { type: 'error' });
        return;
      }
      if (normPhone(ticket.phone).length < 10) {
        toast(tt('Enter a valid phone number.', 'أدخل رقم هاتف صالحًا.'), { type: 'error' });
        return;
      }
    }
    if (ticket.phone && normPhone(ticket.phone).length < 10) {
      toast(tt('Enter a valid phone number.', 'أدخل رقم هاتف صالحًا.'), { type: 'error' });
      return;
    }
    const unavailable = ticket.items.find((item) => {
      const product = getState().products.find((p) => p.id === item.productId);
      return !product || product.archived || !product.available;
    });
    if (unavailable) {
      toast(tt(`${unavailable.name} is marked unavailable. Remove it from the ticket first.`, `${unavailable.name} غير متاح. أزله من التذكرة أولًا.`), { type: 'error' });
      return;
    }
    const q = quote();
    if (ticket.type === 'delivery' && !q.minOrderMet) {
      toast(tt(`Delivery minimum is ${money(q.minOrder)}. Add more items first.`, `الحد الأدنى للتوصيل ${money(q.minOrder)}. أضف أصنافًا أولًا.`), { type: 'error' });
      return;
    }
    const name = ticket.name.trim() || (ticket.type === 'dine-in' ? tt('Dine-in guest', 'ضيف الصالة') : tt('Takeaway guest', 'ضيف تيك أواي'));
    const isCard = ticket.payment === 'card';
    const terminalRef = `PMT-${Date.now().toString(36).slice(-6).toUpperCase()}`;
    openModal({
      title: tt('Confirm sale', 'تأكيد البيع'),
      subtitle: tt(`${ticket.type === 'dine-in' ? 'Dine-in' : ticket.type === 'takeaway' ? 'Takeaway' : 'Delivery'} · ${isCard ? 'Card terminal' : 'Cash'}`, `${ticket.type === 'dine-in' ? 'في الصالة' : ticket.type === 'takeaway' ? 'تيك أواي' : 'توصيل'} · ${isCard ? 'ماكينة البطاقات' : 'كاش'}`),
      size: 'sm',
      iconName: 'wallet',
      body: `
        <div class="charge-summary">
          <div class="charge-summary__customer">
            <span class="avatar">${esc(initials(name))}</span>
            <div><strong>${esc(name)}</strong><span>${esc(fmtPhone(ticket.phone) || tt('No phone', 'بدون هاتف'))}${ticket.address ? ` · ${esc(ticket.address)}` : ''}</span></div>
          </div>
          <ul class="charge-items">
            ${ticket.items.map((item) => `<li><span>${item.qty}×</span><div><strong>${esc(itemText(item))}</strong>${item.options?.length ? `<small>${optionsSummary(item.options)}</small>` : ''}</div><span>${money(item.lineTotal)}</span></li>`).join('')}
          </ul>
          <div class="charge-totals">
            <div><span>${tt('Subtotal', 'المجموع الفرعي')}</span><span>${money(q.subtotal)}</span></div>
            ${q.discount ? `<div><span>${tt('Discount', 'الخصم')}</span><span>−${money(q.discount.amount)}</span></div>` : ''}
            ${q.deliveryFee ? `<div><span>${tt('Delivery', 'التوصيل')}</span><span>${money(q.deliveryFee)}</span></div>` : ''}
            ${q.tax ? `<div><span>${taxLabel()}</span><span>${money(q.tax)}</span></div>` : ''}
            <div class="charge-totals__grand"><span>${tt('Charge', 'المطلوب')}</span><strong>${money(q.total)}</strong></div>
          </div>
          ${isCard ? `
            <div class="terminal-demo">
              <div class="terminal-demo__head">
                <span>${icon('card', 16)} ${tt('Paymob terminal (demo)', 'ماكينة Paymob (تجريبي)')}</span>
                <span class="badge badge--soft badge--amber">${tt('Terminal approval', 'موافقة الماكينة')}</span>
              </div>
              <label class="field"><span>${tt('Terminal payment reference', 'مرجع دفع الماكينة')}</span><input class="input" data-terminal-ref value="${terminalRef}" dir="ltr"></label>
              <p class="form-hint">${icon('info', 14)} ${tt('The sale is only recorded as paid after you confirm the terminal approved it. A declined payment must not be marked paid.', 'البيع لا يُسجل مدفوعًا إلا بعد تأكيد موافقة الماكينة. الدفع المرفوض لا يُسجل مدفوعًا.')}</p>
            </div>
          ` : ''}
          <div class="charge-shift">${icon('cash', 14)} ${tt(`${shift.staffName}'s shift · expected drawer after sale`, `وردية ${shift.staffName} · الدرج المتوقع بعد البيع`)} <strong>${money(getShiftSummary(shift).expectedCash + (ticket.payment === 'cash' ? q.total : 0))}</strong></div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>${tt('Back to ticket', 'رجوع للتذكرة')}</button>
          ${isCard ? `<button type="button" class="btn btn--danger-ghost" data-decline-charge>${icon('x', 15)} ${tt('Terminal declined', 'الماكينة رفضت')}</button>` : ''}
          <button type="button" class="btn btn--primary" data-confirm-charge>${icon('check', 16)} ${isCard ? tt('Terminal approved', 'الماكينة وافقت') : tt('Confirm cash', 'تأكيد الكاش')} ${isCard ? '' : money(q.total)}</button>
        </div>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        const decline = overlay.querySelector('[data-decline-charge]');
        if (decline) {
          decline.addEventListener('click', () => {
            closeModal();
            toast(tt('Terminal declined. No sale or payment was recorded.', 'الماكينة رفضت. لم يتم تسجيل بيع أو دفع.'), { type: 'error' });
          });
        }
        overlay.querySelector('[data-confirm-charge]').addEventListener('click', () => {
          const refInput = overlay.querySelector('[data-terminal-ref]');
          const ref = refInput ? String(refInput.value || '').trim() : '';
          let order;
          try {
            order = createOrder({
              source: 'pos',
              type: ticket.type,
              items: ticket.items,
              customer: { name, phone: ticket.phone, address: ticket.address, area: ticket.area, notes: ticket.notes },
              paymentMethod: ticket.payment,
              paymentStatus: 'paid',
              terminalRef: isCard ? (ref || terminalRef) : '',
              manualDiscount: ticket.discount,
              shiftId: shift.id,
            });
          } catch (err) {
            console.error(err);
            toast(tt('Could not create the sale. Check the console.', 'تعذر إنشاء البيع. راجع وحدة التحكم.'), { type: 'error' });
            return;
          }
          closeModal();
          toast(tt(`${order.number} charged — ${money(order.total)}`, `تم تحصيل ${order.number} — ${money(order.total)}`), { type: 'success' });
          if (getRestaurant().receipt?.autoPrint) {
            printReceipt(order, { mode: 'both' });
          }
          openSuccessModal(order);
          resetTicket();
        });
      },
    });
  }

  function openSuccessModal(order) {
    openModal({
      title: tt('Sale complete', 'تم البيع'),
      size: 'sm',
      iconName: 'checkCircle',
      body: `
        <div class="pos-success">
          <span class="success-check">${icon('check', 30)}</span>
          <h3>${esc(order.number)}</h3>
          <p>${money(order.total)} · ${esc(labelOf(PAYMENT_METHODS[order.payment.method], order.payment.method))} · ${esc(labelOf(ORDER_TYPES[order.type], order.type))}</p>
          ${order.payment.terminalRef ? `<p class="pos-success__ref">${icon('card', 13)} ${tt('Terminal ref', 'مرجع الماكينة')}: ${esc(order.payment.terminalRef)}</p>` : ''}
          <div class="pos-success__actions">
            <button type="button" class="btn btn--primary" data-print-sale>${icon('printer', 16)} ${tt('Print both receipts', 'طباعة النسختين')}</button>
            <button type="button" class="btn btn--ghost" data-close>${tt('New sale', 'بيع جديد')}</button>
          </div>
          <p class="pos-success__hint">${icon('info', 12)} ${getRestaurant().receipt?.autoPrint
            ? tt('Both copies were sent to the printer automatically.', 'تم إرسال النسختين للطابعة تلقائيًا.')
            : tt('Auto-print is off. Print both copies now, or enable it in Settings → Receipts & printing.', 'الطباعة التلقائية متوقفة. اطبع النسختين الآن أو فعّلها من الإعدادات ← الإيصالات والطباعة.')}</p>
          <a href="#/admin/orders" class="link-btn link-btn--muted">${tt('View in orders', 'عرض في الطلبات')} ${icon('arrowRight', 13)}</a>
        </div>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-print-sale]').addEventListener('click', () => openReceiptOptions(order));
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      },
    });
  }

  function resetTicket() {
    ticket.items = [];
    ticket.discount = null;
    ticket.notes = '';
    ticket.name = '';
    ticket.phone = '';
    ticket.address = '';
    root.querySelectorAll('[data-field]').forEach((input) => {
      if (input.dataset.field === 'area') return;
      input.value = '';
    });
    paintItems();
  }

  function openRecentOrders() {
    let recentSearch = '';
    const panel = openPanel({
      title: tt('Recent POS orders', 'طلبات الكاشير الأخيرة'),
      iconName: 'receipt',
      width: 'md',
      body: '<div data-recent-body></div>',
      onMount(overlay) {
        const body = overlay.querySelector('[data-recent-body]');
        const paintRecent = () => {
          const orders = getOrders()
            .filter((o) => o.source === 'pos')
            .filter((o) => {
              if (!recentSearch) return true;
              return `${o.number} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(recentSearch.toLowerCase());
            })
            .slice(0, 25);
          body.innerHTML = `
            <label class="search-field search-field--sm" style="margin-bottom:14px">
              ${icon('search', 15)}
              <input type="search" placeholder="${tt('Search number or customer…', 'ابحث بالرقم أو العميل…')}" data-recent-search value="${esc(recentSearch)}">
            </label>
            <ul class="recent-pos-list">
              ${orders.map((order) => `
                <li>
                  <div class="recent-pos-list__main">
                    <strong>${esc(order.number)}</strong>
                    <span>${esc(fmtTime(order.createdAt))} · ${esc(labelOf(ORDER_TYPES[order.type], order.type))} · ${esc(order.customer.name || tt('Guest', 'ضيف'))}</span>
                    ${order.payment.terminalRef ? `<small class="recent-pos-list__ref">${icon('card', 11)} ${esc(order.payment.terminalRef)}</small>` : ''}
                  </div>
                  <div class="recent-pos-list__mid">${statusBadge(order.status, { rejected: order.rejected })}${paymentBadge(order.payment.status)}<strong>${money(order.total)}</strong></div>
                  <div class="recent-pos-list__actions">
                    <button type="button" class="icon-btn icon-btn--sm" data-open-pos-order="${esc(order.id)}" title="${tt('Open order', 'فتح الطلب')}">${icon('eye', 15)}</button>
                    <button type="button" class="icon-btn icon-btn--sm" data-print-pos-order="${esc(order.id)}" title="${tt('Print receipts', 'طباعة الإيصالات')}">${icon('printer', 15)}</button>
                  </div>
                </li>
              `).join('') || `<li class="muted small">${tt('No POS orders found.', 'لا توجد طلبات كاشير.')}</li>`}
            </ul>
            <p class="table-note">${icon('info', 13)} ${tt('Managers and owners can cancel or refund from the order details. Cashiers can request a cancellation for manager review.', 'المدير والمالك يمكنهما الإلغاء أو الاسترداد من تفاصيل الطلب. الكاشير يمكنه طلب إلغاء لمراجعة المدير.')}</p>
            <a href="#/admin/orders" class="link-btn link-btn--muted">${tt('Open full order history', 'فتح سجل الطلبات الكامل')} ${icon('arrowRight', 13)}</a>
          `;
          body.querySelector('[data-recent-search]')?.addEventListener('input', (event) => {
            recentSearch = event.target.value;
            const pos = event.target.selectionStart;
            paintRecent();
            const input = body.querySelector('[data-recent-search]');
            input.focus();
            input.setSelectionRange(pos, pos);
          });
        };
        paintRecent();
        body.addEventListener('click', (event) => {
          const printBtn = event.target.closest('[data-print-pos-order]');
          if (printBtn) {
            const order = getOrders().find((o) => o.id === printBtn.dataset.printPosOrder);
            if (order) openReceiptOptions(order);
            return;
          }
          const openBtn = event.target.closest('[data-open-pos-order]');
          if (openBtn) {
            openOrderDrawer(openBtn.dataset.openPosOrder);
          }
        });
      },
    });
    return panel;
  }

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    search = searchInput.value;
    searchTimer = setTimeout(paintProducts, 110);
  });

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'menu.updated', 'settings.updated', 'demo.reset'].includes(meta.type)) {
      paintProducts();
      paintShift();
    }
    if (['shift.opened', 'shift.closed', 'shift.movement', 'order.created', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded'].includes(meta.type)) {
      paintShift();
    }
  });

  const clockTimer = setInterval(() => {
    const clock = root.querySelector('[data-pos-clock]');
    if (clock) clock.textContent = fmtTime(new Date());
  }, 30000);

  return () => {
    clearInterval(clockTimer);
    clearTimeout(searchTimer);
    unsubscribe();
    root.removeEventListener('click', clickHandler);
  };
}
