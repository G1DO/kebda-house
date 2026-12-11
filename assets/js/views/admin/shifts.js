import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import {
  getShifts, getOpenShift, getShift, getShiftSummary, closeShift, addShiftMovement, currentStaff, subscribe,
} from '../../store.js';
import { can } from '../../data.js';
import { esc, money, fmtDateTime, fmtTime, timeAgo, fmtDuration } from '../../utils.js';
import { openModal, toast, emptyState } from '../../ui.js';
import { openShiftModal } from './common.js';

export function renderAdminShifts(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  const canManage = can(role, 'shifts_manage');

  root.innerHTML = adminShell({
    active: 'shifts',
    title: 'Shifts & cash',
    subtitle: 'Open the drawer, track movement, reconcile at close',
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
              <span class="live-pill live-pill--green"><span class="live-pill__dot"></span> Shift open</span>
              <h2>${esc(open.staffName)}'s drawer</h2>
              <p>Opened ${esc(fmtDateTime(open.openedAt))} · ${esc(fmtDuration((Date.now() - new Date(open.openedAt)) / 60000))} ago</p>
            </div>
            <div class="shift-open-card__actions">
              ${canAct ? `<button type="button" class="btn btn--ghost btn--sm" data-add-movement>${icon('plus', 14)} Cash movement</button>` : ''}
              ${canAct ? `<button type="button" class="btn btn--primary btn--sm" data-close-shift>${icon('lock', 14)} Close shift</button>` : '<span class="badge badge--soft badge--slate">View only</span>'}
            </div>
          </div>
          <div class="shift-stats">
            <div class="shift-stat"><span>Opening float</span><strong>${money(open.openingCash)}</strong></div>
            <div class="shift-stat"><span>Orders</span><strong>${summary.ordersCount}</strong><small>${summary.cancelledCount} cancelled</small></div>
            <div class="shift-stat"><span>Cash sales</span><strong>${money(summary.cashSales)}</strong></div>
            <div class="shift-stat"><span>Card sales</span><strong>${money(summary.cardSales)}</strong></div>
            <div class="shift-stat"><span>Cash in / out</span><strong>${money(summary.cashIn)} / ${money(summary.cashOut)}</strong></div>
            <div class="shift-stat shift-stat--accent"><span>Expected in drawer</span><strong>${money(summary.expectedCash)}</strong><small>${summary.refunds ? `after ${money(summary.refunds)} refunds` : 'no refunds'}</small></div>
          </div>
          <div class="shift-movements">
            <div class="shift-movements__head">
              <h3>${icon('wallet', 16)} Cash movements</h3>
              <span>${open.movements.length} recorded</span>
            </div>
            ${open.movements.length ? `
              <ul class="movement-list">
                ${open.movements.map((m) => `
                  <li>
                    <span class="movement-list__icon movement-list__icon--${m.type}">${icon(m.type === 'in' ? 'arrowLeft' : 'arrowRight', 14)}</span>
                    <div><strong>${m.type === 'in' ? 'Cash in' : m.type === 'out' ? 'Cash out' : 'Expense'}</strong><span>${esc(m.note || 'No note')} · ${esc(fmtTime(m.at))}</span></div>
                    <strong class="${m.type === 'in' ? 'text-green' : 'text-red'}">${m.type === 'in' ? '+' : '−'}${money(m.amount)}</strong>
                  </li>
                `).join('')}
              </ul>
            ` : '<p class="muted small">No cash movements yet. Sales are linked to this shift automatically.</p>'}
          </div>
        </section>
      ` : `
        <section class="card shift-empty">
          ${emptyState({
            iconName: 'cash',
            title: 'No shift is open',
            text: 'Open the cashier shift to start recording POS sales, cash movements and the closing count.',
            action: '<button type="button" class="btn btn--primary" data-open-shift>Open a shift</button>',
          })}
        </section>
      `}

      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>Shift history</h2><p>Expected versus counted cash, ready for manager review.</p></div>
          <span class="badge badge--soft badge--slate">${history.length} closed shifts</span>
        </div>
        <div class="table-wrap">
          <table class="table table--shifts">
            <thead><tr><th>Date</th><th>Cashier</th><th>Orders</th><th>Opening</th><th>Expected</th><th>Counted</th><th>Variance</th><th>Status</th></tr></thead>
            <tbody>
              ${history.map((shift) => {
                const s = shift.summary || {};
                const variance = Number(shift.variance) || 0;
                return `
                  <tr class="row-clickable" data-view-shift="${esc(shift.id)}" tabindex="0" role="button" aria-label="Open shift summary for ${esc(shift.staffName)}">
                    <td><strong>${esc(fmtDateTime(shift.openedAt))}</strong><small>Closed ${esc(fmtTime(shift.closedAt))}</small></td>
                    <td>${esc(shift.staffName)}</td>
                    <td>${s.ordersCount ?? '—'}</td>
                    <td>${money(shift.openingCash)}</td>
                    <td>${money(shift.expectedCash)}</td>
                    <td>${money(shift.closingCash)}</td>
                    <td><span class="variance ${variance === 0 ? 'variance--ok' : variance > 0 ? 'variance--over' : 'variance--short'}">${variance > 0 ? '+' : ''}${money(variance)}</span></td>
                    <td><span class="badge badge--slate"><span class="badge__dot"></span>Closed</span></td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="8" class="table-empty">No closed shifts yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
      <p class="table-note">${icon('info', 14)} Expected cash = opening float + cash sales + cash in − cash out − cash refunds. Card and online sales are tracked separately.</p>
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
    title: 'Record cash movement',
    subtitle: 'Cash in, cash out or a paid expense from the drawer.',
    size: 'sm',
    iconName: 'cash',
    body: `
      <form class="stack-form" data-movement-form>
        <label class="field"><span>Movement type</span>
          <select class="input" name="type">
            <option value="in">Cash in</option>
            <option value="out">Cash out</option>
            <option value="expense">Expense paid from drawer</option>
          </select>
        </label>
        <label class="field"><span>Amount (EGP)</span><input class="input" type="number" name="amount" min="1" step="0.5" placeholder="0" required></label>
        <label class="field"><span>Note</span><input class="input" name="note" maxlength="120" placeholder="e.g. gas refill, change float"></label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>Cancel</button>
          <button type="submit" class="btn btn--primary">Record movement</button>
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
        toast('Cash movement recorded.', { type: 'success' });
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
    title: `Close ${shift.staffName.split(' ')[0]}'s shift`,
    subtitle: 'Count the cash in the drawer, then confirm the count.',
    size: 'sm',
    iconName: 'lock',
    body: `
      <div class="close-shift-summary">
        <div><span>Opening float</span><strong>${money(shift.openingCash)}</strong></div>
        <div><span>Cash sales</span><strong>+${money(summary.cashSales)}</strong></div>
        <div><span>Cash in</span><strong>+${money(summary.cashIn)}</strong></div>
        <div><span>Cash out & expenses</span><strong>−${money(summary.cashOut)}</strong></div>
        <div><span>Cash refunds</span><strong>−${money(summary.refunds)}</strong></div>
        <div class="close-shift-summary__expected"><span>Expected in drawer</span><strong>${money(expected)}</strong></div>
      </div>
      <form class="stack-form" data-close-shift-form>
        <label class="field"><span>Counted cash (EGP)</span>
          <input class="input" type="number" name="closingCash" min="0" step="0.5" placeholder="${expected.toFixed(2)}" required>
          <button type="button" class="link-btn link-btn--muted" data-use-expected>Use expected amount</button>
        </label>
        <div class="variance-preview" data-variance-preview><span>Variance</span><strong>—</strong></div>
        <label class="field"><span>Close note</span><input class="input" name="note" maxlength="160" placeholder="Optional note for the manager"></label>
        <div class="modal-actions">
          <button type="button" class="btn btn--ghost" data-close>Cancel</button>
          <button type="submit" class="btn btn--primary">${icon('lock', 15)} Close & reconcile</button>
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
          preview.innerHTML = '<span>Variance</span><strong>—</strong>';
          return;
        }
        const variance = Math.round((value - expected) * 100) / 100;
        preview.className = `variance-preview ${variance === 0 ? 'variance-preview--ok' : variance > 0 ? 'variance-preview--over' : 'variance-preview--short'}`;
        preview.innerHTML = `<span>Variance</span><strong>${variance > 0 ? '+' : ''}${money(variance)}</strong>`;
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
        toast(`Shift closed — variance ${result.shift.variance > 0 ? '+' : ''}${money(result.shift.variance)}.`, {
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
    title: `Shift summary · ${shift.staffName.split(' ')[0]}`,
    subtitle: `${fmtDateTime(shift.openedAt)} → ${shift.closedAt ? fmtDateTime(shift.closedAt) : 'Open'}`,
    size: 'md',
    iconName: 'receipt',
    body: `
      <div class="shift-summary-grid">
        <div><span>Opening float</span><strong>${money(shift.openingCash)}</strong></div>
        <div><span>Orders</span><strong>${summary.ordersCount ?? 0}</strong></div>
        <div><span>Cash sales</span><strong>${money(summary.cashSales || 0)}</strong></div>
        <div><span>Card sales</span><strong>${money(summary.cardSales || 0)}</strong></div>
        <div><span>Cash in</span><strong>${money(summary.cashIn || 0)}</strong></div>
        <div><span>Cash out</span><strong>${money(summary.cashOut || 0)}</strong></div>
        <div><span>Cash refunds</span><strong>${money(summary.refunds || 0)}</strong></div>
        <div><span>Expected drawer</span><strong>${money(shift.expectedCash ?? summary.expectedCash ?? 0)}</strong></div>
        <div><span>Counted</span><strong>${money(shift.closingCash ?? 0)}</strong></div>
        <div class="${Number(shift.variance) === 0 ? 'is-ok' : 'is-variance'}"><span>Variance</span><strong>${Number(shift.variance) > 0 ? '+' : ''}${money(shift.variance ?? 0)}</strong></div>
      </div>
      ${shift.movements?.length ? `
        <h4 class="shift-summary-sub">Cash movements</h4>
        <ul class="movement-list">
          ${shift.movements.map((m) => `
            <li>
              <span class="movement-list__icon movement-list__icon--${m.type}">${icon(m.type === 'in' ? 'arrowLeft' : 'arrowRight', 14)}</span>
              <div><strong>${m.type === 'in' ? 'Cash in' : m.type === 'out' ? 'Cash out' : 'Expense'}</strong><span>${esc(m.note || 'No note')} · ${esc(fmtTime(m.at))}</span></div>
              <strong>${money(m.amount)}</strong>
            </li>
          `).join('')}
        </ul>
      ` : ''}
      ${shift.notes ? `<p class="shift-summary-note">${icon('info', 14)} ${esc(shift.notes)}</p>` : ''}
    `,
  });
}
