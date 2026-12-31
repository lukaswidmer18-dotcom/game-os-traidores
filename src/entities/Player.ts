import Phaser from 'phaser';
import { charKey, Facing, FRAME, LAMP_AT, STRIDE } from '../assets/characterArt';
import { SIZES } from '../design/constants';

const SPEED = 125;
const RUN_FACTOR = 1.55;

export class Player {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  private glow: Phaser.GameObjects.Arc;
  private shadow: Phaser.GameObjects.Ellipse;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private runKey: Phaser.Input.Keyboard.Key;
  /** Correndo: passos mais rápidos e poeira. */
  running = false;
  facing: Facing = 'down';
  /** Para onde aponta a lanterna, ou null com ela guardada. */
  torch: number | null = null;
  private stillFor = 0;
  private walkFrame = 0;
  private walkElapsed = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Soft white glow behind the player
    this.glow = scene.add
      .circle(x, y, SIZES.playerGlow, 0xffffff, 0.06)
      .setDepth(2);
    scene.tweens.add({
      targets: this.glow,
      alpha: 0.14,
      scale: 1.3,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Sombra no chão — aterra o personagem no cenário
    this.shadow = scene.add.ellipse(x, y + 14, 20, 7, 0x000000, 0.32).setDepth(4);

    // Main sprite — rectangle kept for physics consistency
    this.sprite = scene.physics.add
      .sprite(x, y, charKey('player', 'down', 0))
      .setDepth(5 + y / 10000);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    // Só os pés colidem: a cabeça pode passar na frente da parede do fundo
    body.setSize(12, 9).setOffset(4, 19);
    this.sprite.setCollideWorldBounds(true);

    this.runKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.cursors = scene.input.keyboard!.createCursorKeys();
    this.wasd = {
      up: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get x(): number { return this.sprite.x; }
  get y(): number { return this.sprite.y; }

  /** A lente da lanterna, no mundo. */
  get lamp(): { x: number; y: number } {
    const at = LAMP_AT[this.facing];
    return { x: this.sprite.x + at.x, y: this.sprite.y + at.y };
  }

  /** stick: direcional virtual do celular, de -1 a 1 em cada eixo. */
  update(delta: number, stick: { x: number; y: number } = { x: 0, y: 0 }): void {
    let vx =
      this.cursors.left.isDown || this.wasd.left.isDown
        ? -SPEED
        : this.cursors.right.isDown || this.wasd.right.isDown
          ? SPEED
          : 0;

    let vy =
      this.cursors.up.isDown || this.wasd.up.isDown
        ? -SPEED
        : this.cursors.down.isDown || this.wasd.down.isDown
          ? SPEED
          : 0;

    if (vx !== 0 && vy !== 0) {
      vx *= Math.SQRT1_2;
      vy *= Math.SQRT1_2;
    }

    if (stick.x !== 0 || stick.y !== 0) {
      vx = stick.x * SPEED * 1.25;
      vy = stick.y * SPEED * 1.25;
    } else if (this.runKey.isDown) {
      vx *= RUN_FACTOR;
      vy *= RUN_FACTOR;
    }

    this.running = vx * vx + vy * vy > SPEED * SPEED * 1.2;
    this.updateFacing(vx, vy);
    this.body.setVelocity(vx, vy);
    this.updateTexture(delta, vx !== 0 || vy !== 0);

    // Keep visual effects centered on the sprite
    this.glow.setPosition(this.sprite.x, this.sprite.y);
    this.sprite.setDepth(5 + this.sprite.y / 10000);
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 14);
  }

  freeze(): void {
    this.body.setVelocity(0, 0);
    this.shadow.setPosition(this.sprite.x, this.sprite.y + 14);
    this.walkFrame = 0;
    this.walkElapsed = 0;
    this.show(FRAME.stand);
    this.sprite.setAngle(0);
  }

  private show(frame: number): void {
    this.sprite.setTexture(charKey('player', this.facing, frame, this.torch !== null));
  }

  private updateFacing(vx: number, vy: number): void {
    // Com a lanterna, o corpo acompanha o feixe, mesmo andando de lado
    if (this.torch !== null) [vx, vy] = [Math.cos(this.torch), Math.sin(this.torch)];
    if (Math.abs(vx) > Math.abs(vy)) {
      if (vx < 0) this.facing = 'left';
      if (vx > 0) this.facing = 'right';
      return;
    }

    if (vy < 0) this.facing = 'up';
    if (vy > 0) this.facing = 'down';
  }

  private updateTexture(delta: number, moving: boolean): void {
    if (!moving) {
      this.walkFrame = 0;
      this.walkElapsed = 0;
      this.stillFor += delta;
      // Parado, pisca; o corpo não vira estátua
      this.show(this.stillFor % 3400 > 3270 ? FRAME.blink : FRAME.stand);
      this.sprite.setAngle(0);
      return;
    }

    this.stillFor = 0;
    this.walkElapsed += delta;
    // Correndo, o corpo se inclina para a frente
    this.sprite.setAngle(this.running && this.facing === 'right' ? 5 : this.running && this.facing === 'left' ? -5 : 0);
    if (this.walkElapsed >= (this.running ? 70 : 105)) {
      this.walkElapsed = 0;
      this.walkFrame = (this.walkFrame + 1) % 4;
    }

    this.show(STRIDE[this.walkFrame]);
  }
}
