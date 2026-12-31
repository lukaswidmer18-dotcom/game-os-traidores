import Phaser from 'phaser';
import { OUTDOORS, ROOMS } from '../data/world';
import { Lighting, roomAt } from '../design/Lighting';
import { Caster, MansionMap } from './MansionMap';
import { Bounds, Cast, cast, Point, Source, strongest, sweep } from './shadows';
import type { Torch } from './Torch';

type Room = (typeof ROOMS)[number];
/** Alguém de pé: o que a sombra copia é o desenho do quadro atual. */
export interface Standing extends Point { sprite: { visible: boolean; alpha: number; texture: { key: string } } }

/** Silhueta do vulto: um capuz e uma capa, iguais para todo culpado. */
export function cloakShape(scene: Phaser.Scene): string {
  const key = 'silhueta-vulto';
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, 24, 30)!;
  for (let y = 0; y < 30; y++) {
    const half = y < 12 ? 2 + Math.sqrt(y) * 1.5 : 5 + (y - 12) * 0.34;
    canvas.context.fillRect(Math.round(12 - half), y, Math.round(half * 2), 1);
  }
  canvas.refresh();
  return key;
}

const INK = 0x05020a;
/** Acima do piso, do tapete e da parede do fundo; abaixo de portas e gente. */
const FLOOR = -5.4;
const PERSON = 27;
const FEET = 13;
/** O feixe alcança mais que o chão em volta dele. */
const LANTERN = 215;
/** Luar aberto, do lado de fora: vem sempre do mesmo canto. */
const MOON = { angle: 0.5, alpha: 0.3 };

const inner = (r: Room): Bounds => ({ x: r.x + 5, y: r.y + 14, w: r.w - 10, h: r.h - 19 });

/**
 * Relevo da casa: cada vela, lareira e a lanterna empurram a sombra de quem e
 * do que está em volta, e os lustres pendem acima de todos.
 */
export class Relief {
  private readonly people: Phaser.GameObjects.Image[] = [];
  private readonly still: Phaser.GameObjects.Graphics;
  private readonly moving: Phaser.GameObjects.Graphics;
  private readonly sources = new Map<string, Source[]>();
  private dark = false;
  private version = -1;
  private torch: Torch | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly map: MansionMap, heads: number) {
    this.still = scene.add.graphics().setDepth(FLOOR);
    this.moving = scene.add.graphics().setDepth(FLOOR);
    for (let i = 0; i < heads * 2; i++) {
      this.people.push(scene.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 0.97).setTintFill(INK).setDepth(FLOOR + 0.1).setVisible(false));
    }
  }

  update(lighting: Lighting, player: Standing, others: Standing[]): void {
    if (this.version !== lighting.version) {
      this.version = lighting.version;
      this.dark = lighting.isDark;
      this.light(lighting);
      this.drawStill();
      this.map.showFlames((roomId) => lighting.hasCandles(roomId));
    }
    this.torch = lighting.torch;
    this.drawMoving(player);
    this.drawPeople(player, others, lighting);
    this.hang(player);
  }

  /** Junta as chamas acesas de cada cômodo. */
  private light(lighting: Lighting): void {
    this.sources.clear();
    for (const l of this.map.lights) {
      if (l.color !== 'fire' || !l.ground || !lighting.burns(l)) continue;
      const list = this.sources.get(l.roomId) ?? [];
      list.push({ ...l.ground, reach: l.radius * 1.55, power: 0.62 * l.strength });
      this.sources.set(l.roomId, list);
    }
  }

  private fill(g: Phaser.GameObjects.Graphics, { base, round }: Caster, shade: Cast, room: Bounds): void {
    // Duas camadas: escura junto do móvel, mais clara na ponta
    for (const part of [1, 0.55]) g.fillStyle(INK, Math.min(0.42, shade.alpha * 0.85)).fillPoints(sweep(base, shade.angle, shade.length * part, room, round), true);
  }

  private drawStill(): void {
    this.still.clear();
    for (const caster of this.map.casters) {
      const { base, tall, room } = caster;
      const foot = { x: base.x + base.w / 2, y: base.y + base.h / 2 };
      const area = inner(room);
      if (OUTDOORS.has(room.id)) this.fill(this.still, caster, { angle: MOON.angle, length: tall * 0.7, alpha: MOON.alpha }, area);
      for (const shade of strongest((this.sources.get(room.id) ?? []).map((s) => cast(foot, s, area, tall)))) this.fill(this.still, caster, shade, area);
    }
  }

  /** O que o feixe toca joga a sombra para longe da lanterna. */
  private byTorch(foot: Point, area: Bounds, tall: number): Cast | null {
    if (!this.torch) return null;
    const hit = this.torch.on(foot);
    return hit > 0 ? cast(foot, { x: this.torch.origin.x, y: this.torch.origin.y + 8, reach: LANTERN, power: 0.95 * Math.min(1, hit * 1.6) }, area, tall) : null;
  }

  /** Quem anda com a lanterna vê as sombras dos móveis girarem com o feixe. */
  private drawMoving(player: Standing): void {
    this.moving.clear();
    const room = roomAt(player.x, player.y);
    if (!room || !this.torch?.power) return;
    for (const caster of this.map.casters) {
      const { base } = caster;
      const foot = { x: base.x + base.w / 2, y: base.y + base.h / 2 };
      if (Math.abs(foot.x - player.x) > LANTERN || Math.abs(foot.y - player.y) > LANTERN) continue;
      const area = inner(caster.room);
      const shade = this.byTorch(foot, area, caster.tall);
      if (shade) this.fill(this.moving, caster, shade, area);
    }
  }

  private drawPeople(player: Standing, others: Standing[], lighting: Lighting): void {
    let used = 0;
    for (const who of [player, ...others]) {
      const room = roomAt(who.x, who.y);
      if (!room || !who.sprite.visible) continue;
      const foot = { x: who.x, y: who.y + FEET };
      const area = inner(room);
      const shades = (this.sources.get(room.id) ?? []).map((s) => cast(foot, s, area, PERSON));
      if (who !== player) shades.push(this.byTorch(foot, area, PERSON));
      if (OUTDOORS.has(room.id)) shades.push({ angle: MOON.angle, length: PERSON * 0.85, alpha: MOON.alpha + 0.1 });
      // No relâmpago, a janela joga todo mundo no chão
      if (lighting.flashing > 0.03) for (const b of this.map.beams) if (b.roomId === room.id) shades.push(cast(foot, { x: b.x, y: b.y + 8, reach: 230, power: lighting.flashing }, area, PERSON * 1.4));
      for (const shade of strongest(shades)) {
        const image = this.people[used++];
        if (!image) return;
        image.setTexture(who.sprite.texture.key).setVisible(true).setPosition(foot.x, foot.y)
          .setRotation(shade.angle + Math.PI / 2).setScale(0.95, shade.length / PERSON).setAlpha(Math.min(0.7, shade.alpha * 1.6) * who.sprite.alpha);
      }
    }
    for (; used < this.people.length; used++) this.people[used].setVisible(false);
  }

  /** Lustres: mais perto da câmera que o chão, então deslizam mais depressa que ele. */
  private hang(player: Standing): void {
    const cam = this.scene.cameras.main.worldView;
    for (const lamp of this.map.chandeliers) {
      const [x, y] = [lamp.x + (lamp.x - cam.centerX) * 0.16, lamp.y - 46 + (lamp.y - 46 - cam.centerY) * 0.16];
      lamp.root.setPosition(x, y);
      lamp.flames.setVisible(!this.dark);
      const under = Math.hypot((player.x - x) * 0.8, player.y - y) < 40;
      lamp.root.setAlpha(lamp.root.alpha + ((under ? 0.22 : 1) - lamp.root.alpha) * 0.12);
    }
  }
}
