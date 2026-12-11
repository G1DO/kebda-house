import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getState, saveRestaurant, saveCoupon, toggleCoupon, getCoupons, currentStaff, exportBackup, resetDemo, subscribe,
} from '../../store.js';
import { esc, money, downloadFile, uid, fmtDate, dayKey } from '../../utils.js';
import { openModal, toast, confirmDialog } from '../../ui.js';
import { clearCart } from '../../cart.js';

export function renderAdminSettings(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  const state = getState();
  const restaurant = state.restaurant;
  const delivery = restaurant.delivery;

  root.innerHTML = adminShell({
    active: 'settings',
    title: 'Settings',
    subtitle: 'Restaurant profile, delivery, payments and data',
    actions: `<button type="submit" form="settings-form" class="btn btn--primary btn--sm">${icon('check', 15)} Save settings</button>`,
    content: `
      <form id="settings-form" class="settings-form" novalidate>
        <section class="card">
          <div class="card__head"><div><h2>${icon('utensils', 18)} Restaurant profile</h2><p>These details appear on the website, receipts and customer messages.</p></div></div>
          <div class="settings-grid">
            <label class="field"><span>Restaurant name</span><input class="input" name="name" value="${esc(restaurant.name)}" required></label>
            <label class="field"><span>Tagline</span><input class="input" name="tagline" value="${esc(restaurant.tagline)}"></label>
            <label class="field field--full"><span>Short description</span><textarea class="input" name="description" rows="2" maxlength="220">${esc(restaurant.description)}</textarea></label>
            <label class="field field--full"><span>Logo image URL <small>(optional — leave blank for the default mark)</small></span><input class="input" name="logoUrl" value="${esc(restaurant.logoUrl || '')}" placeholder="https://…/logo.png"></label>
            <label class="field"><span>Phone</span><input class="input" name="phone" value="${esc(restaurant.phone)}"></label>
            <label class="field"><span>WhatsApp number</span><input class="input" name="whatsapp" value="${esc(restaurant.whatsapp)}" placeholder="201000000000"></label>
            <label class="field field--full"><span>Address</span><input class="input" name="address" value="${esc(restaurant.address)}"></label>
            <label class="field field--full"><span>Google Maps link</span><input class="input" name="mapUrl" value="${esc(restaurant.mapUrl)}"></label>
            <label class="field"><span>Opening hours</span><input class="input" name="hours" value="${esc(restaurant.hours)}"></label>
            <label class="field"><span>Closing note</span><input class="input" name="closingNote" value="${esc(restaurant.closingNote)}"></label>
            <label class="field"><span>Instagram URL</span><input class="input" name="instagram" value="${esc(restaurant.instagram)}"></label>
            <label class="field"><span>Facebook URL</span><input class="input" name="facebook" value="${esc(restaurant.facebook)}"></label>
          </div>
        </section>

        <section class="card">
          <div class="card__head"><div><h2>${icon('monitor', 18)} Website content</h2><p>Control the home page copy without touching code.</p></div></div>
          <div class="settings-grid">
            <label class="field"><span>Hero kicker</span><input class="input" name="heroKicker" value="${esc(restaurant.heroKicker)}"></label>
            <label class="field"><span>Announcement bar</span><input class="input" name="announcement" value="${esc(restaurant.announcement)}"></label>
            <label class="field field--full"><span>Hero headline</span><input class="input" name="heroTitle" value="${esc(restaurant.heroTitle)}"></label>
            <label class="field field--full"><span>Hero subtext</span><textarea class="input" name="heroSub" rows="2" maxlength="220">${esc(restaurant.heroSub)}</textarea></label>
          </div>
        </section>

        <section class="card">
          <div class="card__head">
            <div><h2>${icon('bike', 18)} Delivery & operations</h2><p>Order acceptance, fees, minimums and taxes.</p></div>
            <label class="switch switch--labeled">
              <input type="checkbox" name="isOpen" ${restaurant.isOpen ? 'checked' : ''}>
              <span class="switch__track"><span class="switch__thumb"></span></span>
              <span class="switch__label">Accepting orders</span>
            </label>
          </div>
          <div class="settings-grid">
            <label class="field"><span>Minimum delivery order (EGP)</span><input class="input" type="number" name="minOrder" min="0" step="1" value="${delivery.minOrder}"></label>
            <label class="field"><span>Free delivery over (EGP)</span><input class="input" type="number" name="freeOver" min="0" step="1" value="${delivery.freeOver}"><small>Set to 0 to disable free delivery.</small></label>
            <label class="field"><span>Delivery estimate</span><input class="input" name="eta" value="${esc(delivery.eta)}" placeholder="35–45 min"></label>
            <label class="field"><span>Tax rate (%)</span><input class="input" type="number" name="taxRate" min="0" max="100" step="0.5" value="${restaurant.taxRate}"><small>0 keeps menu prices tax-inclusive.</small></label>
          </div>
          <div class="settings-subhead">
            <div><h3>Delivery areas</h3><p>Fees are applied at checkout based on the selected area.</p></div>
            <button type="button" class="btn btn--ghost btn--sm" data-add-area>${icon('plus', 14)} Add area</button>
          </div>
          <div class="area-editor" data-areas>
            ${delivery.areas.map((area) => areaRow(area)).join('')}
          </div>
          <div class="settings-notify">
            <label class="check-toggle"><input type="checkbox" name="sound" ${restaurant.notifications?.sound ? 'checked' : ''}><span>Kitchen sound alert for new orders</span></label>
          </div>
        </section>
      </form>

      <section class="card">
        <div class="card__head">
          <div><h2>${icon('tag', 18)} Coupons & offers</h2><p>Percentage or fixed discounts applied at checkout or POS.</p></div>
          <button type="button" class="btn btn--ghost btn--sm" data-add-coupon>${icon('plus', 14)} New coupon</button>
        </div>
        <div class="coupon-admin" data-coupon-list></div>
      </section>

      <section class="card settings-data">
        <div class="card__head"><div><h2>${icon('download', 18)} Data & backup</h2><p>Export the prototype database or reset it to fresh demo data.</p></div></div>
        <div class="settings-data__row">
          <div><strong>Export backup</strong><p>Download the complete JSON state — menu, orders, staff, shifts and settings.</p></div>
          <button type="button" class="btn btn--ghost btn--sm" data-export-backup>${icon('download', 14)} Export JSON</button>
        </div>
        <div class="settings-data__row settings-data__row--danger">
          <div><strong>Reset demo data</strong><p>Restore the original seeded menu, orders and staff accounts. This cannot be undone.</p></div>
          <button type="button" class="btn btn--danger-ghost btn--sm" data-reset-demo>${icon('refresh', 14)} Reset demo</button>
        </div>
        <p class="table-note">${icon('info', 14)} Prototype data lives in this browser's local storage. Clearing browser data also resets the demo.</p>
      </section>
    `,
  });

  const form = root.querySelector('#settings-form');
  const areas = root.querySelector('[data-areas]');
  const couponList = root.querySelector('[data-coupon-list]');
  const canEdit = true;

  function areaRow(area = {}) {
    return `
      <div class="area-row" data-area-row data-area-id="${esc(area.id || uid('area'))}">
        <span class="area-row__pin">${icon('pin', 15)}</span>
        <input class="input input--sm" data-area-name value="${esc(area.name || '')}" placeholder="Area name">
        <div class="area-row__fee"><span>EGP</span><input class="input input--sm" type="number" min="0" step="1" data-area-fee value="${area.fee ?? 0}"></div>
        <button type="button" class="icon-btn icon-btn--sm danger-hover" data-remove-area title="Remove area">${icon('trash', 14)}</button>
      </div>
    `;
  }

  const paintCoupons = () => {
    const coupons = getCoupons();
    couponList.innerHTML = coupons.length ? coupons.map((coupon) => {
      const expired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
      return `
        <article class="coupon-admin__item ${coupon.active && !expired ? '' : 'is-inactive'}">
          <div class="coupon-admin__code">${icon('tag', 16)} <strong>${esc(coupon.code)}</strong></div>
          <div class="coupon-admin__desc">
            <strong>${coupon.type === 'percent' ? `${coupon.value}% off` : `${money(coupon.value)} off`}</strong>
            <span>Min order ${money(coupon.minOrder)}${coupon.expiresAt ? ` · expires ${esc(fmtDate(coupon.expiresAt))}` : ' · no expiry'}</span>
          </div>
          <span class="badge badge--soft ${expired ? 'badge--red' : coupon.active ? 'badge--green' : 'badge--slate'}">${expired ? 'Expired' : coupon.active ? 'Active' : 'Paused'}</span>
          <div class="coupon-admin__actions">
            <button type="button" class="btn btn--ghost btn--xs" data-edit-coupon="${esc(coupon.id)}">Edit</button>
            <label class="switch"><input type="checkbox" data-toggle-coupon="${esc(coupon.id)}" ${coupon.active ? 'checked' : ''}><span class="switch__track"><span class="switch__thumb"></span></span></label>
          </div>
        </article>
      `;
    }).join('') : '<p class="muted">No coupons yet.</p>';
  };
  paintCoupons();

  const clickHandler = (event) => {
    if (event.target.closest('[data-add-area]')) {
      areas.insertAdjacentHTML('beforeend', areaRow());
      return;
    }
    const removeArea = event.target.closest('[data-remove-area]');
    if (removeArea) {
      const rows = areas.querySelectorAll('[data-area-row]');
      if (rows.length <= 1) {
        toast('Keep at least one delivery area.', { type: 'info' });
        return;
      }
      removeArea.closest('[data-area-row]').remove();
      return;
    }
    if (event.target.closest('[data-add-coupon]')) {
      openCouponEditor();
      return;
    }
    const editCoupon = event.target.closest('[data-edit-coupon]');
    if (editCoupon) {
      openCouponEditor(editCoupon.dataset.editCoupon);
      return;
    }
    if (event.target.closest('[data-export-backup]')) {
      downloadFile(`kebda-house-backup-${dayKey()}.json`, exportBackup(), 'application/json');
      toast('Backup downloaded.', { type: 'success' });
      return;
    }
    if (event.target.closest('[data-reset-demo]')) {
      confirmDialog({
        title: 'Reset all demo data?',
        message: 'This restores the seeded menu, staff, orders and shifts, and clears the current cart. Any changes you made in this browser will be lost.',
        confirmLabel: 'Reset demo',
        danger: true,
      }).then((ok) => {
        if (!ok) return;
        resetDemo();
        clearCart();
        try {
          localStorage.removeItem('kebda_last_order_v1');
        } catch {
          /* ignore */
        }
        toast('Demo data reset.', { type: 'success' });
        location.hash = '#/admin';
      });
    }
  };
  root.addEventListener('click', clickHandler);

  const changeHandler = (event) => {
    const toggle = event.target.closest('[data-toggle-coupon]');
    if (toggle) {
      toggleCoupon(toggle.dataset.toggleCoupon);
      paintCoupons();
      toast(toggle.checked ? 'Coupon activated.' : 'Coupon paused.', { type: 'success' });
    }
  };
  root.addEventListener('change', changeHandler);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!canEdit) return;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    if (!name) {
      toast('Restaurant name is required.', { type: 'error' });
      form.querySelector('[name="name"]')?.focus();
      return;
    }
    const areaRows = [...areas.querySelectorAll('[data-area-row]')].map((row) => ({
      id: row.dataset.areaId,
      name: row.querySelector('[data-area-name]').value.trim(),
      fee: Number(row.querySelector('[data-area-fee]').value) || 0,
    })).filter((area) => area.name);
    if (!areaRows.length) {
      toast('Add at least one delivery area.', { type: 'error' });
      return;
    }
    const minOrder = Math.max(0, Number(data.get('minOrder')) || 0);
    const freeOver = Math.max(0, Number(data.get('freeOver')) || 0);
    const taxRate = Math.min(100, Math.max(0, Number(data.get('taxRate')) || 0));
    const result = saveRestaurant({
      name,
      tagline: String(data.get('tagline') || ''),
      description: String(data.get('description') || ''),
      logoUrl: String(data.get('logoUrl') || '').trim(),
      phone: String(data.get('phone') || ''),
      whatsapp: String(data.get('whatsapp') || '').replace(/\D/g, ''),
      address: String(data.get('address') || ''),
      mapUrl: String(data.get('mapUrl') || ''),
      hours: String(data.get('hours') || ''),
      closingNote: String(data.get('closingNote') || ''),
      instagram: String(data.get('instagram') || ''),
      facebook: String(data.get('facebook') || ''),
      heroKicker: String(data.get('heroKicker') || ''),
      heroTitle: String(data.get('heroTitle') || ''),
      heroSub: String(data.get('heroSub') || ''),
      announcement: String(data.get('announcement') || ''),
      isOpen: data.get('isOpen') === 'on',
      taxRate,
      delivery: {
        areas: areaRows,
        minOrder,
        freeOver,
        eta: String(data.get('eta') || '35–45 min'),
      },
      notifications: { ...state.restaurant.notifications, sound: data.get('sound') === 'on' },
    });
    if (!result.ok) {
      toast(result.message, { type: 'error' });
      return;
    }
    toast('Settings saved. The website and POS now use the new values.', { type: 'success' });
  });

  function openCouponEditor(couponId) {
    const coupon = couponId ? getCoupons().find((c) => c.id === couponId) : null;
    openModal({
      title: coupon ? 'Edit coupon' : 'New coupon',
      subtitle: 'Discounts are validated again at checkout.',
      size: 'sm',
      iconName: 'tag',
      body: `
        <form class="stack-form" data-coupon-form>
          <label class="field"><span>Coupon code</span><input class="input" name="code" value="${esc(coupon?.code || '')}" placeholder="e.g. KEBDALOVE" style="text-transform:uppercase" required></label>
          <div class="field-row">
            <label class="field"><span>Type</span>
              <select class="input" name="type">
                <option value="percent" ${coupon?.type !== 'fixed' ? 'selected' : ''}>Percentage off</option>
                <option value="fixed" ${coupon?.type === 'fixed' ? 'selected' : ''}>Fixed amount off</option>
              </select>
            </label>
            <label class="field"><span>Value</span><input class="input" type="number" name="value" min="0" step="1" value="${coupon?.value ?? 10}" required></label>
          </div>
          <div class="field-row">
            <label class="field"><span>Minimum order (EGP)</span><input class="input" type="number" name="minOrder" min="0" step="1" value="${coupon?.minOrder ?? 100}"></label>
            <label class="field"><span>Expiry date <small>(optional)</small></span><input class="input" type="date" name="expiresAt" value="${coupon?.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 10) : ''}"></label>
          </div>
          <label class="check-toggle"><input type="checkbox" name="active" ${coupon?.active !== false ? 'checked' : ''}><span>Coupon is active</span></label>
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>Cancel</button>
            <button type="submit" class="btn btn--primary">${coupon ? 'Save coupon' : 'Create coupon'}</button>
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
            expiresAt: data.get('expiresAt') ? new Date(`${data.get('expiresAt')}T23:59:59`).toISOString() : null,
          });
          if (!result.ok) {
            toast(result.message, { type: 'error' });
            return;
          }
          toast(coupon ? 'Coupon updated.' : 'Coupon created.', { type: 'success' });
          closeModal();
          paintCoupons();
        });
      },
    });
  }

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (meta.type === 'coupons.updated' || meta.type === 'sync') paintCoupons();
  });

  return () => {
    root.removeEventListener('click', clickHandler);
    root.removeEventListener('change', changeHandler);
    unsubscribe();
  };
}
