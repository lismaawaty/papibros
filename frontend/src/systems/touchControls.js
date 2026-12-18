const DEADZONE = 0.18;
const MOVE_THRESHOLD = 0.35;
const UP_THRESHOLD = 0.55;
const STICK_R = 70;
const BTN_R = 30;

export default class TouchControls {
  constructor(scene) {
    this.scene = scene;
    const device = scene.sys.game.device;
    const hasTouch =
      (device.input && device.input.touch) ||
      (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0);
    this.enabled = Boolean(hasTouch && !(device.os && device.os.desktop && !navigator.maxTouchPoints));

    this.axisX = 0;
    this.axisY = 0;
    this.pointerId = null;
    this.prevUp = false;
    this.jumpQueued = false;
    this.dashQueued = false;
    this.buttonJumpHeld = false;

    if (!this.enabled) return;
    scene.input.addPointer(2);
    this.build();
  }

  build() {
    const s = this.scene;
    const cx = 112;
    const cy = 446;

    this.base = s.add
      .circle(cx, cy, STICK_R, 0x0b1424, 0.55)
      .setStrokeStyle(3, 0x7ff0ff, 0.72)
      .setScrollFactor(0)
      .setDepth(420)
      .setInteractive(new Phaser.Geom.Circle(STICK_R, STICK_R, STICK_R + 16), Phaser.Geom.Circle.Contains);
    this.thumb = s.add
      .circle(cx, cy, 26, 0x7ff0ff, 0.88)
      .setStrokeStyle(2, 0xffffff, 0.65)
      .setScrollFactor(0)
      .setDepth(421);

    this.base.on("pointerdown", (pointer) => {
      if (this.pointerId !== null) return;
      this.pointerId = pointer.id;
      this.updateStick(pointer);
    });
    s.input.on("pointermove", (pointer) => {
      if (pointer.id === this.pointerId) this.updateStick(pointer);
    });
    s.input.on("pointerup", (pointer) => {
      if (pointer.id === this.pointerId) this.resetStick();
    });
    s.input.on("pointerupoutside", (pointer) => {
      if (pointer.id === this.pointerId) this.resetStick();
    });

    const actions = [
      [876, 400, "ATK", 0xf6c945, () => this.press("attack")],
      [896, 470, "JMP", 0x7ff0ff, () => this.press("jump")],
      [800, 410, "DGE", 0x8be9fd, () => this.press("dodge")],
      [800, 480, "PAR", 0xff8fa3, () => this.press("parry")],
      [716, 445, "HP+", 0x5ee08a, () => this.press("potion")],
    ];
    this.buttons = actions.map(([x, y, label, color, onDown]) =>
      this.makeButton(x, y, label, color, onDown)
    );
  }

  makeButton(x, y, label, color, onDown) {
    const s = this.scene;
    const circle = s.add
      .circle(x, y, BTN_R, color, 0.32)
      .setStrokeStyle(3, color, 0.95)
      .setScrollFactor(0)
      .setDepth(420)
      .setInteractive(new Phaser.Geom.Circle(BTN_R, BTN_R, BTN_R + 8), Phaser.Geom.Circle.Contains);
    s.add
      .text(x, y, label, {
        fontFamily: "VT323, monospace",
        fontSize: "17px",
        color: "#ffffff",
        stroke: "#081120",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(421);

    circle.on("pointerdown", onDown);
    circle.on("pointerup", () => {
      if (label === "JMP") this.buttonJumpHeld = false;
    });
    circle.on("pointerout", () => {
      if (label === "JMP") this.buttonJumpHeld = false;
    });
    return circle;
  }

  press(action) {
    const s = this.scene;
    if (s.finished || s.cutscene) return;
    if (action === "jump") {
      this.buttonJumpHeld = true;
      this.jumpQueued = true;
      return;
    }
    if (s.player.isDead && s.online) {
      s.revivePlayer();
      return;
    }
    if (s.player.isDead) return;
    if (action === "attack") s.attack(0);
    else if (action === "dodge") s.dodge(0);
    else if (action === "parry") s.parry(0);
    else if (action === "potion") s.usePotion(0);
  }

  updateStick(pointer) {
    const cx = 112;
    const cy = 446;
    let dx = pointer.x - cx;
    let dy = pointer.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < STICK_R * DEADZONE) {
      this.axisX = 0;
      this.axisY = 0;
      this.thumb.setPosition(cx, cy);
      this.setUp(false);
      return;
    }
    const scale = Math.min(STICK_R, dist) / dist;
    this.axisX = dx / dist;
    this.axisY = dy / dist;
    this.thumb.setPosition(cx + dx * scale, cy + dy * scale);
    this.setUp(this.axisY < -UP_THRESHOLD);
  }

  setUp(up) {
    if (up && !this.prevUp) this.jumpQueued = true;
    this.prevUp = up;
  }

  resetStick() {
    this.pointerId = null;
    this.axisX = 0;
    this.axisY = 0;
    this.prevUp = false;
    this.thumb.setPosition(112, 446);
  }

  read() {
    const up = this.buttonJumpHeld || this.axisY < -UP_THRESHOLD;
    const down = this.axisY > UP_THRESHOLD;
    const left = this.axisX < -MOVE_THRESHOLD;
    const right = this.axisX > MOVE_THRESHOLD;
    const held = (value) => ({ isDown: value });

    return {
      cursors: {
        left: held(left),
        right: held(right),
        up: held(up),
        down: held(down),
      },
      keys: { a: held(left), d: held(right) },
      jumpJust: this.consumeJump(),
      jumpHeld: up,
      dashJust: this.consumeDash(),
      downHeld: down,
    };
  }

  consumeJump() {
    const value = this.jumpQueued;
    this.jumpQueued = false;
    return value;
  }

  consumeDash() {
    const value = this.dashQueued;
    this.dashQueued = false;
    return value;
  }

  clear() {
    this.resetStick();
    this.jumpQueued = false;
    this.dashQueued = false;
    this.buttonJumpHeld = false;
  }
}
