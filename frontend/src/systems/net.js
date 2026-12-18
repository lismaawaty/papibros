import mqtt from "mqtt";
import api from "./api.js";

const RECONNECT_DELAY = 500;
const BROKER = "wss://broker.emqx.io:8084/mqtt";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const STALE_MS = 4000;
const START_TTL_MS = 24 * 60 * 60 * 1000;
let inviteOrigin = null;

function publicEnv(name) {
  const value = import.meta.env && import.meta.env[name];
  return value ? String(value).replace(/\/+$/, "") : "";
}

function brokerUrl() {
  return publicEnv("VITE_MQTT_URL") || BROKER;
}

function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, "");
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function newCode() {
  let code = "";
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return code;
}

export function createRoomConnection({ code, username, token, onState, onStart, onStatus } = {}) {
  const roomCode = String(code || "").toUpperCase();
  const name = username || "PEMAIN";
  const clientId = newId();
  const base = `papibros/room/${roomCode}`;
  const stateTopic = `${base}/state/+`;
  const startTopic = `${base}/start`;

  const players = new Map();
  let started = null;
  let highestStage = 1;
  let lastState = null;
  let currentStatus = "connecting";
  let closed = false;
  let startTimer = null;
  let publishTimer = null;
  let lastPublish = 0;
  let client = null;

  let connection = null;

  const self = () => ({
    id: clientId,
    name,
    x: 120,
    y: 500,
    flip: false,
    stage: 1,
    alive: true,
    playing: false,
    victory: false,
    enemies: [],
    hits: [],
    joinedAt: Date.now(),
    ts: Date.now(),
  });
  let me = self();

  const emitStatus = (value) => {
    currentStatus = value;
    if (typeof onStatus === "function") onStatus(value);
  };
  let pendingStart = null;
  const emitState = (value) => {
    lastState = value;
    const handler = (connection && connection.onState) || onState;
    if (typeof handler === "function") handler(value);
  };
  const emitStart = (value) => {
    const handler = (connection && connection.onStart) || onStart;
    if (typeof handler === "function") handler(value);
    else pendingStart = value;
  };

  const activePlayers = () => {
    const now = Date.now();
    const list = [me];
    for (const p of players.values()) {
      if (now - (p.ts || 0) < STALE_MS) list.push(p);
      else players.delete(p.id);
    }
    return list;
  };

  const hostId = () => {
    const list = activePlayers().sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
    return list.length ? list[0].id : clientId;
  };

  const snapshot = () => {
    const list = activePlayers();
    const host = hostId();
    const anyPlaying = list.some((p) => p.playing);
    for (const p of list) highestStage = Math.max(highestStage, Number(p.stage) || 1);
    const status = started || anyPlaying ? "playing" : list.length >= 2 ? "starting" : "waiting";
    return {
      type: "state",
      host,
      // Broker publik tidak selalu mengantar topik start; stage terbesar yang
      // pernah dikirim pemain mana pun jadi sumber kebenaran dan tidak mundur.
      stage: Math.max(Number(started && started.stage) || 1, highestStage),
      status,
      players: list.map((p) => ({
        id: p.id,
        name: p.name,
        x: p.x,
        y: p.y,
        flip: p.flip,
        stage: p.stage,
        alive: p.alive !== false,
        playing: p.playing === true,
        victory: p.victory === true,
        enemies: Array.isArray(p.enemies) ? p.enemies : [],
        hits: Array.isArray(p.hits) ? p.hits : [],
      })),
      you: clientId,
    };
  };

  const publishState = () => {
    if (!client || !client.connected || closed) return;
    me.ts = Date.now();
    me.playing = Boolean(started);
    client.publish(`${base}/state/${clientId}`, JSON.stringify(me), { qos: 0 });
    me.hits = [];
    lastPublish = me.ts;
  };

  const publishStart = (stage) => {
    if (!client || !client.connected || closed) return;
    started = { stage: Math.max(1, Math.min(999, Number(stage) || 1)), at: Date.now() };
    highestStage = Math.max(highestStage, started.stage);
    me.playing = true;
    me.stage = started.stage;
    client.publish(
      startTopic,
      JSON.stringify({ type: "start", stage: started.stage, host: hostId(), at: started.at }),
      { qos: 1, retain: true }
    );
    publishState();
    emitStart({ stage: started.stage, host: hostId() });
    emitState(snapshot());
  };

  const maybeAutoStart = () => {
    if (started || closed) return;
    if (activePlayers().length < 2) {
      if (startTimer) {
        clearTimeout(startTimer);
        startTimer = null;
        emitState(snapshot());
      }
      return;
    }
    if (startTimer) return;
    emitState(snapshot());
    startTimer = setTimeout(() => {
      startTimer = null;
      if (!started && activePlayers().length >= 2 && hostId() === clientId) {
        publishStart(hostPlayerStage());
      }
    }, 3000);
  };

  const hostPlayerStage = () => {
    const host = hostId();
    const p = host === clientId ? me : players.get(host);
    return Number(p && p.stage) || 1;
  };

  function connect() {
    if (closed) return;
    emitStatus("connecting");
    try {
      client = mqtt.connect(brokerUrl(), {
        clientId: `pb_${clientId}`,
        clean: true,
        reconnectPeriod: 1000,
        connectTimeout: 10000,
        keepalive: 20,
        protocolVersion: 4,
      });
    } catch (err) {
      emitStatus("closed");
      return;
    }

    client.on("connect", () => {
      emitStatus("open");
      client.subscribe([stateTopic, startTopic], { qos: 1 }, (err) => {
        if (err) return;
        publishState();
        emitState(snapshot());
      });
      if (publishTimer) clearInterval(publishTimer);
      publishTimer = setInterval(() => {
        publishState();
        if (!started) maybeAutoStart();
        else emitState(snapshot());
      }, 1000);
    });

    client.on("reconnect", () => emitStatus("connecting"));
    client.on("offline", () => emitStatus("closed"));
    client.on("error", () => {});

    client.on("message", (topic, payload) => {
      let msg;
      try {
        msg = JSON.parse(payload.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== "object") return;

      if (topic === startTopic) {
        if (msg.type !== "start") return;
        const age = Date.now() - Number(msg.at || 0);
        if (!Number.isFinite(age) || age < 0 || age > START_TTL_MS) return;
        const stage = Math.max(1, Math.min(999, Number(msg.stage) || 1));
        const at = Number(msg.at) || 0;
        highestStage = Math.max(highestStage, stage);
        // Stage terbaru menang: siapa pun yang masih hidup boleh memajukan room.
        if (!started || at >= started.at) {
          const changed = !started || stage !== started.stage;
          started = { stage, at: at || Date.now() };
          if (changed) emitStart({ stage, host: msg.host });
        }
        emitState(snapshot());
        return;
      }

      if (topic.startsWith(`${base}/state/`)) {
        const id = msg.id;
        if (!id || id === clientId) return;
        players.set(id, { ...msg, id, ts: Date.now() });
        if (!started) maybeAutoStart();
        emitState(snapshot());
      }
    });

    client.on("close", () => emitStatus("closed"));
  }

  connection = {
    code: roomCode,
    username: name,
    clientId,
    get invite() {
      return inviteLink({ code: roomCode });
    },
    get status() {
      return currentStatus;
    },
    send(state) {
      if (!state || typeof state !== "object") return;
      for (const key of ["x", "y", "flip", "stage", "alive", "victory", "enemies"]) {
        if (state[key] !== undefined) me[key] = state[key];
      }
      if (Array.isArray(state.hits)) {
        me.hits = me.hits.concat(state.hits).slice(-16);
      }
      const now = Date.now();
      if (now - lastPublish < 80) return;
      publishState();
    },
    start(stage) {
      publishStart(Number(stage) || hostPlayerStage());
    },
    setStage(stage) {
      publishStart(Number(stage) || hostPlayerStage());
    },
    close() {
      closed = true;
      if (startTimer) clearTimeout(startTimer);
      if (publishTimer) clearInterval(publishTimer);
      if (client) {
        try {
          client.end(true);
        } catch {}
        client = null;
      }
      emitStatus("closed");
    },
    getState() {
      return lastState || snapshot();
    },
    setHandler(fn) {
      connection.onState = fn;
    },
    flushStart() {
      if (pendingStart && connection.onStart) {
        const value = pendingStart;
        pendingStart = null;
        connection.onStart(value);
      }
    },
  };

  lastState = snapshot();
  connect();
  return connection;
}

export async function createRoom(token) {
  return { code: newCode() };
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
