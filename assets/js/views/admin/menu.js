import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getProducts, getState, saveProduct, saveCategory, toggleProduct, toggleCategory, toggleCategoryArchive, moveCategory, currentStaff, subscribe,
} from '../../store.js';
import { ART, CATEGORY_ART, can } from '../../data.js';
import { esc, money, num, uid } from '../../utils.js';
import { openModal, toast, confirmDialog, emptyState } from '../../ui.js';
import { tt, pickText } from '../../i18n.js';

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
    title: tt('Menu & categories', 'المنيو والأقسام'),
    subtitle: tt('The single source for website and POS', 'المصدر الواحد للموقع والكاشير'),
    actions: `<button type="button" class="btn btn--primary btn--sm" data-add-product>${icon('plus', 15)} ${tt('Add product', 'إضافة منتج')}</button>`,
    content: `
      <section class="card category-admin">
        <div class="card__head">
          <div><h2>${tt('Categories', 'الأقسام')}</h2><p>${tt('Reorder, rename, hide or archive sections. Archive removes a category from the website and POS.', 'أعد الترتيب أو غيّر الاسم أو أخفِ أو أرشف الأقسام. الأرشفة تزيل القسم من الموقع والكاشير.')}</p></div>
          <button type="button" class="btn btn--ghost btn--sm" data-add-category>${icon('plus', 14)} ${tt('Add category', 'إضافة قسم')}</button>
        </div>
        <div class="category-admin__strip" data-category-strip></div>
      </section>
      <section class="card card--flush">
        <div class="menu-admin-toolbar">
          <div class="menu-admin-toolbar__left">
            <label class="search-field search-field--sm">
              ${icon('search', 16)}
              <input type="search" placeholder="${tt('Search products…', 'ابحث في المنتجات…')}" data-product-search>
            </label>
            <label class="filter-select">
              <span>${tt('Category', 'القسم')}</span>
              <select class="input input--sm" data-cat-filter><option value="all">${tt('All categories', 'كل الأقسام')}</option></select>
            </label>
            <label class="check-toggle"><input type="checkbox" data-show-archived><span>${tt('Show archived', 'عرض المؤرشف')}</span></label>
          </div>
          <span class="muted small" data-product-count></span>
        </div>
        <div class="table-wrap">
          <table class="table table--menu">
            <thead><tr><th>${tt('Product', 'المنتج')}</th><th>${tt('Category', 'القسم')}</th><th>${tt('Price', 'السعر')}</th><th>${tt('Customization', 'التخصيص')}</th><th>${tt('Available', 'متاح')}</th><th>${tt('Featured', 'مميز')}</th><th></th></tr></thead>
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

  const categoryName = (id) => pickText(getState().categories.find((c) => c.id === id), 'name') || '—';

  function paintCategories() {
    const categories = [...getState().categories].sort((a, b) => a.sort - b.sort);
    const products = getProducts({ includeArchived: true });
    strip.innerHTML = categories.map((cat, index) => {
      const count = products.filter((p) => p.categoryId === cat.id && !p.archived).length;
      return `
        <div class="cat-admin-card ${cat.visible ? '' : 'is-hidden'} ${cat.archived ? 'is-archived' : ''}">
          <span class="cat-admin-card__emoji"><img src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""></span>
          <div class="cat-admin-card__copy">
            <strong>${esc(pickText(cat, 'name'))}</strong>
            <span>${tt(`${count} ${count === 1 ? 'product' : 'products'}`, `${count} منتج`)}${cat.archived ? ` · ${tt('Archived', 'مؤرشف')}` : ''}</span>
          </div>
          <div class="cat-admin-card__actions">
            <button type="button" class="icon-btn icon-btn--sm" data-cat-move="up" data-id="${esc(cat.id)}" title="${tt('Move up', 'لأعلى')}" ${index === 0 ? 'disabled' : ''}>${icon('chevronLeft', 14)}</button>
            <button type="button" class="icon-btn icon-btn--sm" data-cat-move="down" data-id="${esc(cat.id)}" title="${tt('Move down', 'لأسفل')}" ${index === categories.length - 1 ? 'disabled' : ''}>${icon('chevronRight', 14)}</button>
            <button type="button" class="icon-btn icon-btn--sm ${cat.visible ? '' : 'is-off'}" data-cat-toggle data-id="${esc(cat.id)}" title="${cat.visible ? tt('Hide from website', 'إخفاء من الموقع') : tt('Show on website', 'إظهار على الموقع')}">${icon('eye', 14)}</button>
            <button type="button" class="icon-btn icon-btn--sm" data-cat-edit data-id="${esc(cat.id)}" title="${tt('Edit category', 'تعديل القسم')}">${icon('edit', 14)}</button>
            <button type="button" class="icon-btn icon-btn--sm ${cat.archived ? '' : 'danger-hover'}" data-cat-archive data-id="${esc(cat.id)}" title="${cat.archived ? tt('Restore category', 'استعادة القسم') : tt('Archive category', 'أرشفة القسم')}">${icon(cat.archived ? 'refresh' : 'archive', 14)}</button>
          </div>
        </div>
      `;
    }).join('') + `
      <button type="button" class="cat-admin-add" data-add-category>${icon('plus', 18)}<span>${tt('New category', 'قسم جديد')}</span></button>
    `;
    const options = categories.map((c) => `<option value="${esc(c.id)}">${esc(pickText(c, 'name'))}</option>`).join('');
    catFilter.innerHTML = `<option value="all">${tt('All categories', 'كل الأقسام')}</option>${options}`;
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
      return catA - catB || pickText(a, 'name').localeCompare(pickText(b, 'name'));
    });
    countEl.textContent = tt(`${sorted.length} products`, `${sorted.length} منتج`);
    body.innerHTML = sorted.map((product) => `
      <tr class="menu-row ${product.archived ? 'is-archived' : ''} ${!product.available ? 'is-unavailable' : ''}">
        <td>
          <div class="menu-product">
            <span class="menu-product__art tint--${esc(product.categoryId)}"><img src="${esc(product.image || `assets/img/food/${esc(product.art || 'kebda')}.svg`)}" alt=""></span>
            <div><strong>${esc(pickText(product, 'name'))}</strong><small>${esc(pickText(product, 'description')).slice(0, 76)}${pickText(product, 'description').length > 76 ? '…' : ''}</small>${product.archived ? `<span class="badge badge--soft badge--slate badge--tiny">${tt('Archived', 'مؤرشف')}</span>` : ''}${product.hidden ? `<span class="badge badge--soft badge--amber badge--tiny">${tt('Hidden', 'مخفي')}</span>` : ''}</div>
          </div>
        </td>
        <td>${esc(categoryName(product.categoryId))}</td>
        <td><strong>${money(product.price)}</strong></td>
        <td><span class="muted small">${product.options?.length ? tt(`${product.options.length} group${product.options.length === 1 ? '' : 's'}`, `${product.options.length} مجموعة`) : '—'}</span></td>
        <td>
          <label class="switch" title="${product.available ? tt('Mark unavailable', 'تحديد كغير متاح') : tt('Mark available', 'تحديد كمتاح')}">
            <input type="checkbox" data-toggle-field="available" data-id="${esc(product.id)}" ${product.available ? 'checked' : ''}>
            <span class="switch__track"><span class="switch__thumb"></span></span>
          </label>
        </td>
        <td>
          <button type="button" class="icon-btn star-btn ${product.featured ? 'is-on' : ''}" data-toggle-field="featured" data-id="${esc(product.id)}" title="${tt('Toggle featured', 'تبديل التمييز')}">
            ${icon('star', 16)}
          </button>
        </td>
        <td>
          <div class="row-actions">
            <button type="button" class="icon-btn icon-btn--sm ${product.hidden ? 'is-off' : ''}" data-toggle-field="hidden" data-id="${esc(product.id)}" title="${product.hidden ? tt('Show on website', 'إظهار على الموقع') : tt('Hide from website', 'إخفاء من الموقع')}">${icon('eye', 15)}</button>
            <button type="button" class="icon-btn icon-btn--sm" data-edit-product data-id="${esc(product.id)}" title="${tt('Edit product', 'تعديل المنتج')}">${icon('edit', 15)}</button>
            ${product.archived
              ? `<button type="button" class="icon-btn icon-btn--sm" data-restore-product data-id="${esc(product.id)}" title="${tt('Restore', 'استعادة')}">${icon('refresh', 15)}</button>`
              : `<button type="button" class="icon-btn icon-btn--sm danger-hover" data-archive-product data-id="${esc(product.id)}" title="${tt('Archive', 'أرشفة')}">${icon('archive', 15)}</button>`}
          </div>
        </td>
      </tr>
    `).join('');
    if (!sorted.length) {
      empty.innerHTML = emptyState({
        iconName: 'book',
        title: tt('No products found', 'لا توجد منتجات'),
        text: tt('Try another search, or add a new dish to the menu.', 'جرب بحثًا آخر أو أضف طبقًا جديدًا للمنيو.'),
        action: `<button type="button" class="btn btn--primary" data-add-product>${tt('Add a product', 'إضافة منتج')}</button>`,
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
    const archiveCat = event.target.closest('[data-cat-archive]');
    if (archiveCat) {
      const cat = getState().categories.find((c) => c.id === archiveCat.dataset.id);
      if (!cat) return;
      if (cat.archived) {
        toggleCategoryArchive(cat.id);
        paintCategories();
        paintProducts();
        toast(tt('Category restored.', 'تمت استعادة القسم.'), { type: 'success' });
        return;
      }
      confirmDialog({
        title: tt('Archive this category?', 'أرشفة هذا القسم؟'),
        message: tt('The category and its products disappear from the website and POS. You can restore it at any time.', 'سيختفي القسم ومنتجاته من الموقع والكاشير. يمكنك استعادته في أي وقت.'),
        confirmLabel: tt('Archive category', 'أرشفة القسم'),
        danger: true,
      }).then((ok) => {
        if (!ok) return;
        toggleCategoryArchive(cat.id);
        paintCategories();
        paintProducts();
        toast(tt('Category archived. You can restore it any time.', 'تمت أرشفة القسم. يمكنك استعادته في أي وقت.'), { type: 'info' });
      });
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
        toast(tt('Menu updated.', 'تم تحديث المنيو.'), { type: 'success' });
      }
      return;
    }
    const archive = event.target.closest('[data-archive-product]');
    if (archive) {
      confirmDialog({
        title: tt('Archive this product?', 'أرشفة هذا المنتج؟'),
        message: tt('It disappears from the website and POS, but old orders and reports keep their snapshot.', 'سيختفي من الموقع والكاشير، لكن الطلبات القديمة والتقارير تحتفظ بنسختها.'),
        confirmLabel: tt('Archive product', 'أرشفة المنتج'),
        danger: true,
      }).then((ok) => {
        if (!ok) return;
        toggleProduct(archive.dataset.id, 'archived');
        paintProducts();
        paintCategories();
        toast(tt('Product archived. You can restore it any time.', 'تمت أرشفة المنتج. يمكنك استعادته في أي وقت.'), { type: 'info' });
      });
      return;
    }
    const restore = event.target.closest('[data-restore-product]');
    if (restore) {
      toggleProduct(restore.dataset.id, 'archived');
      paintProducts();
      paintCategories();
      toast(tt('Product restored to the menu.', 'تمت استعادة المنتج للمنيو.'), { type: 'success' });
    }
  };

  const changeHandler = (event) => {
    const toggle = event.target.closest('[data-toggle-field]');
    if (toggle && toggle.tagName === 'INPUT') {
      toggleProduct(toggle.dataset.id, toggle.dataset.toggleField);
      paintProducts();
      toast(toggle.checked ? tt('Product available.', 'المنتج متاح.') : tt('Product marked unavailable.', 'تم تحديد المنتج كغير متاح.'), { type: 'success' });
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
      title: cat ? tt('Edit category', 'تعديل القسم') : tt('New category', 'قسم جديد'),
      subtitle: tt('Categories organise the website menu and the POS buttons.', 'الأقسام تنظم منيو الموقع وأزرار الكاشير.'),
      size: 'sm',
      iconName: 'book',
      body: `
        <form class="stack-form" data-category-form>
          <div class="field-row">
            <label class="field field--emoji">
              <span>${tt('Emoji', 'إيموجي')}</span>
              <input class="input" name="emoji" value="${esc(cat?.emoji || '🍽️')}" maxlength="4">
            </label>
            <label class="field">
              <span>${tt('Category name (English)', 'اسم القسم (إنجليزي)')}</span>
              <input class="input" name="name" value="${esc(cat?.name || '')}" placeholder="e.g. Desserts" required>
            </label>
          </div>
          <label class="field">
            <span>${tt('Category name (Arabic)', 'اسم القسم (عربي)')}</span>
            <input class="input" name="nameAr" value="${esc(cat?.nameAr || '')}" placeholder="مثال: حلويات">
          </label>
          <label class="field">
            <span>${tt('Short description (English)', 'وصف قصير (إنجليزي)')}</span>
            <input class="input" name="description" value="${esc(cat?.description || '')}" placeholder="Shown under the category tile">
          </label>
          <label class="field">
            <span>${tt('Short description (Arabic)', 'وصف قصير (عربي)')}</span>
            <input class="input" name="descriptionAr" value="${esc(cat?.descriptionAr || '')}" placeholder="يظهر تحت بطاقة القسم">
          </label>
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
            <button type="submit" class="btn btn--primary">${cat ? tt('Save category', 'حفظ القسم') : tt('Create category', 'إنشاء القسم')}</button>
          </div>
        </form>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        overlay.querySelector('[data-category-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(event.target);
          if (!String(data.get('name')).trim()) {
            toast(tt('Give the category a name.', 'أعطِ القسم اسمًا.'), { type: 'error' });
            return;
          }
          saveCategory({
            id: cat?.id,
            name: String(data.get('name')).trim(),
            nameAr: String(data.get('nameAr') || '').trim(),
            emoji: String(data.get('emoji')).trim() || '🍽️',
            description: String(data.get('description')).trim(),
            descriptionAr: String(data.get('descriptionAr') || '').trim(),
          });
          toast(cat ? tt('Category updated.', 'تم تحديث القسم.') : tt('Category created.', 'تم إنشاء القسم.'), { type: 'success' });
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
      title: product ? tt('Edit product', 'تعديل المنتج') : tt('New product', 'منتج جديد'),
      subtitle: product ? pickText(product, 'name') : tt('Add a dish to the shared menu.', 'أضف طبقًا للمنيو المشترك.'),
      size: 'lg',
      iconName: 'utensils',
      body: `
        <form class="product-form" data-product-form>
          <div class="product-form__grid">
            <div class="product-form__main">
              <div class="field-row">
                <label class="field">
                  <span>${tt('Product name (English)', 'اسم المنتج (إنجليزي)')}</span>
                  <input class="input" name="name" value="${esc(product?.name || '')}" required>
                </label>
                <label class="field">
                  <span>${tt('Product name (Arabic)', 'اسم المنتج (عربي)')}</span>
                  <input class="input" name="nameAr" value="${esc(product?.nameAr || '')}">
                </label>
              </div>
              <div class="field-row">
                <label class="field">
                  <span>${tt('Category', 'القسم')}</span>
                  <select class="input" name="categoryId">
                    ${categories.map((c) => `<option value="${esc(c.id)}" ${product?.categoryId === c.id ? 'selected' : ''}>${esc(pickText(c, 'name'))}</option>`).join('')}
                  </select>
                </label>
                <label class="field">
                  <span>${tt('Price (EGP)', 'السعر (ج.م)')}</span>
                  <input class="input" type="number" name="price" min="0" step="0.5" value="${product?.price ?? 50}" required>
                </label>
              </div>
              <label class="field">
                <span>${tt('Description (English)', 'الوصف (إنجليزي)')}</span>
                <textarea class="input" name="description" rows="2" maxlength="180">${esc(product?.description || '')}</textarea>
              </label>
              <label class="field">
                <span>${tt('Description (Arabic)', 'الوصف (عربي)')}</span>
                <textarea class="input" name="descriptionAr" rows="2" maxlength="180">${esc(product?.descriptionAr || '')}</textarea>
              </label>
              <div class="field-row">
                <label class="field">
                  <span>${tt('Illustration', 'الرسم')}</span>
                  <select class="input" name="art">
                    ${Object.keys(ART).map((art) => `<option value="${art}" ${product?.art === art ? 'selected' : ''}>${ART_LABELS[art]}</option>`).join('')}
                  </select>
                </label>
                <label class="field">
                  <span>${tt('Product photo URL', 'رابط صورة المنتج')} <small>(${tt('optional', 'اختياري')})</small></span>
                  <input class="input" name="photoUrl" value="${esc(product?.photoUrl || '')}" placeholder="https://…/your-dish.jpg" dir="ltr">
                </label>
              </div>
              <div class="toggle-grid">
                <label class="check-toggle"><input type="checkbox" name="available" ${product?.available !== false ? 'checked' : ''}><span>${tt('Available now', 'متاح الآن')}</span></label>
                <label class="check-toggle"><input type="checkbox" name="visible" ${product?.hidden ? '' : 'checked'}><span>${tt('Visible on website', 'ظاهر على الموقع')}</span></label>
                <label class="check-toggle"><input type="checkbox" name="featured" ${product?.featured ? 'checked' : ''}><span>${tt('Featured on home', 'مميز في الرئيسية')}</span></label>
                <label class="check-toggle"><input type="checkbox" name="bestSeller" ${product?.bestSeller ? 'checked' : ''}><span>${tt('Best seller badge', 'شارة الأكثر مبيعًا')}</span></label>
              </div>
            </div>
            <div class="product-form__preview tint--${esc(product?.categoryId || 'kebda')}">
              <img src="assets/img/food/${esc(product?.art || 'kebda')}.svg" alt="${tt('Product preview', 'معاينة المنتج')}" data-art-preview>
              <span>${tt('Illustration preview', 'معاينة الرسم')}</span>
            </div>
          </div>

          <div class="options-editor">
            <div class="options-editor__head">
              <div><h4>${tt('Customization', 'التخصيص')}</h4><p>${tt('Sizes, extras and modifiers shown to customers and POS.', 'الأحجام والإضافات والخيارات التي تظهر للعملاء والكاشير.')}</p></div>
              <button type="button" class="btn btn--ghost btn--sm" data-add-option-group>${icon('plus', 14)} ${tt('Add option group', 'إضافة مجموعة خيارات')}</button>
            </div>
            <div class="options-editor__list" data-options-list></div>
          </div>

          <div class="modal-actions modal-actions--sticky">
            <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
            <button type="submit" class="btn btn--primary">${product ? tt('Save changes', 'حفظ التغييرات') : tt('Create product', 'إنشاء المنتج')}</button>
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
              <input class="input input--sm" data-group-name placeholder="${tt('Group name (e.g. Size)', 'اسم المجموعة (مثال: الحجم)')}" value="${esc(group.name || '')}">
              <select class="input input--sm" data-group-type>
                <option value="single" ${group.type !== 'multi' ? 'selected' : ''}>${tt('Choose one', 'اختر واحدًا')}</option>
                <option value="multi" ${group.type === 'multi' ? 'selected' : ''}>${tt('Choose many', 'اختر أكثر من واحد')}</option>
              </select>
              <label class="check-toggle check-toggle--sm"><input type="checkbox" data-group-required ${group.required !== false ? 'checked' : ''}><span>${tt('Required', 'مطلوب')}</span></label>
              <input class="input input--xs" type="number" min="1" max="6" data-group-max placeholder="${tt('Max', 'الأقصى')}" value="${group.max || ''}" title="${tt('Maximum selections (optional)', 'أقصى عدد اختيارات (اختياري)')}">
              <button type="button" class="icon-btn icon-btn--sm danger-hover" data-remove-group title="${tt('Remove group', 'حذف المجموعة')}">${icon('trash', 14)}</button>
            </div>
            <div class="option-editor__meta">
              <input class="input input--sm" data-group-name-ar placeholder="${tt('Arabic group name', 'اسم المجموعة بالعربي')}" value="${esc(group.nameAr || '')}">
            </div>
            <div class="option-editor__choices" data-choices>
              ${(group.choices || []).map((choice) => `
                <div class="option-choice" data-choice-row data-choice-id="${esc(choice.id || uid('choice'))}">
                  <input class="input input--sm" data-choice-name placeholder="${tt('Choice name', 'اسم الخيار')}" value="${esc(choice.name || '')}">
                  <input class="input input--sm" data-choice-name-ar placeholder="${tt('Arabic name', 'الاسم بالعربي')}" value="${esc(choice.nameAr || '')}">
                  <input class="input input--xs" type="number" min="0" step="0.5" data-choice-price placeholder="+ EGP" value="${Number(choice.price) || 0}">
                  <button type="button" class="icon-btn icon-btn--sm danger-hover" data-remove-choice title="${tt('Remove choice', 'حذف الخيار')}">${icon('x', 13)}</button>
                </div>
              `).join('')}
            </div>
            <button type="button" class="link-btn link-btn--muted" data-add-choice>${icon('plus', 13)} ${tt('Add choice', 'إضافة خيار')}</button>
          </div>
        `;

        const newGroup = {
          name: '',
          nameAr: '',
          type: 'single',
          required: true,
          choices: [
            { name: 'Regular', nameAr: 'عادي', price: 0 },
            { name: 'Large', nameAr: 'كبير', price: 25 },
          ],
        };

        const syncOptions = () => {
          [...list.querySelectorAll('[data-option-group]')].forEach((groupEl, groupIndex) => {
            if (!optionGroups[groupIndex]) return;
            optionGroups[groupIndex].name = groupEl.querySelector('[data-group-name]').value;
            optionGroups[groupIndex].nameAr = groupEl.querySelector('[data-group-name-ar]').value;
            optionGroups[groupIndex].type = groupEl.querySelector('[data-group-type]').value;
            optionGroups[groupIndex].required = groupEl.querySelector('[data-group-required]').checked;
            optionGroups[groupIndex].max = Number(groupEl.querySelector('[data-group-max]').value) || undefined;
            [...groupEl.querySelectorAll('[data-choice-row]')].forEach((choiceEl, choiceIndex) => {
              if (!optionGroups[groupIndex].choices[choiceIndex]) return;
              optionGroups[groupIndex].choices[choiceIndex].name = choiceEl.querySelector('[data-choice-name]').value;
              optionGroups[groupIndex].choices[choiceIndex].nameAr = choiceEl.querySelector('[data-choice-name-ar]').value;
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
            optionGroups[groupIndex].choices.push({ id: uid('choice'), name: '', nameAr: '', price: 0 });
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
            toast(tt('Enter a product name.', 'أدخل اسم المنتج.'), { type: 'error' });
            return;
          }
          if (!Number.isFinite(price) || price < 0) {
            toast(tt('Enter a valid price.', 'أدخل سعرًا صالحًا.'), { type: 'error' });
            return;
          }
          const groups = [...form.querySelectorAll('[data-option-group]')].map((groupEl) => {
            const groupName = groupEl.querySelector('[data-group-name]').value.trim();
            const choices = [...groupEl.querySelectorAll('[data-choice-row]')].map((choiceEl) => ({
              id: choiceEl.dataset.choiceId || uid('choice'),
              name: choiceEl.querySelector('[data-choice-name]').value.trim(),
              nameAr: choiceEl.querySelector('[data-choice-name-ar]').value.trim(),
              price: Number(choiceEl.querySelector('[data-choice-price]').value) || 0,
            })).filter((choice) => choice.name);
            return {
              id: groupEl.dataset.groupId || uid('opt'),
              name: groupName,
              nameAr: groupEl.querySelector('[data-group-name-ar]').value.trim(),
              type: groupEl.querySelector('[data-group-type]').value,
              required: groupEl.querySelector('[data-group-required]').checked,
              max: Number(groupEl.querySelector('[data-group-max]').value) || undefined,
              choices,
            };
          }).filter((group) => group.name && group.choices.length);
          const result = saveProduct({
            id: product?.id,
            name,
            nameAr: String(data.get('nameAr') || '').trim(),
            description: String(data.get('description') || '').trim(),
            descriptionAr: String(data.get('descriptionAr') || '').trim(),
            categoryId: String(data.get('categoryId')),
            price,
            art: String(data.get('art')),
            photoUrl: String(data.get('photoUrl') || '').trim(),
            available: data.get('available') === 'on',
            hidden: data.get('visible') !== 'on',
            featured: data.get('featured') === 'on',
            bestSeller: data.get('bestSeller') === 'on',
            options: groups,
          });
          if (!result.ok) {
            toast(result.message, { type: 'error' });
            return;
          }
          toast(product ? tt('Product updated.', 'تم تحديث المنتج.') : tt('Product added to the menu.', 'تمت إضافة المنتج للمنيو.'), { type: 'success' });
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
