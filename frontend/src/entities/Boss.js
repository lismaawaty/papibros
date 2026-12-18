const CHARGE_SPEED = [130, 185, 245];
const SIGHT = 520;

const BOSS_INFO = {
  1: { name: "RAJA GOBLIN GRAK", tint: 0x8b5cf6, scale: 1.35 },
  2: { name: "RAJA TULANG", tint: 0xe8e6d9, scale: 1.35 },
  3: { name: "RAJA ZOMBIE", tint: 0x6fbf73, scale: 1.4 },
  4: { name: "RAJA SLIME", tint: 0x58d6c7, scale: 1.3 },
  5: { name: "NAGA MERAH", tint: 0xff4d4d, scale: 1.6 },
};

const BOSS_TEXTURE = {
  1: "boss_goblin",
  2: "boss_skeleton",
  3: "boss_zombie",
  4: "boss_slime",
  5: "boss_naga",
};

// Baris kaki asli tiap PNG (bbox alpha), supaya sprite tidak terbenam.
const FOOT_LINE = {
  boss_goblin: 123,
  boss_skeleton: 127,
  boss_zombie: 126,
  boss_slime: 124,
  boss_naga: 126,
};

export default class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    const cycle = Math.max(1, Number(scene.cycle) || 1);
    const kind = ((cycle - 1) % 5) + 1;
    const info = BOSS_INFO[kind];
    const texture = BOSS_TEXTURE[kind] || "enemy";
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.kind = kind;
    this.customTexture = texture !== "enemy";
    this.footLine = FOOT_LINE[texture] || 126;

    this.setOrigin(0.5, this.customTexture ? this.footLine / 128 : 1);
    this.setScale(this.customTexture ? info.scale : 2.3);
    this.setDepth(12);
    if (this.customTexture) {
      this.body.setSize(60, this.footLine - 24);
      this.body.setOffset(34, 24);
    } else {
      this.body.setSize(26, 38);
      this.body.setOffset(7, 10);
    }
    this.barOffset = (this.customTexture ? this.footLine : 64) * this.scaleY + 20;
    this.baseTint = info.tint;
    this.currentTint = info.tint;
    this.setTint(info.tint);
    this.animKey = "";
    this.actionUntil = 0;

    this.isBoss = true;
    this.bossName = info.name;
    this.cycle = cycle;
    this.speedScale = Math.min(1.4, 1 + (cycle - 1) * 0.08);
    this.maxHp = 24 + (cycle - 1) * 8;
    this.hp = this.maxHp;
    this.alive = true;
    this.phase = 1;
    this.invulnUntil = 0;
    this.staggeredUntil = 0;
    this.lastShockAt = 0;
    this.lastHopAt = 0;
    this.lastShotAt = 0;
    this.lastHealAt = 0;
    this.lastBreathAt = 0;
    this.nextTurnAt = 0;
    this.weakGlow = null;
    this.dir = -1;
    this.frameA = true;
    this.lastFrameAt = 0;

    this.buildBar();
    if (this.kind === 5) {
      this.weakGlow = scene.add
        .image(this.x - this.dir * 30 * info.scale, this.y - 86 * info.scale, "glow")
        .setTint(0xffd166)
        .setScale(0.8)
        .setAlpha(0.5)
        .setDepth(11);
    }
    this.playAnim("idle", true);
    this.setVelocityX(-60);
  }

  playAnim(action, force = false) {
    const key = `${BOSS_TEXTURE[this.kind] || "enemy"}_${action}`;
    if (this.animKey === key && !force) return;
    if (!this.scene.anims.exists(key)) return;
    this.animKey = key;
    this.play(key, true);
  }

  restoreTint() {
    if (!this.active || !this.alive) return;
    this.setTint(this.currentTint);
  }

  weakPoint() {
    return {
      x: this.x - this.dir * 30 * this.scaleX,
      y: this.y - 86 * this.scaleY,
    };
  }

  buildBar() {
    this.bar = this.scene.add.container(this.x, this.y - this.barOffset).setDepth(60);
    const bg = this.scene.add
      .rectangle(0, 10, 210, 18, 0x0a0f1c, 0.92)
      .setStrokeStyle(2, this.kind === 5 ? 0xff6b6b : 0x9b6cff);
    this.bar.add(bg);
    this.bar.add(
      this.scene.add
        .text(0, -8, this.bossName, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: this.kind === 5 ? "8px" : "9px",
          color: this.kind === 5 ? "#ffb3b3" : "#d9b8ff",
          stroke: "#0a0616",
          strokeThickness: 4,
        })
        .setOrigin(0.5)
    );
    this.hearts = [];
    for (let i = 0; i < 12; i++) {
      this.hearts.push(
        this.scene.add
          .image(-96 + i * 17.5, 10, "heart")
          .setScale(0.78)
      );
    }
    this.bar.add(this.hearts);
    this.syncBar();
  }

  syncBar() {
    const filled = Math.ceil((this.hp / this.maxHp) * this.hearts.length);
    this.hearts.forEach((h, i) => {
      h.setTint(i < filled ? 0xff5f7e : 0x2b2038);
      h.setAlpha(i < filled ? 1 : 0.65);
    });
  }

  get phaseSpeed() {
    return CHARGE_SPEED[this.phase - 1] * this.speedScale;
  }

  // Mengamuk: skill makin cepat tiap fase (1 → 2 → 3).
  get skillScale() {
    return 1 + (this.phase - 1) * 0.28;
  }

  update(time) {
    if (!this.alive || this.netControlled) return;
    const worldW = this.scene.worldWidth || 2000;
    if (this.x < 40 || this.x > worldW - 40 || this.y > this.scene.scale.height + 80) {
      if (typeof this.scene.recoverBoss === "function") this.scene.recoverBoss(this);
      return;
    }
    this.bar.setPosition(this.x, this.y - this.barOffset);

    if (time >= this.actionUntil) {
      this.playAnim(Math.abs(this.body.velocity.x) > 10 ? "move" : "idle");
    }

    const ratio = this.hp / this.maxHp;
    const nextPhase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    if (nextPhase !== this.phase) {
      this.phase = nextPhase;
      this.currentTint = nextPhase === 2 ? 0xff7ad9 : nextPhase === 3 ? 0xff4d4d : this.baseTint;
      this.setTint(this.currentTint);
      this.scene.hud.flash(nextPhase === 2 ? "RAJA MENGAMUK!" : "RAJA MENYERANG TANPA HENTI!");
      this.scene.cameras.main.shake(320, 0.009);
      this.scene.spawnBurst(this.x, this.y - 60, 0xff5f7e, 18);
    }

    // Raja zombie menyembuhkan 1 bar (1/12 HP); makin mengamuk makin cepat.
    if (this.kind === 3 && time > this.lastHealAt) {
      this.lastHealAt = time + [4000, 3000, 2200][this.phase - 1];
      if (this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp / 12);
        this.syncBar();
        this.playAnim("special", true);
        this.actionUntil = time + 420;
        this.scene.popText(this.x, this.y - 96, "+1 BAR", "#7bed9f");
      }
    }

    if (time < this.staggeredUntil) {
      this.setVelocityX(0);
      this.setAngle(Math.sin(time / 45) * 5);
      return;
    }
    this.setAngle(0);

    let target = this.scene.nearestPlayer(this.x, this.y);
    // Jangan mengejar pemain yang sudah tumbang sampai keluar layar.
    if (target && target.isDead) {
      const living = (this.scene.players || []).find((p) => p && !p.isDead && p.active);
      if (living) {
        target = living;
      } else if (this.scene.remotePlayers) {
        for (const entry of this.scene.remotePlayers.values()) {
          if (entry && entry.sprite && entry.sprite.active && entry.alive !== false) {
            target = entry.sprite;
            break;
          }
        }
      }
    }
    if (!target) return;
    const dx = target.x - this.x;
    if (this.kind === 5) {
      // Nagaadaptif: memutar badan pelan supaya pemain bisa menyelinap ke belakang leher.
      if (time > this.nextTurnAt && this.dir !== (dx >= 0 ? 1 : -1)) {
        this.dir = dx >= 0 ? 1 : -1;
        this.nextTurnAt = time + 520;
      }
      if (this.weakGlow) {
        const wp = this.weakPoint();
        this.weakGlow.setPosition(wp.x, wp.y);
        this.weakGlow.setAlpha(0.42 + Math.sin(time / 180) * 0.12);
      }
    } else {
      this.dir = dx >= 0 ? 1 : -1;
    }
    this.setFlipX(this.dir < 0);

    const onFloor = this.body.blocked.down || this.body.touching.down;
    if (Math.abs(dx) < SIGHT) {
      const speed =
        this.kind === 5
          ? this.phaseSpeed * (Math.abs(dx) > 360 ? 1.35 : 0.85)
          : this.phaseSpeed;
      this.setVelocityX(this.dir * speed);
      if (onFloor && Math.abs(dx) < 170 && time > this.lastHopAt && this.phase >= 2) {
        this.setVelocityY(-560);
        this.lastHopAt = time + 1500 - this.phase * 220;
      }

      // Raja tulang menyerang dengan pedang, bukan panah.
      if (this.kind === 2 && onFloor && time > this.lastShotAt && Math.abs(dx) < 190) {
        this.lastShotAt = time + 1550 / this.skillScale;
        this.playAnim("attack", true);
        this.actionUntil = time + 430;
        this.scene.spawnSwordSlash(this, this.dir);
        this.setTintFill(0xffffff);
        this.scene.time.delayedCall(90, () => this.restoreTint());
      }

      // Naga merah adaptif: menunda semburan kalau pemain sedang dodge.
      if (this.kind === 5 && onFloor) {
        const dodging = this.scene.players.some((p) => time < (p.dodgingUntil || 0));
        if (dodging && time > this.lastBreathAt - 500) {
          this.lastBreathAt = time + 500;
        }
        if (time > this.lastBreathAt && Math.abs(dx) < 620) {
          this.lastBreathAt = time + (Math.abs(dx) > 300 ? 2600 : 3400) / this.skillScale;
          this.playAnim("special", true);
          this.actionUntil = time + 620;
          this.scene.hud.flash("NAGA MENYEMBUR — DODGE!", 900);
          this.scene.spawnProjectile({
            x: this.x + this.dir * 40,
            y: this.y - 56,
            vx: this.dir * 360,
            vy: 0,
            color: 0xff4d1a,
            w: 30,
            h: 20,
            lethal: true,
            source: this,
            duration: 2200,
          });
        }
      }

      const shockEvery = [0, 4200, 2900, 1900][this.phase];
      if (onFloor && time > this.lastShockAt && Math.abs(dx) < 420 && this.kind !== 5) {
        this.lastShockAt = time + shockEvery / this.skillScale;
        this.scene.spawnShockwave(this, this.dir);
      }
    } else {
      this.setVelocityX(this.dir * 80);
    }
  }

  hurt(amount = 1, source = "slash") {
    if (!this.alive || this.scene.time.now < this.invulnUntil) return false;
    if (this.kind === 5 && source !== "weak") {
      this.scene.popText(this.x, this.y - 96, "KEBAL!", "#ffb3b3");
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.invulnUntil = this.scene.time.now + (source === "parry" ? 120 : 160);
    this.playAnim("hurt", true);
    this.actionUntil = this.scene.time.now + 240;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.restoreTint());
    this.syncBar();
    this.scene.popText(this.x, this.y - 96, `-${amount}`, "#ff8fa3");

    // Raja slime memanggil minion setiap kali terkena serangan.
    if (this.kind === 4 && this.hp > 0) {
      const n = 1 + (this.phase >= 2 ? 1 : 0) + (this.phase >= 3 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        if (typeof this.scene.summonMinion === "function") {
          this.scene.summonMinion(this.x + side * (60 + i * 30), 4);
        }
      }
      this.scene.popText(this.x, this.y - 120, "SUMMON!", "#58d6c7");
    }

    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  stagger(ms = 700) {
    this.staggeredUntil = this.scene.time.now + ms;
    this.setVelocityX(0);
    this.playAnim("hurt", true);
    this.actionUntil = this.scene.time.now + ms;
  }

  die() {
    if (!this.alive) return;
    this.alive = false;
    this.body.enable = false;
    this.setVelocity(0, 0);
    if (this.weakGlow) {
      this.weakGlow.destroy();
      this.weakGlow = null;
    }
    this.scene.spawnBurst(this.x, this.y - 60, 0xf6c945, 30);
    this.scene.cameras.main.shake(420, 0.012);
    this.scene.hud.flash(`${this.bossName} TUMBANG!`);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 1.4,
      scaleY: 0.4,
      angle: 90,
      duration: 520,
      ease: "Quad.easeIn",
      onComplete: () => this.destroy(),
    });
    this.scene.tweens.add({
      targets: this.bar,
      alpha: 0,
      y: this.bar.y - 40,
      duration: 420,
      onComplete: () => this.bar.destroy(),
    });
    this.scene.onBossDefeated(this);
  }
}
