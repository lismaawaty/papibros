import Phaser from "phaser";
import { api, isLoggedIn } from "../systems/api.js";

const GOLD = "#f6c945";
const MUTED = "#7f95b8";
const WHITE = "#f4f8ff";
const GREEN = "#5ee08a";
const RED = "#ff6b6b";

export default class ResultScene extends Phaser.Scene {
  constructor() {
    super("Result");
  }

  init(data) {
    data = data || {};
    const server = data.server;
    const result = {};
    if (server) {
      result.time_ms = server.time_ms;
      result.coins = server.coins;
      result.score = server.score;
      result.validated = server.validated;
    } else {
      result.time_ms = Math.round((data.time || 0) * 1000);
      result.coins = data.coins;
      result.score = data.score;
      result.validated = false;
    }
    result.failed = data.gameOver ?? data.failed ?? false;
    result.reason = data.reason;
    result.error = data.error;
    result.questDone = data.questDone;
    result.playerLevel = data.playerLevel;
    result.livesLeft = data.livesLeft;
    result.maxLives = data.maxLives;
    result.multiplayer = data.multiplayer;
    result.livesP1 = data.livesP1;
    result.livesP2 = data.livesP2;
    result.victory = data.victory;
    if (data.result && typeof data.result === "object") {
      Object.assign(result, data.result);
      if (server) {
        result.time_ms = server.time_ms;
        result.coins = server.coins;
        result.score = server.score;
        result.validated = server.validated;
      }
    }
    this.result = result;
    this.levelCode = data.level || data.levelCode || "hutan-01";
    this.roomCode = data.roomCode || null;
  }

  create() {
    const { width, height } = this.scale;
    const r = this.result;
    const cx = width / 2;
    this.buildBackdrop(width, height);

    const accent = r.failed ? 0xff6b6b : 0x5ee08a;
    this.add
      .image(cx, 54, "glow")
      .setTint(accent)
      .setScale(4.2, 1.5)
      .setAlpha(0.16)
      .setBlendMode(Phaser.BlendModes.ADD);

    const heading = r.failed ? "LEVEL GAGAL" : r.victory ? "TAMAT!" : "LEVEL SELESAI!";
    this.add
      .text(cx, 46, heading, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "19px",
        color: r.failed ? RED : GREEN,
        stroke: "#081120",
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const modeTag = r.multiplayer ? "  ·  2 PLAYER" : "";
    this.add
      .text(cx, 76, `${this.levelCode.toUpperCase()}  ·  HERO LV ${r.playerLevel || 1}${modeTag}`, {
        fontFamily: "VT323, monospace",
        fontSize: "17px",
        color: MUTED,
      })
      .setOrigin(0.5);

    if (r.failed && r.reason) {
      this.add
        .text(cx, 96, r.reason, {
          fontFamily: "VT323, monospace",
          fontSize: "16px",
          color: RED,
        })
        .setOrigin(0.5);
    }

    this.buildStatsPanel(cx, r);
    this.buildButtons(cx);
    this.buildBoard(cx);

    this.add
      .text(cx, 518, "ENTER / ketuk tombol  ·  ESC menu", {
        fontFamily: "VT323, monospace",
        fontSize: "15px",
        color: "#57698c",
      })
      .setOrigin(0.5);

    this.input.keyboard.once("keydown-ENTER", () => this.playAgain());
    this.input.keyboard.once("keydown-ESC", () => this.scene.start("Menu"));

    this.cameras.main.fadeIn(260, 6, 10, 18);
    this.loadLeaderboard();
  }

  buildBackdrop(width, height) {
    this.add.rectangle(0, 0, width, height, 0x070d18).setOrigin(0);
    const sky = this.add.graphics();
    const top = [7, 12, 24];
    const bottom = [26, 42, 70];
    const bands = 16;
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
    for (let i = 0; i < 60; i++) {
      sky.fillStyle(0xdfe8ff, 0.2 + Math.random() * 0.55);
      sky.fillRect(Math.random() * width, Math.random() * 300, 1, 1);
    }
    this.add
      .image(792, 128, "moon")
      .setScale(1.1)
      .setAlpha(0.9);
    this.add
      .tileSprite(0, 320, width, 240, "bg_mountains")
      .setOrigin(0, 0)
      .setAlpha(0.6);
    this.add
      .tileSprite(0, 356, width, 200, "bg_trees")
      .setOrigin(0, 0)
      .setAlpha(0.85);
    this.add
      .tileSprite(0, 430, width, 96, "bg_fog")
      .setOrigin(0, 0)
      .setAlpha(0.5);
    this.add.rectangle(0, 0, width, height, 0x050912, 0.58).setOrigin(0);
  }

  buildStatsPanel(cx, r) {
    const x = cx - 280;
    const y = 112;
    const w = 560;
    const h = 160;
    this.add
      .rectangle(x, y, w, h, 0x0b1424, 0.92)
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
    g.fillStyle(0x223147, 1);
    g.fillRect(x + 40, y + 56, w - 80, 1);
    g.fillRect(x + 40, y + 108, w - 80, 1);

    const stat = (label, value, col, row, color = WHITE) => {
      const lx = x + 28 + col * 278;
      const rx = lx + 246;
      const yy = y + 28 + row * 52;
      this.add
        .text(lx, yy, label, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "7px",
          color: MUTED,
        })
        .setOrigin(0, 0.5);
      this.add
        .text(rx, yy + 1, value, {
          fontFamily: "VT323, monospace",
          fontSize: "21px",
          color,
        })
        .setOrigin(1, 0.5);
    };

    stat("WAKTU", `${((r.time_ms || 0) / 1000).toFixed(2)} detik`, 0, 0);
    stat("KOIN", `${r.coins || 0}`, 1, 0, GOLD);
    stat("SKOR", `${r.score || 0}`, 0, 1, GOLD);
    const nyawa = r.multiplayer
      ? `${r.livesP1 ?? 0}/${r.maxLives ?? 5} · ${r.livesP2 ?? 0}/${r.maxLives ?? 5}`
      : `${Math.max(0, r.livesLeft ?? 0)}/${r.maxLives ?? 5}`;
    const lowHp = r.multiplayer
      ? (r.livesP1 ?? 0) <= 1 || (r.livesP2 ?? 0) <= 1
      : (r.livesLeft ?? 0) <= 1;
    stat("NYAWA", nyawa, 1, 1, lowHp ? RED : WHITE);
    stat("QUEST", r.questDone ? "Selesai" : "Belum", 0, 2, r.questDone ? GREEN : MUTED);
    stat("STATUS", r.validated ? "Tervalidasi" : "Lokal", 1, 2, r.validated ? GREEN : MUTED);

    if (r.error) {
      this.add
        .text(cx, y + h + 12, `Catatan: ${r.error}`, {
          fontFamily: "VT323, monospace",
          fontSize: "14px",
          color: "#b06f7a",
          wordWrap: { width: 540 },
        })
        .setOrigin(0.5, 0);
    }
  }

  playAgain() {
    // Tamat selalu kembali ke awal (Menu), termasuk dari room.
    if (this.result.victory || !this.roomCode) {
      this.scene.start("Menu");
      return;
    }
    this.scene.start("Menu", { room: this.roomCode });
  }

  buildButtons(cx) {
    const y = 322;
    const label = this.result.victory
      ? "KE MENU"
      : this.roomCode
      ? "MASUK ROOM"
      : "MAIN LAGI";
    this.btn(cx - 190, y, 180, label, 0x2f6fb5, () => this.playAgain());
    this.btn(cx, y, 180, "LEADERBOARD", 0x51427f, () => this.loadLeaderboard());
    this.btn(cx + 190, y, 180, "MENU", 0x8a5a33, () => this.scene.start("Menu"));
  }

  btn(x, y, w, label, color, cb) {
    const b = this.add
      .rectangle(x, y, w, 42, color)
      .setStrokeStyle(2, 0xffffff, 0.55)
      .setInteractive({ useHandCursor: true });
    const t = this.add
      .text(x, y, label, {
        fontFamily: "VT323, monospace",
        fontSize: "20px",
        color: WHITE,
      })
      .setOrigin(0.5);
    const base = color;
    b.on("pointerover", () => {
      b.setFillStyle(Phaser.Display.Color.IntegerToColor(base).brighten(22).color);
      b.setStrokeStyle(2, 0xf6c945, 1);
    });
    b.on("pointerout", () => {
      b.setFillStyle(base);
      b.setStrokeStyle(2, 0xffffff, 0.55);
    });
    b.on("pointerdown", cb);
    return { b, t };
  }

  buildBoard(cx) {
    this.add
      .text(cx, 366, "SKOR TERBAIK", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        color: GOLD,
      })
      .setOrigin(0.5);
    this.boardText = this.add
      .text(cx, 386, "", {
        fontFamily: "VT323, monospace",
        fontSize: "16px",
        color: WHITE,
        align: "center",
        lineSpacing: 3,
      })
      .setOrigin(0.5, 0);
  }

  async loadLeaderboard() {
    // Hasil async tidak boleh menggambar ke scene/teks yang sudah ditinggal.
    const canPaint = () =>
      Boolean(this.scene.isActive() && this.boardText && this.boardText.active && !this.boardText.destroyed);
    if (!canPaint()) return;
    if (!isLoggedIn()) {
      this.boardText.setText("Login untuk melihat leaderboard.");
      this.boardText.setColor(MUTED);
      return;
    }
    this.boardText.setText("Memuat leaderboard...");
    this.boardText.setColor(MUTED);
    try {
      const entries = await api.leaderboard(this.levelCode);
      if (!canPaint()) return;
      if (!entries.length) {
        this.boardText.setText("Belum ada skor.");
        return;
      }
      this.boardText.setColor(WHITE);
      this.boardText.setText(
        entries
          .slice(0, 5)
          .map(
            (e) =>
              `${e.rank}. ${e.username}  ${(e.time_ms / 1000).toFixed(1)}s  ${e.coins} koin  (${e.score})`
          )
          .join("\n")
      );
    } catch (err) {
      if (!canPaint()) return;
      this.boardText.setText(err.message || "Leaderboard gagal dimuat.");
      this.boardText.setColor(RED);
    }
  }
}
