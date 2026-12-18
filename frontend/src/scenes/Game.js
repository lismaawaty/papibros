import Phaser from "phaser";
import Player from "../entities/Player.js";
import Enemy from "../entities/Enemy.js";
import Boss from "../entities/Boss.js";
import HUD from "../ui/HUD.js";
import TouchControls from "../systems/touchControls.js";
import api, { getUsername } from "../systems/api.js";
import {
  levelIndexFor,
  levelByStage,
  stageForLevelCode,
  cycleForStage,
  nextStage,
  themeForStage,
  layoutForStage,
} from "../systems/levels.js";

const TS = 40;
const LEVEL_CODE = "hutan-01";
const WORLD_W = 2000;
const GROUND_Y = 500;
const SKY_W = 960;
const SKY_H = 540;
const DEFAULT_THEME = {
  skyTop: 0x0a1120,
  skyBottom: 0x1f304e,
  moonTint: 0xbfd4f5,
  mountainTint: 0xffffff,
  treeTint: 0xffffff,
  fogTint: 0xffffff,
  ambientTint: 0x2f7d6a,
};

export default class Game extends Phaser.Scene {
  constructor() {
    super("Game");
  }

  create(data) {
    const dataStage = data ? Number(data.stage) : NaN;
    this.stage =
      Number.isInteger(dataStage) && dataStage >= 1
        ? dataStage
        : stageForLevelCode((data && data.levelCode) || LEVEL_CODE);
    this.cycle = cycleForStage(this.stage);
    this.worldWidth = WORLD_W;
    this.bossKind = ((this.cycle - 1) % 5) + 1;
    this.levelConfig = levelByStage(this.stage);
    this.theme = themeForStage(this.stage);
    this.layout = layoutForStage(this.stage);
    this.levelCode = this.levelConfig.code;
    this.levelIndex = levelIndexFor(this.levelCode);
    this.multiplayer = Boolean(data && data.multiplayer);
    this.carry = (data && data.carry) || null;
    this.cutscene = false;
    this.transitioning = false;
    this.victory = false;
    this.finished = false;
    this.online = Boolean(data && data.online);
    this.room = this.online ? data.room : null;
    this.remotePlayers = new Map();
    this.localNetworkId = null;
    this.isLocalHost = false;
    this._lastNetSend = 0;
    this._roomClosed = false;
    this._keepRoomOnShutdown = false;
    this.revivesMax = 2;
    this.revivesLeft = 2;
    this.reviveAt = 0;
    this._reviveEvent = null;
    this._onlineGameOverTimer = null;
    this._lastNetState = null;
    this._netEnemiesReady = false;
    this.timer = 0;
    this.runId = null;
    this.coinsCount = 0;
    this.enemies = [];
    this.solids = [];
    this.tiles = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    // Defaults grup: kalau tidak diset, Phaser mengembalikan gravity ke true
    // saat sprite dimasukkan ke group sehingga koin/potion jatuh menembus dunia.
    this.coins = this.physics.add.group({ allowGravity: false, immovable: true });
    this.potions = this.physics.add.group({ allowGravity: false, immovable: true });
    this.playerStart = { x: 120, y: GROUND_Y - 8 };
    this.checkpoint = { x: this.playerStart.x, y: GROUND_Y };
    this.quest = {
      coins: 0,
      targetCoins: this.levelConfig.coinCount,
      enemyKills: 0,
      targetEnemies: this.levelConfig.enemies.length,
      bossDown: !this.levelConfig.boss,
      done: false,
      rewardGiven: false,
    };

    this.buildLevel();

    this.player = new Player(this, this.playerStart.x, this.playerStart.y);
    this.players = [this.player];
    if (this.multiplayer) {
      this.player2 = new Player(this, this.playerStart.x + 78, this.playerStart.y);
      this.player2.setTint(0x8fd8ff);
      this.player2.shadow.setFillStyle(0x123c55, 0.55);
      this.players.push(this.player2);
    }
    if (this.carry) {
      this.timer = this.carry.time || 0;
      this.coinsCount = this.carry.coins || 0;
      this.carry.players.forEach((s, i) => {
        const p = this.players[i];
        if (!p || !s) return;
        p.level = s.level;
        p.xp = s.xp;
        p.xpNext = s.xpNext;
        p.lives = s.lives;
        p.maxLives = s.maxLives;
        p.potions = s.potions;
      });
    }
    if (this.online) {
      // Bonus dari kawan: yang tumbang ikut bangkit saat stage berikutnya.
      this.revivesLeft = this.revivesMax;
      if (this.player.lives <= 0) this.player.lives = this.player.maxLives;
    }
    this.setupPhysics();
    this.setupInput();
    this.setupBackdrop();
    this.hud = new HUD(this);
    if (this.online) this.buildReviveUi();
    this.touchControls = new TouchControls(this);
    if (this.touchControls.enabled && this.reviveCounter) this.reviveCounter.setPosition(196, 468);
    this.hud.setStage(`${this.levelConfig.name} · P${this.cycle}`);
    if (this.boss) {
      this.time.delayedCall(320, () => {
        if (!this.finished && this.boss && this.boss.alive) {
          this.hud.flash(`${this.boss.bossName} MUNCUL!`, 1600);
        }
      });
    }
    this.setupCamera();
    this.setupAmbience();
    this.updateHud();
    if (this.stage > 1 && (this.stage - 1) % 3 === 0) {
      this.time.delayedCall(450, () => {
        if (!this.finished && !this.cutscene) {
          this.hud.flash(`PUTARAN ${this.cycle} — ${this.levelConfig.name}`, 2200);
        }
      });
    }
    if (this.online && this.room) this.setupOnline();

    this.damageFlash = this.add
      .rectangle(0, 0, SKY_W, SKY_H, 0xff2d2d, 0.22)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(500)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.cameras.main.fadeIn(300, 8, 14, 28);
    this.runId = null;
  }

  /* ---------------- level ---------------- */

  buildLevel() {
    const cfg = this.layout;
    for (let x = 0; x < WORLD_W; x += TS) {
      const inPit = cfg.pits.some(([a, b]) => x >= a && x < b);
      if (inPit) this.addHazard(x, GROUND_Y);
      else this.addTile(x, GROUND_Y, "tile_grass");
    }

    cfg.platforms.forEach(([x, y, n]) => this.addPlatform(x, y, n));

    // Pilar batu: tempat wall-slide / wall-jump opsional.
    for (let y = 260; y <= 420; y += TS) this.addTile(1500, y, "tile_wall");

    cfg.coins.forEach(([x, y]) => this.addCoin(x, y));
    cfg.potions.forEach(([x, y]) => this.addPotion(x, y));
    if (this.bossKind === 5) {
      // Naga: semua jenis minion hadir dan jumlahnya dua kali lipat.
      const total = cfg.enemies.length * 2;
      for (let i = 0; i < total; i++) {
        const [x, y] = cfg.enemies[i % cfg.enemies.length];
        const kind = (i % 5) + 1;
        const jitter = i < cfg.enemies.length ? 0 : 28;
        this.addMinion(Phaser.Math.Clamp(x + jitter, 60, WORLD_W - 60), y, i, kind);
      }
    } else {
      cfg.enemies.forEach(([x, y], i) => this.addMinion(x, y, i, this.bossKind));
    }

    if (cfg.boss) {
      this.boss = new Boss(this, cfg.bossX, GROUND_Y);
      this.enemies.push(this.boss);
      this.physics.add.collider(this.boss, this.tiles);
      this.physics.add.overlap(this.boss, this.hazards, () => this.onEnemyHazard(this.boss), null, this);
      this.boss.netControlled = false;
    }
    this.quest.targetEnemies = this.enemies.filter((e) => !e.isBoss).length;

    this.npc = this.add.sprite(250, GROUND_Y, "npc").setOrigin(0.5, 1).setDepth(7);
    this.npcMark = this.add
      .text(this.npc.x, this.npc.y - 68, "!", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "14px",
        color: "#f6c945",
        stroke: "#120c04",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: this.npcMark,
      y: this.npcMark.y - 6,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.checkpointSprite = this.physics.add
      .sprite(980, GROUND_Y, "checkpoint")
      .setOrigin(0.5, 1)
      .setImmovable(true)
      .setDepth(7);
    this.checkpointSprite.body.setAllowGravity(false);
    this.checkpointSprite.body.setSize(24, 48);
    this.checkpointSprite.body.setOffset(3, 8);
    this.checkpointUsed = false;
    this.checkpointGlow = this.add
      .image(988, GROUND_Y - 18, "glow")
      .setTint(0x7ab8ff)
      .setAlpha(0.16)
      .setScale(1.4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5);
    this.tweens.add({
      targets: this.checkpointGlow,
      alpha: 0.28,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.goal = this.physics.add
      .sprite(1880, GROUND_Y, "goal")
      .setOrigin(0.5, 1)
      .setImmovable(true)
      .setDepth(7);
    this.goal.body.setAllowGravity(false);
    this.goal.body.setSize(30, 80);
    this.goal.body.setOffset(13, 10);
    this.goalGlow = this.add
      .image(1880, GROUND_Y - 48, "glow")
      .setTint(0xff7a7a)
      .setAlpha(0.16)
      .setScale(2.2)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5);
    this.tweens.add({
      targets: this.goalGlow,
      alpha: 0.3,
      scale: 2.45,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    const props = [
      ["prop_sign", 300, GROUND_Y, 1],
      ["prop_bush", 540, GROUND_Y, 1],
      ["prop_rock", 900, GROUND_Y, 1],
      ["prop_mushroom", 930, GROUND_Y, 1],
      ["prop_grass", 180, GROUND_Y, 1],
      ["prop_grass", 620, GROUND_Y, 1],
      ["prop_bush", 1180, GROUND_Y, 1.1],
      ["prop_rock", 1660, GROUND_Y, 1],
      ["prop_sign", 1780, GROUND_Y, 0.9],
      ["prop_bush", 1900, GROUND_Y, 1],
      ["prop_mushroom", 430, 380, 0.9],
      ["prop_grass", 1280, 280, 0.8],
      ["prop_rock", 1580, 220, 0.85],
    ];
    props.forEach(([key, x, y, scale], i) => {
      this.add
        .sprite(x, y, key)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setFlipX(i % 2 === 0)
        .setDepth(3);
    });

    // Beberapa helai rumput di depan karakter untuk rasa kedalaman.
    [150, 700, 1040, 1450, 1820].forEach((x, i) => {
      this.add
        .sprite(x, GROUND_Y + 10, "prop_grass")
        .setOrigin(0.5, 1)
        .setScale(1.15)
        .setAlpha(0.9)
        .setFlipX(i % 2 === 0)
        .setDepth(12);
    });

    this.addLantern(204, GROUND_Y);
    this.addLantern(1064, GROUND_Y);
  }

  addLantern(x, y) {
    this.add.sprite(x, y, "prop_lantern").setOrigin(0.5, 1).setDepth(6);
    const glow = this.add
      .image(x, y - 15, "glow")
      .setTint(0xffc266)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.1)
      .setAlpha(0.2)
      .setDepth(5);
    this.tweens.add({
      targets: glow,
      alpha: 0.32,
      duration: 900 + Math.random() * 500,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  addTile(x, y, key) {
    const s = this.add.sprite(x + TS / 2, y + TS / 2, key);
    if ((key === "tile_grass" || key === "tile_platform") && this.theme && this.theme.tileTint) {
      s.setTint(this.theme.tileTint);
    }
    this.tiles.add(s);
    this.solids.push({ x, y, w: TS, h: TS });
  }

  addPlatform(x, y, count) {
    for (let i = 0; i < count; i++) this.addTile(x + i * TS, y, "tile_platform");
  }

  addHazard(x, y) {
    const h = this.add.sprite(x + TS / 2, y + TS / 2, "tile_hazard");
    this.hazards.add(h);
  }

  addCoin(x, y) {
    const c = this.physics.add.sprite(x, y, "coin").setDepth(9);
    c.setImmovable(true);
    c.body.setAllowGravity(false);
    c.body.setCircle(8);
    c.baseScaleX = 1;
    c.spin = this.tweens.add({
      targets: c,
      scaleX: 0.45,
      duration: 620 + Math.random() * 260,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.coins.add(c);
  }

  addPotion(x, y) {
    const p = this.physics.add.sprite(x, y, "potion").setOrigin(0.5, 1).setDepth(9);
    p.setImmovable(true);
    p.body.setAllowGravity(false);
    p.body.setSize(16, 22);
    p.body.setOffset(3, 6);
    p.float = this.tweens.add({
      targets: p,
      y: y - 6,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.potions.add(p);
  }

  /* ---------------- systems ---------------- */

  setupPhysics() {
    this.players.forEach((p) => {
      this.physics.add.collider(p, this.tiles);
      this.physics.add.overlap(p, this.hazards, () => this.onHazard(p), null, this);
      this.physics.add.overlap(p, this.coins, (who, c) => this.collectCoin(c, who), null, this);
      this.physics.add.overlap(p, this.potions, (who, pot) => this.collectPotion(pot, who), null, this);
      this.enemies.forEach((e) =>
        this.physics.add.overlap(p, e, (who, en) => this.onEnemy(who, en), null, this)
      );
      this.physics.add.overlap(p, this.checkpointSprite, (who, cp) => this.activateCheckpoint(cp), null, this);
      this.physics.add.overlap(p, this.goal, () => this.completeLevel(), null, this);
    });
  }

  setupInput() {
    const K = Phaser.Input.Keyboard.KeyCodes;
    const key = (code) => this.input.keyboard.addKey(code);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyW = key(K.W);
    this.keyA = key(K.A);
    this.keyS = key(K.S);
    this.keyD = key(K.D);
    this.keyE = key(K.E);
    this.keyJ = key(K.J);
    this.keyK = key(K.K);
    this.keyF = key(K.F);
    this.keySpace = key(K.SPACE);
    this.keyShift = key(K.SHIFT);
    this.keyX = key(K.X);
    this.keyR = key(K.R);

    // Pemain 2: panah untuk gerak, M / Numpad0 serang, L / Numpad1 dash,
    // P / Numpad2 potion. Tombol huruf tetap dipakai untuk laptop tanpa numpad.
    this.keyM = key(K.M);
    this.keyNumpad0 = key(K.NUMPAD_ZERO);
    this.keyL = key(K.L);
    this.keyNumpad1 = key(K.NUMPAD_ONE);
    this.keyP = key(K.P);
    this.keyNumpad2 = key(K.NUMPAD_TWO);
    this.keyI = key(K.I);
    this.keyNumpad3 = key(K.NUMPAD_THREE);
    this.keyO = key(K.O);
    this.keyNumpad4 = key(K.NUMPAD_FOUR);

    // Player.handleInput hanya membaca .isDown, jadi objek diam ini cukup
    // untuk mematikan panah pada P1 saat mode 2 pemain.
    const idle = () => ({ isDown: false });
    this.noArrows = { left: idle(), right: idle(), up: idle(), down: idle() };
    this.noWasd = { a: idle(), d: idle() };
    this.input.keyboard.addCapture("SPACE,UP,DOWN,LEFT,RIGHT");

    this.input.mouse.disableContextMenu();
    this.input.on("pointerdown", (pointer, currentlyOver) => {
      if (this.finished || this.cutscene) return;
      if (currentlyOver && currentlyOver.length) return;
      if (pointer.rightButtonDown()) this.parry(0);
      else if (pointer.leftButtonDown()) this.attack(0);
    });
  }

  setupCamera() {
    const cam = this.cameras.main;
    this.cameraAnchor = this.add.zone(this.player.x, this.player.y, 1, 1);
    cam.startFollow(this.cameraAnchor, true, 0.12, 0.14);
    cam.setBounds(0, 0, WORLD_W, SKY_H);
    cam.setDeadzone(this.multiplayer ? 80 : 120, 80);
    cam.setFollowOffset(0, 0);
    cam.setRoundPixels(true);
  }

  setupBackdrop() {
    const theme = { ...DEFAULT_THEME, ...(this.theme || {}) };
    const sky = this.add.graphics().setScrollFactor(0).setDepth(-30);
    const topColor = Phaser.Display.Color.IntegerToColor(theme.skyTop);
    const bottomColor = Phaser.Display.Color.IntegerToColor(theme.skyBottom);
    const top = [topColor.red, topColor.green, topColor.blue];
    const bottom = [bottomColor.red, bottomColor.green, bottomColor.blue];
    const bands = 18;
    const bandH = SKY_H / bands;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const color = Phaser.Display.Color.GetColor(
        Math.round(top[0] + (bottom[0] - top[0]) * t),
        Math.round(top[1] + (bottom[1] - top[1]) * t),
        Math.round(top[2] + (bottom[2] - top[2]) * t)
      );
      sky.fillStyle(color, 1);
      sky.fillRect(0, i * bandH, SKY_W, bandH + 1);
    }

    for (let i = 0; i < 70; i++) {
      const x = Math.random() * SKY_W;
      const y = Math.random() * 330;
      sky.fillStyle(0xdfe8ff, 0.25 + Math.random() * 0.6);
      const s = Math.random() < 0.2 ? 2 : 1;
      sky.fillRect(x, y, s, s);
    }

    const moonGlow = this.add
      .image(600, 142, "glow")
      .setTint(theme.moonTint)
      .setScale(3.4)
      .setAlpha(0.18)
      .setScrollFactor(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-30);
    this.add
      .image(600, 142, "moon")
      .setScrollFactor(0)
      .setDepth(-29)
      .setScale(1.05);
    this.tweens.add({
      targets: moonGlow,
      alpha: 0.27,
      duration: 3200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    for (let i = 0; i < 12; i++) {
      const star = this.add
        .rectangle(
          Phaser.Math.Between(24, SKY_W - 24),
          Phaser.Math.Between(16, 300),
          i % 4 === 0 ? 2 : 1,
          i % 4 === 0 ? 2 : 1,
          0xe8f1ff,
          0.9
        )
        .setScrollFactor(0)
        .setDepth(-29);
      this.tweens.add({
        targets: star,
        alpha: 0.15,
        duration: Phaser.Math.Between(900, 2600),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 1600),
        ease: "Sine.easeInOut",
      });
    }

    this.add
      .image(300, 430, "glow")
      .setTint(theme.ambientTint)
      .setScale(7, 2)
      .setAlpha(0.16)
      .setScrollFactor(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-25);

    this.bgMountains = this.add
      .tileSprite(0, 260, SKY_W, 240, "bg_mountains")
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setTint(theme.mountainTint)
      .setDepth(-26);
    this.bgTrees = this.add
      .tileSprite(0, 300, SKY_W, 200, "bg_trees")
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setTint(theme.treeTint)
      .setDepth(-24);
    this.bgFog = this.add
      .tileSprite(0, 420, SKY_W, 96, "bg_fog")
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setTint(theme.fogTint)
      .setAlpha(0.85)
      .setDepth(-18);
    this.bgClouds = this.add
      .tileSprite(0, 46, SKY_W, 54, "bg_cloud")
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setAlpha(0.5)
      .setDepth(-28);
    this.bgCloudsNear = this.add
      .tileSprite(0, 112, SKY_W, 54, "bg_cloud")
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setAlpha(0.26)
      .setTileScale(1.5, 1.2)
      .setDepth(-27);

    this.setupBossScenery(theme);

    // Vignette gelap yang makin pekat di pinggir layar.
    const vignette = this.add.graphics().setScrollFactor(0).setDepth(90);
    for (let i = 0; i < 8; i++) {
      const a = 0.05 + i * 0.045;
      vignette.fillStyle(0x000000, a);
      vignette.fillRect(0, i * 18, SKY_W, 18);
      vignette.fillRect(0, SKY_H - (i + 1) * 18, SKY_W, 18);
      vignette.fillRect(i * 22, 0, 22, SKY_H);
      vignette.fillRect(SKY_W - (i + 1) * 22, 0, 22, SKY_H);
    }

    // Border rune mengikuti warna bos putaran ini.
    const accent = theme.accent || 0xff3b2f;
    const border = this.add.graphics().setScrollFactor(0).setDepth(91);
    border.lineStyle(3, accent, 0.5);
    border.strokeRect(5, 5, SKY_W - 10, SKY_H - 10);
    border.lineStyle(1, accent, 0.22);
    border.strokeRect(12, 12, SKY_W - 24, SKY_H - 24);
    border.fillStyle(accent, 0.6);
    [[5, 5], [SKY_W - 11, 5], [5, SKY_H - 11], [SKY_W - 11, SKY_H - 11]].forEach(([x, y]) => {
      border.fillRect(x, y, 6, 6);
    });

    if (this.levelConfig.boss) {
      const aura = this.add
        .image(SKY_W / 2, 250, "glow")
        .setTint(accent)
        .setScale(9, 5)
        .setAlpha(0.12)
        .setScrollFactor(0)
        .setDepth(-15)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: aura,
        alpha: 0.22,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  setupBossScenery(theme) {
    const kind = this.bossKind || 1;
    const accent = theme.accent || 0xff3b2f;
    const g = this.add.graphics().setScrollFactor(0).setDepth(-20);

    if (kind === 1) {
      // Hutan goblin: pohon bengkok dan mata hijau mengintip.
      g.fillStyle(0x03070a, 0.8);
      for (let i = 0; i < 8; i++) {
        const x = 30 + i * 132;
        const h = 90 + (i % 3) * 34;
        g.fillRect(x, 470 - h, 13, h);
        g.fillTriangle(x - 22, 470 - h + 22, x + 34, 470 - h + 6, x + 6, 470 - h - 20);
      }
      for (let i = 0; i < 6; i++) {
        const eye = this.add
          .rectangle(80 + i * 150, 340 + (i % 3) * 22, 5, 4, 0x9bff8f, 0.85)
          .setScrollFactor(0)
          .setDepth(-19);
        this.tweens.add({
          targets: eye,
          alpha: 0.1,
          duration: 500 + i * 90,
          yoyo: true,
          repeat: -1,
        });
      }
    } else if (kind === 2) {
      // Kripta tulang: pilar tinggi dan nyala lilin biru.
      g.fillStyle(0x080a12, 0.85);
      for (let i = 0; i < 6; i++) {
        const x = 54 + i * 168;
        g.fillRect(x, 246, 26, 224);
        g.fillRect(x - 14, 234, 54, 16);
        g.fillTriangle(x - 14, 234, x + 40, 234, x + 13, 206);
      }
      for (let i = 0; i < 5; i++) {
        const flame = this.add
          .circle(110 + i * 178, 330, 4, 0xcfe8ff, 0.7)
          .setScrollFactor(0)
          .setDepth(-19)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: flame,
          alpha: 0.2,
          scale: 1.5,
          duration: 700 + i * 110,
          yoyo: true,
          repeat: -1,
        });
      }
    } else if (kind === 3) {
      // Kuburan zombie: nisan miring, salib, dan kabut hijau.
      g.fillStyle(0x04070a, 0.8);
      for (let i = 0; i < 8; i++) {
        const gx = 55 + i * 126 + (i % 2) * 24;
        const gy = 372 + (i % 3) * 18;
        if (i % 3 === 0) {
          g.fillRect(gx - 4, gy - 58, 8, 58);
          g.fillRect(gx - 18, gy - 44, 36, 8);
        } else {
          g.fillRect(gx - 13, gy - 48, 26, 48);
          g.fillRect(gx - 19, gy - 55, 38, 11);
        }
      }
      const haze = this.add
        .rectangle(SKY_W / 2, 430, SKY_W, 90, 0x6fbf73, 0.08)
        .setScrollFactor(0)
        .setDepth(-19);
      this.tweens.add({
        targets: haze,
        alpha: 0.16,
        duration: 2400,
        yoyo: true,
        repeat: -1,
      });
    } else if (kind === 4) {
      // Rawa slime: kolam asam dan gelembung naik.
      g.fillStyle(0x03110f, 0.85);
      g.fillRect(0, 452, SKY_W, 88);
      g.fillStyle(accent, 0.14);
      g.fillRect(0, 452, SKY_W, 6);
      for (let i = 0; i < 12; i++) {
        const bubble = this.add
          .circle(40 + i * 80, 500 - (i % 4) * 14, 3 + (i % 3) * 2, accent, 0.3)
          .setScrollFactor(0)
          .setDepth(-19);
        this.tweens.add({
          targets: bubble,
          y: bubble.y - 46 - (i % 3) * 16,
          alpha: 0,
          duration: 1800 + (i % 4) * 400,
          repeat: -1,
          delay: i * 220,
        });
      }
    } else {
      // Gunung berapi naga: siluet gunung, lava, dan bara api.
      g.fillStyle(0x090203, 0.9);
      g.fillTriangle(180, 470, 400, 190, 640, 470);
      g.fillTriangle(520, 470, 760, 250, 980, 470);
      g.fillStyle(0xff4d1a, 0.55);
      g.fillTriangle(382, 236, 400, 190, 420, 236);
      g.fillTriangle(744, 292, 760, 250, 780, 292);
      g.lineStyle(3, accent, 0.55);
      g.beginPath();
      g.moveTo(400, 210);
      g.lineTo(380, 300);
      g.lineTo(410, 360);
      g.lineTo(370, 450);
      g.strokePath();
      for (let i = 0; i < 14; i++) {
        const ember = this.add
          .circle(Phaser.Math.Between(60, SKY_W - 60), Phaser.Math.Between(320, 500), 2, 0xff7a3a, 0.8)
          .setScrollFactor(0)
          .setDepth(-19)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: ember,
          y: ember.y - Phaser.Math.Between(70, 180),
          x: ember.x + Phaser.Math.Between(-30, 30),
          alpha: 0,
          duration: Phaser.Math.Between(1300, 2600),
          repeat: -1,
          delay: Phaser.Math.Between(0, 1800),
        });
      }
    }
  }

  setupAmbience() {
    for (let i = 0; i < 18; i++) {
      const x = 120 + Math.random() * 1780;
      const y = 300 + Math.random() * 190;
      const fly = this.add
        .circle(x, y, Math.random() < 0.25 ? 2 : 1.5, 0xffe27a, 0.7)
        .setDepth(6);
      this.tweens.add({
        targets: fly,
        x: x + Phaser.Math.Between(-16, 16),
        y: y + Phaser.Math.Between(-12, 12),
        alpha: 0.18,
        duration: Phaser.Math.Between(1200, 2600),
        yoyo: true,
        repeat: -1,
        delay: Math.random() * 1200,
        ease: "Sine.easeInOut",
      });
    }

    this.leafTimer = this.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => {
        if (this.finished) return;
        const cam = this.cameras.main;
        const x = Phaser.Math.Between(cam.scrollX - 30, cam.scrollX + SKY_W + 30);
        const leaf = this.add
          .rectangle(x, 70, 4, 7, 0x7aa86b, 0.55)
          .setDepth(13)
          .setAngle(Phaser.Math.Between(0, 180));
        this.tweens.add({
          targets: leaf,
          x: x + Phaser.Math.Between(-70, 70),
          y: SKY_H + 20,
          angle: leaf.angle + Phaser.Math.Between(-220, 220),
          duration: Phaser.Math.Between(5000, 8000),
          ease: "Sine.easeIn",
          onComplete: () => leaf.destroy(),
        });
      },
    });

    this.time.addEvent({
      delay: 8200,
      loop: true,
      callback: () => {
        if (this.finished) return;
        const x = Phaser.Math.Between(160, 700);
        const y = Phaser.Math.Between(36, 150);
        const streak = this.add
          .rectangle(x, y, 30, 2, 0xeaf3ff, 0.85)
          .setOrigin(0, 0.5)
          .setRotation(Math.PI / 5.4)
          .setScrollFactor(0)
          .setDepth(-29);
        this.tweens.add({
          targets: streak,
          x: x + 150,
          y: y + 54,
          alpha: 0,
          duration: 520,
          ease: "Quad.easeIn",
          onComplete: () => streak.destroy(),
        });
      },
    });
  }

  /* ---------------- online ---------------- */

  buildReviveUi() {
    this.reviveBox = this.add
      .rectangle(SKY_W / 2, 150, 580, 62, 0x1a0b12, 0.94)
      .setStrokeStyle(2, 0xff6b6b, 0.9)
      .setScrollFactor(0)
      .setDepth(480)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.reviveBox.on("pointerdown", () => this.revivePlayer());
    this.reviveText = this.add
      .text(SKY_W / 2, 150, "", {
        fontFamily: "VT323, monospace",
        fontSize: "21px",
        color: "#ffd7d7",
        align: "center",
        wordWrap: { width: 550 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(481)
      .setVisible(false);
    this.reviveCounter = this.add
      .text(14, 468, "", {
        fontFamily: "VT323, monospace",
        fontSize: "18px",
        color: "#7ff0ff",
        stroke: "#081120",
        strokeThickness: 4,
      })
      .setScrollFactor(0)
      .setDepth(205);
    this.refreshReviveCounter();
  }

  refreshReviveCounter() {
    const counter = this.reviveCounter;
    if (!counter) return;
    const canPaint = Boolean(
      counter.scene &&
      !counter.destroyed &&
      counter.active &&
      counter.frame &&
      counter.frame.data &&
      counter.frame.source
    );
    if (!canPaint) return;
    if (!this.online) {
      if (counter.text !== "") counter.setText("");
      return;
    }
    const text = `BANGKIT ${this.revivesLeft}×`;
    if (counter.text !== text) counter.setText(text);
  }

  refreshDownPanel() {
    if (!this.reviveBox || !this.reviveText) return;
    if (!this.online || !this.player.isDead || this.finished) {
      this.reviveBox.setVisible(false);
      this.reviveText.setVisible(false);
      return;
    }
    this.reviveBox.setVisible(true);
    this.reviveText.setVisible(true);
    let text;
    if (this.revivesLeft > 0) {
      const left = Math.max(0, Math.ceil((this.reviveAt - this.time.now) / 1000));
      text = left > 0
        ? `TUMBANG — BANGKIT DALAM ${left} DETIK  ·  R / KLIK`
        : "TUMBANG — BANGKIT SEKARANG  ·  R / KLIK";
    } else {
      text = "NYAWA HABIS — TUNGGU KAWAN SELESAIKAN LEVEL";
    }
    if (this.reviveText.text !== text) this.reviveText.setText(text);
  }

  downPlayer(p = this.player, reason = "") {
    if (!this.online || p !== this.player || this.finished) {
      this.finish(true);
      return;
    }
    if (p.isDead && !p.body.enable) return;
    p.lives = 0;
    p.isDead = true;
    p.setVelocity(0, 0);
    p.setAcceleration(0, 0);
    p.body.enable = false;
    p.setVisible(false);
    if (p.shadow) p.shadow.setVisible(false);

    this.flashDamage();
    this.cameras.main.shake(320, 0.013);
    this.hud.flash(reason || "KAMU TUMBANG!", 1500);

    if (this.revivesLeft > 0) {
      this.reviveAt = this.time.now + 3000;
      if (this._reviveEvent) this._reviveEvent.remove(false);
      this._reviveEvent = this.time.delayedCall(3000, () => this.revivePlayer());
    } else {
      this.reviveAt = 0;
      this.maybeOnlineGameOver();
    }
    this.refreshDownPanel();
    this.updateHud();
  }

  revivePlayer() {
    if (!this.online || this.finished || this.transitioning) return;
    const p = this.player;
    if (!p.isDead || this.revivesLeft <= 0) return;
    this.revivesLeft--;
    if (this._reviveEvent) {
      this._reviveEvent.remove(false);
      this._reviveEvent = null;
    }
    if (this._onlineGameOverTimer) {
      this._onlineGameOverTimer.remove(false);
      this._onlineGameOverTimer = null;
    }
    const spot = this.reviveSpot();
    p.revive(spot.x, spot.y);
    p.lives = p.maxLives;
    this.reviveAt = 0;
    this.spawnBurst(spot.x, spot.y - 32, 0x7ff0ff, 16);
    this.cameras.main.flash(180, 120, 240, 255);
    this.hud.flash(`BANGKIT! SISA ${this.revivesLeft}×`, 1400);
    this.refreshDownPanel();
    this.updateHud();
  }

  reviveSpot() {
    for (const entry of this.remotePlayers.values()) {
      if (!entry || !entry.sprite || !entry.sprite.active || entry.alive === false) continue;
      const x = Phaser.Math.Clamp(entry.sprite.x - 64, 80, WORLD_W - 80);
      const ground = this.groundYAt(x, entry.sprite.y - 8);
      const y = ground < SKY_H ? ground - 4 : GROUND_Y - 4;
      return { x, y };
    }
    return { x: this.checkpoint.x, y: this.checkpoint.y };
  }

  maybeOnlineGameOver() {
    if (this._onlineGameOverTimer) return;
    this._onlineGameOverTimer = this.time.delayedCall(9000, () => {
      this._onlineGameOverTimer = null;
      if (this.finished || this.transitioning || !this.player.isDead || this.revivesLeft > 0) return;
      const state = this._lastNetState;
      const players = state && Array.isArray(state.players) ? state.players : [];
      const remotes = players.filter((entry) => entry && entry.id !== this.localNetworkId);
      const anyAlive = remotes.some((entry) => entry.alive !== false);
      if (!anyAlive) this.finish(true);
      else this.hud.flash("TUNGGU KAWAN SELESAIKAN LEVEL", 1600);
    });
  }

  isHostAlive() {
    const state = this._lastNetState;
    if (!state || !Array.isArray(state.players)) return true;
    const host = state.players.find((entry) => entry && entry.id === state.host);
    return !host || host.alive !== false;
  }

  setupOnline() {
    const room = this.room;
    let snapshot = null;
    try {
      snapshot = room.getState ? room.getState() : null;
    } catch (err) {
      snapshot = null;
    }
    // Net client mengembalikan snapshot terakhir, bukan objek dengan field id.
    if (snapshot && (snapshot.you || snapshot.id)) {
      this.localNetworkId = snapshot.you || snapshot.id;
    } else if (snapshot && Array.isArray(snapshot.players)) {
      const self = snapshot.players.find((p) => p && p.name === room.username);
      if (self) this.localNetworkId = self.id;
    }

    // Net client menyimpan callback onState; setHandler didukung sebagai fallback.
    this.room.onState = (state) => this.applyNetworkState(state);
    if (typeof room.setHandler === "function") {
      room.setHandler((state) => this.applyNetworkState(state));
    }

    this.roomBadge = this.add
      .text(12, SKY_H - 22, `ONLINE · ${room.code || ""}`, {
        fontFamily: "VT323, monospace",
        fontSize: "16px",
        color: "#7ff0ff",
        stroke: "#081120",
        strokeThickness: 3,
      })
      .setScrollFactor(0)
      .setDepth(120);

    // Room dipakai ulang saat ganti level, jadi hanya tutup saat scene benar-benar keluar.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (!this._keepRoomOnShutdown) this.closeRoom();
    });

    if (snapshot && Array.isArray(snapshot.players)) this.syncRemoteAvatars(snapshot.players);
  }

  closeRoom() {
    if (!this.room || this._roomClosed) return;
    this._roomClosed = true;
    try {
      this.room.close();
    } catch (err) {
      // ignore
    }
  }

  isLocalNetworkPlayer(p) {
    if (!p) return true;
    if (this.localNetworkId !== null && this.localNetworkId !== undefined) {
      return p.id === this.localNetworkId;
    }
    if (this.room && this.room.username && p.name === this.room.username) return true;
    return false;
  }

  isKnownStage(stage) {
    const n = Number(stage);
    return Number.isInteger(n) && n >= 1 && n <= 999;
  }

  syncRemoteAvatars(players) {
    if (!Array.isArray(players)) return;
    const seen = new Set();
    for (const info of players) {
      if (!info || this.isLocalNetworkPlayer(info)) continue;
      const key = info.id !== undefined && info.id !== null ? `id:${info.id}` : `name:${info.name}`;
      if (key === "id:" || key === "name:undefined") continue;
      seen.add(key);
      let entry = this.remotePlayers.get(key);
      if (!entry) {
        // Sprite biasa: tanpa body physics, jadi tidak bertabrakan dengan musuh.
        const sprite = this.add
          .sprite(Number(info.x) || 0, Number(info.y) || 0, "player")
          .setOrigin(0.5, 0.953125)
          .setScale(0.5)
          .setTint(0x6ff0ff)
          .setDepth(9);
        const label = this.add
          .text(sprite.x, sprite.y - 72, String(info.name || "PLAYER"), {
            fontFamily: "VT323, monospace",
            fontSize: "14px",
            color: "#a9f6ff",
            stroke: "#081120",
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(10);
        entry = { sprite, label, targetX: sprite.x, targetY: sprite.y };
        this.remotePlayers.set(key, entry);
      }
      entry.targetX = Number(info.x) || 0;
      entry.targetY = Number(info.y) || 0;
      entry.sprite.setFlipX(Boolean(info.flip));
      entry.alive = info.alive !== false;
      entry.sprite.setAlpha(entry.alive ? 1 : 0.45);
      entry.sprite.setVisible(entry.alive);
      entry.label.setAlpha(entry.alive ? 1 : 0.9);
      const name = String(info.name || "PLAYER");
      const label = entry.alive ? name : `${name} · TUMBANG`;
      if (entry.label.text !== label) entry.label.setText(label);
      entry.label.setColor(entry.alive ? "#a9f6ff" : "#ff8f8f");
    }
    for (const [key, entry] of this.remotePlayers) {
      if (seen.has(key)) continue;
      entry.sprite.destroy();
      entry.label.destroy();
      this.remotePlayers.delete(key);
    }
  }

  interpolateRemoteAvatars() {
    for (const entry of this.remotePlayers.values()) {
      entry.sprite.x = Phaser.Math.Linear(entry.sprite.x, entry.targetX, 0.35);
      entry.sprite.y = Phaser.Math.Linear(entry.sprite.y, entry.targetY, 0.35);
      entry.label.setPosition(entry.sprite.x, entry.sprite.y - 72);
    }
  }

  applyNetworkState(state) {
    if (!state || !this.online || this.finished) return;
    this._lastNetState = state;
    this.syncRemoteAvatars(state.players);

    if (state.you && this.localNetworkId == null) this.localNetworkId = state.you;
    if (this.localNetworkId == null && Array.isArray(state.players) && this.room) {
      const self = state.players.find((p) => p && p.name === this.room.username);
      if (self) this.localNetworkId = self.id;
    }

    // Tanpa id lokal yang cocok, client tidak pernah menganggap dirinya host.
    this.isLocalHost =
      this.localNetworkId !== null && state.host !== undefined
        ? state.host === this.localNetworkId
        : false;

    const players = Array.isArray(state.players) ? state.players : [];
    const hostPlayer = players.find((p) => p && p.id === state.host);
    if (hostPlayer && hostPlayer.victory && !this.finished) {
      this.victory = true;
      this.finish(false);
      return;
    }
    this.applyEnemyHits(state);
    if (!this.isLocalHost && hostPlayer && Array.isArray(hostPlayer.enemies)) {
      this.applyEnemyState(hostPlayer.enemies);
    }

    const stage = Number(state.stage);
    if (
      !this.transitioning &&
      this.isKnownStage(stage) &&
      stage !== this.stage
    ) {
      this.transitioning = true;
      this._keepRoomOnShutdown = true;
      this.scene.start("Game", {
        stage,
        online: true,
        room: this.room,
        multiplayer: false,
        carry: this.carryStats(),
      });
    }
  }

  enemySnapshot() {
    return this.enemies.map((e, id) => {
      if (!e) return { id, alive: false };
      const alive = e.alive !== false && !e.destroyed;
      return {
        id,
        kind: e.kind || 1,
        x: Math.round(e.x),
        y: Math.round(e.y),
        hp: alive && Number.isFinite(e.hp) ? e.hp : 0,
        alive,
        boss: e.isBoss === true,
        dir: e.dir >= 0 ? 1 : -1,
      };
    });
  }

  applyEnemyState(blob) {
    if (!Array.isArray(blob) || !blob.length) return;
    this._netEnemiesReady = true;
    for (let i = 0; i < blob.length; i++) {
      const s = blob[i];
      let e = this.enemies[i];
      if (!e || e.destroyed || Boolean(e.isBoss) !== Boolean(s.boss)) {
        if (s.boss) continue;
        e = this.summonMinion(s.x, s.kind || 1, true);
        if (!e) continue;
      }
      e.netControlled = true;
      if (s.alive === false) {
        if (e.alive) {
          e.alive = false;
          if (e.body) e.body.enable = false;
          e.setVisible(false);
          if (e.bar) e.bar.setVisible(false);
          if (e.weakGlow) e.weakGlow.setVisible(false);
          if (e.alertText) e.alertText.setVisible(false);
        }
        continue;
      }
      e.alive = true;
      if (e.body && !e.body.enable) e.body.enable = true;
      e.setVisible(true);
      if (e.bar) {
        e.bar.setVisible(true);
        e.bar.setPosition(s.x, s.y - (e.barOffset || 90));
      }
      if (e.weakGlow) e.weakGlow.setVisible(true);
      if (e.body && e.body.reset) e.body.reset(s.x, s.y);
      else e.setPosition(s.x, s.y);
      if (Number.isFinite(s.hp) && Number.isFinite(e.hp)) {
        e.hp = s.hp;
        if (typeof e.syncBar === "function") e.syncBar();
      }
      if (s.dir) {
        e.dir = s.dir >= 0 ? 1 : -1;
        e.setFlipX(e.dir < 0);
      }
    }
    for (let i = blob.length; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e && e.alive && !e.isBoss) {
        e.alive = false;
        if (e.body) e.body.enable = false;
        e.setVisible(false);
      }
    }
  }

  applyEnemyHits(state) {
    if (!this.isLocalHost || !Array.isArray(state.players)) return;
    for (const p of state.players) {
      if (!Array.isArray(p.hits) || !p.hits.length) continue;
      for (const h of p.hits) {
        const e = this.enemies[Number(h && h.id)];
        if (!e || !e.alive || e.netControlled) continue;
        if (e.isBoss) {
          e.hurt(Number(h.amount) || 1, h.source || "slash");
          continue;
        }
        if (typeof e.stomp === "function" && e.stomp()) {
          this.coinsCount += 2;
          this.quest.enemyKills++;
          this.spawnBurst(e.x, e.y - 18, 0x9be7a0, 12);
          this.checkQuest();
          this.updateHud();
        }
      }
    }
  }

  sendEnemyHit(e, amount = 1, source = "slash") {
    if (!this.online || this.isLocalHost || !e) return;
    const id = this.enemies.indexOf(e);
    if (id < 0 || typeof this.room.send !== "function") return;
    this.room.send({ hits: [{ id, amount, source }] });
  }

  onEnemyHazard(e) {
    if (!e || !e.alive) return;
    if (e.isBoss) {
      this.recoverBoss(e);
      return;
    }
    // Di room, host yang memutuskan kapan minion mati; guest hanya menampilkan.
    if (this.online && !this.isLocalHost) return;
    e.stomp();
  }

  recoverBoss(boss) {
    if (!boss || !boss.alive || boss.netControlled) return;
    let x = Phaser.Math.Clamp(boss.x, 80, WORLD_W - 80);
    let ground = this.groundYAt(x, GROUND_Y - 20);
    if (ground >= SKY_H) {
      for (let d = 32; d < WORLD_W; d += 32) {
        const candidates = [x - d, x + d];
        let found = false;
        for (const cand of candidates) {
          if (cand < 40 || cand > WORLD_W - 40) continue;
          const g = this.groundYAt(cand, GROUND_Y - 20);
          if (g < SKY_H) {
            x = cand;
            ground = g;
            found = true;
            break;
          }
        }
        if (found) break;
      }
    }
    const y = ground < SKY_H ? ground - 4 : GROUND_Y - 4;
    if (boss.body && boss.body.reset) boss.body.reset(x, y);
    else boss.setPosition(x, y);
    boss.setVelocity(0, 0);
    if (boss.bar) boss.bar.setPosition(x, y - (boss.barOffset || 90));
    this.hud.flash(`${boss.bossName} KEMBALI KE ARENA!`, 1300);
    this.spawnBurst(x, y - 50, 0xff6b6b, 10);
  }

  isRemoteEnemy(e) {
    return Boolean(e && this.online && !this.isLocalHost && e.netControlled);
  }

  updateNetwork(time) {
    if (!this.online || !this.room) return;
    this.interpolateRemoteAvatars();
    if (this.cutscene || this.finished || this.transitioning) return;
    if (time - this._lastNetSend < 80) return;
    this._lastNetSend = time;
    if (typeof this.room.send !== "function") return;
    this.room.send({
      x: this.player.x,
      y: this.player.y,
      flip: this.player.flipX,
      stage: this.stage,
      alive: !this.player.isDead,
      victory: this.victory,
      enemies: this.isLocalHost ? this.enemySnapshot() : [],
    });
  }

  /* ---------------- gameplay ---------------- */

  collectCoin(c) {
    if (!c || !c.active) return;
    const x = c.x;
    const y = c.y;
    if (c.spin) c.spin.remove();
    c.destroy();
    this.coinsCount++;
    this.quest.coins = Math.min(this.quest.targetCoins, this.quest.coins + 1);
    this.player.gainXp(5);
    this.spawnBurst(x, y, 0xffd166, 8);
    this.popText(x, y - 12, "+1", "#ffe27a");
    this.updateHud();
    this.checkQuest();
  }

  collectPotion(pot, who = this.player) {
    if (!pot || !pot.active) return;
    if (pot.float) pot.float.remove();
    const x = pot.x;
    const y = pot.y;
    pot.destroy();
    who.potions++;
    this.spawnBurst(x, y - 12, 0x49d17d, 9);
    this.hud.flash("Potion didapat  [E] untuk memakai");
    this.updateHud();
  }

  activateCheckpoint(cp) {
    if (this.checkpointUsed) return;
    this.checkpointUsed = true;
    this.checkpoint = { x: cp.x, y: GROUND_Y - 4 };
    cp.setTint(0xffd166);
    this.checkpointGlow.setTint(0xffd166);
    this.spawnBurst(cp.x, cp.y - 26, 0xffd166, 12);
    this.hud.flash("Checkpoint aktif");
    this.cameras.main.shake(80, 0.002);
  }

  onEnemy(p, e) {
    if (!e || !e.alive) return;
    if (e.isBoss) {
      this.damagePlayer(e.x, p, e);
      return;
    }
    const falling = p.body.velocity.y > 40;
    const above = p.body.bottom <= e.body.top + 20;
    if (falling && above) {
      if (this.isRemoteEnemy(e)) {
        this.sendEnemyHit(e, 1, "stomp");
        p.bounce();
        this.hitStop(55);
        this.hud.flash("Serangan diteruskan ke host");
        return;
      }
      e.stomp();
      p.bounce();
      this.coinsCount += 2;
      this.quest.enemyKills++;
      p.gainXp(25);
      this.hitStop(55);
      this.cameras.main.shake(140, 0.006);
      this.spawnBurst(e.x, e.y - 18, 0x9be7a0, 12);
      this.popText(e.x, e.y - 38, "+2 koin", "#9be7a0");
      this.hud.flash("Goblin tumbang! +25 XP");
      this.updateHud();
      this.checkQuest();
    } else {
      this.damagePlayer(e.x, p, e);
    }
  }

  damagePlayer(sourceX, p = this.player, source = null) {
    if (p.isParrying && p.isParrying()) {
      this.onParry(p, source);
      return;
    }
    const result = p.hurt();
    if (result === "ignored") return;
    this.updateHud();
    this.flashDamage();
    this.cameras.main.shake(210, 0.009);
    this.hitStop(80);
    if (result === "dead") {
      if (this.online && p === this.player) this.downPlayer(p);
      else this.finish(true);
      return;
    }
    p.knockback(sourceX);
    this.hud.flash("HP -1");
  }

  onHazard(p = this.player) {
    const result = p.hurt();
    this.flashDamage();
    this.cameras.main.shake(180, 0.007);
    this.hitStop(60);
    if (result === "dead") {
      if (this.online && p === this.player) this.downPlayer(p, "JATUH KE JURANG!");
      else this.finish(true);
      return;
    }
    p.respawn(this.checkpoint.x, this.checkpoint.y);
    this.hud.flash(result === "hit" ? "HP -1  Kembali ke checkpoint" : "Kembali ke checkpoint");
    this.updateHud();
  }

  checkQuest() {
    if (this.quest.done || this.transitioning) return;
    const enemiesOk = this.quest.enemyKills >= this.quest.targetEnemies;
    const coinsOk = this.quest.coins >= this.quest.targetCoins;
    if (enemiesOk && coinsOk && this.quest.bossDown) {
      this.quest.done = true;
      this.quest.rewardGiven = true;
      this.player.gainXp(100);
      this.npcMark.setText("✓").setColor("#5ee08a");
      this.hud.flash("MISI BERHASIL!  +100 XP", 1600);
      this.cameras.main.flash(220, 80, 120, 60);
      this.spawnQuestBanner("MISI BERHASIL", "+100 XP");
      this.updateHud();
      this.time.delayedCall(1900, () => this.completeLevel());
    }
  }

  usePotion(index = 0) {
    const p = this.players[index] || this.player;
    if (p.potions <= 0) {
      this.hud.flash("Tidak ada potion");
      return;
    }
    if (p.lives >= p.maxLives) {
      this.hud.flash("HP sudah penuh");
      return;
    }
    p.potions--;
    p.lives = Math.min(p.maxLives, p.lives + 2);
    this.spawnBurst(p.x, p.y - 30, 0x49d17d, 10);
    this.hud.flash("+2 HP");
    this.updateHud();
  }

  updateHud() {
    if (!this.hud) return;
    this.hud.update(
      this.timer * 1000,
      this.coinsCount,
      this.player.lives,
      this.player.maxLives,
      this.player.level,
      this.player.xp,
      this.player.xpNext,
      this.player.potions,
      this.quest,
      this.player2 || null
    );
    this.refreshReviveCounter();
  }

  updateNpc() {
    const near = this.nearestPlayer(this.npc.x, this.npc.y);
    const dist = near
      ? Phaser.Math.Distance.Between(near.x, near.y, this.npc.x, this.npc.y)
      : Infinity;
    if (dist < 96) {
      const progress = `Progres: ${this.quest.coins}/${this.quest.targetCoins} koin · musuh ${this.quest.enemyKills}/${this.quest.targetEnemies}`;
      const message = this.quest.done
        ? "Hutan kembali tenang. Terima kasih, Penjaga!"
        : `Kumpulkan ${this.quest.targetCoins} koin dan kalahkan semua musuh.\n${progress}`;
      this.hud.showDialogue("ELDER ROWAN", message);
    } else {
      this.hud.hideDialogue();
    }
  }

  magnetCoins() {
    this.coins.children.iterate((c) => {
      if (!c || !c.active) return;
      const target = this.nearestPlayer(c.x, c.y);
      const d = target ? Phaser.Math.Distance.Between(c.x, c.y, target.x, target.y) : Infinity;
      if (target && d < 150) {
        const ang = Phaser.Math.Angle.Between(c.x, c.y, target.x, target.y);
        const speed = 240 + (150 - d) * 1.4;
        c.setVelocity(Math.cos(ang) * speed, Math.sin(ang) * speed);
      } else {
        c.setVelocity(0, 0);
      }
    });
  }

  updateBackdrop(time) {
    const scrollX = this.cameras.main.scrollX;
    this.bgMountains.tilePositionX = scrollX * 0.12;
    this.bgTrees.tilePositionX = scrollX * 0.3 + 24;
    this.bgFog.tilePositionX = scrollX * 0.52 + time * 0.008;
    this.bgClouds.tilePositionX = scrollX * 0.05 + time * 0.004;
    this.bgCloudsNear.tilePositionX = scrollX * 0.09 + time * 0.007;
  }

  updateCameraLook() {
    if (this.cameraAnchor) {
      if (this.online && this.player.isDead) {
        const watcher = [...this.remotePlayers.values()].find(
          (entry) => entry && entry.sprite && entry.sprite.active && entry.alive !== false
        );
        if (watcher) {
          this.cameraAnchor.setPosition(watcher.sprite.x, watcher.sprite.y);
          this.cameras.main.setFollowOffset(0, 0);
          return;
        }
      }
      if (this.multiplayer && this.player2) {
        this.cameraAnchor.setPosition(
          (this.player.x + this.player2.x) / 2,
          (this.player.y + this.player2.y) / 2
        );
      } else {
        this.cameraAnchor.setPosition(this.player.x, this.player.y);
      }
    }
    const ref = this.multiplayer && this.player2 ? this.player2 : this.player;
    const look = Phaser.Math.Clamp(ref.body.velocity.x * 0.2, -72, 72);
    this.cameras.main.setFollowOffset(-look, 0);
  }

  /* ---------------- effects ---------------- */

  hitStop(duration = 60) {
    if (this._hitStopActive) return;
    this._hitStopActive = true;
    this.physics.world.isPaused = true;
    this.time.delayedCall(duration, () => {
      this.physics.world.isPaused = false;
      this._hitStopActive = false;
    });
  }

  flashDamage() {
    this.damageFlash.setAlpha(0);
    this.tweens.add({
      targets: this.damageFlash,
      alpha: 0.22,
      duration: 60,
      yoyo: true,
      hold: 40,
      ease: "Quad.easeOut",
    });
  }

  spawnBurst(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const size = Phaser.Math.Between(2, 4);
      const p = this.add.rectangle(x, y, size, size, color, 0.9).setDepth(11);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = Phaser.Math.Between(18, 44);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist + 8,
        alpha: 0,
        scale: 0.3,
        duration: Phaser.Math.Between(240, 420),
        ease: "Quad.easeOut",
        onComplete: () => p.destroy(),
      });
    }
  }

  popText(x, y, text, color = "#f6c945") {
    const t = this.add
      .text(x, y, text, {
        fontFamily: "VT323, monospace",
        fontSize: "20px",
        color,
        stroke: "#081120",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: t,
      y: y - 34,
      alpha: 0,
      duration: 620,
      ease: "Quad.easeOut",
      onComplete: () => t.destroy(),
    });
  }

  spawnQuestBanner(titleText = "QUEST SELESAI", subText = "+100 XP") {
    const box = this.add.container(SKY_W / 2, 188).setScrollFactor(0).setDepth(320).setScale(0.7).setAlpha(0);
    const bg = this.add
      .rectangle(0, 0, 430, 70, 0x081120, 0.94)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0x49d17d);
    const title = this.add
      .text(0, -12, titleText, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "12px",
        color: "#5ee08a",
      })
      .setOrigin(0.5);
    const sub = this.add
      .text(0, 16, subText, {
        fontFamily: "VT323, monospace",
        fontSize: "22px",
        color: "#f6c945",
      })
      .setOrigin(0.5);
    box.add([bg, title, sub]);
    this.tweens.add({ targets: box, alpha: 1, scale: 1, duration: 240, ease: "Back.easeOut" });
    this.tweens.add({
      targets: box,
      alpha: 0,
      y: 160,
      delay: 1400,
      duration: 400,
      ease: "Quad.easeIn",
      onComplete: () => box.destroy(),
    });
  }

  showLevelUp(level) {
    const t = this.add
      .text(SKY_W / 2, 258, `LEVEL UP!  LV ${level}`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "16px",
        color: "#5ee08a",
        stroke: "#081120",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(330)
      .setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: "Back.easeOut" });
    this.tweens.add({
      targets: t,
      y: 232,
      alpha: 0,
      delay: 1000,
      duration: 500,
      ease: "Quad.easeIn",
      onComplete: () => t.destroy(),
    });
    for (let i = 0; i < 26; i++) {
      const confetti = this.add
        .rectangle(SKY_W / 2 + Phaser.Math.Between(-140, 140), 278, 4, 7, Phaser.Display.Color.RandomRGB().color, 0.9)
        .setScrollFactor(0)
        .setDepth(329)
        .setAngle(Phaser.Math.Between(0, 180));
      this.tweens.add({
        targets: confetti,
        y: 420,
        x: confetti.x + Phaser.Math.Between(-60, 60),
        angle: confetti.angle + Phaser.Math.Between(-180, 180),
        alpha: 0,
        duration: Phaser.Math.Between(700, 1300),
        ease: "Quad.easeIn",
        onComplete: () => confetti.destroy(),
      });
    }
    this.spawnBurst(this.player.x, this.player.y - 40, 0x5ee08a, 14);
  }

  /* ---------------- combat / co-op ---------------- */

  nearestPlayer(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.players || []) {
      if (!p || p.isDead || !p.active) continue;
      const d = Phaser.Math.Distance.Squared(x, y, p.x, p.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best || this.player;
  }

  attack(index = 0) {
    if (this.finished) return;
    const p = this.players[index] || this.player;
    if (!p || !p.attack()) return;
    this.spawnSlash(p);
    this.cameras.main.shake(60, 0.0016);

    const dir = p.flipX ? -1 : 1;
    const reach = 64;
    const box = new Phaser.Geom.Rectangle(
      dir > 0 ? p.x + 6 : p.x - reach - 6,
      p.y - 54,
      reach,
      48
    );
    for (const e of this.enemies) {
      if (!e || !e.alive) continue;
      const eb = new Phaser.Geom.Rectangle(e.body.x, e.body.y, e.body.width, e.body.height);
      if (!Phaser.Geom.Rectangle.Overlaps(box, eb)) continue;
      if (this.isRemoteEnemy(e) && e.isBoss) {
        let source = "slash";
        if (e.kind === 5) {
          const wp = typeof e.weakPoint === "function" ? e.weakPoint() : { x: e.x, y: e.y - 78 };
          const weak = new Phaser.Geom.Rectangle(wp.x - 24, wp.y - 24, 48, 48);
          const behind = (p.x - e.x) * e.dir < 10;
          source = behind && Phaser.Geom.Rectangle.Overlaps(box, weak) ? "weak" : "blocked";
          this.popText(
            source === "weak" ? wp.x : p.x,
            source === "weak" ? wp.y - 24 : p.y - 60,
            source === "weak" ? "TITIK LEMAH!" : "SERANG BELAKANG LEHER!",
            source === "weak" ? "#ffd166" : "#ffb3b3"
          );
        }
        this.sendEnemyHit(e, 1, source);
        this.hitStop(source === "weak" ? 80 : 60);
        this.spawnBurst(e.x, e.y - 60, source === "weak" ? 0xffd166 : 0xf6c945, 10);
        continue;
      }
      if (e.isBoss) {
        if (e.kind === 5) {
          const wp = typeof e.weakPoint === "function" ? e.weakPoint() : { x: e.x, y: e.y - 78 };
          const wx = wp.x;
          const wy = wp.y;
          const weak = new Phaser.Geom.Rectangle(wx - 24, wy - 24, 48, 48);
          const behind = (p.x - e.x) * e.dir < 10;
          if (behind && Phaser.Geom.Rectangle.Overlaps(box, weak)) {
            e.hurt(1, "weak");
            this.hitStop(80);
            this.spawnBurst(wx, wy, 0xffd166, 16);
            this.popText(wx, wy - 24, "TITIK LEMAH!", "#ffd166");
          } else {
            this.popText(p.x, p.y - 60, "SERANG BELAKANG LEHER!", "#ffb3b3");
            e.hurt(1, "blocked");
          }
        } else {
          e.hurt(1, "slash");
          this.hitStop(60);
          this.spawnBurst(e.x, e.y - 70, 0xf6c945, 10);
        }
      } else {
        this.onEnemyAttack(p, e);
      }
    }
  }

  dodge(index = 0, dir = 0) {
    const p = this.players[index] || this.player;
    if (!p || !p.dodge(dir)) return;
    this.spawnBurst(p.x, p.y - 18, 0x9be7ff, 6);
    this.cameras.main.shake(50, 0.0012);
  }

  parry(index = 0) {
    const p = this.players[index] || this.player;
    if (!p || !p.parry()) return;
    p.spawnRing(0xf6c945, 14);
    this.hud.flash("PARRY!");
  }

  onParry(p, source) {
    p.parryUntil = 0;
    p.parryReadyAt = this.time.now + 420;
    this.hitStop(70);
    this.cameras.main.flash(120, 255, 224, 150);
    this.spawnBurst(p.x, p.y - 26, 0xfff0a8, 14);
    this.hud.flash("PARRY SEMPURNA!");
    if (source && source.stagger) source.stagger(720);
    if (source && source.hurt) source.hurt(1, "parry");
  }

  carryStats() {
    return {
      time: this.timer,
      coins: this.coinsCount,
      players: this.players.map((p) => ({
        level: p.level,
        xp: p.xp,
        xpNext: p.xpNext,
        lives: p.lives,
        maxLives: p.maxLives,
        potions: p.potions,
      })),
    };
  }

  completeLevel() {
    if (this.transitioning || this.finished) return;
    if (!this.quest.done) {
      if (!this._goalWarnAt || this.time.now - this._goalWarnAt > 1600) {
        this._goalWarnAt = this.time.now;
        this.hud.flash("Selesaikan misi dulu!");
      }
      return;
    }
    // Di room online, stage dimajukan oleh pemain yang masih hidup.
    if (this.online && !this.isLocalHost && this.isHostAlive()) {
      this.hud.flash("Menunggu host...", 1200);
      return;
    }
    // Satu putaran penuh 5 raja (15 stage) berakhir: TAMAT, lalu Menu.
    if (this.stage % 15 === 0) {
      this.victory = true;
      if (this.online && this.room && typeof this.room.send === "function") {
        this.room.send({ victory: true });
      }
      this.finish(false);
      return;
    }
    this.transitioning = true;
    this._keepRoomOnShutdown = true;
    const next = nextStage(this.stage);
    if (this.online && this.room && typeof this.room.setStage === "function") {
      this.room.setStage(next);
    }
    this.cameras.main.fadeOut(320, 6, 10, 18);
    this.time.delayedCall(360, () => {
      this.scene.start("Game", {
        stage: next,
        multiplayer: this.multiplayer,
        carry: this.carryStats(),
        online: this.online,
        room: this.room,
      });
    });
  }

  onBossDefeated() {
    if (this.quest.bossDown) return;
    this.cutscene = true;
    this.playBossCutscene(() => {
      this.quest.bossDown = true;
      this.cutscene = false;
      this.checkQuest();
    });
  }

  spawnSwordSlash(boss, dir) {
    const slash = this.add
      .rectangle(boss.x + dir * 62, boss.y - 40, 96, 74, 0xe8e6d9, 0.55)
      .setOrigin(0.5)
      .setDepth(15);
    slash.setStrokeStyle(3, 0xffffff, 0.85);
    this.physics.add.existing(slash);
    slash.body.setAllowGravity(false);
    slash.body.setSize(96, 74);
    slash.body.setImmovable(true);
    this.spawnBurst(boss.x + dir * 70, boss.y - 40, 0xe8e6d9, 10);

    const colliders = [];
    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      colliders.forEach((c) => c.destroy());
      colliders.length = 0;
      slash.destroy();
    };
    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: 1.25,
      scaleY: 0.7,
      duration: 420,
      ease: "Quad.easeOut",
      onComplete: cleanup,
    });
    this.players.forEach((p) => {
      colliders.push(
        this.physics.add.overlap(p, slash, () => {
          if (removed || !p.active || p.isDead) return;
          if (p.isParrying && p.isParrying()) {
            this.onParry(p, boss);
          } else {
            this.damagePlayer(slash.x, p, boss);
          }
          cleanup();
        })
      );
    });
  }

  spawnProjectile({
    x,
    y,
    vx = 0,
    vy = 0,
    color = 0xf2f0d8,
    w = 16,
    h = 6,
    lethal = false,
    source = null,
    duration = 1800,
  }) {
    const shot = this.add
      .rectangle(x, y, w, h, color, 0.95)
      .setDepth(15);
    this.physics.add.existing(shot);
    shot.body.setAllowGravity(false);
    shot.body.setSize(w, h);
    shot.body.setVelocity(vx, vy);

    const colliders = [];
    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      colliders.forEach((c) => c.destroy());
      colliders.length = 0;
      shot.destroy();
    };
    this.tweens.add({ targets: shot, alpha: 0, duration, onComplete: cleanup });

    this.players.forEach((p) => {
      colliders.push(
        this.physics.add.overlap(p, shot, () => {
          if (removed || !p.active || p.isDead) return;
          if (p.isParrying && p.isParrying()) {
            this.onParry(p, source);
            cleanup();
            return;
          }
          if (lethal) {
            // Dodge harus tepat: hanya jendela 260 ms setelah Space.
            if (this.time.now < (p.dodgingUntil || 0)) {
              this.popText(p.x, p.y - 54, "DODGE!", "#7ff0ff");
              this.spawnBurst(p.x, p.y - 30, 0x9be7ff, 10);
              cleanup();
              return;
            }
            this.flashDamage();
            this.cameras.main.shake(360, 0.014);
            this.hud.flash("NAGA MENYEMBUR — MATI!", 1400);
            cleanup();
            if (this.online && p === this.player) {
              this.downPlayer(p, "NAGA MENYEMBUR — MATI!");
            } else {
              p.lives = 0;
              p.isDead = true;
              this.finish(true);
            }
            return;
          }
          this.damagePlayer(shot.x, p, source);
          cleanup();
        })
      );
    });
  }

  addMinion(x, y, variant, kind, force = false) {
    if (!force && this.online && !this.isLocalHost && this._netEnemiesReady) return null;
    const enemy = new Enemy(this, x, y, variant, kind);
    enemy.netControlled = Boolean(this.online && !this.isLocalHost && this._netEnemiesReady);
    this.enemies.push(enemy);
    this.physics.add.collider(enemy, this.tiles);
    this.physics.add.overlap(enemy, this.hazards, () => this.onEnemyHazard(enemy), null, this);
    if (this.players) {
      this.players.forEach((p) => {
        this.physics.add.overlap(p, enemy, (who, en) => this.onEnemy(who, en), null, this);
      });
    }
    return enemy;
  }

  summonMinion(x, kind = 4, force = false) {
    if (!this.enemies || this.enemies.length > 18) return null;
    const y = this.groundYAt(x, GROUND_Y - 20) - 4;
    const enemy = this.addMinion(x, y, this.enemies.length, kind, force);
    if (enemy) this.spawnBurst(x, y - 20, 0x58d6c7, 8);
    return enemy;
  }

  spawnShockwave(boss, dir) {
    const wave = this.add
      .rectangle(boss.x + dir * 48, GROUND_Y - 12, 30, 22, 0xff5f7e, 0.85)
      .setOrigin(0.5, 1)
      .setDepth(14);
    wave.body = null;
    this.physics.add.existing(wave);
    wave.body.setAllowGravity(false);
    wave.body.setSize(30, 22);
    this.shockwaves = this.shockwaves || [];
    this.shockwaves.push(wave);
    // Rectangle bukan Arcade Sprite: method gerak ada di body, bukan di objek.
    wave.body.setVelocityX(dir * (boss.phase >= 3 ? 380 : 280));

    // Phaser tidak menghapus Collider saat objeknya di-destroy. Tanpa ini,
    // setiap gelombang meninggalkan 1-2 collider mati yang tetap diproses tiap
    // frame sampai scene ganti — penyebab utama lag berat di pertarungan bos.
    const colliders = [];
    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      colliders.forEach((c) => c.destroy());
      colliders.length = 0;
      Phaser.Utils.Array.Remove(this.shockwaves, wave);
      wave.destroy();
    };
    this.tweens.add({
      targets: wave,
      alpha: 0,
      scaleX: 1.8,
      duration: 1100,
      onComplete: cleanup,
    });
    this.players.forEach((p) => {
      colliders.push(
        this.physics.add.overlap(p, wave, () => {
          if (removed) return;
          if (p.isParrying && p.isParrying()) {
            this.onParry(p, boss);
          } else {
            this.damagePlayer(wave.x, p);
          }
          cleanup();
        })
      );
    });
  }

  playBossCutscene(onDone) {
    const cx = SKY_W / 2;
    const layer = this.add.container(0, 0).setScrollFactor(0).setDepth(600);
    const shade = this.add.rectangle(0, 0, SKY_W, SKY_H, 0x04060e, 0.9).setOrigin(0);
    const glow = this.add
      .image(cx, 250, "glow")
      .setTint(0x9b6cff)
      .setScale(7, 4)
      .setAlpha(0.25)
      .setBlendMode(Phaser.BlendModes.ADD);
    const silhouette = this.add
      .image(cx, 268, "enemy")
      .setTint(0x1a1030)
      .setScale(5.4)
      .setAlpha(0.95);
    const line = this.add
      .text(cx, 402, "", {
        fontFamily: "VT323, monospace",
        fontSize: "28px",
        color: "#e8d8ff",
        align: "center",
        stroke: "#04060e",
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    layer.add([shade, glow, silhouette, line]);
    layer.setAlpha(0);
    this.tweens.add({ targets: layer, alpha: 1, duration: 320 });

    const lines = [
      "RAJA GELAP MENGAMUK...",
      "GUA BERGETAR, BATU BERHANCUR...",
      "TAPI PENJAGA ITU TAK MENYERAH.",
      "DAN RAJA ITU... AKHIRNYA TUMBANG.",
    ];
    let i = 0;
    const show = () => {
      if (i >= lines.length) {
        this.tweens.add({
          targets: layer,
          alpha: 0,
          delay: 600,
          duration: 420,
          onComplete: () => {
            layer.destroy();
            if (onDone) onDone();
          },
        });
        return;
      }
      line.setText(lines[i]).setAlpha(0);
      this.tweens.add({ targets: line, alpha: 1, y: 402 - i * 2, duration: 260 });
      this.cameras.main.shake(180, 0.004);
      i++;
      this.time.delayedCall(950, show);
    };
    this.time.delayedCall(420, show);
  }

  spawnSlash(p) {
    const dir = p.flipX ? -1 : 1;
    const arc = this.add
      .arc(p.x + dir * 26, p.y - 30, 58, 58, dir > 0 ? -62 : 118, dir > 0 ? 62 : 242, false)
      .setStrokeStyle(4, 0xeaf3ff, 0.95)
      .setDepth(30)
      .setScale(0.6);
    this.tweens.add({
      targets: arc,
      scale: 1.22,
      alpha: 0,
      angle: dir * 16,
      duration: 190,
      ease: "Quad.easeOut",
      onComplete: () => arc.destroy(),
    });
    this.spawnBurst(p.x + dir * 34, p.y - 30, 0xf6c945, 5);
  }

  onEnemyAttack(p, e) {
    if (this.isRemoteEnemy(e)) {
      this.sendEnemyHit(e, 1, "slash");
      this.coinsCount += 2;
      this.quest.enemyKills++;
      p.gainXp(25);
      this.hitStop(50);
      this.spawnBurst(e.x, e.y - 18, 0xf6c945, 12);
      this.hud.flash("Serangan diteruskan ke host");
      this.checkQuest();
      return;
    }
    if (!e.stomp()) return;
    this.coinsCount += 2;
    this.quest.enemyKills++;
    p.gainXp(25);
    this.hitStop(50);
    this.cameras.main.shake(150, 0.006);
    this.spawnBurst(e.x, e.y - 18, 0xf6c945, 12);
    this.popText(e.x, e.y - 38, "+2 koin", "#ffe27a");
    this.hud.flash("Serangan kena!  +25 XP");
    this.updateHud();
    this.checkQuest();
  }

  /* ---------------- helpers ---------------- */

  groundYAt(x, y) {
    let best = SKY_H;
    for (const s of this.solids) {
      if (x >= s.x && x <= s.x + s.w && s.y >= y - 6 && s.y < best) best = s.y;
    }
    return best;
  }

  hasGroundAt(x, y) {
    return this.solids.some(
      (s) => x >= s.x - 2 && x <= s.x + s.w + 2 && s.y >= y - 26 && s.y <= y + 18
    );
  }

  async finish(gameOver = false) {
    if (this.finished) return;
    this.finished = true;
    this.leafTimer.paused = true;
    this.player.setVelocity(0, 0);
    this.player.body.enable = false;
    this.hud.hideDialogue();

    const score = Math.floor(
      this.coinsCount * 10 + (this.quest.done ? 200 : 0) + Math.max(0, 400 - this.timer * 5)
    );

    // Setiap akhir run (termasuk kalah) masuk leaderboard Supabase.
    const submission = api.submitScore({
      name: getUsername() || "PEMAIN",
      stage: this.stage,
      score,
      coins: this.coinsCount,
      time_ms: Math.round(this.timer * 1000),
    });

    if (!gameOver) {
      this.spawnBurst(this.player.x, this.player.y - 30, 0xffd166, 18);
      this.cameras.main.flash(180, 255, 230, 150);
      this.cameras.main.fadeOut(360, 8, 14, 28);
    } else {
      this.cameras.main.fadeOut(420, 40, 6, 6);
    }

    let server = null;
    let error = null;
    try {
      server = await Promise.race([
        submission,
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1500)),
      ]);
    } catch (err) {
      error = err && err.message ? err.message : String(err);
    }

    this.time.delayedCall(380, () => {
      this.scene.start("Result", {
        gameOver,
        time: this.timer,
        coins: this.coinsCount,
        score,
        level: this.levelCode,
        playerLevel: this.player.level,
        questDone: this.quest.done,
        livesLeft: this.player.lives,
        maxLives: this.player.maxLives,
        multiplayer: this.multiplayer,
        livesP1: this.player.lives,
        livesP2: this.player2 ? this.player2.lives : null,
        victory: Boolean(this.victory),
        runId: this.runId,
        server,
        error,
        roomCode: this.room ? this.room.code : null,
        online: this.online,
      });
      this.closeRoom();
    });
  }

  update(time, delta) {
    if (this.online) this.updateNetwork(time);
    if (this.finished || this.cutscene) return;
    this.timer += delta / 1000;
    const JD = Phaser.Input.Keyboard.JustDown;

    if (!this.multiplayer) {
      const t = this.touchControls && this.touchControls.enabled ? this.touchControls.read() : null;
      const jumpJust = JD(this.cursors.up) || JD(this.keyW) || Boolean(t && t.jumpJust);
      const jumpHeld = this.cursors.up.isDown || this.keyW.isDown || Boolean(t && t.jumpHeld);
      const dashJust = JD(this.keyShift) || JD(this.keyX) || Boolean(t && t.dashJust);
      const downHeld = this.cursors.down.isDown || this.keyS.isDown || Boolean(t && t.downHeld);
      const cursors = t
        ? {
            left: { isDown: this.cursors.left.isDown || t.cursors.left.isDown },
            right: { isDown: this.cursors.right.isDown || t.cursors.right.isDown },
            up: { isDown: this.cursors.up.isDown || t.cursors.up.isDown },
            down: { isDown: this.cursors.down.isDown || t.cursors.down.isDown },
          }
        : this.cursors;
      const keys = t
        ? {
            a: { isDown: this.keyA.isDown || t.keys.a.isDown },
            d: { isDown: this.keyD.isDown || t.keys.d.isDown },
          }
        : { a: this.keyA, d: this.keyD };
      this.player.handleInput(cursors, keys, jumpJust, jumpHeld, dashJust, downHeld);
    } else {
      this.player.handleInput(
        this.noArrows,
        { a: this.keyA, d: this.keyD },
        JD(this.keyW),
        this.keyW.isDown,
        JD(this.keyShift) || JD(this.keyX),
        this.keyS.isDown
      );
      this.player2.handleInput(
        this.cursors,
        this.noWasd,
        JD(this.cursors.up),
        this.cursors.up.isDown,
        JD(this.keyL) || JD(this.keyNumpad1),
        this.cursors.down.isDown
      );
    }

    if (!this.player.isDead) {
      if (JD(this.keySpace)) this.dodge(0);
      if (JD(this.keyJ)) this.attack(0);
      if (JD(this.keyK)) this.dodge(0);
      if (JD(this.keyF)) this.parry(0);
      if (JD(this.keyE)) this.usePotion(0);
      if (this.multiplayer) {
        if (JD(this.keyM) || JD(this.keyNumpad0)) this.attack(1);
        if (JD(this.keyI) || JD(this.keyNumpad3)) this.dodge(1);
        if (JD(this.keyO) || JD(this.keyNumpad4)) this.parry(1);
        if (JD(this.keyP) || JD(this.keyNumpad2)) this.usePotion(1);
      }
    } else if (this.online) {
      if (JD(this.keyR) && this.revivesLeft > 0) this.revivePlayer();
      this.refreshDownPanel();
    }

    // Boss sudah masuk this.enemies, jangan di-update dua kali per frame.
    this.enemies.forEach((e) => {
      if (this.isRemoteEnemy(e)) return;
      e.update(time);
    });

    this.updateNpc();
    this.magnetCoins();
    this.updateBackdrop(time);
    this.updateCameraLook();
    this.updateHud();

    for (const p of this.players) {
      if (p.y > SKY_H + 120) this.onHazard(p);
    }
  }
}
