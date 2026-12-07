import Phaser from "phaser";

const ACCEL = 2000;
const MAX_SPEED = 265;
const FRICTION = 1900;
const AIR_CONTROL = 0.72;
const JUMP_VELOCITY = -610;
const DOUBLE_JUMP_VELOCITY = -540;
const WALL_JUMP_X = 350;
const WALL_JUMP_Y = -560;
const COYOTE_MS = 110;
const JUMP_BUFFER_MS = 130;
const MAX_FALL = 760;
const DASH_SPEED = 580;
const DASH_MS = 150;
const DASH_COOLDOWN = 520;
const BASE_SCALE = 0.5;

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, "player");
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Origin tepat di telapak kaki (bbox hero berakhir di y=122 dari 128).
    this.setOrigin(0.5, 0.953125);
    this.setScale(BASE_SCALE);
    this.setDepth(10);
    this.body.setSize(44, 92);
    this.body.setOffset(42, 30);
    this.setCollideWorldBounds(false);

    this.jumpsLeft = 2;
    this.maxJumps = 2;
    this.lastGroundedAt = 0;
    this.jumpPressedAt = -99999;
    this.jumpCutDone = true;
    this.isDead = false;
    this.level = 1;
    this.xp = 0;
    this.xpNext = 100;
    this.maxLives = 5;
    this.lives = 5;
    this.invulnUntil = 0;
    this.controlLockUntil = 0;
    this.lastDustAt = 0;
    this.lastGhostAt = 0;
    this.potions = 0;

    this.attackReadyAt = 0;
    this.attackingUntil = 0;
    this.dodgeReadyAt = 0;
    this.dodgingUntil = 0;
    this.parryReadyAt = 0;
    this.parryUntil = 0;

    this.dashing = false;
    this.dashEnd = 0;
    this.dashReadyAt = 0;
    this.dashDir = 1;
    this.wallSliding = false;
    this.wallDir = 0;
    this.wasOnFloor = false;
    this.fallSpeed = 0;
    this.scaleTween = null;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.lastDir = 0;
    this.animAction = "";
    this.hurtAnimUntil = 0;

    // Bayangan kontak: membuat karakter terasa berpijak, bukan melayang.
    this.shadow = scene.add
      .ellipse(x, y, 46, 12, 0x050a12, 0.44)
      .setDepth(8);
  }

  handleInput(cursors, keys, jumpJustDown, jumpHeld, dashJustDown, downHeld) {
    if (this.isDead) return;

    const now = this.scene.time.now;
    const left = cursors.left.isDown || keys.a.isDown;
    const right = cursors.right.isDown || keys.d.isDown;
    const onFloor = this.body.blocked.down || this.body.touching.down;

    if (now < this.dodgingUntil) {
      if (now - this.lastGhostAt > 38) this.spawnGhost();
    }

    // Dash: burst pendek + jejak bayangan.
    if (this.dashing) {
      if (now >= this.dashEnd || this.body.blocked.left || this.body.blocked.right) {
        this.endDash(now);
      } else {
        this.setVelocityX(this.dashDir * DASH_SPEED);
        this.setVelocityY(0);
        this.setAngle(this.dashDir * 7);
        if (now - this.lastGhostAt > 34) this.spawnGhost();
        return;
      }
    }

    if (dashJustDown && now >= this.dashReadyAt) {
      this.startDash(now, left, right);
      return;
    }

    const locked = now < this.controlLockUntil;
    const control = onFloor ? 1 : AIR_CONTROL;
    const movingDir = left && !right ? -1 : right && !left ? 1 : 0;

    if (!locked) {
      if (movingDir === -1) {
        if (this.lastDir === 1 && onFloor && Math.abs(this.body.velocity.x) > 110) {
          this.spawnDust(2, { y: this.y, color: 0xcdbfa8, spread: 12 });
        }
        this.lastDir = -1;
        this.setAccelerationX(-ACCEL * control);
        this.setFlipX(true);
      } else if (movingDir === 1) {
        if (this.lastDir === -1 && onFloor && Math.abs(this.body.velocity.x) > 110) {
          this.spawnDust(2, { y: this.y, color: 0xcdbfa8, spread: 12 });
        }
        this.lastDir = 1;
        this.setAccelerationX(ACCEL * control);
        this.setFlipX(false);
      } else {
        this.setAccelerationX(0);
        if (onFloor) {
          const vx = this.body.velocity.x;
          const dt = Math.min(this.scene.game.loop.delta, 50) / 1000;
          const drop = FRICTION * dt;
          this.setVelocityX(Math.abs(vx) <= drop ? 0 : vx - Math.sign(vx) * drop);
        }
      }
    } else {
      this.setAccelerationX(0);
    }

    let vx = this.body.velocity.x;
    if (vx > MAX_SPEED) this.setVelocityX(MAX_SPEED);
    if (vx < -MAX_SPEED) this.setVelocityX(-MAX_SPEED);

    // Wall slide: jatuh lebih lambat saat menempel dinding.
    this.wallSliding = false;
    if (!onFloor && this.body.velocity.y > -30) {
      const wallDir = this.body.blocked.left ? -1 : this.body.blocked.right ? 1 : 0;
      const pushing = (wallDir === -1 && left) || (wallDir === 1 && right);
      if (wallDir && pushing) {
        this.wallSliding = true;
        this.wallDir = wallDir;
        if (this.body.velocity.y > 120) this.setVelocityY(120);
        if (now - this.lastDustAt > 90) {
          this.lastDustAt = now;
          this.spawnDust(1, { x: this.x + wallDir * 14, y: this.y - 30, color: 0xcfe8d6, drift: -wallDir * 8, up: 4 });
        }
      }
    }

    if (onFloor) {
      this.lastGroundedAt = now;
      this.jumpsLeft = this.maxJumps;
    }

    if (jumpJustDown) this.jumpPressedAt = now;

    const withinBuffer = now - this.jumpPressedAt <= JUMP_BUFFER_MS;
    const withinCoyote = now - this.lastGroundedAt <= COYOTE_MS;

    if (withinBuffer && !locked) {
      if (this.wallSliding) {
        this.doWallJump(-this.wallDir);
        this.jumpPressedAt = -99999;
      } else if (withinCoyote) {
        this.doJump(JUMP_VELOCITY, false);
        this.jumpsLeft = this.maxJumps - 1;
        this.jumpPressedAt = -99999;
      } else if (this.jumpsLeft > 0) {
        this.doJump(DOUBLE_JUMP_VELOCITY, true);
        this.jumpsLeft -= 1;
        this.jumpPressedAt = -99999;
      }
    }

    if (!jumpHeld && !this.jumpCutDone && this.body.velocity.y < -180) {
      this.setVelocityY(this.body.velocity.y * 0.45);
      this.jumpCutDone = true;
    }

    // Gravitasi asimetris: naik ringan, jatuh lebih tegas, apex sedikit melayang.
    let extraGravity = 0;
    const vy = this.body.velocity.y;
    if (vy < -20) extraGravity = -170;
    else if (vy > 0) extraGravity = 320;
    if (jumpHeld && Math.abs(vy) < 150) extraGravity = -520;
    if (downHeld && vy > 0 && !this.wallSliding) extraGravity = 760;
    this.body.setGravityY(extraGravity);
    if (this.body.velocity.y > MAX_FALL) this.setVelocityY(MAX_FALL);

    // Deteksi mendarat untuk squash + debu.
    if (onFloor && !this.wasOnFloor && this.fallSpeed > 260) {
      const power = Phaser.Math.Clamp(this.fallSpeed / MAX_FALL, 0.35, 1);
      this.squash(1 + 0.2 * power, 1 - 0.18 * power, 130);
      this.spawnDust(Math.round(3 + 4 * power), { y: this.y, color: 0xd9cbb7, spread: 20 + 20 * power });
      this.scene.cameras.main.shake(90, 0.0025 * power);
      this.scene.cameras.main.setZoom(1.006);
      this.scene.tweens.add({ targets: this.scene.cameras.main, zoom: 1, duration: 160, ease: "Quad.easeOut" });
      this.fallSpeed = 0;
    }

    // Gerak manusia: debu langkah, lean, dan sedikit ayunan badan.
    const moving = !locked && ((left && !right) || (right && !left)) && Math.abs(this.body.velocity.x) > 40;
    if (onFloor && moving) {
      const target = (this.flipX ? -1 : 1) * 2.5;
      this.setAngle(Phaser.Math.Linear(this.angle, target, 0.18));
      if (now - this.lastDustAt > 135) {
        this.lastDustAt = now;
        this.spawnDust(1, { y: this.y, color: 0xcdbfa8, drift: this.flipX ? 8 : -8, up: 3 });
      }
    } else if (onFloor) {
      const idleSway = Math.sin(now / 700) * 0.7;
      this.setAngle(Phaser.Math.Linear(this.angle, idleSway, 0.16));
    } else {
      const airLean = Phaser.Math.Clamp(this.body.velocity.x / MAX_SPEED, -1, 1) * 4.5;
      this.setAngle(
        Phaser.Math.Linear(this.angle, this.wallSliding ? -this.wallDir * 4 : airLean, 0.15)
      );
    }

    if (!onFloor) this.fallSpeed = Math.max(this.fallSpeed, this.body.velocity.y);
    this.wasOnFloor = onFloor;

    // Animasi spritesheet: serangan > hurt > dash > lari > idle.
    let action = "idle";
    if (now < this.attackingUntil) action = "attack";
    else if (now < this.hurtAnimUntil) action = "hurt";
    else if (now < this.dodgingUntil) action = "special";
    else if (moving || !onFloor) action = "move";
    this.playAction(action);
  }

  playAction(action, force = false) {
    if (this.animAction === action && !force) return;
    const key = `hero_${action}`;
    if (!this.scene.anims.exists(key)) return;
    this.animAction = action;
    this.play(key, true);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.shadow) return;
    const ground = this.scene.groundYAt ? this.scene.groundYAt(this.x, this.y) : 505;
    const dist = Math.max(0, ground - this.y);
    this.shadow.setPosition(this.x, ground + 1);
    this.shadow.setScale(Phaser.Math.Clamp(1 - dist / 420, 0.32, 1), 1);
    this.shadow.setAlpha(Phaser.Math.Clamp(0.44 - dist / 800, 0.1, 0.44));
  }

  startDash(now, left, right) {
    const dir = left && !right ? -1 : right && !left ? 1 : this.flipX ? -1 : 1;
    this.dashing = true;
    this.dashDir = dir;
    this.dashEnd = now + DASH_MS;
    this.dashReadyAt = now + DASH_COOLDOWN;
    this.lastGhostAt = 0;
    this.setFlipX(dir < 0);
    this.body.setAllowGravity(false);
    this.setVelocity(dir * DASH_SPEED, 0);
    this.playAction("special", true);
    this.squash(0.88, 1.14, 110);
    this.spawnGhost();
    this.spawnDust(4, { y: this.y - 6, color: 0x9be7ff, spread: 14 });
    this.scene.cameras.main.shake(70, 0.002);
  }

  endDash(now) {
    this.dashing = false;
    this.body.setAllowGravity(true);
    this.body.setGravityY(0);
    this.setAngle(0);
    const vx = this.body.velocity.x;
    if (Math.abs(vx) > MAX_SPEED) this.setVelocityX(Math.sign(vx) * MAX_SPEED);
    if (now - this.lastDustAt > 30) {
      this.lastDustAt = now;
      this.spawnDust(2, { y: this.y - 4, color: 0x9be7ff, spread: 10 });
    }
  }

  doJump(velocity, isDouble) {
    this.setVelocityY(velocity);
    this.lastGroundedAt = -99999;
    this.jumpCutDone = false;
    this.squash(0.84, 1.18, 120);
    this.spawnRing(isDouble ? 0x8be9fd : 0xffffff, isDouble ? 12 : 8);
    if (isDouble) {
      this.spawnDust(5, { y: this.y - 10, color: 0x8be9fd, spread: 16 });
      this.scene.cameras.main.shake(50, 0.0015);
    } else {
      this.spawnDust(3, { y: this.y, color: 0xd9cbb7, spread: 10 });
    }
  }

  doWallJump(dir) {
    this.setVelocity(dir * WALL_JUMP_X, WALL_JUMP_Y);
    this.setFlipX(dir < 0);
    this.lastGroundedAt = -99999;
    this.jumpCutDone = false;
    this.controlLockUntil = this.scene.time.now + 160;
    this.jumpsLeft = 1;
    this.wallSliding = false;
    this.squash(0.86, 1.16, 120);
    this.spawnRing(0xffd166, 10, -18);
    this.spawnDust(4, { x: this.x + dir * -10, y: this.y - 24, color: 0xffd166, spread: 12 });
    this.scene.cameras.main.shake(70, 0.002);
  }

  squash(sx, sy, duration = 120) {
    if (this.scaleTween) this.scaleTween.remove();
    this.setScale(BASE_SCALE * sx, BASE_SCALE * sy);
    this.scaleTween = this.scene.tweens.add({
      targets: this,
      scaleX: BASE_SCALE,
      scaleY: BASE_SCALE,
      duration,
      ease: "Quad.easeOut",
      onComplete: () => {
        this.setScale(BASE_SCALE);
        this.scaleTween = null;
      },
    });
  }

  spawnDust(count, opts = {}) {
    const color = opts.color ?? 0xd9cbb7;
    const spread = opts.spread ?? 10;
    const baseX = opts.x ?? this.x;
    const baseY = opts.y ?? this.y - 2;
    for (let i = 0; i < count; i++) {
      const size = Phaser.Math.Between(2, 4);
      const p = this.scene.add
        .rectangle(baseX + Phaser.Math.Between(-8, 8), baseY, size, size, color, 0.7)
        .setDepth(9);
      this.scene.tweens.add({
        targets: p,
        x: p.x + Phaser.Math.Between(-spread, spread) + (opts.drift ?? 0),
        y: p.y - (opts.up ?? 8) - Phaser.Math.Between(0, 8),
        alpha: 0,
        scale: 0.4,
        duration: Phaser.Math.Between(240, 420),
        ease: "Quad.easeOut",
        onComplete: () => p.destroy(),
      });
    }
  }

  spawnRing(color, radius, yOffset = 0) {
    const ring = this.scene.add
      .circle(this.x, this.y + yOffset, radius, color, 0.45)
      .setDepth(9);
    this.scene.tweens.add({
      targets: ring,
      scale: 3.4,
      alpha: 0,
      duration: 240,
      ease: "Quad.easeOut",
      onComplete: () => ring.destroy(),
    });
  }

  spawnGhost() {
    this.lastGhostAt = this.scene.time.now;
    const ghost = this.scene.add
      .image(this.x, this.y, "player")
      .setOrigin(0.5, this.originY)
      .setScale(this.scaleX, this.scaleY)
      .setFlipX(this.flipX)
      .setAlpha(0.35)
      .setTint(0x9be7ff)
      .setDepth(9);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scaleX: ghost.scaleX * 0.82,
      scaleY: ghost.scaleY * 0.82,
      duration: 200,
      onComplete: () => ghost.destroy(),
    });
  }

  hurt() {
    const now = this.scene.time.now;
    if (now < this.invulnUntil || this.isDead) return "ignored";
    this.lives -= 1;
    this.invulnUntil = now + 1500;
    this.hurtAnimUntil = now + 360;
    this.playAction("hurt", true);
    this.setTintFill(0xffdcdc);
    this.scene.time.delayedCall(90, () => {
      if (this.active) this.clearTint();
    });
    this.scene.tweens.add({
      targets: this,
      alpha: { from: 0.25, to: 1 },
      duration: 80,
      yoyo: true,
      repeat: 4,
      onComplete: () => this.setAlpha(1),
    });
    if (this.lives <= 0) {
      this.lives = 0;
      this.isDead = true;
      return "dead";
    }
    return "hit";
  }

  knockback(fromX) {
    const dir = this.x < fromX ? -1 : 1;
    this.setVelocity(dir * 270, -330);
    this.controlLockUntil = this.scene.time.now + 190;
    this.squash(1.16, 0.86, 150);
    this.spawnDust(4, { y: this.y - 10, color: 0xff8f8f, spread: 16 });
  }

  dodge(dir = 0) {
    if (this.isDead || this.dashing) return false;
    const now = this.scene.time.now;
    if (now < this.dodgeReadyAt) return false;
    this.dodgeReadyAt = now + 720;
    this.dodgingUntil = now + 260;
    this.invulnUntil = Math.max(this.invulnUntil, now + 300);
    this.controlLockUntil = now + 220;
    this.playAction("special", true);
    const d = dir || (this.flipX ? -1 : 1);
    this.setVelocity(d * 440, this.body.velocity.y > 0 ? Math.min(this.body.velocity.y, 110) : 0);
    this.setAngle(d * 15);
    this.spawnDust(5, { y: this.y, color: 0x9be7ff, spread: 18 });
    return true;
  }

  parry() {
    if (this.isDead) return false;
    const now = this.scene.time.now;
    if (now < this.parryReadyAt) return false;
    this.parryReadyAt = now + 820;
    this.parryUntil = now + 230;
    this.squash(0.9, 1.12, 90);
    return true;
  }

  isParrying() {
    return this.scene.time.now < this.parryUntil;
  }

  attack() {
    if (this.isDead) return false;
    const now = this.scene.time.now;
    if (now < this.attackReadyAt) return false;
    this.attackReadyAt = now + 330;
    this.attackingUntil = now + 190;
    this.playAction("attack", true);
    this.squash(1.1, 0.92, 95);
    return true;
  }

  bounce() {
    this.setVelocityY(-500);
    this.jumpCutDone = true;
    this.squash(0.8, 1.2, 120);
    this.spawnRing(0x7bed9f, 10);
  }

  respawn(x, y) {
    this.setPosition(x, y);
    this.setVelocity(0, 0);
    this.setAcceleration(0, 0);
    this.body.setGravityY(0);
    this.body.setAllowGravity(true);
    this.dashing = false;
    this.isDead = false;
    this.attackReadyAt = 0;
    this.dodgeReadyAt = 0;
    this.dodgingUntil = 0;
    this.parryUntil = 0;
    this.alpha = 1;
    this.clearTint();
    this.setScale(BASE_SCALE);
    this.invulnUntil = this.scene.time.now + 1200;
    this.wasOnFloor = false;
    this.fallSpeed = 0;
  }

  revive(x, y) {
    this.isDead = false;
    this.body.enable = true;
    this.setVisible(true);
    this.setActive(true);
    if (this.shadow) this.shadow.setVisible(true);
    this.respawn(x, y);
    this.animAction = "";
    this.invulnUntil = this.scene.time.now + 2600;
  }

  gainXp(amount) {
    this.xp += amount;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.level++;
      this.maxLives++;
      this.lives = Math.min(this.maxLives, this.lives + 2);
      this.xpNext = Math.floor(this.xpNext * 1.5);
      if (this.scene && this.scene.showLevelUp) this.scene.showLevelUp(this.level);
    }
  }
}
