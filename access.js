/* ═══════════════════════════════
   access.js  —  Access Control (API-backed)
   ═══════════════════════════════ */

const allPerms = [
  'Manage Users',
  'Create Users',
  'Delete Users',
  'Block Users',
  'New Joinee',
  'View Reports',
  'Manage SaaS',
  'Access Control',
];

/* ── Login accounts who have signed up to PulseHR ── */
let _accounts = [];

/* ── Load accounts from API ── */
async function loadAccounts() {
  try {
    _accounts = await apiGetAccounts() || [];
  } catch (e) {
    console.error('Failed to load accounts', e);
    _accounts = [];
  }
}

/* ── Render entire Access Control page ── */
async function renderAccess() {
  let perms = [];
  try {
    [perms] = await Promise.all([
      apiGetPermissions().catch(() => []),
      loadAccounts(),
    ]);
    perms = perms || [];
  } catch (e) {
    console.error('Failed to load access data', e);
  }

  const role = currentRole();
  const isSuperAdmin = role === 'Super Admin';

  /* ── Role permissions panel ──
     Super Admin  → full read + write
     Admin/Exec   → read + write (toggle permissions)
     Others       → should not reach this page
  ── */
  document.getElementById('role-perms').innerHTML = ROLES.map(r => {
    const rp = perms.find(p => p.role === r) || { full_access: false, permissions: [] };
    return `
      <div style="margin-bottom:18px">
        <div style="font-size:13px;font-weight:500;margin-bottom:8px">
          <span class="tag tag-${RTC[r]}">${r}</span>
          ${rp.full_access ? ' — Full access by default' : ''}
        </div>
        ${rp.full_access
        ? '<div style="font-size:12px;color:var(--color-text-secondary)">All permissions included. Cannot be restricted.</div>'
        : allPerms.map(p => {
          const checked = rp.permissions.includes(p);
          return `
              <div class="arow">
                <span style="font-size:13px">${p}</span>
                <label class="toggle">
                  <input type="checkbox" ${checked ? 'checked' : ''}
                    onchange="togglePerm('${r}','${p}',this.checked)">
                  <span class="tog"></span>
                </label>
              </div>`;
        }).join('')
      }
      </div>`;
  }).join('');

  /* ── Assign roles panel ── */
  renderAccountRoles();
}

/* ── Render only the assign-roles section ── */
function renderAccountRoles() {
  const me = getSessionUser();
  const isSuperAdmin = me.role === 'Super Admin';

  if (!_accounts.length) {
    document.getElementById('role-assign').innerHTML =
      '<div style="color:var(--color-text-tertiary);font-size:13px;padding:8px 0">No accounts found. Users who sign up will appear here.</div>';
    return;
  }

  document.getElementById('role-assign').innerHTML = _accounts.map(a => {
    const isSelf = a.id === me.id;
    const suspended = a.is_suspended;

    /* Avatar bg/fg dims when suspended */
    const avatarStyle = suspended
      ? 'background:#e5e5e5;color:#999'
      : `background:${_roleBg(a.role)};color:${_roleFg(a.role)}`;

    return `
      <div class="arow" id="acct-row-${a.id}"
           style="${suspended ? 'opacity:0.6' : ''}">

        <!-- Avatar + name/email -->
        <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
          <div style="width:34px;height:34px;border-radius:50%;${avatarStyle};
                      display:flex;align-items:center;justify-content:center;
                      font-size:11px;font-weight:500;flex-shrink:0">
            ${_ini(a.name)}
          </div>
          <div style="min-width:0">
            <div style="font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${a.name}
              ${isSelf ? '<span style="font-size:11px;color:var(--color-text-tertiary);font-weight:400"> (you)</span>' : ''}
              ${suspended ? '<span style="font-size:11px;color:#A32D2D;font-weight:500"> · Suspended</span>' : ''}
            </div>
            <div style="font-size:11px;color:var(--color-text-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${a.email}
            </div>
          </div>
        </div>

        <!-- Role tag + actions (Super Admin only, not self) -->
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          <span class="tag tag-${RTC[a.role] || 'user'}">${a.role}</span>

          ${isSuperAdmin && !isSelf ? `

            <!-- Role dropdown — Super Admin only -->
            <select class="si" style="font-size:12px;padding:4px 8px"
                    onchange="changeAccountRole(${a.id}, this.value, this)"
                    ${suspended ? 'disabled title="Unsuspend account first to change role"' : ''}>
              ${ROLES.map(r => `<option value="${r}"${a.role === r ? ' selected' : ''}>${r}</option>`).join('')}
            </select>

            <!-- Suspend / Unsuspend button -->
            <button class="btn btn-sm"
                    style="${suspended
          ? 'background:#EAF3DE;color:#3B6D11;border-color:#c3dfa8'
          : 'background:#FFF3CD;color:#856404;border-color:#ffc107'}"
                    onclick="toggleSuspend(${a.id})"
                    title="${suspended ? 'Unsuspend this account' : 'Suspend this account — user will not be able to log in'}">
              ${suspended ? 'Unsuspend' : 'Suspend'}
            </button>

            <!-- Remove button -->
            <button class="btn btn-sm btn-danger"
                    onclick="removeAccount(${a.id}, '${a.name.replace(/'/g, "\\'")}')"
                    title="Permanently remove this account — user must sign up again">
              Remove
            </button>

          ` : ''}
        </div>
      </div>`;
  }).join('');
}

/* ── Role colour helpers ── */
function _roleBg(role) {
  return { 'Super Admin': '#FCEBEB', 'Admin': '#EEEDFE', 'Executive': '#FAEEDA', 'User': '#E6F1FB' }[role] || '#EEEDFE';
}
function _roleFg(role) {
  return { 'Super Admin': '#791F1F', 'Admin': '#3C3489', 'Executive': '#633806', 'User': '#0C447C' }[role] || '#3C3489';
}

/* ── Initials helper ── */
function _ini(name) {
  return (name || '?').split(' ').map(x => x[0]).join('').toUpperCase().slice(0, 2);
}

/* ── Toggle permission (Admin, Executive and Super Admin can do this) ── */
async function togglePerm(role, perm, val) {
  try {
    await apiTogglePerm(role, perm, val);
  } catch (e) {
    console.error('Failed to toggle permission', e);
    renderAccess(); // revert checkboxes on failure
  }
}

/* ── Change role (Super Admin only) ── */
async function changeAccountRole(userId, newRole, selectEl) {
  if (currentRole() !== 'Super Admin') return;

  const acc = _accounts.find(a => a.id === userId);
  const prev = acc?.role;
  if (acc) acc.role = newRole;

  try {
    await apiUpdateAccountRole(userId, newRole);
    renderAccountRoles();
  } catch (e) {
    if (acc) acc.role = prev;
    if (selectEl) selectEl.value = prev;
    alert(e.error || 'Failed to update role');
  }
}

/* ── Suspend / Unsuspend (Super Admin only) ── */
async function toggleSuspend(userId) {
  if (currentRole() !== 'Super Admin') return;

  const acc = _accounts.find(a => a.id === userId);
  if (!acc) return;

  const action = acc.is_suspended ? 'unsuspend' : 'suspend';
  if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} ${acc.name}? ${action === 'suspend'
      ? 'They will not be able to log in until unsuspended.'
      : 'They will be able to log in again.'
    }`)) return;

  /* Optimistic update */
  acc.is_suspended = !acc.is_suspended;
  renderAccountRoles();

  try {
    const updated = await apiSuspendAccount(userId);
    if (updated) {
      acc.is_suspended = updated.is_suspended;
      renderAccountRoles();
    }
  } catch (e) {
    /* Revert on failure */
    acc.is_suspended = !acc.is_suspended;
    renderAccountRoles();
    alert(e.error || `Failed to ${action} account`);
  }
}

/* ── Remove account (Super Admin only) ── */
async function removeAccount(userId, name) {
  if (currentRole() !== 'Super Admin') return;

  if (!confirm(
    `Permanently remove ${name}?\n\nThis will delete their login account. They will need to sign up again to access PulseHR. This cannot be undone.`
  )) return;

  try {
    await apiRemoveAccount(userId);
    /* Remove from local array and re-render */
    _accounts = _accounts.filter(a => a.id !== userId);
    renderAccountRoles();
  } catch (e) {
    alert(e.error || 'Failed to remove account');
  }
}