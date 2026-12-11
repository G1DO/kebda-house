import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { getStaff, currentStaff, saveStaff, toggleStaffActive, subscribe } from '../../store.js';
import { ROLE_META, CAP_LABELS, can } from '../../data.js';
import { esc, fmtPhone, fmtDate, initials } from '../../utils.js';
import { openModal, toast, confirmDialog } from '../../ui.js';

const ROLE_ORDER = ['owner', 'manager', 'cashier', 'kitchen'];

export function renderAdminStaff(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  const canManage = can(role, 'settings_view');

  root.innerHTML = adminShell({
    active: 'staff',
    title: 'Staff & roles',
    subtitle: 'Accounts, access and sensitive permissions',
    actions: canManage ? `<button type="button" class="btn btn--primary btn--sm" data-add-staff>${icon('plus', 15)} Add staff</button>` : '',
    content: `
      <div class="role-cards" data-role-cards></div>
      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>Staff accounts</h2><p>${canManage ? 'Phone number and password sign-in for every station.' : 'Only the owner can create, edit or disable staff accounts.'}</p></div>
          ${!canManage ? `<span class="badge badge--soft badge--amber">${icon('lock', 12)} View only</span>` : ''}
        </div>
        <div class="table-wrap">
          <table class="table table--staff">
            <thead><tr><th>Staff member</th><th>Phone</th><th>Role</th><th>Status</th><th>Joined</th><th></th></tr></thead>
            <tbody data-staff-body></tbody>
          </table>
        </div>
      </section>
      <section class="card">
        <div class="card__head">
          <div><h2>Permission matrix</h2><p>What each role can do in the prototype. Sensitive actions are always logged.</p></div>
        </div>
        <div class="table-wrap">
          <table class="table table--matrix">
            <thead>
              <tr><th>Capability</th>${ROLE_ORDER.map((r) => `<th>${esc(ROLE_META[r].label)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${CAP_LABELS.map(([cap, label]) => `
                <tr>
                  <td>${esc(label)}</td>
                  ${ROLE_ORDER.map((r) => `<td>${can(r, cap) ? `<span class="matrix-yes">${icon('check', 14)}</span>` : `<span class="matrix-no">${icon('x', 13)}</span>`}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <p class="table-note">${icon('info', 14)} This is a frontend prototype: permissions control the interface and are not a substitute for server-side authorization in production.</p>
      </section>
    `,
  });

  const roleCards = root.querySelector('[data-role-cards]');
  const staffBody = root.querySelector('[data-staff-body]');

  const paint = () => {
    const staff = getStaff();
    roleCards.innerHTML = ROLE_ORDER.map((roleKey) => {
      const meta = ROLE_META[roleKey];
      const count = staff.filter((s) => s.role === roleKey && s.active).length;
      return `
        <article class="role-card role-card--${meta.tone}">
          <span class="role-card__icon">${icon(roleKey === 'owner' ? 'shield' : roleKey === 'manager' ? 'settings' : roleKey === 'cashier' ? 'wallet' : 'chef', 20)}</span>
          <div><strong>${meta.label}</strong><p>${esc(meta.blurb)}</p></div>
          <span class="role-card__count">${count}</span>
        </article>
      `;
    }).join('');

    staffBody.innerHTML = getStaff().sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)).map((member) => {
      const meta = ROLE_META[member.role];
      const isMe = member.id === me?.id;
      return `
        <tr class="${member.active ? '' : 'is-disabled'}">
          <td>
            <div class="customer-cell">
              <span class="avatar avatar--${meta.tone}">${esc(initials(member.name))}</span>
              <div><strong>${esc(member.name)} ${isMe ? '<span class="you-tag">You</span>' : ''}</strong><small>${esc(member.id === 'staff_owner' ? 'Owner account' : 'Staff account')}</small></div>
            </div>
          </td>
          <td>${esc(fmtPhone(member.phone))}</td>
          <td><span class="badge badge--soft badge--${meta.tone}">${esc(meta.label)}</span></td>
          <td><span class="badge ${member.active ? 'badge--green' : 'badge--slate'}"><span class="badge__dot"></span>${member.active ? 'Active' : 'Disabled'}</span></td>
          <td><span class="muted small">${esc(fmtDate(member.createdAt))}</span></td>
          <td>
            ${canManage ? `<div class="row-actions">
              <button type="button" class="icon-btn icon-btn--sm" data-edit-staff="${esc(member.id)}" title="Edit">${icon('edit', 15)}</button>
              ${!isMe ? `<button type="button" class="icon-btn icon-btn--sm ${member.active ? 'danger-hover' : ''}" data-toggle-staff="${esc(member.id)}" title="${member.active ? 'Disable account' : 'Enable account'}">${icon(member.active ? 'lock' : 'check', 15)}</button>` : ''}
            </div>` : `<span class="muted small">—</span>`}
          </td>
        </tr>
      `;
    }).join('');
  };

  paint();

  const openStaffEditor = (staffId) => {
    const member = staffId ? getStaff().find((s) => s.id === staffId) : null;
    const isSelf = !!member && member.id === me?.id;
    openModal({
      title: member ? 'Edit staff member' : 'Add staff member',
      subtitle: member ? 'Update account details and access.' : 'Create a phone-number login for a team member.',
      size: 'sm',
      iconName: 'users',
      body: `
        <form class="stack-form" data-staff-form>
          <label class="field"><span>Full name</span><input class="input" name="name" value="${esc(member?.name || '')}" required></label>
          <label class="field"><span>Phone number</span><input class="input" type="tel" name="phone" value="${esc(member?.phone || '')}" placeholder="0100 000 0000" required></label>
          <label class="field"><span>Role</span>
            <select class="input" name="role">
              ${ROLE_ORDER.filter((r) => (r !== 'owner' || member?.role === 'owner') && (!isSelf || r === 'owner')).map((r) => `<option value="${r}" ${member?.role === r ? 'selected' : ''}>${ROLE_META[r].label} — ${esc(ROLE_META[r].blurb)}</option>`).join('')}
            </select>
            ${isSelf ? '<small>You cannot change your own owner role.</small>' : ''}
          </label>
          <label class="field">
            <span>${member ? 'New password (leave blank to keep current)' : 'Password'}</span>
            <input class="input" type="text" name="password" value="" placeholder="${member ? '••••••••' : 'At least 6 characters'}" autocomplete="new-password" ${member ? '' : 'required'}>
          </label>
          ${member ? (isSelf
            ? `<input type="hidden" name="active" value="on"><label class="check-toggle"><input type="checkbox" checked disabled><span>Your own account is always active</span></label>`
            : `<label class="check-toggle"><input type="checkbox" name="active" ${member.active ? 'checked' : ''}><span>Account is active</span></label>`) : ''}
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>Cancel</button>
            <button type="submit" class="btn btn--primary">${member ? 'Save changes' : 'Create account'}</button>
          </div>
        </form>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        overlay.querySelector('[data-staff-form]').addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(event.target);
          const result = saveStaff({
            id: member?.id,
            name: String(data.get('name') || ''),
            phone: String(data.get('phone') || ''),
            role: String(data.get('role') || 'cashier'),
            password: String(data.get('password') || ''),
            active: member ? data.get('active') === 'on' : true,
          });
          if (!result.ok) {
            toast(result.message, { type: 'error' });
            return;
          }
          toast(member ? 'Staff account updated.' : 'Staff account created.', { type: 'success' });
          closeModal();
          paint();
        });
      },
    });
  };

  const clickHandler = (event) => {
    if (event.target.closest('[data-add-staff]')) {
      openStaffEditor();
      return;
    }
    const edit = event.target.closest('[data-edit-staff]');
    if (edit) {
      openStaffEditor(edit.dataset.editStaff);
      return;
    }
    const toggle = event.target.closest('[data-toggle-staff]');
    if (toggle) {
      const member = getStaff().find((s) => s.id === toggle.dataset.toggleStaff);
      if (!member) return;
      confirmDialog({
        title: `${member.active ? 'Disable' : 'Enable'} ${member.name}?`,
        message: member.active
          ? 'They will be signed out and unable to access the system until you re-enable the account.'
          : 'They will be able to sign in again with their phone number and password.',
        confirmLabel: member.active ? 'Disable account' : 'Enable account',
        danger: member.active,
      }).then((ok) => {
        if (!ok) return;
        const result = toggleStaffActive(member.id);
        if (!result.ok) toast(result.message, { type: 'error' });
        else {
          toast(`${member.name} ${member.active ? 'disabled' : 'enabled'}.`, { type: 'info' });
          paint();
        }
      });
    }
  };

  root.addEventListener('click', clickHandler);
  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'staff.updated', 'demo.reset'].includes(meta.type)) paint();
  });

  return () => {
    unsubscribe();
    root.removeEventListener('click', clickHandler);
  };
}
