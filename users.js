/* ═══════════════════════════════
   users.js  —  Users module (API-backed)
   ═══════════════════════════════ */

const PAL = [['#EEEDFE', '#3C3489'], ['#E1F5EE', '#085041'], ['#E6F1FB', '#0C447C'], ['#FAEEDA', '#633806'], ['#FBEAF0', '#72243E'], ['#FAECE7', '#712B13']];
function pal(i) { return PAL[i % PAL.length]; }
function ini(n) { return n.split(' ').map(x => x[0]).join('').toUpperCase().slice(0, 2); }

let users = [];
let detailUid = null;

/* ── Load all users from API ── */
async function loadUsers() {
  try {
    const data = await apiFetch('/users/');
    users = data || [];
    buildDeptFilter(); renderUsers(); renderStats();
  } catch (e) { console.error('Failed to load users', e); }
}

/* ── Avatar helper ── */
function avatarEl(u, size, fsize) {
  const idx = users.indexOf(u);
  const [bg, fg] = pal(idx < 0 ? 0 : idx);
  return `<div class="photo-circle" style="width:${size}px;height:${size}px;background:${bg};color:${fg};font-size:${fsize}px">
    ${u.photo ? `<img src="${u.photo}" alt="">` : ''}
    <span class="photo-circle-ini" ${u.photo ? 'style="opacity:0"' : ''}>${ini(u.name)}</span>
  </div>`;
}

/* ── Dept filter ── */
function buildDeptFilter() {
  const sel = document.getElementById('f-dept');
  const cur = sel.value;
  sel.innerHTML = '<option value="">All Departments</option>' +
    [...new Set(users.map(u => u.dept).filter(Boolean))].sort().map(d => `<option>${d}</option>`).join('');
  sel.value = cur;
}

/* ── Stats ── */
function renderStats() {
  const a = users.filter(u => u.status === 'active').length;
  document.getElementById('st-total').textContent = users.length;
  document.getElementById('st-active').textContent = a;
  document.getElementById('st-inactive').textContent = users.length - a;
  document.getElementById('st-depts').textContent = [...new Set(users.map(u => u.dept).filter(Boolean))].length;
}

/* ── Users grid ── */
function renderUsers() {
  const q = document.getElementById('u-search').value.toLowerCase();
  const status = document.getElementById('f-status').value;
  const dept = document.getElementById('f-dept').value;
  const role = document.getElementById('f-role').value;
  const sort = document.getElementById('f-sort').value;
  let list = users.filter(u => {
    if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
    if (status && u.status !== status) return false;
    if (dept && u.dept !== dept) return false;
    if (role && u.role !== role) return false;
    return true;
  });
  if (sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'za') list.sort((a, b) => b.name.localeCompare(a.name));
  const grid = document.getElementById('users-grid');
  if (!list.length) { grid.innerHTML = '<div class="empty" style="grid-column:1/-1">No users found</div>'; return; }
  grid.innerHTML = list.map(u => `
    <div style="background:var(--color-background-primary);border:0.5px solid var(--color-border-tertiary);border-radius:var(--border-radius-lg);padding:16px;cursor:pointer;transition:border-color 0.12s;position:relative;${u.status === 'inactive' ? 'opacity:0.42' : ''}" onclick="openDetail(${u.id})">
      <div style="width:7px;height:7px;border-radius:50%;position:absolute;top:13px;right:13px;background:${u.status === 'active' ? '#639922' : '#888780'}"></div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        ${avatarEl(u, 40, 13)}
        <div>
          <div style="font-size:14px;font-weight:500">${u.name}</div>
          <div style="font-size:12px;color:var(--color-text-secondary)">${u.dept || ''}</div>
        </div>
      </div>
      <div style="font-size:12px;color:var(--color-text-secondary);display:flex;flex-direction:column;gap:3px;margin-bottom:8px">
        <span>${u.email}</span><span>${u.phone || ''}</span><span>${u.joined ? 'Joined ' + u.joined : ''}</span>
      </div>
      <div>
        <span class="tag tag-${RTC[u.role] || 'user'}">${u.role}</span>
        <span class="tag tag-${u.status}">${u.status}</span>
      </div>
      <div style="display:flex;gap:6px;margin-top:10px;padding-top:10px;border-top:0.5px solid var(--color-border-tertiary)">
        <button class="btn btn-sm" onclick="event.stopPropagation();openDetail(${u.id})">View</button>
        <button class="btn btn-sm" onclick="event.stopPropagation();toggleBlock(${u.id})">${u.status === 'active' ? 'Block' : 'Unblock'}</button>
        <button class="btn btn-sm btn-danger" onclick="event.stopPropagation();deleteUser(${u.id})">Delete</button>
      </div>
    </div>`).join('');
}

/* ── Detail view ── */
function openDetail(id) {
  detailUid = id;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-userdetail').classList.add('active');
  renderDetail();
}

function renderDetail() {
  const u = users.find(x => x.id === detailUid); if (!u) return;
  const idx = users.indexOf(u);
  const [bg, fg] = pal(idx);
  document.getElementById('det-heading').textContent = u.name;
  document.getElementById('det-acts').innerHTML = `
    <button class="btn btn-sm" onclick="toggleBlock(${u.id})">${u.status === 'active' ? 'Block' : 'Unblock'}</button>
    <button class="btn btn-sm btn-danger" onclick="deleteUser(${u.id})">Delete</button>`;

  const coreFields = [
    { key: 'email', label: 'Email', val: u.email },
    { key: 'phone', label: 'Phone', val: u.phone },
    { key: 'role', label: 'Role', val: u.role, sel: true },
    { key: 'dept', label: 'Department', val: u.dept },
    { key: 'joined', label: 'Joined', val: u.joined },
  ];
  const coreRows = coreFields.map(f => `
    <div class="frow" id="row-${f.key}">
      <div class="flabel">${f.label}</div>
      <div class="fval" id="fv-${f.key}">${f.key === 'role' ? `<span class="tag tag-${RTC[f.val] || 'user'}">${f.val || ''}</span>` : f.val || '—'}</div>
      <div class="fedit" id="fe-${f.key}">
        ${f.sel ? `<select id="fi-${f.key}">${ROLES.map(r => `<option${r === f.val ? ' selected' : ''}>${r}</option>`).join('')}</select>` : `<input id="fi-${f.key}" value="${f.val || ''}">`}
      </div>
      <div class="fact">
        <button class="btn-ghost" id="eb-${f.key}" onclick="startEdit('${f.key}')">Edit</button>
        <button class="btn-ghost" id="sb-${f.key}" style="display:none;color:#534AB7" onclick="saveField('${f.key}')">Save</button>
        <button class="btn-ghost" id="cb-${f.key}" style="display:none" onclick="cancelEdit('${f.key}')">Cancel</button>
      </div>
    </div>`).join('');

  /* attrs from API use {id, key, value} */
  const attrs = u.attrs || [];
  const attrRows = attrs.length ? attrs.map((a, i) => `
    <div class="frow" id="ar-${i}">
      <div class="flabel" id="ark-${i}" style="font-size:12px;color:var(--color-text-secondary)">${a.key}</div>
      <div class="fval"   id="arv-${i}">${a.value}</div>
      <div class="fedit"  id="are-${i}" style="gap:6px">
        <input id="arki-${i}" value="${a.key}"   style="width:38%">
        <input id="arvi-${i}" value="${a.value}" style="flex:1">
      </div>
      <div class="fact">
        <button class="btn-ghost" id="areb-${i}" onclick="startAttr(${i})">Edit</button>
        <button class="btn-ghost" id="arsb-${i}" style="display:none;color:#534AB7" onclick="saveAttr(${i})">Save</button>
        <button class="btn-ghost" id="arcb-${i}" style="display:none" onclick="cancelAttr(${i})">Cancel</button>
        <button class="btn-ghost" style="color:#A32D2D" onclick="delAttr(${i})">×</button>
      </div>
    </div>`).join('')
    : '<div style="color:var(--color-text-tertiary);font-size:13px;padding:4px 0">No custom attributes</div>';

  /* files from API use {id, title, url} */
  const files = u.files || [];
  const fileRows = files.length ? files.map((f, i) => `
    <div class="file-item">
      <div class="file-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#185FA5" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg></div>
      <div class="file-info" style="cursor:pointer" onclick="openFileLink('${f.url.replace(/'/g, "\\'")}')">
        <div class="file-title-txt" style="color:#534AB7">${f.title || 'Untitled'}</div>
        <div class="file-url-txt">${f.url}</div>
      </div>
      <div class="fact">
        <button class="btn-ghost" title="Open" onclick="openFileLink('${f.url.replace(/'/g, "\\'")}')">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#534AB7" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        </button>
        <button class="btn-ghost" style="color:#A32D2D" onclick="delFile(${i})">×</button>
      </div>
    </div>`).join('')
    : '<div style="color:var(--color-text-tertiary);font-size:13px">No files</div>';

  document.getElementById('det-body').innerHTML = `
    <div style="display:flex;align-items:flex-start;gap:18px;flex-wrap:wrap;margin-bottom:18px">
      <div style="position:relative">
        <div class="photo-circle" style="width:72px;height:72px;background:${bg};color:${fg};font-size:22px">
          ${u.photo ? `<img src="${u.photo}" alt="">` : ''}<span class="photo-circle-ini" ${u.photo ? 'style="opacity:0"' : ''}>${ini(u.name)}</span>
        </div>
        <div class="cam-btn">
          <input type="file" accept="image/*" onchange="handlePhotoUpload(event,${u.id})">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        </div>
      </div>
      <div>
        <div style="font-size:17px;font-weight:500">${u.name}</div>
        <div style="font-size:13px;color:var(--color-text-secondary);margin-top:4px">${u.dept || ''} · <span class="tag tag-${RTC[u.role] || 'user'}">${u.role}</span> · <span class="tag tag-${u.status}">${u.status}</span></div>
      </div>
    </div>
    <div class="panel"><div class="panel-title">Core information</div>${coreRows}</div>
    <div class="panel">
      <div class="panel-title">Custom attributes <span style="font-weight:400;font-size:11px;color:var(--color-text-tertiary);margin-left:4px">Admin-managed</span></div>
      <div id="attrs-list">${attrRows}</div>
      <div class="add-form" style="margin-top:14px">
        <input id="nk" placeholder="Attribute name" style="flex:1;min-width:100px">
        <input id="nv" placeholder="Value" style="flex:1;min-width:100px">
        <button class="btn btn-sm btn-primary" onclick="addAttr()">Add</button>
      </div>
    </div>
    <div class="panel">
      <div class="panel-title">File links</div>
      <div id="files-list">${fileRows}</div>
      <div class="add-form" style="margin-top:12px">
        <input id="ft" placeholder="Title" style="flex:1;min-width:90px">
        <input id="fu" placeholder="URL or filename" style="flex:1.5;min-width:120px">
        <button class="btn btn-sm btn-primary" onclick="addFile()">Add</button>
      </div>
    </div>`;
}

/* ── Photo upload ── */
async function handlePhotoUpload(event, userId) {
  const file = event.target.files[0]; if (!file) return;
  const fd = new FormData();
  fd.append('photo', file);
  try {
    const result = await apiUpload(`/users/${userId}/upload_photo/`, fd);
    const u = users.find(x => x.id === userId);
    if (u) u.photo = result.photo;
    renderDetail(); renderUsers();
  } catch (e) { alert('Photo upload failed'); }
}

/* ── Inline field edit ── */
function startEdit(k) {
  document.getElementById('fv-' + k).style.display = 'none'; document.getElementById('fe-' + k).style.display = 'flex';
  document.getElementById('eb-' + k).style.display = 'none'; document.getElementById('sb-' + k).style.display = ''; document.getElementById('cb-' + k).style.display = '';
  const inp = document.getElementById('fi-' + k); if (inp) inp.focus();
}
function cancelEdit(k) {
  document.getElementById('fv-' + k).style.display = ''; document.getElementById('fe-' + k).style.display = 'none';
  document.getElementById('eb-' + k).style.display = ''; document.getElementById('sb-' + k).style.display = 'none'; document.getElementById('cb-' + k).style.display = 'none';
}
async function saveField(k) {
  const inp = document.getElementById('fi-' + k); if (!inp) return;
  try {
    await apiUpdateUser(detailUid, { [k]: inp.value });
    const u = users.find(x => x.id === detailUid);
    if (u) u[k] = inp.value;
    renderDetail(); renderUsers();
  } catch (e) { alert('Failed to save'); }
}

/* ── Custom attrs ── */
function startAttr(i) {
  ['ark-', 'arv-'].forEach(p => { const el = document.getElementById(p + i); if (el) el.style.display = 'none' });
  document.getElementById('are-' + i).style.display = 'flex'; document.getElementById('areb-' + i).style.display = 'none';
  document.getElementById('arsb-' + i).style.display = ''; document.getElementById('arcb-' + i).style.display = '';
}
function cancelAttr(i) {
  ['ark-', 'arv-'].forEach(p => { const el = document.getElementById(p + i); if (el) el.style.display = '' });
  document.getElementById('are-' + i).style.display = 'none'; document.getElementById('areb-' + i).style.display = '';
  document.getElementById('arsb-' + i).style.display = 'none'; document.getElementById('arcb-' + i).style.display = 'none';
}
async function saveAttr(i) {
  const u = users.find(x => x.id === detailUid);
  const attr = u.attrs[i];
  const k = document.getElementById('arki-' + i).value;
  const v = document.getElementById('arvi-' + i).value;
  try {
    await apiUpdateAttr(detailUid, attr.id, { key: k, value: v });
    attr.key = k; attr.value = v;
    renderDetail();
  } catch (e) { alert('Failed to save attribute'); }
}
async function delAttr(i) {
  const u = users.find(x => x.id === detailUid);
  const attr = u.attrs[i];
  try {
    await apiDeleteAttr(detailUid, attr.id);
    u.attrs.splice(i, 1);
    renderDetail();
  } catch (e) { alert('Failed to delete attribute'); }
}
async function addAttr() {
  const k = document.getElementById('nk').value.trim(); if (!k) return;
  const v = document.getElementById('nv').value.trim();
  try {
    const result = await apiAddAttr(detailUid, k, v);
    const u = users.find(x => x.id === detailUid);
    u.attrs = u.attrs || [];
    u.attrs.push(result);
    document.getElementById('nk').value = '';
    document.getElementById('nv').value = '';
    renderDetail();
  } catch (e) { alert('Failed to add attribute'); }
}

/* ── File links ── */
async function addFile() {
  const t = document.getElementById('ft').value.trim();
  const url = document.getElementById('fu').value.trim(); if (!url) return;
  try {
    const result = await apiAddFile(detailUid, t || 'Untitled', url);
    const u = users.find(x => x.id === detailUid);
    u.files = u.files || [];
    u.files.push(result);
    document.getElementById('ft').value = '';
    document.getElementById('fu').value = '';
    renderDetail();
  } catch (e) { alert('Failed to add file'); }
}
async function delFile(i) {
  const u = users.find(x => x.id === detailUid);
  const file = u.files[i];
  try {
    await apiDeleteFile(detailUid, file.id);
    u.files.splice(i, 1);
    renderDetail();
  } catch (e) { alert('Failed to delete file'); }
}
function openFileLink(url) {
  if (!url || !url.trim()) return;
  const full = /^https?:\/\//i.test(url) ? url : 'https://' + url;
  window.open(full, '_blank', 'noopener,noreferrer');
}

/* ── Block / Delete ── */
async function toggleBlock(id) {
  try {
    const result = await apiToggleBlock(id);
    const u = users.find(x => x.id === id);
    if (u) u.status = result.status;
    renderUsers(); renderStats();
    if (detailUid === id) renderDetail();
  } catch (e) { alert('Failed to update status'); }
}
async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  try {
    await apiDeleteUser(id);
    users = users.filter(u => u.id !== id);
    renderUsers(); renderStats(); nav('users');
  } catch (e) { alert('Failed to delete user'); }
}

/* ── Create user modal ── */
function openCreateUser() {
  document.getElementById('m-title').textContent = 'Create user';
  document.getElementById('m-body').innerHTML = `
    <div class="fgrid">
      <div class="fg"><label class="fl">Full name</label><input class="fi" id="cn-name"></div>
      <div class="fg"><label class="fl">Email</label><input class="fi" id="cn-email"></div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Phone</label><input class="fi" id="cn-phone"></div>
      <div class="fg"><label class="fl">Department</label><input class="fi" id="cn-dept"></div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Role</label><select class="fi" id="cn-role">${ROLES.map(r => `<option>${r}</option>`).join('')}</select></div>
      <div class="fg"><label class="fl">Join date</label><input type="date" class="fi" id="cn-date"></div>
    </div>`;
  document.getElementById('m-foot').innerHTML = `<button class="btn" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="createUser()">Create</button>`;
  document.getElementById('modal-wrap').style.display = 'flex';
}
async function createUser() {
  const name = document.getElementById('cn-name').value.trim();
  const email = document.getElementById('cn-email').value.trim();
  if (!name || !email) { alert('Name and email required'); return; }
  try {
    await apiCreateUser({
      name, email,
      phone: document.getElementById('cn-phone').value,
      role: document.getElementById('cn-role').value,
      dept: document.getElementById('cn-dept').value || 'General',
      status: 'active',
      joined: document.getElementById('cn-date').value || new Date().toISOString().slice(0, 10),
    });
    closeModal(); await loadUsers();
  } catch (e) { alert(e.email?.[0] || e.detail || 'Failed to create user'); }
}