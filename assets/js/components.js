import { icon } from './icons.js';
import { openModal, toast } from './ui.js';
import { getProduct } from './store.js';
import { addToCart } from './cart.js';
import { esc, money, sum } from './utils.js';

export function productCard(product, { compact = false } = {}) {
  const optionsCount = product.options?.length || 0;
  return `
    <article class="product-card ${compact ? 'product-card--compact' : ''} ${!product.available ? 'product-card--unavailable' : ''}" data-product-id="${esc(product.id)}">
      <div class="product-card__art tint--${esc(product.categoryId)}">
        <button type="button" class="product-card__image-btn" data-open-product="${esc(product.id)}" aria-label="View ${esc(product.name)}">
          <img src="${esc(product.image || `assets/img/food/${product.art}.svg`)}" alt="${esc(product.name)}" loading="lazy">
        </button>
        <div class="product-card__badges">
          ${product.bestSeller ? `<span class="badge badge--brick badge--tiny">${icon('flame', 12)} Best seller</span>` : ''}
          ${product.featured && !product.bestSeller ? `<span class="badge badge--gold badge--tiny">${icon('star', 12)} House pick</span>` : ''}
        </div>
        ${!product.available ? `<span class="product-card__soldout">Sold out today</span>` : ''}
        <button type="button" class="product-card__quick" data-add-product="${esc(product.id)}" aria-label="Add ${esc(product.name)} to cart" ${!product.available ? 'disabled' : ''}>
          ${icon('plus', 18)}
        </button>
      </div>
      <div class="product-card__body">
        <div class="product-card__title">
          <h3>${esc(product.name)}</h3>
          <span class="price">${money(product.price)}</span>
        </div>
        <p>${esc(product.description)}</p>
        <div class="product-card__foot">
          <span class="product-card__meta">${optionsCount ? 'Customizable' : 'Ready to add'}</span>
          <button type="button" class="product-card__cta" data-add-product="${esc(product.id)}" ${!product.available ? 'disabled' : ''}>
            ${optionsCount ? 'Customize' : 'Add'} ${icon('arrowRight', 14)}
          </button>
        </div>
      </div>
    </article>
  `;
}

function optionInput(group, choice, selected) {
  const type = group.type === 'single' ? 'radio' : 'checkbox';
  return `
    <label class="opt-chip ${selected ? 'is-selected' : ''}">
      <input type="${type}" name="opt-${group.id}" value="${esc(choice.id)}" data-opt-group="${esc(group.id)}" ${selected ? 'checked' : ''}>
      <span class="opt-chip__check">${icon('check', 12)}</span>
      <span class="opt-chip__name">${esc(choice.name)}</span>
      ${choice.price ? `<span class="opt-chip__price">+${money(choice.price)}</span>` : ''}
    </label>
  `;
}

export function openProductModal(productInput, onAdd = addToCart) {
  const product = typeof productInput === 'string' ? getProduct(productInput) : productInput;
  if (!product) return;
  const selected = new Map();
  for (const group of product.options || []) {
    if (group.type === 'single' && group.required) selected.set(group.id, new Set([group.choices[0]?.id]));
    else selected.set(group.id, new Set());
  }
  let qty = 1;
  let notes = '';

  const selectionList = () => {
    const options = [];
    for (const group of product.options || []) {
      const chosen = selected.get(group.id) || new Set();
      for (const choice of group.choices) {
        if (chosen.has(choice.id)) {
          options.push({
            groupId: group.id,
            groupName: group.name,
            choiceId: choice.id,
            choiceName: choice.name,
            price: choice.price,
          });
        }
      }
    }
    return options;
  };

  const unitPrice = () => product.price + sum(selectionList(), (o) => o.price);

  const optionsHtml = (product.options || []).map((group) => `
    <section class="customizer__group" data-group="${esc(group.id)}">
      <div class="customizer__group-head">
        <div>
          <h4>${esc(group.name)}</h4>
          <span>${group.type === 'single' ? (group.required ? 'Choose one' : 'Optional') : group.max ? `Choose up to ${group.max}` : 'Choose any'}</span>
        </div>
        ${group.type === 'single' && group.required ? '<span class="badge badge--soft badge--amber">Required</span>' : ''}
      </div>
      <div class="opt-grid">
        ${group.choices.map((choice) => optionInput(group, choice, selected.get(group.id)?.has(choice.id))).join('')}
      </div>
    </section>
  `).join('');

  const { close } = openModal({
    title: product.name,
    subtitle: money(product.price),
    size: 'lg',
    body: `
      <div class="customizer" data-product="${esc(product.id)}">
        <div class="customizer__visual tint--${esc(product.categoryId)}">
          <img src="${esc(product.image || `assets/img/food/${product.art}.svg`)}" alt="${esc(product.name)}">
          <div class="customizer__visual-copy">
            <p>${esc(product.description)}</p>
            <div class="customizer__tags">
              <span>${icon('clock', 13)} Made to order</span>
              <span>${icon('flame', 13)} Fresh off the grill</span>
            </div>
          </div>
        </div>
        <div class="customizer__form">
          ${optionsHtml}
          <section class="customizer__group">
            <div class="customizer__group-head">
              <div>
                <h4>Kitchen note</h4>
                <span>Anything we should know?</span>
              </div>
            </div>
            <input type="text" class="input" data-note-input maxlength="120" placeholder="e.g. no spicy sauce, extra napkins">
          </section>
          <section class="customizer__group customizer__group--row">
            <div>
              <h4>Quantity</h4>
              <span>How hungry are you?</span>
            </div>
            <div class="stepper" data-qty-stepper>
              <button type="button" data-qty="-1" aria-label="Decrease quantity">${icon('minus', 16)}</button>
              <span data-qty-value>1</span>
              <button type="button" data-qty="1" aria-label="Increase quantity">${icon('plus', 16)}</button>
            </div>
          </section>
        </div>
        <div class="customizer__bar">
          <div class="customizer__bar-total">
            <span>Total</span>
            <strong data-customizer-total>${money(product.price)}</strong>
          </div>
          <button type="button" class="btn btn--primary customizer__add" data-customizer-add ${!product.available ? 'disabled' : ''}>
            ${product.available ? `Add to ${onAdd === addToCart ? 'cart' : 'order'}` : 'Unavailable'} ${icon('bag', 17)}
          </button>
        </div>
      </div>
    `,
    onMount(overlay, closeModal) {
      const body = overlay.querySelector('.customizer');
      const totalEl = body.querySelector('[data-customizer-total]');
      const qtyEl = body.querySelector('[data-qty-value]');
      const refresh = () => {
        totalEl.textContent = money(unitPrice() * qty);
        qtyEl.textContent = qty;
      };
      body.addEventListener('click', (event) => {
        const qtyBtn = event.target.closest('[data-qty]');
        if (qtyBtn) {
          qty = Math.max(1, Math.min(20, qty + Number(qtyBtn.dataset.qty)));
          refresh();
          return;
        }
        if (event.target.closest('[data-customizer-add]')) {
          const options = selectionList();
          const result = onAdd({ product, selectedOptions: options, qty, notes: String(notes).trim() });
          if (result === false) return;
          closeModal();
        }
      });
      body.addEventListener('change', (event) => {
        const input = event.target.closest('[data-opt-group]');
        if (!input) return;
        const groupId = input.dataset.optGroup;
        const group = product.options.find((g) => g.id === groupId);
        if (!group) return;
        if (!selected.has(groupId)) selected.set(groupId, new Set());
        const set = selected.get(groupId);
        if (group.type === 'single') {
          set.clear();
          set.add(input.value);
        } else if (input.checked) {
          if (group.max && set.size >= group.max) {
            input.checked = false;
            toast(`You can choose up to ${group.max} in ${group.name}.`, { type: 'info' });
            return;
          }
          set.add(input.value);
        } else {
          set.delete(input.value);
        }
        body.querySelectorAll(`[data-opt-group="${groupId}"]`).forEach((el) => {
          el.closest('.opt-chip')?.classList.toggle('is-selected', el.checked);
        });
        refresh();
      });
      body.querySelector('[data-note-input]')?.addEventListener('input', (event) => {
        notes = event.target.value;
      });
    },
  });
  return { close };
}

export function wireProductEvents(root, { onAdd = addToCart } = {}) {
  root.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-add-product], [data-open-product]');
    if (!trigger) return;
    if (trigger.disabled) return;
    event.preventDefault();
    const id = trigger.dataset.addProduct || trigger.dataset.openProduct;
    const product = getProduct(id);
    if (!product) return;
    if (!product.available) {
      toast(`${product.name} is sold out today.`, { type: 'info' });
      return;
    }
    if (trigger.hasAttribute('data-open-product')) {
      openProductModal(product, onAdd);
      return;
    }
    if (product.options?.length) {
      openProductModal(product, onAdd);
    } else {
      onAdd({ product, selectedOptions: [], qty: 1, notes: '' });
    }
  });
}

export function starRating(value = 5) {
  return `<span class="stars">${Array.from({ length: 5 }).map((_, i) => `<span class="${i < value ? 'is-filled' : ''}">${icon('star', 13)}</span>`).join('')}</span>`;
}
