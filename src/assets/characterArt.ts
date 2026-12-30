import Phaser from 'phaser';
import { GUEST_POOL } from '../data/npcs';
import { HairStyle, PORTRAIT_CONFIGS } from './portraits';

/**
 * Personagens do mapa desenhados a partir da MESMA configuração dos retratos:
 * cor de cabelo, penteado, roupa, barba e óculos coincidem. Como as pistas
 * descrevem aparência, o boneco precisa ser confiável.
 *
 * Texturas: char-{id}-{direção}-{0 parado | 1 e 2 passos}.
 */
export type Facing = 'down' | 'up' | 'left' | 'right';

const W = 20;
const H = 30;
const OUTLINE = '#150d1c';
const FACINGS: Facing[] = ['down', 'up', 'left', 'right'];

interface Look {
  skin: number;
  hair: number;
  cloth: number;
  hairStyle: HairStyle;
  glasses?: boolean;
  beard?: boolean;
  skirt: boolean;
  hat?: number;
}

const PLAYER_LOOK: Look = {
  skin: 0xe2ac86, hair: 0x7a4a2c, cloth: 0x3f4f78, hairStyle: 'crop',
  skirt: false, hat: 0x5b4636,
};

export function charKey(id: string, facing: Facing, frame: number): string {
  return `char-${id}-${facing}-${frame}`;
}

export function ensureCharacterArt(scene: Phaser.Scene): void {
  const looks: Array<[string, Look]> = [
    ['player', PLAYER_LOOK],
    ...GUEST_POOL.map((n): [string, Look] => [n.id, { ...PORTRAIT_CONFIGS[n.id], skirt: n.gender === 'f' }]),
  ];
  for (const [id, look] of looks) {
    for (const facing of FACINGS) {
      for (let frame = 0; frame < 3; frame++) {
        const key = charKey(id, facing, frame);
        if (scene.textures.exists(key)) continue;
        const canvas = scene.textures.createCanvas(key, W, H);
        if (!canvas) continue;
        const ctx = canvas.context;
        if (facing === 'left') {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
        }
        drawCharacter(ctx, look, facing === 'left' ? 'right' : facing, frame);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        outline(ctx);
        canvas.refresh();
      }
    }
  }
}

function tone(color: number, k: number): string {
  const c = (shift: number) => Math.max(0, Math.min(255, Math.round(((color >> shift) & 255) * k)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function drawCharacter(ctx: CanvasRenderingContext2D, look: Look, facing: Exclude<Facing, 'left'>, frame: number): void {
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const side = facing === 'right';
  const bob = frame === 0 ? 0 : 1;
  const [skin, skinDark] = [tone(look.skin, 1), tone(look.skin, 0.8)];
  const [cloth, clothDark, clothLight] = [tone(look.cloth, 0.92), tone(look.cloth, 0.66), tone(look.cloth, 1.12)];
  const [hair, hairDark, hairLight] = [tone(look.hair, 1), tone(look.hair, 0.72), tone(look.hair, 1.45)];
  const shoe = '#2a1c1a';
  const legs = look.skirt ? skinDark : '#33304a';

  // Pernas: nos passos, uma avança enquanto a outra recolhe
  const lift = (leg: number) => (frame === 0 ? 0 : (frame === 1) === (leg === 0) ? 2 : 0);
  if (side) {
    const spread = frame === 0 ? 0 : 2;
    px(8 - spread, 22, 3, 5 - lift(0) / 2, legs);
    px(10 + spread, 22, 3, 5 - lift(1) / 2, legs);
    px(8 - spread, 26 - lift(0) / 2, 4, 2, shoe);
    px(10 + spread, 26 - lift(1) / 2, 4, 2, shoe);
  } else {
    [6, 11].forEach((x, leg) => {
      px(x, 22, 3, 5 - lift(leg), legs);
      px(x, 26 - lift(leg), 3, 2, shoe);
    });
  }

  // Tronco
  const y = bob;
  const left = side ? 6 : 5;
  const width = side ? 8 : 10;
  px(left, 14 + y, width, 9, cloth);
  px(left, 14 + y, width, 1, clothLight);
  px(left + width - 2, 15 + y, 2, 8, clothDark);
  if (look.skirt) {
    px(left - 1, 20 + y, width + 2, 4, cloth);
    px(left - 1, 23 + y, width + 2, 1, clothDark);
  } else {
    px(left, 20 + y, width, 1, clothDark);
  }
  if (facing === 'down') {
    px(8, 14 + y, 4, 2, skin);
    px(9, 16 + y, 2, 1, clothDark);
  }

  // Braços balançam ao contrário das pernas
  if (side) {
    const swing = frame === 0 ? 0 : frame === 1 ? 2 : -2;
    px(9 + swing, 15 + y, 3, 6, clothDark);
    px(9 + swing, 20 + y, 3, 2, skin);
  } else {
    const swing = (arm: number) => (frame === 0 ? 0 : (frame === 1) === (arm === 0) ? -1 : 1);
    [3, 15].forEach((x, arm) => {
      px(x, 15 + y + swing(arm), 2, 6, clothDark);
      px(x, 20 + y + swing(arm), 2, 2, skin);
    });
  }

  // Cabeça
  px(5, 5 + y, 10, 9, skin);
  px(6, 13 + y, 8, 1, skinDark);
  if (facing === 'down') {
    px(7, 9 + y, 1, 2, OUTLINE);
    px(12, 9 + y, 1, 2, OUTLINE);
    if (look.glasses) {
      px(6, 9 + y, 3, 1, OUTLINE);
      px(11, 9 + y, 3, 1, OUTLINE);
      px(9, 9 + y, 2, 1, OUTLINE);
    }
    px(9, 12 + y, 2, 1, tone(look.skin, 0.62));
  } else if (side) {
    px(12, 9 + y, 1, 2, OUTLINE);
    if (look.glasses) px(10, 9 + y, 4, 1, OUTLINE);
    px(15, 10 + y, 1, 1, skin);
  }
  if (look.beard && facing !== 'up') {
    px(side ? 9 : 5, 11 + y, side ? 6 : 10, 3, hair);
    px(side ? 12 : 9, 12 + y, 2, 1, tone(look.skin, 0.62));
  }

  // Cabelo
  px(5, 3 + y, 10, 4, hair);
  px(4, 5 + y, 1, 4, hair);
  px(15, 5 + y, 1, side ? 2 : 4, hair);
  px(6, 3 + y, 4, 1, hairLight);
  if (facing === 'up') px(5, 5 + y, 10, 7, hair);
  if (side) px(4, 5 + y, 4, 6, hair);
  switch (look.hairStyle) {
    case 'updo':
      px(7, y, 6, 3, hair);
      px(8, y, 2, 1, hairLight);
      break;
    case 'bob':
      px(4, 5 + y, side ? 5 : 2, 9, hair);
      if (!side) px(14, 5 + y, 2, 9, hair);
      if (facing === 'up') px(4, 5 + y, 12, 9, hair);
      break;
    case 'messy':
      px(5, 2 + y, 2, 1, hair);
      px(9, 1 + y, 2, 2, hair);
      px(13, 2 + y, 2, 1, hair);
      px(3, 6 + y, 1, 5, hair);
      px(4, 9 + y, 1, 4, hairDark);
      if (!side) px(15, 9 + y, 1, 4, hairDark);
      break;
    case 'waves':
      px(4, 2 + y, 11, 2, hair);
      px(3, 5 + y, 2, 12, hair);
      px(3, 16 + y, 2, 1, hairDark);
      if (!side) px(15, 5 + y, 2, 12, hair);
      if (facing === 'up') px(4, 5 + y, 12, 12, hair);
      break;
    case 'curls':
      px(4, 2 + y, 12, 3, hair);
      px(5, 1 + y, 2, 1, hair);
      px(8, 1 + y, 2, 1, hairLight);
      px(12, 1 + y, 2, 1, hair);
      break;
    case 'afro':
      px(3, 1 + y, 14, 6, hair);
      px(5, y, 10, 1, hair);
      px(2, 3 + y, 1, 6, hair);
      px(17, 3 + y, 1, 6, hair);
      px(6, 1 + y, 4, 1, hairLight);
      if (facing === 'up') px(3, 6 + y, 14, 6, hair);
      break;
    case 'bald':
      px(5, 3 + y, 10, 4, skin);
      px(6, 3 + y, 4, 1, tone(look.skin, 1.18));
      if (facing === 'up') {
        px(5, 5 + y, 10, 7, skin);
        px(4, 8 + y, 12, 4, hair);
      }
      break;
    case 'slick':
      px(6, 2 + y, 8, 1, hair);
      break;
    case 'combed':
      px(5, 2 + y, 8, 1, hair);
      px(11, 6 + y, 4, 1, hair);
      break;
    case 'crop':
      break;
  }

  if (look.hat !== undefined) {
    px(6, y, 8, 4, tone(look.hat, 1));
    px(6, y, 8, 1, tone(look.hat, 1.3));
    px(6, 3 + y, 8, 1, '#2a1e18');
    px(side ? 4 : 3, 4 + y, side ? 14 : 14, 2, tone(look.hat, 0.85));
  }
}

/** Contorno escuro de 1px em volta da silhueta: destaca o boneco em qualquer piso. */
function outline(ctx: CanvasRenderingContext2D): void {
  const { data } = ctx.getImageData(0, 0, W, H);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && data[(y * W + x) * 4 + 3] > 0;
  ctx.fillStyle = OUTLINE;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) ctx.fillRect(x, y, 1, 1);
    }
  }
}
