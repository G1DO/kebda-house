import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { getStaff, currentStaff, saveStaff, toggleStaffActive, subscribe } from '../../store.js';
import { ROLE_META, CAP_LABELS, can, staffCan, customPermissionCount } from '../../data.js';
import { esc, fmtPhone, fmtDate, initials } from '../../utils.js';
import { openModal, toast, confirmDialog } from '../../ui.js';
import { tt, labelOf, pickText } from '../../i18n.js';

const ROLE_ORDER = ['owner', 'manager', 'cashier', 'kitchen'];

export function renderAdminStaff(root) {
  const me = currentStaff();
  const canManage = staffCan(me, 'staff_manage');

  root.innerHTML = adminShell({
    active: 'staff',
    title: tt('Staff & roles', 'الموظفون والصلاحيات'),
    subtitle: tt('Accounts, access and sensitive permissions', 'الحسابات والوصول والصلاحيات الحساسة'),
    actions: canManage ? `<button type="button" class="btn btn--primary btn--sm" data-add-staff>${icon('plus', 15)} ${tt('Add staff', 'إضافة موظف')}</button>` : '',
    content: `
      <div class="role-cards" data-role-cards></div>
      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>${tt('Staff accounts', 'حسابات الموظفين')}</h2><p>${canManage ? tt('Phone number and password sign-in, with role defaults plus individual permissions.', 'دخول برقم الهاتف وكلمة المرور، بصلاحيات الدور مع صلاحيات فردية.') : tt('Only an Admin with staff permission can create, edit or disable accounts.', 'المدير الذي يملك صلاحية الموظفين فقط يمكنه إنشاء الحسابات أو تعديلها أو تعطيلها.')}</p></div>
          ${!canManage ? `<span class="badge badge--soft badge--amber">${icon('lock', 12)} ${tt('View only', 'عرض فقط')}</span>` : ''}
        </div>
        <div class="table-wrap">
          <table class="table table--staff">
            <thead><tr><th>${tt('Staff member', 'الموظف')}</th><th>${tt('Phone', 'الهاتف')}</th><th>${tt('Role', 'الدور')}</th><th>${tt('Permissions', 'الصلاحيات')}</th><th>${tt('Status', 'الحالة')}</th><th>${tt('Joined', 'الانضمام')}</th><th></th></tr></thead>
            <tbody data-staff-body></tbody>
          </table>
        </div>
      </section>
      <section class="card">
        <div class="card__head">
          <div><h2>${tt('Role default permissions', 'صلاحيات الأدوار الافتراضية')}</h2><p>${tt('Every person starts from their role defaults. Open a staff account to grant or remove individual capabilities. Sensitive actions are always logged.', 'كل شخص يبدأ من صلاحيات دوره. افتح حساب الموظف لمنح أو سحب صلاحيات فردية. الإجراءات الحساسة تُسجل دائمًا.')}</p></div>
        </div>
        <div class="table-wrap">
          <table class="table table--matrix">
            <thead>
              <tr><th>${tt('Capability', 'الصلاحية')}</th>${ROLE_ORDER.map((r) => `<th>${esc(labelOf(ROLE_META[r], r))}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${CAP_LABELS.map(([cap, label, labelAr]) => `
                <tr>
                  <td>${esc(tt(label, labelAr))}</td>
                  ${ROLE_ORDER.map((r) => `<td>${can(r, cap) ? `<span class="matrix-yes">${icon('check', 14)}</span>` : `<span class="matrix-no">${icon('x', 13)}</span>`}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <p class="table-note">${icon('info', 14)} ${tt('This is a frontend prototype: permissions control the interface and are not a substitute for server-side authorization in production.', 'هذا نموذج واجهة أمامية: الصلاحيات تتحكم في الواجهة وليست بديلًا عن التحقق من الخادم في الإنتاج.')}</p>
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
          <div><strong>${esc(labelOf(meta, roleKey))}</strong><p>${esc(pickText(meta, 'blurb'))}</p></div>
          <span class="role-card__count">${count}</span>
        </article>
      `;
    }).join('');

    staffBody.innerHTML = getStaff().sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)).map((member) => {
      const meta = ROLE_META[member.role];
      const isMe = member.id === me?.id;
      const protectedOwner = member.role === 'owner' && me?.role !== 'owner';
      return `
        <tr class="${member.active ? '' : 'is-disabled'}">
          <td>
            <div class="customer-cell">
              <span class="avatar avatar--${meta.tone}">${esc(initials(member.name))}</span>
              <div><strong>${esc(pickText(member, 'name'))} ${isMe ? `<span class="you-tag">${tt('You', 'أنت')}</span>` : ''}</strong><small>${esc(member.id === 'staff_owner' ? tt('Owner account', 'حساب المالك') : tt('Staff account', 'حساب موظف'))}</small></div>
            </div>
          </td>
          <td>${esc(fmtPhone(member.phone))}</td>
          <td><span class="badge badge--soft badge--${meta.tone}">${esc(labelOf(meta, member.role))}</span></td>
          <td>${customPermissionCount(member)
            ? `<span class="badge badge--soft badge--violet">${tt(`${customPermissionCount(member)} custom`, `${customPermissionCount(member)} مخصصة`)}</span>`
            : `<span class="muted small">${tt('Role defaults', 'صلاحيات الدور')}</span>`}</td>
          <td><span class="badge ${member.active ? 'badge--green' : 'badge--slate'}"><span class="badge__dot"></span>${member.active ? tt('Active', 'نشط') : tt('Disabled', 'معطل')}</span></td>
          <td><span class="muted small">${esc(fmtDate(member.createdAt))}</span></td>
          <td>
            ${canManage ? `<div class="row-actions">
              ${protectedOwner ? `<span class="badge badge--soft badge--slate">${icon('lock', 12)} ${tt('Owner only', 'المالك فقط')}</span>` : `
                <button type="button" class="icon-btn icon-btn--sm" data-edit-staff="${esc(member.id)}" title="${tt('Edit', 'تعديل')}">${icon('edit', 15)}</button>
                ${!isMe ? `<button type="button" class="icon-btn icon-btn--sm ${member.active ? 'danger-hover' : ''}" data-toggle-staff="${esc(member.id)}" title="${member.active ? tt('Disable account', 'تعطيل الحساب') : tt('Enable account', 'تفعيل الحساب')}">${icon(member.active ? 'lock' : 'check', 15)}</button>` : ''}
              `}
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
    const hintFor = (roleKey, cap, checked) => {
      const roleDefault = can(roleKey, cap);
      if (checked && !roleDefault) return tt('Granted individually', 'ممنوحة فرديًا');
      if (!checked && roleDefault) return tt('Removed individually', 'مسحوبة فرديًا');
      return roleDefault ? tt('Role default: allowed', 'افتراضي الدور: مسموح') : tt('Role default: not allowed', 'افتراضي الدور: غير مسموح');
    };
    openModal({
      title: member ? tt('Edit staff member', 'تعديل الموظف') : tt('Add staff member', 'إضافة موظف'),
      subtitle: member ? tt('Update account details and access.', 'تحديث بيانات الحساب والصلاحيات.') : tt('Create a phone-number login for a team member.', 'أنشئ دخولًا برقم الهاتف لعضو الفريق.'),
      size: 'md',
      iconName: 'users',
      body: `
        <form class="stack-form" data-staff-form>
          <div class="field-row">
            <label class="field"><span>${tt('Full name (English)', 'الاسم (إنجليزي)')}</span><input class="input" name="name" value="${esc(member?.name || '')}" required></label>
            <label class="field"><span>${tt('Full name (Arabic)', 'الاسم (عربي)')}</span><input class="input" name="nameAr" value="${esc(member?.nameAr || '')}"></label>
          </div>
          <label class="field"><span>${tt('Phone number', 'رقم الهاتف')}</span><input class="input" type="tel" name="phone" value="${esc(member?.phone || '')}" placeholder="0100 000 0000" required></label>
          <label class="field"><span>${tt('Role', 'الدور')}</span>
            <select class="input" name="role" data-role-select>
              ${ROLE_ORDER.filter((r) => (r !== 'owner' || member?.role === 'owner') && (!isSelf || r === member?.role)).map((r) => `<option value="${r}" ${member?.role === r ? 'selected' : ''}>${labelOf(ROLE_META[r], r)} — ${esc(pickText(ROLE_META[r], 'blurb'))}</option>`).join('')}
            </select>
            ${isSelf ? `<small>${tt('You cannot change your own role or permissions.', 'لا يمكنك تغيير دورك أو صلاحياتك.')}</small>` : `<small>${tt('Role defaults are applied first; tick or clear individual capabilities below.', 'تُطبق صلاحيات الدور أولًا؛ حدد أو أزل الصلاحيات الفردية أدناه.')}</small>`}
          </label>
          <label class="field">
            <span>${member ? tt('New password (leave blank to keep current)', 'كلمة مرور جديدة (اتركها فارغة للإبقاء على الحالية)') : tt('Password', 'كلمة المرور')}</span>
            <input class="input" type="text" name="password" value="" placeholder="${member ? '••••••••' : tt('At least 6 characters', '6 أحرف على الأقل')}" autocomplete="new-password" ${member ? '' : 'required'}>
          </label>
          <div class="permission-editor">
            <div class="permission-editor__head">
              <div><strong>${tt('Individual permissions', 'الصلاحيات الفردية')}</strong><small>${isSelf ? tt('Staff cannot change their own permissions.', 'لا يمكن للموظف تغيير صلاحياته بنفسه.') : tt('These override the role defaults for this person only.', 'تتجاوز صلاحيات الدور لهذا الشخص فقط.')}</small></div>
              <span class="badge badge--soft badge--slate">${isSelf ? tt('Locked', 'مقفلة') : tt('Editable', 'قابلة للتعديل')}</span>
            </div>
            <div class="permission-editor__grid">
              ${CAP_LABELS.map(([cap, label, labelAr]) => {
                const roleKey = member?.role || 'manager';
                const checked = staffCan(member || { role: 'manager' }, cap);
                return `
                <label class="permission-option">
                  <input type="checkbox" name="perm_${cap}" data-perm="${cap}" ${checked ? 'checked' : ''} ${isSelf ? 'disabled' : ''}>
                  <span><strong>${esc(tt(label, labelAr))}</strong><small>${hintFor(roleKey, cap, checked)}</small></span>
                </label>
              `;
              }).join('')}
            </div>
          </div>
          ${member ? (isSelf
            ? `<input type="hidden" name="active" value="on"><label class="check-toggle"><input type="checkbox" checked disabled><span>${tt('Your own account is always active', 'حسابك نشط دائمًا')}</span></label>`
            : `<label class="check-toggle"><input type="checkbox" name="active" ${member.active ? 'checked' : ''}><span>${tt('Account is active', 'الحساب نشط')}</span></label>`) : ''}
          <div class="modal-actions">
            <button type="button" class="btn btn--ghost" data-close>${tt('Cancel', 'إلغاء')}</button>
            <button type="submit" class="btn btn--primary">${member ? tt('Save changes', 'حفظ التغييرات') : tt('Create account', 'إنشاء الحساب')}</button>
          </div>
        </form>
      `,
      onMount(overlay, closeModal) {
        overlay.querySelector('[data-close]').addEventListener('click', closeModal);
        const form = overlay.querySelector('[data-staff-form]');
        const roleSelect = overlay.querySelector('[data-role-select]');
        roleSelect?.addEventListener('change', () => {
          if (isSelf) return;
          overlay.querySelectorAll('[data-perm]').forEach((checkbox) => {
            const checked = can(roleSelect.value, checkbox.dataset.perm);
            checkbox.checked = checked;
            const hint = checkbox.closest('.permission-option')?.querySelector('small');
            if (hint) hint.textContent = hintFor(roleSelect.value, checkbox.dataset.perm, checked);
          });
        });
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const data = new FormData(event.target);
          const selectedCaps = isSelf ? null : CAP_LABELS
            .filter(([cap]) => form.querySelector(`[name="perm_${cap}"]`)?.checked)
            .map(([cap]) => cap);
          const result = saveStaff({
            id: member?.id,
            name: String(data.get('name') || ''),
            nameAr: String(data.get('nameAr') || ''),
            phone: String(data.get('phone') || ''),
            role: String(data.get('role') || 'cashier'),
            password: String(data.get('password') || ''),
            active: member ? data.get('active') === 'on' : true,
            selectedCaps,
            permissionOverrides: member?.permissionOverrides,
          });
          if (!result.ok) {
            toast(result.message, { type: 'error' });
            return;
          }
          toast(member ? tt('Staff account updated.', 'تم تحديث حساب الموظف.') : tt('Staff account created.', 'تم إنشاء حساب الموظف.'), { type: 'success' });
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
        title: tt(`${member.active ? 'Disable' : 'Enable'} ${member.name}?`, `${member.active ? 'تعطيل' : 'تفعيل'} ${pickText(member, 'name')}؟`),
        message: member.active
          ? tt('They will be signed out and unable to access the system until you re-enable the account.', 'سيتم تسجيل خروجهم ولن يتمكنوا من الوصول حتى تعيد تفعيل الحساب.')
          : tt('They will be able to sign in again with their phone number and password.', 'سيتمكنون من تسجيل الدخول مجددًا برقم الهاتف وكلمة المرور.'),
        confirmLabel: member.active ? tt('Disable account', 'تعطيل الحساب') : tt('Enable account', 'تفعيل الحساب'),
        danger: member.active,
      }).then((ok) => {
        if (!ok) return;
        const result = toggleStaffActive(member.id);
        if (!result.ok) toast(result.message, { type: 'error' });
        else {
          toast(tt(`${member.name} ${member.active ? 'disabled' : 'enabled'}.`, `${pickText(member, 'name')} ${member.active ? 'تم تعطيله' : 'تم تفعيله'}.`), { type: 'info' });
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
