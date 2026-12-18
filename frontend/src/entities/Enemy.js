const PATROL_SPEED = 48;
const CHASE_SPEED = 92;
const SIGHT_X = 280;
const SIGHT_Y = 110;

const KIND_TINT = { 1: 0x7bed9f, 2: 0xe8e6d9, 3: 0x6fbf73, 4: 0x58d6c7, 5: 0xff7a7a };
const KIND_SPEED = { 1: 1, 2: 1.05, 3: 0.75, 4: 1.15, 5: 1.3 };
const KIND_TEXTURE = {
  1: "minion_goblin",
  2: "minion_skeleton",
  3: "minion_zombie",
  4: "minion_slime",
  5: "minion_skeleton",
};

const FOOT_LINE = {
  minion_goblin: 124,
  minion_skeleton: 124,
  minion_zombie: 122,
  minion_slime: 117,
};

export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, variant = 0, kind = null) {
    const k = kind || scene.bossKind || 1;
    const texture = KIND_TEXTURE[k] || "enemy";
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.kind = k;
    this.customTexture = texture !== "enemy";
    this.footLine = FOOT_LINE[texture] || 124;
    this.animKey = "";
    this.actionUntil = 0;
    this.setOrigin(0.5, this.customTexture ? this.footLine / 128 : 1);
    this.setDepth(9);
    this.setScale(this.customTexture ? 0.55 : 1);
    if (this.customTexture) {
      this.body.setSize(48, this.footLine - 24);
      this.body.setOffset(40, 24);
    } else {
      this.body.setSize(26, 38);
      this.body.setOffset(7, 10);
    }
    this.setTint(KIND_TINT[this.kind] || KIND_TINT[1]);
    this.nextShotAt = 0;

    const cycle = Math.max(1, Number(scene.cycle) || 1);
    this.speedScale = Math.min(1.6, (1 + (cycle - 1) * 0.12) * (KIND_SPEED[this.kind] || 1));

    this.dir = variant % 2 === 0 ? 1 : -1;
    this.alive = true;
    this.stomped = false;
    this.alerted = false;
    this.nextJumpAt = 0;
    this.lastFrameAt = 0;
    this.frameA = true;
    this.alertText = null;
    this.playAction("idle", true);
    this.setVelocityX(this.dir * PATROL_SPEED * this.speedScale);
  }

  playAction(action, force = false) {
    const key = `${KIND_TEXTURE[this.kind] || "enemy"}_${action}`;
    if (this.animKey === key && !force) return;
    if (!this.scene.anims.exists(key)) return;
    this.animKey = key;
    this.play(key, true);
  }

  update(time) {
    if (!this.alive) return;

    if (time >= this.actionUntil) {
      this.playAction(Math.abs(this.body.velocity.x) > 8 ? "move" : "idle");
    }

    const onFloor = this.body.blocked.down || this.body.touching.down;
    const player = this.scene.nearestPlayer
      ? this.scene.nearestPlayer(this.x, this.y)
      : this.scene.player;
    const dx = player ? player.x - this.x : 0;
    const dy = player ? player.y - this.y : 0;
    const seesPlayer =
      player &&
      !player.isDead &&
      Math.abs(dx) < SIGHT_X &&
      Math.abs(dy) < SIGHT_Y &&
      Math.abs(dx) > 4;

    if (seesPlayer) {
      if (!this.alerted) {
        this.alerted = true;
        this.alert();
      }
      this.setTint(0xffb3a7);
      this.dir = dx > 0 ? 1 : -1;
      this.setFlipX(this.dir < 0);

      if (onFloor) {
        const aheadX = this.x + this.dir * 30;
        const groundAhead = this.scene.hasGroundAt(aheadX, this.body.bottom + 8);
        const wall = this.dir > 0 ? this.body.blocked.right : this.body.blocked.left;

        // Jangan mengejar turun jurang: berhenti di tepi.
        if (!groundAhead || wall) {
          this.setVelocityX(0);
        } else {
          this.setVelocityX(this.dir * CHASE_SPEED * this.speedScale);
        }

        // Lompat kecil kalau player ada sedikit di atas.
        if (!wall && groundAhead && dy < -45 && dy > -120 && time > this.nextJumpAt) {
          this.setVelocityY(-430);
          this.nextJumpAt = time + 1300;
        }

        // Skeleton adalah archer: berhenti di jarak tertentu lalu menembak.
        if (this.kind === 2 && Math.abs(dx) > 120 && Math.abs(dx) < 360 && time > this.nextShotAt) {
          this.setVelocityX(0);
          this.nextShotAt = time + 1700 / Math.max(1, this.speedScale);
          this.playAction("attack", true);
          this.actionUntil = time + 480;
          if (typeof this.scene.spawnProjectile === "function") {
            this.scene.spawnProjectile({
              x: this.x + this.dir * 22,
              y: this.y - 26,
              vx: this.dir * 280,
              vy: 0,
              color: 0xf2f0d8,
              w: 16,
              h: 6,
              source: this,
              duration: 1800,
            });
          }
        }
      }
      this.setAngle(Math.sin(time / 90) * 3);
      return;
    }

    if (this.alerted) {
      this.alerted = false;
      this.clearTint();
      this.setTint(KIND_TINT[this.kind] || KIND_TINT[1]);
    }

    if (!onFloor) return;

    const aheadX = this.x + this.dir * 30;
    const groundAhead = this.scene.hasGroundAt(aheadX, this.body.bottom + 8);
    const wall = this.dir > 0 ? this.body.blocked.right : this.body.blocked.left;
    if (!groundAhead || wall) {
      this.dir *= -1;
      this.setFlipX(this.dir < 0);
    }
    this.setVelocityX(this.dir * PATROL_SPEED * this.speedScale);
    this.setAngle(Math.sin(time / 120) * 2.5);
  }

  alert() {
    if (this.alertText) this.alertText.destroy();
    this.alertText = this.scene.add
      .text(this.x, this.y - 54, "!", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "14px",
        color: "#ff6b6b",
        stroke: "#160b0b",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.scene.tweens.add({
      targets: this.alertText,
      y: this.alertText.y - 12,
      alpha: 0,
      duration: 650,
      ease: "Quad.easeOut",
      onComplete: () => {
        if (this.alertText) this.alertText.destroy();
        this.alertText = null;
      },
    });
    this.scene.cameras.main.shake(60, 0.0012);
  }

  stomp() {
    if (!this.alive) return false;
    this.alive = false;
    this.stomped = true;
    this.playAction("hurt", true);
    if (this.alertText) {
      this.alertText.destroy();
      this.alertText = null;
    }
    this.setTint(0xffffff);
    this.body.enable = false;
    this.setAngle(0);
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.18,
      scaleX: 1.25,
      alpha: 0,
      duration: 260,
      ease: "Quad.easeOut",
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
