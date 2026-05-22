/* ═══════════════════════════════
   newjoinee.js  —  New Joinee (API-backed)
   ═══════════════════════════════ */

let joinees = [];

/* ── Load from API ── */
async function loadJoinees() {
  try {
    joinees = await apiFetch('/joinees/') || [];
    renderJoinees();
  } catch (e) { console.error('Failed to load joinees', e); }
}

/* ── Render list ── */
function renderJoinees() {
  const el = document.getElementById('joinee-body');
  if (!joinees.length) { el.innerHTML = '<div class="empty">No joinees yet</div>'; return; }

  el.innerHTML = joinees.map(j => {
    /* base fields to show */
    const baseFields = [
      { label: 'Personal Email', val: j.personal_email },
      { label: 'Phone', val: j.phone },
      { label: 'Title', val: j.title },
      { label: 'Department', val: j.dept },
      { label: 'Joining Date', val: j.joining_date },
    ].filter(f => f.val);

    const extraAttrs = (j.extra_attrs || []).map(a => ({ label: a.key, val: a.value }));
    const allFields = [...baseFields, ...extraAttrs];

    const fieldRows = allFields.map((f, idx) => `
      <div style="display:flex;gap:8px;padding:7px 12px;border-bottom:${idx < allFields.length - 1 ? '0.5px solid var(--color-border-tertiary)' : 'none'}">
        <span style="font-size:12px;color:var(--color-text-secondary);width:130px;flex-shrink:0">${f.label}</span>
        <span style="font-size:13px">${f.val}</span>
      </div>`).join('');

    return `
    <div class="nj-card">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
        <div style="width:44px;height:44px;border-radius:50%;background:#EEEDFE;color:#3C3489;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:500;flex-shrink:0">${ini(j.name)}</div>
        <div style="flex:1">
          <div style="font-weight:500;font-size:15px">${j.name}</div>
          <div style="font-size:12px;color:var(--color-text-secondary);margin-top:2px">
            ${[j.title, j.dept, j.joining_date ? 'Starts ' + j.joining_date : ''].filter(Boolean).join(' · ')}
          </div>
        </div>
        <button class="btn btn-sm btn-danger" onclick="delJoinee(${j.id})">Remove</button>
      </div>
      ${allFields.length ? `
        <div style="border:0.5px solid var(--color-border-tertiary);border-radius:var(--border-radius-md);overflow:hidden">
          ${fieldRows}
        </div>` : ''}
    </div>`;
  }).join('');
}

/* ── Extra attr rows (modal) ── */
let _njAttrCount = 0;

function addExtraAttrRow() {
  _njAttrCount++;
  const i = _njAttrCount;
  const container = document.getElementById('nj-extra-attrs');
  const row = document.createElement('div');
  row.id = 'nj-ea-row-' + i;
  row.style.cssText = 'display:flex;gap:8px;margin-bottom:8px;align-items:center';
  row.innerHTML = `
    <input class="fi" id="nj-eak-${i}" placeholder="" style="flex:1;min-width:100px">
    <input class="fi" id="nj-eav-${i}" placeholder="" style="flex:1.4;min-width:120px">
    <button class="btn-ghost" style="color:#A32D2D;flex-shrink:0" onclick="document.getElementById('nj-ea-row-${i}').remove()">×</button>`;
  container.appendChild(row);
}

/* ── Create modal ── */
function openCreateJoinee() {
  _njAttrCount = 0;
  document.getElementById('m-title').textContent = 'Add new joinee';
  document.getElementById('m-body').innerHTML = `
    <div style="font-size:11px;font-weight:500;color:var(--color-text-tertiary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">Base information</div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Full name <span style="color:#A32D2D">*</span></label><input class="fi" id="nj-name"></div>
      <div class="fg"><label class="fl">Personal email <span style="color:#A32D2D">*</span></label><input class="fi" id="nj-email" type="email"></div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Phone number</label><input class="fi" id="nj-phone"></div>
      <div class="fg"><label class="fl">Title</label><input class="fi" id="nj-title"></div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Department</label><input class="fi" id="nj-dept"></div>
      <div class="fg"><label class="fl">Joining date</label><input type="date" class="fi" id="nj-date"></div>
    </div>
    <div style="border-top:0.5px solid var(--color-border-tertiary);margin:16px 0 14px"></div>
    <div style="font-size:11px;font-weight:500;color:var(--color-text-tertiary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">
      Additional attributes <span style="font-weight:400;font-size:11px;text-transform:none;letter-spacing:0"> — optional</span>
    </div>
    <div id="nj-extra-attrs"></div>
    <button class="btn btn-sm" onclick="addExtraAttrRow()">+ Add attribute</button>`;
  document.getElementById('m-foot').innerHTML =
    `<button class="btn" onclick="closeModal()">Cancel</button>
     <button class="btn btn-primary" onclick="createJoinee()">Add joinee</button>`;
  document.getElementById('modal-wrap').style.display = 'flex';
}

/* ── Save joinee via API ── */
async function createJoinee() {
  const name = document.getElementById('nj-name').value.trim();
  const email = document.getElementById('nj-email').value.trim();
  if (!name) { alert('Full name is required'); return; }
  if (!email) { alert('Personal email is required'); return; }

  const extraAttrs = [];
  document.querySelectorAll('[id^="nj-ea-row-"]').forEach(row => {
    const idx = row.id.replace('nj-ea-row-', '');
    const k = (document.getElementById('nj-eak-' + idx) || {}).value?.trim();
    const v = (document.getElementById('nj-eav-' + idx) || {}).value?.trim();
    if (k) extraAttrs.push({ key: k, value: v || '' });
  });

  try {
    await apiCreateJoinee({
      name,
      personal_email: email,
      phone: document.getElementById('nj-phone').value.trim(),
      title: document.getElementById('nj-title').value.trim(),
      dept: document.getElementById('nj-dept').value.trim(),
      joining_date: document.getElementById('nj-date').value || null,
      extra_attrs: extraAttrs,
    });
    _njAttrCount = 0;
    closeModal(); await loadJoinees();
  } catch (e) { alert(e.name?.[0] || e.detail || 'Failed to add joinee'); }
}

/* ── Delete ── */
async function delJoinee(id) {
  if (!confirm('Remove this joinee?')) return;
  try {
    await apiDeleteJoinee(id);
    joinees = joinees.filter(j => j.id !== id);
    renderJoinees();
  } catch (e) { alert('Failed to remove joinee'); }
}