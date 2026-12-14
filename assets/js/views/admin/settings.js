import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getState, saveRestaurant, saveCoupon, toggleCoupon, getCoupons, currentStaff, exportBackup, resetDemo, subscribe,
  getErrors, clearErrorRecords, addErrorRecord,
} from '../../store.js';
import { esc, money, downloadFile, uid, fmtDate, fmtDateTime, dayKey } from '../../utils.js';
import { openModal, toast, confirmDialog } from '../../ui.js';
import { clearCart } from '../../cart.js';
import { tt, pickText } from '../../i18n.js';

export function renderAdminSettings(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  const state = getState();
  const restaurant = state.restaurant;
  const delivery = restaurant.delivery;

  root.innerHTML = adminShell({
    active: 'settings',
    title: tt('Settings', 'الإعدادات'),
    subtitle: tt('Restaurant profile, delivery, payments and data', 'ملف المطعم والتوصيل والمدفوعات والبيانات'),
    actions: `<button type="submit" form="settings-form" class="btn btn--primary btn--sm">${icon('check', 15)} ${tt('Save settings', 'حفظ الإعدادات')}</button>`,
    content: `
      <form id="settings-form" class="settings-form" novalidate>
        <section class="card">
          <div class="card__head"><div><h2>${icon('utensils', 18)} ${tt('Restaurant profile', 'ملف المطعم')}</h2><p>${tt('These details appear on the website, receipts and customer messages.', 'تظهر هذه البيانات على الموقع والإيصالات ورسائل العملاء.')}</p></div></div>
          <div class="settings-grid">
            <label class="field"><span>${tt('Restaurant name (English)', 'اسم المطعم (إنجليزي)')}</span><input class="input" name="name" value="${esc(restaurant.name)}" required></label>
            <label class="field"><span>${tt('Restaurant name (Arabic)', 'اسم المطعم (عربي)')}</span><input class="input" name="nameAr" value="${esc(restaurant.nameAr || '')}"></label>
            <label class="field"><span>${tt('Tagline (English)', 'الشعار (إنجليزي)')}</span><input class="input" name="tagline" value="${esc(restaurant.tagline)}"></label>
            <label class="field"><span>${tt('Tagline (Arabic)', 'الشعار (عربي)')}</span><input class="input" name="taglineAr" value="${esc(restaurant.taglineAr || '')}"></label>
            <label class="field field--full"><span>${tt('Short description (English)', 'وصف قصير (إنجليزي)')}</span><textarea class="input" name="description" rows="2" maxlength="220">${esc(restaurant.description)}</textarea></label>
            <label class="field field--full"><span>${tt('Short description (Arabic)', 'وصف قصير (عربي)')}</span><textarea class="input" name="descriptionAr" rows="2" maxlength="220">${esc(restaurant.descriptionAr || '')}</textarea></label>
            <label class="field field--full"><span>${tt('Logo image URL', 'رابط شعار المطعم')} <small>(${tt('optional', 'اختياري')})</small></span><input class="input" name="logoUrl" value="${esc(restaurant.logoUrl || '')}" placeholder="https://…/logo.png" dir="ltr"></label>
            <label class="field"><span>${tt('Phone', 'الهاتف')}</span><input class="input" name="phone" value="${esc(restaurant.phone)}" dir="ltr"></label>
            <label class="field"><span>${tt('WhatsApp number', 'رقم واتساب')}</span><input class="input" name="whatsapp" value="${esc(restaurant.whatsapp)}" placeholder="201000000000" dir="ltr"></label>
            <label class="field"><span>${tt('Address (English)', 'العنوان (إنجليزي)')}</span><input class="input" name="address" value="${esc(restaurant.address)}"></label>
            <label class="field"><span>${tt('Address (Arabic)', 'العنوان (عربي)')}</span><input class="input" name="addressAr" value="${esc(restaurant.addressAr || '')}"></label>
            <label class="field field--full"><span>${tt('Google Maps link', 'رابط خرائط جوجل')}</span><input class="input" name="mapUrl" value="${esc(restaurant.mapUrl)}" dir="ltr"></label>
            <label class="field"><span>${tt('Opening hours (English)', 'مواعيد العمل (إنجليزي)')}</span><input class="input" name="hours" value="${esc(restaurant.hours)}"></label>
            <label class="field"><span>${tt('Opening hours (Arabic)', 'مواعيد العمل (عربي)')}</span><input class="input" name="hoursAr" value="${esc(restaurant.hoursAr || '')}"></label>
            <label class="field"><span>${tt('Closing note (English)', 'ملاحظة الإغلاق (إنجليزي)')}</span><input class="input" name="closingNote" value="${esc(restaurant.closingNote)}"></label>
            <label class="field"><span>${tt('Closing note (Arabic)', 'ملاحظة الإغلاق (عربي)')}</span><input class="input" name="closingNoteAr" value="${esc(restaurant.closingNoteAr || '')}"></label>
            <label class="field"><span>${tt('Instagram URL', 'رابط إنستجرام')}</span><input class="input" name="instagram" value="${esc(restaurant.instagram)}" dir="ltr"></label>
            <label class="field"><span>${tt('Facebook URL', 'رابط فيسبوك')}</span><input class="input" name="facebook" value="${esc(restaurant.facebook)}" dir="ltr"></label>
          </div>
        </section>

        <section class="card">
          <div class="card__head"><div><h2>${icon('monitor', 18)} ${tt('Website content', 'محتوى الموقع')}</h2><p>${tt('Control the home page copy without touching code.', 'تحكم في نصوص الصفحة الرئيسية بدون كود.')}</p></div></div>
          <div class="settings-grid">
            <label class="field"><span>${tt('Hero kicker (English)', 'سطر الهيرو (إنجليزي)')}</span><input class="input" name="heroKicker" value="${esc(restaurant.heroKicker)}"></label>
            <label class="field"><span>${tt('Hero kicker (Arabic)', 'سطر الهيرو (عربي)')}</span><input class="input" name="heroKickerAr" value="${esc(restaurant.heroKickerAr || '')}"></label>
            <label class="field"><span>${tt('Announcement bar (English)', 'شريط الإعلان (إنجليزي)')}</span><input class="input" name="announcement" value="${esc(restaurant.announcement)}"></label>
            <label class="field"><span>${tt('Announcement bar (Arabic)', 'شريط الإعلان (عربي)')}</span><input class="input" name="announcementAr" value="${esc(restaurant.announcementAr || '')}"></label>
            <label class="field field--full"><span>${tt('Hero headline (English)', 'عنوان الهيرو (إنجليزي)')}</span><input class="input" name="heroTitle" value="${esc(restaurant.heroTitle)}"></label>
            <label class="field field--full"><span>${tt('Hero headline (Arabic)', 'عنوان الهيرو (عربي)')}</span><input class="input" name="heroTitleAr" value="${esc(restaurant.heroTitleAr || '')}"></label>
            <label class="field field--full"><span>${tt('Hero subtext (English)', 'نص الهيرو (إنجليزي)')}</span><textarea class="input" name="heroSub" rows="2" maxlength="220">${esc(restaurant.heroSub)}</textarea></label>
            <label class="field field--full"><span>${tt('Hero subtext (Arabic)', 'نص الهيرو (عربي)')}</span><textarea class="input" name="heroSubAr" rows="2" maxlength="220">${esc(restaurant.heroSubAr || '')}</textarea></label>
          </div>
        </section>

        <section class="card">
          <div class="card__head">
            <div><h2>${icon('bike', 18)} ${tt('Delivery & operations', 'التوصيل والتشغيل')}</h2><p>${tt('Order acceptance, fees, minimums, prep time and taxes.', 'قبول الطلبات والرسوم والحدود ووقت التحضير والضرائب.')}</p></div>
            <div class="settings-head-toggles">
              <label class="switch switch--labeled">
                <input type="checkbox" name="isOpen" ${restaurant.isOpen ? 'checked' : ''}>
                <span class="switch__track"><span class="switch__thumb"></span></span>
                <span class="switch__label">${tt('Accepting orders', 'يستقبل الطلبات')}</span>
              </label>
              <label class="switch switch--labeled">
                <input type="checkbox" name="temporaryClosed" ${restaurant.temporaryClosed ? 'checked' : ''}>
                <span class="switch__track"><span class="switch__thumb"></span></span>
                <span class="switch__label">${tt('Temporary closure', 'إغلاق مؤقت')}</span>
              </label>
            </div>
          </div>
          <div class="settings-grid">
            <label class="field"><span>${tt('Minimum delivery order (EGP)', 'الحد الأدنى للتوصيل (ج.م)')}</span><input class="input" type="number" name="minOrder" min="0" step="1" value="${delivery.minOrder}"></label>
            <label class="field"><span>${tt('Free delivery over (EGP)', 'توصيل مجاني فوق (ج.م)')}</span><input class="input" type="number" name="freeOver" min="0" step="1" value="${delivery.freeOver}"><small>${tt('Set to 0 to disable free delivery.', 'اجعلها 0 لتعطيل التوصيل المجاني.')}</small></label>
            <label class="field"><span>${tt('Delivery estimate (English)', 'وقت التوصيل (إنجليزي)')}</span><input class="input" name="eta" value="${esc(delivery.eta)}" placeholder="35–45 min"></label>
            <label class="field"><span>${tt('Delivery estimate (Arabic)', 'وقت التوصيل (عربي)')}</span><input class="input" name="etaAr" value="${esc(delivery.etaAr || '')}" placeholder="35–45 دقيقة"></label>
            <label class="field"><span>${tt('Preparation time (English)', 'وقت التحضير (إنجليزي)')}</span><input class="input" name="prepTime" value="${esc(restaurant.prepTime)}" placeholder="15–20 min"></label>
            <label class="field"><span>${tt('Preparation time (Arabic)', 'وقت التحضير (عربي)')}</span><input class="input" name="prepTimeAr" value="${esc(restaurant.prepTimeAr || '')}" placeholder="15–20 دقيقة"></label>
            <label class="field"><span>${tt('Delivery fee mode', 'طريقة رسوم التوصيل')}</span>
              <select class="input" name="deliveryMode">
                <option value="areas" ${delivery.mode !== 'flat' ? 'selected' : ''}>${tt('By area', 'حسب المنطقة')}</option>
                <option value="flat" ${delivery.mode === 'flat' ? 'selected' : ''}>${tt('Flat fee', 'رسوم ثابتة')}</option>
              </select>
            </label>
            <label class="field"><span>${tt('Flat delivery fee (EGP)', 'رسوم التوصيل الثابتة (ج.م)')}</span><input class="input" type="number" name="flatFee" min="0" step="1" value="${delivery.flatFee ?? 25}"></label>
            <label class="field"><span>${tt('Tax rate (%)', 'نسبة الضريبة (%)')}</span><input class="input" type="number" name="taxRate" min="0" max="100" step="0.5" value="${restaurant.taxRate}"><small>${tt('0 disables tax lines on receipts.', '0 يعطل سطور الضريبة على الإيصالات.')}</small></label>
            <label class="field"><span>${tt('Tax display', 'طريقة عرض الضريبة')}</span>
              <select class="input" name="taxMode">
                <option value="inclusive" ${restaurant.taxMode !== 'exclusive' ? 'selected' : ''}>${tt('Included in menu prices', 'شاملة في أسعار المنيو')}</option>
                <option value="exclusive" ${restaurant.taxMode === 'exclusive' ? 'selected' : ''}>${tt('Added at checkout', 'تُضاف عند الدفع')}</option>
              </select>
            </label>
            <label class="field"><span>${tt('Tax / business number', 'الرقم الضريبي / التجاري')}</span><input class="input" name="taxNumber" value="${esc(restaurant.taxNumber || '')}" dir="ltr"></label>
            <label class="field"><span>${tt('Tax note (English)', 'ملاحظة الضريبة (إنجليزي)')}</span><input class="input" name="taxNote" value="${esc(restaurant.taxNote || '')}" placeholder="Prices include 14% VAT"></label>
            <label class="field"><span>${tt('Tax note (Arabic)', 'ملاحظة الضريبة (عربي)')}</span><input class="input" name="taxNoteAr" value="${esc(restaurant.taxNoteAr || '')}" placeholder="الأسعار تشمل ضريبة القيمة المضافة"></label>
            <label class="field field--full"><span>${tt('Temporary closure message (English)', 'رسالة الإغلاق المؤقت (إنجليزي)')}</span><input class="input" name="closureMessage" value="${esc(restaurant.closureMessage || '')}"></label>
            <label class="field field--full"><span>${tt('Temporary closure message (Arabic)', 'رسالة الإغلاق المؤقت (عربي)')}</span><input class="input" name="closureMessageAr" value="${esc(restaurant.closureMessageAr || '')}"></label>
          </div>
          <div class="settings-subhead">
            <div><h3>${tt('Delivery areas', 'مناطق التوصيل')}</h3><p>${tt('Fees are applied at checkout when the mode is by area.', 'تُطبق الرسوم عند الدفع عندما تكون الطريقة حسب المنطقة.')}</p></div>
            <button type="button" class="btn btn--ghost btn--sm" data-add-area>${icon('plus', 14)} ${tt('Add area', 'إضافة منطقة')}</button>
          </div>
          <div class="area-editor" data-areas>
            ${delivery.areas.map((area) => areaRow(area)).join('')}
          </div>
          <div class="settings-notify">
            <label class="check-toggle"><input type="checkbox" name="sound" ${restaurant.notifications?.sound ? 'checked' : ''}><span>${tt('Kitchen sound alert for new orders', 'تنبيه صوتي للمطبخ عند الطلبات الجديدة')}</span></label>
            <label class="check-toggle"><input type="checkbox" name="visual" ${restaurant.notifications?.visual !== false ? 'checked' : ''}><span>${tt('Visual alert on the dashboard', 'تنبيه بصري على لوحة التحكم')}</span></label>
            <label class="field field--inline"><span>${tt('Delay alert after (minutes)', 'تنبيه التأخير بعد (دقائق)')}</span><input class="input input--sm" type="number" name="delayMinutes" min="5" max="60" value="${restaurant.notifications?.delayMinutes || 15}"></label>
          </div>
        </section>

        <section class="card">
          <div class="card__head"><div><h2>${icon('printer', 18)} ${tt('Receipts & printing', 'الإيصالات والطباعة')}</h2><p>${tt('Two POS copies share one order snapshot. The Paymob terminal slip and any kitchen ticket are separate documents.', 'نسختا الكاشير من نفس الطلب. إيصال ماكينة Paymob وتذكرة المطبخ مستندان منفصلان.')}</p></div></div>
          <div class="settings-grid">
            <label class="field"><span>${tt('Receipt printer model', 'موديل طابعة الإيصالات')}</span><input class="input" name="printerModel" value="${esc(restaurant.receipt?.printerModel || '')}" placeholder="Epson TM-T20III"></label>
            <label class="field"><span>${tt('Printer connection', 'اتصال الطابعة')}</span>
              <select class="input" name="printerConnection" dir="ltr">
                <option value="USB" ${restaurant.receipt?.connection !== 'LAN' && restaurant.receipt?.connection !== 'Bluetooth' ? 'selected' : ''}>USB</option>
                <option value="LAN" ${restaurant.receipt?.connection === 'LAN' ? 'selected' : ''}>LAN / Ethernet</option>
                <option value="Bluetooth" ${restaurant.receipt?.connection === 'Bluetooth' ? 'selected' : ''}>Bluetooth</option>
              </select>
            </label>
            <label class="field"><span>${tt('Paper width', 'عرض الورق')}</span>
              <select class="input" name="paperWidth" dir="ltr">
                <option value="80" ${restaurant.receipt?.paperWidth !== '58' ? 'selected' : ''}>80 mm</option>
                <option value="58" ${restaurant.receipt?.paperWidth === '58' ? 'selected' : ''}>58 mm</option>
              </select>
            </label>
            <label class="field field--full"><span>${tt('Customer receipt footer (English)', 'تذييل إيصال العميل (إنجليزي)')}</span><input class="input" name="customerFooter" value="${esc(restaurant.receipt?.customerFooter || restaurant.receiptFooter || '')}"></label>
            <label class="field field--full"><span>${tt('Customer receipt footer (Arabic)', 'تذييل إيصال العميل (عربي)')}</span><input class="input" name="customerFooterAr" value="${esc(restaurant.receipt?.customerFooterAr || restaurant.receiptFooterAr || '')}"></label>
            <label class="field field--full"><span>${tt('Restaurant copy footer (English)', 'تذييل نسخة المطعم (إنجليزي)')}</span><input class="input" name="restaurantFooter" value="${esc(restaurant.receipt?.restaurantFooter || '')}"></label>
            <label class="field field--full"><span>${tt('Restaurant copy footer (Arabic)', 'تذييل نسخة المطعم (عربي)')}</span><input class="input" name="restaurantFooterAr" value="${esc(restaurant.receipt?.restaurantFooterAr || '')}"></label>
            <label class="check-toggle field--full"><input type="checkbox" name="autoPrint" ${restaurant.receipt?.autoPrint ? 'checked' : ''}><span>${tt('Print both POS copies automatically after every confirmed sale', 'طباعة نسختي الكاشير تلقائيًا بعد كل عملية بيع مؤكدة')}</span></label>
          </div>
          <p class="table-note">${icon('info', 14)} ${tt('Demo note: the browser print dialog is the printer. Confirm the real printer model, paper width and auto-print choice with the restaurant before launch.', 'ملاحظة العرض: نافذة طباعة المتصفح هي الطابعة. أكد موديل الطابعة الحقيقية وعرض الورق وخيار الطباعة التلقائية مع المطعم قبل التشغيل.')}</p>
        </section>

        <section class="card">
          <div class="card__head"><div><h2>${icon('shield', 18)} ${tt('Payments & integrations', 'المدفوعات والتكاملات')}</h2><p>${tt('Provider access is external to the software and must be approved before production.', 'وصول مزودي الخدمة خارج النظام ويجب اعتماده قبل التشغيل الفعلي.')}</p></div></div>
          <div class="integration-status">
            <div><span class="badge badge--soft badge--amber">${tt('Simulated', 'محاكاة')}</span><strong>${tt('Paymob online', 'Paymob أونلاين')}</strong><p>${tt('Paid only after gateway confirmation; failed payments retry on the same order.', 'الدفع بعد تأكيد البوابة فقط؛ الدفع الفاشل يعيد المحاولة على نفس الطلب.')}</p></div>
            <div><span class="badge badge--soft badge--amber">${tt('Simulated', 'محاكاة')}</span><strong>${tt('Paymob terminal', 'ماكينة Paymob')}</strong><p>${tt('The cashier records an approved terminal reference. A decline never marks the sale paid.', 'يسجل الكاشير مرجع الماكينة بعد الموافقة. الرفض لا يجعل البيع مدفوعًا.')}</p></div>
            <div><span class="badge badge--soft badge--blue">${tt('Demo approval', 'موافقة تجريبية')}</span><strong>${tt('Talabat integration', 'تكامل طلبات')}</strong><p>${tt('Menu, availability, closure and status sync are simulated on the Orders page.', 'مزامنة المنيو والإتاحة والإغلاق والحالة محاكاة في صفحة الطلبات.')}</p></div>
            <div><span class="badge badge--soft badge--green">${tt('Protected', 'محمي')}</span><strong>${tt('Card data', 'بيانات البطاقة')}</strong><p>${tt('No card numbers, PINs or security codes are stored in this demo.', 'لا تُخزن أرقام البطاقات أو الرموز السرية في هذا العرض.')}</p></div>
          </div>
        </section>
      </form>

      <section class="card">
        <div class="card__head">
          <div><h2>${icon('tag', 18)} ${tt('Coupons & offers', 'الكوبونات والعروض')}</h2><p>${tt('Website-only percentage or fixed discounts. They never apply to POS or in-person sales.', 'خصومات الموقع فقط بنسبة أو مبلغ ثابت. لا تنطبق على الكاشير أو البيع داخل المطعم.')}</p></div>
          <button type="button" class="btn btn--ghost btn--sm" data-add-coupon>${icon('plus', 14)} ${tt('New coupon', 'كوبون جديد')}</button>
        </div>
        <div class="coupon-admin" data-coupon-list></div>
      </section>

      <section class="card settings-data">
        <div class="card__head"><div><h2>${icon('download', 18)} ${tt('Data & backup', 'البيانات والنسخ الاحتياطي')}</h2><p>${tt('Export the prototype database or reset it to fresh demo data.', 'صدّر قاعدة بيانات العرض أو أعدها لبيانات تجريبية جديدة.')}</p></div></div>
        <div class="settings-data__row">
          <div><strong>${tt('Export backup', 'تصدير نسخة احتياطية')}</strong><p>${tt('Download the complete JSON state — menu, orders, staff, shifts and settings.', 'حمّل الحالة الكاملة JSON — المنيو والطلبات والموظفين والورديات والإعدادات.')}</p></div>
          <button type="button" class="btn btn--ghost btn--sm" data-export-backup>${icon('download', 14)} ${tt('Export JSON', 'تصدير JSON')}</button>
        </div>
        <div class="settings-data__row settings-data__row--danger">
          <div><strong>${tt('Reset demo data', 'إعادة تعيين بيانات العرض')}</strong><p>${tt('Restore the original seeded menu, orders and staff accounts. This cannot be undone.', 'استعد المنيو والطلبات وحسابات الموظفين الأصلية. لا يمكن التراجع.')}</p></div>
          <button type="button" class="btn btn--danger-ghost btn--sm" data-reset-demo>${icon('refresh', 14)} ${tt('Reset demo', 'إعادة العرض')}</button>
        </div>
        <p class="table-note">${icon('info', 14)} ${tt('Prototype data lives in this browser\'s local storage. Clearing browser data also resets the demo.', 'بيانات العرض محفوظة في متصفحك. مسح بيانات المتصفح يعيد العرض أيضًا.')}</p>
      </section>

      <section class="card">
        <div class="card__head">
          <div><h2>${icon('alert', 18)} ${tt('Error records', 'سجلات الأخطاء')}</h2><p>${tt('Unexpected frontend errors are stored locally for troubleshooting.', 'أخطاء الواجهة غير المتوقعة تُحفظ محليًا لاستكشاف الأخطاء.')}</p></div>
          <div class="button-row">
            <button type="button" class="btn btn--ghost btn--xs" data-test-error>${tt('Add test record', 'إضافة سجل تجريبي')}</button>
            <button type="button" class="btn btn--ghost btn--xs" data-clear-errors>${tt('Clear', 'مسح')}</button>
          </div>
        </div>
        <div data-error-list></div>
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
        <input class="input input--sm" data-area-name value="${esc(area.name || '')}" placeholder="${tt('Area name (English)', 'اسم المنطقة (إنجليزي)')}">
        <input class="input input--sm" data-area-name-ar value="${esc(area.nameAr || '')}" placeholder="${tt('Area name (Arabic)', 'اسم المنطقة (عربي)')}">
        <div class="area-row__fee"><span>EGP</span><input class="input input--sm" type="number" min="0" step="1" data-area-fee value="${area.fee ?? 0}"></div>
        <button type="button" class="icon-btn icon-btn--sm danger-hover" data-remove-area title="${tt('Remove area', 'حذف المنطقة')}">${icon('trash', 14)}</button>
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
            <strong>${coupon.type === 'percent' ? tt(`${coupon.value}% off`, `خصم ${coupon.value}%`) : tt(`${money(coupon.value)} off`, `خصم ${money(coupon.value)}`)}</strong>
            <span>${esc(pickText(coupon, 'title') || pickText(coupon, 'description'))} · ${tt('Min order', 'الحد الأدنى')} ${money(coupon.minOrder)}${coupon.expiresAt ? ` · ${tt('expires', 'ينتهي')} ${esc(fmtDate(coupon.expiresAt))}` : ` · ${tt('no expiry', 'بدون انتهاء')}`}</span>
          </div>
          <span class="badge badge--soft badge--blue">${tt('Website only', 'الموقع فقط')}</span>
          <span class="badge badge--soft ${expired ? 'badge--red' : coupon.active ? 'badge--green' : 'badge--slate'}">${expired ? tt('Expired', 'منتهي') : coupon.active ? tt('Active', 'نشط') : tt('Paused', 'متوقف')}</span>
          <div class="coupon-admin__actions">
            <button type="button" class="btn btn--ghost btn--xs" data-edit-coupon="${esc(coupon.id)}">${tt('Edit', 'تعديل')}</button>
            <label class="switch"><input type="checkbox" data-toggle-coupon="${esc(coupon.id)}" ${coupon.active ? 'checked' : ''}><span class="switch__track"><span class="switch__thumb"></span></span></label>
          </div>
        </article>
      `;
    }).join('') : `<p class="muted">${tt('No coupons yet.', 'لا كوبونات بعد.')}</p>`;
  };
  paintCoupons();

  const errorList = root.querySelector('[data-error-list]');
  const paintErrors = () => {
    const errors = getErrors();
    errorList.innerHTML = errors.length ? `
      <ul class="error-record-list">
        ${errors.slice(0, 6).map((error) => `
          <li>
            <span class="error-record-list__dot"></span>
            <div><strong>${esc(error.message)}</strong><span>${esc(error.context || '')} · ${esc(error.actor || 'System')} · ${esc(fmtDateTime(error.at))}</span></div>
          </li>
        `).join('')}
      </ul>
    ` : `<p class="muted small">${tt('No errors recorded. The demo is running cleanly.', 'لا توجد أخطاء مسجلة. العرض يعمل بشكل سليم.')}</p>`;
  };
  paintErrors();

  const clickHandler = (event) => {
    if (event.target.closest('[data-test-error]')) {
      addErrorRecord(tt('Test error record from Settings', 'سجل خطأ تجريبي من الإعدادات'), 'settings.demo');
      paintErrors();
      toast(tt('Test error recorded.', 'تم تسجيل خطأ تجريبي.'), { type: 'info' });
      return;
    }
    if (event.target.closest('[data-clear-errors]')) {
      clearErrorRecords();
      paintErrors();
      toast(tt('Error records cleared.', 'تم مسح سجلات الأخطاء.'), { type: 'success' });
      return;
    }
    if (event.target.closest('[data-add-area]')) {
      areas.insertAdjacentHTML('beforeend', areaRow());
      return;
    }
    const removeArea = event.target.closest('[data-remove-area]');
    if (removeArea) {
      const rows = areas.querySelectorAll('[data-area-row]');
      if (rows.length <= 1) {
        toast(tt('Keep at least one delivery area.', 'احتفظ بمنطقة توصيل واحدة على الأقل.'), { type: 'info' });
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
      toast(tt('Backup downloaded.', 'تم تنزيل النسخة الاحتياطية.'), { type: 'success' });
      return;
    }
    if (event.target.closest('[data-reset-demo]')) {
      confirmDialog({
        title: tt('Reset all demo data?', 'إعادة تعيين كل بيانات العرض؟'),
        message: tt('This restores the seeded menu, staff, orders and shifts, and clears the current cart. Any changes you made in this browser will be lost.', 'سيتم استعادة المنيو والموظفين والطلبات والورديات الأصلية ومسح السلة الحالية. أي تغييرات في المتصفح ستفقد.'),
        confirmLabel: tt('Reset demo', 'إعادة العرض'),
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
        toast(tt('Demo data reset.', 'تمت إعادة تعيين بيانات العرض.'), { type: 'success' });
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
      toast(toggle.checked ? tt('Coupon activated.', 'تم تفعيل الكوبون.') : tt('Coupon paused.', 'تم إيقاف الكوبون.'), { type: 'success' });
    }
  };
  root.addEventListener('change', changeHandler);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!canEdit) return;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    if (!name) {
      toast(tt('Restaurant name is required.', 'اسم المطعم مطلوب.'), { type: 'error' });
      form.querySelector('[name="name"]')?.focus();
      return;
    }
    const areaRows = [...areas.querySelectorAll('[data-area-row]')].map((row) => ({
      id: row.dataset.areaId,
      name: row.querySelector('[data-area-name]').value.trim(),
      nameAr: row.querySelector('[data-area-name-ar]').value.trim(),
      fee: Number(row.querySelector('[data-area-fee]').value) || 0,
    })).filter((area) => area.name);
    if (!areaRows.length) {
      toast(tt('Add at least one delivery area.', 'أضف منطقة توصيل واحدة على الأقل.'), { type: 'error' });
      return;
    }
    const minOrder = Math.max(0, Number(data.get('minOrder')) || 0);
    const freeOver = Math.max(0, Number(data.get('freeOver')) || 0);
    const taxRate = Math.min(100, Math.max(0, Number(data.get('taxRate')) || 0));
    const result = saveRestaurant({
      name,
      nameAr: String(data.get('nameAr') || ''),
      tagline: String(data.get('tagline') || ''),
      taglineAr: String(data.get('taglineAr') || ''),
      description: String(data.get('description') || ''),
      descriptionAr: String(data.get('descriptionAr') || ''),
      logoUrl: String(data.get('logoUrl') || '').trim(),
      phone: String(data.get('phone') || ''),
      whatsapp: String(data.get('whatsapp') || '').replace(/\D/g, ''),
      address: String(data.get('address') || ''),
      addressAr: String(data.get('addressAr') || ''),
      mapUrl: String(data.get('mapUrl') || ''),
      hours: String(data.get('hours') || ''),
      hoursAr: String(data.get('hoursAr') || ''),
      closingNote: String(data.get('closingNote') || ''),
      closingNoteAr: String(data.get('closingNoteAr') || ''),
      instagram: String(data.get('instagram') || ''),
      facebook: String(data.get('facebook') || ''),
      heroKicker: String(data.get('heroKicker') || ''),
      heroKickerAr: String(data.get('heroKickerAr') || ''),
      heroTitle: String(data.get('heroTitle') || ''),
      heroTitleAr: String(data.get('heroTitleAr') || ''),
      heroSub: String(data.get('heroSub') || ''),
      heroSubAr: String(data.get('heroSubAr') || ''),
      announcement: String(data.get('announcement') || ''),
      announcementAr: String(data.get('announcementAr') || ''),
      isOpen: data.get('isOpen') === 'on',
      temporaryClosed: data.get('temporaryClosed') === 'on',
      closureMessage: String(data.get('closureMessage') || ''),
      closureMessageAr: String(data.get('closureMessageAr') || ''),
      prepTime: String(data.get('prepTime') || ''),
      prepTimeAr: String(data.get('prepTimeAr') || ''),
      taxNumber: String(data.get('taxNumber') || ''),
      taxMode: String(data.get('taxMode') || 'inclusive'),
      taxNote: String(data.get('taxNote') || ''),
      taxNoteAr: String(data.get('taxNoteAr') || ''),
      receipt: {
        ...(state.restaurant.receipt || {}),
        printerModel: String(data.get('printerModel') || '').trim(),
        connection: String(data.get('printerConnection') || 'USB'),
        paperWidth: String(data.get('paperWidth') || '80'),
        autoPrint: data.get('autoPrint') === 'on',
        customerFooter: String(data.get('customerFooter') || ''),
        customerFooterAr: String(data.get('customerFooterAr') || ''),
        restaurantFooter: String(data.get('restaurantFooter') || ''),
        restaurantFooterAr: String(data.get('restaurantFooterAr') || ''),
      },
      taxRate,
      delivery: {
        ...state.restaurant.delivery,
        areas: areaRows,
        minOrder,
        freeOver,
        eta: String(data.get('eta') || '35–45 min'),
        etaAr: String(data.get('etaAr') || ''),
        mode: String(data.get('deliveryMode') || 'areas'),
        flatFee: Math.max(0, Number(data.get('flatFee')) || 0),
      },
      notifications: {
        ...state.restaurant.notifications,
        sound: data.get('sound') === 'on',
        visual: data.get('visual') === 'on',
        delayMinutes: Math.max(5, Number(data.get('delayMinutes')) || 15),
      },
    });
    if (!result.ok) {
      toast(result.message, { type: 'error' });
      return;
    }
    toast(tt('Settings saved. The website and POS now use the new values.', 'تم حفظ الإعدادات. الموقع والكاشير يستخدمان القيم الجديدة.'), { type: 'success' });
  });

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
          paintCoupons();
        });
      },
    });
  }

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (meta.type === 'coupons.updated' || meta.type === 'sync') paintCoupons();
    if (meta.type === 'errors.cleared' || meta.type === 'sync') paintErrors();
  });

  return () => {
    root.removeEventListener('click', clickHandler);
    root.removeEventListener('change', changeHandler);
    unsubscribe();
  };
}
