const CHARGE_SPEED = [130, 185, 245];
const SIGHT = 520;

export default class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, "enemy");
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 1);
    this.setScale(2.3);
    this.setDepth(12);
    this.body.setSize(26, 38);
    this.body.setOffset(7, 10);
    this.setTint(0x8b5cf6);

    this.isBoss = true;
    this.cycle = Math.max(1, Number(scene.cycle) || 1);
    this.speedScale = Math.min(1.4, 1 + (this.cycle - 1) * 0.08);
    this.maxHp = 24 + (this.cycle - 1) * 8;
    this.hp = this.maxHp;
    this.alive = true;
    this.phase = 1;
    this.invulnUntil = 0;
    this.staggeredUntil = 0;
    this.lastShockAt = 0;
    this.lastHopAt = 0;
    this.dir = -1;
    this.frameA = true;
    this.lastFrameAt = 0;

    this.buildBar();
    this.setVelocityX(-60);
  }

  buildBar() {
    this.bar = this.scene.add.container(this.x, this.y - 118).setDepth(60);
    const bg = this.scene.add
      .rectangle(0, 10, 210, 18, 0x0a0f1c, 0.92)
      .setStrokeStyle(2, 0x9b6cff);
    this.bar.add(bg);
    this.bar.add(
      this.scene.add
        .text(0, -8, "RAJA GELAP", {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "9px",
          color: "#d9b8ff",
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

  update(time) {
    if (!this.alive) return;
    this.bar.setPosition(this.x, this.y - 118);

    if (time - this.lastFrameAt > 190) {
      this.lastFrameAt = time;
      this.frameA = !this.frameA;
      this.setTexture(this.frameA ? "enemy" : "enemy_b");
      this.body.setSize(26, 38);
      this.body.setOffset(7, 10);
    }

    const ratio = this.hp / this.maxHp;
    const nextPhase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    if (nextPhase !== this.phase) {
      this.phase = nextPhase;
      this.setTint(nextPhase === 2 ? 0xff7ad9 : 0xff4d4d);
      this.scene.hud.flash(nextPhase === 2 ? "RAJA MENGAMUK!" : "RAJA MENYERANG TANPA HENTI!");
      this.scene.cameras.main.shake(320, 0.009);
      this.scene.spawnBurst(this.x, this.y - 60, 0xff5f7e, 18);
    }

    if (time < this.staggeredUntil) {
      this.setVelocityX(0);
      this.setAngle(Math.sin(time / 45) * 5);
      return;
    }
    this.setAngle(0);

    const target = this.scene.nearestPlayer(this.x, this.y);
    if (!target) return;
    const dx = target.x - this.x;
    this.dir = dx >= 0 ? 1 : -1;
    this.setFlipX(this.dir < 0);

    const onFloor = this.body.blocked.down || this.body.touching.down;
    if (Math.abs(dx) < SIGHT) {
      this.setVelocityX(this.dir * this.phaseSpeed);
      if (onFloor && Math.abs(dx) < 170 && time > this.lastHopAt && this.phase >= 2) {
        this.setVelocityY(-560);
        this.lastHopAt = time + 1500 - this.phase * 220;
      }
      const shockEvery = [0, 4200, 2900, 1900][this.phase];
      if (onFloor && time > this.lastShockAt && Math.abs(dx) < 420) {
        this.lastShockAt = time + shockEvery;
        this.scene.spawnShockwave(this, this.dir);
      }
    } else {
      this.setVelocityX(this.dir * 80);
    }
  }

  hurt(amount = 1, source = "slash") {
    if (!this.alive || this.scene.time.now < this.invulnUntil) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnUntil = this.scene.time.now + (source === "parry" ? 120 : 160);
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => {
      if (this.active && this.alive) this.clearTint();
    });
    this.syncBar();
    this.scene.popText(this.x, this.y - 96, `-${amount}`, "#ff8fa3");
    if (this.hp <= 0) {
      this.die();
      return true;
    }
    return false;
  }

  stagger(ms = 700) {
    this.staggeredUntil = this.scene.time.now + ms;
    this.setVelocityX(0);
  }

  die() {
    if (!this.alive) return;
    this.alive = false;
    this.body.enable = false;
    this.setVelocity(0, 0);
    this.scene.spawnBurst(this.x, this.y - 60, 0xf6c945, 30);
    this.scene.cameras.main.shake(420, 0.012);
    this.scene.hud.flash("RAJA GELAP TUMBANG!");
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
