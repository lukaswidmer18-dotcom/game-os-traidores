import { sideMargin } from './screen';
import Phaser from 'phaser';
import { ROOMS } from '../data/world';
import type { Torch } from '../world/Torch';
import { REACH } from '../world/beam';
import { SIDE_MAX, VIEW, WIDE } from './constants';

export interface LightSource {
  x: number;
  y: number;
  radius: number;
  color: 'fire' | 'room' | 'lantern';
  strength: number;
  roomId: string;
  /** Onde a chama se apoia no chão: é daí que saem as sombras. */
  ground?: { x: number; y: number };
}

/** Luar que entra por uma janela da parede do fundo. */
export interface MoonBeam {
  x: number;
  y: number;
  roomId: string;
}

/** Sem velas, só lareira e fogão ainda dão luz. */
const HEARTHS = new Set(['hall', 'kitchen', 'galley', 'engine']);

/** Um ponto de luz a cada 4 unidades, na maior largura possível. */
const W = 328;
const H = 140;
const TINT = { fire: [255, 176, 92], room: [214, 180, 170], lantern: [255, 226, 178] } as const;
/** Luar numa casa sem velas: escuro, mas dá para ver onde se pisa. */
const DARK_MOON = 26;
const DUSK = [112, 92, 116];
const NIGHT = [44, 42, 84];

/**
 * Mapa de luz em baixa resolução, multiplicado sobre o mundo. Cada luz só
 * ilumina o próprio cômodo, então as paredes de fato seguram a claridade e o
 * resto da casa fica na penumbra.
 */
export class Lighting {
  readonly image: Phaser.GameObjects.Image;
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly glows: Record<keyof typeof TINT, HTMLCanvasElement>;
  private flash = 0;
  /** Força da lanterna do jogador: 1 acesa, perto de 0 apagada. */
  lantern = 1;
  /** Luar a mais, para a noite jogada continuar legível. */
  moonlight = 0;
  torch: Torch | null = null;
  /** Na casa às escuras, os cômodos em que ainda há velas. */
  private readonly candlelit = new Set<string>();
  /** Muda a cada vela acesa ou apagada: quem guarda contas de luz refaz as suas. */
  version = 0;

  constructor(scene: Phaser.Scene, private readonly lights: LightSource[], private readonly beams: MoonBeam[] = [], private dark = false) {
    if (dark) this.moonlight = DARK_MOON;
    if (scene.textures.exists('lightmap')) scene.textures.remove('lightmap');
    this.texture = scene.textures.createCanvas('lightmap', W, H)!;
    this.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.image = scene.add
      .image(WIDE.x, 0, 'lightmap')
      .setOrigin(0)
      .setDisplaySize(WIDE.w, VIEW.h)
      .setBlendMode(Phaser.BlendModes.MULTIPLY)
      .setDepth(-50);
    this.glows = { fire: makeGlow('fire'), room: makeGlow('room'), lantern: makeGlow('lantern') };
  }

  /** As velas se apagam, e só lareira e fogão seguem acesos. */
  blackout(): void {
    this.dark = true;
    this.version++;
    this.moonlight = DARK_MOON;
  }

  leaveCandles(rooms: string[]): void {
    for (const id of rooms) this.candlelit.add(id);
    this.version++;
  }

  /** Sopra as velas de um cômodo. Falso se já não havia nenhuma. */
  snuff(roomId: string): boolean {
    if (!this.candlelit.delete(roomId)) return false;
    this.version++;
    return true;
  }

  hasCandles(roomId: string): boolean {
    return !this.dark || this.candlelit.has(roomId) || HEARTHS.has(roomId);
  }

  get isDark(): boolean {
    return this.dark;
  }

  get flashing(): number {
    return this.flash;
  }

  /** Esta luz está acesa agora? */
  burns(light: LightSource): boolean {
    return light.color !== 'fire' || this.hasCandles(light.roomId);
  }

  lightning(): void {
    this.flash = 1;
  }

  /** progress 0 = entardecer, 1 = noite fechada. */
  update(cam: Phaser.Cameras.Scene2D.Camera, player: { x: number; y: number }, progress: number, time: number): void {
    // No primeiro quadro a câmera ainda não tem tamanho, e toda conta daria infinito
    if (cam.worldView.width === 0) return;
    const ctx = this.texture.context;
    // O mapa de luz cobre a faixa toda; a câmera mostra só o miolo que couber na janela
    const unit = cam.worldView.width / (VIEW.w + sideMargin() * 2);
    const view = { x: cam.worldView.x - (SIDE_MAX - sideMargin()) * unit, y: cam.worldView.y };
    const scale = W / (WIDE.w * unit);
    if (this.dark) progress = 1;
    const mix = (i: number) => Math.round(DUSK[i] + (NIGHT[i] - DUSK[i]) * progress + this.flash * 130 + this.moonlight * [0.62, 0.72, 1][i]);
    this.flash = this.flash < 0.03 ? 0 : this.flash * 0.9;

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgb(${mix(0)},${mix(1)},${mix(2)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    const here = roomAt(player.x, player.y);
    const draw = (light: LightSource, strength: number, room?: (typeof ROOMS)[number]) => {
      const r = light.radius * scale;
      const x = (light.x - view.x) * scale;
      const y = (light.y - view.y) * scale;
      if (x + r < 0 || y + r < 0 || x - r > W || y - r > H) return;
      ctx.save();
      if (room) {
        ctx.beginPath();
        ctx.rect((room.x - 5 - view.x) * scale, (room.y - 5 - view.y) * scale, (room.w + 10) * scale, (room.h + 10) * scale);
        ctx.clip();
      }
      ctx.globalAlpha = Math.min(1, strength);
      ctx.drawImage(this.glows[light.color], x - r, y - r, r * 2, r * 2);
      ctx.restore();
    };

    this.lights.forEach((light, i) => {
      if (!this.burns(light)) return;
      const room = ROOMS.find((candidate) => candidate.id === light.roomId);
      const occupied = room === here;
      const flicker = light.color === 'fire' ? 0.88 + 0.12 * Math.sin(time / 90 + i * 1.7) * Math.sin(time / 217 + i) : 1;
      draw(light, light.strength * flicker * (occupied ? 1 : 0.42) * (this.dark && light.color === 'room' ? 0.25 : 1), room);
    });
    for (const beam of this.beams) {
      const x = (beam.x - view.x) * scale;
      const y = (beam.y - view.y) * scale;
      const len = 96 * scale;
      if (x < -40 || x > W + 40 || y + len < 0 || y > H) continue;
      const power = (beam.roomId === here?.id ? 0.42 : 0.24) + this.flash * 0.6;
      const fill = ctx.createLinearGradient(0, y, 0, y + len);
      fill.addColorStop(0, `rgba(150,176,255,${Math.min(1, power)})`);
      fill.addColorStop(1, 'rgba(120,146,240,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x - 6 * scale, y);
      ctx.lineTo(x + 6 * scale, y);
      ctx.lineTo(x + 40 * scale, y + len);
      ctx.lineTo(x + 2 * scale, y + len);
      ctx.fill();
    }
    const lantern = { ...player, radius: 150, color: 'lantern' as const, strength: 1, roomId: '' };
    if (here) draw({ ...lantern, radius: 60 + 90 * this.lantern }, 0.34 + (this.moonlight ? 0.66 : 0.28) * this.lantern, here);
    draw({ ...lantern, radius: 58 }, 0.3 + 0.2 * this.lantern);
    if (this.torch && this.torch.power > 0) this.drawBeam(this.torch, (p) => [(p.x - view.x) * scale, (p.y - view.y) * scale], scale);
    this.texture.refresh();
  }

  /** O feixe clareia de verdade o que toca, e a borda se desfaz em três passadas. */
  private drawBeam(torch: Torch, at: (p: { x: number; y: number }) => [number, number], scale: number): void {
    const ctx = this.texture.context;
    const [x, y] = at(torch.origin);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, REACH * scale);
    const [r, g, b] = TINT.lantern;
    glow.addColorStop(0, `rgba(${r},${g},${b},1)`);
    glow.addColorStop(0.5, `rgba(${r},${g},${b},0.8)`);
    glow.addColorStop(0.85, `rgba(${r},${g},${b},0.32)`);
    glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = glow;
    for (const [shape, alpha] of [[torch.outline, 0.42], [torch.core, 0.5]] as const) {
      ctx.globalAlpha = alpha * torch.power;
      ctx.beginPath();
      shape.forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p))));
      ctx.fill();
    }
    // Quem segura a lanterna também recebe um pouco dela
    ctx.globalAlpha = 0.55 * torch.power;
    const near = 30 * scale;
    ctx.drawImage(this.glows.lantern, x - near, y - near, near * 2, near * 2);
    ctx.globalAlpha = 1;
  }
}

export function roomAt(x: number, y: number): (typeof ROOMS)[number] | undefined {
  return ROOMS.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}

function makeGlow(kind: keyof typeof TINT): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const [r, g, b] = TINT[kind];
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, `rgba(${r},${g},${b},1)`);
  gradient.addColorStop(0.45, `rgba(${r},${g},${b},0.42)`);
  gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}
