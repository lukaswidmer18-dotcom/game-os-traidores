import Phaser from 'phaser';
import { ROOMS } from '../data/world';

interface Drop {
  x: number;
  y: number;
  ground: number;
}

/** Chuva com respingos no Jardim e vaga-lumes na Estufa. Só desenha o que a câmera vê. */
export class Weather {
  private readonly rain: Phaser.GameObjects.Graphics;
  private readonly garden = ROOMS.find((r) => r.id === 'garden')!;
  private readonly drops: Drop[];
  private readonly splashes: Array<{ x: number; y: number; age: number }> = [];

  constructor(scene: Phaser.Scene) {
    this.rain = scene.add.graphics().setDepth(6);
    this.drops = Array.from({ length: 70 }, () => this.spawn(true));
    const house = ROOMS.find((r) => r.id === 'greenhouse')!;
    for (let i = 0; i < 12; i++) {
      const fly = scene.add.circle(house.x + 24 + Math.random() * (house.w - 48), house.y + 24 + Math.random() * (house.h - 48), 1, 0xe6ff9a).setDepth(6).setAlpha(0);
      scene.tweens.add({ targets: fly, alpha: 1, duration: 700 + Math.random() * 900, delay: Math.random() * 2000, yoyo: true, repeat: -1, repeatDelay: Math.random() * 1400 });
      scene.tweens.add({ targets: fly, x: `+=${Math.random() * 50 - 25}`, y: `+=${Math.random() * 40 - 20}`, duration: 3200 + Math.random() * 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  private spawn(anywhere = false): Drop {
    const { x, y, w, h } = this.garden;
    const ground = y + 12 + Math.random() * (h - 18);
    return { x: x + 6 + Math.random() * (w - 12), y: anywhere ? y + Math.random() * h : ground - 60 - Math.random() * 60, ground };
  }

  update(view: Phaser.Geom.Rectangle): void {
    const { x, y, w, h } = this.garden;
    this.rain.clear();
    if (x > view.right || x + w < view.x || y > view.bottom || y + h < view.y) return;
    this.rain.lineStyle(1, 0xb8ccff, 0.5);
    this.drops.forEach((d, i) => {
      d.y += 6;
      if (d.y >= d.ground) {
        this.splashes.push({ x: d.x, y: d.ground, age: 0 });
        this.drops[i] = this.spawn();
      } else if (d.y > y + 4) {
        this.rain.lineBetween(d.x, d.y - 7, d.x - 1, d.y);
      }
    });
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.age += 0.09;
      if (s.age >= 1) {
        this.splashes.splice(i, 1);
        continue;
      }
      this.rain.lineStyle(1, 0xcfdcff, 0.55 * (1 - s.age)).strokeEllipse(s.x, s.y, 2 + s.age * 8, 1 + s.age * 4);
    }
  }
}
