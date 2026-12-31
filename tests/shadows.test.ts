import { describe, expect, it } from 'vitest';
import { cast, strongest, sweep } from '../src/world/shadows';

const room = { x: 0, y: 0, w: 200, h: 200 };
const light = { x: 100, y: 100, reach: 140, power: 0.6 };

describe('sombras da casa', () => {
  it('caem para longe da luz e não atravessam a parede', () => {
    for (let a = 0; a < 6.28; a += 0.2) {
      const foot = { x: 100 + Math.cos(a) * 85, y: 100 + Math.sin(a) * 85 };
      const shade = cast(foot, light, room, 60)!;
      const tip = { x: foot.x + Math.cos(shade.angle) * shade.length, y: foot.y + Math.sin(shade.angle) * shade.length };
      expect(Math.hypot(tip.x - 100, tip.y - 100)).toBeGreaterThan(85);
      for (const v of [tip.x, tip.y]) { expect(v).toBeGreaterThan(-0.01); expect(v).toBeLessThan(200.01); }
      for (const p of sweep({ x: foot.x - 5, y: foot.y - 5, w: 10, h: 10 }, shade.angle, 90, room)) { expect(p.x).toBeLessThanOrEqual(200); expect(p.y).toBeGreaterThanOrEqual(0); }
    }
  });

  it('somem fora do alcance e debaixo da própria luz', () => {
    expect(cast({ x: 100, y: 104 }, light, room, 30)).toBeNull();
    expect(cast({ x: 0, y: 0 }, { ...light, reach: 60 }, room, 30)).toBeNull();
  });

  it('não piscam quando duas luzes empatam', () => {
    const c = (alpha: number) => ({ angle: 0, length: 9, alpha });
    const [, weak] = strongest([c(0.5), c(0.3001), c(0.3)]);
    expect(weak.alpha).toBeLessThan(0.001);
  });
});
