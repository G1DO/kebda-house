import { icon } from './icons.js';
import { openModal, toast } from './ui.js';
import { getProduct } from './store.js';
import { addToCart } from './cart.js';
import { esc, money, sum } from './utils.js';
import { pickText, tt } from './i18n.js';

export function productCard(product, { compact = false } = {}) {
  const optionsCount = product.options?.length || 0;
  const name = pickText(product, 'name');
  return `
    <article class="product-card ${compact ? 'product-card--compact' : ''} ${!product.available ? 'product-card--unavailable' : ''}" data-product-id="${esc(product.id)}">
      <div class="product-card__art tint--${esc(product.categoryId)}">
        <button type="button" class="product-card__image-btn" data-open-product="${esc(product.id)}" aria-label="${tt('View', 'عرض')} ${esc(name)}">
          <img src="${esc(product.image || `assets/img/food/${product.art}.svg`)}" alt="${esc(name)}" loading="lazy">
        </button>
        <div class="product-card__badges">
          ${product.bestSeller ? `<span class="badge badge--brick badge--tiny">${icon('flame', 12)} ${tt('Best seller', 'الأكثر طلبًا')}</span>` : ''}
          ${product.featured && !product.bestSeller ? `<span class="badge badge--gold badge--tiny">${icon('star', 12)} ${tt('House pick', 'اختيار البيت')}</span>` : ''}
        </div>
        ${!product.available ? `<span class="product-card__soldout">${tt('Sold out today', 'نفد اليوم')}</span>` : ''}
        <button type="button" class="product-card__quick" data-add-product="${esc(product.id)}" aria-label="${tt('Add', 'أضف')} ${esc(name)} ${tt('to cart', 'إلى السلة')}" ${!product.available ? 'disabled' : ''}>
          ${icon('plus', 18)}
        </button>
      </div>
      <div class="product-card__body">
        <div class="product-card__title">
          <h3>${esc(name)}</h3>
          <span class="price">${money(product.price)}</span>
        </div>
        <p>${esc(pickText(product, 'description'))}</p>
        <div class="product-card__foot">
          <span class="product-card__meta">${optionsCount ? tt('Customizable', 'قابل للتخصيص') : tt('Ready to add', 'جاهز للإضافة')}</span>
          <button type="button" class="product-card__cta" data-add-product="${esc(product.id)}" ${!product.available ? 'disabled' : ''}>
            ${optionsCount ? tt('Customize', 'خصّص') : tt('Add', 'أضف')} ${icon('arrowRight', 14)}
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
      <span class="opt-chip__name">${esc(pickText(choice, 'name'))}</span>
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
            groupNameAr: group.nameAr,
            choiceId: choice.id,
            choiceName: choice.name,
            choiceNameAr: choice.nameAr,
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
          <h4>${esc(pickText(group, 'name'))}</h4>
          <span>${group.type === 'single' ? (group.required ? tt('Choose one', 'اختر واحدًا') : tt('Optional', 'اختياري')) : group.max ? tt(`Choose up to ${group.max}`, `اختر حتى ${group.max}`) : tt('Choose any', 'اختر ما تشاء')}</span>
        </div>
        ${group.type === 'single' && group.required ? `<span class="badge badge--soft badge--amber">${tt('Required', 'مطلوب')}</span>` : ''}
      </div>
      <div class="opt-grid">
        ${group.choices.map((choice) => optionInput(group, choice, selected.get(group.id)?.has(choice.id))).join('')}
      </div>
    </section>
  `).join('');

  const { close } = openModal({
    title: pickText(product, 'name'),
    subtitle: money(product.price),
    size: 'lg',
    body: `
      <div class="customizer" data-product="${esc(product.id)}">
        <div class="customizer__visual tint--${esc(product.categoryId)}">
          <img src="${esc(product.image || `assets/img/food/${product.art}.svg`)}" alt="${esc(pickText(product, 'name'))}">
          <div class="customizer__visual-copy">
            <p>${esc(pickText(product, 'description'))}</p>
            <div class="customizer__tags">
              <span>${icon('clock', 13)} ${tt('Made to order', 'يُحضر عند الطلب')}</span>
              <span>${icon('flame', 13)} ${tt('Fresh off the grill', 'طازج من الشواية')}</span>
            </div>
          </div>
        </div>
        <div class="customizer__form">
          ${optionsHtml}
          <section class="customizer__group">
            <div class="customizer__group-head">
              <div>
                <h4>${tt('Kitchen note', 'ملاحظة للمطبخ')}</h4>
                <span>${tt('Anything we should know?', 'في حاجة نحتاج نعرفها؟')}</span>
              </div>
            </div>
            <input type="text" class="input" data-note-input maxlength="120" placeholder="${tt('e.g. no spicy sauce, extra napkins', 'مثال: بدون شطة، مناديل زيادة')}">
          </section>
          <section class="customizer__group customizer__group--row">
            <div>
              <h4>${tt('Quantity', 'الكمية')}</h4>
              <span>${tt('How hungry are you?', 'أنت جعان قد إيه؟')}</span>
            </div>
            <div class="stepper" data-qty-stepper>
              <button type="button" data-qty="-1" aria-label="${tt('Decrease quantity', 'تقليل الكمية')}">${icon('minus', 16)}</button>
              <span data-qty-value>1</span>
              <button type="button" data-qty="1" aria-label="${tt('Increase quantity', 'زيادة الكمية')}">${icon('plus', 16)}</button>
            </div>
          </section>
        </div>
        <div class="customizer__bar">
          <div class="customizer__bar-total">
            <span>${tt('Total', 'الإجمالي')}</span>
            <strong data-customizer-total>${money(product.price)}</strong>
          </div>
          <button type="button" class="btn btn--primary customizer__add" data-customizer-add ${!product.available ? 'disabled' : ''}>
            ${product.available ? tt(`Add to ${onAdd === addToCart ? 'cart' : 'order'}`, onAdd === addToCart ? 'أضف للسلة' : 'أضف للطلب') : tt('Unavailable', 'غير متاح')} ${icon('bag', 17)}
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
            toast(tt(`You can choose up to ${group.max} in ${pickText(group, 'name')}.`, `يمكنك اختيار حتى ${group.max} من ${pickText(group, 'name')}.`), { type: 'info' });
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
      toast(tt(`${product.name} is sold out today.`, `${pickText(product, 'name')} نفد اليوم.`), { type: 'info' });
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
