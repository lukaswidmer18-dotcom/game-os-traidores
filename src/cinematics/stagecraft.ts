import Phaser from 'phaser';
import { VIEW } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { LivePortrait } from '../ui/LivePortrait';
import { BACK_H } from './backdrops';
import { BLEED, Ctx, layer, PIXEL, PW } from './paint';
import { halo } from './shots';

export const DOCK_Y = BACK_H * PIXEL - 2;
/** Centro da área visível, entre a barra de cima e o texto. */
export const MIDDLE = (50 + DOCK_Y) / 2;

export const calm = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

type Target = Phaser.GameObjects.GameObject;
type Props = Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'targets'>;

/**
 * Palco de uma cena narrada. Tudo é posicionado em pixels da pintura
 * (268x140) e some junto quando a cena troca, com os movimentos e esperas.
 */
export class Stage {
  readonly root: Phaser.GameObjects.Container;
  private readonly tweens = new Set<Phaser.Tweens.Tween>();
  private readonly timers: Phaser.Time.TimerEvent[] = [];
  private waits: Phaser.Tweens.Tween[] = [];
  private lens = { s: 1.03, x: PW / 2, y: BACK_H / 2 };

  constructor(readonly scene: Phaser.Scene) {
    this.root = scene.add.container(VIEW.w / 2, MIDDLE).setScale(this.lens.s);
  }

  static X(x: number): number {
    return (x - PW / 2) * PIXEL;
  }

  static Y(y: number): number {
    return (y - BACK_H / 2) * PIXEL;
  }

  add<T extends Target>(object: T, parent = this.root): T {
    parent.add(object);
    return object;
  }

  /** Pintura do tamanho do palco. */
  plate(key: string, draw: (ctx: Ctx) => void): Phaser.GameObjects.Image {
    return this.add(layer(this.scene, `stage-${key}`, draw, PW, BACK_H).setOrigin(0.5).setPosition(0, 0));
  }

  /** Peça solta. (x, y) é onde cai o ponto de origem dela. Com `bleed`, continua para fora da tela. */
  prop(key: string, w: number, h: number, draw: (ctx: Ctx) => void, x: number, y: number, ox = 0.5, oy = 0.5, bleed = false): Phaser.GameObjects.Image {
    return this.add(layer(this.scene, `stage-${key}`, draw, w, h, bleed).setOrigin(bleed ? (ox * w + BLEED) / (w + BLEED * 2) : ox, oy).setPosition(Stage.X(x), Stage.Y(y)));
  }

  box(x: number, y: number, w: number, h: number, color: number, alpha = 1): Phaser.GameObjects.Rectangle {
    return this.add(this.scene.add.rectangle(Stage.X(x), Stage.Y(y), w * PIXEL, h * PIXEL, color, alpha).setOrigin(0));
  }

  /** Cobre o palco inteiro: escurece ou tinge. */
  wash(color: number, alpha: number): Phaser.GameObjects.Rectangle {
    return this.box(-20 - BLEED, -20, PW + 40 + BLEED * 2, BACK_H + 40, color, 1).setAlpha(alpha);
  }

  halo(x: number, y: number, radius: number, color: string, alpha: number): Phaser.GameObjects.Image {
    return this.add(halo(this.scene, Stage.X(x), Stage.Y(y), radius, color, alpha));
  }

  face(id: string, x: number, y: number, size: number): LivePortrait {
    return this.add(new LivePortrait(this.scene, Stage.X(x), Stage.Y(y), id, size));
  }

  /** Move algo, cancelando o que ainda o movia. */
  move(targets: object | object[], props: Props): Phaser.Tweens.Tween {
    this.scene.tweens.killTweensOf(targets as Target);
    return this.play(targets, props);
  }

  /** Movimento de fundo, que não disputa com outros. */
  play(targets: object | object[], props: Props): Phaser.Tweens.Tween {
    const tween = this.scene.tweens.add({ ...props, targets });
    this.tweens.add(tween);
    return tween;
  }

  flicker(target: object, low: number, high: number, duration = 170): void {
    this.move(target, { alpha: { from: high, to: low }, duration, yoyo: true, repeat: -1 });
  }

  /** Espera pelo relógio dos tweens. A troca de ato cancela o que não aconteceu. */
  after(ms: number, run: () => void): void {
    this.waits.push(this.play({ t: 0 }, { t: 1, duration: Math.max(1, ms), onComplete: () => this.root.active && run() } as Props));
  }

  every(ms: number, run: () => void): void {
    this.timers.push(this.scene.time.addEvent({ delay: ms, loop: true, callback: () => this.root.active && run() }));
  }

  cut(): void {
    this.waits.forEach((wait) => wait.stop());
    this.waits = [];
  }

  /** Câmera: aproxima e centra em (x, y) sem deixar a borda da pintura aparecer. */
  zoom(to: number, ms: number, x = PW / 2, y = BACK_H / 2, ease = 'Sine.easeInOut'): void {
    const target = calm() ? 1.03 + (to - 1.03) * 0.25 : to;
    this.move(this.lens, { s: target, x, y, duration: ms, ease, onUpdate: () => this.aim(), onComplete: () => this.aim() } as Props);
  }

  private aim(): void {
    if (!this.root.active) return;
    const { s, x, y } = this.lens;
    const [mx, my] = [Math.max(0, (PW * PIXEL * s - VIEW.w) / 2), Math.max(0, (BACK_H * PIXEL * s - (DOCK_Y - 50)) / 2)];
    this.root.setScale(s).setPosition(
      VIEW.w / 2 + Phaser.Math.Clamp(-Stage.X(x) * s, -mx, mx),
      MIDDLE + Phaser.Math.Clamp(-Stage.Y(y) * s, -my, my),
    );
  }

  shake(force = 0.004, ms = 260): void {
    this.scene.cameras.main.shake(ms, force);
  }

  flash(color = 0xcfd8ff, force = 0.7): void {
    const light = this.wash(color, 0).setBlendMode(Phaser.BlendModes.ADD);
    this.play(light, { alpha: { from: calm() ? 0.1 : force, to: 0 }, duration: 640, ease: 'Expo.easeOut', onComplete: () => light.destroy() });
  }

  thunder(): void {
    this.flash();
    this.after(280, () => audio.thunder());
  }

  /** Chuva da pintura. `speed` negativo faz a água subir. */
  rain(area: { x: number; y: number; w: number; h: number }, count: number, alpha: number): { speed: number; alpha: number } {
    // A céu aberto, a chuva segue pelas margens
    if (area.x === 0 && area.w === PW) {
      area = { ...area, x: -BLEED, w: PW + BLEED * 2 };
      count = Math.round(count * 1.65);
    }
    const g = this.add(this.scene.add.graphics());
    const sky = { speed: 1, alpha };
    const drops = Array.from({ length: count }, () => ({ x: Math.random() * area.w, y: Math.random() * area.h, v: 2.4 + Math.random() * 2.4 }));
    this.every(33, () => {
      g.clear().fillStyle(0xb4c0ea, sky.alpha);
      for (const d of drops) {
        d.y = (d.y + d.v * sky.speed + area.h) % area.h;
        d.x = (d.x - d.v * 0.25 * sky.speed + area.w) % area.w;
        const tall = Math.max(1, Math.round(d.v * Math.min(1.6, Math.abs(sky.speed))));
        const y = Math.round(d.y);
        g.fillRect(Stage.X(area.x + Math.round(d.x)), Stage.Y(area.y + y), PIXEL, Math.min(tall, area.h - y) * PIXEL);
      }
    });
    return sky;
  }

  /** Poeira ou fagulhas em primeiro plano: dão profundidade a qualquer cena. */
  motes(count: number, color: number, alpha: number, rise = 26): void {
    for (let i = 0; i < count; i++) {
      const mote = this.box(Math.random() * (PW + BLEED * 2) - BLEED, Math.random() * BACK_H, 1, 1, color, 1).setAlpha(0);
      this.play(mote, {
        alpha: { from: 0, to: alpha }, y: `-=${(rise * (0.5 + Math.random())) * PIXEL}`, x: `+=${(Math.random() - 0.5) * 60}`,
        duration: 2600 + Math.random() * 3000, delay: Math.random() * 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }
  }

  destroy(): void {
    this.tweens.forEach((tween) => tween.remove());
    this.timers.forEach((timer) => timer.remove());
    this.root.destroy(true);
  }
}
