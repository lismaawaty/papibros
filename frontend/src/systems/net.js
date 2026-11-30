import api from "./api.js";

const RECONNECT_DELAY = 500;
let inviteOrigin = null;

function publicEnv(name) {
  const value = import.meta.env && import.meta.env[name];
  return value ? String(value).replace(/\/+$/, "") : "";
}

function wsOrigin() {
  const publicWs = publicEnv("VITE_PUBLIC_WS");
  if (publicWs) return publicWs;
  const raw = api.base || "http://localhost:8000";
  const protocol = String(raw).indexOf("https:") === 0 ? "wss:" : "ws:";
  const host =
    typeof window !== "undefined" && window.location.hostname
      ? window.location.hostname
      : "localhost";
  return `${protocol}//${host}:8000`;
}

export function createRoomConnection({ code, username, token, onState, onStart, onStatus } = {}) {
  const roomCode = String(code || "").toUpperCase();
  const name = username || "PEMAIN";
  let lastState = null;
  let currentStatus = "connecting";
  let ws = null;
  let reconnectTimer = null;
  let closedByUser = false;
  let retried = false;

  let connection = null;

  const emitStatus = (value) => {
    currentStatus = value;
    if (typeof onStatus === "function") onStatus(value);
  };
  const emitState = (value) => {
    const handler = (connection && connection.onState) || onState;
    if (typeof handler === "function") handler(value);
  };
  const emitStart = (value) => {
    const handler = (connection && connection.onStart) || onStart;
    if (typeof handler === "function") handler(value);
  };

  function connect() {
    emitStatus("connecting");
    const url = `${wsOrigin()}/ws/rooms/${encodeURIComponent(roomCode)}?token=${encodeURIComponent(token || "")}`;
    const socket = new WebSocket(url);
    ws = socket;

    socket.onopen = () => emitStatus("open");
    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (!msg || typeof msg !== "object") return;
        if (msg.type === "state") {
          lastState = msg;
          if (msg.status) emitStatus(msg.status);
          emitState(msg);
        } else if (msg.type === "start") {
          lastState = {
            ...(lastState || {}),
            type: "state",
            stage: msg.stage,
            status: "playing",
            host: msg.host,
          };
          emitStatus("playing");
          emitStart(msg);
          emitState(lastState);
        }
      } catch {}
    };
    socket.onerror = () => {};
    socket.onclose = () => {
      emitStatus("closed");
      if (closedByUser || retried) return;
      retried = true;
      reconnectTimer = setTimeout(connect, RECONNECT_DELAY);
    };
  }

  connection = {
    code: roomCode,
    username: name,
    get invite() {
      return inviteLink({ code: roomCode });
    },
    get status() {
      return currentStatus;
    },
    send(state) {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify(state || {}));
    },
    start() {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify({ type: "start" }));
    },
    close() {
      closedByUser = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (ws) {
        try {
          ws.close();
        } catch {}
        ws = null;
      }
      emitStatus("closed");
    },
    getState() {
      return lastState;
    },
    setHandler(fn) {
      connection.onState = fn;
    },
  };
  connect();
  return connection;
}

export async function createRoom(token) {
  const data = await api.createRoom(token);
  return { code: data && data.code ? String(data.code).toUpperCase() : "" };
}

export async function resolveInviteOrigin() {
  const override = publicEnv("VITE_PUBLIC_ORIGIN");
  if (override) {
    inviteOrigin = override;
    return inviteOrigin;
  }
  if (typeof window === "undefined") return "";
  const hostname = window.location.hostname;
  if (hostname !== "localhost" && hostname !== "127.0.0.1") {
    inviteOrigin = window.location.origin;
    return inviteOrigin;
  }
  try {
    const info = await api.networkInfo();
    const host = info && info.host ? String(info.host) : "";
    if (host && host !== "127.0.0.1") {
      const scheme = window.location.protocol === "https:" ? "https" : "http";
      inviteOrigin = `${scheme}://${host}:5173`;
      return inviteOrigin;
    }
  } catch {}
  inviteOrigin = window.location.origin;
  return inviteOrigin;
}

export function inviteLink({ code } = {}) {
  const origin = publicEnv("VITE_PUBLIC_ORIGIN") || inviteOrigin ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${origin}/ludo?room=${encodeURIComponent(String(code || "").toUpperCase())}`;
}

export async function googleSignIn(idToken) {
  const data = await api.googleLogin(idToken);
  return { access_token: data.access_token, username: data.username };
}
