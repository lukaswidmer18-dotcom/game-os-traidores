import { BLEED, from, Ctx, disc, dither, gable, glow, hill, mansion, pine, PW, rect } from './paint';

/**
 * Pinturas da campanha, 268x140: a parte de cima da tela, acima do texto. O
 * que se mexe vem separado, como peça, e `stages.ts` é quem anima.
 */
export const BACK_H = 140;
const INK = '#0a0614';

function wall(ctx: Ctx, colors: string[], stripe = 14): void {
  dither(ctx, 0, 0, PW, BACK_H, colors);
  for (let x = from(stripe); x < PW + BLEED; x += stripe) rect(ctx, x, 0, stripe / 2, BACK_H, 'rgba(0,0,0,0.15)');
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
  rect(ctx, 200, 88, 22, 20, '#1c1428');
  rect(ctx, 204, 82, 14, 7, '#34284a');
  rect(ctx, 201, 90, 2, 14, '#6a5a8a');
  // Vela
  rect(ctx, 210, 46, 9, 30, '#f2e2c0');
  rect(ctx, 216, 46, 3, 30, '#c8a888');
  rect(ctx, 203, 75, 23, 4, '#b8883c');
  // Envelope rasgado
  for (let y = 0; y < 34; y++) rect(ctx, 14 - y * 0.12, 74 + y, 46, 1, y < 1 ? '#fff0d0' : '#d8bc94');
  line(ctx, 14, 75, 36, 92, 1, '#a88460');
  line(ctx, 59, 75, 36, 92, 1, '#a88460');
};

const paper = (ctx: Ctx): void => {
  for (let y = 0; y < 92; y++) {
    rect(ctx, 4 + y * 0.09, 4 + y, 104, 1, '#2a1614');
    rect(ctx, y * 0.09, y, 104, 1, y < 2 ? '#fff6dc' : y > 88 ? '#c0a080' : '#eedcb8');
  }
  for (let y = 0; y < 92; y++) rect(ctx, 51 + y * 0.09, y, 1, 1, '#d2b890');
};

/** Uma linha manuscrita; `end` diz onde ela para. */
export const SCRIPT_ENDS = Array.from({ length: 8 }, (_, r) => (r === 7 ? 42 : 80 - ((r * 13) % 19)));
const script = (r: number) => (ctx: Ctx): void => {
  let x = 0;
  while (x < SCRIPT_ENDS[r]) {
    const w = 3 + ((Math.floor(x) * 7 + r * 5) % 9);
    for (let i = 0; i < w; i++) rect(ctx, x + i, 1 + (Math.sin(i * 1.9 + r) > 0.2 ? 0 : 1), 1, 1, '#4a2c34');
    x += w + 3;
  }
};

/** Pena de ganso, com a ponta no canto inferior esquerdo. */
const quill = (ctx: Ctx): void => {
  line(ctx, 1, 52, 41, 2, 1, '#f4ecdc');
  for (let i = 0; i < 26; i++) line(ctx, 15 + i, 34 - i * 1.25, 21 + i * 0.9, 37 - i * 1.25, 1, i % 4 ? '#e6dcd4' : '#a894a0');
  rect(ctx, 0, 52, 2, 1, '#1c1020');
};

const blot = (ctx: Ctx): void => {
  for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) {
    const a = Math.atan2(y, x);
    if (Math.hypot(x, y) < 14 + Math.sin(a * 5) * 2.4 + Math.sin(a * 9 + 1) * 2) rect(ctx, 20 + x, 20 + y, 1, 1, '#140c18');
  }
  disc(ctx, 38, 9, 1, '#140c18');
  disc(ctx, 5, 35, 2, '#140c18');
};

const flame = (ctx: Ctx): void => {
  for (let i = 0; i < 12; i++) rect(ctx, 4 - Math.sin((i / 12) * Math.PI) * 3, 11 - i, Math.sin((i / 12) * Math.PI) * 6 + 1, 1, i < 4 ? '#ffb648' : '#fff0b0');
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

const glassHalf = (y: number): number => Math.sqrt(1 - (y / 62) ** 2) * 43;

/** Parede e moldura, com um furo oval onde fica o vidro. */
const mirrorWall = (ctx: Ctx): void => {
  wall(ctx, ['#0c0814', '#1e1226', '#120a18']);
  for (let y = -66; y <= 66; y++) {
    const half = Math.sqrt(1 - (y / 67) ** 2) * 47;
    rect(ctx, 134 - half - 6, 70 + y, half * 2 + 12, 1, '#8a6428');
    rect(ctx, 134 - half - 4, 70 + y, half * 2 + 6, 1, '#d6a548');
  }
  for (let y = -61; y <= 61; y++) ctx.clearRect(Math.round(134 - glassHalf(y)), 70 + y, Math.round(glassHalf(y) * 2), 1);
};

const mirrorGlass = (ctx: Ctx): void => {
  for (let y = -66; y <= 66; y++) {
    for (let x = -48; x < 48; x++) {
      const light = 0.5 - x / 110 - y / 190;
      rect(ctx, 134 + x, 70 + y, 1, 1, light > (((x & 3) * 5 + (y & 3) * 3) % 16) / 16 ? '#3a4a6e' : '#232c48');
    }
  }
  line(ctx, 104, 40, 118, 24, 1, '#8fa0c8');
  line(ctx, 104, 48, 124, 25, 1, '#5a6a94');
};

/** Você, de chapéu e casaco, sem rosto. Os olhos são peças à parte. */
const figure = (ctx: Ctx): void => {
  for (let y = 52; y < 124; y++) rect(ctx, 45 - Math.min(38, 13 + (y - 52) * 1.5), y, Math.min(76, 26 + (y - 52) * 3), 1, '#0e0b18');
  for (let y = 56; y < 124; y++) rect(ctx, 45 - Math.min(38, 13 + (y - 52) * 1.5), y, 1, 1, '#4a5a86');
  rect(ctx, 33, 18, 25, 38, '#120d1c');
  rect(ctx, 23, 19, 45, 5, '#0a0712');
  rect(ctx, 31, 1, 29, 19, '#0a0712');
  rect(ctx, 31, 15, 29, 3, '#4a2030');
  rect(ctx, 31, 1, 1, 14, '#4a5a86');
  rect(ctx, 23, 19, 12, 1, '#4a5a86');
};

const hand = (skin: string, edge: string, cuff: string) => (ctx: Ctx): void => {
  for (let f = 0; f < 4; f++) rect(ctx, 5 + f * 4, f === 0 || f === 3 ? 4 : 0, 3, 18, skin);
  rect(ctx, 5, 14, 15, 17, skin);
  rect(ctx, 0, 18, 6, 4, skin);
  rect(ctx, 5, 4, 1, 26, edge);
  for (let f = 1; f < 4; f++) rect(ctx, 4 + f * 4, 14, 1, 6, edge);
  rect(ctx, 3, 31, 19, 5, cuff);
};

/** Janela com lareira: onde as conversas a dois acontecem. */
const parlor = (ctx: Ctx): void => {
  wall(ctx, ['#140916', '#321426', '#1c0c18'], 12);
  rect(ctx, 22, 8, 76, 104, '#1c0f16');
  dither(ctx, 26, 12, 68, 96, ['#141842', '#2a3674', '#44528c']);
  for (const x of [48, 71]) rect(ctx, x, 12, 2, 96, '#1c0f16');
  for (const y of [42, 76]) rect(ctx, 26, y, 68, 2, '#1c0f16');
  for (const x of [10, 94]) {
    rect(ctx, x, 2, 15, 120, '#5e1826');
    for (let k = 0; k < 3; k++) rect(ctx, x + 2 + k * 5, 2, 2, 120, '#7e2634');
    rect(ctx, x, 80, 15, 3, '#c89040');
  }
  rect(ctx, 4, 0, 112, 5, '#8a6428');
  rect(ctx, 0, 118, PW, 2, '#5a3424');
  dither(ctx, 0, 120, PW, 20, ['#2e1620', '#120810']);
  // Lareira à direita
  rect(ctx, 196, 60, 64, 60, '#2a1a1c');
  rect(ctx, 190, 54, 76, 7, '#6b432e');
  rect(ctx, 190, 54, 76, 1, '#a8704a');
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) rect(ctx, 197 + x * 11 - (y % 2) * 4, 63 + y * 9, 9, 7, (x + y) % 3 ? '#3a2426' : '#46302c');
  rect(ctx, 208, 78, 40, 42, '#0c0608');
  rect(ctx, 212, 113, 32, 4, '#4a2818');
  rect(ctx, 216, 109, 24, 4, '#5e3420');
  // Quadro torto
  rect(ctx, 206, 14, 42, 30, '#8a6428');
  dither(ctx, 209, 17, 36, 24, ['#2a3a4a', '#4a3a3a', '#2a2a20']);
};

const fire = (ctx: Ctx): void => {
  for (let i = 0; i < 30; i++) {
    const h = 6 + Math.abs(Math.sin(i * 1.7)) * 14 * Math.sin(((i + 1) / 31) * Math.PI);
    rect(ctx, i, 24 - h, 1, h, '#e0702c');
    rect(ctx, i, 24 - h * 0.7, 1, h * 0.7, '#ffb648');
    rect(ctx, i, 24 - h * 0.35, 1, h * 0.35, '#fff0b0');
  }
};

/** Cadeira vazia, de frente. */
const chair = (ctx: Ctx): void => {
  rect(ctx, 8, 0, 44, 62, '#1c0f14');
  rect(ctx, 11, 3, 38, 56, '#6b432e');
  rect(ctx, 15, 7, 30, 48, '#7a2436');
  rect(ctx, 15, 7, 30, 3, '#a03a4c');
  for (let y = 14; y < 52; y += 9) for (let x = 20; x < 44; x += 9) rect(ctx, x, y, 1, 1, '#d6a548');
  rect(ctx, 4, 58, 52, 14, '#1c0f14');
  rect(ctx, 6, 60, 48, 10, '#8a2c3c');
  rect(ctx, 6, 60, 48, 2, '#b04a5a');
  rect(ctx, 6, 70, 6, 26, '#4a2a1c');
  rect(ctx, 48, 70, 6, 26, '#3a2016');
};

/** Mão estendida vinda da esquerda; `ring` desenha a marca da aliança. */
const reach = (sleeve: string, skin: string, ring: boolean) => (ctx: Ctx): void => {
  for (let x = -BLEED; x < 62; x++) rect(ctx, x, 14 - x * 0.06, 1, 24 + x * 0.02, sleeve);
  rect(ctx, 60, 9, 5, 28, '#f0e6d8');
  rect(ctx, 65, 12, 18, 20, skin);
  for (let f = 0; f < 4; f++) rect(ctx, 82, 12 + f * 5, 18 - Math.abs(f - 1) * 3, 4, skin);
  rect(ctx, 72, 8, 14, 5, skin);
  for (let f = 1; f < 4; f++) rect(ctx, 80, 11 + f * 5, 16, 1, 'rgba(60,20,30,0.45)');
  if (ring) rect(ctx, 86, 22, 2, 4, '#fbe4d4');
};

const dark = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#05030a', '#0e0916', '#08050e']);
};

/** Um trecho de corredor: batente e duas portas. Vários, em fuga, fazem o fundo. */
const arch = (ctx: Ctx): void => {
  rect(ctx, 0, 0, 256, 2, '#2a1c36');
  rect(ctx, 0, 0, 2, 172, '#2a1c36');
  rect(ctx, 254, 0, 2, 172, '#2a1c36');
  rect(ctx, 0, 170, 256, 2, '#3a2634');
  for (const x of [4, 228]) {
    rect(ctx, x, 58, 24, 114, '#1a1024');
    rect(ctx, x + 2, 60, 20, 112, '#22152c');
    rect(ctx, x + 5, 66, 14, 36, '#1a1024');
    rect(ctx, x + 5, 110, 14, 48, '#1a1024');
    rect(ctx, x < 100 ? x + 18 : x + 4, 114, 2, 3, '#b08038');
  }
};

const lantern = (ctx: Ctx): void => {
  rect(ctx, 6, 14, 15, 20, '#1a0f14');
  rect(ctx, 8, 16, 11, 15, '#ffca6a');
  rect(ctx, 12, 18, 3, 10, '#fff4c8');
  rect(ctx, 4, 12, 19, 3, '#8a6428');
  rect(ctx, 4, 33, 19, 3, '#8a6428');
  line(ctx, 7, 12, 13, 4, 1, '#d6a548');
  line(ctx, 20, 12, 13, 4, 1, '#d6a548');
  for (let y = 0; y < 70; y++) rect(ctx, 16 + y * 0.55, y, 10 + y * 0.12, 1, y < 8 ? '#7a5038' : '#1c1430');
};

/** Mostrador do cofre, visto de perto. */
const safeDoor = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#1c2230', '#343c50', '#1a1e2c']);
  rect(ctx, 20, 6, 228, 128, '#10131c');
  dither(ctx, 23, 9, 222, 122, ['#4a5468', '#384054', '#262c3c']);
  for (const [x, y] of [[32, 18], [236, 18], [32, 122], [236, 122]]) {
    disc(ctx, x, y, 4, '#161a24');
    disc(ctx, x, y - 1, 3, '#8a94a8');
  }
  disc(ctx, 134, 70, 51, '#10131c');
  disc(ctx, 134, 70, 49, '#8a6428');
  rect(ctx, 133, 12, 3, 9, '#ffe08a');
};

const dial = (ctx: Ctx): void => {
  disc(ctx, 45, 45, 44, '#12141c');
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const from = i % 5 ? 38 : 33;
    line(ctx, 45 + Math.sin(a) * from, 45 - Math.cos(a) * from, 45 + Math.sin(a) * 42, 45 - Math.cos(a) * 42, 1, i ? '#e8e0cc' : '#ff6a50');
  }
  disc(ctx, 45, 45, 27, '#5a6478');
  disc(ctx, 45, 45, 24, '#8a94a8');
  disc(ctx, 42, 41, 14, '#b4bccc');
  for (let i = 0; i < 12; i++) disc(ctx, 45 + Math.sin(i * 0.5236) * 25, 45 - Math.cos(i * 0.5236) * 25, 2, '#3a4254');
  rect(ctx, 42, 24, 6, 42, '#4a5468');
  rect(ctx, 43, 24, 2, 42, '#dce2ee');
};

/** Sala de jantar, atrás dos hóspedes. */
const dining = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#1a0914', '#3c1322', '#5a1e2a']);
  for (let x = from(12); x < PW + BLEED; x += 12) rect(ctx, x, 0, 5, BACK_H, 'rgba(0,0,0,0.14)');
  for (let i = -1; i < 4; i++) {
    const x = 30 + i * 90;
    rect(ctx, x - 3, 14, 34, 66, '#2a1512');
    dither(ctx, x, 17, 28, 60, ['#121030', '#2a2a62']);
    rect(ctx, x + 13, 17, 2, 60, '#2a1512');
    rect(ctx, x, 44, 28, 2, '#2a1512');
    for (const s of [-8, 28]) {
      rect(ctx, x + s, 10, 8, 76, '#7a2030');
      rect(ctx, x + s + 2, 10, 2, 76, '#9a3040');
    }
  }
};

const cloth = (ctx: Ctx): void => {
  rect(ctx, 0, 0, 300, 2, '#fff6e2');
  dither(ctx, 0, 2, 300, 44, ['#e6dac8', '#c9b5ac', '#8a6878', '#4a2f4a']);
  for (let i = 0; i < 9; i++) {
    disc(ctx, 24 + i * 32, 9, 7, '#a894a0');
    disc(ctx, 24 + i * 32, 8, 7, '#fbf4e6');
    disc(ctx, 24 + i * 32, 8, 4, '#e0d2c8');
  }
};

/** Parede da escada, onde a casa pendura quem tomou. */
const stairs = (ctx: Ctx): void => {
  wall(ctx, ['#100a1a', '#2a1830', '#180e1e'], 16);
  for (let i = -6; i < 22; i++) {
    const x = i * 17;
    const y = 132 - i * 4;
    rect(ctx, x, y, 18, BACK_H - y, '#1c1018');
    rect(ctx, x, y, 18, 2, '#6b432e');
    rect(ctx, x + 6, y - 22, 2, 22, '#4a2c20');
    rect(ctx, x + 14, y - 24, 2, 24, '#4a2c20');
  }
  line(ctx, -BLEED, 129.7, PW + BLEED, 25.3, 3, '#8a5836');
  line(ctx, -BLEED, 128.7, PW + BLEED, 24.3, 1, '#c08a58');
};

const frame = (ctx: Ctx): void => {
  rect(ctx, 0, 0, 30, 38, '#1c0f14');
  rect(ctx, 1, 1, 28, 36, '#a87c34');
  rect(ctx, 1, 1, 28, 1, '#ffe08a');
  rect(ctx, 3, 3, 24, 32, '#5a3c18');
  dither(ctx, 4, 4, 22, 30, ['#2a2036', '#181024']);
};

/** O Foyer visto de dentro de um quadro. */
const foyer = (ctx: Ctx): void => {
  wall(ctx, ['#1a1020', '#3c2030', '#2a1622'], 16);
  rect(ctx, 0, 92, PW, 3, '#6b432e');
  for (let y = 95; y < BACK_H; y++) for (let x = from(1); x < PW + BLEED; x += 1) {
    const depth = 14 + (y - 95) * 0.5;
    if ((Math.floor((x - 134) / depth) + Math.floor(Math.sqrt(y - 95) * 1.6)) & 1) rect(ctx, x, y, 1, 1, '#4a4058');
    else rect(ctx, x, y, 1, 1, '#282236');
  }
  for (let y = 95; y < BACK_H; y++) rect(ctx, 134 - 18 - (y - 95) * 0.7, y, 36 + (y - 95) * 1.4, 1, (y - 95) % 9 < 1 ? '#c89040' : '#7a2030');
  rect(ctx, 104, 26, 60, 70, '#1c0f14');
  for (const x of [108, 135]) {
    rect(ctx, x, 30, 25, 65, '#6b3a24');
    rect(ctx, x + 4, 35, 17, 24, '#8a5030');
    rect(ctx, x + 4, 65, 17, 24, '#5a2e1c');
  }
  rect(ctx, 129, 62, 2, 4, '#ffd070');
  rect(ctx, 137, 62, 2, 4, '#ffd070');
  // Relógio parado
  rect(ctx, 204, 22, 26, 74, '#2c1814');
  rect(ctx, 206, 24, 22, 70, '#4e2c20');
  disc(ctx, 217, 37, 9, '#f0e2c0');
  rect(ctx, 217, 29, 1, 8, '#1c1018');
  rect(ctx, 212, 54, 10, 34, '#150b10');
  for (const x of [58, 176]) {
    rect(ctx, x, 52, 3, 44, '#a87c34');
    rect(ctx, x - 6, 50, 15, 3, '#d6a548');
    rect(ctx, x - 3, 94, 9, 3, '#8a6428');
    for (const dx of [-5, 0, 6]) {
      rect(ctx, x + dx, 43, 3, 7, '#f2e6ce');
      rect(ctx, x + dx, 39, 2, 4, '#ffd66e');
    }
    glow(ctx, x + 1, 42, 22, '#e09a50', 0.6);
  }
};

/** Moldura grossa por cima de tudo: você está do lado de dentro. */
const inside = (ctx: Ctx): void => {
  rect(ctx, 0, 0, PW, BACK_H, '#1c0f14');
  rect(ctx, 6, 13, PW - 12, BACK_H - 26, '#a87c34');
  rect(ctx, 6, 13, PW - 12, 1, '#ffe08a');
  rect(ctx, 11, 18, PW - 22, BACK_H - 36, '#5a3c18');
  ctx.clearRect(15, 22, PW - 30, BACK_H - 44);
};

const tablecloth = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#120a12', '#3a1c22', '#541f28']);
  for (let y = 0; y < BACK_H; y += 10) for (let x = (y / 10) % 2 ? 0 : 10; x < PW; x += 20) {
    rect(ctx, x, y, 1, 1, '#a8803c');
    rect(ctx, x - 1, y + 1, 3, 1, '#6a3038');
  }
  glow(ctx, 134, 64, 96, '#c87838', 0.45);
};

/** Lacres na ordem dos hóspedes, cada um com a cor da pessoa. */
const SEALS = ['#c04a68', '#4a68b8', '#5a9a48', '#c89030', '#9048a8', '#c85030', '#3a9080', '#8080a8'];
const envelope = (i: number) => (ctx: Ctx): void => {
  const lean = ((i * 3) % 5) - 2;
  for (let j = 0; j < 38; j++) {
    const dx = 4 + lean * (j / 38) * 1.6;
    rect(ctx, dx, j, 50, 1, j === 0 ? '#fff4d8' : j === 37 ? '#a88862' : '#e8d2a8');
  }
  line(ctx, 4, 0, 29, 21, 1, '#b8976c');
  line(ctx, 54, 0, 29, 21, 1, '#b8976c');
  line(ctx, 4 + lean, 37, 22, 20, 1, '#d0b488');
  line(ctx, 54 + lean, 37, 36, 20, 1, '#d0b488');
  disc(ctx, 29, 21, 6, '#2a1016');
  disc(ctx, 29, 20, 5, SEALS[i]);
  rect(ctx, 26, 17, 3, 1, '#ffffff');
  rect(ctx, 27, 20, 5, 1, 'rgba(0,0,0,0.35)');
  rect(ctx, 29, 18, 1, 5, 'rgba(0,0,0,0.35)');
};

const match = (ctx: Ctx): void => {
  line(ctx, 1, 12, 44, 38, 2, '#c8a070');
  rect(ctx, 34, 32, 30, 14, '#241a2c');
  rect(ctx, 32, 30, 8, 9, '#3a2c44');
};

const study = (ctx: Ctx): void => {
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
};

const pendulum = (ctx: Ctx): void => {
  line(ctx, 8, 0, 8, 36, 1, '#a87c34');
  disc(ctx, 8, 39, 7, '#d6a548');
  disc(ctx, 6, 37, 2, '#fff0b0');
};

/** Poltrona alta, de costas para nós. */
const armchair = (ctx: Ctx): void => {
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
};

/** Velhart de costas: nuca grisalha e casaca. Sentado, só a cabeça aparece. */
const velhart = (ctx: Ctx): void => {
  for (let y = 24; y < 96; y++) rect(ctx, 40 - Math.min(26, 10 + (y - 24) * 1.4), y, Math.min(52, 20 + (y - 24) * 2.8), 1, '#1a1420');
  for (let y = 26; y < 96; y++) rect(ctx, 40 + Math.min(24, 8 + (y - 24) * 1.4), y, 2, 1, '#5a3a34');
  rect(ctx, 39, 40, 2, 56, '#0e0a14');
  disc(ctx, 40, 14, 13, INK);
  disc(ctx, 40, 14, 12, '#9a96ac');
  disc(ctx, 36, 10, 7, '#c4c0d0');
  for (let i = 0; i < 9; i++) rect(ctx, 31 + i * 2, 6 + (i % 3), 1, 14, i % 2 ? '#7a7690' : '#dcd8e4');
  rect(ctx, 27, 14, 2, 6, '#c8a088');
  rect(ctx, 51, 14, 2, 6, '#a07c70');
};

/** Você, de costas, de chapéu. */
const stranger = (ctx: Ctx): void => {
  for (let y = 30; y < 96; y++) rect(ctx, 40 - Math.min(26, 10 + (y - 30) * 1.4), y, Math.min(52, 20 + (y - 30) * 2.8), 1, '#16203c');
  rect(ctx, 30, 16, 20, 16, '#3a2420');
  rect(ctx, 16, 14, 48, 5, '#4a3020');
  rect(ctx, 27, 0, 26, 15, '#5a3a26');
  rect(ctx, 27, 11, 26, 3, '#2a1814');
  rect(ctx, 27, 0, 26, 1, '#8a6040');
};

const restingHand = (ctx: Ctx): void => {
  rect(ctx, 0, 0, 17, 8, INK);
  rect(ctx, 1, 1, 12, 6, '#c8a088');
  for (const y of [1, 3, 5]) rect(ctx, 12, y, 5, 1, '#dcb49c');
  rect(ctx, 10, 1, 2, 3, '#ffe08a');
};

const key = (ctx: Ctx): void => {
  disc(ctx, 6, 6, 5, '#d6a548');
  ctx.clearRect(5, 5, 3, 3);
  rect(ctx, 10, 5, 14, 3, '#d6a548');
  rect(ctx, 19, 8, 2, 4, '#d6a548');
  rect(ctx, 23, 8, 2, 5, '#d6a548');
  rect(ctx, 10, 5, 14, 1, '#fff0b0');
};

const dawnSky = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#24306c', '#6e5494', '#d88078', '#ffbe74', '#ffeab0']);
};

const sun = (ctx: Ctx): void => {
  glow(ctx, 74, 74, 74, '#fff0b8', 1);
  disc(ctx, 74, 74, 17, '#fffce4');
};

const cloud = (n: number) => (ctx: Ctx): void => {
  for (let i = 0; i < n; i++) {
    const r = Math.round(2 + Math.sin(((i + 0.5) / n) * Math.PI) * 5);
    disc(ctx, 7 + i * 7, 12 - r, r, '#f2b0a0');
  }
  rect(ctx, 2, 11, n * 7 + 5, 2, '#c87c90');
};

const farHills = (ctx: Ctx): void => hill(ctx, PW, BACK_H, '#6a5480', (x) => 96 + Math.sin(x / 23) * 6);

const house = (ctx: Ctx): void => mansion(ctx, '#2c1c3c', '#c87c6c');

const houseNight = (ctx: Ctx): void => mansion(ctx, '#0b0816', '#2c2850');

const road = (ctx: Ctx): void => {
  hill(ctx, PW, BACK_H, '#33304e', (x) => 110 + Math.sin(x / 31 + 1) * 5);
  for (let y = 109; y < BACK_H; y++) rect(ctx, 88 + (y - 109) * 1.5, y, 9 + (y - 109) * 1.6, 1, y % 5 ? '#c08a78' : '#e8b490');
};

const pines = (ctx: Ctx): void => {
  for (const [x, h] of [[8, 60], [24, 44], [236, 52], [256, 74]]) pine(ctx, x, BACK_H, h, '#16132a');
};

/** Palco visto da plateia: boca de cena, tábuas e a caixa do ponto. */
const theater = (ctx: Ctx): void => {
  dither(ctx, 0, 0, PW, BACK_H, ['#0a0610', '#1c1020', '#120a16']);
  rect(ctx, 0, 116, PW, 24, '#5a3424');
  for (let i = -12; i <= 12; i++) line(ctx, 134 + i * 14, 116, 134 + i * 26, 140, 1, '#3a2018');
  rect(ctx, 0, 116, PW, 1, '#8a5836');
  rect(ctx, 0, 134, PW, 6, '#2a1712');
  // Bastidores pintados ao fundo
  for (const [x, h] of [[70, 60], [100, 74], [150, 70], [184, 58]]) {
    rect(ctx, x, 116 - h, 22, h, '#1e1428');
    gable(ctx, x + 11, 116 - h + 2, 13, 10, '#1e1428');
    rect(ctx, x + 8, 116 - h + 14, 6, 9, '#3a2a48');
  }
  // Caixa do ponto
  disc(ctx, 134, 137, 11, '#1a0f14');
  disc(ctx, 134, 138, 8, '#ffca6a');
  rect(ctx, 118, 138, 32, 2, '#2a1712');
};

/** Meia cortina, com a borda dourada à direita. */
const drape = (ctx: Ctx): void => {
  for (let x = 0; x < 150; x++) {
    const fold = Math.sin(x / 4.4) + Math.sin(x / 11) * 0.5;
    rect(ctx, x, 0, 1, 128 + Math.round(Math.sin(x / 4.4) * 2), fold > 0.7 ? '#9a3040' : fold > -0.3 ? '#7a2030' : '#561624');
  }
  rect(ctx, 146, 0, 4, 128, '#c89040');
  for (let x = 0; x < 150; x += 3) rect(ctx, x, 124 + Math.round(Math.sin(x / 4.4) * 2), 2, 5, '#c89040');
};

const beam = (ctx: Ctx): void => {
  for (let y = 0; y < 120; y++) {
    const half = 5 + y * 0.32;
    for (let x = -Math.floor(half); x < half; x++) if (((x * 3 + y * 5) & 7) / 8 < 0.75 - y / 260) rect(ctx, 45 + x, y, 1, 1, '#ffe7b8');
  }
};

/** Tudo que `stages.ts` pode pôr em cena. */
export const ART = {
  letter, paper, script, quill, blot, flame, clock, mirrorWall, mirrorGlass, figure, hand, parlor, fire, chair, reach, dark, arch, lantern,
  safeDoor, dial, dining, cloth, stairs, frame, foyer, inside, tablecloth, envelope, match, study, pendulum, armchair, velhart, stranger,
  theater, drape, beam, restingHand, key, dawnSky, sun, cloud, farHills, house, houseNight, road, pines,
};
