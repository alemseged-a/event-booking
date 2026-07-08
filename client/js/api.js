/**
 * Thin fetch wrapper around the Event Booking API.
 * Handles attaching the JWT access token, and transparently
 * refreshing it once on a 401 before giving up.
 */
const API_BASE = '/api';

const Store = {
  get accessToken() { return localStorage.getItem('gs_access_token'); },
  set accessToken(v) { v ? localStorage.setItem('gs_access_token', v) : localStorage.removeItem('gs_access_token'); },
  get refreshToken() { return localStorage.getItem('gs_refresh_token'); },
  set refreshToken(v) { v ? localStorage.setItem('gs_refresh_token', v) : localStorage.removeItem('gs_refresh_token'); },
  get user() {
    const raw = localStorage.getItem('gs_user');
    return raw ? JSON.parse(raw) : null;
  },
  set user(v) { v ? localStorage.setItem('gs_user', JSON.stringify(v)) : localStorage.removeItem('gs_user'); },
  clear() {
    localStorage.removeItem('gs_access_token');
    localStorage.removeItem('gs_refresh_token');
    localStorage.removeItem('gs_user');
  },
};

async function refreshAccessToken() {
  const refreshToken = Store.refreshToken;
  if (!refreshToken) throw new Error('No refresh token available.');

  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) {
    Store.clear();
    throw new Error('Session expired. Please sign in again.');
  }
  const data = await res.json();
  Store.accessToken = data.accessToken;
  Store.refreshToken = data.refreshToken;
  return data.accessToken;
}

/**
 * api(path, { method, body, auth }) -> parsed JSON (or null for 204).
 * Throws an Error with `.status` and `.details` on failure.
 */
async function api(path, { method = 'GET', body, auth = true } = {}) {
  const doFetch = async (token) => {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && token) headers.Authorization = `Bearer ${token}`;
    return fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let res = await doFetch(Store.accessToken);

  if (res.status === 401 && auth && Store.refreshToken) {
    try {
      const newToken = await refreshAccessToken();
      res = await doFetch(newToken);
    } catch (err) {
      window.dispatchEvent(new CustomEvent('gs:session-expired'));
      throw err;
    }
  }

  if (res.status === 204) return null;

  let data = null;
  try { data = await res.json(); } catch (_) { /* no body */ }

  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data && data.details;
    throw err;
  }
  return data;
}

window.GS = window.GS || {};
window.GS.Store = Store;
window.GS.api = api;
