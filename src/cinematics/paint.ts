import Phaser from 'phaser';

/** Pintura em pixel grande (3x) para as cenas ilustradas. */
export const PW = 268;
export const PH = 188;
export const PIXEL = 3;

export type Ctx = CanvasRenderingContext2D;

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

/** Quanto uma pintura de fundo continua para cada lado, para telas largas. Múltiplo do pontilhado. */
export const BLEED = 88;
const bleeding = new WeakMap<Ctx, number>();

/** Começo de um padrão de passo `step` que cobre também a sobra da esquerda. */
export function from(step: number): number {
  return -Math.ceil(BLEED / step) * step;
}

/**
 * Cria (uma vez) uma camada e a coloca na cena, já ampliada. Fundos de tela
 * cheia ganham sobra dos dois lados: o que o desenho pinta de ponta a ponta
 * continua por ela. As coordenadas do desenho não mudam.
 */
export function layer(scene: Phaser.Scene, key: string, draw: (ctx: Ctx, w: number, h: number) => void, w = PW, h = PH, bleed = w >= PW): Phaser.GameObjects.Image {
  const b = bleed ? BLEED : 0;
  if (!scene.textures.exists(key)) {
    const canvas = scene.textures.createCanvas(key, w + b * 2, h)!;
    if (b) {
      canvas.context.translate(b, 0);
      bleeding.set(canvas.context, w);
    }
    draw(canvas.context, w, h);
    canvas.refresh();
  }
  return scene.add.image(0, 0, key).setOrigin(b / (w + b * 2), 0).setScale(PIXEL);
}

/** Estica até a sobra o que já ia de ponta a ponta. */
function span(ctx: Ctx, x: number, w: number): [number, number] {
  const full = bleeding.get(ctx);
  return full !== undefined && x <= 0 && x + w >= full ? [-BLEED, full + BLEED * 2] : [x, w];
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  const [left, width] = span(ctx, x, w);
  ctx.fillRect(Math.round(left), Math.round(y), Math.round(width), Math.round(h));
}

/** Degradê vertical em faixas pontilhadas. */
export function dither(ctx: Ctx, x: number, y: number, w: number, h: number, colors: string[]): void {
  [x, w] = span(ctx, x, w);
  for (let j = 0; j < h; j++) {
    const t = (j / h) * (colors.length - 1);
    const band = Math.floor(t);
    for (let i = 0; i < w; i++) {
      const up = t - band > (BAYER[j % 4][i % 4] + 0.5) / 16;
      ctx.fillStyle = colors[Math.min(colors.length - 1, band + (up ? 1 : 0))];
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  }
}

/** Halo pontilhado: a intensidade cai do centro para fora. */
export function glow(ctx: Ctx, cx: number, cy: number, r: number, color: string, density = 1): void {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = 1 - Math.hypot(x, y) / r;
      const [ix, iy] = [Math.round(cx + x), Math.round(cy + y)];
      if (d > 0 && d * d * density > (BAYER[((iy % 4) + 4) % 4][((ix % 4) + 4) % 4] + 0.5) / 16) ctx.fillRect(ix, iy, 1, 1);
    }
  }
}

export function disc(ctx: Ctx, cx: number, cy: number, r: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}

/** Colina: preenche abaixo da curva. */
export function hill(ctx: Ctx, w: number, h: number, color: string, top: (x: number) => number): void {
  ctx.fillStyle = color;
  const [left, width] = span(ctx, 0, w);
  for (let x = left; x < left + width; x++) {
    const y = Math.round(top(x));
    ctx.fillRect(x, y, 1, h - y);
  }
}

export function gable(ctx: Ctx, cx: number, base: number, half: number, height: number, color: string): void {
  ctx.fillStyle = color;
  for (let y = 0; y < height; y++) {
    const w = Math.round((half * (y + 1)) / height);
    ctx.fillRect(cx - w, base - height + y, w * 2, 1);
  }
}

/** Mansão Velhart vista de frente. As janelas ficam escuras: quem anima acende. */
export const WINDOWS: Array<[number, number]> = [[16, 44], [30, 44], [50, 38], [62, 38], [74, 38], [94, 44], [108, 44], [16, 62], [30, 62], [94, 62], [108, 62]];

export function mansion(ctx: Ctx, body: string, edge: string): void {
  rect(ctx, 6, 36, 114, 48, body);
  rect(ctx, 10, 26, 28, 12, body);
  rect(ctx, 88, 26, 28, 12, body);
  rect(ctx, 44, 22, 40, 62, body);
  gable(ctx, 24, 28, 18, 18, body);
  gable(ctx, 102, 28, 18, 18, body);
  gable(ctx, 64, 24, 25, 22, body);
  rect(ctx, 36, 8, 5, 20, body);
  rect(ctx, 86, 6, 5, 22, body);
  ctx.fillStyle = edge;
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(24 + i, 10 + i, 1, 1);
    ctx.fillRect(102 + i, 10 + i, 1, 1);
  }
  for (let i = 0; i < 22; i++) ctx.fillRect(64 + Math.round(i * 1.13), 2 + i, 2, 1);
  rect(ctx, 6, 54, 114, 1, edge);
  rect(ctx, 58, 64, 13, 20, edge);
  rect(ctx, 60, 66, 9, 18, body);
  for (const [x, y] of WINDOWS) rect(ctx, x - 1, y - 1, 7, 10, edge);
  for (const [x, y] of WINDOWS) rect(ctx, x, y, 5, 8, '#0c0818');
}

export function pine(ctx: Ctx, x: number, base: number, height: number, color: string): void {
  rect(ctx, x - 1, base - 6, 3, 8, color);
  for (let tier = 0; tier < 4; tier++) gable(ctx, x, base - 4 - tier * height * 0.2, Math.round(height * (0.26 - tier * 0.045)), Math.round(height * 0.34), color);
}
