// Konfigurasi tiap level. buildLevel() di Game.js sepenuhnya digerakkan oleh data ini.
export const LEVELS = [
  {
    code: "hutan-01",
    name: "HUTAN TUA",
    theme: {
      skyTop: 0x0a1420,
      skyBottom: 0x1c3a32,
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
      skyTop: 0x06141c,
      skyBottom: 0x123c42,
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
      skyTop: 0x080512,
      skyBottom: 0x2a1440,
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
