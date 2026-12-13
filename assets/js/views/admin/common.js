import { icon } from '../../icons.js';
import { openModal, toast } from '../../ui.js';
import { currentStaff, getStaff, getOpenShift, openShift } from '../../store.js';
import { ROLE_META, PAYMENT_METHODS } from '../../data.js';
import { esc, money, moneyShort, sum } from '../../utils.js';
import { tt, labelOf, itemText, langLocale } from '../../i18n.js';

export const CHART_COLORS = ['#b83a2a', '#e5a23b', '#5f7440', '#3f6b7d', '#8f6a4d', '#c76a52'];

export function kpiCard({ label, value, meta = '', iconName = 'chart', tone = 'brick', delta = null, deltaLabel = '' }) {
  return `
    <article class="kpi-card kpi-card--${tone}">
      <div class="kpi-card__top">
        <span class="kpi-card__icon">${icon(iconName, 19)}</span>
        ${delta !== null ? `<span class="delta ${delta >= 0 ? 'delta--up' : 'delta--down'}">${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta).toFixed(1)}%${deltaLabel ? `<small>${esc(deltaLabel)}</small>` : ''}</span>` : ''}
      </div>
      <span class="kpi-card__label">${esc(label)}</span>
      <strong class="kpi-card__value">${value}</strong>
      ${meta ? `<span class="kpi-card__meta">${esc(meta)}</span>` : ''}
    </article>
  `;
}

export function barChart({ labels, values, height = 190, color = '#b83a2a', valuePrefix = '' }) {
  const W = 680;
  const H = height;
  const padL = 62;
  const padR = 10;
  const padT = 18;
  const padB = 34;
  const max = Math.max(...values, 1);
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const slot = innerW / Math.max(values.length, 1);
  const barW = Math.min(44, slot * 0.58);
  const gridLines = [0.25, 0.5, 0.75, 1].map((f) => {
    const y = padT + innerH - innerH * f;
    return `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="#e9dfd1" stroke-width="1" stroke-dasharray="3 5"/>
      <text x="4" y="${y + 3}" font-size="10" fill="#9a8c7e">${esc(valuePrefix)}${Number(Math.round(max * f)).toLocaleString(langLocale())}</text>`;
  }).join('');
  const labelEvery = Math.max(1, Math.ceil(labels.length / 11));
  const bars = values.map((value, i) => {
    const x = padL + slot * i + (slot - barW) / 2;
    const h = Math.max(2, (value / max) * innerH);
    const y = padT + innerH - h;
    const label = labels[i] || '';
    const showLabel = i % labelEvery === 0 || i === values.length - 1;
    return `
      <g class="chart-bar">
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${color}" opacity="${value ? 0.92 : 0.15}">
          <title>${esc(label)}: ${esc(valuePrefix)}${Number(value).toLocaleString('en-EG')}</title>
        </rect>
        ${showLabel ? `<text x="${x + barW / 2}" y="${H - 12}" text-anchor="middle" font-size="10.5" fill="#8b7c6e">${esc(label)}</text>` : ''}
      </g>
    `;
  }).join('');
  return `
    <div class="chart chart--bar">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">
        ${gridLines}
        ${bars}
      </svg>
    </div>
  `;
}

export function donutChart(segments, { centerLabel = '', centerValue = '' } = {}) {
  const total = sum(segments, (s) => s.value) || 1;
  let acc = 0;
  const stops = segments.map((segment, i) => {
    const start = (acc / total) * 100;
    acc += segment.value;
    const end = (acc / total) * 100;
    return `${segment.color || CHART_COLORS[i % CHART_COLORS.length]} ${start}% ${end}%`;
  }).join(', ');
  return `
    <div class="donut-wrap">
      <div class="donut" style="background: conic-gradient(${stops});">
        <div class="donut__hole">
          <strong>${centerValue || total}</strong>
          <span>${esc(centerLabel)}</span>
        </div>
      </div>
      <ul class="donut-legend">
        ${segments.map((segment, i) => `
          <li>
            <span class="donut-legend__dot" style="background:${segment.color || CHART_COLORS[i % CHART_COLORS.length]}"></span>
            <span>${esc(segment.label)}</span>
            <strong>${segment.display ?? segment.value}</strong>
          </li>
        `).join('')}
      </ul>
    </div>
  `;
}

export function miniBars(values, color = '#b83a2a') {
  const max = Math.max(...values, 1);
  return `
    <span class="mini-bars">
      ${values.map((value) => `<span style="height:${Math.max(8, (value / max) * 100)}%;background:${color}"></span>`).join('')}
    </span>
  `;
}

export function nextAction(order) {
  switch (order.status) {
    case 'new':
      return { status: 'accepted', label: tt('Accept order', 'قبول الطلب'), icon: 'check' };
    case 'accepted':
      return { status: 'preparing', label: tt('Start preparing', 'بدء التحضير'), icon: 'flame' };
    case 'preparing':
      return { status: 'ready', label: tt('Mark ready', 'تحديد كجاهز'), icon: 'checkCircle' };
    case 'ready':
      return order.type === 'delivery'
        ? { status: 'out_for_delivery', label: tt('Hand to driver', 'تسليم للسواق'), icon: 'bike' }
        : { status: 'completed', label: tt('Mark picked up', 'تم الاستلام'), icon: 'checkCircle' };
    case 'out_for_delivery':
      return { status: 'completed', label: tt('Mark delivered', 'تم التوصيل'), icon: 'checkCircle' };
    default:
      return null;
  }
}

export function openShiftModal({ onOpened, title = tt('Open a new shift', 'فتح وردية جديدة'), subtitle = tt('Count the cash in the drawer before you start.', 'عدّ النقدية في الدرج قبل البدء.') } = {}) {
  const existing = getOpenShift();
  if (existing) {
    toast(tt(`A shift is already open for ${existing.staffName}.`, `توجد وردية مفتوحة بالفعل لـ ${existing.staffName}.`), { type: 'info' });
    onOpened?.(existing);
    return;
  }
  const me = currentStaff();
  const staff = getStaff().filter((s) => s.active && ['cashier', 'manager', 'owner'].includes(s.role));
  const canChoose = me && ['owner', 'manager'].includes(me.role);
  const { close } = openModal({
    title,
    subtitle,
    size: 'sm',
    iconName: 'cash',
    body: `
      <form class="stack-form" data-open-shift-form>
        ${canChoose ? `
          <label class="field">
            <span>${tt('Cashier', 'الكاشير')}</span>
            <select class="input" name="staffId">
              ${staff.map((s) => `<option value="${esc(s.id)}" ${s.id === me.id ? 'selected' : ''}>${esc(s.name)} — ${esc(labelOf(ROLE_META[s.role], s.role))}</option>`).join('')}
            </select>
          </label>
        ` : `<input type="hidden" name="staffId" value="${esc(me?.id || '')}">`}
        <label class="field">
          <span>${tt('Opening cash (EGP)', 'النقدية الافتتاحية (ج.م)')}</span>
          <input class="input" type="number" name="openingCash" min="0" step="1" value="500" required>
          <small>${tt('The float already in the drawer when the shift starts.', 'العملة الموجودة في الدرج عند بدء الوردية.')}</small>
        </label>
        <p class="form-hint">${icon('info', 14)} ${tt('The cashier will close this shift at the end of the day and count the drawer.', 'سيغلق الكاشير الوردية آخر اليوم ويعدّ الدرج.')}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-cancel>${tt('Cancel', 'إلغاء')}</button>
          <button type="submit" class="btn btn--primary">${icon('play', 15)} ${tt('Open shift', 'فتح الوردية')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-cancel]').addEventListener('click', closeModal);
      overlay.querySelector('[data-open-shift-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(event.target);
        const result = openShift({
          staffId: String(data.get('staffId') || me?.id),
          openingCash: Number(data.get('openingCash')),
        });
        if (!result.ok) {
          toast(result.message, { type: 'error' });
          return;
        }
        toast(tt('Shift opened. Good luck!', 'تم فتح الوردية. بالتوفيق!'), { type: 'success' });
        closeModal();
        onOpened?.(result.shift);
      });
    },
  });
  return close;
}

export function orderItemsSummary(order, { max = 3 } = {}) {
  const names = order.items.slice(0, max).map((item) => `${item.qty}× ${itemText(item)}`);
  const rest = order.items.length - max;
  return names.join(', ') + (rest > 0 ? tt(` +${rest} more`, ` +${rest} أخرى`) : '');
}

export function paymentMethodLabel(method) {
  return labelOf(PAYMENT_METHODS[method], method);
}

export function daySeries(orders, start, end) {
  const days = [];
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  const limit = new Date(end);
  limit.setHours(23, 59, 59, 999);
  let guard = 0;
  while (cursor <= limit && guard < 40) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    const dayOrders = orders.filter((o) => {
      const d = new Date(o.createdAt);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === key;
    });
    days.push({
      key,
      label: new Intl.DateTimeFormat(langLocale(), { weekday: 'short' }).format(cursor),
      date: new Date(cursor),
      orders: dayOrders.length,
      sales: sum(dayOrders.filter((o) => o.status !== 'cancelled' && o.payment.status === 'paid'), (o) => o.total),
    });
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return days;
}

export function relativeDelta(current, previous) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function moneyCell(value) {
  return `<strong>${money(value)}</strong>`;
}

export function shortMoney(value) {
  return moneyShort(value);
}
