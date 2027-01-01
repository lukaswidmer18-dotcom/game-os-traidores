import Phaser from 'phaser';

/**
 * Mobília pintada por código, com a mesma luz dos retratos: vela à esquerda,
 * sombra arroxeada à direita, contorno escuro. Cada peça é desenhada com a
 * base no rodapé da textura.
 */
type Ctx = CanvasRenderingContext2D;
type Rgb = [number, number, number];

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const OUTLINE = '#170d1a';
const OAK = 0xa06a40;
const WALNUT = 0x74452e;
const EBONY = 0x46323a;
const BRASS = 0xd6a548;
const STONE = 0x8c8ca0;
const LINEN = 0xeadfcf;
const WINE = 0x9a3040;
const LEAF = 0x5f9a4a;

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: Rgb): string => `rgb(${c.map(Math.round).join(',')})`;

/** 0 sombra, 1 meia-sombra, 2 cor, 3 luz, 4 brilho. */
function tones(hex: number): string[] {
  const c: Rgb = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  return [mix(c, [34, 16, 48], 0.62), mix(c, [50, 24, 56], 0.34), c, mix(c, [255, 222, 168], 0.24), mix(c, [255, 236, 198], 0.52)].map((v) => css(v as Rgb));
}

function px(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Preenche uma forma com luz que cai da esquerda para a direita e de cima para baixo. */
function body(ctx: Ctx, x: number, y: number, w: number, h: number, hex: number, inside: (u: number, v: number) => boolean = () => true, bias = 0): void {
  const t = tones(hex);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const u = ((i + 0.5) / w) * 2 - 1;
      const v = ((j + 0.5) / h) * 2 - 1;
      if (!inside(u, v)) continue;
      const light = 2.35 - u * 0.75 - v * 0.55 + bias + (BAYER[(y + j) & 3][(x + i) & 3] / 16 - 0.5) * 0.9;
      px(ctx, x + i, y + j, 1, 1, t[Math.max(0, Math.min(4, Math.round(light)))]);
    }
  }
}

const round = (u: number, v: number): boolean => u * u + v * v <= 1;
const softBox = (u: number, v: number): boolean => Math.pow(Math.abs(u), 5) + Math.pow(Math.abs(v), 5) <= 1;

/** Móvel de madeira visto de cima e de frente: tampo claro, frente escura. */
function cabinet(ctx: Ctx, x: number, y: number, w: number, h: number, top: number, hex: number): void {
  const t = tones(hex);
  body(ctx, x, y, w, top, hex, undefined, 0.6);
  px(ctx, x, y, w, 1, t[4]);
  for (let i = 5; i < w; i += 11) px(ctx, x + i, y + 2 + (i % 3), Math.min(6, w - i), 1, t[1]);
  body(ctx, x, y + top, w, h - top, hex, undefined, -0.9);
  px(ctx, x, y + top, w, 1, t[0]);
}

function legs(ctx: Ctx, xs: number[], y: number, h: number, hex: number): void {
  const t = tones(hex);
  for (const x of xs) {
    px(ctx, x, y, 3, h, t[1]);
    px(ctx, x, y, 1, h, t[3]);
  }
}

function candle(ctx: Ctx, x: number, y: number, h = 6): void {
  px(ctx, x, y, 3, h, '#f2e6cc');
  px(ctx, x + 2, y, 1, h, '#c9b2a4');
  px(ctx, x + 1, y - 3, 1, 3, '#ffe08a');
  px(ctx, x + 1, y - 2, 1, 1, '#ffffff');
}

const SPINES = [0x8a2f3a, 0x3a6a5a, 0xc09040, 0x40588a, 0x7a4a7a, 0xb06a3a, 0x5a7a40, 0xd0c0a0];

function books(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  px(ctx, x, y, w, h, '#1c1018');
  let at = x;
  let i = seed;
  while (at < x + w - 1) {
    const bw = Math.min(2 + ((i * 7) % 3), x + w - at);
    const bh = h - 1 - ((i * 5) % 4);
    const t = tones(SPINES[(i * 3 + seed) % SPINES.length]);
    if ((i * 11 + seed) % 13 !== 0) {
      px(ctx, at, y + h - bh, bw, bh, t[2]);
      px(ctx, at, y + h - bh, 1, bh, t[3]);
      px(ctx, at, y + h - bh + 2, bw, 1, t[4]);
    }
    at += bw;
    i++;
  }
}

function foliage(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, hex: number, clumps = 9): void {
  body(ctx, cx - rx, cy - ry, rx * 2, ry * 2, hex, (u, v) => u * u + v * v <= 0.8 + Math.sin(Math.atan2(v, u) * clumps) * 0.16);
  const t = tones(hex);
  for (let i = 0; i < clumps * 4; i++) {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.5) / (clumps * 4)) * 0.8;
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    px(ctx, x, y, 2, 1, t[i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 1]);
    px(ctx, x + 1, y + 1, 1, 1, t[1]);
  }
}

function pot(ctx: Ctx, x: number, y: number, w: number, h: number, hex = 0xb5653f): void {
  body(ctx, x, y + 2, w, h - 2, hex, (u, v) => Math.abs(u) <= 1 - (v + 1) * 0.16);
  body(ctx, x - 1, y, w + 2, 3, hex, undefined, 0.6);
}

function cushion(ctx: Ctx, x: number, y: number, w: number, h: number, hex: number): void {
  body(ctx, x, y, w, h, hex, softBox, 0.3);
}

interface Piece {
  w: number;
  h: number;
  draw(ctx: Ctx, w: number, h: number): void;
}

function shelfPiece(w: number, h: number, seed: number, rows: number): Piece {
  return {
    w, h,
    draw(ctx) {
      cabinet(ctx, 1, 1, w - 2, h - 2, 4, WALNUT);
      const rowH = Math.floor((h - 9) / rows);
      for (let r = 0; r < rows; r++) books(ctx, 4, 7 + r * rowH, w - 8, rowH - 2, seed + r * 5);
      px(ctx, 1, h - 3, w - 2, 2, tones(WALNUT)[0]);
    },
  };
}

const chairFront = (hex: number): Piece => ({
  w: 16, h: 24,
  draw(ctx) {
    legs(ctx, [2, 11], 17, 6, WALNUT);
    body(ctx, 2, 1, 12, 11, WALNUT);
    cushion(ctx, 4, 3, 8, 7, hex);
    cabinet(ctx, 1, 11, 14, 8, 5, WALNUT);
    cushion(ctx, 3, 11, 10, 5, hex);
  },
});

const chairBack = (hex: number): Piece => ({
  w: 16, h: 24,
  draw(ctx) {
    legs(ctx, [2, 11], 17, 6, WALNUT);
    cushion(ctx, 3, 5, 10, 6, hex);
    body(ctx, 1, 8, 14, 11, WALNUT);
    px(ctx, 3, 11, 10, 1, tones(WALNUT)[0]);
    px(ctx, 3, 15, 10, 1, tones(WALNUT)[0]);
  },
});

const chairSide = (hex: number, flip: boolean): Piece => ({
  w: 16, h: 24,
  draw(ctx, w) {
    if (flip) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    legs(ctx, [2, 11], 17, 6, WALNUT);
    cabinet(ctx, 1, 11, 14, 8, 5, WALNUT);
    cushion(ctx, 4, 11, 10, 5, hex);
    body(ctx, 1, 1, 4, 14, WALNUT);
  },
});

const PIECES: Record<string, Piece> = {
  shelf: shelfPiece(48, 48, 1, 3),
  shelf2: shelfPiece(48, 48, 9, 3),
  shelfLow: shelfPiece(34, 26, 4, 1),
  lever: shelfPiece(34, 44, 13, 3),
  desk: {
    w: 50, h: 32,
    draw(ctx) {
      cabinet(ctx, 1, 6, 48, 25, 13, WALNUT);
      for (const x of [4, 34]) for (const y of [21, 26]) {
        px(ctx, x, y, 12, 4, tones(WALNUT)[2]);
        px(ctx, x + 5, y + 1, 2, 1, tones(BRASS)[4]);
      }
      px(ctx, 18, 20, 14, 11, '#1c1018');
      body(ctx, 10, 8, 14, 8, LINEN);
      px(ctx, 17, 8, 1, 8, '#9a8078');
      for (let i = 0; i < 3; i++) {
        px(ctx, 11, 10 + i * 2, 5, 1, '#8a7070');
        px(ctx, 19, 10 + i * 2, 4, 1, '#8a7070');
      }
      body(ctx, 27, 11, 8, 5, WINE);
      candle(ctx, 41, 5, 8);
    },
  },
  tableRead: {
    w: 56, h: 32,
    draw(ctx) {
      legs(ctx, [4, 49], 20, 11, OAK);
      cabinet(ctx, 1, 6, 54, 17, 13, OAK);
      body(ctx, 9, 8, 15, 9, LINEN);
      px(ctx, 16, 8, 1, 9, '#9a8078');
      for (let i = 0; i < 3; i++) px(ctx, 10, 10 + i * 2, 5, 1, '#8a7070');
      books(ctx, 33, 9, 9, 6, 3);
      candle(ctx, 47, 5, 8);
    },
  },
  tableDining: {
    w: 72, h: 40,
    draw(ctx) {
      legs(ctx, [5, 64], 28, 11, OAK);
      cabinet(ctx, 1, 8, 70, 23, 18, OAK);
      body(ctx, 18, 8, 36, 24, LINEN, undefined, 0.2);
      for (let x = 18; x < 54; x += 3) px(ctx, x, 31, 1, 2, tones(LINEN)[1]);
      body(ctx, 27, 11, 20, 12, 0xb8b8cc, round);
      body(ctx, 30, 8, 14, 11, 0xb86a34, round, 0.3);
      body(ctx, 42, 11, 6, 4, 0xb86a34, round);
      for (const x of [7, 57]) {
        body(ctx, x, 13, 9, 7, LINEN, round, 0.4);
        px(ctx, x + 3, 15, 3, 2, tones(LEAF)[2]);
      }
      candle(ctx, 21, 7, 8);
      candle(ctx, 50, 7, 8);
    },
  },
  sofa: {
    w: 58, h: 34,
    draw(ctx) {
      legs(ctx, [3, 52], 28, 5, EBONY);
      body(ctx, 3, 1, 52, 18, WINE, softBox);
      for (const x of [16, 29, 42]) px(ctx, x, 7, 1, 1, tones(BRASS)[3]);
      px(ctx, 4, 2, 50, 1, tones(OAK)[3]);
      body(ctx, 7, 15, 44, 9, WINE, softBox, 0.8);
      px(ctx, 28, 16, 1, 8, tones(WINE)[0]);
      body(ctx, 5, 23, 48, 7, WINE, undefined, -0.8);
      body(ctx, 1, 10, 8, 20, WINE, softBox, 0.4);
      body(ctx, 49, 10, 8, 20, WINE, softBox, -0.4);
    },
  },
  armchair: {
    w: 30, h: 34,
    draw(ctx) {
      legs(ctx, [3, 24], 28, 5, EBONY);
      body(ctx, 4, 1, 22, 20, 0x3f6a5c, softBox);
      for (const [x, y] of [[10, 7], [18, 7], [14, 11]]) px(ctx, x, y, 1, 1, tones(BRASS)[3]);
      body(ctx, 7, 16, 16, 8, 0x3f6a5c, softBox, 0.8);
      body(ctx, 5, 23, 20, 7, 0x3f6a5c, undefined, -0.8);
      body(ctx, 1, 12, 7, 18, 0x3f6a5c, softBox, 0.4);
      body(ctx, 22, 12, 7, 18, 0x3f6a5c, softBox, -0.4);
    },
  },
  piano: {
    w: 50, h: 42,
    draw(ctx) {
      legs(ctx, [4, 43], 34, 7, EBONY);
      cabinet(ctx, 1, 2, 48, 26, 6, EBONY);
      px(ctx, 15, 11, 20, 9, tones(EBONY)[0]);
      body(ctx, 17, 10, 16, 9, LINEN);
      for (let i = 0; i < 3; i++) px(ctx, 19, 12 + i * 2, 12, 1, '#8a7070');
      candle(ctx, 6, 8, 5);
      candle(ctx, 41, 8, 5);
      cabinet(ctx, 1, 26, 48, 10, 6, EBONY);
      px(ctx, 4, 27, 42, 5, '#f6ecd8');
      for (let x = 7; x < 45; x += 3) px(ctx, x, 27, 1, 5, '#b8a498');
      for (let x = 6; x < 44; x += 3) if ((x / 3) % 7 > 1) px(ctx, x, 27, 2, 3, '#1c1018');
    },
  },
  fireplace: {
    w: 56, h: 46,
    draw(ctx) {
      cabinet(ctx, 3, 4, 50, 41, 5, STONE);
      body(ctx, 1, 2, 54, 6, WALNUT, undefined, 0.5);
      const t = tones(STONE);
      for (let y = 13; y < 44; y += 6) for (let x = (y % 12 === 1 ? 4 : 9); x < 52; x += 11) px(ctx, x, y, Math.min(8, 52 - x), 1, t[0]);
      body(ctx, 13, 17, 30, 28, 0x1c1018, (u, v) => v > -0.45 || u * u + Math.pow((v + 0.45) / 0.55, 2) <= 1);
      px(ctx, 16, 41, 24, 3, tones(WALNUT)[1]);
      px(ctx, 19, 38, 18, 3, tones(OAK)[1]);
      for (const [x, h, c] of [[17, 11, '#d8502c'], [22, 17, '#f08a34'], [28, 14, '#ffb648'], [33, 10, '#f08a34'], [25, 9, '#ffe38a'], [29, 7, '#fff4c4']] as const) {
        for (let i = 0; i < h; i++) px(ctx, x + Math.sin(i / 2) * 1.2 + (i / h) * 2, 40 - i, Math.max(1, 6 - (i / h) * 6), 1, c);
      }
      px(ctx, 25, 0, 6, 3, tones(BRASS)[2]);
      candle(ctx, 9, -1 + 4, 0);
      for (const x of [7, 46]) {
        px(ctx, x, 0, 3, 3, tones(BRASS)[3]);
      }
    },
  },
  bed: {
    w: 36, h: 56,
    draw(ctx) {
      cabinet(ctx, 1, 1, 34, 16, 4, WALNUT);
      body(ctx, 2, 12, 32, 38, LINEN);
      cushion(ctx, 5, 12, 26, 10, 0xf6eee2);
      body(ctx, 2, 24, 32, 27, 0x4a5f92);
      body(ctx, 2, 23, 32, 5, LINEN, undefined, 0.5);
      for (let y = 32; y < 49; y += 6) for (let x = 6 + (y % 4); x < 32; x += 8) px(ctx, x, y, 2, 2, tones(0x4a5f92)[4]);
      cabinet(ctx, 1, 48, 34, 7, 3, WALNUT);
    },
  },
  bedRed: {
    w: 36, h: 56,
    draw(ctx) {
      PIECES.bed.draw(ctx, 36, 56);
      body(ctx, 2, 28, 32, 20, WINE);
      for (let y = 32; y < 47; y += 6) px(ctx, 3, y, 30, 1, tones(WINE)[4]);
    },
  },
  bedMaster: {
    w: 56, h: 64,
    draw(ctx) {
      cabinet(ctx, 1, 1, 54, 20, 5, EBONY);
      body(ctx, 20, 7, 16, 9, BRASS, round);
      body(ctx, 23, 9, 10, 5, WINE, round);
      body(ctx, 3, 16, 50, 41, LINEN);
      cushion(ctx, 6, 15, 21, 11, 0xf6eee2);
      cushion(ctx, 29, 15, 21, 11, 0xf6eee2);
      body(ctx, 2, 29, 52, 29, 0x7a2440);
      body(ctx, 2, 28, 52, 5, BRASS, undefined, 0.2);
      for (let y = 38; y < 55; y += 7) for (let x = 7 + (y % 5); x < 52; x += 10) {
        px(ctx, x, y, 3, 1, tones(BRASS)[3]);
        px(ctx, x + 1, y - 1, 1, 3, tones(BRASS)[3]);
      }
      cabinet(ctx, 1, 55, 54, 8, 3, EBONY);
      for (const x of [1, 51]) body(ctx, x, 46, 4, 17, EBONY, undefined, 0.6);
    },
  },
  wardrobe: {
    w: 38, h: 52,
    draw(ctx) {
      cabinet(ctx, 1, 1, 36, 50, 5, WALNUT);
      for (const x of [4, 20]) {
        body(ctx, x, 10, 14, 34, OAK, undefined, -0.4);
        px(ctx, x + 2, 13, 10, 12, tones(WALNUT)[1]);
        px(ctx, x + 2, 29, 10, 12, tones(WALNUT)[1]);
      }
      px(ctx, 17, 27, 1, 3, tones(BRASS)[4]);
      px(ctx, 20, 27, 1, 3, tones(BRASS)[4]);
    },
  },
  barrel: {
    w: 22, h: 28,
    draw(ctx) {
      body(ctx, 1, 4, 20, 23, OAK, (u, v) => Math.abs(u) <= 1 - v * v * 0.18);
      for (let x = 5; x < 20; x += 4) px(ctx, x, 9, 1, 17, tones(OAK)[1]);
      for (const y of [11, 21]) body(ctx, 1, y, 20, 3, 0x6a6a80);
      body(ctx, 2, 1, 18, 8, WALNUT, round, 0.6);
      px(ctx, 8, 4, 5, 1, tones(WALNUT)[0]);
    },
  },
  wineRack: {
    w: 50, h: 44,
    draw(ctx) {
      cabinet(ctx, 1, 1, 48, 42, 5, WALNUT);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const x = 4 + c * 11;
        const y = 9 + r * 11;
        px(ctx, x, y, 9, 9, '#1c1018');
        if ((r * 4 + c) % 5 === 3) continue;
        body(ctx, x + 1, y + 1, 7, 7, r % 2 ? 0x3f6a4a : 0x6a2438, round);
        px(ctx, x + 3, y + 3, 3, 3, tones(OAK)[3]);
      }
    },
  },
  trainSeat: {
    w: 56, h: 40,
    draw(ctx) {
      cabinet(ctx, 1, 4, 54, 20, 4, WALNUT);
      for (const x of [5, 30]) body(ctx, x, 8, 21, 14, 0x3f6a4a, softBox, 0.2);
      body(ctx, 2, 22, 52, 8, 0x3f6a4a, softBox, 0.7);
      cabinet(ctx, 1, 29, 54, 10, 2, WALNUT);
      for (const x of [1, 27, 52]) body(ctx, x, 14, 3, 24, OAK, undefined, 0.3);
    },
  },
  boiler: {
    w: 98, h: 64,
    draw(ctx) {
      body(ctx, 1, 8, 96, 46, 0x4a4656, softBox);
      for (const x of [16, 44, 78]) body(ctx, x, 8, 4, 46, 0x6a6478, undefined, 0.3);
      body(ctx, 4, 50, 90, 13, 0x2c2834);
      body(ctx, 34, 30, 30, 26, 0x1c1018, softBox);
      for (let i = 0; i < 7; i++) px(ctx, 38 + i * 3.4, 46 - (i % 3) * 3, 3, 8 + (i % 3) * 3, i % 2 ? '#ffb648' : '#e8602c');
      px(ctx, 36, 54, 26, 1, '#ffe08a');
      for (const x of [14, 82]) {
        body(ctx, x - 5, 16, 11, 11, LINEN, round);
        px(ctx, x, 18, 1, 4, '#9a2a24');
      }
      for (const [x, h] of [[24, 14], [70, 18], [76, 12]]) {
        px(ctx, x, 56 - h, 2, h, tones(BRASS)[3]);
        body(ctx, x - 1, 53 - h, 4, 4, 0xb23a3a, round);
      }
      body(ctx, 44, 0, 10, 10, 0x4a4656);
    },
  },
  mailRack: {
    w: 58, h: 50,
    draw(ctx) {
      cabinet(ctx, 1, 1, 56, 48, 4, OAK);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
        px(ctx, 4 + c * 10.4, 7 + r * 10, 9, 8, '#1c1018');
        if ((r * 5 + c * 3) % 4 !== 1) px(ctx, 5 + c * 10.4, 9 + r * 10 + (c % 2), 7, 6 - (c % 2), [tones(LINEN)[3], tones(LINEN)[2], '#c8a888'][(r + c) % 3]);
        if ((r + c * 2) % 7 === 3) px(ctx, 9 + c * 10.4, 11 + r * 10, 2, 2, '#a8283a');
      }
    },
  },
  coal: {
    w: 50, h: 34,
    draw(ctx) {
      body(ctx, 2, 6, 46, 27, 0x2c2a34, (u, v) => u * u * 0.9 + Math.pow(Math.min(0, v), 2) <= 0.95);
      for (let i = 0; i < 34; i++) {
        const [x, y] = [6 + ((i * 17) % 37), 12 + ((i * 23) % 19)];
        body(ctx, x, y, 5, 4, i % 3 ? 0x3a3844 : 0x55525f, softBox, i % 4 ? 0 : 0.7);
      }
    },
  },
  stool: {
    w: 14, h: 18,
    draw(ctx) {
      legs(ctx, [2, 9], 6, 11, WALNUT);
      body(ctx, 1, 2, 12, 6, WINE, round, 0.4);
    },
  },
  crate: {
    w: 24, h: 26,
    draw(ctx) {
      cabinet(ctx, 1, 1, 22, 24, 9, OAK);
      const t = tones(OAK);
      px(ctx, 1, 15, 22, 2, t[3]);
      px(ctx, 1, 22, 22, 2, t[3]);
      for (let i = 0; i < 7; i++) px(ctx, 4 + i * 2, 21 - i * 0.7, 3, 1, t[4]);
      for (const x of [2, 20]) px(ctx, x, 11, 2, 13, t[2]);
    },
  },
  sack: {
    w: 20, h: 20,
    draw(ctx) {
      body(ctx, 1, 5, 18, 14, 0xc2a478, softBox);
      body(ctx, 6, 1, 8, 6, 0xc2a478, softBox, 0.4);
      px(ctx, 6, 6, 8, 1, tones(WALNUT)[1]);
      px(ctx, 6, 12, 7, 1, tones(0xc2a478)[1]);
      px(ctx, 8, 14, 5, 1, tones(0xc2a478)[1]);
    },
  },
  counter: {
    w: 98, h: 34,
    draw(ctx) {
      cabinet(ctx, 1, 6, 96, 27, 12, OAK);
      body(ctx, 1, 6, 96, 11, 0xc8c4d0, undefined, 0.3);
      for (let i = 0; i < 4; i++) {
        body(ctx, 4 + i * 24, 21, 20, 10, WALNUT);
        px(ctx, 13 + i * 24, 22, 3, 1, tones(BRASS)[4]);
      }
      body(ctx, 8, 8, 20, 7, 0x6a6a80, softBox, -0.6);
      px(ctx, 17, 3, 2, 6, tones(BRASS)[3]);
      px(ctx, 17, 3, 5, 1, tones(BRASS)[4]);
      body(ctx, 38, 5, 9, 9, 0xb5653f, softBox);
      body(ctx, 49, 3, 7, 11, 0x4a7a8a, softBox);
      body(ctx, 58, 6, 8, 8, LINEN, softBox);
      body(ctx, 72, 9, 18, 6, OAK, undefined, 0.6);
      body(ctx, 75, 7, 8, 5, 0xd87038, round);
      px(ctx, 85, 9, 1, 5, '#e8e8f4');
    },
  },
  stove: {
    w: 34, h: 42,
    draw(ctx) {
      body(ctx, 12, 0, 8, 12, 0x5a5468);
      cabinet(ctx, 1, 10, 32, 31, 11, 0x5a5468);
      for (const x of [5, 19]) {
        body(ctx, x, 12, 10, 7, 0x2c2434, round);
        px(ctx, x + 3, 14, 4, 2, '#d8502c');
      }
      body(ctx, 4, 6, 12, 10, 0xb06a44, softBox);
      px(ctx, 5, 7, 10, 2, '#d8a060');
      body(ctx, 7, 26, 20, 11, 0x1c1018);
      for (let i = 0; i < 5; i++) px(ctx, 9 + i * 4, 32 - (i % 2) * 2, 2, 4 + (i % 2) * 2, i % 2 ? '#ffb648' : '#e8602c');
      px(ctx, 7, 24, 20, 1, tones(BRASS)[3]);
    },
  },
  plant: {
    w: 24, h: 38,
    draw(ctx) {
      for (const [dx, dy, l] of [[-9, -10, 1], [8, -12, 1], [-6, -18, 1], [5, -19, 1], [0, -21, 1], [-10, -4, 0], [9, -5, 0]]) {
        for (let i = 0; i <= 12; i++) {
          const k = i / 12;
          px(ctx, 11 + dx * k, 24 + dy * Math.sin(k * 1.7), 3 - Math.abs(k - 0.5) * 2, 2, tones(LEAF)[l ? (i % 4 ? 2 : 4) : 1]);
        }
      }
      pot(ctx, 6, 24, 12, 13);
    },
  },
  bush: { w: 26, h: 34, draw(ctx) { foliage(ctx, 13, 12, 12, 11, 0x4a8a50); pot(ctx, 7, 21, 12, 12, 0x5a6a92); } },
  candelabra: {
    w: 20, h: 42,
    draw(ctx) {
      const t = tones(BRASS);
      px(ctx, 9, 12, 2, 26, t[2]);
      px(ctx, 9, 12, 1, 26, t[4]);
      body(ctx, 4, 37, 12, 4, BRASS, softBox);
      body(ctx, 7, 22, 6, 5, BRASS, round);
      px(ctx, 3, 14, 14, 2, t[2]);
      for (const [x, y] of [[2, 6], [8, 3], [15, 6]]) {
        px(ctx, x - 1, y + 6, 5, 2, t[3]);
        candle(ctx, x, y, 6);
      }
    },
  },
  councilTable: {
    w: 150, h: 70,
    draw(ctx) {
      body(ctx, 60, 44, 30, 24, EBONY, undefined, -0.6);
      body(ctx, 2, 14, 146, 50, WALNUT, round, -1);
      body(ctx, 2, 7, 146, 50, OAK, round, 0.1);
      body(ctx, 10, 10, 130, 43, WALNUT, round, 0.4);
      body(ctx, 14, 12, 122, 39, OAK, round, 0.2);
      for (let i = 0; i < 9; i++) px(ctx, 28 + i * 11, 18 + ((i * 13) % 26), 12, 1, tones(OAK)[1]);
      body(ctx, 63, 21, 24, 18, BRASS, round, -0.4);
      body(ctx, 66, 23, 18, 14, WINE, round);
      for (const x of [40, 108]) {
        body(ctx, x - 5, 30, 13, 5, BRASS, round);
        candle(ctx, x, 19, 12);
      }
      for (const [x, y] of [[30, 38], [56, 44], [90, 44], [116, 38], [54, 14], [92, 14]]) body(ctx, x, y, 7, 4, LINEN);
    },
  },
  altar: {
    w: 60, h: 44,
    draw(ctx) {
      cabinet(ctx, 2, 12, 56, 31, 11, STONE);
      body(ctx, 14, 12, 32, 26, LINEN);
      px(ctx, 14, 35, 32, 2, tones(BRASS)[3]);
      px(ctx, 29, 24, 2, 9, tones(BRASS)[2]);
      px(ctx, 26, 26, 8, 2, tones(BRASS)[2]);
      body(ctx, 23, 13, 14, 8, 0xd8c8a8);
      px(ctx, 30, 13, 1, 8, '#8a7070');
      for (const x of [7, 50]) candle(ctx, x, 5, 9);
      px(ctx, 29, 0, 3, 13, tones(BRASS)[3]);
      px(ctx, 25, 3, 11, 3, tones(BRASS)[3]);
    },
  },
  pew: {
    w: 46, h: 24,
    draw(ctx) {
      body(ctx, 2, 6, 42, 6, OAK, undefined, 0.6);
      cabinet(ctx, 1, 10, 44, 13, 3, WALNUT);
      for (const x of [1, 41]) body(ctx, x, 4, 4, 19, WALNUT, undefined, 0.4);
      px(ctx, 8, 16, 30, 1, tones(WALNUT)[3]);
    },
  },
  statue: {
    w: 26, h: 52,
    draw(ctx) {
      cabinet(ctx, 2, 38, 22, 13, 4, STONE);
      body(ctx, 6, 14, 14, 26, 0xb4b4c8, (u, v) => Math.abs(u) <= 0.55 + (v + 1) * 0.22);
      body(ctx, 8, 3, 10, 11, 0xb4b4c8, round);
      body(ctx, 1, 10, 8, 20, 0xa0a0b8, (u, v) => u > v * 0.7 - 0.5);
      body(ctx, 17, 10, 8, 20, 0x8a8aa4, (u, v) => -u > v * 0.7 - 0.5);
      px(ctx, 11, 8, 1, 1, tones(STONE)[0]);
      px(ctx, 14, 8, 1, 1, tones(STONE)[0]);
      for (const x of [10, 14]) px(ctx, x, 22, 1, 16, tones(STONE)[1]);
    },
  },
  tomb: {
    w: 26, h: 36,
    draw(ctx) {
      body(ctx, 1, 29, 24, 6, STONE, undefined, -0.4);
      body(ctx, 3, 1, 20, 30, STONE, (u, v) => v > -0.35 || u * u + Math.pow((v + 0.35) / 0.65, 2) <= 1);
      const t = tones(STONE);
      px(ctx, 12, 7, 2, 9, t[0]);
      px(ctx, 9, 10, 8, 2, t[0]);
      px(ctx, 7, 20, 12, 1, t[0]);
      px(ctx, 9, 23, 8, 1, t[0]);
      px(ctx, 3, 29, 5, 2, tones(LEAF)[1]);
    },
  },
  sarcophagus: {
    w: 66, h: 42,
    draw(ctx) {
      cabinet(ctx, 1, 6, 64, 35, 20, STONE);
      body(ctx, 5, 8, 56, 16, 0xa4a4b8, softBox, 0.3);
      body(ctx, 14, 11, 9, 9, 0xb4b4c8, round);
      body(ctx, 22, 12, 30, 7, 0xb4b4c8, softBox);
      px(ctx, 28, 15, 18, 1, tones(STONE)[0]);
      for (let x = 6; x < 60; x += 11) px(ctx, x, 30, 8, 7, tones(STONE)[0]);
      body(ctx, 40, 8, 12, 8, 0xd8c8a8);
      px(ctx, 48, 13, 2, 2, '#a02030');
    },
  },
  fountain: {
    w: 66, h: 56,
    draw(ctx) {
      body(ctx, 1, 25, 64, 30, STONE, round, -0.6);
      body(ctx, 1, 20, 64, 28, STONE, round, 0.4);
      body(ctx, 6, 23, 54, 21, 0x4a7ab0, round);
      for (const [x, y, w] of [[14, 30, 9], [40, 27, 11], [24, 38, 12], [44, 36, 7]]) px(ctx, x, y, w, 1, '#b8dcf4');
      body(ctx, 28, 12, 10, 24, STONE);
      body(ctx, 19, 8, 28, 10, STONE, round, 0.4);
      body(ctx, 23, 9, 20, 5, 0x6aa0d0, round);
      for (let i = 0; i < 11; i++) {
        px(ctx, 32 - i * 0.9, 4 + i * i * 0.12, 1, 2, '#d8f0ff');
        px(ctx, 33 + i * 0.9, 4 + i * i * 0.12, 1, 2, '#d8f0ff');
      }
    },
  },
  tree: {
    w: 52, h: 70,
    draw(ctx) {
      body(ctx, 22, 42, 9, 27, WALNUT);
      px(ctx, 18, 66, 17, 3, tones(WALNUT)[1]);
      foliage(ctx, 26, 25, 25, 24, 0x4f8a48, 11);
      foliage(ctx, 18, 18, 13, 12, 0x64a054, 7);
    },
  },
  treeRed: {
    w: 52, h: 70,
    draw(ctx) {
      body(ctx, 22, 42, 9, 27, WALNUT);
      foliage(ctx, 26, 25, 25, 24, 0xb0502e, 11);
      foliage(ctx, 18, 18, 13, 12, 0xd07838, 7);
    },
  },
  hedge: { w: 50, h: 26, draw(ctx) { body(ctx, 1, 2, 48, 23, 0x3f7a44, softBox); for (let i = 0; i < 40; i++) px(ctx, 4 + ((i * 17) % 42), 4 + ((i * 11) % 18), 2, 1, tones(0x3f7a44)[i % 3 ? 3 : 0]); } },
  flowerbed: {
    w: 48, h: 26,
    draw(ctx) {
      body(ctx, 1, 6, 46, 19, 0x6a4430, softBox);
      for (let i = 0; i < 12; i++) {
        const x = 5 + (i % 6) * 7 + (i > 5 ? 2 : 0);
        const y = 5 + (i > 5 ? 8 : 0);
        px(ctx, x + 1, y + 3, 1, 5, tones(LEAF)[2]);
        px(ctx, x - 1, y + 5, 2, 1, tones(LEAF)[3]);
        const c = tones([0xd84a5a, 0xf0c04c, 0xc878d0][i % 3]);
        px(ctx, x, y, 3, 3, c[2]);
        px(ctx, x, y, 1, 1, c[4]);
        px(ctx, x + 1, y + 1, 1, 1, '#fff0b0');
      }
    },
  },
  seedTable: {
    w: 66, h: 40,
    draw(ctx) {
      legs(ctx, [4, 58], 28, 11, OAK);
      cabinet(ctx, 1, 14, 64, 18, 12, OAK);
      [0x5f9a4a, 0x86b850, 0x4a8a6a, 0xa8c050].forEach((c, i) => {
        foliage(ctx, 10 + i * 15, 9, 7, 7, c, 5);
        pot(ctx, 6 + i * 15, 14, 8, 7);
      });
    },
  },
  easel: {
    w: 28, h: 44,
    draw(ctx) {
      legs(ctx, [3, 22], 12, 32, OAK);
      px(ctx, 13, 30, 2, 13, tones(OAK)[1]);
      px(ctx, 2, 28, 24, 2, tones(OAK)[3]);
      body(ctx, 4, 3, 20, 25, 0xe8dcc4);
      body(ctx, 6, 5, 16, 14, 0x5a6a9a);
      body(ctx, 6, 14, 16, 11, 0x3f6a44);
      body(ctx, 11, 9, 7, 12, 0x2c1c2c);
    },
  },
  telescope: {
    w: 46, h: 54,
    draw(ctx) {
      for (let i = 0; i < 24; i++) {
        px(ctx, 22 - i * 0.55, 28 + i, 2, 1, tones(WALNUT)[3]);
        px(ctx, 24 + i * 0.55, 28 + i, 2, 1, tones(WALNUT)[1]);
        px(ctx, 23, 28 + i, 2, 1, tones(WALNUT)[2]);
      }
      for (let i = 0; i < 34; i++) {
        const w = i < 10 ? 6 : i < 26 ? 8 : 10;
        const t = tones(BRASS);
        for (let k = 0; k < w; k++) px(ctx, 6 + i, 30 - i * 0.75 + k - w / 2, 1, 1, t[k < 2 ? 4 : k < w / 2 ? 3 : k < w - 2 ? 2 : 0]);
        if (i === 10 || i === 26) px(ctx, 6 + i, 30 - i * 0.75 - w / 2, 1, w, t[0]);
      }
      px(ctx, 39, 0, 3, 9, '#a8c8ff');
    },
  },
  globe: {
    w: 26, h: 34,
    draw(ctx) {
      legs(ctx, [6, 17], 22, 11, WALNUT);
      px(ctx, 4, 21, 18, 2, tones(BRASS)[2]);
      body(ctx, 4, 2, 18, 18, 0x4a7a9a, round);
      for (const [x, y, w, h] of [[8, 6, 5, 4], [12, 9, 4, 6], [6, 12, 3, 3]]) body(ctx, x, y, w, h, 0x9a8a4a);
      px(ctx, 12, 0, 2, 2, tones(BRASS)[4]);
    },
  },
  billiard: {
    w: 84, h: 48,
    draw(ctx) {
      legs(ctx, [6, 40, 74], 34, 13, WALNUT);
      cabinet(ctx, 1, 1, 82, 38, 30, WALNUT);
      body(ctx, 6, 5, 72, 23, 0x2f7a54, undefined, 0.2);
      for (const x of [5, 41, 76]) for (const y of [4, 26]) px(ctx, x, y, 3, 3, '#140c14');
      for (const [x, y, c] of [[20, 14, '#f8f4ea'], [52, 12, '#c43c4a'], [56, 15, '#ffd257'], [56, 9, '#4a68b8'], [60, 12, '#2c2438'], [34, 21, '#d6a548']] as const) {
        px(ctx, x, y, 3, 3, c);
        px(ctx, x, y, 1, 1, '#ffffff');
      }
      for (let i = 0; i < 30; i++) px(ctx, 24 + i, 23 - i * 0.15, 1, 1, tones(OAK)[4]);
    },
  },
  cueRack: {
    w: 34, h: 24,
    draw(ctx) {
      body(ctx, 1, 3, 32, 19, WALNUT);
      for (let i = 0; i < 6; i++) {
        px(ctx, 5 + i * 5, 1, 1, 21, tones(OAK)[4]);
        px(ctx, 5 + i * 5, 15, 1, 7, tones(EBONY)[1]);
      }
      px(ctx, 1, 9, 32, 1, tones(BRASS)[3]);
    },
  },
  stage: {
    w: 164, h: 84,
    draw(ctx) {
      body(ctx, 2, 6, 160, 58, 0x2a1626);
      for (let x = 2; x < 162; x++) {
        const side = Math.min(x - 2, 161 - x);
        const long = side < 34 ? 60 - Math.abs(Math.sin(x * 0.35)) * 2 : 12 + Math.abs(Math.sin((x - 34) / 12)) * 6;
        px(ctx, x, 6, 1, long, tones(WINE)[x % 6 < 2 ? 3 : x % 6 < 4 ? 2 : 0]);
      }
      px(ctx, 2, 3, 160, 4, tones(BRASS)[2]);
      px(ctx, 2, 3, 160, 1, tones(BRASS)[4]);
      cabinet(ctx, 1, 60, 162, 23, 9, OAK);
      for (let i = 0; i < 9; i++) {
        px(ctx, 14 + i * 17, 70, 5, 4, tones(BRASS)[1]);
        px(ctx, 15 + i * 17, 70, 3, 2, '#ffe9a0');
      }
      for (let y = 14; y < 60; y++) px(ctx, 82 - (y - 14) * 0.34, y, (y - 14) * 0.68, 1, (y + 1) % 3 ? 'rgba(255,220,150,0.12)' : 'rgba(255,220,150,0.2)');
    },
  },
  pond: {
    w: 164, h: 82,
    draw(ctx) {
      body(ctx, 1, 1, 162, 80, 0x6a6878, round);
      body(ctx, 6, 5, 152, 71, 0x2c4a78, round);
      const water = tones(0x4a78a8);
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4;
        const r = Math.sqrt(i / 46) * 0.86;
        px(ctx, 82 + Math.cos(a) * 72 * r, 40 + Math.sin(a) * 32 * r, 5 + (i % 4) * 2, 1, water[i % 3 ? 2 : 4]);
      }
      for (const [x, y] of [[38, 30], [46, 36], [112, 52], [122, 47], [104, 24]]) {
        body(ctx, x, y, 9, 5, 0x5f9a4a, round);
        px(ctx, x + 4, y, 2, 2, '#f2b0c4');
      }
      for (let i = 0; i < 8; i++) px(ctx, 20 + i * 2, 54 - (i * 7) % 16, 1, 16, tones(LEAF)[i % 2 ? 1 : 3]);
    },
  },
  lamp: {
    w: 12, h: 48,
    draw(ctx) {
      px(ctx, 5, 12, 2, 34, tones(EBONY)[2]);
      px(ctx, 5, 12, 1, 34, tones(EBONY)[4]);
      px(ctx, 3, 44, 6, 3, tones(EBONY)[1]);
      px(ctx, 2, 3, 8, 10, '#ffcf72');
      px(ctx, 4, 4, 3, 7, '#fff4c8');
      px(ctx, 1, 2, 10, 2, tones(EBONY)[2]);
      px(ctx, 3, 0, 6, 2, tones(EBONY)[3]);
      px(ctx, 1, 12, 10, 1, tones(EBONY)[1]);
    },
  },
  stall: {
    w: 56, h: 56,
    draw(ctx) {
      px(ctx, 3, 4, 50, 46, '#140c10');
      // Cavalo de frente para o cocho
      body(ctx, 17, 12, 20, 26, 0x6a4030, (u, v) => Math.abs(u) < 0.95 - Math.max(0, v) * 0.35);
      body(ctx, 20, 30, 14, 9, 0x8a6050, softBox);
      px(ctx, 17, 7, 4, 7, tones(0x6a4030)[2]);
      px(ctx, 32, 7, 4, 7, tones(0x6a4030)[1]);
      px(ctx, 24, 6, 6, 14, tones(EBONY)[1]);
      px(ctx, 19, 20, 2, 3, '#0a0608');
      px(ctx, 33, 20, 2, 3, '#0a0608');
      px(ctx, 19, 20, 1, 1, '#ffffff');
      px(ctx, 26, 21, 2, 10, tones(LINEN)[2]);
      for (const x of [22, 30]) px(ctx, x, 34, 2, 2, '#2a1614');
      legs(ctx, [1, 52], 2, 53, OAK);
      cabinet(ctx, 1, 40, 54, 15, 4, OAK);
      px(ctx, 1, 2, 54, 3, tones(OAK)[2]);
      for (let i = 0; i < 12; i++) px(ctx, 6 + i * 4, 38 - (i % 3), 3, 3, tones(BRASS)[i % 2 ? 2 : 3]);
    },
  },
  hay: {
    w: 36, h: 28,
    draw(ctx) {
      body(ctx, 1, 6, 34, 21, 0xc8a044, softBox);
      for (let i = 0; i < 60; i++) px(ctx, 3 + (i * 13) % 30, 7 + (i * 7) % 18, 3, 1, tones(0xc8a044)[(i * 5) % 5]);
      px(ctx, 11, 6, 1, 21, tones(WALNUT)[1]);
      px(ctx, 24, 6, 1, 21, tones(WALNUT)[1]);
    },
  },
  boat: {
    w: 92, h: 38,
    draw(ctx) {
      body(ctx, 1, 8, 90, 28, WALNUT, (u, v) => Math.pow(Math.abs(u), 2.6) + Math.max(0, v) * 0.55 <= 1);
      body(ctx, 7, 8, 78, 12, 0x2a1a1c, (u, v) => Math.pow(Math.abs(u), 2.6) + Math.max(0, v) * 0.8 <= 1);
      for (const x of [26, 46, 64]) cabinet(ctx, x, 9, 8, 8, 5, OAK);
      for (const y of [22, 28]) px(ctx, 10 + (y - 22), y, 72 - (y - 22) * 2, 1, tones(WALNUT)[0]);
      for (let i = 0; i < 62; i++) px(ctx, 14 + i, 9 - i * 0.12, 1, 2, tones(OAK)[4]);
      px(ctx, 74, 0, 12, 4, tones(OAK)[3]);
    },
  },
  washtub: {
    w: 40, h: 30,
    draw(ctx) {
      body(ctx, 1, 8, 38, 21, 0x8a94a8, softBox);
      body(ctx, 4, 4, 32, 10, 0x4a6a8a, round);
      for (const [x, y, r] of [[8, 2, 7], [15, 0, 8], [23, 2, 7], [19, 5, 6]]) body(ctx, x, y, r, r - 1, 0xf4f4fa, round);
      px(ctx, 1, 18, 38, 1, tones(0x8a94a8)[0]);
    },
  },
  line: {
    w: 72, h: 46,
    draw(ctx) {
      legs(ctx, [1, 68], 2, 43, OAK);
      px(ctx, 2, 5, 68, 1, tones(LINEN)[1]);
      for (const [x, w, h, c] of [[7, 17, 28, LINEN], [27, 12, 20, 0x8a9ac8], [42, 22, 31, LINEN]] as const) {
        body(ctx, x, 5, w, h, c);
        for (let i = 3; i < w; i += 5) px(ctx, x + i, 8, 1, h - 5, tones(c)[1]);
        px(ctx, x + 2, 3, 1, 4, tones(OAK)[4]);
        px(ctx, x + w - 3, 3, 1, 4, tones(OAK)[4]);
      }
    },
  },
  medCabinet: {
    w: 40, h: 46,
    draw(ctx) {
      cabinet(ctx, 1, 1, 38, 44, 5, 0xc8c4bc);
      px(ctx, 4, 9, 32, 21, '#1c2430');
      for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
        const c = [0x8a4a3a, 0x4a7a6a, 0xc8a050, 0x5a6a9a][(i + r) % 4];
        body(ctx, 5 + i * 4, 12 + r * 10, 3, 7, c);
        px(ctx, 6 + i * 4, 11 + r * 10, 1, 1, '#f2e6cc');
      }
      px(ctx, 17, 33, 6, 2, '#b02c3c');
      px(ctx, 19, 31, 2, 6, '#b02c3c');
    },
  },
  screen: {
    w: 52, h: 44,
    draw(ctx) {
      for (let i = 0; i < 3; i++) {
        body(ctx, 1 + i * 17, 2 + (i % 2) * 2, 16, 38, 0x7a8a8a);
        body(ctx, 3 + i * 17, 5 + (i % 2) * 2, 12, 30, LINEN, undefined, i % 2 ? -0.6 : 0.2);
      }
    },
  },
  bench: {
    w: 48, h: 24,
    draw(ctx) {
      legs(ctx, [4, 41], 12, 11, EBONY);
      body(ctx, 1, 1, 46, 7, OAK);
      cabinet(ctx, 1, 10, 46, 8, 5, OAK);
    },
  },
  safe: {
    w: 34, h: 38,
    draw(ctx) {
      cabinet(ctx, 1, 1, 24, 36, 5, 0x5a6078);
      px(ctx, 4, 9, 18, 24, '#1c1018');
      px(ctx, 4, 21, 18, 1, tones(0x5a6078)[3]);
      body(ctx, 7, 28, 5, 4, LINEN);
      px(ctx, 14, 19, 4, 2, tones(BRASS)[3]);
      body(ctx, 24, 6, 9, 30, 0x5a6078, undefined, 0.6);
      body(ctx, 26, 17, 5, 8, BRASS, round);
    },
  },
  clock: {
    w: 20, h: 52,
    draw(ctx) {
      cabinet(ctx, 1, 2, 18, 49, 4, WALNUT);
      body(ctx, 3, 7, 14, 14, LINEN, round, 0.5);
      px(ctx, 10, 9, 1, 5, OUTLINE);
      px(ctx, 10, 14, 4, 1, OUTLINE);
      px(ctx, 5, 25, 10, 20, '#1c1018');
      px(ctx, 10, 26, 1, 11, tones(BRASS)[3]);
      body(ctx, 7, 36, 7, 7, BRASS, round);
    },
  },
  // --- Peças de parede ---
  window: {
    w: 30, h: 26,
    draw(ctx) {
      body(ctx, 5, 1, 20, 24, OAK);
      for (let y = 3; y < 23; y++) px(ctx, 7, y, 16, 1, y < 9 ? '#5a74c0' : y < 16 ? '#3c4f94' : '#2a3568');
      px(ctx, 14, 3, 2, 20, tones(OAK)[2]);
      px(ctx, 7, 12, 16, 1, tones(OAK)[2]);
      px(ctx, 9, 5, 1, 5, '#b8ccff');
      px(ctx, 18, 14, 1, 5, '#8aa4e8');
      for (const x of [1, 23]) {
        body(ctx, x, 1, 6, 24, WINE);
        px(ctx, x + 2, 2, 1, 22, tones(WINE)[0]);
      }
      px(ctx, 0, 0, 30, 2, tones(BRASS)[2]);
    },
  },
  painting: {
    w: 24, h: 20,
    draw(ctx) {
      body(ctx, 1, 1, 22, 18, BRASS);
      for (let y = 4; y < 16; y++) px(ctx, 4, y, 16, 1, y < 9 ? '#8a98b8' : y < 11 ? '#c8a878' : '#4a6a4a');
      body(ctx, 7, 7, 7, 6, 0x4a3a50, (u, v) => Math.abs(u) <= (v + 1.3) * 0.6);
    },
  },
  portrait: {
    w: 20, h: 24,
    draw(ctx) {
      body(ctx, 1, 1, 18, 22, BRASS);
      px(ctx, 4, 4, 12, 16, '#2c2028');
      body(ctx, 5, 13, 10, 7, 0x3a4a6a, softBox);
      body(ctx, 7, 6, 6, 8, 0xd8a888, round);
      px(ctx, 7, 5, 6, 2, '#b8b0b8');
    },
  },
  mirror: {
    w: 20, h: 25,
    draw(ctx) {
      body(ctx, 1, 1, 18, 23, BRASS, round);
      body(ctx, 4, 4, 12, 17, 0x9ab4d0, round, 0.3);
      for (let i = 0; i < 6; i++) px(ctx, 7 + i, 13 - i, 1, 1, '#f0f8ff');
    },
  },
  banner: {
    w: 18, h: 26,
    draw(ctx) {
      px(ctx, 1, 1, 16, 2, tones(BRASS)[3]);
      body(ctx, 2, 3, 14, 22, WINE, (u, v) => v < 0.7 || Math.abs(u) > (v - 0.7) * 3);
      body(ctx, 5, 8, 8, 8, BRASS, round);
      px(ctx, 8, 9, 2, 6, tones(WINE)[1]);
    },
  },
  doorWall: {
    w: 26, h: 26,
    draw(ctx) {
      body(ctx, 1, 1, 24, 25, OAK);
      body(ctx, 4, 4, 18, 22, WALNUT);
      for (const x of [6, 14]) for (const [y, h] of [[6, 8], [16, 8]]) px(ctx, x, y, 6, h, tones(WALNUT)[0]);
      px(ctx, 19, 15, 2, 2, tones(BRASS)[4]);
    },
  },
  doorMain: {
    w: 48, h: 27,
    draw(ctx) {
      body(ctx, 1, 1, 46, 26, OAK, undefined, 0.3);
      for (const x of [5, 25]) {
        body(ctx, x, 4, 18, 23, WALNUT);
        px(ctx, x + 3, 7, 12, 7, '#4a5fa0');
        px(ctx, x + 4, 8, 3, 1, '#b8ccff');
        px(ctx, x + 3, 17, 12, 8, tones(WALNUT)[0]);
      }
      px(ctx, 21, 16, 1, 4, tones(BRASS)[4]);
      px(ctx, 26, 16, 1, 4, tones(BRASS)[4]);
    },
  },
  torch: {
    w: 12, h: 22,
    draw(ctx) {
      px(ctx, 4, 10, 4, 10, tones(WALNUT)[2]);
      px(ctx, 2, 9, 8, 3, tones(BRASS)[2]);
      for (let i = 0; i < 8; i++) px(ctx, 6 - (4 - i / 2) * 0.8, 9 - i, Math.max(1, (4 - i / 2) * 1.6), 1, i < 3 ? '#f08a34' : i < 6 ? '#ffb648' : '#ffe38a');
    },
  },
  pans: {
    w: 40, h: 20,
    draw(ctx) {
      px(ctx, 1, 2, 38, 2, tones(EBONY)[2]);
      [0xb06a44, 0x6a6a80, 0xb06a44, 0x6a6a80].forEach((c, i) => {
        px(ctx, 5 + i * 9, 4, 1, 5, tones(c)[1]);
        body(ctx, 2 + i * 9, 8, 8, 8 + (i % 2) * 2, c, round);
      });
    },
  },
  chairFront: chairFront(WINE),
  chairBack: chairBack(WINE),
  chairLeft: chairSide(WINE, false),
  chairRight: chairSide(WINE, true),
};

const PATTERNS: Record<string, [w: number, h: number, draw: (ctx: Ctx) => void]> = {
  // Alvenaria escura das paredes, vista por cima
  /** Madeira envernizada com friso de latão: a parede de um vagão. */
  panel: [32, 32, (ctx) => {
    const t = tones(0x5a2f26);
    for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) px(ctx, x, y, 1, 1, t[x % 8 === 0 ? 0 : x % 8 === 1 ? 3 : (x * 7 + y * 3) % 23 === 0 ? 1 : 2]);
    for (const y of [3, 19]) {
      px(ctx, 0, y, 32, 1, tones(BRASS)[2]);
      px(ctx, 0, y + 1, 32, 1, t[0]);
    }
    for (const x of [4, 20]) for (const y of [7, 23]) px(ctx, x, y, 2, 2, tones(BRASS)[1]);
  }],
  wall: [32, 32, (ctx) => {
    const t = tones(0x7a5646);
    px(ctx, 0, 0, 32, 32, t[1]);
    for (let y = 0; y < 32; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < 32; x += 16) {
      body(ctx, Math.max(0, x), y, Math.min(15, 32 - Math.max(0, x)), 7, 0x7a5646, undefined, ((x + y) % 3) * 0.3 - 0.2);
      px(ctx, Math.max(0, x), y, Math.min(15, 32 - Math.max(0, x)), 1, t[3]);
    }
  }],
  exterior: [48, 48, (ctx) => {
    px(ctx, 0, 0, 48, 48, '#14101f');
    for (let i = 0; i < 70; i++) px(ctx, (i * 29) % 48, (i * 41) % 48, 1 + (i % 2), 1, i % 3 ? '#1c1730' : '#0e0b18');
  }],
};

export function furnitureKey(name: string): string {
  return `mobilia-${name}`;
}

export function ensureFurniture(scene: Phaser.Scene): void {
  for (const [name, piece] of Object.entries(PIECES)) {
    if (scene.textures.exists(furnitureKey(name))) continue;
    const canvas = scene.textures.createCanvas(furnitureKey(name), piece.w, piece.h)!;
    paintFurniture(canvas.context, name);
    canvas.refresh();
  }
  for (const [name, [w, h, draw]] of Object.entries(PATTERNS)) {
    if (scene.textures.exists(furnitureKey(name))) continue;
    const canvas = scene.textures.createCanvas(furnitureKey(name), w, h)!;
    draw(canvas.context);
    canvas.refresh();
  }
}

export function pieceNames(): Array<{ name: string; w: number; h: number }> {
  return Object.entries(PIECES).map(([name, { w, h }]) => ({ name, w, h }));
}

export function paintFurniture(ctx: Ctx, name: string): void {
  const { w, h, draw } = PIECES[name];
  ctx.save();
  draw(ctx, w, h);
  ctx.restore();
  const { data } = ctx.getImageData(0, 0, w, h);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
  ctx.fillStyle = OUTLINE;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) ctx.fillRect(x, y, 1, 1);
  }
}

/** Tapete sob medida, com franja, barra e medalhões. */
export function rugKey(scene: Phaser.Scene, w: number, h: number, hex: number): string {
  const key = `tapete-${w}x${h}-${hex}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, w, h)!;
  const ctx = canvas.context;
  const t = tones(hex);
  const gold = tones(BRASS);
  px(ctx, 0, 2, w, h - 4, t[1]);
  for (let x = 1; x < w; x += 3) {
    px(ctx, x, 0, 1, 2, tones(LINEN)[1]);
    px(ctx, x, h - 2, 1, 2, tones(LINEN)[1]);
  }
  px(ctx, 2, 4, w - 4, h - 8, gold[2]);
  px(ctx, 3, 5, w - 6, h - 10, t[0]);
  px(ctx, 6, 8, w - 12, h - 16, gold[1]);
  px(ctx, 7, 9, w - 14, h - 18, t[2]);
  for (let y = 9; y < h - 9; y++) for (let x = 7; x < w - 7; x++) {
    const d = Math.abs(((x - w / 2 + 960) % 24) - 12) + Math.abs(((y - h / 2 + 960) % 24) - 12);
    if (d === 9 || d === 10) px(ctx, x, y, 1, 1, gold[2]);
    else if (d < 3) px(ctx, x, y, 1, 1, t[4]);
    else if ((x + y) % 7 === 0) px(ctx, x, y, 1, 1, t[1]);
  }
  canvas.refresh();
  return key;
}
