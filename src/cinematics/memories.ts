import { Ctx, disc, dither, gable, glow, hill, rect } from './paint';

/** Lembranças em sépia, 112x98: uma por motivo. */
export const MEMORY_W = 112;
export const MEMORY_H = 98;

const D = '#2a1712';
const M = '#6b3f28';
const L = '#b07a48';
const P = '#e6bd7c';
const W = '#fff0c4';
const SKY = ['#4a2a1e', '#8a5836', '#c89258', '#e6bd7c'];

/** Figura simples vista de longe. */
function figure(ctx: Ctx, x: number, base: number, h: number, color = D, dress = false): void {
  const r = Math.max(2, Math.round(h * 0.14));
  disc(ctx, x, base - h + r, r, color);
  for (let y = 0; y < h - r * 2; y++) {
    const t = y / (h - r * 2);
    const half = dress ? 1.5 + t * h * 0.2 : y < 2 ? 1 : y < 4 ? h * 0.1 : h * 0.16 - t * h * 0.05;
    rect(ctx, x - half, base - h + r * 2 + y, half * 2 + 1, 1, color);
  }
}

const attic = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#3a2018', '#5a3424', '#3a2018']);
  // Telhado inclinado
  for (let y = 0; y < 60; y++) {
    rect(ctx, 0, y, 40 - y * 0.66, 1, D);
    rect(ctx, 72 + y * 0.66, y, 40, 1, D);
  }
  rect(ctx, 44, 14, 24, 28, D);
  dither(ctx, 46, 16, 20, 24, ['#5a3a30', '#8a6048']);
  rect(ctx, 55, 16, 2, 24, D);
  rect(ctx, 46, 27, 20, 2, D);
  disc(ctx, 61, 21, 2, P);
  rect(ctx, 0, 84, 112, 14, D);
  rect(ctx, 48, 62, 54, 4, L);
  rect(ctx, 52, 66, 3, 19, M);
  rect(ctx, 95, 66, 3, 19, M);
  glow(ctx, 84, 48, 36, '#e09a50', 0.9);
  rect(ctx, 82, 52, 4, 10, W);
  rect(ctx, 83, 48, 2, 4, W);
  // Pilha de páginas e a escritora curvada
  for (let i = 0; i < 6; i++) rect(ctx, 91 + (i % 2), 60 - i * 2, 9, 1, i % 2 ? P : W);
  rect(ctx, 60, 60, 13, 2, W);
  disc(ctx, 50, 43, 6, D);
  disc(ctx, 45, 41, 4, D);
  for (let y = 49; y < 84; y++) rect(ctx, 40 - (y - 49) * 0.1, y, 14 + (y - 49) * 0.12, 1, D);
  for (let i = 0; i < 14; i++) rect(ctx, 50 + i, 53 + i * 0.5, 4, 3, D);
  rect(ctx, 65, 53, 1, 8, P);
  rect(ctx, 55, 41, 1, 4, L);
};

const cards = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#1c0f0e', '#3a2018', '#2a1712']);
  for (let y = 18; y < 70; y++) rect(ctx, 56 - (y - 14) * 0.85, y, (y - 14) * 1.7, 1, y % 2 ? '#5a3826' : '#4a2c20');
  rect(ctx, 55, 0, 2, 12, L);
  gable(ctx, 56, 18, 13, 8, L);
  rect(ctx, 50, 18, 12, 2, W);
  // Três homens na sombra
  for (const [x, h] of [[24, 40], [56, 44], [88, 40]] as const) {
    disc(ctx, x, 66 - h + 8, 7, D);
    rect(ctx, x - 10, 66 - h + 3, 20, 2, D);
    rect(ctx, x - 6, 66 - h - 3, 12, 6, D);
    for (let y = 66 - h + 15; y < 68; y++) rect(ctx, x - Math.min(15, 6 + (y - 66 + h - 15)), y, Math.min(30, 12 + (y - 66 + h - 15) * 2), 1, D);
    rect(ctx, x + 3, 66 - h + 9, 2, 1, P);
  }
  for (let y = 64; y < 98; y++) {
    const half = Math.sqrt(Math.max(0, 1 - Math.pow((y - 84) / 20, 2))) * 54;
    rect(ctx, 56 - half, y, half * 2, 1, y < 68 ? L : M);
  }
  // Cartas na mão e fichas
  for (let i = 0; i < 5; i++) {
    rect(ctx, 38 + i * 7, 80 - Math.abs(i - 2) * -2, 9, 14, D);
    rect(ctx, 39 + i * 7, 81 - Math.abs(i - 2) * -2, 7, 12, W);
    rect(ctx, 41 + i * 7, 85 - Math.abs(i - 2) * -2, 3, 3, i % 2 ? D : '#a03a28');
  }
  for (const [x, n] of [[82, 6], [89, 4], [24, 1]] as const) for (let i = 0; i < n; i++) rect(ctx, x, 82 - i * 2, 6, 1, i % 2 ? P : '#a03a28');
};

const factory = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#2a1410', '#6a2c1a', '#c05a28', '#f0a04c']);
  for (const [x, y, r] of [[30, 12, 9], [42, 8, 11], [56, 14, 10], [70, 7, 12], [86, 13, 9], [98, 6, 8]] as const) disc(ctx, x, y, r, '#2a1410');
  glow(ctx, 58, 48, 42, '#ffc45c', 0.9);
  rect(ctx, 22, 14, 6, 40, D);
  rect(ctx, 36, 20, 6, 34, D);
  for (let i = 0; i < 4; i++) gable(ctx, 24 + i * 22, 46, 12, 10, D);
  rect(ctx, 12, 46, 88, 32, D);
  for (let i = 0; i < 6; i++) {
    const x = 18 + i * 14;
    rect(ctx, x, 51, 8, 10, '#ffc45c');
    gable(ctx, x + 4, 51, 4, 8 + (i % 3) * 3, i % 2 ? '#ffe49a' : '#f08a38');
  }
  // Porta com corrente
  rect(ctx, 48, 64, 16, 14, M);
  rect(ctx, 55, 64, 2, 14, D);
  for (let i = 0; i < 8; i++) {
    rect(ctx, 48 + i * 2, 67 + i, 1, 1, W);
    rect(ctx, 63 - i * 2, 67 + i, 1, 1, W);
  }
  rect(ctx, 54, 70, 4, 4, P);
  dither(ctx, 0, 78, 112, 20, ['#5a2a1c', '#1c0f0e']);
  figure(ctx, 56, 94, 13, '#0f0708', true);
  for (let i = 0; i < 9; i++) rect(ctx, 57 + i * 0.4 - 2, 94 + (i >> 2), 4, 1, '#0f0708');
};

const cell = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#3a241c', '#54362a', '#2a1712']);
  for (let y = 0; y < 82; y += 10) {
    rect(ctx, 0, y, 112, 1, D);
    for (let x = (y / 10) % 2 ? 0 : 9; x < 112; x += 18) rect(ctx, x, y, 1, 10, D);
  }
  rect(ctx, 66, 10, 28, 22, D);
  dither(ctx, 68, 12, 24, 18, [P, W]);
  for (let x = 72; x < 92; x += 6) rect(ctx, x, 11, 2, 20, D);
  // Facho da janela no chão
  for (let y = 32; y < 96; y++) for (let k = 0; k < 24; k++) if ((k + y) % 2 === 0) rect(ctx, 66 - (y - 32) * 0.55 + k, y, 1, 1, '#a8764a');
  rect(ctx, 0, 82, 112, 1, D);
  rect(ctx, 6, 66, 52, 4, M);
  rect(ctx, 8, 70, 3, 14, D);
  rect(ctx, 52, 70, 3, 14, D);
  // Homem sentado, cabeça baixa
  disc(ctx, 38, 47, 6, D);
  for (let y = 51; y < 67; y++) rect(ctx, 26 + (67 - y) * 0.2, y, 13, 1, D);
  rect(ctx, 32, 62, 17, 5, D);
  rect(ctx, 45, 64, 5, 20, D);
  rect(ctx, 36, 54, 10, 3, D);
  // Doze riscos, um por ano
  for (let i = 0; i < 12; i++) rect(ctx, 8 + (i % 6) * 4 + (i >= 6 ? 1 : 0), 18 + (i >= 6 ? 12 : 0), 1, 7, P);
};

const gate = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, SKY.slice(0, 3));
  rect(ctx, 34, 24, 50, 36, M);
  gable(ctx, 59, 26, 30, 16, M);
  for (const [x, lit] of [[42, 0], [56, 1], [70, 0]] as const) rect(ctx, x, 34, 7, 10, lit ? W : D);
  rect(ctx, 58, 36, 3, 8, D);
  disc(ctx, 59, 36, 2, D);
  hill(ctx, 112, 98, '#d8b088', (x) => 60 + Math.sin(x / 12) * 2);
  for (let y = 62; y < 98; y++) rect(ctx, 54 - (y - 62) * 0.35, y, 9 + (y - 62) * 0.7, 1, P);
  // Grades fechadas
  rect(ctx, 8, 40, 7, 46, D);
  rect(ctx, 97, 40, 7, 46, D);
  disc(ctx, 11, 37, 4, D);
  disc(ctx, 100, 37, 4, D);
  for (let x = 19; x < 97; x += 6) {
    const top = 46 - Math.round(Math.sin(((x - 15) / 82) * Math.PI) * 12);
    rect(ctx, x, top, 2, 84 - top, D);
    rect(ctx, x, top - 2, 1, 2, L);
  }
  rect(ctx, 15, 56, 82, 2, D);
  rect(ctx, 15, 78, 82, 2, D);
  figure(ctx, 50, 95, 32, '#160b0a', true);
  rect(ctx, 52, 66, 3, 14, '#160b0a');
  figure(ctx, 65, 95, 19, '#160b0a', true);
  for (let i = 0; i < 46; i++) rect(ctx, Math.abs(Math.sin(i * 12.9) * 43758) % 112, Math.abs(Math.sin(i * 78.2) * 24634) % 96, i % 3 ? 1 : 2, i % 3 ? 1 : 2, W);
};

const field = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, SKY);
  glow(ctx, 80, 46, 30, W, 0.9);
  disc(ctx, 80, 46, 9, W);
  hill(ctx, 112, 98, L, (x) => 54 + Math.sin(x / 17) * 3);
  hill(ctx, 112, 98, M, (x) => 64 + Math.sin(x / 11 + 2) * 2);
  let n = 0;
  for (const [y, count, size] of [[62, 7, 5], [70, 6, 7], [81, 6, 10]] as const) {
    for (let i = 0; i < count && n < 19; i++, n++) {
      const x = 8 + i * (100 / count) + (y % 3) * 3;
      rect(ctx, x, y - size, size > 7 ? 2 : 1, size, D);
      rect(ctx, x - size * 0.3, y - size * 0.72, size * 0.7 + 1, size > 7 ? 2 : 1, D);
    }
  }
  hill(ctx, 112, 98, D, (x) => 88 + Math.sin(x / 8) * 2);
  // Fuzil fincado com o capacete por cima
  rect(ctx, 88, 58, 2, 34, '#160b0a');
  rect(ctx, 86, 78, 6, 13, '#160b0a');
  for (let y = 0; y < 7; y++) rect(ctx, 89 - 4 - y * 0.7, 52 + y, 8 + y * 1.4, 1, '#160b0a');
  rect(ctx, 80, 59, 19, 1, '#160b0a');
  figure(ctx, 24, 93, 34, '#160b0a');
  rect(ctx, 23, 82, 3, 11, M);
  rect(ctx, 29, 74, 2, 8, '#160b0a');
};

const sickbed = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#2a1712', '#4a2c20', '#2a1712']);
  rect(ctx, 0, 80, 112, 18, D);
  rect(ctx, 12, 12, 20, 22, D);
  dither(ctx, 14, 14, 16, 18, ['#3a2a30', '#6a4a40']);
  rect(ctx, 21, 14, 2, 18, D);
  glow(ctx, 92, 44, 38, '#e09a50', 0.9);
  // Vela quase no fim
  rect(ctx, 84, 60, 18, 3, L);
  rect(ctx, 86, 63, 2, 18, M);
  rect(ctx, 98, 63, 2, 18, M);
  rect(ctx, 91, 55, 4, 5, W);
  rect(ctx, 92, 51, 2, 4, W);
  // Cama e menino
  rect(ctx, 18, 40, 4, 44, M);
  rect(ctx, 76, 54, 4, 30, M);
  rect(ctx, 22, 62, 54, 16, L);
  rect(ctx, 23, 54, 17, 9, W);
  disc(ctx, 34, 53, 5, P);
  for (let x = 29; x < 39; x++) rect(ctx, x, 47 + Math.abs(x - 34) * 0.4, 1, 3, D);
  for (let x = 40; x < 76; x++) rect(ctx, x, 57 + Math.sin((x - 40) / 11) * -2, 1, 22, (x >> 2) % 5 === 0 ? '#c89258' : P);
  // Mãe de joelhos, com avental
  disc(ctx, 56, 39, 6, D);
  disc(ctx, 60, 34, 4, D);
  for (let y = 45; y < 92; y++) rect(ctx, 52 - (y - 45) * 0.08, y, 13 + (y - 45) * 0.22, 1, D);
  for (let y = 60; y < 90; y++) rect(ctx, 52, y, 4, 1, L);
  for (let i = 0; i < 14; i++) rect(ctx, 53 - i, 49 + i * 0.35, 4, 3, D);
};

const watch = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#4a2c20', '#6b3f28', '#3a2018']);
  // Carta sobre a mesa
  for (let y = 0; y < 62; y++) rect(ctx, 8 + y * 0.12, 24 + y, 62, 1, y === 0 ? W : P);
  for (let i = 0; i < 8; i++) rect(ctx, 16 + i * 0.8, 34 + i * 6, i === 7 ? 18 : 44 - (i % 3) * 8, 1, M);
  disc(ctx, 60, 78, 5, '#8a2c20');
  disc(ctx, 60, 78, 2, '#b04a30');
  // Relógio de bolso
  disc(ctx, 80, 52, 26, D);
  disc(ctx, 80, 52, 24, L);
  disc(ctx, 80, 52, 20, W);
  disc(ctx, 80, 52, 19, '#f4dcaa');
  for (let i = 0; i < 12; i++) rect(ctx, 80 + Math.sin(i * 0.5236) * 16 - (i % 3 ? 0 : 1), 52 - Math.cos(i * 0.5236) * 16 - (i % 3 ? 0 : 1), i % 3 ? 1 : 3, i % 3 ? 1 : 3, D);
  for (let i = 0; i < 13; i++) rect(ctx, 80, 52 - i, 1, 1, D);
  for (let i = 0; i < 9; i++) rect(ctx, 80 + i, 52 + i * 0.5, 2, 1, D);
  disc(ctx, 80, 52, 1, D);
  rect(ctx, 77, 21, 7, 5, L);
  disc(ctx, 80, 18, 4, L);
  disc(ctx, 80, 18, 2, M);
  for (let i = 0; i < 24; i++) disc(ctx, 76 - i * 3, Math.round(14 + Math.sin(i / 3) * 4), 1, i % 2 ? P : L);
};

/** Vestido de noiva sozinho diante da janela. */
const wedding = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#3a2018', '#5a3424', '#4a2c20']);
  rect(ctx, 62, 8, 40, 58, D);
  dither(ctx, 65, 11, 34, 52, ['#c89258', '#e6bd7c', '#fff0c4']);
  rect(ctx, 81, 11, 2, 52, D);
  rect(ctx, 65, 36, 34, 2, D);
  for (let y = 0; y < 34; y++) rect(ctx, 58 - y, 63 + y, 34 + y * 0.4, 1, y % 3 ? '#6b4630' : '#7a5238');
  rect(ctx, 0, 84, 112, 14, D);
  // Manequim, corpete e saia
  rect(ctx, 34, 24, 4, 8, M);
  disc(ctx, 36, 23, 3, L);
  for (let y = 0; y < 18; y++) rect(ctx, 36 - 8 + Math.abs(y - 1) * 0.22, 31 + y, 16 - Math.abs(y - 1) * 0.44, 1, y % 5 ? W : P);
  for (let y = 0; y < 40; y++) {
    const half = 5 + y * 0.52;
    rect(ctx, 36 - half, 49 + y, half * 2, 1, W);
    for (const k of [-0.6, -0.15, 0.4]) rect(ctx, 36 + half * k, 49 + y, 1, 1, P);
    rect(ctx, 36 + half - 3, 49 + y, 3, 1, L);
  }
  for (let y = 0; y < 60; y++) if (y % 2) rect(ctx, 24 - y * 0.22, 28 + y, 3, 1, P);
  // Buquê caído
  for (let i = 0; i < 7; i++) disc(ctx, 76 + (i * 5) % 14, 86 + (i % 3) * 2, 2, i % 2 ? '#8a2c20' : '#b04a30');
  for (let i = 0; i < 10; i++) rect(ctx, 88 + i, 88 + i * 0.3, 2, 1, M);
};

/** Cova rasa no alto do morro, ao entardecer. */
const grave = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 74, SKY);
  disc(ctx, 84, 46, 9, W);
  hill(ctx, 112, 98, M, (x) => 62 + Math.sin(x / 26 + 0.6) * 5);
  hill(ctx, 112, 98, D, (x) => 76 + Math.sin(x / 19 + 2.1) * 4);
  for (let i = 0; i < 20; i++) rect(ctx, 14 + i * 0.3, 24 + i * 3, 4 + i * 0.05, 3, D);
  for (const [dx, dy, n] of [[-12, 20, 12], [6, 12, 14], [-6, 34, 8]]) for (let i = 0; i < n; i++) rect(ctx, 17 + dx * (i / n) + dy * 0.1, 24 + dy - i, 2, 1, D);
  rect(ctx, 53, 54, 18, 28, D);
  disc(ctx, 62, 54, 9, D);
  rect(ctx, 55, 55, 14, 27, L);
  disc(ctx, 62, 55, 7, L);
  rect(ctx, 66, 54, 3, 28, M);
  for (let y = 0; y < 8; y++) rect(ctx, 46 - y, 82 + y, 34 + y * 2, 1, '#4a2c20');
  figure(ctx, 88, 86, 36, D, true);
  for (let i = 0; i < 5; i++) disc(ctx, 56 + i * 3, 82 - (i % 2), 1, i % 2 ? W : '#b04a30');
};

/** Plataforma vazia, trem partindo. */
const train = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#4a2a1e', '#8a5836', '#c89258']);
  for (let i = 0; i < 26; i++) disc(ctx, 18 + i * 3.4, 22 - Math.sin(i / 4) * 6 - i * 0.3, 3 + (i % 4), i % 2 ? P : '#d8a868');
  rect(ctx, 0, 40, 74, 30, D);
  for (let i = 0; i < 4; i++) {
    rect(ctx, 4 + i * 18, 45, 12, 11, L);
    rect(ctx, 5 + i * 18, 46, 10, 9, W);
  }
  // Rosto pequeno na última janela
  disc(ctx, 64, 52, 3, M);
  rect(ctx, 62, 55, 5, 1, M);
  rect(ctx, 0, 62, 74, 2, L);
  for (let i = 0; i < 6; i++) disc(ctx, 8 + i * 12, 71, 4, '#1c0f0c');
  rect(ctx, 0, 76, 112, 2, L);
  for (let x = 0; x < 112; x += 7) rect(ctx, x, 78, 4, 2, D);
  rect(ctx, 0, 82, 112, 16, M);
  rect(ctx, 0, 82, 112, 1, P);
  rect(ctx, 100, 18, 3, 66, D);
  rect(ctx, 92, 18, 14, 3, D);
  glow(ctx, 95, 25, 12, '#ffd890', 0.8);
  figure(ctx, 86, 92, 26, D);
};

/** Papel com selo e a mão que assina. */
const contract = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#3a2018', '#5a3424', '#2a1712']);
  for (let y = 0; y < 78; y++) rect(ctx, 16 + y * 0.08, 10 + y, 66, 1, y === 0 || y === 77 ? L : y > 60 ? '#dcb070' : P);
  rect(ctx, 30, 17, 36, 3, D);
  for (let i = 0; i < 8; i++) rect(ctx, 23, 26 + i * 5, 52 - (i * 13) % 17, 1, M);
  rect(ctx, 24, 78, 34, 1, D);
  for (let i = 0; i < 24; i++) rect(ctx, 26 + i, 74 + Math.sin(i * 0.9) * 3, 1, 2, '#1c0f0c');
  disc(ctx, 72, 74, 8, '#6a1c14');
  disc(ctx, 72, 74, 6, '#a03a28');
  disc(ctx, 71, 73, 3, '#6a1c14');
  for (let i = 0; i < 26; i++) rect(ctx, 52 + i * 0.8, 72 - i, 2, 1, D);
  for (let y = 0; y < 18; y++) rect(ctx, 60 + y * 0.4, 54 + y * 0.7, 20 + y, 1, L);
  for (const y of [58, 62]) rect(ctx, 62, y, 9, 1, M);
  for (let y = 0; y < 32; y++) rect(ctx, 80 + y * 0.3, 48 + y, 32, 1, D);
  rect(ctx, 80, 48, 3, 26, W);
};

/** Plateia vazia vista do palco. */
const stage = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#2a1712', '#4a2a1e', '#6b3f28']);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 12 - r; i++) {
    const x = 4 + r * 4 + i * (9 - r * 0.2);
    disc(ctx, x + 3, 66 - r * 8, 3, r % 2 ? '#7a4a30' : '#8a5836');
    rect(ctx, x, 66 - r * 8, 7, 6, r % 2 ? '#5a3424' : '#6b3f28');
  }
  rect(ctx, 0, 76, 112, 22, D);
  rect(ctx, 0, 76, 112, 1, L);
  for (const s of [0, 1]) for (let x = 0; x < 20; x++) {
    const h = 78 - Math.abs(Math.sin(x * 0.7)) * 5;
    rect(ctx, s ? 111 - x : x, 0, 1, h, x % 5 < 2 ? '#8a2c20' : '#5e1c18');
  }
  for (let y = 0; y < 84; y++) for (let x = 56 - y * 0.28; x < 56 + y * 0.28; x++) if ((x + y) % 3 < 1) rect(ctx, x, y, 1, 1, P);
  for (let x = 38; x < 75; x++) rect(ctx, x, 84 - Math.sqrt(1 - ((x - 56) / 19) ** 2) * 3, 1, Math.sqrt(1 - ((x - 56) / 19) ** 2) * 6, W);
  figure(ctx, 56, 88, 42, D, true);
  rect(ctx, 46, 66, 7, 2, D);
  rect(ctx, 60, 66, 7, 2, D);
};

/** Confessionário: a grade e um perfil do outro lado. */
const booth = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#3a2018', '#5a3424', '#2a1712']);
  for (let x = 0; x < 112; x += 14) rect(ctx, x, 0, 1, 98, D);
  rect(ctx, 26, 10, 60, 66, D);
  dither(ctx, 29, 13, 54, 60, ['#e6bd7c', '#c89258', '#8a5836']);
  // Velhart de perfil, sorrindo
  disc(ctx, 60, 38, 13, D);
  rect(ctx, 71, 36, 5, 4, D);
  rect(ctx, 70, 46, 5, 1, '#e6bd7c');
  rect(ctx, 71, 45, 4, 1, '#e6bd7c');
  for (let y = 50; y < 73; y++) rect(ctx, 56 - (y - 48) * 0.9, y, 14 + (y - 48) * 1.3, 1, D);
  ctx.save();
  for (let i = -6; i < 14; i++) for (let y = 13; y < 73; y++) for (const d of [1, -1]) {
    const x = 29 + i * 8 + (d > 0 ? y - 13 : 73 - y) * 0.9;
    if (x >= 29 && x < 83) rect(ctx, x, y, 1, 1, '#4a2c20');
  }
  ctx.restore();
  rect(ctx, 22, 76, 68, 5, L);
  rect(ctx, 22, 76, 68, 1, P);
  rect(ctx, 53, 1, 5, 8, L);
  rect(ctx, 50, 3, 11, 2, L);
  for (let i = 0; i < 9; i++) disc(ctx, 40 + i * 4, 85 + Math.round(Math.sin(i / 1.3) * 2), 1, P);
};

/** Quarto escuro: fotos no varal e a única que importa. */
const darkroom = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#3a1410', '#5e1c18', '#2a0f0c']);
  glow(ctx, 92, 12, 40, '#c8402c', 0.9);
  rect(ctx, 87, 4, 10, 7, '#e8705a');
  for (let x = 0; x < 112; x++) rect(ctx, x, 20 + Math.sin(x / 112 * Math.PI) * 5, 1, 1, L);
  for (const [x, y, w, h] of [[6, 26, 20, 26], [80, 28, 20, 26]]) {
    rect(ctx, x, y, w, h, P);
    dither(ctx, x + 2, y + 2, w - 4, h - 6, ['#8a5836', '#4a2a1e']);
    rect(ctx, x + w / 2 - 1, y - 4, 2, 6, W);
  }
  // Velhart, a fábrica em chamas e a chave
  rect(ctx, 32, 27, 42, 50, W);
  dither(ctx, 35, 30, 36, 40, ['#4a2a1e', '#c89258', '#fff0c4']);
  rect(ctx, 36, 50, 34, 20, D);
  for (let i = 0; i < 5; i++) for (let y = 0; y < 12 - (i % 2) * 4; y++) rect(ctx, 39 + i * 7 + y * 0.2, 50 - y, 4 - y * 0.3, 1, '#fff0c4');
  figure(ctx, 53, 70, 30, '#1c0f0c');
  rect(ctx, 60, 55, 5, 2, W);
  disc(ctx, 66, 56, 2, W);
  rect(ctx, 52, 21, 2, 7, W);
  rect(ctx, 0, 84, 112, 14, D);
  rect(ctx, 12, 80, 34, 6, L);
  rect(ctx, 14, 81, 30, 3, '#8a2c20');
};

/** Enfermaria no inverno: seis leitos e uma lamparina. */
const ward = (ctx: Ctx): void => {
  dither(ctx, 0, 0, 112, 98, ['#4a3a30', '#6b5442', '#3a2a22']);
  for (const x of [10, 44, 78]) {
    rect(ctx, x, 10, 24, 32, D);
    dither(ctx, x + 2, 12, 20, 28, ['#8a7a6a', '#c8b89a']);
    rect(ctx, x + 11, 12, 2, 28, D);
    rect(ctx, x + 2, 25, 20, 2, D);
    for (let i = 0; i < 10; i++) rect(ctx, x + 2 + (i * 7) % 20, 13 + (i * 11) % 26, 1, 1, W);
    for (let i = 0; i < 20; i++) rect(ctx, x + 2 + i, 39 - Math.abs(Math.sin(i / 3)) * 3, 1, 3, W);
  }
  rect(ctx, 0, 72, 112, 26, '#2a1c16');
  for (let i = 0; i < 6; i++) {
    const x = 2 + i * 19;
    const y = 58 + (i % 2) * 8;
    rect(ctx, x, y - 7, 2, 24, D);
    rect(ctx, x + 14, y - 3, 2, 20, D);
    rect(ctx, x + 2, y, 13, 7, W);
    rect(ctx, x + 2, y + 5, 13, 3, '#c8a87c');
    if (i === 4) {
      disc(ctx, x + 5, y - 1, 2, L);
      continue;
    }
    rect(ctx, x + 2, y, 13, 1, '#fffaf0');
  }
  figure(ctx, 88, 92, 40, D, true);
  glow(ctx, 76, 74, 16, '#ffd890', 0.9);
  rect(ctx, 74, 71, 5, 7, W);
};

export const MEMORIES: Record<string, (ctx: Ctx) => void> = {
  helena: attic, bento: cards, marina: factory, davi: cell, cassia: gate, otto: field, rosa: sickbed, tulio: watch,
  wedding, grave, train, contract, stage, booth, darkroom, ward,
};
