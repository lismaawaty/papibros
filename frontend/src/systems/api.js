/**
 * Fetch wrapper ke backend FastAPI (http://localhost:8000).
 * Metode mengembalikan data langsung pada sukses, melempar Error pada gagal.
 * Token JWT disimpan di localStorage (kunci pb_token / pb_username).
 * Jika backend belum siap, auth & leaderboard pakai mock agar demo tidak blank screen.
 */
const HOST = typeof window !== 'undefined' && window.location.hostname ? window.location.hostname : 'localhost';
const PUBLIC_API = import.meta.env && import.meta.env.VITE_PUBLIC_API ? String(import.meta.env.VITE_PUBLIC_API).replace(/\/+$/, '') : '';
const BASE = PUBLIC_API || (HOST === 'localhost' || HOST === '127.0.0.1' ? 'http://localhost:8000' : `http://${HOST}:8000`);

let token = localStorage.getItem('pb_token') || '';
let username = localStorage.getItem('pb_username') || '';

export const base = BASE;

export function setToken(t) {
  token = t || '';
  if (token) localStorage.setItem('pb_token', token);
  else localStorage.removeItem('pb_token');
}
export function getToken() { return token; }
export function setUsername(u) {
  username = u || '';
  if (username) localStorage.setItem('pb_username', username);
  else localStorage.removeItem('pb_username');
}
export function getUsername() { return username; }
export function isLoggedIn() { return Boolean(token); }

async function request(path, opts = {}) {
  const { method = 'GET', body, headers = {} } = opts;
  const h = { 'Content-Type': 'application/json', ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  const init = { method, headers: h };
  if (body) init.body = typeof body === 'string' ? body : JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, init);
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(data && data.detail ? data.detail : `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  async networkInfo() {
    try { return await request('/network-info'); }
    catch (err) { throw new Error(err && err.message ? err.message : String(err)); }
  },
  async googleLogin(idToken) {
    try {
      const data = await request('/auth/google', { method: 'POST', body: { id_token: idToken } });
      return { access_token: data.access_token, token_type: data.token_type, username: data.username };
    } catch (err) {
      throw new Error(err && err.message ? err.message : String(err));
    }
  },
  async createRoom(tokenOverride) {
    try {
      const headers = tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : {};
      const data = await request('/rooms', { method: 'POST', body: {}, headers });
      return { code: data && data.code ? String(data.code).toUpperCase() : '' };
    } catch (err) {
      throw new Error(err && err.message ? err.message : String(err));
    }
  },
  async roomInfo(code) {
    try {
      return await request(`/rooms/${encodeURIComponent(String(code || '').toUpperCase())}`);
    } catch (err) {
      throw new Error(err && err.message ? err.message : String(err));
    }
  },
  async login(u, p) {
    try {
      const data = await request('/auth/login', { method: 'POST', body: { username: u, password: p } });
      return { access_token: data.access_token, username: data.username || u };
    } catch (err) {
      throw new Error(err && err.message ? err.message : String(err));
    }
  },
  async register(u, p) {
    try {
      await request('/auth/register', { method: 'POST', body: { username: u, password: p } });
      const data = await request('/auth/login', { method: 'POST', body: { username: u, password: p } });
      return { access_token: data.access_token, username: data.username || u };
    } catch (err) {
      throw new Error(err && err.message ? err.message : String(err));
    }
  },
  async levels() {
    try { return await request('/levels') || []; } catch { return []; }
  },
  async startRun(levelCode) {
    try {
      const run = await request('/runs', { method: 'POST', body: { level_code: levelCode } });
      return { id: run.run_id, ...run };
    } catch (err) {
      throw new Error(err && err.message ? err.message : String(err));
    }
  },
  async finishRun(runId, payload) {
    try { return await request(`/runs/${runId}/finish`, { method: 'POST', body: payload }); }
    catch (err) { throw new Error(err && err.message ? err.message : String(err)); }
  },
  async leaderboard(levelCode) {
    try { return (await request(`/leaderboard/${levelCode}`)) || []; }
    catch (err) { throw new Error(err && err.message ? err.message : String(err)); }
  },
};

export default api;
