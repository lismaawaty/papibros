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

// Fallback sementara kalau backend cloud belum tersambung.
// Akun ini hanya berlaku di perangkat ini (localStorage), bukan akun online.
const LOCAL_USERS = 'pb_local_users';

async function localHash(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function readLocalUsers() {
  try { return JSON.parse(localStorage.getItem(LOCAL_USERS) || '{}'); }
  catch { return {}; }
}

export async function localAuth(u, p, mode) {
  const name = String(u || '').trim();
  if (!name || !p) throw new Error('Username dan password wajib diisi');
  const users = readLocalUsers();
  if (!users.demo) users.demo = { hash: await localHash('demo1234') };
  const hash = await localHash(p);
  if (mode === 'register') {
    if (users[name]) throw new Error('Username sudah dipakai di perangkat ini');
    users[name] = { hash };
    localStorage.setItem(LOCAL_USERS, JSON.stringify(users));
  } else {
    const user = users[name];
    if (!user || user.hash !== hash) throw new Error('Username atau password salah');
  }
  setToken('local:' + name);
  setUsername(name);
  return { access_token: 'local:' + name, username: name };
}

async function request(path, opts = {}) {
  const { method = 'GET', body, headers = {} } = opts;
  const h = { 'Content-Type': 'application/json', ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  const init = { method, headers: h };
  if (body) init.body = typeof body === 'string' ? body : JSON.stringify(body);
  let res;
  try {
    res = await fetch(`${BASE}${path}`, init);
  } catch (err) {
    const offline = new Error('Backend belum terhubung. Isi VITE_PUBLIC_API dengan URL server.');
    offline.code = 'NETWORK';
    throw offline;
  }
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(data && data.detail ? data.detail : `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

import mqtt from "mqtt";

const LB_TOPIC = "papibros/leaderboard";
const LB_BROKER = "wss://broker.emqx.io:8084/mqtt";

function lbClient() {
  return mqtt.connect(LB_BROKER, {
    clientId: "pb_lb_" + Math.random().toString(36).slice(2) + Date.now().toString(36),
    clean: true,
    reconnectPeriod: 0,
    connectTimeout: 8000,
  });
}

function readLb() {
  return new Promise((resolve) => {
    const c = lbClient();
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      try { c.end(true); } catch {}
      resolve(value);
    };
    c.on("message", (topic, payload) => {
      if (topic !== LB_TOPIC) return;
      try { finish(JSON.parse(payload.toString()) || []); }
      catch { finish([]); }
    });
    c.on("connect", () => {
      c.subscribe(LB_TOPIC, { qos: 1 }, () => {
        setTimeout(() => finish([]), 3000);
      });
    });
    c.on("error", () => finish([]));
    setTimeout(() => finish([]), 5000);
  });
}

function writeLb(entry) {
  return new Promise((resolve) => {
    readLb().then((list) => {
      const next = [...(Array.isArray(list) ? list : []), entry]
        .sort((a, b) => (b.score || 0) - (a.score || 0) || (a.time_ms || 0) - (b.time_ms || 0))
        .slice(0, 10);
      const c = lbClient();
      let done = false;
      const finish = (v) => {
        if (done) return;
        done = true;
        try { c.end(true); } catch {}
        resolve(v);
      };
      c.on("connect", () => {
        c.publish(LB_TOPIC, JSON.stringify(next), { qos: 1, retain: true }, () => finish({ ok: true }));
      });
      c.on("error", () => finish({ ok: false }));
      setTimeout(() => finish({ ok: false }), 5000);
    });
  });
}

async function siteRequest(path, opts = {}) {
  const { method = "GET", body } = opts;
  const origin = typeof window !== "undefined" && window.location ? window.location.origin : "";
  const init = { method, headers: { "Content-Type": "application/json" } };
  if (body) init.body = JSON.stringify(body);
  const res = await fetch(`${origin}${path}`, init);
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(data && data.error ? data.error : `Error ${res.status}`);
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
      const wrapped = new Error(err && err.message ? err.message : String(err));
      wrapped.code = err && err.code;
      wrapped.status = err && err.status;
      throw wrapped;
    }
  },
  async createRoom(tokenOverride) {
    try {
      const headers = tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : {};
      const data = await request('/rooms', { method: 'POST', body: {}, headers });
      return { code: data && data.code ? String(data.code).toUpperCase() : '' };
    } catch (err) {
      const wrapped = new Error(err && err.message ? err.message : String(err));
      wrapped.code = err && err.code;
      wrapped.status = err && err.status;
      throw wrapped;
    }
  },
  async roomInfo(code) {
    try {
      return await request(`/rooms/${encodeURIComponent(String(code || '').toUpperCase())}`);
    } catch (err) {
      const wrapped = new Error(err && err.message ? err.message : String(err));
      wrapped.code = err && err.code;
      wrapped.status = err && err.status;
      throw wrapped;
    }
  },
  async login(u, p) {
    try {
      const data = await request('/auth/login', { method: 'POST', body: { username: u, password: p } });
      return { access_token: data.access_token, username: data.username || u };
    } catch (err) {
      const wrapped = new Error(err && err.message ? err.message : String(err));
      wrapped.code = err && err.code;
      wrapped.status = err && err.status;
      throw wrapped;
    }
  },
  async register(u, p) {
    try {
      await request('/auth/register', { method: 'POST', body: { username: u, password: p } });
      const data = await request('/auth/login', { method: 'POST', body: { username: u, password: p } });
      return { access_token: data.access_token, username: data.username || u };
    } catch (err) {
      const wrapped = new Error(err && err.message ? err.message : String(err));
      wrapped.code = err && err.code;
      wrapped.status = err && err.status;
      throw wrapped;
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
      const wrapped = new Error(err && err.message ? err.message : String(err));
      wrapped.code = err && err.code;
      wrapped.status = err && err.status;
      throw wrapped;
    }
  },
  async finishRun(runId, payload) {
    try { return await request(`/runs/${runId}/finish`, { method: 'POST', body: payload }); }
    catch (err) { throw new Error(err && err.message ? err.message : String(err)); }
  },
  async leaderboard() {
    try {
      const rows = await siteRequest("/api/leaderboard");
      if (Array.isArray(rows) && rows.length) return rows;
    } catch {}
    return readLb();
  },
  async submitScore(payload) {
    try {
      return await siteRequest("/api/leaderboard", { method: "POST", body: payload });
    } catch {
      return writeLb(payload);
    }
  },
};

export default api;
