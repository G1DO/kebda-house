import { icon } from './icons.js';
import { openPanel, toast, optionsSummary } from './ui.js';
import { getProducts } from './store.js';
import { esc, money, safeGet, safeSet, sum } from './utils.js';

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
  if (!product || !product.available || product.archived) {
    toast('This item is currently unavailable.', { type: 'error' });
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
      art: product.art,
      qty,
      unitPrice,
      lineTotal: Math.round(unitPrice * qty * 100) / 100,
      options: selectedOptions,
      notes: String(notes).trim(),
    });
  }
  write(cart);
  toast(`${product.name} added to cart`, { type: 'success' });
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
      return choice ? { ...option, choiceName: choice.name, price: choice.price } : option;
    });
    const unitPrice = product.price + sum(options, (o) => o.price);
    const lineTotal = Math.round(unitPrice * item.qty * 100) / 100;
    if (unitPrice !== item.unitPrice || lineTotal !== item.lineTotal || product.name !== item.name) {
      changed = true;
      return { ...item, name: product.name, art: product.art, unitPrice, lineTotal, options };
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
          <strong>${esc(item.name)}</strong>
          <span>${money(item.lineTotal)}</span>
        </div>
        ${item.options?.length ? `<p class="cart-item__opts">${optionsSummary(item.options)}</p>` : ''}
        ${item.notes ? `<p class="cart-item__opts">“${esc(item.notes)}”</p>` : ''}
        <div class="cart-item__bottom">
          <div class="stepper stepper--sm">
            <button type="button" data-cart-action="dec" data-key="${esc(item.key)}" aria-label="Decrease quantity">${icon('minus', 14)}</button>
            <span>${item.qty}</span>
            <button type="button" data-cart-action="inc" data-key="${esc(item.key)}" aria-label="Increase quantity">${icon('plus', 14)}</button>
          </div>
          <button type="button" class="link-btn link-btn--muted" data-cart-action="remove" data-key="${esc(item.key)}">Remove</button>
        </div>
      </div>
    </li>
  `;
}

function drawerBody() {
  const cart = read();
  const restaurantNote = 'Delivery fee is calculated at checkout based on your area.';
  if (!cart.items.length) {
    return `
      <div class="cart-empty">
        <span class="cart-empty__icon">${icon('bag', 30)}</span>
        <h3>Your cart is empty</h3>
        <p>Add some kebda, sausage or hawawshi to get started.</p>
        <a class="btn btn--primary" href="#/menu" data-cart-close>Browse the menu ${icon('arrowRight', 16)}</a>
      </div>
    `;
  }
  return `
    <div class="cart-drawer">
      <p class="cart-drawer__note">${icon('bike', 15)} Freshly made to order · ${esc(restaurantNote)}</p>
      <ul class="cart-list">${cart.items.map(itemRow).join('')}</ul>
      <div class="cart-summary">
        <div><span>Subtotal</span><strong>${money(cartSubtotal())}</strong></div>
        <p>Delivery fee, discounts and taxes are calculated at checkout.</p>
        <a href="#/checkout" class="btn btn--primary btn--block" data-cart-close>
          Continue to checkout ${icon('arrowRight', 17)}
        </a>
        <a href="#/menu" class="link-btn link-btn--muted" data-cart-close>Keep browsing</a>
      </div>
    </div>
  `;
}

export function openCartDrawer() {
  if (panelOpen) return;
  panelOpen = true;
  let detach = null;
  const panel = openPanel({
    title: 'Your cart',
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
            toast('Item removed from cart', { type: 'info' });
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
