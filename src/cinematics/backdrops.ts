import type { Backdrop } from '../data/campaign';
import { Ctx, disc, dither, glow, hill, mansion, pine, PW, rect } from './paint';

/** Cenários da campanha, 268x140: a parte de cima da tela, acima do texto. */
export const BACK_H = 140;
const INK = '#0a0614';

function wall(ctx: Ctx, colors: string[], stripe = 14): void {
  dither(ctx, 0, 0, PW, BACK_H, colors);
  for (let x = 0; x < PW; x += stripe) rect(ctx, x, 0, stripe / 2, BACK_H, 'rgba(0,0,0,0.15)');
}

function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let i = 0; i <= n; i++) rect(ctx, x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, color);
}

const letter = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#1a0e16', '#4a2a22', '#6a3e2a']);
  for (let y = 34; y < BACK_H; y += 13) {
    rect(ctx, 0, y, PW, 1, '#2c1816');
    for (let i = 0; i < 9; i++) rect(ctx, (i * 53 + y * 7) % PW, y + 4 + (i % 5), 16 + (i % 4) * 6, 1, '#7c4c32');
  }
  glow(ctx, 214, 42, 74, '#f0a04c', 0.8);
  // Folha, um pouco torta
  for (let y = 0; y < 92; y++) {
    rect(ctx, 66 + y * 0.09, 27 + y, 104, 1, '#2a1614');
    rect(ctx, 62 + y * 0.09, 23 + y, 104, 1, y < 2 ? '#fff6dc' : y > 88 ? '#c0a080' : '#eedcb8');
  }
  for (let y = 23; y < 115; y++) rect(ctx, 113 + (y - 23) * 0.09, y, 1, 1, '#d2b890');
  for (let r = 0; r < 8; r++) {
    let x = 74 + r * 0.7;
    const end = r === 7 ? 116 : 154 - ((r * 13) % 19);
    while (x < end) {
      const w = 3 + ((Math.floor(x) * 7 + r * 5) % 9);
      for (let i = 0; i < w; i++) rect(ctx, x + i, 34 + r * 9 + (Math.sin(i * 1.9 + r) > 0.2 ? 0 : 1), 1, 1, '#4a2c34');
      x += w + 3;
    }
  }
  // Pena e tinteiro
  line(ctx, 156, 112, 196, 62, 1, '#f4ecdc');
  for (let i = 0; i < 26; i++) line(ctx, 170 + i, 94 - i * 1.25, 176 + i * 0.9, 97 - i * 1.25, 1, i % 4 ? '#e6dcd4' : '#a894a0');
  rect(ctx, 200, 88, 22, 20, '#1c1428');
  rect(ctx, 204, 82, 14, 7, '#34284a');
  rect(ctx, 201, 90, 2, 14, '#6a5a8a');
  // Vela
  rect(ctx, 210, 46, 9, 30, '#f2e2c0');
  rect(ctx, 216, 46, 3, 30, '#c8a888');
  rect(ctx, 203, 75, 23, 4, '#b8883c');
  for (let i = 0; i < 12; i++) rect(ctx, 214 - Math.sin((i / 12) * Math.PI) * 3, 45 - i, Math.sin((i / 12) * Math.PI) * 6 + 1, 1, i < 4 ? '#ffb648' : '#fff0b0');
  // Envelope rasgado
  for (let y = 0; y < 34; y++) rect(ctx, 14 - y * 0.12, 74 + y, 46, 1, y < 1 ? '#fff0d0' : '#d8bc94');
  line(ctx, 14, 75, 36, 92, 1, '#a88460');
  line(ctx, 59, 75, 36, 92, 1, '#a88460');
};

const clock = (ctx: Ctx): void => {
  wall(ctx, ['#0c0818', '#241638', '#140c22']);
  glow(ctx, 134, 70, 92, '#6a4a8a', 0.75);
  // Caixa
  rect(ctx, 78, 0, 112, BACK_H, '#1c0f14');
  rect(ctx, 82, 0, 104, BACK_H, '#4a2a20');
  for (let x = 84; x < 184; x += 7) rect(ctx, x, 0, 1, BACK_H, '#3a2018');
  disc(ctx, 134, 70, 62, '#1c0f14');
  disc(ctx, 134, 70, 60, '#a87c34');
  disc(ctx, 134, 70, 56, '#6a4a20');
  disc(ctx, 134, 70, 54, '#f0e2c0');
  for (let i = 0; i < 400; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(i / 400) * 53;
    if (Math.cos(a) * r > 12) rect(ctx, 134 + Math.cos(a) * r, 70 + Math.sin(a) * r, 2, 1, '#d8c4a0');
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    line(ctx, 134 + Math.sin(a) * (long ? 43 : 48), 70 - Math.cos(a) * (long ? 43 : 48), 134 + Math.sin(a) * 50, 70 - Math.cos(a) * 50, long ? 2 : 1, '#2a1620');
  }
  disc(ctx, 134, 70, 17, '#dcc9a4');
  disc(ctx, 134, 70, 15, '#efe0be');
};

const mirror = (ctx: Ctx): void => {
  wall(ctx, ['#0c0814', '#1e1226', '#120a18']);
  for (let y = -66; y <= 66; y++) {
    const half = Math.sqrt(1 - (y / 67) ** 2) * 47;
    rect(ctx, 134 - half - 6, 70 + y, half * 2 + 12, 1, '#8a6428');
    rect(ctx, 134 - half - 4, 70 + y, half * 2 + 6, 1, '#d6a548');
  }
  for (let y = -61; y <= 61; y++) {
    const half = Math.sqrt(1 - (y / 62) ** 2) * 43;
    for (let x = -half; x < half; x++) {
      const light = 0.5 - x / 110 - y / 190;
      const on = light > (((x & 3) * 5 + (y & 3) * 3) % 16) / 16;
      rect(ctx, 134 + x, 70 + y, 1, 1, on ? '#3a4a6e' : '#232c48');
    }
  }
  // Quem está no espelho: chapéu, casaco, rosto na sombra
  const inside = (x: number, y: number) => ((x - 134) / 42) ** 2 + ((y - 70) / 61) ** 2 < 1;
  const block = (x: number, y: number, w: number, h: number, c: string) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inside(x + i, y + j)) rect(ctx, x + i, y + j, 1, 1, c);
  };
  for (let y = 72; y < 134; y++) block(Math.round(134 - Math.min(34, 13 + (y - 72) * 1.5)), y, Math.round(Math.min(68, 26 + (y - 72) * 3)), 1, '#0e0b18');
  block(122, 36, 25, 38, '#120d1c');
  block(112, 38, 45, 5, '#0a0712');
  block(120, 20, 29, 19, '#0a0712');
  block(120, 34, 29, 3, '#4a2030');
  block(126, 50, 4, 1, '#8fa0c8');
  block(139, 50, 4, 1, '#8fa0c8');
  // Mão enluvada erguida contra o vidro
  block(150, 74, 15, 17, '#241a2c');
  for (let f = 0; f < 4; f++) block(150 + f * 4, 60 + (f === 0 || f === 3 ? 4 : 0), 3, 16, '#241a2c');
  block(145, 78, 6, 4, '#241a2c');
  block(150, 60, 1, 28, '#6a5a78');
  block(148, 91, 19, 5, '#5a3a2c');
  line(ctx, 104, 40, 118, 24, 1, '#8fa0c8');
  line(ctx, 104, 48, 124, 25, 1, '#5a6a94');
};

const dark = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#05030a', '#0e0916', '#08050e']);
  // Corredor em fuga
  const at = (k: number) => ({ x: 134 - 128 * k, y: 62 - 70 * k, w: 256 * k, h: 172 * k });
  for (const k of [1, 0.72, 0.5, 0.34, 0.22]) {
    const f = at(k);
    rect(ctx, f.x, f.y, f.w, 1, '#1e1528');
    rect(ctx, f.x, f.y, 1, f.h, '#1e1528');
    rect(ctx, f.x + f.w, f.y, 1, f.h, '#1e1528');
    rect(ctx, f.x, f.y + f.h, f.w, 1, '#2a1c2c');
  }
  for (const [x, y] of [[6, -8], [262, -8], [6, 134], [262, 134]]) line(ctx, x, y, x < 134 ? 106 : 162, y < 60 ? 47 : 85, 1, '#1e1528');
  for (const s of [-1, 1]) {
    for (const [k, h] of [[0.86, 96], [0.6, 66], [0.41, 45]] as const) {
      const x = 134 + s * 128 * k;
      rect(ctx, x - 5 * k, 62 + 102 * k - h, 10 * k + 3, h, '#140d1c');
      rect(ctx, x + s * 3 * k, 62 + 102 * k - h * 0.5, 1, 2, '#6a4a28');
    }
  }
  rect(ctx, 125, 52, 18, 47, '#171020');
  glow(ctx, 134, 104, 64, '#7a4a20', 0.85);
  glow(ctx, 134, 100, 34, '#e08a34', 0.8);
  // Lanterna erguida por uma mão
  rect(ctx, 127, 88, 15, 20, '#1a0f14');
  rect(ctx, 129, 90, 11, 15, '#ffca6a');
  rect(ctx, 133, 92, 3, 10, '#fff4c8');
  rect(ctx, 125, 86, 19, 3, '#8a6428');
  rect(ctx, 125, 107, 19, 3, '#8a6428');
  line(ctx, 128, 86, 134, 78, 1, '#d6a548');
  line(ctx, 141, 86, 134, 78, 1, '#d6a548');
  for (let y = 74; y < BACK_H; y++) rect(ctx, 137 + (y - 74) * 0.55, y, 10 + (y - 74) * 0.12, 1, y < 82 ? '#7a5038' : '#1c1430');
  // Olhos ao fundo: alguém também está acordado
  rect(ctx, 130, 66, 2, 1, '#e8d8a0');
  rect(ctx, 136, 66, 2, 1, '#e8d8a0');
};

const envelopes = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#120a12', '#3a1c22', '#541f28']);
  for (let y = 0; y < BACK_H; y += 10) for (let x = (y / 10) % 2 ? 0 : 10; x < PW; x += 20) {
    rect(ctx, x, y, 1, 1, '#a8803c');
    rect(ctx, x - 1, y + 1, 3, 1, '#6a3038');
  }
  glow(ctx, 134, 64, 96, '#c87838', 0.45);
  const seals = ['#c04a68', '#4a68b8', '#5a9a48', '#c89030', '#9048a8', '#c85030', '#3a9080', '#8080a8'];
  seals.forEach((color, i) => {
    const row = i < 4 ? 0 : 1;
    const x = 22 + (i % 4) * 58 + row * 6;
    const y = 18 + row * 58 + ((i * 5) % 7);
    const lean = ((i * 3) % 5) - 2;
    for (let j = 0; j < 38; j++) {
      const dx = lean * (j / 38) * 1.6;
      rect(ctx, x + dx + 3, y + j + 3, 50, 1, '#180c12');
      rect(ctx, x + dx, y + j, 50, 1, j === 0 ? '#fff4d8' : j === 37 ? '#a88862' : '#e8d2a8');
    }
    line(ctx, x, y, x + 25, y + 21, 1, '#b8976c');
    line(ctx, x + 50, y, x + 25, y + 21, 1, '#b8976c');
    line(ctx, x + lean, y + 37, x + 18, y + 20, 1, '#d0b488');
    line(ctx, x + 50 + lean, y + 37, x + 32, y + 20, 1, '#d0b488');
    disc(ctx, x + 25, y + 21, 6, '#2a1016');
    disc(ctx, x + 25, y + 20, 5, color);
    rect(ctx, x + 22, y + 17, 3, 1, '#ffffff');
    rect(ctx, x + 23, y + 20, 5, 1, 'rgba(0,0,0,0.35)');
    rect(ctx, x + 25, y + 18, 1, 5, 'rgba(0,0,0,0.35)');
  });
};

const host = (ctx: Ctx): void => {
  wall(ctx, ['#0e0716', '#3a1424', '#1c0a16'], 18);
  glow(ctx, 206, 40, 66, '#8a5a34', 0.7);
  rect(ctx, 0, 116, PW, 2, '#5a3424');
  dither(ctx, 0, 118, PW, 22, ['#2e1620', '#120810']);
  // Relógio de pé ao fundo
  rect(ctx, 184, 6, 44, 112, '#2c1814');
  rect(ctx, 187, 9, 38, 106, '#4e2c20');
  disc(ctx, 206, 32, 17, '#a87c34');
  disc(ctx, 206, 32, 15, '#f0e2c0');
  line(ctx, 206, 32, 206, 20, 1, '#1c1018');
  line(ctx, 206, 32, 207, 23, 2, '#1c1018');
  rect(ctx, 194, 56, 24, 52, '#150b10');
  line(ctx, 206, 56, 206, 92, 1, '#a87c34');
  disc(ctx, 206, 95, 7, '#d6a548');
  disc(ctx, 204, 93, 2, '#fff0b0');
  // Poltrona alta, de costas para nós, e a silhueta de quem se senta
  for (let y = 48; y < 138; y++) {
    const half = y < 64 ? 22 + Math.sqrt((y - 48) / 16) * 12 : 34;
    rect(ctx, 96 - half - 1, y, half * 2 + 2, 1, INK);
    rect(ctx, 96 - half, y, half * 2, 1, y < 51 ? '#a03a48' : '#5e1a2a');
    rect(ctx, 96 + half * 0.35, y, half * 0.65, 1, y < 51 ? '#7a2838' : '#46121f');
  }
  for (let y = 62; y < 132; y += 14) for (let x = 74 + ((y / 14) % 2 ? 0 : 9); x < 124; x += 18) disc(ctx, x, y, 1, '#c89040');
  rect(ctx, 52, 92, 16, 48, INK);
  rect(ctx, 124, 92, 16, 48, INK);
  rect(ctx, 53, 93, 14, 47, '#46121f');
  rect(ctx, 125, 93, 14, 47, '#360d18');
  rect(ctx, 53, 93, 14, 7, '#8a2c3c');
  rect(ctx, 125, 93, 14, 7, '#6a2030');
  // Nuca grisalha acima do encosto
  disc(ctx, 96, 38, 13, INK);
  disc(ctx, 96, 38, 12, '#9a96ac');
  disc(ctx, 92, 34, 7, '#c4c0d0');
  for (let i = 0; i < 9; i++) rect(ctx, 87 + i * 2, 30 + (i % 3), 1, 14, i % 2 ? '#7a7690' : '#dcd8e4');
  rect(ctx, 83, 38, 2, 6, '#c8a088');
  rect(ctx, 107, 38, 2, 6, '#a07c70');
  // Mão pousada no braço da poltrona, com um anel
  rect(ctx, 124, 87, 17, 8, INK);
  rect(ctx, 125, 88, 12, 6, '#c8a088');
  for (const y of [88, 90, 92]) rect(ctx, 136, y, 5, 1, '#dcb49c');
  rect(ctx, 134, 88, 2, 3, '#ffe08a');
};

const sunrise = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#24306c', '#6e5494', '#d88078', '#ffbe74', '#ffeab0']);
  glow(ctx, 176, 88, 74, '#fff0b8', 1);
  disc(ctx, 176, 88, 17, '#fffce4');
  for (const [x, y, n] of [[18, 26, 6], [96, 16, 5], [206, 34, 7]]) {
    for (let i = 0; i < n; i++) {
      const r = Math.round(2 + Math.sin(((i + 0.5) / n) * Math.PI) * 5);
      disc(ctx, x + i * 7, y - r + 4, r, '#f2b0a0');
    }
    rect(ctx, x - 5, y + 3, n * 7 + 5, 2, '#c87c90');
  }
  hill(ctx, PW, BACK_H, '#6a5480', (x) => 96 + Math.sin(x / 23) * 6);
  ctx.save();
  ctx.translate(28, 26);
  mansion(ctx, '#2c1c3c', '#c87c6c');
  ctx.restore();
  hill(ctx, PW, BACK_H, '#33304e', (x) => 110 + Math.sin(x / 31 + 1) * 5);
  for (let y = 112; y < BACK_H; y++) rect(ctx, 96 + (y - 112) * 1.5, y, 9 + (y - 112) * 1.1, 1, y % 5 ? '#c08a78' : '#e8b490');
  for (const [x, h] of [[8, 60], [24, 44], [236, 52], [256, 74]]) pine(ctx, x, BACK_H, h, '#16132a');
};

export const BACKDROPS: Record<Backdrop, (ctx: Ctx) => void> = { letter, clock, mirror, dark, envelopes, host, sunrise };
