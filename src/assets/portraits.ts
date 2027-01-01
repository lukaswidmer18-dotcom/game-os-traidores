import Phaser from 'phaser';
import { GUEST_POOL } from '../data/npcs';
import { TRAIN_PORTRAITS } from '../data/train/cast';

/**
 * Retratos 48x60 pintados por código: volumes com luz de vela vinda da
 * esquerda, contraluz quente à direita e pontilhado entre os tons.
 * Cada hóspede tem quatro humores, com piscada e boca falando.
 */
export type Mood = 'neutral' | 'nervous' | 'angry' | 'sad' | 'smile';
export type Pose = 'open' | 'blink' | 'talk';
export type HairStyle = 'updo' | 'slick' | 'messy' | 'combed' | 'bob' | 'crop' | 'waves' | 'curls' | 'afro' | 'bald';

export const PORTRAIT_W = 48;
export const PORTRAIT_H = 60;
const MOODS: Mood[] = ['neutral', 'nervous', 'angry', 'sad', 'smile'];
const POSES: Pose[] = ['open', 'blink', 'talk'];

export interface PortraitConfig {
  skin: number;
  hair: number;
  cloth: number;
  hairStyle: HairStyle;
  glasses?: boolean;
  beard?: boolean;
  iris: number;
  lips: number;
  /** Largura do rosto, altura e quanto o queixo afina (0 a 1). */
  face: [rx: number, ry: number, taper: number];
  /** Altura das pálpebras: 1 semicerrado, 2 normal, 3 arregalado. */
  eye: 1 | 2 | 3;
  brow: number;
  outfit: 'lace' | 'suit' | 'cardigan' | 'vest' | 'choker' | 'braces' | 'apron' | 'butler' | 'gown' | 'cassock' | 'scarf' | 'coat';
  moustache?: 'pencil' | 'grey';
  freckles?: boolean;
  wrinkles?: boolean;
  lashes?: boolean;
  earrings?: number;
}

export const PORTRAIT_CONFIGS: Record<string, PortraitConfig> = {
  helena: { skin: 0xf0c4a6, hair: 0x4a3550, cloth: 0xd886ac, hairStyle: 'updo', iris: 0x4c6b7a, lips: 0xb8596a, face: [10.5, 14, 0.42], eye: 1, brow: 1, outfit: 'lace', lashes: true, earrings: 0xf3ead8 },
  bento: { skin: 0xdba27a, hair: 0x241e2c, cloth: 0x5f7fda, hairStyle: 'slick', iris: 0x5a3a24, lips: 0xa85a50, face: [11, 14, 0.3], eye: 2, brow: 2, outfit: 'suit', moustache: 'pencil' },
  marina: { skin: 0xf6cdb0, hair: 0xa2562c, cloth: 0x86c46e, hairStyle: 'messy', iris: 0x3f7f58, lips: 0xc8655c, face: [10.5, 13, 0.36], eye: 3, brow: 1, outfit: 'cardigan', freckles: true, lashes: true },
  davi: { skin: 0xc58a5c, hair: 0x2e2622, cloth: 0xe0ad48, hairStyle: 'combed', iris: 0x3a2a20, lips: 0x94564a, face: [10.5, 14.5, 0.32], eye: 2, brow: 2, outfit: 'vest', glasses: true },
  cassia: { skin: 0xeebfb0, hair: 0x261c34, cloth: 0xb765c4, hairStyle: 'bob', iris: 0x7a5aa8, lips: 0xa82440, face: [10, 14.5, 0.52], eye: 1, brow: 1, outfit: 'choker', lashes: true, earrings: 0xd8b24c },
  otto: { skin: 0xdc9a70, hair: 0x9c5428, cloth: 0xdb6446, hairStyle: 'crop', iris: 0x4a6a80, lips: 0xa85648, face: [12.5, 14, 0.12], eye: 2, brow: 2, outfit: 'braces', beard: true },
  rosa: { skin: 0xc88e68, hair: 0xa09eac, cloth: 0x5fb8a0, hairStyle: 'updo', iris: 0x4a3626, lips: 0xa65a54, face: [12, 13, 0.18], eye: 2, brow: 1, outfit: 'apron', wrinkles: true, earrings: 0xd8b24c },
  tulio: { skin: 0xe4b896, hair: 0xb0b0bd, cloth: 0xa6a6cc, hairStyle: 'slick', iris: 0x64748a, lips: 0xa06a60, face: [10, 15, 0.38], eye: 1, brow: 2, outfit: 'butler', moustache: 'grey', wrinkles: true },
  amalia: { skin: 0xf2c8a8, hair: 0x7a3a24, cloth: 0xb83248, hairStyle: 'waves', iris: 0x5a7a4a, lips: 0xc02c3c, face: [10.5, 13.5, 0.4], eye: 2, brow: 1, outfit: 'gown', lashes: true, earrings: 0xf3ead8 },
  inacio: { skin: 0xd8a888, hair: 0xa8a4b0, cloth: 0x4a4660, hairStyle: 'bald', iris: 0x5a6a7a, lips: 0x9a6458, face: [11.5, 14.5, 0.22], eye: 1, brow: 2, outfit: 'cassock', wrinkles: true },
  vicente: { skin: 0xb8805a, hair: 0x6a3c22, cloth: 0x4a94a4, hairStyle: 'curls', iris: 0x6a4a2a, lips: 0x9a5648, face: [10, 14, 0.36], eye: 3, brow: 2, outfit: 'scarf' },
  zilda: { skin: 0x8a5638, hair: 0x231a22, cloth: 0xd8d0c4, hairStyle: 'afro', iris: 0x3a2418, lips: 0x8a3c3c, face: [10.5, 14, 0.34], eye: 2, brow: 1, outfit: 'coat', glasses: true, lashes: true, earrings: 0xd8b24c },
  ...TRAIN_PORTRAITS,
};

export function portraitKey(npcId: string, mood: Mood = 'neutral', pose: Pose = 'open'): string {
  return `portrait-${npcId}-${mood}-${pose}`;
}

export function ensurePortraits(scene: Phaser.Scene): void {
  for (const npc of GUEST_POOL) {
    for (const mood of MOODS) {
      for (const pose of POSES) {
        const key = portraitKey(npc.id, mood, pose);
        if (scene.textures.exists(key)) continue;
        const canvas = scene.textures.createCanvas(key, PORTRAIT_W, PORTRAIT_H);
        if (!canvas) continue;
        paintPortrait(canvas.context, PORTRAIT_CONFIGS[npc.id], mood, pose);
        canvas.refresh();
      }
    }
  }
}

type Rgb = [number, number, number];
type Mask = (x: number, y: number) => boolean;

const INK: Rgb = [26, 14, 32];
const RIM: Rgb = [255, 168, 92];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

const rgb = (hex: number): Rgb => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: Rgb): string => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')})`;

/** Do sombreado (puxado para o roxo) ao iluminado (puxado para a vela). */
function ramp(hex: number): Rgb[] {
  const c = rgb(hex);
  return [mix(c, [38, 18, 58], 0.62), mix(c, [58, 26, 66], 0.36), mix(c, [90, 40, 70], 0.12), c, mix(c, [255, 226, 176], 0.38)];
}

export function paintPortrait(ctx: CanvasRenderingContext2D, cfg: PortraitConfig, mood: Mood, pose: Pose): void {
  const px = (x: number, y: number, w: number, h: number, color: Rgb) => {
    ctx.fillStyle = css(color);
    ctx.fillRect(x, y, w, h);
  };
  /** Pinta um volume: a luz cai com a posição dentro da caixa informada. */
  const volume = (mask: Mask, hex: number, cx: number, cy: number, rx: number, ry: number, texture?: (x: number, y: number) => number) => {
    const tones = ramp(hex);
    for (let y = 0; y < PORTRAIT_H; y++) {
      for (let x = 0; x < PORTRAIT_W; x++) {
        if (!mask(x, y)) continue;
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        const light = 2.75 - nx * 1.15 - ny * 0.75 - (nx * nx + ny * ny) * 0.35 + (texture?.(x, y) ?? 0);
        const level = Math.max(0, Math.min(4, Math.floor(light + BAYER[y % 4][x % 4] / 16 * 0.7)));
        const rim = !mask(x + 1, y) && x > cx;
        px(x, y, 1, 1, rim ? mix(tones[Math.max(1, level)], RIM, 0.55) : tones[level]);
      }
    }
  };

  const [rx, ry, taper] = cfg.face;
  const cx = 24;
  const cy = 27;
  const skin = ramp(cfg.skin);
  const hair = ramp(cfg.hair);
  const cloth = ramp(cfg.cloth);
  const strands = (x: number, y: number) => ((x * 3 + Math.floor(y / 3)) % 5 === 0 ? -0.8 : (x + Math.floor(y / 4)) % 7 === 0 ? 0.9 : 0);

  const head: Mask = (x, y) => {
    const t = (y - cy) / ry;
    if (Math.abs(t) > 1) return false;
    const w = rx * Math.pow(1 - Math.pow(Math.abs(t), 2.4), 0.5) * (t > 0 ? 1 - taper * t * t : 1);
    return Math.abs(x - cx) <= w;
  };
  const grown = (gx: number, gy: number): Mask => (x, y) => Math.hypot((x - cx) / (rx + gx), (y - cy + 1) / (ry + gy)) <= 1;

  // --- Cabelo de trás ---
  if (cfg.hairStyle === 'updo') {
    volume((x, y) => Math.hypot((x - 25) / 7, (y - 8) / 6) <= 1, cfg.hair, 25, 8, 7, 6, strands);
    volume((x, y) => y < 34 && grown(2.4, 2.2)(x, y), cfg.hair, cx, 20, rx + 3, 16, strands);
  } else if (cfg.hairStyle === 'bob') {
    volume((x, y) => (y < 26 ? grown(3, 3)(x, y) : y < 43 && Math.abs(x - cx) <= rx + 3.4 - (y > 40 ? y - 40 : 0)), cfg.hair, cx, 26, rx + 4, 18, strands);
  } else if (cfg.hairStyle === 'messy') {
    volume((x, y) => (y < 26 ? grown(4, 3)(x, y) : y < 45 && Math.abs(x - cx) <= rx + 4 + Math.sin(y * 0.9) * 1.2 - (y > 40 ? (y - 40) * 0.7 : 0)), cfg.hair, cx, 26, rx + 5, 19, strands);
  } else if (cfg.hairStyle === 'waves') {
    volume((x, y) => (y < 26 ? grown(3.6, 3)(x, y) : y < 52 && Math.abs(x - cx - Math.sin(y * 0.55) * 1.4) <= rx + 4.4 - (y > 47 ? (y - 47) * 1.4 : 0)), cfg.hair, cx, 28, rx + 5, 22, strands);
  } else if (cfg.hairStyle === 'afro') {
    volume((x, y) => Math.hypot((x - cx) / (rx + 6.5), (y - 19) / 15.5) <= 1 + Math.sin(x * 1.7 + y * 1.3) * 0.025, cfg.hair, cx, 19, rx + 7, 16, (x, y) => ((x * 5 + y * 3) % 7 === 0 ? 0.9 : (x * 3 + y * 7) % 5 === 0 ? -0.7 : 0));
  } else if (cfg.hairStyle === 'curls') {
    volume((x, y) => y < 27 && Math.hypot((x - cx) / (rx + 3), (y - 19) / 14) <= 1 + Math.sin(x * 1.3) * 0.05, cfg.hair, cx, 19, rx + 4, 14, (x, y) => ((x * 3 + y * 5) % 6 === 0 ? 0.9 : (x + y * 2) % 5 === 0 ? -0.8 : 0));
  } else if (cfg.hairStyle === 'bald') {
    volume((x, y) => y > 18 && y < 30 && grown(1.8, 1.6)(x, y), cfg.hair, cx, 24, rx + 2, 9, strands);
  } else {
    volume((x, y) => y < 25 && grown(1.4, 1.6)(x, y), cfg.hair, cx, 20, rx + 2, 14, strands);
  }

  // --- Ombros e pescoço ---
  const build = cfg.face[0] - 10;
  const shoulders: Mask = (x, y) => y >= 45 && Math.abs(x - cx) <= Math.min(22 + build * 0.6, 8 + build + Math.pow(y - 44, 0.72) * 4.4);
  volume(shoulders, cfg.cloth, cx, 54, 22, 11);
  volume((x, y) => y >= 36 && y < 48 - Math.abs(x - cx) * 0.35 && Math.abs(x - cx) <= 4.6 + build * 0.7, cfg.skin, cx + 2, 38, 7, 12, (_x, y) => (y < 43 ? -1.3 : 0));

  paintOutfit(cfg, px, shoulders, cloth, cx);

  // --- Rosto ---
  volume((x, y) => Math.abs(y - 29) <= 3 && Math.abs(Math.abs(x - cx) - rx) <= 1.6, cfg.skin, cx, 29, rx + 2, 5, () => -0.6);
  volume(head, cfg.skin, cx - 0.5, cy + 1, rx + 1, ry + 2, (x, y) => (y < 20 ? -0.5 : 0) + (Math.abs(y - 31) < 3 && x < cx - 4 ? 0.35 : 0));
  // Maçãs do rosto
  const blush = mix(skin[3], rgb(0xe0606a), mood === 'angry' ? 0.42 : 0.24);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) if (i % 2 === 0 || mood === 'angry') px(cx + side * 7 - 1 + (i % 2), 31 + (i >> 1), 2, 1, side > 0 ? mix(blush, skin[1], 0.4) : blush);
  if (cfg.freckles) for (const [x, y] of [[16, 31], [18, 32], [20, 31], [28, 31], [30, 32], [31, 31]]) px(x, y, 1, 1, mix(skin[2], rgb(0x9a4a24), 0.5));
  if (cfg.wrinkles) {
    px(18, 19, 5, 1, skin[2]);
    px(26, 19, 5, 1, skin[1]);
    px(18, 34, 1, 3, skin[1]);
    px(30, 34, 1, 3, skin[1]);
    px(17, 30, 3, 1, skin[2]);
    px(29, 30, 3, 1, skin[1]);
  }

  // Barba antes da boca
  if (cfg.beard) {
    volume((x, y) => head(x, y - 1) && y > 30 && (y > 35 || Math.abs(x - cx) > 5 + (35 - y) * 0.9), cfg.hair, cx, 35, rx, 9, strands);
    px(19, 34, 10, 2, hair[2]);
    px(19, 34, 5, 1, hair[3]);
  }

  // Nariz: luz de um lado, sombra do outro
  px(24, 26, 1, 5, skin[4]);
  px(25, 27, 1, 5, skin[1]);
  px(23, 31, 3, 1, skin[3]);
  px(22, 32, 1, 1, skin[1]);
  px(23, 32, 2, 1, skin[2]);
  px(25, 32, 1, 1, skin[0]);
  if (build > 1) px(26, 31, 1, 1, skin[1]);

  paintEyes(cfg, px, mood, pose, skin, hair);
  paintMouth(cfg, px, mood, pose, skin);

  // --- Cabelo da frente ---
  paintFringe(cfg, volume, px, head, hair, strands, cx, rx);

  if (cfg.earrings) {
    for (const x of [cx - Math.round(rx) - 1, cx + Math.round(rx)]) {
      if (cfg.hairStyle === 'bob') continue;
      px(x, 33, 2, 2, rgb(cfg.earrings));
      px(x, 33, 1, 1, [255, 255, 255]);
    }
  }
  if (mood === 'nervous') {
    // Gota de suor
    px(33, 21, 1, 1, [214, 236, 255]);
    px(32, 22, 2, 2, [176, 214, 246]);
    px(32, 22, 1, 1, [255, 255, 255]);
  }

  outlineSilhouette(ctx);
}

type Px = (x: number, y: number, w: number, h: number, color: Rgb) => void;

function paintEyes(cfg: PortraitConfig, px: Px, mood: Mood, pose: Pose, skin: Rgb[], hair: Rgb[]): void {
  const open = Math.max(1, Math.min(3, cfg.eye + (mood === 'nervous' ? 1 : mood === 'smile' || mood === 'sad' ? -0.5 : 0)));
  const height = Math.round(open);
  const y = 27;
  for (const side of [-1, 1]) {
    const x = side < 0 ? 17 : 27; // 5 px de largura cada
    px(x, y - 2, 5, 1, skin[side < 0 ? 2 : 1]);
    if (pose === 'blink') {
      px(x, y + 1, 5, 1, INK);
      px(x + 1, y + 2, 3, 1, skin[1]);
    } else {
      px(x, y, 5, height, [246, 238, 228]);
      px(x, y, 5, 1, height > 1 ? [205, 190, 200] : [236, 226, 220]);
      const look = mood === 'nervous' ? 2 : mood === 'sad' ? 1 : 1.5;
      const ix = x + Math.floor(side < 0 ? look + 0.5 : look);
      px(ix, y, 2, height, rgb(cfg.iris));
      px(ix + (side < 0 ? 1 : 0), y, 1, height, INK);
      px(ix, y, 1, 1, [255, 255, 255]);
      px(x, y - 1, 5, 1, INK);
      if (cfg.lashes) px(side < 0 ? x - 1 : x + 5, y - 1, 1, 1, INK);
      if (cfg.outfit === 'choker') px(side < 0 ? x - 1 : x + 5, y - 2, 1, 1, INK);
      px(x + 1, y + height, 3, 1, skin[side < 0 ? 2 : 1]);
    }
    // Sobrancelha: o humor está quase todo aqui
    const inner = { neutral: 0, nervous: -2, angry: 2, sad: -2, smile: -1 }[mood];
    const outer = { neutral: 0, nervous: 0, angry: -1, sad: 1, smile: 0 }[mood];
    for (let i = 0; i < 6; i++) {
      const t = side < 0 ? i / 5 : 1 - i / 5; // 1 = perto do nariz
      const by = 23 - (cfg.eye === 3 ? 1 : 0) + Math.round(outer * (1 - t) + inner * t + (t < 0.25 ? 0.6 : 0));
      px((side < 0 ? 16 : 27) + i, by, 1, cfg.brow, mix(hair[0], INK, 0.25));
    }
  }
  if (cfg.glasses) {
    const frame: Rgb = [214, 176, 96];
    for (const x of [15, 26]) {
      px(x + 1, 24, 6, 1, frame);
      px(x + 1, 31, 6, 1, mix(frame, INK, 0.35));
      px(x, 25, 1, 6, frame);
      px(x + 7, 25, 1, 6, mix(frame, INK, 0.35));
      px(x + 5, 25, 1, 1, [255, 246, 220]);
      px(x + 4, 26, 1, 1, [255, 246, 220]);
    }
    px(23, 26, 3, 1, frame);
  }
}

function paintMouth(cfg: PortraitConfig, px: Px, mood: Mood, pose: Pose, skin: Rgb[]): void {
  const lip = rgb(cfg.lips);
  const dark: Rgb = [74, 20, 34];
  const y = 36;
  if (pose === 'talk') {
    const w = mood === 'angry' ? 7 : 5;
    const x = 24 - (w >> 1);
    px(x, y - 1, w, 1, lip);
    px(x, y, w, 2, dark);
    px(x + 1, y, w - 2, 1, [244, 234, 222]);
    px(x + 1, y + 2, w - 2, 1, mix(lip, skin[3], 0.2));
  } else if (mood === 'smile') {
    px(20, y - 1, 1, 1, dark);
    px(28, y - 1, 1, 1, dark);
    px(21, y, 7, 1, dark);
    px(22, y + 1, 5, 1, lip);
  } else if (mood === 'angry') {
    px(21, y, 7, 1, dark);
    px(20, y + 1, 1, 1, dark);
    px(28, y + 1, 1, 1, dark);
    px(22, y, 5, 1, [226, 212, 204]);
    px(22, y + 1, 5, 1, lip);
  } else if (mood === 'sad' || mood === 'nervous') {
    px(22, y, 5, 1, dark);
    px(21, y + 1, 1, 1, dark);
    px(27, y + 1, 1, 1, dark);
    px(22, y + 1, 5, 1, mix(lip, skin[3], 0.3));
  } else {
    px(21, y, 7, 1, mix(lip, dark, 0.65));
    px(22, y - 1, 5, 1, mix(lip, skin[3], 0.25));
    px(22, y + 1, 5, 1, lip);
    if (cfg.outfit === 'choker' || cfg.moustache === 'pencil') px(28, y - 1, 1, 1, dark);
  }
  px(23, y + 3, 3, 1, skin[1]);
  const hair = ramp(cfg.hair);
  if (cfg.moustache === 'pencil') {
    px(20, 34, 4, 1, hair[0]);
    px(25, 34, 4, 1, hair[0]);
    px(19, 35, 1, 1, hair[0]);
    px(29, 35, 1, 1, hair[0]);
    px(23, 39, 3, 2, hair[0]);
  }
  if (cfg.moustache === 'grey') {
    px(19, 33, 11, 1, hair[3]);
    px(18, 34, 5, 2, hair[2]);
    px(26, 34, 5, 2, hair[1]);
    px(18, 34, 3, 1, hair[4]);
  }
}

function paintFringe(
  cfg: PortraitConfig,
  volume: (mask: Mask, hex: number, cx: number, cy: number, rx: number, ry: number, texture?: (x: number, y: number) => number) => void,
  px: Px, head: Mask, hair: Rgb[], strands: (x: number, y: number) => number, cx: number, rx: number,
): void {
  const cap = (line: (x: number) => number, lift = 2): Mask => (x, y) =>
    y < line(x) && Math.hypot((x - cx) / (rx + 1.2), (y - 26) / (15 + lift)) <= 1;
  const paint = (mask: Mask) => volume(mask, cfg.hair, cx - 2, 18, rx + 4, 12, strands);
  switch (cfg.hairStyle) {
    case 'updo':
      paint(cap((x) => 15.5 + Math.pow(Math.abs(x - 22) / 4, 1.9) * 1.9));
      break;
    case 'slick':
      paint(cap((x) => 15 + (Math.abs(x - cx) > rx - 2 ? 13 : Math.pow(Math.abs(x - 24) / 5, 2) * 1.4)));
      for (let i = 0; i < 4; i++) px(17 + i * 4, 11 + (i % 2), 3, 1, hair[4]);
      break;
    case 'messy':
      paint(cap((x) => 18 + ((x * 7) % 5) * 0.9 + (Math.abs(x - cx) > rx - 2.5 ? 15 : 0), 3));
      break;
    case 'combed':
      paint(cap((x) => (x < 19 ? 21 - (x - 13) * 0.3 : 14 + (x - 19) * 0.48) + (Math.abs(x - cx) > rx - 1.5 ? 6 : 0), 3));
      px(19, 11, 1, 6, hair[0]);
      px(22, 11, 7, 1, hair[4]);
      break;
    case 'bob':
      paint(cap((x) => 21 + (Math.abs(x - cx) > rx - 2 ? 20 : 0), 3));
      volume((x, y) => y > 18 && y < 42 && Math.abs(Math.abs(x - cx) - rx) <= 2, cfg.hair, cx - 4, 26, rx + 3, 16, strands);
      px(15, 13, 8, 1, hair[4]);
      break;
    case 'crop':
      paint(cap((x) => 16.5 + (Math.abs(x - cx) > rx - 2 ? 12 : 0) + ((x * 5) % 3) * 0.5));
      break;
    case 'waves':
      paint(cap((x) => (x > 27 ? 20 - (35 - x) * 0.35 : 14.5 + Math.pow((27 - x) / 5, 1.7) * 2) + (Math.abs(x - cx) > rx - 2.2 ? 14 : 0), 3));
      px(18, 12, 6, 1, hair[4]);
      px(28, 13, 4, 1, hair[4]);
      break;
    case 'curls':
      paint(cap((x) => 16.5 + Math.abs(Math.sin(x * 0.95)) * 3.4 + (Math.abs(x - cx) > rx - 2 ? 8 : 0), 4));
      for (let i = 0; i < 5; i++) px(15 + i * 4, 11 + (i % 2) * 2, 2, 1, hair[4]);
      break;
    case 'afro':
      paint(cap((x) => 16 + Math.pow(Math.abs(x - cx) / 6, 2) * 1.6 + (x % 2), 4));
      break;
    case 'bald':
      volume((x, y) => y > 19 && y < 31 && head(x, y) && Math.abs(x - cx) > rx - 1.8, cfg.hair, cx, 25, rx + 2, 8, strands);
      px(19, 15, 5, 2, ramp(cfg.skin)[4]);
      px(20, 14, 3, 1, ramp(cfg.skin)[4]);
      break;
  }
  // Sombra do cabelo na testa
  for (let x = 12; x < 37; x++) {
    for (let y = 12; y < 24; y++) {
      if (head(x, y) && y === 22 && cfg.hairStyle === 'bob' && Math.abs(x - cx) < rx - 2) px(x, y, 1, 1, ramp(cfg.skin)[1]);
    }
  }
}

function paintOutfit(cfg: PortraitConfig, px: Px, shoulders: Mask, cloth: Rgb[], cx: number): void {
  const white: Rgb = [240, 232, 222];
  const shadeWhite: Rgb = [186, 172, 188];
  const dark: Rgb = [40, 28, 48];
  const lapels = (color: Rgb, light: Rgb, shirt: Rgb) => {
    for (let y = 46; y < 60; y++) {
      const w = Math.max(1, 7 - Math.floor((y - 46) * 0.45));
      px(cx - w, y, w * 2 + 1, 1, shirt);
      px(cx + 1, y, w, 1, mix(shirt, shadeWhite, 0.6));
      px(cx - w - 3, y, 3, 1, light);
      px(cx + w + 1, y, 3, 1, color);
    }
  };
  const bow = (color: Rgb) => {
    px(cx - 4, 47, 3, 3, color);
    px(cx + 2, 47, 3, 3, mix(color, INK, 0.4));
    px(cx - 1, 48, 3, 1, mix(color, INK, 0.2));
    px(cx - 4, 47, 1, 1, mix(color, white, 0.4));
  };
  switch (cfg.outfit) {
    case 'lace':
      px(19, 43, 11, 4, white);
      px(25, 43, 5, 4, shadeWhite);
      for (let x = 18; x < 32; x += 2) px(x, 47, 1, 2, x < cx ? white : shadeWhite);
      px(23, 46, 3, 3, [196, 60, 84]);
      px(23, 46, 1, 1, white);
      for (let y = 51; y < 60; y += 3) px(cx, y, 1, 1, white);
      break;
    case 'suit':
      lapels(cloth[1], cloth[4], white);
      bow([150, 36, 54]);
      px(34, 53, 4, 2, white);
      break;
    case 'cardigan':
      lapels(cloth[1], cloth[4], [246, 222, 190]);
      px(20, 46, 9, 1, [246, 222, 190]);
      for (let y = 52; y < 60; y += 3) px(cx + 1, y, 2, 1, [122, 70, 40]);
      break;
    case 'vest':
      for (let y = 46; y < 60; y++) for (let x = 2; x < 47; x++) if (shoulders(x, y) && Math.abs(x - cx) > 11) px(x, y, 1, 1, x < cx ? white : shadeWhite);
      lapels(cloth[1], cloth[4], white);
      for (let y = 47; y < 60; y++) px(cx - 1, y, y < 49 ? 3 : 2, 1, [96, 44, 40]);
      break;
    case 'choker': {
      const skin = ramp(cfg.skin);
      for (let y = 46; y < 52; y++) {
        const w = 13 - (y - 46) * 2;
        px(cx - w, y, w, 1, skin[3]);
        px(cx, y, w, 1, skin[2]);
      }
      px(19, 42, 11, 2, dark);
      px(23, 43, 3, 3, [84, 190, 168]);
      px(23, 43, 1, 1, white);
      break;
    }
    case 'braces':
      px(19, 45, 5, 3, cloth[4]);
      px(25, 45, 5, 3, cloth[2]);
      for (let y = 47; y < 60; y++) {
        px(13, y, 3, 1, [92, 54, 40]);
        px(33, y, 3, 1, [64, 36, 36]);
      }
      for (let y = 50; y < 60; y += 4) px(cx, y, 1, 1, white);
      break;
    case 'apron':
      for (let y = 51; y < 60; y++) {
        px(14, y, 11, 1, white);
        px(25, y, 10, 1, shadeWhite);
      }
      for (let y = 46; y < 51; y++) {
        px(13 + (y - 46 >> 1), y, 3, 1, white);
        px(33 - (y - 46 >> 1), y, 3, 1, shadeWhite);
      }
      px(18, 45, 13, 1, cloth[4]);
      break;
    case 'gown': {
      const skin = ramp(cfg.skin);
      for (let y = 46; y < 55; y++) {
        const w = 15 - Math.floor((y - 46) * 1.7);
        px(cx - w, y, w, 1, skin[3]);
        px(cx, y, w, 1, skin[2]);
      }
      for (let i = 0; i < 9; i++) px(cx - 8 + i * 2, 45 + Math.round(3.4 - Math.abs(i - 4) * 0.85), 1, 1, i < 5 ? white : shadeWhite);
      px(cx - 1, 50, 3, 3, [214, 176, 96]);
      px(cx - 1, 50, 1, 1, white);
      break;
    }
    case 'cassock':
      px(cx - 5, 44, 11, 3, dark);
      px(cx - 2, 44, 5, 3, white);
      px(cx + 1, 44, 2, 3, shadeWhite);
      for (let y = 49; y < 60; y += 3) px(cx, y, 1, 1, cloth[4]);
      px(cx - 9, 48, 1, 12, cloth[4]);
      px(cx + 9, 48, 1, 12, cloth[0]);
      break;
    case 'scarf':
      for (let y = 42; y < 49; y++) {
        const w = 7 + (y - 42) * 0.8;
        px(Math.round(cx - w), y, Math.round(w), 1, y % 3 ? [214, 158, 74] : [240, 206, 132]);
        px(cx, y, Math.round(w), 1, y % 3 ? [158, 104, 56] : [192, 142, 80]);
      }
      for (let y = 49; y < 60; y++) px(cx - 7, y, 6, 1, y % 3 ? [214, 158, 74] : [240, 206, 132]);
      for (let y = 50; y < 60; y++) px(36, y, 1, 1, dark);
      break;
    case 'coat':
      lapels(shadeWhite, white, [96, 120, 128]);
      for (let y = 46; y < 60; y++) px(cx, y, 1, 1, [58, 78, 88]);
      px(33, 53, 5, 1, shadeWhite);
      px(35, 50, 1, 4, [150, 36, 54]);
      break;
    case 'butler':
      for (let y = 45; y < 60; y++) for (let x = 0; x < 48; x++) if (shoulders(x, y) && Math.abs(x - cx) > 9) px(x, y, 1, 1, x < 12 ? [74, 66, 96] : dark);
      lapels(cloth[1], cloth[3], white);
      bow([34, 26, 42]);
      break;
  }
}

function outlineSilhouette(ctx: CanvasRenderingContext2D): void {
  const { data } = ctx.getImageData(0, 0, PORTRAIT_W, PORTRAIT_H);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < PORTRAIT_W && y < PORTRAIT_H && data[(y * PORTRAIT_W + x) * 4 + 3] > 0;
  ctx.fillStyle = css(INK);
  for (let y = 0; y < PORTRAIT_H; y++) {
    for (let x = 0; x < PORTRAIT_W; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y + 1))) ctx.fillRect(x, y, 1, 1);
    }
  }
}
