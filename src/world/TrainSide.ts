import Phaser from 'phaser';
import { ROOMS, WORLD_HEIGHT, WORLD_WIDTH } from '../data/world';
import { calm } from '../cinematics/stagecraft';

type Ctx = CanvasRenderingContext2D;
const SPEED = 330;
/** A cada tantos pixels de trilho, uma emenda: é ela que dá o solavanco. */
const JOINT = 620;

const grain = (x: number, y: number) => {
  const n = Math.sin(x * 91.7 + y * 267.3) * 43758.5453;
  return n - Math.floor(n);
};

function strip(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: Ctx) => void): string {
  if (!scene.textures.exists(key)) {
    const canvas = scene.textures.createCanvas(key, w, h)!;
    draw(canvas.context);
    canvas.refresh();
  }
  return key;
}

/** O lado de fora do trem: a mata que corre, os trilhos, as rodas e o vapor. */
export class TrainSide {
  private readonly runners: Array<{ tile: Phaser.GameObjects.TileSprite; k: number }> = [];
  private readonly wheels: Phaser.GameObjects.Image[] = [];
  private readonly smoke: Phaser.GameObjects.Graphics;
  private puffs: Array<{ x: number; y: number; age: number }> = [];
  private way = 0;
  private sincePuff = 0;
  /** 1 em movimento, 0 parado. */
  pace = 1;

  constructor(private readonly scene: Phaser.Scene) {
    const first = ROOMS[0];
    const last = ROOMS[ROOMS.length - 1];
    const [top, bottom, left, right] = [first.y, first.y + first.h, first.x, last.x + last.w];
    const mid = WORLD_WIDTH / 2;

    this.run(strip(scene, 'trem-mata', 512, 80, (ctx) => {
      for (let y = 0; y < 80; y++) for (let x = 0; x < 512; x++) {
        ctx.fillStyle = y / 80 > grain(x >> 3, y >> 1) * 0.5 + 0.1 ? '#3c6460' : '#465a94';
        ctx.fillRect(x, y, 1, 1);
      }
      for (let i = 0; i < 90; i++) {
        const [x, r] = [grain(i, 1) * 512, 6 + grain(i, 2) * 13];
        ctx.fillStyle = ['#264a44', '#356a5a', '#4a8a6e'][i % 3];
        for (const dx of [-512, 0, 512]) {
          ctx.beginPath();
          ctx.ellipse(x + dx, 30 + grain(i, 3) * 50, r * 1.5, r, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }), mid, top / 2, top, 0.45, -9.9);
    // Atrás de tudo, para a cauda e a frente não caírem no vazio
    this.run('trem-mata', mid, top + first.h / 2, first.h, 0.7, -9.95);
    this.run(strip(scene, 'trem-postes', 760, 80, (ctx) => {
      ctx.fillStyle = '#1c1826';
      ctx.fillRect(200, 0, 5, 80);
      ctx.fillRect(190, 8, 25, 3);
      ctx.fillStyle = 'rgba(220,230,255,0.4)';
      for (const y of [9, 15]) for (let x = 0; x < 760; x++) ctx.fillRect(x, y + Math.sin((((x - 200 + 760) % 760) / 760) * Math.PI) * 9, 1, 1);
    }), mid, top / 2, top, 1.15, -9.8);
    this.run(strip(scene, 'trem-lastro', 128, 72, (ctx) => {
      ctx.fillStyle = '#453f50';
      ctx.fillRect(0, 0, 128, 72);
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = ['#5e566a', '#787088', '#302b38'][i % 3];
        ctx.fillRect(grain(i, 5) * 128, grain(i, 6) * 72, 3 + grain(i, 7) * 6, 1);
      }
      for (let x = 4; x < 128; x += 32) {
        ctx.fillStyle = '#6e4a38';
        ctx.fillRect(x, 4, 13, 50);
        ctx.fillStyle = '#94684c';
        ctx.fillRect(x, 4, 13, 2);
      }
    }), mid, bottom + 36, 72, 1.5, -9.9);

    const g = scene.add.graphics().setDepth(-8.9);
    g.fillStyle(0xd0d6ea, 1).fillRect(0, bottom + 17, WORLD_WIDTH, 2).fillRect(0, bottom + 44, WORLD_WIDTH, 2);
    g.fillStyle(0x7a8098, 1).fillRect(0, bottom + 19, WORLD_WIDTH, 2).fillRect(0, bottom + 46, WORLD_WIDTH, 2);
    for (const car of ROOMS) {
      // Teto, longarina e para-lama de cada vagão, com um vão escuro entre eles
      g.fillStyle(0x0a070d, 1).fillRect(car.x + 3, top - 9, car.w - 6, 9);
      g.fillStyle(0x3a2a34, 1).fillRect(car.x + 6, top - 9, car.w - 12, 3);
      g.fillStyle(0x6a4a3c, 1).fillRect(car.x + 8, top - 9, car.w - 16, 1);
      g.fillStyle(0x140e14, 1).fillRect(car.x + 4, bottom + 4, car.w - 8, 8);
      g.fillStyle(0xa8803c, 0.8).fillRect(car.x + 8, bottom + 6, car.w - 16, 1);
      for (const dx of [26, 50, car.w - 50, car.w - 26]) this.wheels.push(scene.add.image(car.x + dx, bottom + 12, this.wheel()).setDepth(-8.8));
    }
    g.fillStyle(0x0a070d, 1);
    for (const car of ROOMS.slice(1)) g.fillRect(car.x - 4, top - 8, 8, 8).fillRect(car.x - 4, bottom + 3, 8, 8);
    // A frente e a cauda
    g.fillStyle(0x15121a, 1).fillRect(right, top + 20, 26, last.h - 30).fillStyle(0x3a3440, 1).fillRect(right + 22, top + 20, 4, last.h - 30);
    g.fillStyle(0x7a2a20, 1).fillTriangle(right + 26, bottom - 12, right + 26, top + 90, right + 52, bottom - 12);
    const beam = scene.add.graphics().setDepth(-7).setBlendMode(Phaser.BlendModes.ADD);
    beam.fillStyle(0xffe0a0, 0.16).fillTriangle(right + 26, top + 62, WORLD_WIDTH + 200, top - 40, WORLD_WIDTH + 200, bottom + 60);
    beam.fillStyle(0xfff0c8, 0.9).fillCircle(right + 26, top + 62, 7);
    const tail = scene.add.circle(left - 8, top + 50, 4, 0xff4030).setDepth(-7);
    scene.tweens.add({ targets: tail, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
    this.smoke = scene.add.graphics().setDepth(7);
  }

  private wheel(): string {
    return strip(this.scene, 'trem-roda', 22, 22, (ctx) => {
      const ring = (r: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(11, 11, r, 0, Math.PI * 2);
        ctx.fill();
      };
      ring(10, '#08060a');
      ring(8.5, '#4a4654');
      ring(7, '#17131c');
      ctx.fillStyle = '#6a6474';
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(11, 11);
        ctx.rotate((i * Math.PI) / 3);
        ctx.fillRect(-7, -1, 14, 2);
        ctx.restore();
      }
      ring(2.5, '#a8803c');
    });
  }

  private run(key: string, x: number, y: number, h: number, k: number, depth: number): void {
    this.runners.push({ tile: this.scene.add.tileSprite(x, y, WORLD_WIDTH, h, key).setDepth(depth), k });
  }

  update(delta: number): void {
    const step = (Math.min(delta, 60) / 1000) * SPEED * this.pace;
    const before = Math.floor(this.way / JOINT);
    this.way += step;
    for (const { tile, k } of this.runners) tile.tilePositionX += step * k;
    const view = this.scene.cameras.main.worldView;
    for (const wheel of this.wheels) if (wheel.x > view.x - 30 && wheel.x < view.right + 30) wheel.rotation += step / 10;
    if (Math.floor(this.way / JOINT) !== before && !calm()) this.scene.cameras.main.shake(70, 0.0007);
    this.steam(step, view);
  }

  /** Só se desenha a fumaça que a câmera vê, junto da locomotiva. */
  private steam(step: number, view: Phaser.Geom.Rectangle): void {
    this.smoke.clear();
    const engine = ROOMS[ROOMS.length - 1];
    if (view.right < engine.x - 700) return;
    this.sincePuff += Math.max(step, 1.2);
    if (this.sincePuff > 26) {
      this.sincePuff = 0;
      this.puffs.push({ x: engine.x + engine.w - 30, y: engine.y - 6, age: 0 });
    }
    this.puffs = this.puffs.filter((p) => p.age < 1);
    for (const p of this.puffs) {
      p.age += 0.011;
      p.x -= step * 0.8;
      p.y -= 0.25;
      this.smoke.fillStyle(0xb8b4c8, 0.3 * (1 - p.age)).fillCircle(p.x, p.y, 6 + p.age * 24);
    }
  }

  /** Freia para a parada e, depois, retoma. */
  ride(pace: 0 | 1, ms: number): void {
    this.scene.tweens.add({ targets: this, pace, duration: ms, ease: 'Sine.easeInOut' });
  }

  static get fits(): boolean {
    return WORLD_HEIGHT === 320;
  }
}
