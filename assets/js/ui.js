import { STATUS, PAYMENT_STATUS, PAYMENT_METHODS, ORDER_TYPES, SOURCES } from './data.js';
import { getRestaurant, getState } from './store.js';
import { icon } from './icons.js';
import { esc, money, fmtDateTime, fmtTime, normPhone } from './utils.js';
import {
  isArabic, labelOf, pickText, tt, itemText, itemOptionText, customerNameText, orderAddressText, customerNoteText, preferredTimeText,
} from './i18n.js';

export function toast(message, options = {}) {
  const stack = document.getElementById('toasts');
  if (!stack) return;
  const type = options.type || 'success';
  const icons = { success: 'checkCircle', error: 'alert', info: 'info' };
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `
    <span class="toast__icon">${icon(icons[type] || 'info', 18)}</span>
    <div class="toast__copy">
      ${options.title ? `<strong>${esc(options.title)}</strong>` : ''}
      <span>${esc(message)}</span>
    </div>
    <button class="toast__close" type="button" aria-label="${tt('Dismiss', 'إغلاق')}">${icon('x', 15)}</button>
  `;
  stack.appendChild(el);
  const remove = () => {
    el.classList.add('toast--out');
    setTimeout(() => el.remove(), 220);
  };
  el.querySelector('.toast__close').addEventListener('click', remove);
  setTimeout(remove, options.timeout || 4200);
}

function syncScrollLock() {
  const hasOverlay = document.querySelectorAll('.overlay').length > 0;
  document.body.classList.toggle('no-scroll', hasOverlay);
}

function focusableElements(container) {
  return [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null || el === document.activeElement);
}

function trapFocus(event, container) {
  if (event.key !== 'Tab') return;
  const items = focusableElements(container);
  if (!items.length) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (document.activeElement === container) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

let overlaySeq = 0;
const overlayStack = [];

export function closeAllOverlays() {
  document.querySelectorAll('.overlay').forEach((el) => {
    if (typeof el._close === 'function') el._close();
    else el.remove();
  });
  syncScrollLock();
}

export function openModal({ title, subtitle = '', body = '', footer = '', size = 'md', onMount, onClose, closeOnBackdrop = true, iconName = '' }) {
  const previouslyFocused = document.activeElement;
  const titleId = `modal-title-${++overlaySeq}`;
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="modal modal--${size}" role="dialog" aria-modal="true" aria-labelledby="${titleId}" tabindex="-1">
      <header class="modal__head">
        <div class="modal__heading">
          ${iconName ? `<span class="modal__icon">${icon(iconName, 22)}</span>` : ''}
          <div>
            <h2 id="${titleId}">${esc(title)}</h2>
            ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
          </div>
        </div>
        <button type="button" class="icon-btn modal__close" aria-label="${tt('Close', 'إغلاق')}">${icon('x', 18)}</button>
      </header>
      <div class="modal__body">${body}</div>
      ${footer ? `<footer class="modal__foot">${footer}</footer>` : ''}
    </div>
  `;
  document.getElementById('overlays').appendChild(overlay);
  overlayStack.push(overlay);
  syncScrollLock();
  const modalEl = overlay.querySelector('.modal');
  requestAnimationFrame(() => modalEl.focus({ preventScroll: true }));

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.classList.add('overlay--closing');
    setTimeout(() => {
      const index = overlayStack.indexOf(overlay);
      if (index >= 0) overlayStack.splice(index, 1);
      overlay.remove();
      syncScrollLock();
    }, 160);
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
    if (previouslyFocused && typeof previouslyFocused.focus === 'function' && document.contains(previouslyFocused)) {
      requestAnimationFrame(() => previouslyFocused.focus({ preventScroll: true }));
    }
  };
  const onKey = (event) => {
    if (overlayStack[overlayStack.length - 1] !== overlay) return;
    if (event.key === 'Escape') close();
    else trapFocus(event, modalEl);
  };
  overlay._close = close;
  document.addEventListener('keydown', onKey);
  overlay.querySelector('.modal__close').addEventListener('click', close);
  if (closeOnBackdrop) {
    overlay.addEventListener('mousedown', (event) => {
      if (event.target === overlay) close();
    });
  }
  const mounted = onMount?.(overlay, close);
  return { overlay, close, mounted };
}

export function openPanel({ title, body = '', footer = '', iconName = '', width = 'md', onMount, onClose }) {
  const previouslyFocused = document.activeElement;
  const titleId = `panel-title-${++overlaySeq}`;
  const overlay = document.createElement('div');
  overlay.className = 'overlay overlay--panel';
  overlay.innerHTML = `
    <aside class="panel panel--${width}" role="dialog" aria-modal="true" aria-labelledby="${titleId}" tabindex="-1">
      <header class="panel__head">
        <div class="panel__heading">
          ${iconName ? `<span class="panel__icon">${icon(iconName, 20)}</span>` : ''}
          <h2 id="${titleId}">${esc(title)}</h2>
        </div>
        <button type="button" class="icon-btn panel__close" aria-label="${tt('Close', 'إغلاق')}">${icon('x', 18)}</button>
      </header>
      <div class="panel__body">${body}</div>
      ${footer ? `<footer class="panel__foot">${footer}</footer>` : ''}
    </aside>
  `;
  document.getElementById('overlays').appendChild(overlay);
  overlayStack.push(overlay);
  syncScrollLock();
  requestAnimationFrame(() => {
    overlay.classList.add('overlay--visible');
    overlay.querySelector('.panel').focus({ preventScroll: true });
  });

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.classList.remove('overlay--visible');
    setTimeout(() => {
      const index = overlayStack.indexOf(overlay);
      if (index >= 0) overlayStack.splice(index, 1);
      overlay.remove();
      syncScrollLock();
    }, 180);
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
    if (previouslyFocused && typeof previouslyFocused.focus === 'function' && document.contains(previouslyFocused)) {
      requestAnimationFrame(() => previouslyFocused.focus({ preventScroll: true }));
    }
  };
  const onKey = (event) => {
    if (overlayStack[overlayStack.length - 1] !== overlay) return;
    if (event.key === 'Escape') close();
    else trapFocus(event, overlay.querySelector('.panel'));
  };
  overlay._close = close;
  document.addEventListener('keydown', onKey);
  overlay.querySelector('.panel__close').addEventListener('click', close);
  overlay.addEventListener('mousedown', (event) => {
    if (event.target === overlay) close();
  });
  onMount?.(overlay, close);
  return { overlay, close, bodyEl: overlay.querySelector('.panel__body'), footEl: overlay.querySelector('.panel__foot') };
}

export function confirmDialog({ title = tt('Are you sure?', 'هل أنت متأكد؟'), message = '', confirmLabel = tt('Confirm', 'تأكيد'), cancelLabel = tt('Cancel', 'إلغاء'), danger = false }) {
  return new Promise((resolve) => {
    let settled = false;
    const { close } = openModal({
      title,
      size: 'sm',
      body: `<p class="dialog-copy">${message}</p>`,
      footer: `
        <button type="button" class="btn btn--ghost" data-cancel>${esc(cancelLabel)}</button>
        <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-confirm>${esc(confirmLabel)}</button>
      `,
      onMount(overlay) {
        overlay.querySelector('[data-cancel]').addEventListener('click', () => {
          settled = true;
          close();
          resolve(false);
        });
        overlay.querySelector('[data-confirm]').addEventListener('click', () => {
          settled = true;
          close();
          resolve(true);
        });
      },
      onClose() {
        if (!settled) resolve(false);
      },
    });
  });
}

export function statusBadge(status, options = {}) {
  const key = options.rejected ? 'rejected' : status;
  const meta = STATUS[key] || { label: status, tone: 'slate' };
  return `<span class="badge badge--${meta.tone}"><span class="badge__dot"></span>${esc(labelOf(meta, status))}</span>`;
}

export function paymentBadge(status) {
  const meta = PAYMENT_STATUS[status] || { label: status, tone: 'slate' };
  return `<span class="badge badge--soft badge--${meta.tone}">${esc(labelOf(meta, status))}</span>`;
}

export function sourceBadge(source) {
  const meta = SOURCES[source];
  return `<span class="badge badge--soft badge--slate">${icon(meta?.icon || 'monitor', 13)}${esc(labelOf(meta, source))}</span>`;
}

export function typeLabel(type) {
  return labelOf(ORDER_TYPES[type], type);
}

export function paymentLabel(method) {
  return labelOf(PAYMENT_METHODS[method], method);
}

export function taxLabel() {
  return getRestaurant().taxMode === 'inclusive'
    ? tt('Tax (included)', 'الضريبة (شاملة)')
    : tt('Tax', 'الضريبة');
}

export function emptyState({ iconName = 'info', title = tt('Nothing here yet', 'لا يوجد شيء بعد'), text = '', action = '' } = {}) {
  return `
    <div class="empty">
      <span class="empty__icon">${icon(iconName, 26)}</span>
      <h3>${esc(title)}</h3>
      ${text ? `<p>${esc(text)}</p>` : ''}
      ${action}
    </div>
  `;
}

export function optionsSummary(options = []) {
  if (!options.length) return '';
  return options.map((o) => esc(itemOptionText(o)) + (o.price ? ` (+${money(o.price)})` : '')).join(' · ');
}

export function shiftReference(order) {
  if (!order?.shiftId) return '';
  const clean = String(order.shiftId).replace(/^shift_/i, '').replace(/[^a-z0-9]/gi, '');
  return `SHIFT-${(clean || 'UNKNOWN').slice(-6).toUpperCase()}`;
}

function receiptCopy(order, kind) {
  const restaurant = getRestaurant();
  const receipt = restaurant.receipt || {};
  const inclusiveTax = restaurant.taxMode === 'inclusive';
  const shift = getState().shifts.find((s) => s.id === order.shiftId);
  const isCustomer = kind === 'customer';
  const isInternal = kind === 'internal';
  const copyLabel = isCustomer
    ? tt('CUSTOMER RECEIPT', 'إيصال العميل')
    : isInternal
      ? tt('INTERNAL ORDER COPY', 'نسخة داخلية للطلب')
      : tt('RESTAURANT COPY', 'نسخة المطعم');
  const copyFooter = isCustomer
    ? (receipt.customerFooter || restaurant.receiptFooter)
    : (receipt.restaurantFooter || restaurant.receiptFooter);
  const copyFooterAr = isCustomer
    ? (receipt.customerFooterAr || restaurant.receiptFooterAr)
    : (receipt.restaurantFooterAr || restaurant.receiptFooterAr);
  const rows = order.items.map((item) => `
    <tr>
      <td class="qty">${item.qty}×</td>
      <td>
        <div class="item-name">${esc(itemText(item))}</div>
        ${item.options?.length ? `<div class="item-opts">${optionsSummary(item.options)}</div>` : ''}
        ${item.notes ? `<div class="item-opts">${tt('Note', 'ملاحظة')}: ${esc(item.notes)}</div>` : ''}
      </td>
      <td class="amount">${money(item.lineTotal)}</td>
    </tr>
  `).join('');
  const sourceRef = order.sourceRef
    ? `<div class="meta"><div>${order.source === 'talabat' ? 'Talabat' : tt('Reference', 'المرجع')}</div><div>${esc(order.sourceRef)}</div></div>`
    : '';
  const settlement = order.payment.settlement
    ? `<div class="meta"><div>${tt('Settlement', 'التسوية')}</div><div>${esc(tt('Talabat', 'طلبات'))} · ${esc(order.payment.settlement.status === 'settled' ? tt('Settled', 'تمت التسوية') : order.payment.settlement.status === 'cancelled' ? tt('Cancelled', 'ملغاة') : tt('Pending', 'معلقة'))}</div></div>`
    : '';
  return `
    <section class="copy">
      <div class="copy-label">${copyLabel}</div>
      <div class="brand">
        <h1>${esc(pickText(restaurant, 'name'))}</h1>
        <p>${esc(pickText(restaurant, 'tagline'))}</p>
        <p>${esc(pickText(restaurant, 'address'))}</p>
        <p>${esc(restaurant.phone)}</p>
      </div>
      <div class="rule"></div>
      <div class="meta"><div><strong>${esc(order.number)}</strong></div><div>${esc(fmtDateTime(order.createdAt))}</div></div>
      <div class="meta"><div>${esc(labelOf(SOURCES[order.source], order.source))} · ${esc(typeLabel(order.type))}</div><div>${esc(order.rejected ? tt('Rejected', 'مرفوض') : labelOf(STATUS[order.status], order.status))}</div></div>
      ${sourceRef}
      ${order.preferredTime ? `<div class="meta"><div>${tt('Preferred time', 'الوقت المطلوب')}</div><div>${esc(preferredTimeText(order.preferredTime))}</div></div>` : ''}
      <div class="rule"></div>
      ${isCustomer ? '' : `
        <div class="meta"><div>${tt('Customer', 'العميل')}</div><div>${esc(customerNameText(order.customer) || tt('Guest', 'ضيف'))}</div></div>
        ${order.customer.phone ? `<div class="meta"><div>${tt('Phone', 'الهاتف')}</div><div>${esc(order.customer.phone)}</div></div>` : ''}
        ${order.customer.address ? `<div class="address">${esc(orderAddressText(order, restaurant))}</div>` : ''}
      `}
      <table>${rows}</table>
      <div class="rule"></div>
      <div class="totals">
        <div><span>${tt('Subtotal', 'المجموع الفرعي')}</span><span>${money(order.subtotal)}</span></div>
        ${order.discount ? `<div><span>${tt('Discount', 'الخصم')} (${esc(isArabic() && order.discount.codeAr ? order.discount.codeAr : order.discount.code)})</span><span>−${money(order.discount.amount)}</span></div>` : ''}
        ${order.deliveryFee ? `<div><span>${tt('Delivery', 'التوصيل')}</span><span>${money(order.deliveryFee)}</span></div>` : ''}
        ${order.tax ? `<div><span>${inclusiveTax ? tt('Tax (included)', 'الضريبة (شاملة)') : tt('Tax', 'الضريبة')}</span><span>${money(order.tax)}</span></div>` : ''}
        <div class="grand"><span>${tt('TOTAL', 'الإجمالي')}</span><span>${money(order.total)}</span></div>
      </div>
      ${order.tax && (restaurant.taxNote || restaurant.taxNoteAr) ? `<div class="note">${esc(pickText(restaurant, 'taxNote'))}</div>` : ''}
      <div class="rule"></div>
      <div class="meta"><div>${tt('Payment', 'الدفع')}</div><div>${esc(paymentLabel(order.payment.method))} · ${esc(labelOf(PAYMENT_STATUS[order.payment.status], order.payment.status))}</div></div>
      ${order.payment.reference ? `<div class="meta"><div>${tt('Payment reference', 'مرجع الدفع')}</div><div>${esc(order.payment.reference)}</div></div>` : ''}
      ${order.payment.terminalRef ? `<div class="meta"><div>${tt('Terminal reference', 'مرجع الماكينة')}</div><div>${esc(order.payment.terminalRef)}</div></div>` : ''}
      ${order.payment.refundReference ? `<div class="meta"><div>${tt('Refund reference', 'مرجع الاسترداد')}</div><div>${esc(order.payment.refundReference)}</div></div>` : ''}
      ${order.payment.refundChannel ? `<div class="meta"><div>${tt('Refund channel', 'قناة الاسترداد')}</div><div>${esc(order.payment.refundChannel === 'paymob' ? tt('Paymob (demo)', 'Paymob (تجريبي)') : tt('Recorded manually', 'مسجل يدويًا'))}</div></div>` : ''}
      ${settlement}
      ${isCustomer ? '' : `
        <div class="rule"></div>
        <div class="meta"><div>${tt('Cashier / staff', 'الكاشير / الموظف')}</div><div>${esc(isArabic() ? order.createdByNameAr || order.createdBy : order.createdBy || tt('Website', 'الموقع'))}</div></div>
        ${shift ? `<div class="meta"><div>${tt('Shift', 'الوردية')}</div><div>${esc(shiftReference(order))} · ${esc(shift.staffName)}</div></div>` : ''}
        ${isInternal && order.source === 'website' ? `<div class="note">${tt('Online order — the customer received an online confirmation. Keep this copy for restaurant records.', 'طلب أونلاين — استلم العميل تأكيدًا إلكترونيًا. احتفظ بهذه النسخة لسجلات المطعم.')}</div>` : ''}
        ${isInternal && order.source === 'talabat' ? `<div class="note">${tt('Talabat issues the customer receipt. This is the restaurant internal copy.', 'طلبات تصدر إيصال العميل. هذه نسخة المطعم الداخلية.')}</div>` : ''}
        ${!isCustomer ? `<div class="note">${tt('Reprinting this copy never creates a new order or payment.', 'إعادة طباعة هذه النسخة لا تنشئ طلبًا أو دفعة جديدة.')}</div>` : ''}
      `}
      ${order.customer.notes ? `<div class="address">${tt('Customer note', 'ملاحظة العميل')}: ${esc(customerNoteText(order))}</div>` : ''}
      ${restaurant.taxNumber ? `<div class="meta"><div>${tt('Tax number', 'الرقم الضريبي')}</div><div>${esc(restaurant.taxNumber)}</div></div>` : ''}
      <div class="barcode">*${esc(order.number)}*</div>
      <div class="thanks">${esc(tt(copyFooter, copyFooterAr))}<br>@kebdahouse</div>
    </section>
  `;
}

export function printReceipt(order, options = {}) {
  const mode = options.mode || (order.source === 'pos' ? 'both' : order.source === 'talabat' ? 'internal' : 'internal');
  const kinds = mode === 'both' ? ['customer', 'restaurant'] : [mode];
  const copies = kinds.map((kind) => receiptCopy(order, kind)).join('');
  const rtl = isArabic();
  const receiptConfig = getRestaurant().receipt || {};
  const paperMm = receiptConfig.paperWidth === '58' ? 58 : 80;
  const bodyMm = paperMm === 58 ? 54 : 76;
  const html = `<!doctype html>
  <html lang="${rtl ? 'ar' : 'en'}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${tt('Receipt', 'إيصال')} ${esc(order.number)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: ${rtl ? "'Cairo', 'Segoe UI', Tahoma, sans-serif" : "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"}; color: #111; width: ${bodyMm}mm; margin: 0 auto; padding: 4mm; font-size: ${rtl ? '11.5px' : '11px'}; line-height: 1.5; }
    .copy { page-break-after: always; }
    .copy:last-child { page-break-after: auto; }
    .copy-label { text-align: center; font-weight: 800; font-size: 10px; letter-spacing: 1.5px; border: 1px solid #222; padding: 3px 0; margin-bottom: 8px; }
    h1 { font-size: 20px; text-align: center; margin: 0 0 2px; letter-spacing: 1px; }
    .brand { text-align: center; margin-bottom: 10px; }
    .brand p { margin: 1px 0; font-size: 10px; }
    .rule { border-top: 1px dashed #333; margin: 8px 0; }
    .meta { display: flex; justify-content: space-between; gap: 8px; }
    .meta div { max-width: 60%; }
    .meta div:last-child { text-align: ${rtl ? 'left' : 'right'}; direction: ltr; unicode-bidi: isolate; }
    table { width: 100%; border-collapse: collapse; }
    td { vertical-align: top; padding: 3px 0; }
    td.qty { width: 24px; white-space: nowrap; }
    td.amount { text-align: ${rtl ? 'left' : 'right'}; white-space: nowrap; padding-${rtl ? 'right' : 'left'}: 6px; direction: ltr; }
    .item-name { font-weight: 700; }
    .item-opts { font-size: 9.5px; color: #444; }
    .totals { margin-top: 8px; }
    .totals div { display: flex; justify-content: space-between; padding: 2px 0; }
    .totals .grand { font-size: 15px; font-weight: 800; border-top: 1px dashed #333; margin-top: 5px; padding-top: 6px; }
    .address { margin-top: 4px; }
    .note { margin-top: 7px; font-size: 9.5px; color: #444; border-top: 1px dotted #999; padding-top: 5px; }
    .thanks { text-align: center; margin-top: 10px; font-size: 10px; }
    .barcode { text-align: center; letter-spacing: 2px; font-size: 12px; margin-top: 6px; direction: ltr; }
    @page { size: ${paperMm}mm auto; margin: 0; }
  </style></head>
  <body>${copies}</body></html>`;
  printHtml(html);
}

export function openReceiptOptions(order) {
  const isPos = order.source === 'pos';
  openModal({
    title: tt(`Print ${order.number}`, `طباعة ${order.number}`),
    subtitle: isPos
      ? tt('Customer receipt and restaurant copy share the same totals. Reprints never create a new sale.', 'إيصال العميل ونسخة المطعم لهما نفس الإجماليات. إعادة الطباعة لا تنشئ بيعًا جديدًا.')
      : order.source === 'talabat'
        ? tt('Talabat issues the customer receipt; the restaurant can print an internal copy.', 'طلبات تصدر إيصال العميل؛ المطعم يمكنه طباعة نسخة داخلية.')
        : tt('Customers receive an online confirmation; the restaurant can print an internal copy.', 'العميل يستلم تأكيدًا إلكترونيًا؛ المطعم يمكنه طباعة نسخة داخلية.'),
    size: 'sm',
    iconName: 'printer',
    body: `
      <p class="form-hint">${icon('info', 14)} ${tt('The Paymob terminal slip and any kitchen preparation ticket are separate documents, not part of these two copies.', 'إيصال ماكينة Paymob وتذكرة تحضير المطبخ مستندان منفصلان، وليسا جزءًا من هاتين النسختين.')}</p>
      <div class="receipt-options">
        ${isPos ? `
          <button type="button" class="receipt-option receipt-option--primary" data-print-mode="both">
            ${icon('printer', 18)}<span><strong>${tt('Print both copies', 'طباعة النسختين')}</strong><small>${tt('Customer receipt + restaurant copy', 'إيصال العميل + نسخة المطعم')}</small></span>
          </button>
        ` : ''}
        ${order.source !== 'talabat' ? `
          <button type="button" class="receipt-option" data-print-mode="customer">
            ${icon('receipt', 18)}<span><strong>${tt('Customer receipt', 'إيصال العميل')}</strong><small>${tt('Items, totals and payment', 'الأصناف والإجمالي والدفع')}</small></span>
          </button>
        ` : ''}
        <button type="button" class="receipt-option" data-print-mode="${order.source === 'pos' ? 'restaurant' : 'internal'}">
          ${icon('clipboard', 18)}<span><strong>${order.source === 'pos' ? tt('Restaurant copy', 'نسخة المطعم') : tt('Internal copy', 'نسخة داخلية')}</strong><small>${tt('Cashier, shift and payment reference', 'الكاشير والوردية ومرجع الدفع')}</small></span>
        </button>
      </div>
    `,
    onMount(overlay, close) {
      overlay.querySelectorAll('[data-print-mode]').forEach((button) => {
        button.addEventListener('click', () => {
          printReceipt(order, { mode: button.dataset.printMode });
          close();
        });
      });
    },
  });
}

export function printHtml(html) {
  const root = document.getElementById('print-root');
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.setAttribute('aria-hidden', 'true');
  root.appendChild(frame);
  const doc = frame.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
  const run = () => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } catch (err) {
      console.error('Print failed', err);
    }
    setTimeout(() => frame.remove(), 3000);
  };
  if (doc.readyState === 'complete') setTimeout(run, 200);
  else frame.onload = () => setTimeout(run, 200);
}

export function whatsappLink(phone, text = '') {
  const clean = normPhone(phone).replace(/^0/, '20');
  return `https://wa.me/${clean}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function avatar(name, tone = '') {
  const letters = String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  return `<span class="avatar ${tone ? `avatar--${tone}` : ''}">${esc(letters)}</span>`;
}

export function pageLoading() {
  return `<div class="page-loading"><span class="loader"></span><p>Loading…</p></div>`;
}

export function tinyDot(color) {
  return `<span class="tiny-dot" style="background:${color}"></span>`;
}

export function relativeStatusTime(order, status) {
  const entry = order.statusHistory?.find((h) => h.status === status);
  return entry ? fmtTime(entry.at) : '';
}
