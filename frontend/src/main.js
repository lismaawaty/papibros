import Phaser from "phaser";
import BootScene from "./scenes/Boot.js";
import MenuScene from "./scenes/Menu.js";
import GameScene from "./scenes/Game.js";
import ResultScene from "./scenes/Result.js";

async function boot() {
  // Canvas text tidak memicu pemuatan webfont, jadi tunggu eksplisit agar
  // semua label Phaser digambar dengan font piksel yang benar sejak frame awal.
  if (document.fonts && document.fonts.load) {
    const fonts = Promise.allSettled([
      document.fonts.load('16px "Press Start 2P"'),
      document.fonts.load('16px "VT323"'),
    ]);
    const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
    await Promise.race([fonts, timeout]);
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    width: 960,
    height: 540,
    parent: "game",
    backgroundColor: "#0b1221",
    physics: {
      default: "arcade",
      arcade: { gravity: { y: 1400 }, debug: false },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    scene: [BootScene, MenuScene, GameScene, ResultScene],
  });

  // Berguna untuk debug/otomatisasi tanpa mengubah alur permainan.
  window.game = game;
}

boot();
