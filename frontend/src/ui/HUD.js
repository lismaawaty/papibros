const PANEL = 0x0b1424;
const PANEL_EDGE = 0x2b3d5c;
const GOLD = "#f6c945";
const MUTED = "#7f95b8";
const WHITE = "#f4f8ff";
const GREEN = "#5ee08a";
const RED = "#ff6b6b";

export default class HUD {
  constructor(scene) {
    this.scene = scene;
    this.cache = {};
    this.hearts = [];
    this.maxLivesShown = 0;
    this.dialogueOpen = false;
    this.flashQueue = [];
    this.flashActive = false;
    this.flashTween = null;

    this.buildStatusPanel();
    this.buildCoinPanel();
    this.buildTimerPanel();
    this.buildQuestPanel();
    this.buildPotionPanel();
    this.buildActionButtons();
    if (scene.multiplayer) this.buildSecondPanel();
    this.buildDialogue();
    this.buildFlash();
  }

  panel(x, y, w, h, fill = PANEL, alpha = 0.88, edge = PANEL_EDGE) {
    return this.scene.add
      .rectangle(x, y, w, h, fill, alpha)
      .setOrigin(0, 0)
      .setStrokeStyle(2, edge)
      .setScrollFactor(0)
      .setDepth(100);
  }

  cornerAccents(x, y, w, h) {
    const g = this.scene.add.graphics().setScrollFactor(0).setDepth(102);
    g.fillStyle(0xf6c945, 0.8);
    const s = 6;
    g.fillRect(x, y, s, 2);
    g.fillRect(x, y, 2, s);
    g.fillRect(x + w - s, y, s, 2);
    g.fillRect(x + w - 2, y, 2, s);
    g.fillRect(x, y + h - 2, s, 2);
    g.fillRect(x, y + h - s, 2, s);
    g.fillRect(x + w - s, y + h - 2, s, 2);
    g.fillRect(x + w - 2, y + h - s, 2, s);
    return g;
  }

  buildStatusPanel() {
    this.panel(12, 10, 322, 84);
    this.cornerAccents(12, 10, 322, 84);

    this.scene.add
      .rectangle(22, 18, 60, 60, 0x101c30)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0x3d5478)
      .setScrollFactor(0)
      .setDepth(101);

    this.scene.add
      .image(52, 48, "player")
      .setOrigin(0.5)
      .setScale(0.4)
      .setScrollFactor(0)
      .setDepth(102);

    this.levelText = this.scene.add
      .text(92, 19, "LV 1", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "9px",
        color: GOLD,
      })
      .setScrollFactor(0)
      .setDepth(102);

    this.stageText = this.scene.add
      .text(220, 20, "", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#6f83b3",
      })
      .setScrollFactor(0)
      .setDepth(102);

    this.hpText = this.scene.add
      .text(320, 45, "5/5", {
        fontFamily: "VT323, monospace",
        fontSize: "17px",
        color: MUTED,
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(102);

    this.scene.add
      .text(92, 57, "XP", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: MUTED,
      })
      .setScrollFactor(0)
      .setDepth(102);

    this.scene.add
      .rectangle(118, 66, 202, 8, 0x1a2740)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x35496b)
      .setScrollFactor(0)
      .setDepth(101);

    this.xpFill = this.scene.add
      .rectangle(119, 66, 200, 6, 0x49d17d)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(102);

    this.buildHearts(5);
  }

  buildHearts(maxLives) {
    this.hearts.forEach((h) => h.destroy());
    this.hearts = [];
    this.maxLivesShown = maxLives;
    const count = Math.min(maxLives, 8);
    const gap = 15;
    for (let i = 0; i < count; i++) {
      const heart = this.scene.add
        .image(92 + i * gap, 45, "heart")
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(102);
      this.hearts.push(heart);
    }
  }

  buildCoinPanel() {
    this.panel(346, 10, 168, 48);
    this.scene.add
      .text(360, 17, "KOIN", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: MUTED,
      })
      .setScrollFactor(0)
      .setDepth(102);
    this.coinIcon = this.scene.add
      .image(366, 40, "coin")
      .setOrigin(0.5)
      .setScale(0.8)
      .setScrollFactor(0)
      .setDepth(102);
    this.coinText = this.scene.add
      .text(384, 39, "0", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "13px",
        color: GOLD,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(102);
  }

  buildTimerPanel() {
    this.panel(526, 10, 104, 48);
    this.scene.add
      .text(540, 17, "WAKTU", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: MUTED,
      })
      .setScrollFactor(0)
      .setDepth(102);
    this.timerText = this.scene.add
      .text(540, 37, "0.0s", {
        fontFamily: "VT323, monospace",
        fontSize: "20px",
        color: WHITE,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(102);
  }

  buildQuestPanel() {
    this.panel(642, 10, 306, 84);
    this.cornerAccents(642, 10, 306, 84);
    this.scene.add
      .text(658, 18, "QUEST", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        color: GOLD,
      })
      .setScrollFactor(0)
      .setDepth(102);
    this.questCoins = this.scene.add
      .text(658, 35, "Koin 0/5", {
        fontFamily: "VT323, monospace",
        fontSize: "18px",
        color: WHITE,
      })
      .setScrollFactor(0)
      .setDepth(102);
    this.questEnemy = this.scene.add
      .text(658, 53, "Musuh 0/1", {
        fontFamily: "VT323, monospace",
        fontSize: "18px",
        color: WHITE,
      })
      .setScrollFactor(0)
      .setDepth(102);
    this.scene.add
      .rectangle(658, 76, 274, 7, 0x1a2740)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0x35496b)
      .setScrollFactor(0)
      .setDepth(101);
    // Lebar awal harus > 0: Rectangle memakai scale untuk setDisplaySize,
    // dan pembagi nol membuat isi bar tak pernah tampil.
    this.questFill = this.scene.add
      .rectangle(659, 76, 274, 5, 0xf6c945)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(102);
    this.questFill.setDisplaySize(0.5, 5);
  }

  buildPotionPanel() {
    this.potionPanel = this.scene.add
      .rectangle(794, 100, 154, 34, PANEL, 0.9)
      .setOrigin(0, 0)
      .setStrokeStyle(2, PANEL_EDGE)
      .setScrollFactor(0)
      .setDepth(100);
    this.potionIcon = this.scene.add
      .image(812, 117, "potion")
      .setOrigin(0.5)
      .setScale(0.8)
      .setScrollFactor(0)
      .setDepth(102);
    this.potionText = this.scene.add
      .text(828, 108, "x0", {
        fontFamily: "VT323, monospace",
        fontSize: "20px",
        color: MUTED,
      })
      .setScrollFactor(0)
      .setDepth(102);
    this.potionKeycap = this.scene.add
      .rectangle(926, 117, 18, 18, 0x16243a, 1)
      .setStrokeStyle(1, 0x3d5478)
      .setScrollFactor(0)
      .setDepth(101);
    this.potionKey = this.scene.add
      .text(926, 117, "E", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        color: GOLD,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(102);
    this.potionPanel.setAlpha(0.6);
    this.potionKeycap.setAlpha(0.4);
    this.potionKey.setAlpha(0.25);
  }

  setStage(code) {
    if (this.stageText && this.stageText.text !== code) this.stageText.setText(code.toUpperCase());
  }

  actionButton(x, y, w, icon, label, keyText, color, cb) {
    const b = this.scene.add
      .rectangle(x, y, w, 40, 0x0b1424, 0.92)
      .setOrigin(0, 0)
      .setStrokeStyle(2, color)
      .setScrollFactor(0)
      .setDepth(205)
      .setInteractive({ useHandCursor: true });
    this.scene.add
      .image(x + 17, y + 19, icon)
      .setScale(icon === "sword" ? 0.9 : 0.75)
      .setScrollFactor(0)
      .setDepth(206);
    this.scene.add
      .text(x + 34, y + 19, `${label}  ${keyText}`, {
        fontFamily: "VT323, monospace",
        fontSize: "18px",
        color: WHITE,
      })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(206);
    b.on("pointerover", () => b.setFillStyle(0x182941, 0.96));
    b.on("pointerout", () => b.setFillStyle(0x0b1424, 0.92));
    b.on("pointerdown", cb);
    return b;
  }

  buildActionButtons() {
    const y = 494;
    const ws = 120;
    const p1 = [586, 706, 826];
    this.actionButton(p1[0], y, ws, "sword", "SERANG", "KLIK", 0xf6c945, () => this.scene.attack(0));
    this.actionButton(p1[1], y, ws, "glow", "DODGE", "SPASI", 0x8be9fd, () => this.scene.dodge(0));
    this.actionButton(p1[2], y, ws, "heart", "PARRY", "KANAN", 0xff8fa3, () => this.scene.parry(0));
    if (this.scene.multiplayer) {
      const p2 = [14, 134, 254];
      this.actionButton(p2[0], y, ws, "sword", "SERANG", "M", 0x8fd8ff, () => this.scene.attack(1));
      this.actionButton(p2[1], y, ws, "glow", "DODGE", "I", 0x8be9fd, () => this.scene.dodge(1));
      this.actionButton(p2[2], y, ws, "heart", "PARRY", "O", 0xff8fa3, () => this.scene.parry(1));
    }
  }

  buildSecondPanel() {
    this.panel(12, 100, 200, 52, 0x0b1a2b, 0.92, 0x4d9fd1);
    this.scene.add
      .text(22, 108, "P2", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        color: "#8fd8ff",
      })
      .setScrollFactor(0)
      .setDepth(102);
    this.secondHearts = [];
    for (let i = 0; i < 8; i++) {
      this.secondHearts.push(
        this.scene.add
          .image(54 + i * 14, 130, "heart")
          .setScale(0.72)
          .setScrollFactor(0)
          .setDepth(102)
      );
    }
    this.secondLivesText = this.scene.add
      .text(204, 112, "5/5", {
        fontFamily: "VT323, monospace",
        fontSize: "16px",
        color: WHITE,
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(102);
    this.secondPotionText = this.scene.add
      .text(204, 136, "x0", {
        fontFamily: "VT323, monospace",
        fontSize: "16px",
        color: MUTED,
      })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(102);
  }

  buildDialogue() {
    this.dialogueBox = this.scene.add
      .container(480, 460)
      .setScrollFactor(0)
      .setDepth(200)
      .setAlpha(0);
    const bg = this.scene.add
      .rectangle(0, 0, 720, 88, 0x081120, 0.95)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0x3d5478);
    const accent = this.scene.add
      .rectangle(-360, -44, 720, 2, 0xf6c945, 0.8)
      .setOrigin(0, 0.5);
    const frame = this.scene.add
      .rectangle(-326, -2, 52, 60, 0x101c30, 1)
      .setStrokeStyle(2, 0x3d5478);
    const portrait = this.scene.add.image(-326, -1, "npc").setScale(0.92);
    this.dialogueName = this.scene.add
      .text(-288, -32, "ELDER ROWAN", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        color: GOLD,
      })
      .setOrigin(0, 0.5);
    this.dialogueBody = this.scene.add
      .text(-288, -14, "", {
        fontFamily: "VT323, monospace",
        fontSize: "18px",
        color: WHITE,
        lineSpacing: 1,
        wordWrap: { width: 630 },
      })
      .setOrigin(0, 0);
    this.dialogueBox.add([bg, accent, frame, portrait, this.dialogueName, this.dialogueBody]);
  }

  buildFlash() {
    this.flashBox = this.scene.add
      .container(480, 118)
      .setScrollFactor(0)
      .setDepth(210)
      .setAlpha(0);
    const bg = this.scene.add
      .rectangle(0, 0, 420, 36, 0x081120, 0.94)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xc9a227);
    const bar = this.scene.add.rectangle(-206, 0, 4, 24, 0xf6c945, 0.9).setOrigin(0.5);
    this.flashText = this.scene.add
      .text(0, 1, "", {
        fontFamily: "VT323, monospace",
        fontSize: "19px",
        color: GOLD,
      })
      .setOrigin(0.5);
    this.flashBox.add([bg, bar, this.flashText]);
  }

  update(elapsedMs, coins, lives, maxLives, level, xp, xpNext, potions, quest, second = null) {
    if (maxLives !== this.cache.maxLives) {
      this.cache.maxLives = maxLives;
      this.buildHearts(maxLives);
    }

    const deciseconds = Math.floor(elapsedMs / 100);
    if (deciseconds !== this.cache.deciseconds) {
      this.cache.deciseconds = deciseconds;
      this.timerText.setText(`${(elapsedMs / 1000).toFixed(1)}s`);
    }

    if (coins !== this.cache.coins) {
      this.cache.coins = coins;
      this.coinText.setText(String(coins));
      this.pulseCoins();
    }

    if (lives !== this.cache.lives || maxLives !== this.cache.livesMax) {
      this.cache.lives = lives;
      this.cache.livesMax = maxLives;
      const filled = Math.max(0, Math.min(lives, this.hearts.length));
      this.hearts.forEach((h, i) => {
        h.setTint(i < filled ? 0xffffff : 0x2b3345);
        h.setAlpha(i < filled ? 1 : 0.85);
      });
      this.hpText.setText(`${lives}/${maxLives}`);
      this.hpText.setColor(lives <= 1 ? RED : MUTED);
      if (lives <= 1) {
        this.scene.tweens.add({
          targets: this.hearts,
          alpha: 0.35,
          duration: 180,
          yoyo: true,
          repeat: 2,
          onComplete: () => {
            this.hearts.forEach((h, i) => h.setAlpha(i < filled ? 1 : 0.85));
          },
        });
      }
    }

    if (level !== this.cache.level) {
      this.cache.level = level;
      this.levelText.setText(`LV ${level}`);
    }

    const ratio = xpNext ? Math.min(1, xp / xpNext) : 0;
    if (Math.abs(ratio - (this.cache.xpRatio ?? -1)) > 0.004) {
      this.cache.xpRatio = ratio;
      this.xpFill.setDisplaySize(Math.max(1, 200 * ratio), 6);
    }

    if (potions !== this.cache.potions) {
      this.cache.potions = potions;
      this.potionText.setText(`x${potions}`);
      this.potionPanel.setAlpha(potions > 0 ? 0.95 : 0.6);
      this.potionKeycap.setAlpha(potions > 0 ? 1 : 0.4);
      this.potionKey.setAlpha(potions > 0 ? 1 : 0.25);
      this.potionText.setColor(potions > 0 ? GREEN : MUTED);
    }

    if (quest) {
      const coinLabel = `Koin ${quest.coins}/${quest.targetCoins}`;
      const enemyLabel = `Musuh ${quest.enemyKills ?? (quest.enemy ? 1 : 0)}/${quest.targetEnemies ?? 1}`;
      if (coinLabel !== this.cache.questCoinLabel) {
        this.cache.questCoinLabel = coinLabel;
        this.questCoins.setText(coinLabel);
      }
      if (enemyLabel !== this.cache.questEnemyLabel) {
        this.cache.questEnemyLabel = enemyLabel;
        this.questEnemy.setText(enemyLabel);
      }
      if (quest.done !== this.cache.questDone) {
        this.cache.questDone = quest.done;
        if (quest.done) {
          this.questCoins.setText("Quest selesai!").setColor(GREEN);
          this.questEnemy.setText("+100 XP").setColor(GREEN);
          this.questFill.setFillStyle(0x49d17d);
        } else {
          this.questCoins.setColor(WHITE);
          this.questEnemy.setColor(WHITE);
        }
      }
      const qRatio = quest.done
        ? 1
        : Math.min(
            quest.coins / quest.targetCoins,
            (quest.enemyKills ?? 0) / (quest.targetEnemies ?? 1)
          );
      if (Math.abs(qRatio - (this.cache.qRatio ?? -1)) > 0.004) {
        this.cache.qRatio = qRatio;
        this.questFill.setDisplaySize(Math.max(0.5, 274 * qRatio), 5);
      }
    }

    if (second) {
      if (second.lives !== this.cache.secondLives || second.maxLives !== this.cache.secondMax) {
        this.cache.secondLives = second.lives;
        this.cache.secondMax = second.maxLives;
        const filled = Math.max(0, Math.min(second.lives, this.secondHearts.length));
        this.secondHearts.forEach((h, i) => {
          h.setTint(i < filled ? 0xffffff : 0x2b3345);
          h.setAlpha(i < filled ? 1 : 0.8);
        });
        this.secondLivesText.setText(`${second.lives}/${second.maxLives}`);
        this.secondLivesText.setColor(second.lives <= 1 ? RED : WHITE);
      }
      if (second.potions !== this.cache.secondPotions) {
        this.cache.secondPotions = second.potions;
        this.secondPotionText.setText(`x${second.potions}`);
        this.secondPotionText.setColor(second.potions > 0 ? GREEN : MUTED);
      }
    }
  }

  pulseCoins() {
    this.scene.tweens.add({
      targets: this.coinIcon,
      scale: 1.18,
      duration: 90,
      yoyo: true,
      ease: "Quad.easeOut",
    });
    this.coinText.setColor("#fff3b0");
    this.scene.time.delayedCall(140, () => {
      if (this.coinText.active) this.coinText.setColor(GOLD);
    });
  }

  flash(message, duration = 1100) {
    this.flashQueue.push({ message, duration });
    if (!this.flashActive) this.nextFlash();
  }

  nextFlash() {
    const item = this.flashQueue.shift();
    if (!item) {
      this.flashActive = false;
      return;
    }
    this.flashActive = true;
    this.flashText.setText(item.message);
    this.flashBox.setAlpha(1).setY(118);
    if (this.flashTween) this.flashTween.remove();
    this.flashTween = this.scene.tweens.add({
      targets: this.flashBox,
      y: 106,
      alpha: 0,
      duration: 320,
      delay: item.duration,
      ease: "Quad.easeIn",
      onComplete: () => {
        this.flashTween = null;
        this.nextFlash();
      },
    });
  }

  showDialogue(speaker, message) {
    if (this.dialogueName.text !== speaker) this.dialogueName.setText(speaker);
    if (this.dialogueBody.text !== message) this.dialogueBody.setText(message);
    if (!this.dialogueOpen) {
      this.dialogueOpen = true;
      this.scene.tweens.add({
        targets: this.dialogueBox,
        alpha: 1,
        y: 455,
        duration: 160,
        ease: "Quad.easeOut",
      });
    }
  }

  hideDialogue() {
    if (!this.dialogueOpen) return;
    this.dialogueOpen = false;
    this.scene.tweens.add({
      targets: this.dialogueBox,
      alpha: 0,
      y: 462,
      duration: 130,
      ease: "Quad.easeIn",
    });
  }
}
