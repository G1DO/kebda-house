import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getProducts, getState, saveProduct, saveCategory, toggleProduct, toggleCategory, moveCategory, currentStaff, subscribe,
} from '../../store.js';
import { ART, CATEGORY_ART, can } from '../../data.js';
import { esc, money, num, uid } from '../../utils.js';
import { openModal, toast, confirmDialog, emptyState } from '../../ui.js';

const ART_LABELS = {
  kebda: 'Kebda sandwich',
  sausage: 'Sausage sandwich',
  hawawshi: 'Hawawshi',
  platter: 'Platter',
  fries: 'Fries',
  drink: 'Drink',
};

export function renderAdminMenu(root) {
  const staff = currentStaff();
  const role = staff?.role || 'owner';
  const filters = { search: '', cat: 'all', archived: false };

  root.innerHTML = adminShell({
    active: 'menu',
    title: 'Menu & categories',
    subtitle: 'The single source for website and POS',
    actions: `<button type="button" class="btn btn--primary btn--sm" data-add-product>${icon('plus', 15)} Add product</button>`,
    content: `
      <section class="card category-admin">
        <div class="card__head">
          <div><h2>Categories</h2><p>Reorder, rename or hide sections on the customer website.</p></div>
          <button type="button" class="btn btn--ghost btn--sm" data-add-category>${icon('plus', 14)} Add category</button>
        </div>
        <div class="category-admin__strip" data-category-strip></div>
      </section>
      <section class="card card--flush">
        <div class="menu-admin-toolbar">
          <div class="menu-admin-toolbar__left">
            <label class="search-field search-field--sm">
              ${icon('search', 16)}
              <input type="search" placeholder="Search products…" data-product-search>
            </label>
            <label class="filter-select">
              <span>Category</span>
              <select class="input input--sm" data-cat-filter><option value="all">All categories</option></select>
            </label>
            <label class="check-toggle"><input type="checkbox" data-show-archived><span>Show archived</span></label>
          </div>
          <span class="muted small" data-product-count></span>
        </div>
        <div class="table-wrap">
          <table class="table table--menu">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Customization</th><th>Available</th><th>Featured</th><th></th></tr></thead>
            <tbody data-product-body></tbody>
          </table>
        </div>
        <div data-product-empty></div>
      </section>
    `,
  });

  const strip = root.querySelector('[data-category-strip]');
  const body = root.querySelector('[data-product-body]');
  const empty = root.querySelector('[data-product-empty]');
  const countEl = root.querySelector('[data-product-count]');
  const catFilter = root.querySelector('[data-cat-filter]');
  const searchInput = root.querySelector('[data-product-search]');
  const archivedInput = root.querySelector('[data-show-archived]');

  const categoryName = (id) => getState().categories.find((c) => c.id === id)?.name || '—';

  function paintCategories() {
    const categories = [...getState().categories].sort((a, b) => a.sort - b.sort);
    const products = getProducts({ includeArchived: true });
    strip.innerHTML = categories.map((cat, index) => {
      const count = products.filter((p) => p.categoryId === cat.id && !p.archived).length;
      return `
        <div class="cat-admin-card ${cat.visible ? '' : 'is-hidden'}">
          <span class="cat-admin-card__emoji"><img src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""></span>
          <div class="cat-admin-card__copy">
            <strong>${esc(cat.name)}</strong>
            <span>${count} ${count === 1 ? 'product' : 'products'}</span>
          </div>
          <div class="cat-admin-card__actions">
            <button type="button" class="icon-btn icon-btn--sm" data-cat-move="up" data-id="${esc(cat.id)}" title="Move up" ${index === 0 ? 'disabled' : ''}>${icon('chevronLeft', 14)}</button>
            <button type="button" class="icon-btn icon-btn--sm" data-cat-move="down" data-id="${esc(cat.id)}" title="Move down" ${index === categories.length - 1 ? 'disabled' : ''}>${icon('chevronRight', 14)}</button>
            <button type="button" class="icon-btn icon-btn--sm ${cat.visible ? '' : 'is-off'}" data-cat-toggle data-id="${esc(cat.id)}" title="${cat.visible ? 'Hide from website' : 'Show on website'}">${icon('eye', 14)}</button>
            <button type="button" class="icon-btn icon-btn--sm" data-cat-edit data-id="${esc(cat.id)}" title="Edit category">${icon('edit', 14)}</button>
          </div>
        </div>
      `;
    }).join('') + `
      <button type="button" class="cat-admin-add" data-add-category>${icon('plus', 18)}<span>New category</span></button>
    `;
    const options = categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    catFilter.innerHTML = `<option value="all">All categories</option>${options}`;
    catFilter.value = filters.cat;
  }

  function paintProducts() {
    const products = getProducts({ includeArchived: true }).filter((p) => {
      if (!filters.archived && p.archived) return false;
      if (filters.cat !== 'all' && p.categoryId !== filters.cat) return false;
      if (filters.search) {
        const haystack = `${p.name} ${p.description} ${categoryName(p.categoryId)}`.toLowerCase();
        if (!haystack.includes(filters.search.toLowerCase())) return false;
      }
      return true;
    });
    const sorted = products.sort((a, b) => {
      const catA = getState().categories.find((c) => c.id === a.categoryId)?.sort || 0;
      const catB = getState().categories.find((c) => c.id === b.categoryId)?.sort || 0;
      return catA - catB || a.name.localeCompare(b.name);
    });
    countEl.textContent = `${sorted.length} products`;
    body.innerHTML = sorted.map((product) => `
      <tr class="menu-row ${product.archived ? 'is-archived' : ''} ${!product.available ? 'is-unavailable' : ''}">
        <td>
          <div class="menu-product">
            <span class="menu-product__art tint--${esc(product.categoryId)}"><img src="${esc(product.image || `assets/img/food/${esc(product.art || 'kebda')}.svg`)}" alt=""></span>
            <div><strong>${esc(product.name)}</strong><small>${esc(product.description).slice(0, 76)}${product.description.length > 76 ? '…' : ''}</small>${product.archived ? '<span class="badge badge--soft badge--slate badge--tiny">Archived</span>' : ''}</div>
          </div>
        </td>
        <td>${esc(categoryName(product.categoryId))}</td>
        <td><strong>${money(product.price)}</strong></td>
        <td><span class="muted small">${product.options?.length ? `${product.options.length} group${product.options.length === 1 ? '' : 's'}` : '—'}</span></td>
        <td>
          <label class="switch" title="${product.available ? 'Mark unavailable' : 'Mark available'}">
            <input type="checkbox" data-toggle-field="available" data-id="${esc(product.id)}" ${product.available ? 'checked' : ''}>
            <span class="switch__track"><span class="switch__thumb"></span></span>
          </label>
        </td>
        <td>
          <button type="button" class="icon-btn star-btn ${product.featured ? 'is-on' : ''}" data-toggle-field="featured" data-id="${esc(product.id)}" title="Toggle featured">
            ${icon('star', 16)}
          </button>
        </td>
        <td>
          <div class="row-actions">
            <button type="button" class="icon-btn icon-btn--sm" data-edit-product data-id="${esc(product.id)}" title="Edit product">${icon('edit', 15)}</button>
            ${product.archived
              ? `<button type="button" class="icon-btn icon-btn--sm" data-restore-product data-id="${esc(product.id)}" title="Restore">${icon('refresh', 15)}</button>`
              : `<button type="button" class="icon-btn icon-btn--sm danger-hover" data-archive-product data-id="${esc(product.id)}" title="Archive">${icon('archive', 15)}</button>`}
          </div>
        </td>
      </tr>
    `).join('');
    if (!sorted.length) {
      empty.innerHTML = emptyState({
        iconName: 'book',
        title: 'No products found',
        text: 'Try another search, or add a new dish to the menu.',
        action: '<button type="button" class="btn btn--primary" data-add-product>Add a product</button>',
      });
    } else {
      empty.innerHTML = '';
    }
  }

  paintCategories();
  paintProducts();

  const clickHandler = (event) => {
    if (event.target.closest('[data-add-product]')) {
      openProductEditor();
      return;
    }
    if (event.target.closest('[data-add-category]')) {
      openCategoryEditor();
      return;
    }
    const editCat = event.target.closest('[data-cat-edit]');
    if (editCat) {
      openCategoryEditor(editCat.dataset.id);
      return;
    }
    const toggleCat = event.target.closest('[data-cat-toggle]');
    if (toggleCat) {
      toggleCategory(toggleCat.dataset.id);
      paintCategories();
      return;
    }
    const move = event.target.closest('[data-cat-move]');
    if (move) {
      moveCategory(move.dataset.id, move.dataset.catMove);
      paintCategories();
      return;
    }
    const editProduct = event.target.closest('[data-edit-product]');
    if (editProduct) {
      openProductEditor(editProduct.dataset.id);
      return;
    }
    const toggle = event.target.closest('[data-toggle-field]');
    if (toggle) {
      if (toggle.tagName === 'INPUT') return;
      const result = toggleProduct(toggle.dataset.id, toggle.dataset.toggleField);
      if (result.ok) {
        paintProducts();
        toast('Menu updated.', { type: 'success' });
      }
      return;
    }
    const archive = event.target.closest('[data-archive-product]');
    if (archive) {
      confirmDialog({
        title: 'Archive this product?',
        message: 'It disappears from the website and POS, but old orders and reports keep their snapshot.',
        confirmLabel: 'Archive product',
        danger: true,
      }).then((ok) => {
        if (!ok) return;
        toggleProduct(archive.dataset.id, 'archived');
        paintProducts();
        paintCategories();
        toast('Product archived. You can restore it any time.', { type: 'info' });
      });
      return;
    }
    const restore = event.target.closest('[data-restore-product]');
    if (restore) {
      toggleProduct(restore.dataset.id, 'archived');
      paintProducts();
      paintCategories();
      toast('Product restored to the menu.', { type: 'success' });
    }
  };

  const changeHandler = (event) => {
    const toggle = event.target.closest('[data-toggle-field]');
    if (toggle && toggle.tagName === 'INPUT') {
      toggleProduct(toggle.dataset.id, toggle.dataset.toggleField);
      paintProducts();
      toast(toggle.checked ? 'Product available.' : 'Product marked unavailable.', { type: 'success' });
      return;
    }
    if (event.target.matches('[data-show-archived]')) {
      filters.archived = event.target.checked;
      paintProducts();
    }
  };

  root.addEventListener('click', clickHandler);
  root.addEventListener('change', changeHandler);
  catFilter.addEventListener('change', () => {
    filters.cat = catFilter.value;
    paintProducts();
  });
  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    filters.search = searchInput.value;
    searchTimer = setTimeout(paintProducts, 120);
  });

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'menu.updated', 'demo.reset', 'settings.updated'].includes(meta.type)) {
      paintCategories();
      paintProducts();
    }
  });

  function openCategoryEditor(categoryId) {
    const cat = categoryId ? getState().categories.find((c) => c.id === categoryId) : null;
    openModal({
      title: cat ? 'Edit category' : 'New category',
      subtitle: 'Categories organise the website menu and the POS buttons.',
      size: 'sm',
      iconName: 'book',
      body: `
        <form class="stack-form" data-category-form>
          <div class="field-row">
            <label class="field field--emoji">
              <span>Emoji</span>
              <input class="input" name="emoji" value="${esc(cat?.emoji || '🍽️')}" maxlength="4">
            </label>
            <label class="field">
              <span>Category name</span>
              <input class="input" name="name" value="${esc(cat?.name || '')}" placeholder="e.g. Desserts" required>
            </label>
          </div>
          <label class="field">
            <span>Short description</span>
            <input class="input" name="description" value="${esc(cat?.description || '')}" placeholder="Shown under the category tile">
          </label>
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>Cancel</button>
            <button type="submit" class="btn btn--primary">${cat ? 'Save category' : 'Create category'}</button>
          </div>
        </form>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        overlay.querySelector('[data-category-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(event.target);
          if (!String(data.get('name')).trim()) {
            toast('Give the category a name.', { type: 'error' });
            return;
          }
          saveCategory({
            id: cat?.id,
            name: String(data.get('name')).trim(),
            emoji: String(data.get('emoji')).trim() || '🍽️',
            description: String(data.get('description')).trim(),
          });
          toast(cat ? 'Category updated.' : 'Category created.', { type: 'success' });
          closeModal();
          paintCategories();
          paintProducts();
        });
      },
    });
  }

  function openProductEditor(productId) {
    const product = productId ? getProducts({ includeArchived: true }).find((p) => p.id === productId) : null;
    const categories = [...getState().categories].sort((a, b) => a.sort - b.sort);
    const optionGroups = product?.options?.length
      ? JSON.parse(JSON.stringify(product.options))
      : [];
    openModal({
      title: product ? 'Edit product' : 'New product',
      subtitle: product ? product.name : 'Add a dish to the shared menu.',
      size: 'lg',
      iconName: 'utensils',
      body: `
        <form class="product-form" data-product-form>
          <div class="product-form__grid">
            <div class="product-form__main">
              <div class="field-row">
                <label class="field">
                  <span>Product name</span>
                  <input class="input" name="name" value="${esc(product?.name || '')}" required>
                </label>
                <label class="field">
                  <span>Category</span>
                  <select class="input" name="categoryId">
                    ${categories.map((c) => `<option value="${esc(c.id)}" ${product?.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                  </select>
                </label>
              </div>
              <label class="field">
                <span>Description</span>
                <textarea class="input" name="description" rows="2" maxlength="180">${esc(product?.description || '')}</textarea>
              </label>
              <div class="field-row">
                <label class="field">
                  <span>Price (EGP)</span>
                  <input class="input" type="number" name="price" min="0" step="0.5" value="${product?.price ?? 50}" required>
                </label>
                <label class="field">
                  <span>Illustration</span>
                  <select class="input" name="art">
                    ${Object.keys(ART).map((art) => `<option value="${art}" ${product?.art === art ? 'selected' : ''}>${ART_LABELS[art]}</option>`).join('')}
                  </select>
                </label>
              </div>
              <label class="field">
                <span>Product photo URL <small>(optional — overrides the illustration)</small></span>
                <input class="input" name="photoUrl" value="${esc(product?.photoUrl || '')}" placeholder="https://…/your-dish.jpg">
              </label>
              <div class="toggle-grid">
                <label class="check-toggle"><input type="checkbox" name="available" ${product?.available !== false ? 'checked' : ''}><span>Available now</span></label>
                <label class="check-toggle"><input type="checkbox" name="featured" ${product?.featured ? 'checked' : ''}><span>Featured on home</span></label>
                <label class="check-toggle"><input type="checkbox" name="bestSeller" ${product?.bestSeller ? 'checked' : ''}><span>Best seller badge</span></label>
              </div>
            </div>
            <div class="product-form__preview tint--${esc(product?.categoryId || 'kebda')}">
              <img src="assets/img/food/${esc(product?.art || 'kebda')}.svg" alt="Product preview" data-art-preview>
              <span>Illustration preview</span>
            </div>
          </div>

          <div class="options-editor">
            <div class="options-editor__head">
              <div><h4>Customization</h4><p>Sizes, extras and modifiers shown to customers and POS.</p></div>
              <button type="button" class="btn btn--ghost btn--sm" data-add-option-group>${icon('plus', 14)} Add option group</button>
            </div>
            <div class="options-editor__list" data-options-list></div>
          </div>

          <div class="modal-actions modal-actions--sticky">
            <button type="button" class="btn btn--ghost" data-close>Cancel</button>
            <button type="submit" class="btn btn--primary">${product ? 'Save changes' : 'Create product'}</button>
          </div>
        </form>
      `,
      onMount(overlay, closeModal) {
        const list = overlay.querySelector('[data-options-list]');
        const preview = overlay.querySelector('[data-art-preview]');
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        overlay.querySelector('[name="art"]').addEventListener('change', (event) => {
          preview.src = `assets/img/food/${event.target.value}.svg`;
        });

        const groupHtml = (group, index) => `
          <div class="option-editor" data-option-group data-group-id="${esc(group.id || uid('opt'))}">
            <div class="option-editor__head">
              <span class="option-editor__num">${String(index + 1).padStart(2, '0')}</span>
              <input class="input input--sm" data-group-name placeholder="Group name (e.g. Size)" value="${esc(group.name || '')}">
              <select class="input input--sm" data-group-type>
                <option value="single" ${group.type !== 'multi' ? 'selected' : ''}>Choose one</option>
                <option value="multi" ${group.type === 'multi' ? 'selected' : ''}>Choose many</option>
              </select>
              <label class="check-toggle check-toggle--sm"><input type="checkbox" data-group-required ${group.required !== false ? 'checked' : ''}><span>Required</span></label>
              <input class="input input--xs" type="number" min="1" max="6" data-group-max placeholder="Max" value="${group.max || ''}" title="Maximum selections (optional)">
              <button type="button" class="icon-btn icon-btn--sm danger-hover" data-remove-group title="Remove group">${icon('trash', 14)}</button>
            </div>
            <div class="option-editor__choices" data-choices>
              ${(group.choices || []).map((choice) => `
                <div class="option-choice" data-choice-row data-choice-id="${esc(choice.id || uid('choice'))}">
                  <input class="input input--sm" data-choice-name placeholder="Choice name" value="${esc(choice.name || '')}">
                  <input class="input input--xs" type="number" min="0" step="0.5" data-choice-price placeholder="+ EGP" value="${Number(choice.price) || 0}">
                  <button type="button" class="icon-btn icon-btn--sm danger-hover" data-remove-choice title="Remove choice">${icon('x', 13)}</button>
                </div>
              `).join('')}
            </div>
            <button type="button" class="link-btn link-btn--muted" data-add-choice>${icon('plus', 13)} Add choice</button>
          </div>
        `;

        const newGroup = {
          name: '',
          type: 'single',
          required: true,
          choices: [
            { name: 'Regular', price: 0 },
            { name: 'Large', price: 25 },
          ],
        };

        const syncOptions = () => {
          [...list.querySelectorAll('[data-option-group]')].forEach((groupEl, groupIndex) => {
            if (!optionGroups[groupIndex]) return;
            optionGroups[groupIndex].name = groupEl.querySelector('[data-group-name]').value;
            optionGroups[groupIndex].type = groupEl.querySelector('[data-group-type]').value;
            optionGroups[groupIndex].required = groupEl.querySelector('[data-group-required]').checked;
            optionGroups[groupIndex].max = Number(groupEl.querySelector('[data-group-max]').value) || undefined;
            [...groupEl.querySelectorAll('[data-choice-row]')].forEach((choiceEl, choiceIndex) => {
              if (!optionGroups[groupIndex].choices[choiceIndex]) return;
              optionGroups[groupIndex].choices[choiceIndex].name = choiceEl.querySelector('[data-choice-name]').value;
              optionGroups[groupIndex].choices[choiceIndex].price = Number(choiceEl.querySelector('[data-choice-price]').value) || 0;
            });
          });
        };

        const paintOptions = () => {
          list.innerHTML = optionGroups.length
            ? optionGroups.map((group, i) => groupHtml(group, i)).join('')
            : '<p class="options-editor__empty">No options yet. A simple product can be added straight to the cart.</p>';
        };
        paintOptions();

        overlay.querySelector('[data-add-option-group]').addEventListener('click', () => {
          syncOptions();
          optionGroups.push({
            ...newGroup,
            id: uid('opt'),
            choices: newGroup.choices.map((choice) => ({ ...choice, id: uid('choice') })),
          });
          paintOptions();
        });

        list.addEventListener('click', (event) => {
          const removeGroup = event.target.closest('[data-remove-group]');
          if (removeGroup) {
            syncOptions();
            const el = removeGroup.closest('[data-option-group]');
            const index = [...list.querySelectorAll('[data-option-group]')].indexOf(el);
            optionGroups.splice(index, 1);
            paintOptions();
            return;
          }
          const removeChoice = event.target.closest('[data-remove-choice]');
          if (removeChoice) {
            syncOptions();
            const groupEl = removeChoice.closest('[data-option-group]');
            const groupIndex = [...list.querySelectorAll('[data-option-group]')].indexOf(groupEl);
            const choiceEl = removeChoice.closest('[data-choice-row]');
            const choiceIndex = [...groupEl.querySelectorAll('[data-choice-row]')].indexOf(choiceEl);
            optionGroups[groupIndex].choices.splice(choiceIndex, 1);
            paintOptions();
            return;
          }
          const addChoice = event.target.closest('[data-add-choice]');
          if (addChoice) {
            syncOptions();
            const groupEl = addChoice.closest('[data-option-group]');
            const groupIndex = [...list.querySelectorAll('[data-option-group]')].indexOf(groupEl);
            optionGroups[groupIndex].choices.push({ id: uid('choice'), name: '', price: 0 });
            paintOptions();
          }
        });

        overlay.querySelector('[data-product-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const form = event.target;
          const data = new FormData(form);
          const name = String(data.get('name') || '').trim();
          const price = Number(data.get('price'));
          if (!name) {
            toast('Enter a product name.', { type: 'error' });
            return;
          }
          if (!Number.isFinite(price) || price < 0) {
            toast('Enter a valid price.', { type: 'error' });
            return;
          }
          const groups = [...form.querySelectorAll('[data-option-group]')].map((groupEl) => {
            const groupName = groupEl.querySelector('[data-group-name]').value.trim();
            const choices = [...groupEl.querySelectorAll('[data-choice-row]')].map((choiceEl) => ({
              id: choiceEl.dataset.choiceId || uid('choice'),
              name: choiceEl.querySelector('[data-choice-name]').value.trim(),
              price: Number(choiceEl.querySelector('[data-choice-price]').value) || 0,
            })).filter((choice) => choice.name);
            return {
              id: groupEl.dataset.groupId || uid('opt'),
              name: groupName,
              type: groupEl.querySelector('[data-group-type]').value,
              required: groupEl.querySelector('[data-group-required]').checked,
              max: Number(groupEl.querySelector('[data-group-max]').value) || undefined,
              choices,
            };
          }).filter((group) => group.name && group.choices.length);
          const result = saveProduct({
            id: product?.id,
            name,
            description: String(data.get('description') || '').trim(),
            categoryId: String(data.get('categoryId')),
            price,
            art: String(data.get('art')),
            photoUrl: String(data.get('photoUrl') || '').trim(),
            available: data.get('available') === 'on',
            featured: data.get('featured') === 'on',
            bestSeller: data.get('bestSeller') === 'on',
            options: groups,
          });
          if (!result.ok) {
            toast(result.message, { type: 'error' });
            return;
          }
          toast(product ? 'Product updated.' : 'Product added to the menu.', { type: 'success' });
          closeModal();
          paintCategories();
          paintProducts();
        });
      },
    });
  }

  return () => {
    clearTimeout(searchTimer);
    unsubscribe();
    root.removeEventListener('click', clickHandler);
    root.removeEventListener('change', changeHandler);
  };
}
