// Konfigurasi tiap level. buildLevel() di Game.js sepenuhnya digerakkan oleh data ini.
export const LEVELS = [
  {
    code: "hutan-01",
    name: "HUTAN TUA",
    theme: {
      skyTop: 0x03070b,
      skyBottom: 0x0a1a14,
      moonTint: 0xd6f2cf,
      mountainTint: 0xa8d8b0,
      treeTint: 0xa0e0b0,
      fogTint: 0xa8e8c0,
      ambientTint: 0x2f9a6a,
    },
    enemyCount: 4,
    coinCount: 6,
    pits: [[760, 880]],
    platforms: [
      [300, 380, 3],
      [620, 300, 3],
      [760, 430, 2],
      [1060, 360, 4],
      [1500, 220, 4],
      [1720, 340, 3],
    ],
    coins: [
      [340, 330],
      [500, 450],
      [660, 260],
      [790, 390],
      [1080, 320],
      [1760, 300],
    ],
    potions: [
      [470, 455],
      [1120, 325],
    ],
    enemies: [
      [660, 300],
      [1000, 500],
      [1360, 500],
      [1740, 340],
    ],
    boss: false,
  },
  {
    code: "hutan-02",
    name: "RAWA BAYANG",
    theme: {
      skyTop: 0x02090c,
      skyBottom: 0x062326,
      moonTint: 0xb8fff0,
      mountainTint: 0x90d8d4,
      treeTint: 0x88e0d4,
      fogTint: 0x98f0e4,
      ambientTint: 0x1f9a8f,
    },
    enemyCount: 6,
    coinCount: 7,
    pits: [
      [600, 720],
      [1320, 1440],
    ],
    platforms: [
      [260, 360, 4],
      [560, 280, 3],
      [820, 400, 3],
      [1100, 320, 4],
      [1420, 260, 3],
      [1680, 380, 3],
    ],
    coins: [
      [300, 310],
      [620, 230],
      [860, 350],
      [1140, 270],
      [1460, 210],
      [1720, 330],
      [1860, 450],
    ],
    potions: [
      [480, 455],
      [1500, 455],
    ],
    enemies: [
      [340, 500],
      [620, 280],
      [980, 500],
      [1260, 500],
      [1500, 260],
      [1820, 500],
    ],
    boss: false,
  },
  {
    code: "hutan-03",
    name: "GUHA RAJA",
    theme: {
      skyTop: 0x05020a,
      skyBottom: 0x180a26,
      moonTint: 0xdcc4ff,
      mountainTint: 0xb8a0d8,
      treeTint: 0xac94d8,
      fogTint: 0xc0a8f0,
      ambientTint: 0x7a3fc0,
    },
    enemyCount: 5,
    coinCount: 6,
    pits: [[820, 940]],
    platforms: [
      [280, 380, 3],
      [620, 300, 3],
      [900, 420, 2],
      [1200, 340, 4],
      [1480, 260, 3],
      [1760, 380, 3],
    ],
    coins: [
      [320, 330],
      [660, 260],
      [940, 370],
      [1260, 290],
      [1520, 210],
      [1800, 330],
    ],
    potions: [
      [460, 455],
      [1080, 455],
      [1600, 455],
    ],
    enemies: [
      [360, 500],
      [700, 300],
      [1100, 500],
      [1400, 500],
      [1780, 380],
    ],
    boss: true,
    bossX: 1860,
  },
];

export function levelIndexFor(code) {
  const i = LEVELS.findIndex((l) => l.code === code);
  return i >= 0 ? i : 0;
}

export function levelByIndex(index) {
  const i = Math.max(0, Math.min(LEVELS.length - 1, index));
  return LEVELS[i];
}

export function nextLevelCode(code) {
  const i = levelIndexFor(code);
  return i < LEVELS.length - 1 ? LEVELS[i + 1].code : null;
}

function normalizeStage(stage) {
  const n = Number(stage);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export function stageIndex(stage) {
  return (normalizeStage(stage) - 1) % LEVELS.length;
}

export function levelByStage(stage) {
  return LEVELS[stageIndex(stage)];
}

export function levelCodeForStage(stage) {
  return levelByStage(stage).code;
}

export function cycleForStage(stage) {
  return Math.floor((normalizeStage(stage) - 1) / LEVELS.length) + 1;
}

export function nextStage(stage) {
  return Math.min(999, normalizeStage(stage) + 1);
}

export function stageForLevelCode(code) {
  return levelIndexFor(code) + 1;
}

const BOSS_THEMES = {
  1: { moonTint: 0x9bff8f, mountainTint: 0x355f3a, treeTint: 0x2c6b3c, fogTint: 0x4fbf6a, ambientTint: 0x1f8f4a, accent: 0x7bed9f, tileTint: 0xffffff },
  2: { moonTint: 0xf2f0d8, mountainTint: 0x62666d, treeTint: 0x4a4e55, fogTint: 0x9aa0a8, ambientTint: 0x555c66, accent: 0xe8e6d9, tileTint: 0xbfc9d8 },
  3: { moonTint: 0x9bd08f, mountainTint: 0x3c4f2c, treeTint: 0x33451f, fogTint: 0x4a7a3a, ambientTint: 0x2f5a1f, accent: 0x6fbf73, tileTint: 0x9fbf7a },
  4: { moonTint: 0x8ff0e0, mountainTint: 0x22605a, treeTint: 0x1c514a, fogTint: 0x2f9a8a, ambientTint: 0x1f7a6a, accent: 0x58d6c7, tileTint: 0x7fe0d4 },
  5: { moonTint: 0xff6b6b, mountainTint: 0x5a1f24, treeTint: 0x42141a, fogTint: 0x8a1a1a, ambientTint: 0x7a0f0f, accent: 0xff3b2f, tileTint: 0xff5a48 },
};

export function themeForStage(stage) {
  const map = levelByStage(stage);
  const kind = ((cycleForStage(stage) - 1) % 5) + 1;
  return { ...(map.theme || {}), ...(BOSS_THEMES[kind] || {}), accent: BOSS_THEMES[kind].accent };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function layoutForStage(stage) {
  const cfg = levelByStage(stage);
  const cycle = cycleForStage(stage);
  const variant = (cycle - 1) % 3;
  const dx = (variant - 1) * 36;
  const dy = ((cycle - 1) % 2) * 18;
  const shift = (list) =>
    list.map(([x, y, ...rest]) => [clamp(x + dx, 60, 1920), clamp(y + dy, 180, 470), ...rest]);
  const shiftGround = (list) =>
    list.map(([a, b]) => [clamp(a + dx, 80, 1880), clamp(b + dx, a + 80, 1920)]);

  return {
    ...cfg,
    pits: shiftGround(cfg.pits),
    platforms: shift(cfg.platforms),
    coins: shift(cfg.coins),
    potions: shift(cfg.potions),
    enemies: shift(cfg.enemies),
  };
}
