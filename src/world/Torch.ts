import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Box, fan, litBy, ray, REACH, turn } from './beam';
import type { DoorLeaves } from './DoorLeaves';
import type { MansionMap } from './MansionMap';
import type { Point } from './shadows';

const LENS = 'lente';
/** Por quanto tempo o mouse parado ainda manda na mira. */
const MOUSE_MS = 1500;

/**
 * A lanterna na mão do jogador: gira até onde ele anda ou aponta o mouse, e o
 * feixe para nas paredes e nas portas fechadas. O desenho e as regras da noite
 * leem o mesmo feixe.
 */
export class Torch {
  /** 0 guardada, 1 acesa. */
  power = 0;
  angle = Math.PI / 2;
  outline: Point[] = [];
  core: Point[] = [];
  origin: Point = { x: 0, y: 0 };
  private walls: Box[] = [];
  private readonly air: Phaser.GameObjects.Graphics;
  private readonly lens: Phaser.GameObjects.Image;
  private mouseAt = -MOUSE_MS;

  constructor(private readonly scene: Phaser.Scene, private readonly map: MansionMap, private readonly doors: DoorLeaves, private readonly player: Player) {
    if (!scene.textures.exists(LENS)) {
      const canvas = scene.textures.createCanvas(LENS, 32, 32)!;
      const g = canvas.context.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,244,206,1)');
      g.addColorStop(0.25, 'rgba(255,214,130,0.6)');
      g.addColorStop(1, 'rgba(255,190,90,0)');
      canvas.context.fillStyle = g;
      canvas.context.fillRect(0, 0, 32, 32);
      canvas.refresh();
    }
    this.air = scene.add.graphics().setDepth(6.2).setBlendMode(Phaser.BlendModes.ADD);
    this.lens = scene.add.image(0, 0, LENS).setDepth(6.3).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch) this.mouseAt = scene.time.now;
    });
  }

  /** held: a lanterna está na mão e acesa. still: ninguém está mirando agora (conversa, menu). */
  update(delta: number, held: boolean, still = false): void {
    this.power += ((held ? 1 : 0) - this.power) * Math.min(1, delta / 110);
    if (this.power < 0.02 && !held) this.power = 0;
    if (!still) this.aim(delta);
    this.player.torch = held ? this.angle : null;
    this.air.clear();
    this.lens.setVisible(this.power > 0);
    if (this.power === 0) {
      this.outline = this.core = [];
      return;
    }
    this.walls = [...this.map.wallBoxes(), ...this.doors.shut()];
    this.origin = this.hand();
    this.outline = fan(this.origin, this.angle, this.walls);
    this.core = fan(this.origin, this.angle, this.walls, 0.6);
    // Poeira no ar: o feixe aparece mesmo onde não bate em nada
    const flicker = 0.94 + 0.06 * Math.sin(this.scene.time.now / 70) * Math.sin(this.scene.time.now / 190);
    for (const [shape, part, alpha] of [[this.outline, 0.95, 0.02], [this.outline, 0.7, 0.022], [this.outline, 0.42, 0.03], [this.core, 0.85, 0.024], [this.core, 0.55, 0.034], [this.core, 0.28, 0.05]] as const) {
      this.air.fillStyle(0xffdc9a, alpha * this.power * flicker).fillPoints(shape.map((p) => ({ x: this.origin.x + (p.x - this.origin.x) * part, y: this.origin.y + (p.y - this.origin.y) * part })) as Phaser.Math.Vector2[], true);
    }
    // De costas, o corpo tapa a lente
    this.lens.setPosition(this.origin.x, this.origin.y).setScale(0.62 * flicker).setAlpha(this.power * (this.player.facing === 'up' ? 0.35 : 0.95));
  }

  /** Encostado na parede, a lente não atravessa para o outro lado. */
  private hand(): Point {
    const { lamp } = this.player;
    const from = { x: this.player.x, y: this.player.y + 4 };
    const [a, d] = [Math.atan2(lamp.y - from.y, lamp.x - from.x), Math.hypot(lamp.x - from.x, lamp.y - from.y)];
    const free = Math.max(0, Math.min(d, ray(from, a, this.walls, d + 1) - 1));
    return { x: from.x + Math.cos(a) * free, y: from.y + Math.sin(a) * free };
  }

  private aim(delta: number): void {
    const v = this.player.body.velocity;
    const pointer = this.scene.input.activePointer;
    let to: number | null = null;
    if (this.scene.time.now - this.mouseAt < MOUSE_MS) {
      const at = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      if (Phaser.Math.Distance.BetweenPoints(at, this.player) > 14) to = Phaser.Math.Angle.BetweenPoints(this.player, at);
    } else if (v.lengthSq() > 0) to = v.angle();
    if (to !== null) this.angle += turn(this.angle, to) * (1 - Math.exp(-delta / 75));
  }

  /** Longe demais para valer a conta. */
  reaches(at: Point): boolean {
    return this.power > 0 && Math.abs(at.x - this.origin.x) < REACH && Math.abs(at.y - this.origin.y) < REACH;
  }

  /** Quanto o feixe bate neste ponto agora, de 0 a 1. */
  on(at: Point): number {
    return this.power < 0.3 ? 0 : litBy(this.origin, this.angle, at, this.walls) * this.power;
  }
}
