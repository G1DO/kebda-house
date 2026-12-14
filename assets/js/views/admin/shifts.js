import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getShifts, getOpenShift, getShift, getShiftSummary, closeShift, addShiftMovement, currentStaff, subscribe, getState,
} from '../../store.js';
import { staffCan } from '../../data.js';
import { esc, money, fmtDateTime, fmtTime, timeAgo, fmtDuration } from '../../utils.js';
import { openModal, toast, emptyState } from '../../ui.js';
import { openShiftModal } from './common.js';
import { tt } from '../../i18n.js';

const MOVEMENT_NOTE_AR = {
  'Gas refill': 'تعبئة غاز',
  'Float top-up': 'زيادة عهدة',
  'End of day close': 'إغلاق نهاية اليوم',
};

function noteText(note) {
  if (!note) return tt('No note', 'بدون ملاحظة');
  return tt(note, MOVEMENT_NOTE_AR[note] || note);
}

function staffName(shift) {
  const member = getState().staff.find((s) => s.id === shift.staffId);
  return member?.nameAr || shift.staffName;
}

export function renderAdminShifts(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  const canManage = staffCan(me, 'shifts_manage');

  root.innerHTML = adminShell({
    active: 'shifts',
    title: tt('Shifts & cash', 'الورديات والنقدية'),
    subtitle: tt('Open the drawer, track movement, reconcile at close', 'افتح الدرج، تابع الحركة، وطابق عند الإغلاق'),
    content: '<div data-shifts-content></div>',
  });

  const content = root.querySelector('[data-shifts-content]');

  const paint = () => {
    const open = getOpenShift();
    const shifts = getShifts();
    const history = shifts.filter((s) => s.status === 'closed');
    const summary = open ? getShiftSummary(open) : null;
    const isOwn = open && me && open.staffId === me.id;
    const canAct = open && (canManage || isOwn);

    content.innerHTML = `
      ${open ? `
        <section class="shift-open-card">
          <div class="shift-open-card__head">
            <div class="shift-open-card__title">
              <span class="live-pill live-pill--green"><span class="live-pill__dot"></span> ${tt('Shift open', 'الوردية مفتوحة')}</span>
              <h2>${tt(`${esc(open.staffName)}'s drawer`, `درج ${esc(staffName(open))}`)}</h2>
              <p>${tt('Opened', 'فُتحت')} ${esc(fmtDateTime(open.openedAt))} · ${esc(fmtDuration((Date.now() - new Date(open.openedAt)) / 60000))}</p>
            </div>
            <div class="shift-open-card__actions">
              ${canAct ? `<button type="button" class="btn btn--ghost btn--sm" data-add-movement>${icon('plus', 14)} ${tt('Cash movement', 'حركة نقدية')}</button>` : ''}
              ${canAct ? `<button type="button" class="btn btn--primary btn--sm" data-close-shift>${icon('lock', 14)} ${tt('Close shift', 'إغلاق الوردية')}</button>` : `<span class="badge badge--soft badge--slate">${tt('View only', 'عرض فقط')}</span>`}
            </div>
          </div>
          <div class="shift-stats">
            <div class="shift-stat"><span>${tt('Opening float', 'العهدة الافتتاحية')}</span><strong>${money(open.openingCash)}</strong></div>
            <div class="shift-stat"><span>${tt('Orders', 'الطلبات')}</span><strong>${summary.ordersCount}</strong><small>${tt(`${summary.cancelledCount} cancelled`, `${summary.cancelledCount} ملغي`)}</small></div>
            <div class="shift-stat"><span>${tt('Cash sales', 'مبيعات كاش')}</span><strong>${money(summary.cashSales)}</strong></div>
            <div class="shift-stat"><span>${tt('Card sales', 'مبيعات بطاقة')}</span><strong>${money(summary.cardSales)}</strong></div>
            <div class="shift-stat"><span>${tt('Cash in / out', 'كاش داخل / خارج')}</span><strong>${money(summary.cashIn)} / ${money(summary.cashOut)}</strong></div>
            <div class="shift-stat shift-stat--accent"><span>${tt('Expected in drawer', 'المتوقع في الدرج')}</span><strong>${money(summary.expectedCash)}</strong><small>${summary.refunds ? tt(`after ${money(summary.refunds)} refunds`, `بعد ${money(summary.refunds)} مستردة`) : tt('no refunds', 'لا استردادات')}</small></div>
          </div>
          <div class="shift-movements">
            <div class="shift-movements__head">
              <h3>${icon('wallet', 16)} ${tt('Cash movements', 'الحركات النقدية')}</h3>
              <span>${tt(`${open.movements.length} recorded`, `${open.movements.length} مسجلة`)}</span>
            </div>
            ${open.movements.length ? `
              <ul class="movement-list">
                ${open.movements.map((m) => `
                  <li>
                    <span class="movement-list__icon movement-list__icon--${m.type}">${icon(m.type === 'in' ? 'arrowLeft' : 'arrowRight', 14)}</span>
                    <div><strong>${m.type === 'in' ? tt('Cash in', 'كاش داخل') : m.type === 'out' ? tt('Cash out', 'كاش خارج') : tt('Expense', 'مصروف')}</strong><span>${esc(noteText(m.note))} · ${esc(fmtTime(m.at))}</span></div>
                    <strong class="${m.type === 'in' ? 'text-green' : 'text-red'}">${m.type === 'in' ? '+' : '−'}${money(m.amount)}</strong>
                  </li>
                `).join('')}
              </ul>
            ` : `<p class="muted small">${tt('No cash movements yet. Sales are linked to this shift automatically.', 'لا حركات نقدية بعد. المبيعات ترتبط بالوردية تلقائيًا.')}</p>`}
          </div>
        </section>
      ` : `
        <section class="card shift-empty">
          ${emptyState({
            iconName: 'cash',
            title: tt('No shift is open', 'لا توجد وردية مفتوحة'),
            text: tt('Open the cashier shift to start recording POS sales, cash movements and the closing count.', 'افتح وردية الكاشير لبدء تسجيل مبيعات الكاشير والحركات النقدية والعدّ الختامي.'),
            action: `<button type="button" class="btn btn--primary" data-open-shift>${tt('Open a shift', 'فتح وردية')}</button>`,
          })}
        </section>
      `}

      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>${tt('Shift history', 'سجل الورديات')}</h2><p>${tt('Expected versus counted cash, ready for manager review.', 'النقدية المتوقعة مقابل المعدودة، جاهزة لمراجعة المدير.')}</p></div>
          <span class="badge badge--soft badge--slate">${tt(`${history.length} closed shifts`, `${history.length} وردية مغلقة`)}</span>
        </div>
        <div class="table-wrap">
          <table class="table table--shifts">
            <thead><tr><th>${tt('Date', 'التاريخ')}</th><th>${tt('Cashier', 'الكاشير')}</th><th>${tt('Orders', 'الطلبات')}</th><th>${tt('Opening', 'الافتتاحي')}</th><th>${tt('Expected', 'المتوقع')}</th><th>${tt('Counted', 'المعدود')}</th><th>${tt('Variance', 'الفرق')}</th><th>${tt('Status', 'الحالة')}</th></tr></thead>
            <tbody>
              ${history.map((shift) => {
                const s = shift.summary || {};
                const variance = Number(shift.variance) || 0;
                return `
                  <tr class="row-clickable" data-view-shift="${esc(shift.id)}" tabindex="0" role="button" aria-label="${tt('Open shift summary for', 'فتح ملخص وردية')} ${esc(staffName(shift))}">
                    <td><strong>${esc(fmtDateTime(shift.openedAt))}</strong><small>${tt('Closed', 'أُغلقت')} ${esc(fmtTime(shift.closedAt))}</small></td>
                    <td>${esc(staffName(shift))}</td>
                    <td>${s.ordersCount ?? '—'}</td>
                    <td>${money(shift.openingCash)}</td>
                    <td>${money(shift.expectedCash)}</td>
                    <td>${money(shift.closingCash)}</td>
                    <td><span class="variance ${variance === 0 ? 'variance--ok' : variance > 0 ? 'variance--over' : 'variance--short'}">${variance > 0 ? '+' : ''}${money(variance)}</span></td>
                    <td><span class="badge badge--slate"><span class="badge__dot"></span>${tt('Closed', 'مغلقة')}</span></td>
                  </tr>
                `;
              }).join('') || `<tr><td colspan="8" class="table-empty">${tt('No closed shifts yet.', 'لا ورديات مغلقة بعد.')}</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>
      <p class="table-note">${icon('info', 14)} ${tt('Expected cash = opening float + cash sales + cash in − cash out − cash refunds. Card and online sales are tracked separately.', 'النقدية المتوقعة = العهدة الافتتاحية + مبيعات الكاش + كاش داخل − كاش خارج − استردادات الكاش. مبيعات البطاقة والأونلاين تُتبع بشكل منفصل.')}</p>
    `;
  };

  paint();

  const clickHandler = (event) => {
    if (event.target.closest('[data-open-shift]')) {
      openShiftModal({ onOpened: paint });
      return;
    }
    if (event.target.closest('[data-add-movement]')) {
      openMovementModal(getOpenShift(), paint);
      return;
    }
    if (event.target.closest('[data-close-shift]')) {
      openCloseShiftModal(getOpenShift(), paint);
      return;
    }
    const view = event.target.closest('[data-view-shift]');
    if (view) {
      openShiftSummary(getShift(view.dataset.viewShift));
    }
  };
  root.addEventListener('click', clickHandler);
  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'shift.opened', 'shift.closed', 'shift.movement', 'order.created', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'demo.reset'].includes(meta.type)) paint();
  });

  return () => {
    unsubscribe();
    root.removeEventListener('click', clickHandler);
  };
}

export function openMovementModal(shift, onSaved) {
  if (!shift) return;
  openModal({
    title: tt('Record cash movement', 'تسجيل حركة نقدية'),
    subtitle: tt('Cash in, cash out or a paid expense from the drawer.', 'كاش داخل أو خارج أو مصروف مدفوع من الدرج.'),
    size: 'sm',
    iconName: 'cash',
    body: `
      <form class="stack-form" data-movement-form>
        <label class="field"><span>${tt('Movement type', 'نوع الحركة')}</span>
          <select class="input" name="type">
            <option value="in">${tt('Cash in', 'كاش داخل')}</option>
            <option value="out">${tt('Cash out', 'كاش خارج')}</option>
            <option value="expense">${tt('Expense paid from drawer', 'مصروف مدفوع من الدرج')}</option>
          </select>
        </label>
        <label class="field"><span>${tt('Amount (EGP)', 'المبلغ (ج.م)')}</span><input class="input" type="number" name="amount" min="1" step="0.5" placeholder="0" required></label>
        <label class="field"><span>${tt('Note', 'ملاحظة')}</span><input class="input" name="note" maxlength="120" placeholder="${tt('e.g. gas refill, change float', 'مثال: تعبئة غاز، فكة')}"></label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
          <button type="submit" class="btn btn--primary">${tt('Record movement', 'تسجيل الحركة')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-movement-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(event.target);
        const result = addShiftMovement(shift.id, {
          type: String(data.get('type')),
          amount: Number(data.get('amount')),
          note: String(data.get('note') || ''),
        });
        if (!result.ok) {
          toast(result.message, { type: 'error' });
          return;
        }
        toast(tt('Cash movement recorded.', 'تم تسجيل الحركة النقدية.'), { type: 'success' });
        closeModal();
        onSaved?.();
      });
    },
  });
}

export function openCloseShiftModal(shift, onClosed) {
  if (!shift) return;
  const summary = getShiftSummary(shift);
  const expected = Math.round(summary.expectedCash * 100) / 100;
  openModal({
    title: tt(`Close ${shift.staffName.split(' ')[0]}'s shift`, `إغلاق وردية ${staffName(shift).split(' ')[0]}`),
    subtitle: tt('Count the cash in the drawer, then confirm the count.', 'عدّ النقدية في الدرج ثم أكد العدد.'),
    size: 'sm',
    iconName: 'lock',
    body: `
      <div class="close-shift-summary">
        <div><span>${tt('Opening float', 'العهدة الافتتاحية')}</span><strong>${money(shift.openingCash)}</strong></div>
        <div><span>${tt('Cash sales', 'مبيعات كاش')}</span><strong>+${money(summary.cashSales)}</strong></div>
        <div><span>${tt('Cash in', 'كاش داخل')}</span><strong>+${money(summary.cashIn)}</strong></div>
        <div><span>${tt('Cash out & expenses', 'كاش خارج ومصروفات')}</span><strong>−${money(summary.cashOut)}</strong></div>
        <div><span>${tt('Cash refunds', 'استردادات كاش')}</span><strong>−${money(summary.refunds)}</strong></div>
        <div class="close-shift-summary__expected"><span>${tt('Expected in drawer', 'المتوقع في الدرج')}</span><strong>${money(expected)}</strong></div>
      </div>
      <form class="stack-form" data-close-shift-form>
        <label class="field"><span>${tt('Counted cash (EGP)', 'النقدية المعدودة (ج.م)')}</span>
          <input class="input" type="number" name="closingCash" min="0" step="0.5" placeholder="${expected.toFixed(2)}" required>
          <button type="button" class="link-btn link-btn--muted" data-use-expected>${tt('Use expected amount', 'استخدم المبلغ المتوقع')}</button>
        </label>
        <div class="variance-preview" data-variance-preview><span>${tt('Variance', 'الفرق')}</span><strong>—</strong></div>
        <label class="field"><span>${tt('Close note', 'ملاحظة الإغلاق')}</span><input class="input" name="note" maxlength="160" placeholder="${tt('Optional note for the manager', 'ملاحظة اختيارية للمدير')}"></label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
          <button type="submit" class="btn btn--primary">${icon('lock', 15)} ${tt('Close & reconcile', 'إغلاق ومطابقة')}</button>
        </div>
      </form>
    `,
    onMount(overlay, closeModal) {
      const input = overlay.querySelector('[name="closingCash"]');
      const preview = overlay.querySelector('[data-variance-preview]');
      const update = () => {
        const value = Number(input.value);
        if (!input.value) {
          preview.className = 'variance-preview';
          preview.innerHTML = `<span>${tt('Variance', 'الفرق')}</span><strong>—</strong>`;
          return;
        }
        const variance = Math.round((value - expected) * 100) / 100;
        preview.className = `variance-preview ${variance === 0 ? 'variance-preview--ok' : variance > 0 ? 'variance-preview--over' : 'variance-preview--short'}`;
        preview.innerHTML = `<span>${tt('Variance', 'الفرق')}</span><strong>${variance > 0 ? '+' : ''}${money(variance)}</strong>`;
      };
      input.addEventListener('input', update);
      overlay.querySelector('[data-use-expected]').addEventListener('click', () => {
        input.value = expected.toFixed(2);
        update();
      });
      overlay.querySelector('[data-close]').addEventListener('click', closeModal);
      overlay.querySelector('[data-close-shift-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(event.target);
        const result = closeShift(shift.id, {
          closingCash: data.get('closingCash'),
          note: String(data.get('note') || ''),
        });
        if (!result.ok) {
          toast(result.message, { type: 'error' });
          return;
        }
        toast(tt(`Shift closed — variance ${result.shift.variance > 0 ? '+' : ''}${money(result.shift.variance)}.`, `تم إغلاق الوردية — الفرق ${result.shift.variance > 0 ? '+' : ''}${money(result.shift.variance)}.`), {
          type: result.shift.variance === 0 ? 'success' : 'info',
        });
        closeModal();
        onClosed?.();
      });
    },
  });
}

export function openShiftSummary(shift) {
  if (!shift) return;
  const summary = shift.summary || {};
  openModal({
    title: tt(`Shift summary · ${shift.staffName.split(' ')[0]}`, `ملخص الوردية · ${staffName(shift).split(' ')[0]}`),
    subtitle: `${fmtDateTime(shift.openedAt)} → ${shift.closedAt ? fmtDateTime(shift.closedAt) : tt('Open', 'مفتوحة')}`,
    size: 'md',
    iconName: 'receipt',
    body: `
      <div class="shift-summary-grid">
        <div><span>${tt('Opening float', 'العهدة الافتتاحية')}</span><strong>${money(shift.openingCash)}</strong></div>
        <div><span>${tt('Orders', 'الطلبات')}</span><strong>${summary.ordersCount ?? 0}</strong></div>
        <div><span>${tt('Cash sales', 'مبيعات كاش')}</span><strong>${money(summary.cashSales || 0)}</strong></div>
        <div><span>${tt('Card sales', 'مبيعات بطاقة')}</span><strong>${money(summary.cardSales || 0)}</strong></div>
        <div><span>${tt('Cash in', 'كاش داخل')}</span><strong>${money(summary.cashIn || 0)}</strong></div>
        <div><span>${tt('Cash out', 'كاش خارج')}</span><strong>${money(summary.cashOut || 0)}</strong></div>
        <div><span>${tt('Cash refunds', 'استردادات كاش')}</span><strong>${money(summary.refunds || 0)}</strong></div>
        <div><span>${tt('Expected drawer', 'الدرج المتوقع')}</span><strong>${money(shift.expectedCash ?? summary.expectedCash ?? 0)}</strong></div>
        <div><span>${tt('Counted', 'المعدود')}</span><strong>${money(shift.closingCash ?? 0)}</strong></div>
        <div class="${Number(shift.variance) === 0 ? 'is-ok' : 'is-variance'}"><span>${tt('Variance', 'الفرق')}</span><strong>${Number(shift.variance) > 0 ? '+' : ''}${money(shift.variance ?? 0)}</strong></div>
      </div>
      ${shift.movements?.length ? `
        <h4 class="shift-summary-sub">${tt('Cash movements', 'الحركات النقدية')}</h4>
        <ul class="movement-list">
          ${shift.movements.map((m) => `
            <li>
              <span class="movement-list__icon movement-list__icon--${m.type}">${icon(m.type === 'in' ? 'arrowLeft' : 'arrowRight', 14)}</span>
              <div><strong>${m.type === 'in' ? tt('Cash in', 'كاش داخل') : m.type === 'out' ? tt('Cash out', 'كاش خارج') : tt('Expense', 'مصروف')}</strong><span>${esc(noteText(m.note))} · ${esc(fmtTime(m.at))}</span></div>
              <strong>${money(m.amount)}</strong>
            </li>
          `).join('')}
        </ul>
      ` : ''}
      ${shift.notes ? `<p class="shift-summary-note">${icon('info', 14)} ${esc(noteText(shift.notes))}</p>` : ''}
    `,
  });
}
