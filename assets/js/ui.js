import { STATUS, PAYMENT_STATUS, PAYMENT_METHODS, ORDER_TYPES, SOURCES } from './data.js';
import { getRestaurant } from './store.js';
import { icon } from './icons.js';
import { esc, money, fmtDateTime, fmtTime, normPhone } from './utils.js';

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
    <button class="toast__close" type="button" aria-label="Dismiss">${icon('x', 15)}</button>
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
        <button type="button" class="icon-btn modal__close" aria-label="Close">${icon('x', 18)}</button>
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
        <button type="button" class="icon-btn panel__close" aria-label="Close">${icon('x', 18)}</button>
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

export function confirmDialog({ title = 'Are you sure?', message = '', confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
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

export function statusBadge(status) {
  const meta = STATUS[status] || { label: status, tone: 'slate' };
  return `<span class="badge badge--${meta.tone}"><span class="badge__dot"></span>${esc(meta.label)}</span>`;
}

export function paymentBadge(status) {
  const meta = PAYMENT_STATUS[status] || { label: status, tone: 'slate' };
  return `<span class="badge badge--soft badge--${meta.tone}">${esc(meta.label)}</span>`;
}

export function sourceBadge(source) {
  return `<span class="badge badge--soft badge--slate">${icon(SOURCES[source]?.icon || 'monitor', 13)}${esc(SOURCES[source]?.label || source)}</span>`;
}

export function typeLabel(type) {
  return ORDER_TYPES[type]?.label || type;
}

export function paymentLabel(method) {
  return PAYMENT_METHODS[method]?.label || method;
}

export function emptyState({ iconName = 'info', title = 'Nothing here yet', text = '', action = '' } = {}) {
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
  return options.map((o) => esc(o.choiceName) + (o.price ? ` (+${money(o.price)})` : '')).join(' · ');
}

export function printReceipt(order) {
  const restaurant = getRestaurant();
  const rows = order.items.map((item) => `
    <tr>
      <td class="qty">${item.qty}×</td>
      <td>
        <div class="item-name">${esc(item.name)}</div>
        ${item.options?.length ? `<div class="item-opts">${optionsSummary(item.options)}</div>` : ''}
        ${item.notes ? `<div class="item-opts">Note: ${esc(item.notes)}</div>` : ''}
      </td>
      <td class="amount">${money(item.lineTotal)}</td>
    </tr>
  `).join('');
  const html = `<!doctype html>
  <html><head><meta charset="utf-8"><title>Receipt ${esc(order.number)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #111; width: 76mm; margin: 0 auto; padding: 4mm; font-size: 11px; line-height: 1.45; }
    h1 { font-size: 20px; text-align: center; margin: 0 0 2px; letter-spacing: 1px; }
    .brand { text-align: center; margin-bottom: 10px; }
    .brand p { margin: 1px 0; font-size: 10px; }
    .rule { border-top: 1px dashed #333; margin: 8px 0; }
    .meta { display: flex; justify-content: space-between; gap: 8px; }
    .meta div { white-space: nowrap; }
    table { width: 100%; border-collapse: collapse; }
    td { vertical-align: top; padding: 3px 0; }
    td.qty { width: 24px; white-space: nowrap; }
    td.amount { text-align: right; white-space: nowrap; padding-left: 6px; }
    .item-name { font-weight: 700; }
    .item-opts { font-size: 9.5px; color: #444; }
    .totals { margin-top: 8px; }
    .totals div { display: flex; justify-content: space-between; padding: 2px 0; }
    .totals .grand { font-size: 15px; font-weight: 800; border-top: 1px dashed #333; margin-top: 5px; padding-top: 6px; }
    .status { text-align: center; font-weight: 700; margin: 8px 0; text-transform: uppercase; letter-spacing: 1px; font-size: 10px; }
    .thanks { text-align: center; margin-top: 12px; font-size: 10px; }
    .barcode { text-align: center; letter-spacing: 2px; font-size: 12px; margin-top: 6px; }
    @page { size: 80mm auto; margin: 0; }
  </style></head>
  <body>
    <div class="brand">
      <h1>${esc((restaurant.name || 'Kebda House').toUpperCase())}</h1>
      <p>${esc(restaurant.tagline)}</p>
      <p>${esc(restaurant.address)}</p>
      <p>${esc(restaurant.phone)}</p>
    </div>
    <div class="rule"></div>
    <div class="meta"><div><strong>${esc(order.number)}</strong></div><div>${esc(fmtDateTime(order.createdAt))}</div></div>
    <div class="meta"><div>${esc(SOURCES[order.source]?.label || order.source)} · ${esc(typeLabel(order.type))}</div><div>${esc(order.customer.name || 'Guest')}</div></div>
    ${order.customer.phone ? `<div class="meta"><div>${esc(order.customer.phone)}</div><div>${esc(STATUS[order.status]?.label || order.status)}</div></div>` : ''}
    ${order.customer.address ? `<div style="margin-top:4px">${esc(order.customer.address)}${order.customer.area ? `, ${esc(order.customer.area)}` : ''}</div>` : ''}
    <div class="rule"></div>
    <table>${rows}</table>
    <div class="rule"></div>
    <div class="totals">
      <div><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
      ${order.discount ? `<div><span>Discount (${esc(order.discount.code)})</span><span>−${money(order.discount.amount)}</span></div>` : ''}
      ${order.deliveryFee ? `<div><span>Delivery</span><span>${money(order.deliveryFee)}</span></div>` : ''}
      ${order.tax ? `<div><span>Tax</span><span>${money(order.tax)}</span></div>` : ''}
      <div class="grand"><span>TOTAL</span><span>${money(order.total)}</span></div>
    </div>
    <div class="rule"></div>
    <div class="meta"><div>Payment</div><div>${esc(paymentLabel(order.payment.method))} · ${esc(PAYMENT_STATUS[order.payment.status]?.label || order.payment.status)}</div></div>
    ${order.customer.notes ? `<div style="margin-top:6px">Note: ${esc(order.customer.notes)}</div>` : ''}
    <div class="status">${esc(STATUS[order.status]?.label || order.status)}</div>
    <div class="barcode">*${esc(order.number)}*</div>
    <div class="thanks">Shukran! Thank you for eating with us.<br>Follow @kebdahouse</div>
  </body></html>`;
  printHtml(html);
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
    setTimeout(() => frame.remove(), 1000);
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
