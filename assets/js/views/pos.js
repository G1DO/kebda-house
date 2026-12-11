import { icon } from '../icons.js';
import {
  getState, getProducts, getCategories, getRestaurant, currentStaff, getOpenShift, getShiftSummary,
  getOrders, createOrder, quoteOrder, subscribe,
} from '../store.js';
import { can, ROLE_META, CATEGORY_ART } from '../data.js';
import {
  esc, money, sum, fmtTime, fmtWaiting, timeAgo, fmtPhone, normPhone, initials,
} from '../utils.js';
import {
  toast, openModal, openPanel, printReceipt, statusBadge, optionsSummary, emptyState,
} from '../ui.js';
import { openProductModal } from '../components.js';
import { openShiftModal } from './admin/common.js';
import { brandGlyph } from '../layout.js';

export function renderPos(root) {
  document.body.className = 'area-pos';
  const me = currentStaff();
  const role = me?.role || 'cashier';
  const canManagePos = can(role, 'pos');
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
        <a href="#/admin" class="pos-brand" aria-label="Back to admin">
          ${brandGlyph(36)}
          <span class="pos-brand__copy"><strong>${esc(restaurant.name)}</strong><small>Point of sale</small></span>
          <span class="pos-brand__tag">POS</span>
        </a>
        <div class="pos-topbar__center">
          <span class="pos-clock">${icon('clock', 15)} <span data-pos-clock>${esc(fmtTime(new Date()))}</span></span>
          <span data-shift-slot></span>
        </div>
        <div class="pos-topbar__actions">
          <button type="button" class="pos-top-btn" data-recent-orders>${icon('receipt', 16)} <span>Recent</span></button>
          <a href="#/demo" class="pos-top-btn" title="Switch demo role">${icon('users', 16)} <span>Switch</span></a>
          <a href="#/admin" class="pos-top-btn">${icon('grid', 16)} <span>Admin</span></a>
          <div class="pos-user">
            <span class="avatar avatar--${ROLE_META[role]?.tone || 'brick'}">${esc(initials(me?.name || ''))}</span>
            <span><strong>${esc(me?.name || '')}</strong><small>${esc(ROLE_META[role]?.label || role)}</small></span>
          </div>
          <button type="button" class="icon-btn pos-logout" data-logout aria-label="Sign out">${icon('logout', 18)}</button>
        </div>
      </header>

      <main id="main" class="pos-main" tabindex="-1">
        <section class="pos-catalog">
          <div class="pos-catalog__head">
            <div>
              <p class="kicker">New sale</p>
              <h1>Tap to add</h1>
            </div>
            <label class="search-field search-field--pos">
              ${icon('search', 17)}
              <input type="search" placeholder="Search products…" data-pos-search aria-label="Search products">
            </label>
          </div>
          <div class="pos-categories" data-pos-cats></div>
          <div class="pos-grid" data-pos-grid></div>
        </section>

        <aside class="pos-ticket">
          <div class="pos-ticket__head">
            <div><span class="kicker">Current ticket</span><h2>New sale</h2></div>
            <button type="button" class="link-btn link-btn--muted" data-clear-ticket>${icon('trash', 14)} Clear</button>
          </div>

          <div class="pos-types" data-pos-types>
            <button type="button" class="pos-type ${ticket.type === 'dine-in' ? 'is-active' : ''}" data-pos-type="dine-in">${icon('utensils', 17)}<span>Dine-in</span></button>
            <button type="button" class="pos-type ${ticket.type === 'takeaway' ? 'is-active' : ''}" data-pos-type="takeaway">${icon('package', 17)}<span>Takeaway</span></button>
            <button type="button" class="pos-type ${ticket.type === 'delivery' ? 'is-active' : ''}" data-pos-type="delivery">${icon('bike', 17)}<span>Delivery</span></button>
          </div>

          <div class="pos-customer">
            <div class="pos-customer__row">
              <label class="pos-field"><span>Customer name</span><input class="pos-input" data-field="name" value="" placeholder="${ticket.type === 'delivery' ? 'Required' : 'Walk-in'}"></label>
              <label class="pos-field"><span>Phone</span><input class="pos-input" data-field="phone" value="" placeholder="${ticket.type === 'delivery' ? 'Required' : 'Optional'}" inputmode="tel"></label>
            </div>
            <div class="pos-customer__delivery" data-delivery-block ${ticket.type === 'delivery' ? '' : 'hidden'}>
              <label class="pos-field"><span>Delivery address</span><input class="pos-input" data-field="address" placeholder="Building, street, floor"></label>
              <label class="pos-field pos-field--area"><span>Area</span>
                <select class="pos-input" data-field="area">
                  ${restaurant.delivery.areas.map((a) => `<option value="${esc(a.name)}">${esc(a.name)} — ${money(a.fee)}</option>`).join('')}
                </select>
              </label>
            </div>
          </div>

          <div class="pos-items" data-pos-items></div>
          <div class="pos-note">
            <input class="pos-input" data-field="notes" placeholder="Ticket note (e.g. no spicy, extra napkins)">
          </div>
          <div class="pos-ticket__foot">
            <div class="pos-discount-line">
              <button type="button" class="link-btn" data-add-discount>${icon('tag', 14)} Add discount</button>
              <span data-discount-chip></span>
            </div>
            <div class="pos-totals" data-pos-totals></div>
            <div class="pos-pay" data-pos-pay>
              <button type="button" class="pos-pay-btn ${ticket.payment === 'cash' ? 'is-active' : ''}" data-pay="cash">${icon('cash', 18)} Cash</button>
              <button type="button" class="pos-pay-btn ${ticket.payment === 'card' ? 'is-active' : ''}" data-pay="card">${icon('card', 18)} Card terminal</button>
            </div>
            <button type="button" class="pos-charge" data-pos-charge>
              <span>Charge <strong data-charge-total>${money(0)}</strong></span>
              ${icon('arrowRight', 20)}
            </button>
            <p class="pos-footnote">${icon('shield', 12)} Payment recorded immediately against the open shift</p>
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
  });

  function paintShift() {
    const shift = getOpenShift();
    if (!shift) {
      shiftSlot.innerHTML = `
        <span class="pos-shift pos-shift--closed">${icon('cash', 14)} No shift open</span>
        <button type="button" class="pos-shift-btn" data-open-pos-shift>Open shift</button>
      `;
      return;
    }
    const summary = getShiftSummary(shift);
    shiftSlot.innerHTML = `
      <a href="#/admin/shifts" class="pos-shift">
        <span class="live-pill live-pill--green"><span class="live-pill__dot"></span> Shift open</span>
        <span>${esc(shift.staffName.split(' ')[0])} · expected <strong>${money(summary.expectedCash)}</strong></span>
      </a>
    `;
  }

  function paintCategories() {
    const all = getProducts();
    catsEl.innerHTML = `
      <button type="button" class="pos-cat ${activeCat === 'all' ? 'is-active' : ''}" data-pos-cat="all">${icon('grid', 15)} All</button>
      ${categories.map((cat) => `
        <button type="button" class="pos-cat ${activeCat === cat.id ? 'is-active' : ''}" data-pos-cat="${esc(cat.id)}">
          <img class="pos-cat__art" src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""> ${esc(cat.name)}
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
        if (!`${p.name} ${p.description} ${cat?.name || ''}`.toLowerCase().includes(search.toLowerCase())) return false;
      }
      return true;
    });
    gridEl.innerHTML = products.map((product) => `
      <button type="button" class="pos-product ${!product.available ? 'is-unavailable' : ''}" data-pos-add="${esc(product.id)}" ${!product.available ? 'disabled' : ''}>
        <span class="pos-product__art tint--${esc(product.categoryId)}">
          <img src="${esc(product.image || `assets/img/food/${esc(product.art || 'kebda')}.svg`)}" alt="" loading="lazy">
          ${product.options?.length ? `<span class="pos-product__options">${icon('edit', 11)} options</span>` : ''}
          ${!product.available ? '<span class="pos-product__soldout">86</span>' : ''}
        </span>
        <span class="pos-product__body">
          <strong>${esc(product.name)}</strong>
          <span>${money(product.price)}</span>
        </span>
      </button>
    `).join('') || '<div class="pos-grid__empty">No products match that search.</div>';
  }

  function paintItems() {
    if (!ticket.items.length) {
      itemsEl.innerHTML = `
        <div class="pos-items__empty">
          <span>${icon('bag', 26)}</span>
          <p>No items yet</p>
          <small>Tap a product to start the ticket.</small>
        </div>
      `;
    } else {
      itemsEl.innerHTML = ticket.items.map((item) => `
        <div class="pos-item">
          <span class="pos-item__art"><img src="assets/img/food/${esc(item.art || 'kebda')}.svg" alt=""></span>
          <div class="pos-item__main">
            <div class="pos-item__top">
              <strong>${esc(item.name)}</strong>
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
              <button type="button" class="link-btn link-btn--muted" data-pos-remove="${esc(item.key)}">Remove</button>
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
      <div><span>Subtotal</span><span>${money(q.subtotal)}</span></div>
      ${q.discount ? `<div class="is-discount"><span>Discount${q.discount.type === 'percent' ? ` (${q.discount.value}%)` : ''}</span><span>−${money(q.discount.amount)}</span></div>` : ''}
      ${ticket.type === 'delivery' ? `<div><span>Delivery · ${esc(ticket.area)}</span><span>${q.deliveryFee ? money(q.deliveryFee) : 'Free'}</span></div>` : ''}
      ${q.tax ? `<div><span>Tax</span><span>${money(q.tax)}</span></div>` : ''}
      <div class="pos-totals__grand"><span>Total</span><strong>${money(q.total)}</strong></div>
    `;
    chargeTotal.textContent = money(q.total);
    discountChip.innerHTML = ticket.discount
      ? `<span class="discount-chip">${icon('tag', 12)} ${ticket.discount.type === 'percent' ? `${ticket.discount.value}%` : money(ticket.discount.value)} off <button type="button" data-remove-discount aria-label="Remove discount">${icon('x', 11)}</button></span>`
      : '';
    chargeBtn.disabled = !ticket.items.length;
  }

  function setType(type) {
    ticket.type = type;
    root.querySelectorAll('[data-pos-type]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.posType === type));
    deliveryBlock.hidden = type !== 'delivery';
    root.querySelectorAll('[data-field="name"], [data-field="phone"]').forEach((input) => {
      input.placeholder = type === 'delivery' ? 'Required' : input.dataset.field === 'name' ? 'Walk-in' : 'Optional';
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
        art: product.art,
        qty,
        unitPrice,
        lineTotal: Math.round(unitPrice * qty * 100) / 100,
        options: selectedOptions,
        notes,
      });
    }
    paintItems();
    toast(`${product.name} added`, { type: 'success' });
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
        toast(`${product.name} is marked unavailable.`, { type: 'error' });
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
      toast('Ticket cleared.', { type: 'info' });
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
          toast(`Returning customer: ${customer.name}`, { type: 'success' });
        }
      }
    });
  });

  function openDiscountModal() {
    if (!can(role, 'discounts')) {
      toast('You do not have permission to apply discounts.', { type: 'error' });
      return;
    }
    const q = quote();
    openModal({
      title: 'Apply a discount',
      subtitle: `Subtotal ${money(q.subtotal)} · recorded in the audit log`,
      size: 'sm',
      iconName: 'tag',
      body: `
        <form class="stack-form" data-discount-form>
          <div class="field-row">
            <label class="field"><span>Discount type</span>
              <select class="input" name="type">
                <option value="percent">Percentage %</option>
                <option value="fixed">Fixed EGP</option>
              </select>
            </label>
            <label class="field"><span>Value</span><input class="input" type="number" name="value" min="0" step="1" placeholder="0" required></label>
          </div>
          <div class="discount-presets">
            ${[5, 10, 15, 20].map((v) => `<button type="button" data-discount-preset="${v}">${v}%</button>`).join('')}
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>Cancel</button>
            <button type="submit" class="btn btn--primary">Apply discount</button>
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
            toast('Enter a discount value.', { type: 'error' });
            return;
          }
          if (data.get('type') === 'percent' && value > 100) {
            toast('Percentage cannot exceed 100%.', { type: 'error' });
            return;
          }
          ticket.discount = { type: String(data.get('type')), value };
          paintTotals();
          toast('Discount applied.', { type: 'success' });
          closeModal();
        });
      },
    });
  }

  function openChargeModal() {
    if (!ticket.items.length) {
      toast('Add at least one item before charging.', { type: 'error' });
      return;
    }
    const shift = getOpenShift();
    if (!shift) {
      toast('Open a cashier shift before charging.', { type: 'info' });
      openShiftModal({
        onOpened: () => {
          paintShift();
          openChargeModal();
        },
      });
      return;
    }
    if (role === 'cashier' && shift.staffId !== me?.id) {
      toast('Another cashier has the open shift. Ask a manager to close it first.', { type: 'error' });
      return;
    }
    if (ticket.type === 'delivery') {
      if (!ticket.name.trim() || !ticket.phone.trim() || !ticket.address.trim()) {
        toast('Delivery needs a name, phone and address.', { type: 'error' });
        return;
      }
      if (normPhone(ticket.phone).length < 10) {
        toast('Enter a valid phone number.', { type: 'error' });
        return;
      }
    }
    if (ticket.phone && normPhone(ticket.phone).length < 10) {
      toast('Enter a valid phone number.', { type: 'error' });
      return;
    }
    const unavailable = ticket.items.find((item) => {
      const product = getState().products.find((p) => p.id === item.productId);
      return !product || product.archived || !product.available;
    });
    if (unavailable) {
      toast(`${unavailable.name} is marked unavailable. Remove it from the ticket first.`, { type: 'error' });
      return;
    }
    const q = quote();
    if (ticket.type === 'delivery' && !q.minOrderMet) {
      toast(`Delivery minimum is ${money(q.minOrder)}. Add more items first.`, { type: 'error' });
      return;
    }
    const name = ticket.name.trim() || (ticket.type === 'dine-in' ? 'Dine-in guest' : 'Takeaway guest');
    openModal({
      title: 'Confirm sale',
      subtitle: `${ticket.type === 'dine-in' ? 'Dine-in' : ticket.type === 'takeaway' ? 'Takeaway' : 'Delivery'} · ${ticket.payment === 'cash' ? 'Cash' : 'Card terminal'}`,
      size: 'sm',
      iconName: 'wallet',
      body: `
        <div class="charge-summary">
          <div class="charge-summary__customer">
            <span class="avatar">${esc(initials(name))}</span>
            <div><strong>${esc(name)}</strong><span>${esc(fmtPhone(ticket.phone) || 'No phone')}${ticket.address ? ` · ${esc(ticket.address)}` : ''}</span></div>
          </div>
          <ul class="charge-items">
            ${ticket.items.map((item) => `<li><span>${item.qty}×</span><div><strong>${esc(item.name)}</strong>${item.options?.length ? `<small>${optionsSummary(item.options)}</small>` : ''}</div><span>${money(item.lineTotal)}</span></li>`).join('')}
          </ul>
          <div class="charge-totals">
            <div><span>Subtotal</span><span>${money(q.subtotal)}</span></div>
            ${q.discount ? `<div><span>Discount</span><span>−${money(q.discount.amount)}</span></div>` : ''}
            ${q.deliveryFee ? `<div><span>Delivery</span><span>${money(q.deliveryFee)}</span></div>` : ''}
            ${q.tax ? `<div><span>Tax</span><span>${money(q.tax)}</span></div>` : ''}
            <div class="charge-totals__grand"><span>Charge</span><strong>${money(q.total)}</strong></div>
          </div>
          <div class="charge-shift">${icon('cash', 14)} ${esc(shift.staffName)}'s shift · expected drawer after sale <strong>${money(getShiftSummary(shift).expectedCash + (ticket.payment === 'cash' ? q.total : 0))}</strong></div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>Back to ticket</button>
          <button type="button" class="btn btn--primary" data-confirm-charge>${icon('check', 16)} Confirm ${money(q.total)}</button>
        </div>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        overlay.querySelector('[data-confirm-charge]').addEventListener('click', () => {
          let order;
          try {
            order = createOrder({
              source: 'pos',
              type: ticket.type,
              items: ticket.items,
              customer: { name, phone: ticket.phone, address: ticket.address, area: ticket.area, notes: ticket.notes },
              paymentMethod: ticket.payment,
              paymentStatus: 'paid',
              manualDiscount: ticket.discount,
              shiftId: shift.id,
            });
          } catch (err) {
            console.error(err);
            toast('Could not create the sale. Check the console.', { type: 'error' });
            return;
          }
          closeModal();
          toast(`${order.number} charged — ${money(order.total)}`, { type: 'success' });
          openSuccessModal(order);
          resetTicket();
        });
      },
    });
  }

  function openSuccessModal(order) {
    openModal({
      title: 'Sale complete',
      size: 'sm',
      iconName: 'checkCircle',
      body: `
        <div class="pos-success">
          <span class="success-check">${icon('check', 30)}</span>
          <h3>${esc(order.number)}</h3>
          <p>${money(order.total)} · ${esc(order.payment.method === 'cash' ? 'Cash' : 'Card')} · ${esc(order.type)}</p>
          <div class="pos-success__actions">
            <button type="button" class="btn btn--primary" data-print-sale>${icon('printer', 16)} Print receipt</button>
            <button type="button" class="btn btn--ghost" data-close>New sale</button>
          </div>
          <a href="#/admin/orders" class="link-btn link-btn--muted">View in orders ${icon('arrowRight', 13)}</a>
        </div>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-print-sale]').addEventListener('click', () => printReceipt(order));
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
      title: 'Recent POS orders',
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
              <input type="search" placeholder="Search number or customer…" data-recent-search value="${esc(recentSearch)}">
            </label>
            <ul class="recent-pos-list">
              ${orders.map((order) => `
                <li>
                  <div class="recent-pos-list__main">
                    <strong>${esc(order.number)}</strong>
                    <span>${esc(fmtTime(order.createdAt))} · ${esc(order.type)} · ${esc(order.customer.name || 'Guest')}</span>
                  </div>
                  <div class="recent-pos-list__mid">${statusBadge(order.status)}<strong>${money(order.total)}</strong></div>
                  <button type="button" class="icon-btn icon-btn--sm" data-print-pos-order="${esc(order.id)}" title="Print receipt">${icon('printer', 15)}</button>
                </li>
              `).join('') || '<li class="muted small">No POS orders found.</li>'}
            </ul>
            <a href="#/admin/orders" class="link-btn link-btn--muted">Open full order history ${icon('arrowRight', 13)}</a>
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
            if (order) printReceipt(order);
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
