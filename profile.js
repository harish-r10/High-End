/* ═══════════════════════════════
   profile.js  —  User Profile (API-backed)
   ═══════════════════════════════ */

async function renderProfile() {
  /* ── Always fetch fresh data from server first so profile
     reflects changes made on any device / login session ── */
  try {
    const fresh = await apiGetProfile();
    if (fresh) {
      let u = {};
      try { u = JSON.parse(sessionStorage.getItem('userwise_user') || '{}'); } catch (e) { }
      u.name = fresh.name;
      u.email = fresh.email;
      u.role = fresh.role;
      sessionStorage.setItem('userwise_user', JSON.stringify(u));
      initSession(); // refresh sidebar name / role / avatar too
    }
  } catch (e) { /* network blip — fall through and render from cached sessionStorage */ }

  /* ── Read from sessionStorage (now up to date) ── */
  let u = {};
  try { u = JSON.parse(sessionStorage.getItem('userwise_user') || '{}'); } catch (e) { }
  const name = u.name || 'User';
  const email = u.email || '';
  const role = u.role || 'User';
  const rc = {
    'Super Admin': ['#FCEBEB', '#791F1F'],
    'Admin': ['#EEEDFE', '#3C3489'],
    'Executive': ['#FAEEDA', '#633806'],
    'User': ['#E6F1FB', '#0C447C'],
  };
  const [bg, fg] = rc[role] || ['#EEEDFE', '#3C3489'];
  const initials = name.split(' ').map(x => x[0]).join('').toUpperCase().slice(0, 2);
  const roleClass = 'tag-' + role.toLowerCase().replace(' ', '');

  document.getElementById('profile-body').innerHTML = `
    <div style="max-width:520px;margin:0 auto">

      <div class="panel" style="display:flex;align-items:center;gap:18px">
        <div style="width:64px;height:64px;border-radius:50%;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:500;flex-shrink:0">${initials}</div>
        <div>
          <div style="font-size:18px;font-weight:500">${name}</div>
          <div style="font-size:13px;color:var(--color-text-secondary);margin-top:3px">${email}</div>
          <span class="tag ${roleClass}" style="margin-top:6px;display:inline-block">${role}</span>
        </div>
      </div>

      <div class="panel">
        <div class="panel-title">Account details</div>
        <div class="frow">
          <div class="flabel">Full name</div>
          <div class="fval" id="pf-name-val">${name}</div>
          <div class="fedit" id="pf-name-edit"><input id="pf-name-inp" value="${name}"></div>
          <div class="fact">
            <button class="btn-ghost" id="pf-name-eb" onclick="pfStartEdit('name')">Edit</button>
            <button class="btn-ghost" id="pf-name-sb" style="display:none;color:#534AB7" onclick="pfSaveEdit('name')">Save</button>
            <button class="btn-ghost" id="pf-name-cb" style="display:none" onclick="pfCancelEdit('name')">Cancel</button>
          </div>
        </div>
        <div class="frow">
          <div class="flabel">Email</div>
          <div class="fval" id="pf-email-val">${email}</div>
          <div class="fedit" id="pf-email-edit"><input id="pf-email-inp" value="${email}"></div>
          <div class="fact">
            <button class="btn-ghost" id="pf-email-eb" onclick="pfStartEdit('email')">Edit</button>
            <button class="btn-ghost" id="pf-email-sb" style="display:none;color:#534AB7" onclick="pfSaveEdit('email')">Save</button>
            <button class="btn-ghost" id="pf-email-cb" style="display:none" onclick="pfCancelEdit('email')">Cancel</button>
          </div>
        </div>
        <div class="frow" style="border-bottom:none">
          <div class="flabel">Role</div>
          <div class="fval"><span class="tag ${roleClass}">${role}</span></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-title">Change password</div>
        <div class="fg"><label class="fl">Current password</label><input class="fi" type="password" id="pf-oldpw"></div>
        <div class="fg"><label class="fl">New password</label><input class="fi" type="password" id="pf-newpw"></div>
        <div class="fg" style="margin-bottom:0"><label class="fl">Confirm new password</label><input class="fi" type="password" id="pf-cpw"></div>
        <div id="pf-pw-msg" style="font-size:12px;margin-top:10px;display:none;padding:8px 10px;border-radius:6px"></div>
        <button class="btn btn-primary btn-sm" style="margin-top:14px" onclick="pfChangePassword()">Update password</button>
      </div>

      <div class="panel" style="border-color:rgba(163,45,45,0.25)">
        <div class="panel-title" style="color:#A32D2D">Danger zone</div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:0.5px solid var(--color-border-tertiary)">
          <div>
            <div style="font-size:13px;font-weight:500">Sign out</div>
            <div style="font-size:12px;color:var(--color-text-secondary);margin-top:2px">Sign out from this device</div>
          </div>
          <button class="btn btn-sm" onclick="doLogout()">Sign out</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0">
          <div>
            <div style="font-size:13px;font-weight:500;color:#A32D2D">Delete account</div>
            <div style="font-size:12px;color:var(--color-text-secondary);margin-top:2px">Permanently remove your account and data</div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="pfDeleteAccount()">Delete account</button>
        </div>
      </div>

    </div>`;
}

function pfStartEdit(field) {
  document.getElementById('pf-' + field + '-val').style.display = 'none';
  document.getElementById('pf-' + field + '-edit').style.display = 'flex';
  document.getElementById('pf-' + field + '-eb').style.display = 'none';
  document.getElementById('pf-' + field + '-sb').style.display = '';
  document.getElementById('pf-' + field + '-cb').style.display = '';
  const inp = document.getElementById('pf-' + field + '-inp'); if (inp) inp.focus();
}

function pfCancelEdit(field) {
  document.getElementById('pf-' + field + '-val').style.display = '';
  document.getElementById('pf-' + field + '-edit').style.display = 'none';
  document.getElementById('pf-' + field + '-eb').style.display = '';
  document.getElementById('pf-' + field + '-sb').style.display = 'none';
  document.getElementById('pf-' + field + '-cb').style.display = 'none';
}

async function pfSaveEdit(field) {
  const val = document.getElementById('pf-' + field + '-inp').value.trim();
  if (!val) return;
  try {
    await apiUpdateProfile({ [field]: val });
    let u = {};
    try { u = JSON.parse(sessionStorage.getItem('userwise_user') || '{}'); } catch (e) { }
    u[field] = val;
    sessionStorage.setItem('userwise_user', JSON.stringify(u));
    initSession();
    renderProfile();
  } catch (e) { alert(e.email?.[0] || e.detail || 'Failed to update profile'); }
}

async function pfChangePassword() {
  const oldpw = document.getElementById('pf-oldpw').value;
  const newpw = document.getElementById('pf-newpw').value;
  const cpw = document.getElementById('pf-cpw').value;
  const msg = document.getElementById('pf-pw-msg');
  msg.style.display = 'block';
  const showErr = t => { msg.textContent = t; msg.style.background = '#FCEBEB'; msg.style.color = '#A32D2D'; };
  const showOk = t => { msg.textContent = t; msg.style.background = '#EAF3DE'; msg.style.color = '#3B6D11'; };
  if (!oldpw || !newpw || !cpw) return showErr('Please fill in all fields.');
  if (newpw.length < 8) return showErr('New password must be at least 8 characters.');
  if (newpw !== cpw) return showErr('New passwords do not match.');
  try {
    await apiChangePassword({ old_password: oldpw, new_password: newpw, confirm_password: cpw });
    showOk('Password updated successfully.');
    document.getElementById('pf-oldpw').value = '';
    document.getElementById('pf-newpw').value = '';
    document.getElementById('pf-cpw').value = '';
  } catch (e) {
    showErr(e.error || e.old_password?.[0] || e.non_field_errors?.[0] || 'Failed to update password.');
  }
}

async function pfDeleteAccount() {
  if (!confirm('Permanently delete your account? This cannot be undone.')) return;
  try {
    await apiDeleteAccount();
  } catch (e) {
    alert('Failed to delete account');
    return;
  }
  sessionStorage.clear();
  window.location.href = '/login';
}