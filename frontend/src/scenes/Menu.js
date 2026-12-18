import Phaser from "phaser";
import { api, isLoggedIn, setToken, setUsername, getUsername, getToken, localAuth } from "../systems/api.js";
import { createRoom, createRoomConnection, googleSignIn, resolveInviteOrigin } from "../systems/net.js";

const GOLD = "#f6c945";
const MUTED = "#7f95b8";
const WHITE = "#f4f8ff";
const GREEN = "#5ee08a";
const RED = "#ff6b6b";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    const { width, height } = this.scale;
    this.children.removeAll();
    this.usernameInput = null;
    this.passwordInput = null;
    this.roomInput = null;
    this.activeField = "username";
    this.authMode = "login";
    this.busy = false;
    if (this.caretTween) {
      this.caretTween.remove();
      this.caretTween = null;
    }
    if (this.typingHandler) {
      window.removeEventListener("keydown", this.typingHandler);
      this.typingHandler = null;
    }
    if (this.pasteHandler) {
      window.removeEventListener("paste", this.pasteHandler);
      this.pasteHandler = null;
    }
    this.inviteObjects = [];
    this.lobbyStatus = null;
    this.pendingRoom = null;
    this._enteringGame = false;

    const launch = this.scene.settings.data || {};
    const launchRoom = String(launch.room || "").trim().toUpperCase();
    if (/^[A-Z0-9]{6}$/.test(launchRoom)) {
      this.pendingInvite = { code: launchRoom };
      this.inviteHandled = false;
      this.inviteChecked = true;
    }

    this.buildBackdrop(width, height);

    const cx = width / 2;
    this.add
      .image(cx, 62, "glow")
      .setTint(0xf6c945)
      .setScale(4.6, 1.5)
      .setAlpha(0.18)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.add
      .text(cx, 58, "PAPIBROS", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "26px",
        color: GOLD,
        stroke: "#081120",
        strokeThickness: 7,
      })
      .setOrigin(0.5);
    this.add
      .text(cx, 94, "PIXEL RPG PLATFORMER", {
        fontFamily: "VT323, monospace",
        fontSize: "19px",
        color: "#9fc4e8",
      })
      .setOrigin(0.5);
    this.add.rectangle(cx, 112, 180, 2, 0xf6c945, 0.45);

    if (isLoggedIn()) {
      this.buildLoggedIn(width, height);
    } else {
      this.buildLoggedOut(width, height);
    }

    if (!this.inviteChecked) {
      this.inviteChecked = true;
      const params = new URLSearchParams(window.location.search);
      let code = (params.get("room") || "").trim().toUpperCase();
      const pathMatch = window.location.pathname.match(/\/room\/([A-Za-z0-9]{6})\/?$/i);
      if (!code && pathMatch) code = pathMatch[1].toUpperCase();
      if (/^[A-Z0-9]{6}$/.test(code)) this.pendingInvite = { code };
    }
    if (this.pendingInvite && !isLoggedIn()) {
      if (this.message) {
        this.message
          .setText(`Login / Daftar dulu untuk gabung ROOM ${this.pendingInvite.code}`)
          .setColor(GOLD);
      }
    } else if (this.pendingInvite && !this.inviteHandled) {
      this.inviteHandled = true;
      const invite = this.pendingInvite;
      this.pendingInvite = null;
      this.time.delayedCall(700, () => {
        if (this.scene.isActive("Menu")) this.joinInvite(invite.code);
      });
    }
  }

  buildBackdrop(width, height) {
    this.add.rectangle(0, 0, width, height, 0x070d18).setOrigin(0);
    const sky = this.add.graphics();
    const top = [8, 14, 28];
    const bottom = [28, 45, 74];
    const bands = 18;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const color = Phaser.Display.Color.GetColor(
        Math.round(top[0] + (bottom[0] - top[0]) * t),
        Math.round(top[1] + (bottom[1] - top[1]) * t),
        Math.round(top[2] + (bottom[2] - top[2]) * t)
      );
      sky.fillStyle(color, 1);
      sky.fillRect(0, (height / bands) * i, width, height / bands + 1);
    }
    for (let i = 0; i < 80; i++) {
      sky.fillStyle(0xdfe8ff, 0.18 + Math.random() * 0.55);
      const s = Math.random() < 0.12 ? 2 : 1;
      sky.fillRect(Math.random() * width, Math.random() * 320, s, s);
    }

    this.add
      .image(800, 138, "moon")
      .setScale(1.15)
      .setAlpha(0.85);
    this.add
      .tileSprite(0, 306, width, 240, "bg_mountains")
      .setOrigin(0, 0)
      .setAlpha(0.6);
    this.add
      .tileSprite(0, 346, width, 200, "bg_trees")
      .setOrigin(0, 0)
      .setAlpha(0.9);
    this.add
      .tileSprite(0, 424, width, 96, "bg_fog")
      .setOrigin(0, 0)
      .setAlpha(0.55);

    for (let i = 0; i < 14; i++) {
      const ember = this.add.circle(
        Phaser.Math.Between(30, width - 30),
        Phaser.Math.Between(200, 480),
        Phaser.Math.Between(1, 2),
        0xffd166,
        0.7
      );
      this.tweens.add({
        targets: ember,
        y: ember.y - Phaser.Math.Between(30, 80),
        alpha: 0,
        duration: Phaser.Math.Between(2600, 5200),
        delay: Phaser.Math.Between(0, 2600),
        repeat: -1,
        ease: "Sine.easeOut",
      });
    }

    this.add.rectangle(0, 0, width, height, 0x050912, 0.42).setOrigin(0);
    this.add.rectangle(0, 498, width, 42, 0x04080f, 0.88).setOrigin(0);
  }

  panel(x, y, w, h) {
    this.add
      .rectangle(x + 6, y + 8, w, h, 0x03060c, 0.45)
      .setOrigin(0, 0);
    const p = this.add
      .rectangle(x, y, w, h, 0x0b1424, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0x2b3d5c);
    const g = this.add.graphics();
    g.fillStyle(0xf6c945, 0.8);
    const s = 7;
    g.fillRect(x, y, s, 2);
    g.fillRect(x, y, 2, s);
    g.fillRect(x + w - s, y, s, 2);
    g.fillRect(x + w - 2, y, 2, s);
    g.fillRect(x, y + h - 2, s, 2);
    g.fillRect(x, y + h - s, 2, s);
    g.fillRect(x + w - s, y + h - 2, s, 2);
    g.fillRect(x + w - 2, y + h - s, 2, s);
    return p;
  }

  btn(label, x, y, w, h, color, cb, textColor = WHITE) {
    const b = this.add
      .rectangle(x, y, w, h, color)
      .setStrokeStyle(2, 0xffffff, 0.5)
      .setInteractive({ useHandCursor: true });
    const t = this.add
      .text(x, y, label, {
        fontFamily: "VT323, monospace",
        fontSize: "19px",
        color: textColor,
      })
      .setOrigin(0.5);
    b.on("pointerover", () => {
      b.setFillStyle(Phaser.Display.Color.IntegerToColor(color).brighten(20).color);
      b.setStrokeStyle(2, 0xf6c945, 1);
    });
    b.on("pointerout", () => {
      b.setFillStyle(color);
      b.setStrokeStyle(2, 0xffffff, 0.5);
    });
    b.on("pointerdown", () => {
      if (!this.busy) cb();
    });
    return { b, t };
  }

  buildLoggedOut(width) {
    const cx = width / 2;
    const x = cx - 230;
    const y = 154;
    const w = 460;
    const h = 316;
    this.panel(x, y, w, h);

    this.add
      .text(cx, y + 26, "MASUK / DAFTAR", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "11px",
        color: WHITE,
      })
      .setOrigin(0.5);
    this.add.rectangle(cx, y + 44, 380, 1, 0x2b3d5c, 1);

    this.usernameInput = this.makeField(cx, y + 86, 380, "USERNAME", "text", "username");
    this.passwordInput = this.makeField(cx, y + 140, 380, "PASSWORD", "password", "password");
    this.caretTween = this.tweens.add({
      targets: [this.usernameInput.caret, this.passwordInput.caret],
      alpha: 0,
      duration: 430,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.focusField("username");

    this.btn("MASUK", cx - 95, y + 192, 170, 40, 0x2f6fb5, () => this.doAuth("login"));
    this.btn("DAFTAR", cx + 95, y + 192, 170, 40, 0x2f8f5a, () => this.doAuth("register"));
    this.btn("GOOGLE", cx, y + 232, 380, 32, 0x8e5bb0, () => this.doGoogle());

    const demo = this.add
      .rectangle(cx, y + 268, 380, 34, 0x14343f)
      .setStrokeStyle(2, 0x3d8f8f, 1)
      .setInteractive({ useHandCursor: true });
    const demoText = this.add
      .text(cx, y + 268, "AKUN DEMO   demo / demo1234", {
        fontFamily: "VT323, monospace",
        fontSize: "17px",
        color: GOLD,
      })
      .setOrigin(0.5);
    demo.on("pointerover", () => demo.setFillStyle(0x1a4550));
    demo.on("pointerout", () => demo.setFillStyle(0x14343f));
    demo.on("pointerdown", () => {
      if (this.busy) return;
      this.usernameInput.value = "demo";
      this.passwordInput.value = "demo1234";
      this.usernameInput.text.setText("demo");
      this.passwordInput.text.setText("********");
      this.doAuth("login");
    });

    this.add
      .text(cx, y + 296, "Tab ganti kolom  ·  Enter masuk", {
        fontFamily: "VT323, monospace",
        fontSize: "14px",
        color: "#57698c",
      })
      .setOrigin(0.5);

    this.message = this.add
      .text(cx, 488, "", {
        fontFamily: "VT323, monospace",
        fontSize: "16px",
        color: RED,
        align: "center",
        wordWrap: { width: 460 },
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 520, "A/D atau joystick gerak  ·  W/JMP lompat  ·  SPASI/DGE dodge  ·  KLIK/ATK serang", {
        fontFamily: "VT323, monospace",
        fontSize: "15px",
        color: "#6f83b3",
      })
      .setOrigin(0.5);

    this.installInputListeners();
  }

  buildLoggedIn(width) {
    const cx = width / 2;
    const x = cx - 230;
    const y = 124;
    const w = 460;
    const h = 364;
    this.panel(x, y, w, h);

    this.add
      .text(cx, y + 28, `SELAMAT DATANG, ${String(getUsername() || "PENJAGA").toUpperCase()}!`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "11px",
        color: GREEN,
      })
      .setOrigin(0.5);
    this.add
      .text(cx, y + 52, "A/D · W lompat · SPASI dodge · KLIK kiri serang · kanan parry", {
        fontFamily: "VT323, monospace",
        fontSize: "14px",
        color: MUTED,
      })
      .setOrigin(0.5);
    this.add.rectangle(cx, y + 70, 380, 1, 0x2b3d5c, 1);

    this.btn("MULAI PETUALANGAN", cx, y + 100, 380, 36, 0x2f6fb5, () =>
      this.scene.start("Game", { levelCode: "hutan-01" })
    );
    this.btn("2 PLAYER LOKAL", cx, y + 142, 380, 36, 0x2f8f8f, () =>
      this.scene.start("Game", { levelCode: "hutan-01", multiplayer: true })
    );
    this.btn("BUAT ROOM ONLINE", cx, y + 184, 380, 36, 0x3b6ea8, () => this.startOnline(true));
    this.roomInput = this.makeField(cx - 105, y + 234, 170, "KODE / LINK ROOM", "text", "room");
    this.btn("GABUNG", cx + 110, y + 234, 120, 34, 0x2f8f8f, () => this.startOnline(false));
    this.btn("LEADERBOARD", cx, y + 276, 380, 32, 0x51427f, () => this.showLeaderboard());
    this.btn("KELUAR", cx, y + 316, 380, 28, 0x6f2f33, () => {
      if (this.onlineRoom) this.onlineRoom.close();
      setToken(null);
      setUsername(null);
      this.create();
    }, "#ffd7d7");

    this.message = this.add
      .text(cx, y + 346, "", {
        fontFamily: "VT323, monospace",
        fontSize: "15px",
        color: RED,
        align: "center",
        wordWrap: { width: 420 },
      })
      .setOrigin(0.5);

    this.leaderboardBox = this.add.container(0, 0);
    this.boardHint = this.add
      .text(cx, y + 358, "TEKAN LEADERBOARD UNTUK MELIHAT SKOR", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#57698c",
      })
      .setOrigin(0.5);

    this.activeField = "room";
    this.caretTween = this.tweens.add({
      targets: [this.roomInput.caret],
      alpha: 0,
      duration: 430,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.focusField("room");

    this.installInputListeners();
  }

  installInputListeners() {
    // Pakai listener DOM langsung: antrean KeyboardPlugin Phaser bisa memancarkan
    // event yang sama dua kali bila beberapa tombol masuk dalam satu frame.
    this.typingHandler = (e) => this.handleTyping(e);
    this.pasteHandler = (e) => this.handlePaste(e);
    window.addEventListener("keydown", this.typingHandler);
    window.addEventListener("paste", this.pasteHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("keydown", this.typingHandler);
      window.removeEventListener("paste", this.pasteHandler);
    });
  }

  handlePaste(e) {
    if (this.busy || !this.activeField) return;
    const field = this.fieldFor(this.activeField);
    if (!field) return;
    const clipboard = e.clipboardData || window.clipboardData;
    const text = clipboard ? clipboard.getData("text") : "";
    if (!text) return;
    e.preventDefault();
    field.value = (field.value || "") + text;
    this.renderField(field);
  }

  renderField(field) {
    const value = field.value || "";
    const shown =
      field.name === "room" && value.length > 26
        ? `${value.slice(0, 16)}…${value.slice(-9)}`
        : value;
    field.text.setText(field.type === "password" ? "*".repeat(value.length) : shown);
    this.positionCaret(field);
  }

  makeField(cx, fy, w, label, type, name) {
    const left = cx - w / 2;
    this.add
      .text(left + 10, fy - 27, label, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: MUTED,
      })
      .setOrigin(0, 0.5);
    const rect = this.add
      .rectangle(cx, fy, w, 34, 0x0d1520)
      .setStrokeStyle(1, 0x3f5488)
      .setInteractive({ useHandCursor: true });
    const text = this.add
      .text(left + 10, fy, "", {
        fontFamily: "VT323, monospace",
        fontSize: "18px",
        color: WHITE,
      })
      .setOrigin(0, 0.5);
    const caret = this.add
      .rectangle(left + 10, fy, 2, 19, 0xf6c945, 1)
      .setOrigin(0, 0.5)
      .setVisible(false);
    rect.on("pointerdown", () => this.focusField(name));
    return { rect, text, caret, type, name, value: "" };
  }

  fields() {
    return [this.usernameInput, this.passwordInput, this.roomInput].filter(Boolean);
  }

  fieldFor(name) {
    return this.fields().find((f) => f.name === name) || null;
  }

  focusField(name) {
    this.activeField = name;
    this.fields().forEach((f) => {
      const active = f.name === name;
      f.rect.setStrokeStyle(active ? 2 : 1, active ? 0xf6c945 : 0x3f5488, 1);
      f.caret.setVisible(active);
      this.positionCaret(f);
    });
  }

  positionCaret(field) {
    field.caret.x = field.text.x + field.text.width + 2;
  }

  handleTyping(e) {
    const fields = this.fields();
    if (!fields.length) return;
    if (this.busy || e.ctrlKey || e.metaKey || e.altKey) return;
    const active = this.activeField || fields[0].name;
    const target = this.fieldFor(active) || fields[0];

    if (e.key === "Tab") {
      e.preventDefault();
      const i = fields.findIndex((f) => f.name === active);
      this.focusField(fields[(i + 1) % fields.length].name);
      return;
    }
    if (e.key === "Enter") {
      if (active === "room") this.startOnline(false);
      else this.doAuth(this.authMode || "login");
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      target.value = (target.value || "").slice(0, -1);
    } else if (e.key.length === 1) {
      if (e.key === " ") {
        e.preventDefault();
        return;
      }
      if (target === this.roomInput && (target.value || "").length >= 200) return;
      target.value = (target.value || "") + e.key;
    } else {
      return;
    }

    this.renderField(target);
    this.focusField(active);
  }

  async doAuth(mode) {
    if (this.busy || !this.usernameInput) return;
    const username = (this.usernameInput.value || "").trim();
    const password = this.passwordInput.value || "";
    this.authMode = mode;

    if (username.length < 3) {
      this.message.setText("Username minimal 3 karakter").setColor(RED);
      return;
    }
    if (password.length < 4) {
      this.message.setText("Password minimal 4 karakter").setColor(RED);
      return;
    }

    this.busy = true;
    this.message.setText("Menghubungkan...").setColor(MUTED);
    try {
      const res =
        mode === "register" ? await api.register(username, password) : await api.login(username, password);
      setToken(res.access_token);
      setUsername(res.username);
      this.busy = false;
      this.message.setText("");
      this.create();
    } catch (err) {
      if (err && err.code === "NETWORK") {
        try {
          const res = await localAuth(username, password, mode);
          setToken(res.access_token);
          setUsername(res.username);
          this.busy = false;
          this.create();
          if (this.message && this.message.active) {
            this.message.setText("Main lokal di perangkat ini. Mabar lewat room online.").setColor(GOLD);
          }
          return;
        } catch (localErr) {
          this.busy = false;
          this.message.setText(localErr.message).setColor(RED);
          return;
        }
      }
      this.busy = false;
      this.message.setText(err.message).setColor(RED);
    }
  }

  parseInvite(raw) {
    const text = String(raw || "").trim();
    if (!text) return null;
    if (/^[A-Za-z0-9]{6}$/.test(text)) return { code: text.toUpperCase() };
    try {
      const url = new URL(text, window.location.origin);
      const pathMatch = url.pathname.match(/\/room\/([A-Za-z0-9]{6})\/?$/i);
      const fromPath = pathMatch ? pathMatch[1] : "";
      const fromQuery = url.searchParams.get("room") || "";
      const code = String(fromPath || fromQuery).trim().toUpperCase();
      return /^[A-Z0-9]{6}$/.test(code) ? { code } : null;
    } catch {
      return null;
    }
  }

  statusLabel(status) {
    if (status === "open" || status === "connecting") return "MENGHUBUNGKAN";
    if (status === "starting") return "MULAI 3 DETIK";
    if (status === "playing") return "BERMAIN";
    if (status === "closed") return "TERPUTUS";
    return "MENUNGGU PEMAIN";
  }

  enterGame(room, stage) {
    if (!room || this._enteringGame || !this.scene.isActive("Menu")) return;
    this._enteringGame = true;
    room.onStart = null;
    this.clearInvite();
    this.busy = false;
    this.scene.start("Game", {
      stage: Number(stage) >= 1 ? Math.floor(Number(stage)) : 1,
      online: true,
      room,
    });
  }

  async joinInvite(code) {
    if (!isLoggedIn() || this.busy) return;
    this.busy = true;
    try {
      this.connectRoom({ code, isHost: false });
      if (this.message && this.message.active) {
        this.message.setText(`Gabung ROOM ${code}`).setColor(GREEN);
      }
    } catch (err) {
      this.busy = false;
      if (this.message && this.message.active) {
        this.message.setText(err && err.message ? err.message : "Room tidak ditemukan").setColor(RED);
      }
    }
  }

  connectRoom({ code, token, username, isHost }) {
    let room = null;
    let opened = false;
    const roomCode = String(code || "").toUpperCase();

    room = createRoomConnection({
      code: roomCode,
      username: username || getUsername() || "PEMAIN",
      token: token || getToken(),
      onStatus: (status) => {
        if (!room) return;
        if (status === "open") opened = true;
        if (status === "closed" && this.scene.isActive("Menu")) {
          if (this.lobbyStatus && this.lobbyStatus.active) {
            this.lobbyStatus.setText(this.statusLabel(status));
          }
          if (this.message && this.message.active && !opened) {
            this.message.setText("Room tidak ditemukan").setColor(RED);
          }
        }
      },
    });
    this.onlineRoom = room;
    this.busy = false;

    room.onState = (state) => {
      if (!state) return;
      const count = Array.isArray(state.players) ? state.players.length : 0;
      if (this.lobbyStatus && this.lobbyStatus.active) {
        this.lobbyStatus.setText(`PEMAIN ${count}/4 · ${this.statusLabel(state.status)}`);
      }
      if (state.status === "playing") this.enterGame(room, state.stage);
    };
    room.onStart = (msg) => this.enterGame(room, msg && msg.stage);
    if (typeof room.flushStart === "function") room.flushStart();

    this.showInvite(room, Boolean(isHost));
    return room;
  }

  copyText(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    if (this.message && this.message.active) {
      this.message.setText("Link tersalin").setColor(GREEN);
    }
  }

  clearInvite() {
    if (this.inviteObjects) this.inviteObjects.forEach((o) => o.destroy());
    this.inviteObjects = [];
    this.lobbyStatus = null;
  }

  cancelRoom(room) {
    if (this.onlineRoom === room) this.onlineRoom = null;
    if (room) room.close();
    this.clearInvite();
    this.busy = false;
    if (this.message && this.message.active) {
      this.message.setText("Room dibatalkan").setColor(MUTED);
    }
  }

  showInvite(room, isHost) {
    this.clearInvite();
    const objects = [];
    const add = (o) => {
      objects.push(o);
      return o;
    };
    const cx = this.scale.width / 2;
    add(this.add.rectangle(cx, 510, 460, 56, 0x061421, 0.97).setStrokeStyle(1, 0x2f8f8f));
    add(
      this.add
        .text(cx, 491, `ROOM ${room.code}, salin atau bagikan via WA`, {
          fontFamily: "VT323, monospace",
          fontSize: "15px",
          color: GOLD,
          align: "center",
        })
        .setOrigin(0.5)
    );
    this.lobbyStatus = add(
      this.add
        .text(cx, 510, "PEMAIN 1/4 · MENUNGGU PEMAIN", {
          fontFamily: "VT323, monospace",
          fontSize: "14px",
          color: "#9fc4e8",
        })
        .setOrigin(0.5)
    );

    const button = (x, w, label, color, cb, font = "VT323, monospace", size = "13px") => {
      const box = add(
        this.add
          .rectangle(x, 531, w, 17, color, 0.96)
          .setStrokeStyle(1, 0xffffff, 0.4)
          .setInteractive({ useHandCursor: true })
      );
      add(
        this.add
          .text(x, 531, label, { fontFamily: font, fontSize: size, color: WHITE })
          .setOrigin(0.5)
      );
      box.on("pointerdown", cb);
    };

    button(cx - 165, 92, "SALIN", 0x2f6fb5, () => this.copyText(room.invite));
    button(cx - 55, 92, "BAGIKAN WA", 0x128c7e, () => {
      const url = `https://wa.me/?text=${encodeURIComponent(room.invite + "  gabung mabar Papibros")}`;
      window.open(url, "_blank", "noopener,noreferrer");
    });
    if (isHost) {
      button(
        cx + 55,
        92,
        "MULAI MAIN",
        0x2f8f5a,
        () => room.start(),
        '"Press Start 2P", monospace',
        "8px"
      );
    }
    button(
      isHost ? cx + 165 : cx + 55,
      isHost ? 70 : 92,
      "BATAL",
      0x6f2f33,
      () => this.cancelRoom(room),
      "VT323, monospace",
      "13px"
    );
    this.inviteObjects = objects;
  }

  async startOnline(isCreate) {
    if (this.busy) return;
    const token = getToken();
    if (!token) {
      this.message.setText("Masuk dulu untuk main online").setColor(RED);
      return;
    }
    this.busy = true;
    this.message.setText(isCreate ? "Membuat room..." : "Menggabung room...").setColor(MUTED);
    try {
      if (isCreate) {
        await resolveInviteOrigin();
        const created = await createRoom(token);
        const code = created.code;
        if (!code) throw new Error("Room tidak diterima server");
        this.connectRoom({ code, token, username: getUsername() || "PEMAIN", isHost: true });
        if (this.message && this.message.active) {
          this.message.setText(`ROOM ${code}, bagikan linknya`).setColor(GREEN);
        }
      } else {
        const raw = ((this.roomInput && this.roomInput.value) || "").trim();
        const parsed = this.parseInvite(raw);
        if (!parsed) {
          this.busy = false;
          this.message.setText("Kode / link room tidak valid").setColor(RED);
          return;
        }
        this.connectRoom({ code: parsed.code, token, username: getUsername() || "PEMAIN", isHost: false });
        if (this.message && this.message.active) {
          this.message.setText(`Gabung ROOM ${parsed.code}`).setColor(GREEN);
        }
      }
    } catch (err) {
      this.busy = false;
      this.message.setText(err && err.message ? err.message : String(err)).setColor(RED);
    }
  }

  loadGoogleIdentity() {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      return Promise.resolve(window.google);
    }
    if (this._gisPromise) return this._gisPromise;
    this._gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () =>
        window.google && window.google.accounts && window.google.accounts.id
          ? resolve(window.google)
          : reject(new Error("Google Identity Services tidak tersedia"));
      script.onerror = () => reject(new Error("Gagal memuat Google Identity Services"));
      document.head.appendChild(script);
    });
    return this._gisPromise;
  }

  async doGoogle() {
    const clientId = import.meta.env?.VITE_GOOGLE_CLIENT_ID || "";
    if (!clientId) {
      this.message.setText("Google butuh VITE_GOOGLE_CLIENT_ID").setColor(RED);
      return;
    }
    if (this.busy) return;
    this.busy = true;
    this.message.setText("Menghubungkan ke Google...").setColor(MUTED);
    try {
      const google = await this.loadGoogleIdentity();
      const finish = async (credential) => {
        if (!credential) {
          this.busy = false;
          this.message.setText("Login Google dibatalkan").setColor(RED);
          return;
        }
        try {
          const res = await googleSignIn(credential);
          setToken(res.access_token);
          setUsername(res.username);
          this.busy = false;
          this.create();
        } catch (err) {
          this.busy = false;
          this.message.setText(err.message || String(err)).setColor(RED);
        }
      };
      google.accounts.id.initialize({ client_id: clientId, callback: ({ credential }) => finish(credential) });
      google.accounts.id.prompt();
    } catch (err) {
      this.busy = false;
      this.message.setText(err.message || String(err)).setColor(RED);
    }
  }

  async showLeaderboard() {
    const { width } = this.scale;
    if (this.leaderboardBox.list.length) {
      this.leaderboardBox.removeAll(true);
      if (this.boardHint) this.boardHint.setAlpha(1);
      return;
    }
    if (this.boardHint) this.boardHint.setAlpha(0);
    this.leaderboardBox.add(
      this.add
        .rectangle(width / 2, 386, 420, 156, 0x08111f, 0.98)
        .setStrokeStyle(2, 0x2b3d5c)
    );
    this.leaderboardBox.add(
      this.add
        .text(width / 2, 324, "SKOR TERBAIK", {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "8px",
          color: GOLD,
        })
        .setOrigin(0.5)
    );
    try {
      const entries = await api.leaderboard("hutan-01");
      if (!entries.length) {
        this.leaderboardBox.add(
          this.add
            .text(width / 2, 358, "Belum ada skor. Main dulu!", {
              fontFamily: "VT323, monospace",
              fontSize: "16px",
              color: MUTED,
            })
            .setOrigin(0.5)
        );
        return;
      }
      const lines = entries
        .slice(0, 3)
        .map((e) => `${e.rank}. ${e.username}  ${(e.time_ms / 1000).toFixed(1)}s  ${e.coins} koin`)
        .join("\n");
      this.leaderboardBox.add(
        this.add
          .text(width / 2, 352, lines, {
            fontFamily: "VT323, monospace",
            fontSize: "15px",
            color: WHITE,
            align: "center",
            lineSpacing: 2,
          })
          .setOrigin(0.5, 0)
      );
    } catch (err) {
      this.leaderboardBox.add(
        this.add
          .text(width / 2, 358, err.message, {
            fontFamily: "VT323, monospace",
            fontSize: "15px",
            color: RED,
          })
          .setOrigin(0.5)
      );
    }
  }
}
