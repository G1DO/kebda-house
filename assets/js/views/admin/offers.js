import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { getCoupons, saveCoupon, toggleCoupon, currentStaff, subscribe } from '../../store.js';
import { staffCan } from '../../data.js';
import { esc, money, fmtDate } from '../../utils.js';
import { openModal, toast } from '../../ui.js';
import { tt, pickText } from '../../i18n.js';

export function renderAdminOffers(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  const canManage = staffCan(me, 'menu_edit');

  root.innerHTML = adminShell({
    active: 'offers',
    title: tt('Offers & coupons', 'العروض والكوبونات'),
    subtitle: tt('Website-only promotions, never applied to POS or in-person sales', 'عروض الموقع فقط، لا تُطبق على الكاشير أو البيع داخل المطعم'),
    actions: canManage ? `<button type="button" class="btn btn--primary btn--sm" data-add-coupon>${icon('plus', 15)} ${tt('New coupon', 'كوبون جديد')}</button>` : '',
    content: `
      <section class="card offers-admin-intro">
        <div class="offers-admin-intro__icon">${icon('tag', 24)}</div>
        <div>
          <h2>${tt('Website-only offers', 'عروض الموقع فقط')}</h2>
          <p>${tt('These codes appear in the website offers section and apply at website checkout. POS and in-person sales use staff-authorised discounts instead.', 'تظهر هذه الأكواد في قسم عروض الموقع وتُطبق عند الدفع على الموقع. الكاشير والبيع داخل المطعم يستخدمان خصومات الموظفين فقط.')}</p>
        </div>
        <a href="#/" class="btn btn--ghost btn--sm">${icon('external', 14)} ${tt('View website', 'عرض الموقع')}</a>
      </section>
      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>${tt('Active & paused coupons', 'الكوبونات النشطة والمتوقفة')}</h2><p>${tt('Toggle a coupon on or off. Expired coupons stay in the list for reference.', 'فعّل أو أوقف الكوبون. الكوبونات المنتهية تبقى في القائمة للمراجعة.')}</p></div>
          <span class="badge badge--soft badge--amber">${icon('shield', 13)} ${tt('Website only', 'الموقع فقط')}</span>
        </div>
        <div class="coupon-admin coupon-admin--page" data-coupon-list></div>
      </section>
      <p class="table-note">${icon('info', 14)} ${tt('A coupon can be percentage-based or a fixed amount, with a minimum order and optional expiry. The code is validated again at checkout.', 'يمكن أن يكون الكوبون نسبة مئوية أو مبلغًا ثابتًا، مع حد أدنى للطلب وتاريخ انتهاء اختياري. يُتحقق من الكود مرة أخرى عند الدفع.')}</p>
    `,
  });

  const list = root.querySelector('[data-coupon-list]');

  const paint = () => {
    const coupons = getCoupons();
    list.innerHTML = coupons.length ? coupons.map((coupon) => {
      const expired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
      return `
        <article class="coupon-admin__item ${coupon.active && !expired ? '' : 'is-inactive'}">
          <div class="coupon-admin__code">${icon('tag', 16)} <strong>${esc(coupon.code)}</strong></div>
          <div class="coupon-admin__desc">
            <strong>${esc(pickText(coupon, 'title') || coupon.code)}</strong>
            <span>${coupon.type === 'percent' ? tt(`${coupon.value}% off`, `خصم ${coupon.value}%`) : tt(`${money(coupon.value)} off`, `خصم ${money(coupon.value)}`)} · ${esc(pickText(coupon, 'description'))}</span>
            <small>${tt('Min order', 'الحد الأدنى')} ${money(coupon.minOrder)}${coupon.expiresAt ? ` · ${tt('expires', 'ينتهي')} ${esc(fmtDate(coupon.expiresAt))}` : ` · ${tt('no expiry', 'بدون انتهاء')}`}</small>
          </div>
          <span class="badge badge--soft ${expired ? 'badge--red' : coupon.active ? 'badge--green' : 'badge--slate'}">${expired ? tt('Expired', 'منتهي') : coupon.active ? tt('Active', 'نشط') : tt('Paused', 'متوقف')}</span>
          <div class="coupon-admin__actions">
            <button type="button" class="btn btn--ghost btn--xs" data-edit-coupon="${esc(coupon.id)}">${tt('Edit', 'تعديل')}</button>
            ${canManage ? `<label class="switch"><input type="checkbox" data-toggle-coupon="${esc(coupon.id)}" ${coupon.active ? 'checked' : ''}><span class="switch__track"><span class="switch__thumb"></span></span></label>` : ''}
          </div>
        </article>
      `;
    }).join('') : `<p class="muted">${tt('No coupons yet.', 'لا كوبونات بعد.')}</p>`;
  };

  paint();

  const clickHandler = (event) => {
    if (event.target.closest('[data-add-coupon]')) {
      openCouponEditor();
      return;
    }
    const edit = event.target.closest('[data-edit-coupon]');
    if (edit) openCouponEditor(edit.dataset.editCoupon);
  };
  const changeHandler = (event) => {
    const toggle = event.target.closest('[data-toggle-coupon]');
    if (!toggle) return;
    toggleCoupon(toggle.dataset.toggleCoupon);
    paint();
    toast(toggle.checked ? tt('Coupon activated.', 'تم تفعيل الكوبون.') : tt('Coupon paused.', 'تم إيقاف الكوبون.'), { type: 'success' });
  };
  root.addEventListener('click', clickHandler);
  root.addEventListener('change', changeHandler);

  function openCouponEditor(couponId) {
    const coupon = couponId ? getCoupons().find((c) => c.id === couponId) : null;
    openModal({
      title: coupon ? tt('Edit coupon', 'تعديل الكوبون') : tt('New coupon', 'كوبون جديد'),
      subtitle: tt('Website-only offers are validated again at checkout.', 'عروض الموقع فقط يتم التحقق منها مرة أخرى عند الدفع.'),
      size: 'sm',
      iconName: 'tag',
      body: `
        <form class="stack-form" data-coupon-form>
          <label class="field"><span>${tt('Coupon code', 'كود الكوبون')}</span><input class="input" name="code" value="${esc(coupon?.code || '')}" placeholder="e.g. KEBDALOVE" style="text-transform:uppercase" dir="ltr" required></label>
          <div class="field-row">
            <label class="field"><span>${tt('Type', 'النوع')}</span>
              <select class="input" name="type">
                <option value="percent" ${coupon?.type !== 'fixed' ? 'selected' : ''}>${tt('Percentage off', 'نسبة مئوية')}</option>
                <option value="fixed" ${coupon?.type === 'fixed' ? 'selected' : ''}>${tt('Fixed amount off', 'مبلغ ثابت')}</option>
              </select>
            </label>
            <label class="field"><span>${tt('Value', 'القيمة')}</span><input class="input" type="number" name="value" min="0" step="1" value="${coupon?.value ?? 10}" required></label>
          </div>
          <div class="field-row">
            <label class="field"><span>${tt('Minimum order (EGP)', 'الحد الأدنى (ج.م)')}</span><input class="input" type="number" name="minOrder" min="0" step="1" value="${coupon?.minOrder ?? 100}"></label>
            <label class="field"><span>${tt('Expiry date', 'تاريخ الانتهاء')} <small>(${tt('optional', 'اختياري')})</small></span><input class="input" type="date" name="expiresAt" value="${coupon?.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 10) : ''}"></label>
          </div>
          <label class="field"><span>${tt('Offer title (English)', 'عنوان العرض (إنجليزي)')}</span><input class="input" name="title" value="${esc(coupon?.title || '')}" placeholder="First order treat"></label>
          <label class="field"><span>${tt('Offer title (Arabic)', 'عنوان العرض (عربي)')}</span><input class="input" name="titleAr" value="${esc(coupon?.titleAr || '')}" placeholder="هدية أول طلب"></label>
          <label class="field"><span>${tt('Offer description (English)', 'وصف العرض (إنجليزي)')}</span><input class="input" name="description" value="${esc(coupon?.description || '')}" placeholder="10% off your first website order."></label>
          <label class="field"><span>${tt('Offer description (Arabic)', 'وصف العرض (عربي)')}</span><input class="input" name="descriptionAr" value="${esc(coupon?.descriptionAr || '')}" placeholder="خصم 10% على أول طلب من الموقع."></label>
          <label class="check-toggle"><input type="checkbox" name="active" ${coupon?.active !== false ? 'checked' : ''}><span>${tt('Coupon is active', 'الكوبون نشط')}</span></label>
          <label class="check-toggle"><input type="checkbox" name="showOnWebsite" ${coupon?.showOnWebsite !== false ? 'checked' : ''}><span>${tt('Show in the website offers section', 'إظهار في قسم عروض الموقع')}</span></label>
          <p class="form-hint">${icon('info', 14)} ${tt('This coupon is website-only. It will never be offered in the POS or in-person sales.', 'هذا الكوبون للموقع فقط. لن يظهر في الكاشير أو البيع داخل المطعم.')}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
            <button type="submit" class="btn btn--primary">${coupon ? tt('Save coupon', 'حفظ الكوبون') : tt('Create coupon', 'إنشاء الكوبون')}</button>
          </div>
        </form>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        overlay.querySelector('[data-coupon-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(event.target);
          const result = saveCoupon({
            id: coupon?.id,
            code: String(data.get('code') || ''),
            type: String(data.get('type')),
            value: Number(data.get('value')),
            minOrder: Number(data.get('minOrder')),
            active: data.get('active') === 'on',
            showOnWebsite: data.get('showOnWebsite') === 'on',
            title: String(data.get('title') || ''),
            titleAr: String(data.get('titleAr') || ''),
            description: String(data.get('description') || ''),
            descriptionAr: String(data.get('descriptionAr') || ''),
            expiresAt: data.get('expiresAt') ? new Date(`${data.get('expiresAt')}T23:59:59`).toISOString() : null,
          });
          if (!result.ok) {
            toast(result.message, { type: 'error' });
            return;
          }
          toast(coupon ? tt('Coupon updated.', 'تم تحديث الكوبون.') : tt('Coupon created.', 'تم إنشاء الكوبون.'), { type: 'success' });
          closeModal();
          paint();
        });
      },
    });
  }

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'coupons.updated', 'demo.reset'].includes(meta.type)) paint();
  });

  return () => {
    unsubscribe();
    root.removeEventListener('click', clickHandler);
    root.removeEventListener('change', changeHandler);
  };
}
