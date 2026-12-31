import Phaser from 'phaser';
import type { Shape } from '../data/shapes';
import { GLASS_ASK, GLASS_LINES, SHAPE_TEXT } from '../data/traps';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import type { Glass } from '../systems/Traps';
import { button, heading, label, panel, useLogicalView, vignette } from '../ui/kit';

const CX = VIEW.w / 2;
/** O vidro é desenhado pequeno e ampliado: o contorno chega borrado, como num vidro canelado. */
const W = 124;
const H = 176;
const SIZE = 2.1;
const TOP = 34;
const RIB = 4;
const PASS_MS = 3000;
const STOP_MS = 3400;
const FLOOR = H + 6;

interface Data {
  glass: Glass;
  /** Alguém morreu nesta noite. */
  scream: boolean;
  done: (shape: Shape | null) => void;
}

/** Uma pessoa de capa contra a luz. O corpo é igual para todos: só a cabeça muda. */
export function drawShade(ctx: CanvasRenderingContext2D, x: number, foot: number, shape: Shape, step: number): void {
  const bob = Math.abs(Math.sin(step)) * 2.5;
  const head = foot - 128 - bob;
  ctx.beginPath();
  ctx.moveTo(x - 11, head + 17);
  ctx.quadraticCurveTo(x - 31, head + 24, x - 30, head + 62);
  ctx.lineTo(x - 33 + Math.sin(step) * 3, foot);
  ctx.lineTo(x + 33 + Math.sin(step) * 3, foot);
  ctx.lineTo(x + 30, head + 62);
  ctx.quadraticCurveTo(x + 31, head + 24, x + 11, head + 17);
  ctx.fill();
  ctx.fillRect(x - 6, head + 8, 12, 14);
  const oval = (dx: number, dy: number, rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(x + dx, head + dy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  oval(0, 0, 13, 16);
  if (shape === 'bun') {
    oval(0, -4, 14.5, 14);
    oval(0, -22, 8, 8);
  }
  if (shape === 'full') {
    oval(0, 12, 14, 14);
    for (const [dx, dy, r] of [[0, -9, 15], [-12, -4, 11], [12, -4, 11], [-15, 8, 9], [15, 8, 9], [-14, 17, 7], [14, 17, 7]]) oval(dx, dy, r, r);
  }
  if (shape === 'veiled') {
    ctx.beginPath();
    ctx.moveTo(x, head - 21);
    ctx.quadraticCurveTo(x + 21, head - 14, x + 22, head + 12);
    ctx.lineTo(x + 28, head + 38);
    ctx.lineTo(x - 28, head + 38);
    ctx.lineTo(x - 22, head + 12);
    ctx.quadraticCurveTo(x - 21, head - 14, x, head - 21);
    ctx.fill();
  }
}

/**
 * A porta trancada vista de dentro. Várias sombras passam pelo vidro; a que
 * para e mexe na maçaneta é a de quem age nesta noite. Depois, o jogador diz
 * como ela era, de memória: o jogo anota a resposta e não corrige.
 */
export class GlassScene extends Phaser.Scene {
  private pane!: Phaser.Textures.CanvasTexture;
  private raw!: HTMLCanvasElement;
  private knob!: Phaser.GameObjects.Container;
  private caption!: Phaser.GameObjects.Text;
  private line!: Array<{ shape: Shape; stops: boolean; way: 1 | -1 }>;
  private data_!: Data;
  private clock = 0;
  private at = -1;
  private stepped = 0;
  private turned = false;
  private asking = false;
  private dim = 1;

  constructor() {
    super({ key: 'GlassScene' });
  }

  create(data: Data): void {
    this.data_ = data;
    this.clock = -900;
    this.at = -1;
    this.stepped = 0;
    this.turned = this.asking = false;
    this.dim = 1;
    const { glass } = data;
    this.line = glass.passers.map((shape, i) => ({ shape, stops: false, way: i % 2 ? -1 : 1 }));
    this.line.splice(glass.at, 0, { shape: glass.shape, stops: true, way: glass.at % 2 ? 1 : -1 });
    useLogicalView(this.cameras.main);
    this.drawRoom();
    this.caption = label(this, CX, 446, 'A chave deu duas voltas. Pelo vidro da porta, a luz do corredor.', { size: 19, wrap: 620, align: 'center' }).setOrigin(0.5, 0).setAlpha(0);
    this.tweens.add({ targets: this.caption, alpha: 1, duration: 500 });
    button(this, VIEW.w - 60, 24, 92, 26, 'Pular', () => this.ask(), { size: 14 });
    this.input.keyboard!.on('keydown-ESC', () => this.ask());
    this.cameras.main.fadeIn(500, 3, 1, 8);
  }

  private drawRoom(): void {
    const g = this.add.graphics();
    g.fillStyle(0x0d0813, 1).fillRect(WIDE.x, 0, WIDE.w, VIEW.h);
    for (let x = WIDE.x; x < WIDE.x + WIDE.w; x += 28) g.fillStyle(0x130c1b, 1).fillRect(x, 0, 13, 452);
    g.fillStyle(0x08040c, 1).fillRect(WIDE.x, 452, WIDE.w, VIEW.h);
    const [w, h] = [W * SIZE, H * SIZE];
    g.fillStyle(0x1c100e, 1).fillRect(CX - w / 2 - 44, 0, w + 88, 452);
    g.fillStyle(0x3a2118, 1).fillRect(CX - w / 2 - 32, 8, w + 64, 444);
    g.fillStyle(0x24140f, 1).fillRect(CX - w / 2 - 8, TOP - 8, w + 16, h + 16);
    g.lineStyle(1, 0x6e4430, 0.8).strokeRect(CX - w / 2 - 28, 12, w + 56, 436);
    this.raw = document.createElement('canvas');
    [this.raw.width, this.raw.height] = [W, H];
    if (this.textures.exists('vidro')) this.textures.remove('vidro');
    this.pane = this.textures.createCanvas('vidro', W, H)!;
    this.pane.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.add.image(CX, TOP, 'vidro').setOrigin(0.5, 0).setScale(SIZE);
    // A luz escapa por baixo da porta
    this.add.ellipse(CX, 456, w + 60, 22, 0xffa050, 0.16).setBlendMode(Phaser.BlendModes.ADD);
    vignette(this, '3,1,8', 0.85);
    const plate = this.add.graphics();
    plate.fillStyle(0x8a6428, 1).fillRoundedRect(-7, -22, 14, 46, 4).fillStyle(0x120a10, 1).fillCircle(0, 15, 3);
    const lever = this.add.graphics();
    lever.fillStyle(0xd8a848, 1).fillRoundedRect(-30, -5, 36, 9, 4).fillStyle(0xf4d488, 1).fillRect(-26, -4, 26, 2);
    this.knob = this.add.container(0, 0, [lever]);
    this.add.container(CX + w / 2 + 20, 262, [plate, this.knob]);
  }

  update(_: number, delta: number): void {
    const step = Math.min(delta, 60);
    if (!this.asking) this.clock += step;
    let start = 0;
    let figure: { x: number; shape: Shape; phase: number } | null = null;
    this.line.forEach((one, i) => {
      const span = PASS_MS + (one.stops ? STOP_MS : 0);
      const t = this.clock - start;
      start += span + 500;
      if (t < 0 || t > span || this.asking) return;
      if (this.at !== i) this.enter(i);
      const half = PASS_MS / 2;
      const pausing = one.stops && t > half && t < half + STOP_MS;
      const walked = one.stops ? (t < half ? t : pausing ? half : t - STOP_MS) : t;
      const along = -40 + (walked / PASS_MS) * (W + 80);
      figure = { x: one.way > 0 ? along : W - along, shape: one.shape, phase: pausing ? 0 : walked / 170 };
      if (pausing) this.turnKnob(t - half);
      const foot = Math.floor(walked / 520);
      if (!pausing && foot !== this.stepped) {
        this.stepped = foot;
        audio.step('wood', 0.34, Phaser.Math.Clamp(((figure as { x: number }).x / W) * 2 - 1, -1, 1) * 0.7);
      }
    });
    this.paint(figure);
    if (this.clock > start + 300) this.ask();
  }

  private enter(i: number): void {
    this.at = i;
    this.stepped = 0;
    if (!this.line[i].stops) this.caption.setText(GLASS_LINES.passing[(this.data_.glass.night + i) % GLASS_LINES.passing.length]);
  }

  private turnKnob(t: number): void {
    if (!this.turned) {
      this.turned = true;
      this.caption.setText(GLASS_LINES.stopping[0]);
      audio.heartbeat();
      this.time.delayedCall(1000, () => {
        if (this.asking) return;
        this.caption.setText(GLASS_LINES.stopping[1]);
        audio.creak();
        this.tweens.add({ targets: this.knob, angle: -26, duration: 700, hold: 500, yoyo: true, ease: 'Sine.easeInOut' });
      });
      this.time.delayedCall(STOP_MS, () => !this.asking && this.caption.setText(this.data_.scream ? GLASS_LINES.stopping[2] : 'Depois, a sombra segue.'));
    }
    this.dim = 1 - 0.16 * Math.sin((t / STOP_MS) * Math.PI);
  }

  /** Vidro canelado: cada tira de vidro mostra um pedaço um pouco deslocado. */
  private paint(figure: { x: number; shape: Shape; phase: number } | null): void {
    const ctx = this.raw.getContext('2d')!;
    const flicker = (0.93 + 0.07 * Math.sin(this.time.now / 130) * Math.sin(this.time.now / 47)) * this.dim;
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 8, W * 0.5, H * 0.45, H * 0.72);
    const tone = (r: number, g: number, b: number) => `rgb(${Math.round(r * flicker)},${Math.round(g * flicker)},${Math.round(b * flicker)})`;
    glow.addColorStop(0, tone(255, 206, 128));
    glow.addColorStop(0.5, tone(214, 128, 62));
    glow.addColorStop(1, tone(84, 38, 30));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    if (figure) {
      // Várias passadas leves: a borda desmancha sem depender de filtro do navegador
      ctx.fillStyle = 'rgba(22,9,12,0.2)';
      for (const [dx, dy] of [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.2], [0, -2.2], [1.6, 1.6], [-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6]]) drawShade(ctx, figure.x + dx, FLOOR + dy, figure.shape, figure.phase);
    }
    const out = this.pane.context;
    for (let x = 0; x < W; x += RIB) {
      const shift = Math.sin(x * 1.9) * 2.6;
      out.drawImage(this.raw, Phaser.Math.Clamp(x + shift, 0, W - RIB), 0, RIB, H, x, 0, RIB, H);
      out.fillStyle = 'rgba(255,236,200,0.09)';
      out.fillRect(x, 0, 1, H);
      out.fillStyle = 'rgba(20,6,10,0.13)';
      out.fillRect(x + RIB - 1, 0, 1, H);
    }
    out.fillStyle = 'rgba(28,14,12,0.95)';
    out.fillRect(W / 2 - 1.5, 0, 3, H);
    out.fillRect(0, H * 0.56, W, 3);
    this.pane.refresh();
  }

  private ask(): void {
    if (this.asking) return;
    this.asking = true;
    this.caption.setVisible(false);
    const shade = this.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0).setOrigin(0).setInteractive();
    this.tweens.add({ targets: shade, fillAlpha: 0.72, duration: 300 });
    heading(this, CX, 92, GLASS_ASK, 30).setOrigin(0.5, 0);
    label(this, CX, 134, 'Vai para o Livro como você lembrar. Ninguém vai dizer se está certo.', { size: 16, color: UI.dim }).setOrigin(0.5, 0);
    (Object.keys(SHAPE_TEXT) as Shape[]).forEach((shape, i) => {
      const x = CX + (i - 1.5) * 184;
      panel(this, x - 84, 172, 168, 212);
      const key = `sombra-${shape}`;
      if (!this.textures.exists(key)) {
        const canvas = this.textures.createCanvas(key, 100, 96)!;
        canvas.context.fillStyle = '#d99a58';
        canvas.context.fillRect(0, 0, 100, 96);
        canvas.context.fillStyle = '#1a0b0e';
        drawShade(canvas.context, 50, 170, shape, 0);
        canvas.refresh();
        canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
      this.add.image(x, 184, key).setOrigin(0.5, 0).setScale(1.3);
      button(this, x, 346, 154, 50, SHAPE_TEXT[shape].title, () => this.leave(shape), { size: 14, tone: 'gold' });
    });
    button(this, CX, 418, 200, 32, 'Não deu para ver', () => this.leave(null), { size: 15 });
  }

  private leave(shape: Shape | null): void {
    const { done } = this.data_;
    this.scene.stop();
    done(shape);
  }
}

/** Mostra a porta por cima de outra cena, que espera. */
export function watchGlass(scene: Phaser.Scene, glass: Glass, scream: boolean, done: (shape: Shape | null) => void): void {
  const keyboard = scene.input.keyboard!;
  scene.input.enabled = false;
  keyboard.enabled = false;
  scene.scene.launch('GlassScene', {
    glass, scream,
    done: (shape: Shape | null) => {
      scene.input.enabled = true;
      keyboard.enabled = true;
      done(shape);
    },
  } satisfies Data);
  scene.scene.bringToTop('GlassScene');
}
