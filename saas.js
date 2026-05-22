/* ═══════════════════════════════
   saas.js  —  SaaS module (API-backed)
   ═══════════════════════════════ */

const SC = ['#534AB7', '#0F6E56', '#185FA5', '#854F0B', '#993C1D', '#993556'];

let saasCustomCols = [];   /* [{id, name}] */
let saasTools = [];   /* tools with attrs map keyed by col name */
let editingCell = null;

/* ── Load all SaaS data from API ── */
async function loadSaas() {
  try {
    const [cols, tools] = await Promise.all([
      apiFetch('/saas/columns/'),
      apiFetch('/saas/tools/'),
    ]);
    saasCustomCols = cols || [];
    /* Normalise attrs: API returns [{id, column, column_name, value}]
       We build a map keyed by column_name for easy rendering */
    saasTools = (tools || []).map(t => ({
      ...t,
      cost: parseFloat(t.cost) || 0,
      _attrMap: Object.fromEntries((t.attrs || []).map(a => [a.column_name, a])),
    }));
    renderSaas(); renderSaasStats();
  } catch (e) { console.error('Failed to load SaaS', e); }
}

/* ── Cost format helper ── */
function formatCost(t) {
  const sym = t.currency === '₹' ? '₹' : '$';
  return sym + Number(t.cost).toLocaleString();
}

/* ── Stats ── */
function renderSaasStats() {
  const m = saasTools.filter(t => t.freq === 'Monthly').length;
  const a = saasTools.filter(t => t.freq === 'Annual').length;
  const usd = saasTools.filter(t => t.currency !== '₹').reduce((s, t) => s + (t.freq === 'Monthly' ? t.cost : t.freq === 'Annual' ? Math.round(t.cost / 12) : 0), 0);
  const inr = saasTools.filter(t => t.currency === '₹').reduce((s, t) => s + (t.freq === 'Monthly' ? t.cost : t.freq === 'Annual' ? Math.round(t.cost / 12) : 0), 0);
  let costStr = usd > 0 && inr > 0 ? `$${usd.toLocaleString()} + ₹${inr.toLocaleString()}` : inr > 0 ? '₹' + inr.toLocaleString() : '$' + usd.toLocaleString();
  document.getElementById('ss-tot').textContent = saasTools.length;
  document.getElementById('ss-mo').textContent = m;
  document.getElementById('ss-an').textContent = a;
  document.getElementById('ss-cost').textContent = costStr || '$0';
}

/* ── Render table ── */
function renderSaas() {
  const q = document.getElementById('s-search').value.toLowerCase();
  const freq = document.getElementById('s-freq').value;
  const sort = document.getElementById('s-sort').value;
  let list = saasTools.filter(t => {
    if (q && !t.name.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
    if (freq && t.freq !== freq) return false;
    return true;
  });
  if (sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'za') list.sort((a, b) => b.name.localeCompare(a.name));

  const tbl = document.getElementById('saas-table');
  const stdCols = [
    { key: 'freq', label: 'Frequency', w: 'col-std' },
    { key: 'cost', label: 'Cost', w: 'col-std' },
    { key: 'seats', label: 'Seats', w: 'col-std' },
    { key: 'owner', label: 'Owner', w: 'col-std' },
  ];
  const thead = `<thead><tr>
    <th class="col-tool">Tool</th>
    ${stdCols.map(c => `<th class="${c.w}">${c.label}</th>`).join('')}
    ${saasCustomCols.map(c => `<th class="col-custom" style="min-width:120px">${c.name}<button class="th-del" onclick="delCol(${c.id},'${c.name.replace(/'/g, "\\'")}')">×</button></th>`).join('')}
    <th class="col-actions">Actions</th>
  </tr></thead>`;

  let rows = list.map(t => {
    const col = SC[saasTools.indexOf(t) % SC.length];
    const stdCells = stdCols.map(c => {
      let display = c.key === 'freq' ? (t.freq || '—') : c.key === 'cost' ? formatCost(t) : (t[c.key] ?? '—');
      return `<td ondblclick="startCellEdit(event,${t.id},'${c.key}')">${display}</td>`;
    }).join('');
    const customCells = saasCustomCols.map(col => {
      const attrEntry = t._attrMap?.[col.name];
      const val = attrEntry?.value ?? '';
      return `<td ondblclick="startCellEdit(event,${t.id},'__attr__${col.name}')" style="color:${val ? 'var(--color-text-primary)' : 'var(--color-text-tertiary)'}">${val || '—'}</td>`;
    }).join('');
    return `<tr id="tr-${t.id}">
      <td><div class="tool-cell">
        <div class="tool-ico" style="background:${col}">${t.name.slice(0, 2).toUpperCase()}</div>
        <div><div class="tool-name">${t.name}</div><div class="tool-cat">${t.category || ''}</div></div>
      </div></td>
      ${stdCells}${customCells}
      <td><div class="row-actions">
        <button class="btn-icon" title="Edit" onclick="openEditSaas(${t.id})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="btn-icon" title="Delete" onclick="delSaas(${t.id})" style="color:#A32D2D">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>
      </div></td>
    </tr>`;
  }).join('');

  if (!list.length) rows = `<tr><td colspan="${4 + saasCustomCols.length + 2}" style="text-align:center;padding:32px;color:var(--color-text-secondary);font-size:13px">No tools found</td></tr>`;
  tbl.innerHTML = thead + `<tbody>${rows}</tbody>`;
}

/* ── Inline cell edit ── */
function startCellEdit(event, toolId, field) {
  if (editingCell) commitCellEdit();
  const td = event.currentTarget;
  const t = saasTools.find(x => x.id === toolId);
  const isAttr = field.startsWith('__attr__');
  const attrKey = isAttr ? field.replace('__attr__', '') : '';
  let currentVal = '';
  if (isAttr) {
    currentVal = t._attrMap?.[attrKey]?.value ?? '';
  } else if (field === 'cost') currentVal = t.cost;
  else if (field === 'seats') currentVal = t.seats;
  else currentVal = t[field] ?? '';

  let inputHTML = '';
  if (field === 'cost') {
    const cur = t.currency || '$';
    inputHTML = `<div style="display:flex;gap:3px;align-items:center">
      <select id="cell-currency" class="cell-edit" style="width:46px;padding:2px 3px;flex-shrink:0">
        <option value="$"${cur === '$' ? ' selected' : ''}>$</option>
        <option value="₹"${cur === '₹' ? ' selected' : ''}>₹</option>
      </select>
      <input class="cell-edit" id="cell-inp" type="number" value="${currentVal}" style="flex:1;min-width:50px" onblur="commitCellEdit()" onkeydown="if(event.key==='Escape')cancelCellEdit();if(event.key==='Enter')commitCellEdit()">
    </div>`;
  } else {
    inputHTML = `<input class="cell-edit" id="cell-inp" value="${currentVal}" onblur="commitCellEdit()" onkeydown="if(event.key==='Escape')cancelCellEdit();if(event.key==='Enter')commitCellEdit()">`;
  }
  editingCell = { td, toolId, field, isAttr, attrKey, origHTML: td.innerHTML };
  td.innerHTML = inputHTML;
  const inp = document.getElementById('cell-inp'); if (inp) { inp.focus(); if (inp.select) inp.select(); }
}

async function commitCellEdit() {
  if (!editingCell) return;
  const { td, toolId, field, isAttr, attrKey } = editingCell;
  const inp = document.getElementById('cell-inp'); if (!inp) { editingCell = null; return; }
  const val = inp.value.trim();
  const t = saasTools.find(x => x.id === toolId);
  try {
    if (isAttr) {
      const col = saasCustomCols.find(c => c.name === attrKey);
      if (col) {
        await apiSetToolAttr(toolId, col.id, val);
        if (!t._attrMap) t._attrMap = {};
        t._attrMap[attrKey] = { ...(t._attrMap[attrKey] || {}), value: val };
      }
    } else if (field === 'cost') {
      const cs = document.getElementById('cell-currency');
      const currency = cs ? cs.value : '$';
      await apiUpdateTool(toolId, { cost: parseFloat(val) || 0, currency });
      t.cost = parseFloat(val) || 0; t.currency = currency;
    } else if (field === 'seats') {
      await apiUpdateTool(toolId, { seats: parseInt(val) || 0 });
      t.seats = parseInt(val) || 0;
    } else {
      await apiUpdateTool(toolId, { [field]: val });
      t[field] = val;
    }
  } catch (e) { console.error('Cell edit failed', e); }
  editingCell = null; renderSaas(); renderSaasStats();
}
function cancelCellEdit() { if (!editingCell) return; editingCell.td.innerHTML = editingCell.origHTML; editingCell = null; }

/* ── Add column ── */
function openAddCol() {
  document.getElementById('m-title').textContent = 'Add column';
  document.getElementById('m-body').innerHTML = `
    <div class="fg"><label class="fl">Column name</label><input class="fi" id="col-name" placeholder="e.g. Contract End, Admin Contact..."></div>
    <div style="font-size:12px;color:var(--color-text-tertiary)">Appears for all tools. Double-click any cell to fill values.</div>`;
  document.getElementById('m-foot').innerHTML = `<button class="btn" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="addCol()">Add column</button>`;
  document.getElementById('modal-wrap').style.display = 'flex';
  setTimeout(() => { const el = document.getElementById('col-name'); if (el) el.focus(); }, 80);
}
async function addCol() {
  const name = document.getElementById('col-name').value.trim();
  if (!name) { alert('Column name required'); return; }
  try {
    const result = await apiAddColumn(name);
    saasCustomCols.push({ id: result.id, name: result.name });
    closeModal(); renderSaas();
  } catch (e) { alert('Failed to add column'); }
}
async function delCol(id, name) {
  if (!confirm(`Delete column "${name}"? This removes its data from all tools.`)) return;
  try {
    await apiDeleteColumn(id);
    saasCustomCols = saasCustomCols.filter(c => c.id !== id);
    saasTools.forEach(t => { if (t._attrMap) delete t._attrMap[name]; });
    renderSaas();
  } catch (e) { alert('Failed to delete column'); }
}

/* ── Delete tool ── */
async function delSaas(id) {
  if (!confirm('Delete this tool?')) return;
  try {
    await apiDeleteTool(id);
    saasTools = saasTools.filter(t => t.id !== id);
    renderSaas(); renderSaasStats();
  } catch (e) { alert('Failed to delete tool'); }
}

/* ── Cost field HTML helper ── */
function costFieldHTML(currency, cost, idPrefix) {
  const cur = currency || '$';
  return `<div style="display:flex;gap:6px;align-items:center">
    <select class="fi" id="${idPrefix}-currency" style="width:70px;flex-shrink:0;padding-left:6px">
      <option value="$"${cur === '$' ? ' selected' : ''}>$ USD</option>
      <option value="₹"${cur === '₹' ? ' selected' : ''}>₹ INR</option>
    </select>
    <input type="number" class="fi" id="${idPrefix}-cost" placeholder="0" value="${cost || ''}" style="flex:1">
  </div>`;
}

/* ── Create tool modal ── */
function openCreateSaas() {
  document.getElementById('m-title').textContent = 'Add SaaS tool';
  const customFields = saasCustomCols.map(c => `<div class="fg"><label class="fl">${c.name}</label><input class="fi" id="cs-attr-${c.id}" placeholder=""></div>`).join('');
  document.getElementById('m-body').innerHTML = `
    <div class="fgrid">
      <div class="fg"><label class="fl">Tool name</label><input class="fi" id="cs-name" placeholder=""></div>
      <div class="fg"><label class="fl">Category</label><input class="fi" id="cs-cat" placeholder=""></div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Frequency</label><input class="fi" id="cs-freq" placeholder="e.g. Monthly, Annual"></div>
      <div class="fg"><label class="fl">Cost</label>${costFieldHTML('$', '', 'cs')}</div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Seats</label><input type="number" class="fi" id="cs-seats" placeholder=""></div>
      <div class="fg"><label class="fl">Owner / Team</label><input class="fi" id="cs-owner" placeholder=""></div>
    </div>
    ${customFields ? `<div style="border-top:0.5px solid var(--color-border-tertiary);margin-top:4px;padding-top:14px"><div style="font-size:11px;font-weight:500;color:var(--color-text-tertiary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">Custom columns</div>${customFields}</div>` : ''}`;
  document.getElementById('m-foot').innerHTML = `<button class="btn" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="createSaas()">Add tool</button>`;
  document.getElementById('modal-wrap').style.display = 'flex';
}
async function createSaas() {
  const name = document.getElementById('cs-name').value.trim(); if (!name) return;
  try {
    const tool = await apiCreateTool({
      name,
      category: document.getElementById('cs-cat').value || 'Other',
      freq: document.getElementById('cs-freq').value || 'Monthly',
      cost: parseFloat(document.getElementById('cs-cost').value) || 0,
      currency: document.getElementById('cs-currency').value || '$',
      seats: parseInt(document.getElementById('cs-seats').value) || 1,
      owner: document.getElementById('cs-owner').value || '',
    });
    for (const col of saasCustomCols) {
      const el = document.getElementById('cs-attr-' + col.id);
      if (el && el.value.trim()) await apiSetToolAttr(tool.id, col.id, el.value.trim());
    }
    closeModal(); await loadSaas();
  } catch (e) { alert('Failed to create tool'); }
}

/* ── Edit tool modal ── */
function openEditSaas(id) {
  const t = saasTools.find(x => x.id === id);
  document.getElementById('m-title').textContent = 'Edit ' + t.name;
  const customFields = saasCustomCols.map(c => {
    const val = t._attrMap?.[c.name]?.value || '';
    return `<div class="fg"><label class="fl">${c.name}</label><input class="fi" id="es-attr-${c.id}" value="${val}"></div>`;
  }).join('');
  document.getElementById('m-body').innerHTML = `
    <div class="fgrid">
      <div class="fg"><label class="fl">Tool name</label><input class="fi" id="es-name" value="${t.name}"></div>
      <div class="fg"><label class="fl">Category</label><input class="fi" id="es-cat" value="${t.category || ''}"></div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Frequency</label><input class="fi" id="es-freq" value="${t.freq || ''}" placeholder="e.g. Monthly, Annual"></div>
      <div class="fg"><label class="fl">Cost</label>${costFieldHTML(t.currency, t.cost, 'es')}</div>
    </div>
    <div class="fgrid">
      <div class="fg"><label class="fl">Seats</label><input type="number" class="fi" id="es-seats" value="${t.seats}"></div>
      <div class="fg"><label class="fl">Owner</label><input class="fi" id="es-owner" value="${t.owner || ''}"></div>
    </div>
    ${customFields ? `<div style="border-top:0.5px solid var(--color-border-tertiary);margin-top:4px;padding-top:14px"><div style="font-size:11px;font-weight:500;color:var(--color-text-tertiary);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px">Custom columns</div>${customFields}</div>` : ''}`;
  document.getElementById('m-foot').innerHTML = `<button class="btn" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveEditSaas(${id})">Save</button>`;
  document.getElementById('modal-wrap').style.display = 'flex';
}
async function saveEditSaas(id) {
  const t = saasTools.find(x => x.id === id);
  try {
    await apiUpdateTool(id, {
      name: document.getElementById('es-name').value,
      category: document.getElementById('es-cat').value,
      freq: document.getElementById('es-freq').value,
      cost: parseFloat(document.getElementById('es-cost').value) || 0,
      currency: document.getElementById('es-currency').value || '$',
      seats: parseInt(document.getElementById('es-seats').value) || 1,
      owner: document.getElementById('es-owner').value,
    });
    for (const col of saasCustomCols) {
      const el = document.getElementById('es-attr-' + col.id);
      if (el) await apiSetToolAttr(id, col.id, el.value.trim());
    }
    closeModal(); await loadSaas();
  } catch (e) { alert('Failed to save tool'); }
}