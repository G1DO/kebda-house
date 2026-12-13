import { icon } from './icons.js';
import { openPanel, toast, optionsSummary } from './ui.js';
import { getProducts, getRestaurant, getActiveOffers } from './store.js';
import { esc, money, safeGet, safeSet, sum } from './utils.js';
import { itemText, itemOptionText, pickText, tt } from './i18n.js';

const CART_KEY = 'kebda_house_cart_v1';
let panelOpen = false;

function read() {
  const cart = safeGet(CART_KEY, { items: [] });
  return cart && Array.isArray(cart.items) ? cart : { items: [] };
}

function write(cart) {
  cart.updatedAt = new Date().toISOString();
  safeSet(CART_KEY, cart);
  document.dispatchEvent(new CustomEvent('cart:change', { detail: cart }));
  window.dispatchEvent(new CustomEvent('cart:change', { detail: cart }));
}

window.addEventListener('storage', (event) => {
  if (event.key === CART_KEY) {
    document.dispatchEvent(new CustomEvent('cart:change', { detail: read() }));
  }
});

export function getCart() {
  return read();
}

export function cartCount() {
  return sum(read().items, (item) => item.qty);
}

export function cartSubtotal() {
  return sum(read().items, (item) => item.lineTotal);
}

export function cartItemCount() {
  return read().items.length;
}

export function addToCart({ product, selectedOptions = [], qty = 1, notes = '' }) {
  if (!product || !product.available || product.hidden || product.archived) {
    toast(tt('This item is currently unavailable.', 'هذا الصنف غير متاح حاليًا.'), { type: 'error' });
    return null;
  }
  const cart = read();
  const optionKey = selectedOptions.map((o) => o.choiceId).sort().join(',');
  const key = `${product.id}|${optionKey}|${String(notes).trim().toLowerCase()}`;
  const unitPrice = product.price + sum(selectedOptions, (o) => o.price);
  const existing = cart.items.find((item) => item.key === key);
  if (existing) {
    existing.qty += qty;
    existing.lineTotal = Math.round(existing.unitPrice * existing.qty * 100) / 100;
  } else {
    cart.items.push({
      key,
      productId: product.id,
      name: product.name,
      nameAr: product.nameAr,
      art: product.art,
      qty,
      unitPrice,
      lineTotal: Math.round(unitPrice * qty * 100) / 100,
      options: selectedOptions,
      notes: String(notes).trim(),
    });
  }
  write(cart);
  toast(tt(`${product.name} added to cart`, `تمت إضافة ${itemText(product)} إلى السلة`), { type: 'success' });
  return cart;
}

export function updateCartQty(key, delta) {
  const cart = read();
  const item = cart.items.find((i) => i.key === key);
  if (!item) return;
  item.qty = Math.max(0, item.qty + delta);
  if (item.qty === 0) cart.items = cart.items.filter((i) => i.key !== key);
  else item.lineTotal = Math.round(item.unitPrice * item.qty * 100) / 100;
  write(cart);
}

export function removeCartItem(key) {
  const cart = read();
  cart.items = cart.items.filter((i) => i.key !== key);
  write(cart);
}

export function clearCart() {
  write({ items: [] });
}

export function syncCartPrices() {
  const cart = read();
  if (!cart.items.length) return cart;
  const products = getProducts({ includeArchived: true });
  let changed = false;
  const items = cart.items.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return item;
    const options = (item.options || []).map((option) => {
      const group = product.options?.find((g) => g.id === option.groupId);
      const choice = group?.choices.find((c) => c.id === option.choiceId);
      return choice ? {
        ...option,
        groupName: group.name,
        groupNameAr: group.nameAr,
        choiceName: choice.name,
        choiceNameAr: choice.nameAr,
        price: choice.price,
      } : option;
    });
    const unitPrice = product.price + sum(options, (o) => o.price);
    const lineTotal = Math.round(unitPrice * item.qty * 100) / 100;
    if (unitPrice !== item.unitPrice || lineTotal !== item.lineTotal || product.name !== item.name) {
      changed = true;
      return { ...item, name: product.name, nameAr: product.nameAr, art: product.art, unitPrice, lineTotal, options };
    }
    return item;
  });
  if (changed) write({ ...cart, items });
  return changed ? { ...cart, items } : cart;
}

function itemRow(item) {
  return `
    <li class="cart-item" data-key="${esc(item.key)}">
      <div class="cart-item__art">
        <img src="assets/img/food/${esc(item.art || 'kebda')}.svg" alt="" loading="lazy">
      </div>
      <div class="cart-item__main">
        <div class="cart-item__top">
          <strong>${esc(itemText(item))}</strong>
          <span>${money(item.lineTotal)}</span>
        </div>
        ${item.options?.length ? `<p class="cart-item__opts">${optionsSummary(item.options)}</p>` : ''}
        ${item.notes ? `<p class="cart-item__opts">“${esc(item.notes)}”</p>` : ''}
        <div class="cart-item__bottom">
          <div class="stepper stepper--sm">
            <button type="button" data-cart-action="dec" data-key="${esc(item.key)}" aria-label="${tt('Decrease quantity', 'تقليل الكمية')}">${icon('minus', 14)}</button>
            <span>${item.qty}</span>
            <button type="button" data-cart-action="inc" data-key="${esc(item.key)}" aria-label="${tt('Increase quantity', 'زيادة الكمية')}">${icon('plus', 14)}</button>
          </div>
          <button type="button" class="link-btn link-btn--muted" data-cart-action="remove" data-key="${esc(item.key)}">${tt('Remove', 'إزالة')}</button>
        </div>
      </div>
    </li>
  `;
}

function drawerBody() {
  const cart = read();
  const restaurant = getRestaurant();
  const subtotal = cartSubtotal();
  const offers = getActiveOffers();
  const freeOver = Number(restaurant.delivery?.freeOver) || 0;
  const remainingForFree = freeOver > subtotal ? freeOver - subtotal : 0;
  const restaurantNote = tt('Delivery fee is calculated at checkout based on your area.', 'رسوم التوصيل تُحسب عند إتمام الطلب حسب منطقتك.');
  if (!cart.items.length) {
    return `
      <div class="cart-empty">
        <span class="cart-empty__icon">${icon('bag', 30)}</span>
        <h3>${tt('Your cart is empty', 'سلتك فارغة')}</h3>
        <p>${tt('Add some kebda, sausage or hawawshi to get started.', 'أضف كبدة أو سجق أو هواوشي للبدء.')}</p>
        <a class="btn btn--primary" href="#/menu" data-cart-close>${tt('Browse the menu', 'تصفح المنيو')} ${icon('arrowRight', 16)}</a>
      </div>
    `;
  }
  return `
    <div class="cart-drawer">
      <p class="cart-drawer__note">${icon('bike', 15)} ${tt('Freshly made to order', 'طازج عند الطلب')} · ${esc(restaurantNote)}</p>
      <ul class="cart-list">${cart.items.map(itemRow).join('')}</ul>
      <div class="cart-summary">
        <div><span>${tt('Subtotal', 'المجموع الفرعي')}</span><strong>${money(subtotal)}</strong></div>
        ${freeOver ? `<p class="cart-delivery-progress ${remainingForFree ? '' : 'is-unlocked'}">${icon(remainingForFree ? 'bike' : 'checkCircle', 14)} ${remainingForFree ? tt(`Add ${money(remainingForFree)} for free delivery`, `أضف ${money(remainingForFree)} للحصول على توصيل مجاني`) : tt('Free delivery unlocked', 'حصلت على توصيل مجاني')}</p>` : ''}
        ${offers.length ? `
          <div class="cart-offers">
            <p class="cart-offers__title">${icon('tag', 13)} ${tt('Website offers', 'عروض الموقع')}</p>
            ${offers.slice(0, 2).map((offer) => {
              const eligible = subtotal >= offer.minOrder;
              const estimate = eligible
                ? (offer.type === 'percent' ? Math.round(subtotal * (Math.min(100, offer.value) / 100) * 100) / 100 : Math.min(offer.value, subtotal))
                : 0;
              return `<div class="cart-offer"><span><strong>${esc(offer.code)}</strong> · ${esc(pickText(offer, 'title') || pickText(offer, 'description'))}</span><small>${eligible ? `−${money(estimate)}` : tt(`Min ${money(offer.minOrder)}`, `الحد الأدنى ${money(offer.minOrder)}`)}</small></div>`;
            }).join('')}
          </div>
        ` : ''}
        <p>${tt('Delivery fee, discounts and taxes are calculated at checkout.', 'رسوم التوصيل والخصومات والضرائب تُحسب عند إتمام الطلب.')}</p>
        <a href="#/checkout" class="btn btn--primary btn--block" data-cart-close>
          ${tt('Continue to checkout', 'إتمام الطلب')} ${icon('arrowRight', 17)}
        </a>
        <a href="#/menu" class="link-btn link-btn--muted" data-cart-close>${tt('Keep browsing', 'تابع التصفح')}</a>
      </div>
    </div>
  `;
}

export function openCartDrawer() {
  if (panelOpen) return;
  panelOpen = true;
  let detach = null;
  const panel = openPanel({
    title: tt('Your cart', 'سلتك'),
    iconName: 'bag',
    body: drawerBody(),
    onMount(overlay, close) {
      const bodyEl = overlay.querySelector('.panel__body');
      const render = () => {
        bodyEl.innerHTML = drawerBody();
      };
      const onChange = () => render();
      document.addEventListener('cart:change', onChange);
      detach = () => document.removeEventListener('cart:change', onChange);
      bodyEl.addEventListener('click', (event) => {
        const action = event.target.closest('[data-cart-action]');
        if (action) {
          const { cartAction, key } = action.dataset;
          if (cartAction === 'inc') updateCartQty(key, 1);
          if (cartAction === 'dec') updateCartQty(key, -1);
          if (cartAction === 'remove') {
            removeCartItem(key);
            toast(tt('Item removed from cart', 'تمت إزالة الصنف من السلة'), { type: 'info' });
          }
          return;
        }
        if (event.target.closest('[data-cart-close]')) {
          close();
        }
      });
    },
    onClose() {
      panelOpen = false;
      detach?.();
    },
  });
  return panel;
}
