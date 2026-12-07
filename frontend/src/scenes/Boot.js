import Phaser from "phaser";

const ANIM_CHARS = [
  "hero",
  "boss_goblin",
  "boss_skeleton",
  "boss_zombie",
  "boss_slime",
  "boss_naga",
  "minion_goblin",
  "minion_skeleton",
  "minion_zombie",
  "minion_slime",
];
const ANIM_ACTIONS = [
  { name: "idle", count: 12, rate: 8, repeat: -1 },
  { name: "move", count: 16, rate: 12, repeat: -1 },
  { name: "attack", count: 12, rate: 24, repeat: 0 },
  { name: "hurt", count: 6, rate: 16, repeat: 0 },
  { name: "special", count: 10, rate: 20, repeat: 0 },
];

export default class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload() {
    this.load.image("player", "assets/hero.png");
    this.load.image("boss_goblin", "assets/goblin bos.png");
    this.load.image("boss_skeleton", "assets/skeleton bos.png");
    this.load.image("boss_zombie", "assets/zombie bos.png");
    this.load.image("boss_slime", "assets/bos slime.png");
    this.load.image("boss_naga", "assets/bos naga.png");
    this.load.image("minion_goblin", "assets/minion goblin.png");
    this.load.image("minion_skeleton", "assets/minion skeleton.png");
    this.load.image("minion_zombie", "assets/zombie minion.png");
    this.load.image("minion_slime", "assets/minion slime.png");

    for (const char of ANIM_CHARS) {
      this.load.spritesheet(`${char}_all`, `assets/anim/${char}.webp`, {
        frameWidth: 128,
        frameHeight: 128,
      });
    }
    this.cameras.main.setBackgroundColor("#0b1221");

    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2 - 20, "PAPIBROS", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "22px",
        color: "#f6c945",
      })
      .setOrigin(0.5);
    this.add
      .text(width / 2, height / 2 + 24, "MEMUAT DUNIA...", {
        fontFamily: "VT323, monospace",
        fontSize: "18px",
        color: "#7f95b8",
      })
      .setOrigin(0.5);

    const barBg = this.add
      .rectangle(width / 2, height / 2 + 56, 242, 10, 0x1a2740)
      .setStrokeStyle(2, 0x35496b);
    const bar = this.add
      .rectangle(width / 2 - 120, height / 2 + 56, 240, 6, 0x49d17d)
      .setOrigin(0, 0.5);
    this.load.on("progress", (value) => {
      bar.setDisplaySize(Math.max(1, 240 * value), 6);
    });
    barBg.setDepth(1);
    bar.setDepth(2);
  }

  create() {
    this.makeAnims();
    this.makeTextures();
    this.scene.start("Menu");
  }

  makeAnims() {
    for (const char of ANIM_CHARS) {
      const texture = `${char}_all`;
      let start = 0;
      for (const action of ANIM_ACTIONS) {
        const key = `${char}_${action.name}`;
        if (!this.anims.exists(key)) {
          this.anims.create({
            key,
            frames: this.anims.generateFrameNumbers(texture, {
              start,
              end: start + action.count - 1,
            }),
            frameRate: action.rate,
            repeat: action.repeat,
          });
        }
        start += action.count;
      }
    }
  }

  makeTextures() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    const texture = (key, w, h, draw) => {
      g.clear();
      draw(g);
      g.generateTexture(key, w, h);
    };

    /* ---------- tile lantai hutan ---------- */
    texture("tile_grass", 40, 40, (g) => {
      g.fillStyle(0x2a1c14, 1);
      g.fillRect(0, 0, 40, 40);
      g.fillStyle(0x352418, 1);
      g.fillRect(0, 20, 40, 20);
      g.fillStyle(0x21150f, 1);
      g.fillRect(4, 24, 4, 4);
      g.fillRect(18, 30, 5, 4);
      g.fillRect(30, 22, 4, 4);
      g.fillStyle(0x0f2c1c, 1);
      g.fillRect(0, 12, 40, 6);
      g.fillStyle(0x2f7d4a, 1);
      g.fillRect(0, 0, 40, 14);
      g.fillStyle(0x46a862, 1);
      g.fillRect(0, 0, 40, 5);
      g.fillStyle(0x1b4f2e, 1);
      g.fillRect(0, 14, 40, 3);
      g.fillStyle(0x79d28b, 1);
      g.fillRect(4, 1, 2, 6);
      g.fillRect(12, 2, 2, 4);
      g.fillRect(24, 1, 2, 5);
      g.fillRect(34, 2, 2, 4);
      g.fillStyle(0x140d09, 1);
      g.fillRect(0, 38, 40, 2);
    });

    /* ---------- platform batu berlumut ---------- */
    texture("tile_platform", 40, 40, (g) => {
      g.fillStyle(0x0d1520, 1);
      g.fillRect(0, 0, 40, 40);
      g.fillStyle(0x36455c, 1);
      g.fillRect(2, 5, 36, 32);
      g.fillStyle(0x475a75, 1);
      g.fillRect(2, 5, 36, 9);
      g.fillStyle(0x5f7797, 1);
      g.fillRect(3, 3, 34, 4);
      g.fillStyle(0x3f8f55, 1);
      g.fillRect(2, 2, 36, 6);
      g.fillStyle(0x63b874, 1);
      g.fillRect(4, 1, 8, 3);
      g.fillRect(20, 2, 6, 2);
      g.fillStyle(0x256b3e, 1);
      g.fillRect(2, 8, 5, 3);
      g.fillRect(22, 7, 7, 4);
      g.fillStyle(0x1e2a3a, 1);
      g.fillRect(8, 18, 8, 2);
      g.fillRect(26, 24, 6, 2);
      g.fillRect(14, 30, 4, 4);
      g.fillStyle(0x1b2534, 1);
      g.fillRect(0, 35, 40, 5);
      g.fillRect(0, 36, 40, 4);
    });

    /* ---------- dinding batu ---------- */
    texture("tile_wall", 40, 40, (g) => {
      g.fillStyle(0x1b2534, 1);
      g.fillRect(0, 0, 40, 40);
      g.fillStyle(0x303c4f, 1);
      g.fillRect(1, 1, 38, 38);
      g.fillStyle(0x3c4b61, 1);
      g.fillRect(2, 2, 17, 8);
      g.fillRect(21, 2, 17, 8);
      g.fillRect(2, 12, 8, 8);
      g.fillRect(12, 12, 17, 8);
      g.fillRect(31, 12, 8, 8);
      g.fillRect(2, 22, 17, 8);
      g.fillRect(21, 22, 17, 8);
      g.fillRect(2, 32, 8, 6);
      g.fillRect(12, 32, 17, 6);
      g.fillRect(31, 32, 8, 6);
      g.fillStyle(0x223044, 1);
      g.fillRect(2, 8, 17, 2);
      g.fillRect(12, 18, 17, 2);
      g.fillRect(2, 28, 17, 2);
      g.fillRect(12, 37, 17, 2);
      g.fillStyle(0x3f8f55, 0.85);
      g.fillRect(2, 2, 12, 3);
      g.fillRect(30, 30, 6, 3);
    });

    /* ---------- lava / jurang ---------- */
    texture("tile_hazard", 40, 40, (g) => {
      g.fillStyle(0x170b0b, 1);
      g.fillRect(0, 0, 40, 40);
      g.fillStyle(0x611a12, 1);
      g.fillRect(0, 12, 40, 28);
      g.fillStyle(0xd4451f, 1);
      g.fillRect(0, 16, 40, 20);
      g.fillStyle(0xf08a3c, 1);
      g.fillRect(2, 14, 10, 4);
      g.fillRect(18, 18, 12, 4);
      g.fillRect(30, 14, 8, 4);
      g.fillStyle(0xffc266, 1);
      g.fillRect(6, 22, 4, 3);
      g.fillRect(24, 26, 5, 3);
      g.fillStyle(0x2a100d, 1);
      g.fillRect(0, 8, 40, 5);
      g.fillStyle(0x0f0707, 1);
      g.fillRect(0, 36, 40, 4);
    });

    /* ---------- goblin (2 frame) ---------- */
    const goblin = (frameB) => {
      const lift = frameB ? 2 : 0;
      g.fillStyle(0x0b1410, 1);
      g.fillRect(9, 4, 22, 18);
      g.fillTriangle(9, 8, 0, 3, 9, 16);
      g.fillTriangle(31, 8, 40, 3, 31, 16);
      g.fillRect(6, 17, 28, 27);
      g.fillRect(8, 40, 9, 8);
      g.fillRect(23, 40, 9, 8);

      g.fillStyle(0x4aa05a, 1);
      g.fillRect(11, 6, 18, 14);
      g.fillStyle(0x3f8f4f, 1);
      g.fillTriangle(9, 8, 2, 5, 9, 14);
      g.fillTriangle(31, 8, 38, 5, 31, 14);

      g.fillStyle(0x3f8f4f, 1);
      g.fillRect(8, 19, 24, 23);
      g.fillStyle(0x56b06a, 1);
      g.fillRect(13, 25, 14, 17);
      g.fillStyle(0x2e7040, 1);
      g.fillRect(8, 19, 4, 16);
      g.fillRect(28, 19, 4, 16);

      g.fillStyle(0x5b3b22, 1);
      g.fillRect(8, 33, 24, 5);
      g.fillStyle(0xf6c945, 1);
      g.fillRect(18, 33, 5, 5);

      g.fillStyle(0x4aa05a, 1);
      g.fillRect(4, 22 + lift, 5, 12);
      g.fillRect(31, 22 - lift, 5, 12);
      g.fillStyle(0x3a2a1c, 1);
      g.fillRect(9, 42, 7, 6);
      g.fillRect(24, 42, 7, 6);
      g.fillStyle(0x22170f, 1);
      g.fillRect(9, 46, 7 + (frameB ? 2 : 0), 2);
      g.fillRect(24 - (frameB ? 2 : 0), 46, 7, 2);

      g.fillStyle(0xffd166, 1);
      g.fillRect(13, 10, 4, 4);
      g.fillRect(23, 10, 4, 4);
      g.fillStyle(0x1a1208, 1);
      g.fillRect(15, 11, 2, 3);
      g.fillRect(25, 11, 2, 3);

      g.fillStyle(0x101a12, 1);
      g.fillRect(16, 16, 8, 2);
      g.fillStyle(0xf4f8ff, 1);
      g.fillRect(17, 16, 2, 3);
      g.fillRect(22, 16, 2, 3);
    };
    texture("enemy", 40, 48, () => goblin(false));
    texture("enemy_b", 40, 48, () => goblin(true));

    /* ---------- koin ---------- */
    texture("coin", 20, 20, (g) => {
      g.fillStyle(0x5c3b06, 1);
      g.fillCircle(10, 10, 9);
      g.fillStyle(0xf6c945, 1);
      g.fillCircle(10, 10, 8);
      g.fillStyle(0xffe27a, 1);
      g.fillCircle(10, 10, 5);
      g.fillStyle(0xfff3b0, 1);
      g.fillRect(7, 5, 3, 4);
      g.fillStyle(0xb8860b, 1);
      g.fillRect(12, 12, 3, 3);
      g.fillStyle(0x5c3b06, 1);
      g.fillRect(9, 7, 2, 6);
    });

    /* ---------- potion ---------- */
    texture("potion", 22, 28, (g) => {
      g.fillStyle(0x101a12, 1);
      g.fillRect(6, 2, 10, 6);
      g.fillRect(4, 8, 14, 18);
      g.fillRect(7, 8, 8, 2);
      g.fillStyle(0x8a5a33, 1);
      g.fillRect(7, 2, 8, 4);
      g.fillStyle(0xd8f3ff, 0.9);
      g.fillRect(6, 10, 10, 14);
      g.fillStyle(0x49d17d, 1);
      g.fillRect(6, 14, 10, 10);
      g.fillStyle(0x2aa85c, 1);
      g.fillRect(6, 21, 10, 3);
      g.fillStyle(0xbdf5d2, 1);
      g.fillRect(8, 12, 2, 7);
      g.fillStyle(0xffffff, 0.8);
      g.fillRect(15, 12, 1, 5);
    });

    /* ---------- NPC elder ---------- */
    texture("npc", 36, 52, (g) => {
      g.fillStyle(0x0d1626, 1);
      g.fillRect(6, 10, 22, 42);
      g.fillRect(12, 24, 12, 28);
      g.fillStyle(0x1f3d70, 1);
      g.fillRect(8, 18, 18, 34);
      g.fillStyle(0x2f5aa0, 1);
      g.fillRect(10, 20, 14, 26);
      g.fillStyle(0x3466b5, 1);
      g.fillRect(12, 22, 10, 18);
      g.fillStyle(0x172b52, 1);
      g.fillRect(8, 42, 18, 3);
      g.fillStyle(0xf6c945, 1);
      g.fillRect(8, 36, 18, 3);
      g.fillRect(16, 36, 3, 6);

      g.fillStyle(0xe7b98a, 1);
      g.fillRect(12, 8, 12, 12);
      g.fillStyle(0x2b1d14, 1);
      g.fillRect(12, 8, 12, 3);
      g.fillStyle(0xf4f8ff, 1);
      g.fillRect(11, 16, 14, 9);
      g.fillRect(13, 24, 10, 5);
      g.fillStyle(0xe7b98a, 1);
      g.fillRect(15, 14, 6, 3);

      g.fillStyle(0x1d3f78, 1);
      g.fillRect(9, 2, 18, 7);
      g.fillTriangle(9, 2, 18, -4, 27, 2);
      g.fillStyle(0x3466b5, 1);
      g.fillRect(15, 1, 6, 4);
      g.fillStyle(0xf6c945, 1);
      g.fillRect(9, 8, 18, 2);

      g.fillStyle(0x0d1626, 1);
      g.fillRect(28, 4, 4, 48);
      g.fillStyle(0x6b4a2f, 1);
      g.fillRect(29, 6, 2, 46);
      g.fillStyle(0xffe27a, 1);
      g.fillCircle(30, 5, 4);
      g.fillStyle(0xf6c945, 1);
      g.fillCircle(30, 5, 2);
    });

    /* ---------- goal / portal bendera ---------- */
    texture("goal", 56, 96, (g) => {
      g.fillStyle(0x0d1520, 1);
      g.fillRect(14, 4, 28, 86);
      g.fillStyle(0x6b4a2f, 1);
      g.fillRect(22, 8, 10, 84);
      g.fillStyle(0x8a5a33, 1);
      g.fillRect(24, 8, 4, 84);
      g.fillStyle(0x4b3524, 1);
      g.fillRect(20, 88, 16, 8);
      g.fillStyle(0x1b2534, 1);
      g.fillRect(10, 90, 36, 6);
      g.fillStyle(0x303c4f, 1);
      g.fillRect(12, 88, 32, 4);

      g.fillStyle(0x7a1010, 1);
      g.fillRect(30, 12, 24, 28);
      g.fillStyle(0xd64545, 1);
      g.fillRect(30, 12, 22, 24);
      g.fillStyle(0xff7a7a, 1);
      g.fillRect(30, 12, 22, 5);
      g.fillStyle(0xf6c945, 1);
      g.fillCircle(41, 25, 6);
      g.fillStyle(0x7a1010, 1);
      g.fillCircle(41, 25, 3);
      g.fillStyle(0xf6c945, 1);
      g.fillRect(24, 2, 6, 6);
      g.fillCircle(27, 2, 3);
    });

    /* ---------- checkpoint ---------- */
    texture("checkpoint", 30, 56, (g) => {
      g.fillStyle(0x0d1520, 1);
      g.fillRect(10, 4, 4, 50);
      g.fillStyle(0x6b4a2f, 1);
      g.fillRect(11, 6, 2, 48);
      g.fillStyle(0x1b2534, 1);
      g.fillRect(4, 52, 16, 3);
      g.fillStyle(0x303c4f, 1);
      g.fillRect(6, 50, 12, 3);
      g.fillStyle(0x1f3d70, 1);
      g.fillRect(14, 8, 14, 18);
      g.fillStyle(0x3466b5, 1);
      g.fillRect(14, 8, 12, 15);
      g.fillStyle(0x7ab8ff, 1);
      g.fillRect(14, 8, 12, 4);
      g.fillStyle(0xf6c945, 1);
      g.fillCircle(20, 17, 3);
    });

    /* ---------- heart ---------- */
    texture("heart", 12, 12, (g) => {
      g.fillStyle(0x4a0d14, 1);
      g.fillRect(2, 1, 8, 7);
      g.fillRect(1, 2, 10, 5);
      g.fillRect(3, 7, 6, 2);
      g.fillRect(4, 9, 4, 1);
      g.fillStyle(0xe23b4e, 1);
      g.fillRect(2, 2, 8, 5);
      g.fillRect(3, 7, 6, 2);
      g.fillRect(4, 9, 4, 1);
      g.fillStyle(0xff8090, 1);
      g.fillRect(3, 2, 3, 2);
      g.fillRect(7, 3, 1, 2);
    });

    /* ---------- props ---------- */
    texture("prop_bush", 44, 26, (g) => {
      g.fillStyle(0x0b1c16, 1);
      g.fillRect(2, 12, 40, 14);
      g.fillStyle(0x1f5a3c, 1);
      g.fillRect(4, 8, 16, 16);
      g.fillRect(18, 4, 18, 20);
      g.fillStyle(0x2f7d4a, 1);
      g.fillRect(6, 10, 12, 10);
      g.fillRect(20, 6, 14, 12);
      g.fillStyle(0x56b56a, 1);
      g.fillRect(8, 8, 6, 3);
      g.fillRect(22, 5, 6, 3);
      g.fillStyle(0x0f2c1c, 1);
      g.fillRect(4, 22, 36, 4);
    });

    texture("prop_rock", 34, 22, (g) => {
      g.fillStyle(0x0d1520, 1);
      g.fillTriangle(2, 20, 10, 4, 32, 20);
      g.fillRect(8, 14, 22, 8);
      g.fillStyle(0x3c4b61, 1);
      g.fillTriangle(5, 19, 11, 6, 29, 19);
      g.fillRect(10, 14, 17, 5);
      g.fillStyle(0x5f7797, 1);
      g.fillTriangle(11, 9, 14, 7, 17, 12);
      g.fillStyle(0x223044, 1);
      g.fillRect(6, 18, 24, 4);
    });

    texture("prop_mushroom", 20, 18, (g) => {
      g.fillStyle(0x0d1520, 1);
      g.fillRect(7, 7, 6, 11);
      g.fillStyle(0xf4e6d0, 1);
      g.fillRect(8, 8, 4, 9);
      g.fillStyle(0x7a1010, 1);
      g.fillRect(2, 2, 16, 8);
      g.fillTriangle(2, 3, 10, -3, 18, 3);
      g.fillStyle(0xd64545, 1);
      g.fillRect(3, 3, 14, 6);
      g.fillTriangle(3, 3, 10, -1, 17, 3);
      g.fillStyle(0xffe2d0, 1);
      g.fillRect(5, 4, 3, 3);
      g.fillRect(12, 3, 3, 3);
    });

    texture("prop_sign", 30, 36, (g) => {
      g.fillStyle(0x0d1520, 1);
      g.fillRect(13, 14, 4, 22);
      g.fillStyle(0x6b4a2f, 1);
      g.fillRect(14, 16, 2, 20);
      g.fillStyle(0x0d1520, 1);
      g.fillRect(2, 2, 26, 16);
      g.fillStyle(0x8a5a33, 1);
      g.fillRect(4, 4, 22, 12);
      g.fillStyle(0xc9975b, 1);
      g.fillRect(4, 4, 22, 3);
      g.fillStyle(0x2b1d14, 1);
      g.fillRect(8, 9, 12, 2);
      g.fillTriangle(20, 6, 24, 10, 20, 14);
    });

    texture("prop_lantern", 14, 30, (g) => {
      g.fillStyle(0x0d1520, 1);
      g.fillRect(4, 0, 6, 4);
      g.fillRect(2, 4, 10, 20);
      g.fillRect(4, 24, 6, 6);
      g.fillStyle(0x303c4f, 1);
      g.fillRect(4, 2, 6, 3);
      g.fillRect(4, 22, 6, 6);
      g.fillStyle(0x5f7797, 1);
      g.fillRect(3, 6, 2, 14);
      g.fillRect(9, 6, 2, 14);
      g.fillStyle(0xffc266, 1);
      g.fillRect(5, 8, 4, 12);
      g.fillStyle(0xfff3b0, 1);
      g.fillRect(6, 10, 2, 7);
    });

    texture("prop_grass", 20, 14, (g) => {
      g.fillStyle(0x1b4f2e, 1);
      g.fillTriangle(2, 14, 4, 2, 7, 14);
      g.fillTriangle(8, 14, 11, 0, 14, 14);
      g.fillTriangle(14, 14, 17, 4, 19, 14);
      g.fillStyle(0x56b56a, 1);
      g.fillRect(3, 6, 1, 6);
      g.fillRect(10, 4, 1, 8);
      g.fillRect(16, 7, 1, 5);
    });

    /* ---------- background ---------- */
    texture("bg_mountains", 960, 240, (g) => {
      g.fillStyle(0x15203a, 1);
      g.fillPoints(
        [
          { x: 0, y: 240 },
          { x: 0, y: 170 },
          { x: 70, y: 122 },
          { x: 140, y: 176 },
          { x: 230, y: 96 },
          { x: 330, y: 180 },
          { x: 430, y: 120 },
          { x: 540, y: 186 },
          { x: 630, y: 108 },
          { x: 730, y: 174 },
          { x: 820, y: 130 },
          { x: 900, y: 180 },
          { x: 960, y: 146 },
          { x: 960, y: 240 },
        ],
        true
      );
      g.fillStyle(0x3f5175, 1);
      g.fillTriangle(56, 138, 70, 122, 84, 138);
      g.fillTriangle(216, 112, 230, 96, 244, 112);
      g.fillTriangle(616, 124, 630, 108, 644, 124);

      g.fillStyle(0x1b2a49, 1);
      g.fillPoints(
        [
          { x: 0, y: 240 },
          { x: 0, y: 196 },
          { x: 90, y: 152 },
          { x: 180, y: 204 },
          { x: 300, y: 142 },
          { x: 410, y: 202 },
          { x: 520, y: 158 },
          { x: 640, y: 208 },
          { x: 760, y: 150 },
          { x: 870, y: 198 },
          { x: 960, y: 168 },
          { x: 960, y: 240 },
        ],
        true
      );
      g.fillStyle(0x4a5d82, 1);
      g.fillTriangle(74, 166, 90, 152, 106, 166);
      g.fillTriangle(284, 156, 300, 142, 316, 156);
      g.fillTriangle(744, 164, 760, 150, 776, 164);
    });

    texture("bg_trees", 960, 200, (g) => {
      for (let i = 0; i < 18; i++) {
        const x = 18 + i * 55;
        const h = 48 + ((i * 37) % 62);
        const base = 200;
        const apex = base - h;
        g.fillStyle(0x0a211e, 1);
        g.fillRect(x - 3, base - 22, 6, 22);
        for (let j = 0; j < 3; j++) {
          const top = apex + j * 15;
          const half = 14 + j * 7;
          g.fillTriangle(x, top, x - half, top + 28, x + half, top + 28);
        }
        g.fillStyle(0x123a33, 1);
        g.fillTriangle(x, apex, x - 10, apex + 22, x + 8, apex + 22);
      }
      g.fillStyle(0x081b18, 1);
      g.fillRect(0, 194, 960, 6);
    });

    texture("bg_cloud", 160, 54, (g) => {
      g.fillStyle(0x2b3f63, 0.42);
      g.fillCircle(30, 38, 20);
      g.fillCircle(54, 30, 24);
      g.fillCircle(82, 26, 26);
      g.fillCircle(112, 30, 22);
      g.fillCircle(136, 38, 17);
      g.fillRect(24, 34, 116, 12);
      g.fillStyle(0x3d567f, 0.3);
      g.fillCircle(60, 25, 14);
      g.fillCircle(90, 22, 16);
      g.fillCircle(118, 30, 11);
      g.fillStyle(0x8fa9cf, 0.12);
      g.fillCircle(78, 22, 9);
      g.fillCircle(50, 28, 7);
    });

    texture("bg_fog", 320, 96, (g) => {
      for (let i = 0; i < 24; i++) {
        const x = -16 + i * 15;
        const y = 54 + Math.sin(i * 1.7) * 12;
        const r = 18 + (i % 4) * 7;
        g.fillStyle(0xa9c9ea, 0.05);
        g.fillCircle(x, y, r);
        g.fillCircle(x + 320, y, r);
      }
      g.fillStyle(0xa9c9ea, 0.035);
      g.fillRect(-320, 52, 960, 26);
    });

    texture("moon", 96, 96, (g) => {
      for (let r = 48; r > 20; r -= 2) {
        g.fillStyle(0xcfe0ff, 0.015);
        g.fillCircle(48, 48, r);
      }
      g.fillStyle(0xdfe9ff, 1);
      g.fillCircle(48, 48, 20);
      g.fillStyle(0xc5d5ee, 1);
      g.fillCircle(43, 44, 5);
      g.fillCircle(55, 54, 4);
      g.fillCircle(50, 37, 3);
      g.fillStyle(0xf2f7ff, 1);
      g.fillCircle(55, 42, 4);
      g.fillCircle(41, 53, 3);
    });

    texture("glow", 64, 64, (g) => {
      for (let r = 32; r > 0; r -= 2) {
        g.fillStyle(0xffffff, 0.02);
        g.fillCircle(32, 32, r);
      }
    });

    texture("sword", 16, 24, (g) => {
      g.fillStyle(0x9fb6d8, 1);
      g.fillRect(9, 1, 4, 14);
      g.fillStyle(0xeaf3ff, 1);
      g.fillRect(9, 1, 2, 14);
      g.fillStyle(0xf6c945, 1);
      g.fillRect(4, 14, 12, 3);
      g.fillStyle(0x8a5a33, 1);
      g.fillRect(9, 17, 3, 6);
      g.fillStyle(0xf6c945, 1);
      g.fillRect(8, 22, 5, 2);
    });

    /* ---------- fallback pemain ---------- */
    if (!this.textures.exists("player")) {
      texture("player", 128, 128, (g) => {
        g.fillStyle(0x0b1221, 1);
        g.fillRect(44, 28, 40, 52);
        g.fillRect(48, 78, 14, 34);
        g.fillRect(66, 78, 14, 34);
        g.fillStyle(0x3466b5, 1);
        g.fillRect(48, 34, 32, 46);
        g.fillStyle(0xe7b98a, 1);
        g.fillRect(52, 30, 24, 22);
        g.fillStyle(0xf6c945, 1);
        g.fillRect(52, 26, 24, 8);
        g.fillStyle(0xffd166, 1);
        g.fillRect(58, 40, 4, 4);
        g.fillRect(70, 40, 4, 4);
      });
    }
  }
}
