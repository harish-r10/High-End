/* ════════════════════════════════════════════
   api.js  —  UserWise Frontend API Connector
   ▶ IMPORTANT: Change API_BASE to match your server.
     Local dev:  'http://localhost:8000/api'
     LAN / VM:   'http://192.168.x.x:8000/api'
     Production: 'https://your-domain.com/api'
   ════════════════════════════════════════════ */

const API_BASE = 'http://192.168.3.140:8000/api';

/* ── Token helpers ── */
function getToken() { return sessionStorage.getItem('ph_token'); }
function getRefresh() { return sessionStorage.getItem('ph_refresh'); }

function clearSession() {
    sessionStorage.removeItem('ph_token');
    sessionStorage.removeItem('ph_refresh');
    sessionStorage.removeItem('userwise_user');
}

/* ── Session user helpers — defined here so ALL scripts can use them ── */
function getSessionUser() {
    try { return JSON.parse(sessionStorage.getItem('userwise_user') || '{}'); } catch (e) { return {}; }
}
function currentRole() { return getSessionUser().role || ''; }

/* ── Redirect to login ── */
function redirectToLogin() {
    clearSession();
    window.location.href = '/login';
}

/* ── Refresh access token ── */
async function tryRefreshToken() {
    const refresh = getRefresh();
    if (!refresh) return false;
    try {
        const res = await fetch(API_BASE + '/auth/token/refresh/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh }),
        });
        if (!res.ok) return false;
        const data = await res.json();
        sessionStorage.setItem('ph_token', data.access);
        return true;
    } catch { return false; }
}

/* ── Main fetch wrapper ── */
async function apiFetch(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;

    let res = await fetch(API_BASE + path, { ...options, headers });

    /* Token expired — try refresh once, then redirect */
    if (res.status === 401) {
        const refreshed = await tryRefreshToken();
        if (refreshed) {
            headers['Authorization'] = 'Bearer ' + getToken();
            res = await fetch(API_BASE + path, { ...options, headers });
        } else {
            redirectToLogin();
            return null;
        }
    }

    /* Account suspended mid-session — force logout to login page */
    if (res.status === 403) {
        const data = await res.json().catch(() => ({}));
        if (data.error === 'suspended') {
            clearSession();
            sessionStorage.setItem('ph_suspended', '1');
            window.location.href = '/login';
            return null;
        }
        throw data;
    }

    if (res.status === 204) return null;
    const data = await res.json();
    if (!res.ok) throw data;
    return data;
}

/* ── Multipart upload (photos) ── */
async function apiUpload(path, formData) {
    const token = getToken();
    const res = await fetch(API_BASE + path, {
        method: 'POST',
        headers: token ? { 'Authorization': 'Bearer ' + token } : {},
        body: formData,
    });
    if (res.status === 204) return null;
    const data = await res.json();
    if (!res.ok) throw data;
    return data;
}

/* ════════════════════════════════════════════
   AUTH
   ════════════════════════════════════════════ */

async function apiLogin(email, password) {
    const res = await fetch(API_BASE + '/auth/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    return res.json();
}

async function apiRegister(payload) {
    const res = await fetch(API_BASE + '/auth/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    return res.json();
}

async function apiLogout() {
    const refresh = getRefresh();
    if (refresh) {
        try {
            await fetch(API_BASE + '/auth/logout/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + (getToken() || ''),
                },
                body: JSON.stringify({ refresh }),
            });
        } catch (e) { /* ignore network errors on logout */ }
    }
    clearSession();
}

async function apiGetProfile() { return apiFetch('/auth/profile/'); }
async function apiUpdateProfile(data) { return apiFetch('/auth/profile/', { method: 'PATCH', body: JSON.stringify(data) }); }
async function apiChangePassword(data) { return apiFetch('/auth/change-password/', { method: 'POST', body: JSON.stringify(data) }); }
async function apiDeleteAccount() { return apiFetch('/auth/delete-account/', { method: 'DELETE' }); }

/* ── Account management (Access Control panel) ── */
async function apiGetAccounts() { return apiFetch('/auth/accounts/'); }
async function apiUpdateAccountRole(userId, role) { return apiFetch(`/auth/accounts/${userId}/role/`, { method: 'PATCH', body: JSON.stringify({ role }) }); }
async function apiSuspendAccount(userId) { return apiFetch(`/auth/accounts/${userId}/suspend/`, { method: 'PATCH' }); }
async function apiRemoveAccount(userId) { return apiFetch(`/auth/accounts/${userId}/remove/`, { method: 'DELETE' }); }

/* ════════════════════════════════════════════
   HR USERS
   ════════════════════════════════════════════ */

async function apiGetUsers() { return apiFetch('/users/'); }
async function apiCreateUser(data) { return apiFetch('/users/', { method: 'POST', body: JSON.stringify(data) }); }
async function apiUpdateUser(id, data) { return apiFetch(`/users/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }); }
async function apiDeleteUser(id) { return apiFetch(`/users/${id}/`, { method: 'DELETE' }); }
async function apiToggleBlock(id) { return apiFetch(`/users/${id}/toggle_block/`, { method: 'PATCH' }); }

async function apiUploadPhoto(id, file) {
    const fd = new FormData();
    fd.append('photo', file);
    return apiUpload(`/users/${id}/upload_photo/`, fd);
}
async function apiRemovePhoto(id) { return apiFetch(`/users/${id}/remove_photo/`, { method: 'DELETE' }); }
async function apiAddAttr(id, key, value) { return apiFetch(`/users/${id}/add_attr/`, { method: 'POST', body: JSON.stringify({ key, value }) }); }
async function apiUpdateAttr(id, attrId, data) { return apiFetch(`/users/${id}/update_attr/${attrId}/`, { method: 'PATCH', body: JSON.stringify(data) }); }
async function apiDeleteAttr(id, attrId) { return apiFetch(`/users/${id}/delete_attr/${attrId}/`, { method: 'DELETE' }); }
async function apiAddFile(id, title, url) { return apiFetch(`/users/${id}/add_file/`, { method: 'POST', body: JSON.stringify({ title, url }) }); }
async function apiUpdateFile(id, fileId, data) { return apiFetch(`/users/${id}/update_file/${fileId}/`, { method: 'PATCH', body: JSON.stringify(data) }); }
async function apiDeleteFile(id, fileId) { return apiFetch(`/users/${id}/delete_file/${fileId}/`, { method: 'DELETE' }); }

/* ════════════════════════════════════════════
   SAAS
   ════════════════════════════════════════════ */

async function apiGetColumns() { return apiFetch('/saas/columns/'); }
async function apiAddColumn(name) { return apiFetch('/saas/columns/', { method: 'POST', body: JSON.stringify({ name }) }); }
async function apiDeleteColumn(id) { return apiFetch(`/saas/columns/${id}/`, { method: 'DELETE' }); }
async function apiGetTools() { return apiFetch('/saas/tools/'); }
async function apiCreateTool(data) { return apiFetch('/saas/tools/', { method: 'POST', body: JSON.stringify(data) }); }
async function apiUpdateTool(id, data) { return apiFetch(`/saas/tools/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }); }
async function apiDeleteTool(id) { return apiFetch(`/saas/tools/${id}/`, { method: 'DELETE' }); }
async function apiSetToolAttr(toolId, colId, val) { return apiFetch(`/saas/tools/${toolId}/set_attr/${colId}/`, { method: 'POST', body: JSON.stringify({ value: val }) }); }
async function apiDeleteToolAttr(toolId, colId) { return apiFetch(`/saas/tools/${toolId}/delete_attr/${colId}/`, { method: 'DELETE' }); }

/* ════════════════════════════════════════════
   JOINEES
   ════════════════════════════════════════════ */

async function apiGetJoinees() { return apiFetch('/joinees/'); }
async function apiCreateJoinee(data) { return apiFetch('/joinees/', { method: 'POST', body: JSON.stringify(data) }); }
async function apiDeleteJoinee(id) { return apiFetch(`/joinees/${id}/`, { method: 'DELETE' }); }
async function apiAddJoineeAttr(id, key, value) { return apiFetch(`/joinees/${id}/add_attr/`, { method: 'POST', body: JSON.stringify({ key, value }) }); }
async function apiDeleteJoineeAttr(id, attrId) { return apiFetch(`/joinees/${id}/delete_attr/${attrId}/`, { method: 'DELETE' }); }

/* ════════════════════════════════════════════
   ACCESS CONTROL
   ════════════════════════════════════════════ */

async function apiGetPermissions() { return apiFetch('/access/permissions/'); }
async function apiTogglePerm(role, permission, enabled) {
    return apiFetch(`/access/permissions/${encodeURIComponent(role)}/toggle/`, {
        method: 'POST',
        body: JSON.stringify({ permission, enabled }),
    });
}