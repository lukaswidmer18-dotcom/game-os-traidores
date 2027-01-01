import Phaser from 'phaser';
import type { Prop } from '../data/scenes';
import type { TraitKind } from '../data/traits';
import { Ctx, disc, glow, rect } from '../cinematics/paint';

/**
 * A cena do crime vista de pé, dentro do cômodo. Tudo em pixel de 3x, com o
 * zero no meio da tela: quem olha está a dois passos do que aconteceu.
 */
export const HALF = 280;
export const VIEW_H = 188;
/** Onde a parede encontra o chão. */
const BASE = 112;
const SIDE = 168;

type Look = 'wood' | 'stone' | 'tile' | 'paper' | 'glass' | 'open';
type Piece = 'shelf' | 'desk' | 'stove' | 'cupboard' | 'barrels' | 'plants' | 'altar' | 'bed' | 'frame' | 'telescope' | 'billiard' | 'curtain' | 'boat' | 'tub' | 'cabinet' | 'tomb' | 'statue' | 'stall' | 'hearth' | 'clock' | 'tree' | 'water' | 'window' | 'door' | 'pigeon' | 'crates' | 'bench' | 'coal';
interface Place { look: Look; wall: [string, string, string]; floor: [string, string, string]; pieces: Array<[Piece, number]> }

const WOOD_FLOOR: Place['floor'] = ['#4a2c20', '#5a3828', '#2e1a16'];
const STONE_FLOOR: Place['floor'] = ['#37333f', '#45404e', '#211e28'];
const TILE_FLOOR: Place['floor'] = ['#54505c', '#8a8478', '#2c2934'];
const GRASS: Place['floor'] = ['#1e3326', '#284430', '#142219'];

const PLACES: Record<string, Place> = {
  foyer: { look: 'paper', wall: ['#3c1f34', '#4a2840', '#24121f'], floor: TILE_FLOOR, pieces: [['statue', -112], ['door', 0], ['clock', 112]] },
  office: { look: 'wood', wall: ['#3a241c', '#4a3024', '#22140f'], floor: WOOD_FLOOR, pieces: [['window', -112], ['frame', -40], ['desk', 16], ['shelf', 128]] },
  library: { look: 'wood', wall: ['#33241c', '#42301f', '#1e140e'], floor: WOOD_FLOOR, pieces: [['shelf', -126], ['window', 0], ['shelf', 126]] },
  hall: { look: 'paper', wall: ['#44202a', '#562c34', '#2a1219'], floor: WOOD_FLOOR, pieces: [['window', -112], ['hearth', 0], ['window', 112]] },
  corridor: { look: 'paper', wall: ['#2e2a44', '#3a3654', '#1c192c'], floor: WOOD_FLOOR, pieces: [['door', -112], ['frame', 0], ['door', 112]] },
  kitchen: { look: 'tile', wall: ['#4c4a46', '#68645a', '#302e2e'], floor: TILE_FLOOR, pieces: [['cupboard', -118], ['window', 0], ['stove', 116]] },
  cellar: { look: 'stone', wall: ['#35303a', '#443e48', '#1e1a24'], floor: STONE_FLOOR, pieces: [['barrels', -116], ['cupboard', 0], ['barrels', 118]] },
  greenhouse: { look: 'glass', wall: ['#243c48', '#365a5e', '#16242c'], floor: STONE_FLOOR, pieces: [['plants', -118], ['plants', 0], ['plants', 118]] },
  garden: { look: 'open', wall: ['#1c3040', '#486474', '#14241c'], floor: GRASS, pieces: [['tree', -124], ['statue', 0], ['tree', 126]] },
  lake: { look: 'open', wall: ['#22344c', '#5a7488', '#14241f'], floor: GRASS, pieces: [['tree', -126], ['water', 0], ['tree', 130]] },
  cemetery: { look: 'open', wall: ['#262a40', '#545a70', '#1a221f'], floor: GRASS, pieces: [['tomb', -112], ['tomb', -2], ['tree', 78], ['tomb', 122]] },
  chapel: { look: 'stone', wall: ['#37343f', '#48444e', '#201d28'], floor: TILE_FLOOR, pieces: [['window', -110], ['altar', 0], ['window', 110]] },
  master: { look: 'paper', wall: ['#3e1c2c', '#4e2838', '#26101b'], floor: WOOD_FLOOR, pieces: [['bed', -116], ['frame', 0], ['window', 114]] },
  gallery: { look: 'paper', wall: ['#1f3236', '#294146', '#121f22'], floor: WOOD_FLOOR, pieces: [['frame', -112], ['frame', 0], ['frame', 112]] },
  observatory: { look: 'wood', wall: ['#22283e', '#2e3650', '#141829'], floor: WOOD_FLOOR, pieces: [['shelf', -124], ['window', 0], ['telescope', 104]] },
  billiard: { look: 'wood', wall: ['#1f3328', '#294434', '#111f18'], floor: WOOD_FLOOR, pieces: [['frame', -116], ['billiard', 0], ['clock', 120]] },
  theater: { look: 'wood', wall: ['#1e1420', '#2a1c2c', '#120b14'], floor: WOOD_FLOOR, pieces: [['curtain', -118], ['curtain', 0], ['curtain', 118]] },
  stable: { look: 'wood', wall: ['#3c2a1c', '#4e3826', '#22160f'], floor: ['#5a4428', '#705632', '#382818'], pieces: [['stall', -112], ['window', 0], ['stall', 112]] },
  boathouse: { look: 'wood', wall: ['#2c2c30', '#3a3a3c', '#18181d'], floor: WOOD_FLOOR, pieces: [['barrels', -122], ['window', -30], ['boat', 92]] },
  laundry: { look: 'tile', wall: ['#3e4650', '#56606a', '#262b34'], floor: TILE_FLOOR, pieces: [['tub', -112], ['window', 0], ['cupboard', 116]] },
  infirmary: { look: 'tile', wall: ['#48504e', '#62706a', '#2b3232'], floor: TILE_FLOOR, pieces: [['cabinet', -116], ['window', 0], ['bed', 116]] },
  servants: { look: 'wood', wall: ['#34281f', '#44362a', '#1e1611'], floor: WOOD_FLOOR, pieces: [['bed', -112], ['window', 92], ['cupboard', 148]] },
  mirador: { look: 'wood', wall: ['#22304a', '#2e4060', '#141c2e'], floor: WOOD_FLOOR, pieces: [['window', -104], ['window', -34], ['window', 36], ['window', 106]] },
  saloon: { look: 'wood', wall: ['#4a241a', '#5e3022', '#2a130e'], floor: WOOD_FLOOR, pieces: [['cupboard', -112], ['window', 0], ['cupboard', 112]] },
  reading: { look: 'wood', wall: ['#1f3a30', '#2a4c3e', '#11221b'], floor: WOOD_FLOOR, pieces: [['shelf', -118], ['window', 0], ['shelf', 118]] },
  sleeperA: { look: 'paper', wall: ['#40203a', '#50294a', '#251221'], floor: WOOD_FLOOR, pieces: [['bed', -110], ['window', 0], ['bed', 110]] },
  sleeperB: { look: 'paper', wall: ['#242a50', '#2f3764', '#14182f'], floor: WOOD_FLOOR, pieces: [['bed', -110], ['door', 0], ['bed', 110]] },
  linen: { look: 'tile', wall: ['#3e4650', '#56606a', '#262b34'], floor: TILE_FLOOR, pieces: [['tub', -106], ['window', 0], ['cupboard', 110]] },
  galley: { look: 'tile', wall: ['#4c4a46', '#68645a', '#302e2e'], floor: TILE_FLOOR, pieces: [['cupboard', -112], ['window', 0], ['stove', 110]] },
  clinic: { look: 'tile', wall: ['#48504e', '#62706a', '#2b3232'], floor: TILE_FLOOR, pieces: [['cabinet', -112], ['window', 0], ['bed', 112]] },
  purser: { look: 'wood', wall: ['#22324c', '#2c4060', '#131d2e'], floor: WOOD_FLOOR, pieces: [['clock', -116], ['window', -40], ['desk', 24], ['clock', 120]] },
  mail: { look: 'wood', wall: ['#3c2c1a', '#4c3a24', '#221810'], floor: WOOD_FLOOR, pieces: [['pigeon', -76], ['pigeon', 20], ['window', 112]] },
  parcels: { look: 'wood', wall: ['#34281e', '#443428', '#1c1510'], floor: WOOD_FLOOR, pieces: [['crates', -108], ['window', 0], ['crates', 108]] },
  freight: { look: 'wood', wall: ['#2e2c28', '#3c3a34', '#191815'], floor: WOOD_FLOOR, pieces: [['barrels', -108], ['crates', 0], ['barrels', 110]] },
  third: { look: 'wood', wall: ['#42382a', '#544838', '#251f17'], floor: WOOD_FLOOR, pieces: [['window', -104], ['bench', -54], ['window', 0], ['bench', 54], ['window', 104]] },
  tender: { look: 'open', wall: ['#1a2036', '#46506a', '#121018'], floor: STONE_FLOOR, pieces: [['coal', -106], ['coal', 0], ['coal', 108]] },
};

export function hasView(room: string): boolean {
  return room in PLACES;
}

const noise = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function floor(ctx: Ctx, place: Place): void {
  const [mid, light, dark] = place.floor;
  const grass = place.look === 'open';
  const planks = place.look === 'wood' || place.look === 'paper';
  for (let y = BASE - 2; y < VIEW_H; y++) {
    const near = (y - 74) / (VIEW_H - 74);
    for (let x = -HALF; x < HALF; x++) {
      const u = x / near;
      const depth = 1 / near;
      let color = mid;
      if (grass) color = noise(x >> 1, y) > 0.86 ? light : noise(x, y * 3) > 0.8 ? dark : mid;
      else if (planks) {
        const plank = Math.floor(u / 30);
        const edge = Math.abs(u / 30 - plank) < 0.045 / near;
        const joint = Math.abs(((depth * 3 + plank * 0.37) % 1) - 0.5) < 0.012;
        color = edge || joint ? dark : noise(plank, 7) > 0.55 ? light : mid;
        if (!edge && noise(plank * 9 + (x >> 2), y) > 0.93) color = dark;
      } else {
        const cell = Math.floor(u / 46) + Math.floor(depth * 4.4);
        color = cell % 2 === 0 ? mid : light;
        if (Math.abs(u / 46 - Math.round(u / 46)) < 0.018 / near || noise(x, y) > 0.975) color = dark;
      }
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function wall(ctx: Ctx, { look, wall: [mid, light, dark] }: Place): void {
  if (look === 'open') {
    for (let y = 0; y < BASE; y++) for (let x = -HALF; x < HALF; x++) {
      ctx.fillStyle = (y / BASE) * 1.1 > noise(x, y) * 0.5 + 0.25 ? light : mid;
      ctx.fillRect(x, y, 1, 1);
    }
    for (let x = -HALF; x < HALF; x++) {
      const top = 82 + Math.sin(x / 17) * 6 + Math.sin(x / 5) * 2.5;
      rect(ctx, x, top, 1, BASE - top, dark);
    }
    return;
  }
  for (let y = 0; y < BASE; y++) for (let x = -HALF; x < HALF; x++) {
    let color = mid;
    if (look === 'wood') color = x % 22 === 0 ? dark : x % 22 === 1 ? light : noise(x >> 1, y >> 4) > 0.9 ? dark : mid;
    if (look === 'paper') {
      const [px, py] = [((x % 16) + 16) % 16, (y + (Math.floor(x / 16) % 2 ? 8 : 0)) % 16];
      color = Math.abs(px - 8) + Math.abs(py - 8) < 3 ? light : px === 0 ? dark : mid;
    }
    if (look === 'stone') {
      const row = Math.floor(y / 13);
      color = y % 13 === 0 || (x + row * 15) % 30 === 0 ? dark : noise(Math.floor((x + row * 15) / 30), row) > 0.6 ? light : noise(x, y) > 0.94 ? dark : mid;
    }
    if (look === 'tile') color = y > 52 ? (x % 12 === 0 || y % 12 === 4 ? dark : light) : mid;
    if (look === 'glass') color = x % 26 === 0 || y % 34 === 0 ? dark : noise(x >> 2, y >> 2) > 0.6 ? light : mid;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  }
  if (look === 'wood' || look === 'paper') {
    rect(ctx, -HALF, 74, HALF * 2, 2, light);
    rect(ctx, -HALF, 76, HALF * 2, 1, dark);
  }
  rect(ctx, -HALF, BASE - 7, HALF * 2, 7, dark);
  rect(ctx, -HALF, BASE - 7, HALF * 2, 1, light);
  // As paredes dos lados fecham o cômodo em volta de quem olha
  for (const way of [-1, 1]) {
    for (let d = 0; d < HALF - SIDE; d++) {
      const x = way * (SIDE + d) - (way < 0 ? 1 : 0);
      rect(ctx, x, 0, 1, BASE + d * 0.62, dark);
      if (d % 30 === 29) rect(ctx, x, 0, 1, BASE + d * 0.62, mid);
      rect(ctx, x, BASE + d * 0.62 - 6, 1, 1, mid);
    }
  }
  rect(ctx, -HALF, 0, HALF * 2, 7, dark);
  rect(ctx, -SIDE, 7, SIDE * 2, 1, light);
}

const PIECES: Record<Piece, (ctx: Ctx, x: number) => void> = {
  shelf(ctx, x) {
    rect(ctx, x - 32, 16, 64, BASE - 14, '#1e110d');
    rect(ctx, x - 30, 18, 60, BASE - 18, '#3c2418');
    for (let r = 0; r < 4; r++) {
      rect(ctx, x - 28, 21 + r * 22, 56, 19, '#170d0c');
      for (let i = 0, at = x - 27; at < x + 24; i++) {
        const w = 2 + Math.floor(noise(i, r + x) * 4);
        const h = 11 + Math.floor(noise(i + 3, r + x) * 6);
        if (noise(i, r * 5 + x) > 0.12) {
          rect(ctx, at, 40 + r * 22 - h, w, h, ['#7a2f34', '#2f5a5a', '#8a6a34', '#4a3a6a', '#3a5a3a'][Math.floor(noise(i + 9, r + x) * 5)]);
          rect(ctx, at, 42 + r * 22 - h, w, 1, '#d0a860');
        }
        at += w + 1;
      }
    }
  },
  desk(ctx, x) {
    rect(ctx, x - 40, 76, 80, 5, '#7a4a2c');
    rect(ctx, x - 40, 76, 80, 1, '#a8703c');
    rect(ctx, x - 37, 81, 74, 34, '#4a2a1c');
    for (const d of [-35, 13]) for (let i = 0; i < 3; i++) {
      rect(ctx, x + d, 84 + i * 10, 22, 8, '#5e3824');
      rect(ctx, x + d + 9, 87 + i * 10, 4, 1, '#d0a048');
    }
    rect(ctx, x - 10, 84, 20, 31, '#170d0c');
    rect(ctx, x - 24, 73, 14, 3, '#d8ccb0');
    rect(ctx, x + 22, 62, 3, 14, '#b08838');
    rect(ctx, x + 16, 58, 15, 6, '#2e6a50');
  },
  stove(ctx, x) {
    rect(ctx, x - 30, 62, 60, 54, '#17151c');
    rect(ctx, x - 30, 62, 60, 2, '#4a4654');
    rect(ctx, x - 22, 74, 26, 24, '#26232e');
    rect(ctx, x - 19, 78, 20, 14, '#5a1e14');
    rect(ctx, x - 17, 85, 16, 6, '#c8602c');
    rect(ctx, x + 10, 76, 14, 18, '#26232e');
    rect(ctx, x + 12, 0, 10, 62, '#201e28');
    rect(ctx, x - 20, 50, 18, 12, '#6a4a3a');
    rect(ctx, x - 23, 50, 24, 2, '#a87a50');
  },
  cupboard(ctx, x) {
    rect(ctx, x - 28, 24, 56, 90, '#2c1a14');
    rect(ctx, x - 26, 26, 52, 86, '#50321f');
    rect(ctx, x - 24, 28, 48, 40, '#1a100e');
    for (let r = 0; r < 2; r++) {
      rect(ctx, x - 24, 46 + r * 20, 48, 2, '#50321f');
      for (let i = 0; i < 6; i++) if (noise(i, r + x) > 0.2) rect(ctx, x - 21 + i * 8, 37 + r * 20 - (i % 2) * 2, 5, 9 + (i % 2) * 2, ['#8a9a8a', '#a8703c', '#6a7a9a', '#b8a888'][Math.floor(noise(i, r + x) * 4)]);
    }
    for (const d of [-24, 1]) rect(ctx, x + d, 72, 23, 38, '#5e3c26');
    rect(ctx, x - 4, 88, 2, 4, '#d0a048');
    rect(ctx, x + 3, 88, 2, 4, '#d0a048');
  },
  barrels(ctx, x) {
    for (const [dx, y] of [[-18, 88], [18, 88], [0, 52]]) {
      disc(ctx, x + dx, y, 18, '#1c100d');
      disc(ctx, x + dx, y, 16, '#5a3822');
      for (let i = -12; i <= 12; i += 6) rect(ctx, x + dx + i, y - 11, 1, 22, '#3a2216');
      rect(ctx, x + dx - 13, y - 8, 26, 2, '#8a8088');
      rect(ctx, x + dx - 13, y + 7, 26, 2, '#8a8088');
      rect(ctx, x + dx - 1, y + 2, 3, 4, '#c8943c');
    }
    rect(ctx, x - 36, 107, 72, 7, '#2e1c14');
  },
  plants(ctx, x) {
    rect(ctx, x - 34, 88, 68, 5, '#5a4030');
    rect(ctx, x - 32, 93, 64, 20, '#231a1a');
    for (let p = 0; p < 4; p++) {
      const px = x - 25 + p * 17;
      rect(ctx, px - 5, 79, 10, 9, '#a85a38');
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI * noise(i, p + x);
        const r = 6 + noise(i + 1, p + x) * 22;
        disc(ctx, px + Math.cos(a) * r * 0.55, 77 + Math.sin(a) * r, 2, ['#2f6a40', '#4a8a50', '#1f4a34'][i % 3]);
      }
      if (p % 2) disc(ctx, px + 3, 60, 3, '#c8507a');
    }
  },
  altar(ctx, x) {
    rect(ctx, x - 3, 18, 6, 46, '#c8943c');
    rect(ctx, x - 14, 30, 28, 6, '#c8943c');
    rect(ctx, x - 36, 80, 72, 32, '#4e4856');
    rect(ctx, x - 40, 76, 80, 6, '#e6dcc8');
    rect(ctx, x - 12, 82, 24, 18, '#d8ccb4');
    for (const d of [-32, -24, 24, 32]) {
      rect(ctx, x + d - 1, 64, 3, 12, '#f0e4c8');
      glow(ctx, x + d, 61, 9, '#e08838', 0.7);
      rect(ctx, x + d, 60, 1, 4, '#ffe8a0');
    }
  },
  bed(ctx, x) {
    rect(ctx, x - 36, 56, 72, 8, '#5a3420');
    rect(ctx, x - 36, 56, 5, 60, '#44261a');
    rect(ctx, x + 31, 56, 5, 60, '#44261a');
    rect(ctx, x - 31, 64, 62, 20, '#3a2018');
    rect(ctx, x - 27, 72, 25, 12, '#d8d0c4');
    rect(ctx, x + 2, 72, 25, 12, '#c4bab4');
    rect(ctx, x - 33, 84, 66, 26, '#5a3a5e');
    rect(ctx, x - 33, 84, 66, 5, '#cfc4bc');
    for (let i = -28; i < 30; i += 12) rect(ctx, x + i, 91, 2, 18, '#482c4c');
  },
  frame(ctx, x) {
    rect(ctx, x - 21, 20, 42, 52, '#6a4a1c');
    rect(ctx, x - 20, 21, 40, 50, '#c89840');
    rect(ctx, x - 17, 24, 34, 44, '#1c1622');
    rect(ctx, x - 17, 52, 34, 16, '#2a2030');
    disc(ctx, x, 40, 8, '#b08468');
    rect(ctx, x - 8, 31, 16, 5, '#4a4048');
    rect(ctx, x - 13, 51, 26, 17, '#3a2438');
    rect(ctx, x - 2, 50, 4, 12, '#d8ccbc');
  },
  telescope(ctx, x) {
    for (let i = 0; i < 46; i++) rect(ctx, x - 26 + i, 74 - i * 0.8, 4, 9, i % 15 === 0 ? '#f0c868' : '#a87a30');
    for (let i = 0; i < 42; i++) {
      rect(ctx, x - i * 0.45, 70 + i, 2, 1, '#5a3a24');
      rect(ctx, x + i * 0.45, 70 + i, 2, 1, '#5a3a24');
      rect(ctx, x, 70 + i, 2, 1, '#42281a');
    }
  },
  billiard(ctx, x) {
    rect(ctx, x - 62, 78, 124, 8, '#6a3c22');
    rect(ctx, x - 56, 74, 112, 6, '#2a7a54');
    rect(ctx, x - 62, 86, 124, 8, '#48281a');
    for (const d of [-56, -3, 48]) rect(ctx, x + d, 94, 8, 22, '#3a2016');
    for (const [d, c] of [[-20, '#f0e8d8'], [-4, '#c83838'], [14, '#e0b040']] as const) disc(ctx, x + d, 74, 2, c);
    rect(ctx, x - 1, 0, 2, 26, '#8a6428');
    rect(ctx, x - 24, 26, 48, 8, '#1f5a40');
  },
  curtain(ctx, x) {
    for (let i = -58; i < 58; i++) {
      const fold = Math.sin(i / 3.4) + Math.sin(i / 7 + x) * 0.5;
      rect(ctx, x + i, 0, 1, 104 + Math.round(fold * 2), fold > 0.5 ? '#8a2430' : fold > -0.4 ? '#641824' : '#3c0e18');
    }
    rect(ctx, x - 58, 100, 116, 2, '#c8943c');
  },
  boat(ctx, x) {
    for (let i = 0; i < 24; i++) rect(ctx, x - 52 + i * 0.9, 76 + i, 104 - i * 1.8, 1, i % 7 === 0 ? '#2a1a14' : '#6a4428');
    rect(ctx, x - 54, 74, 108, 3, '#9a6a3c');
    rect(ctx, x - 30, 100, 6, 16, '#2e1c14');
    rect(ctx, x + 24, 100, 6, 16, '#2e1c14');
    for (let i = 0; i < 70; i++) rect(ctx, x - 34 + i, 62 - i * 0.4, 1, 2, '#a88050');
  },
  tub(ctx, x) {
    rect(ctx, x - 40, 26, 80, 1, '#a89a88');
    for (const [d, w, h] of [[-36, 18, 30], [-12, 14, 24], [8, 24, 34]]) {
      rect(ctx, x + d, 27, w, h, '#c8c0bc');
      rect(ctx, x + d + w - 4, 27, 4, h, '#a09aa0');
    }
    rect(ctx, x - 28, 82, 56, 30, '#6a4830');
    rect(ctx, x - 30, 80, 60, 4, '#8a949e');
    rect(ctx, x - 26, 84, 52, 3, '#9ec4d0');
    rect(ctx, x - 28, 100, 56, 2, '#8a949e');
  },
  cabinet(ctx, x) {
    rect(ctx, x - 26, 26, 52, 88, '#8a948e');
    rect(ctx, x - 23, 29, 46, 50, '#1e2a30');
    for (let r = 0; r < 3; r++) {
      rect(ctx, x - 23, 44 + r * 16, 46, 1, '#aab4ae');
      for (let i = 0; i < 6; i++) rect(ctx, x - 20 + i * 7, 36 + r * 16, 4, 8, ['#7a4a2a', '#3a6a7a', '#b8b0a0'][(i + r) % 3]);
    }
    rect(ctx, x - 2, 12, 4, 12, '#b83838');
    rect(ctx, x - 6, 16, 12, 4, '#b83838');
    rect(ctx, x - 23, 83, 46, 28, '#727c78');
  },
  tomb(ctx, x) {
    disc(ctx, x, 78, 19, '#2e3038');
    rect(ctx, x - 19, 78, 39, 38, '#2e3038');
    disc(ctx, x, 79, 17, '#666a74');
    rect(ctx, x - 17, 79, 35, 36, '#666a74');
    rect(ctx, x - 1, 74, 3, 16, '#3a3c46');
    rect(ctx, x - 6, 79, 13, 3, '#3a3c46');
    for (let i = 0; i < 3; i++) rect(ctx, x - 10, 97 + i * 4, 20 - i * 4, 1, '#454852');
    for (let i = 0; i < 20; i++) rect(ctx, x - 20 + i * 2, 110 + noise(i, x) * 4, 1, 6, '#3a5a40');
  },
  statue(ctx, x) {
    rect(ctx, x - 18, 96, 36, 20, '#5a5664');
    rect(ctx, x - 21, 92, 42, 5, '#8a8694');
    for (let i = 0; i < 50; i++) rect(ctx, x - 9 - i * 0.1, 42 + i, 18 + i * 0.2, 1, i % 9 === 0 ? '#6e6a78' : '#9a96a4');
    rect(ctx, x + 2, 46, 6, 46, '#716d7c');
    disc(ctx, x, 36, 7, '#a8a4b2');
    rect(ctx, x - 14, 48, 6, 22, '#8a8694');
  },
  stall(ctx, x) {
    rect(ctx, x - 44, 30, 7, 86, '#2e1c12');
    rect(ctx, x + 37, 30, 7, 86, '#2e1c12');
    rect(ctx, x - 37, 30, 74, 46, '#140c0a');
    for (let i = 0; i < 3; i++) rect(ctx, x - 37, 76 + i * 13, 74, 10, i === 1 ? '#5e4028' : '#6e4c30');
    for (let i = 0; i < 60; i++) rect(ctx, x - 36 + noise(i, x) * 70, 108 + noise(i, 2) * 8, 5, 1, '#c8a048');
  },
  hearth(ctx, x) {
    rect(ctx, x - 44, 46, 88, 68, '#5a5260');
    rect(ctx, x - 50, 42, 100, 6, '#8a7e88');
    rect(ctx, x - 28, 62, 56, 52, '#120b10');
    glow(ctx, x, 106, 24, '#a83c1c', 0.7);
    rect(ctx, x - 16, 106, 32, 5, '#3c2218');
    rect(ctx, x - 9, 104, 18, 2, '#e8803c');
    rect(ctx, x - 20, 10, 40, 28, '#a87a30');
    rect(ctx, x - 17, 13, 34, 22, '#2e3c44');
  },
  clock(ctx, x) {
    rect(ctx, x - 14, 14, 28, 102, '#2c1811');
    rect(ctx, x - 12, 16, 24, 98, '#5a3420');
    disc(ctx, x, 32, 10, '#e6dcc0');
    rect(ctx, x, 25, 1, 8, '#1a1014');
    rect(ctx, x, 32, 5, 1, '#1a1014');
    rect(ctx, x - 8, 48, 16, 46, '#170d0e');
    rect(ctx, x, 50, 1, 28, '#c8943c');
    disc(ctx, x, 80, 4, '#e0b050');
  },
  tree(ctx, x) {
    for (let y = 20; y < 118; y++) rect(ctx, x - 6 - (y > 100 ? (y - 100) * 0.5 : 0) + Math.sin(y / 14) * 2, y, 12 + (y > 100 ? y - 100 : 0), 1, y % 5 ? '#241a1e' : '#32262a');
    for (let i = 0; i < 70; i++) disc(ctx, x + (noise(i, x) - 0.5) * 92, noise(i, x + 2) * 46 - 4, 6 + noise(i, 3) * 5, ['#16281f', '#1e3628', '#284632'][i % 3]);
  },
  water(ctx, x) {
    rect(ctx, x - 90, 88, 180, 24, '#3c5a72');
    for (let i = 0; i < 90; i++) rect(ctx, x - 88 + noise(i, 1) * 168, 89 + noise(i, 2) * 21, 4 + noise(i, 4) * 10, 1, i % 3 ? '#587c92' : '#a8c4cc');
    rect(ctx, x - 14, 84, 28, 34, '#4a3224');
    for (let i = 0; i < 5; i++) rect(ctx, x - 14, 88 + i * 6, 28, 1, '#241612');
  },
  window(ctx, x) {
    rect(ctx, x - 24, 14, 48, 66, '#2a1a16');
    rect(ctx, x - 20, 18, 40, 56, '#54708a');
    for (let i = 0; i < 90; i++) rect(ctx, x - 20 + noise(i, 1) * 39, 18 + noise(i, 2) * 52, 1, 4, '#86a4b8');
    rect(ctx, x - 1, 18, 2, 56, '#2a1a16');
    rect(ctx, x - 20, 44, 40, 2, '#2a1a16');
    rect(ctx, x - 27, 76, 54, 4, '#5a3a28');
  },
  pigeon(ctx, x) {
    rect(ctx, x - 44, 14, 88, BASE - 8, '#1e130d');
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
      rect(ctx, x - 42 + c * 14, 17 + r * 19, 12, 16, '#0f0a09');
      rect(ctx, x - 42 + c * 14, 33 + r * 19, 13, 2, '#5a3c24');
      if (noise(c + x, r) > 0.28) rect(ctx, x - 40 + c * 14, 23 + r * 19, 8, 10, ['#e6dcc8', '#c8b898', '#a89a88'][Math.floor(noise(c, r + x) * 3)]);
      if (noise(c + x, r + 9) > 0.86) rect(ctx, x - 37 + c * 14, 27 + r * 19, 3, 3, '#a8283a');
    }
  },
  crates(ctx, x) {
    for (const [dx, y, w] of [[-34, 76, 34], [2, 76, 36], [-20, 42, 38]]) {
      rect(ctx, x + dx, y, w, 34, '#24160e');
      rect(ctx, x + dx + 1, y + 1, w - 2, 32, '#6a4a2e');
      for (let i = 9; i < 32; i += 9) rect(ctx, x + dx + 1, y + i, w - 2, 1, '#3c2818');
      rect(ctx, x + dx + 3, y + 1, 3, 32, '#8a6440');
      rect(ctx, x + dx + w - 6, y + 1, 3, 32, '#8a6440');
      rect(ctx, x + dx + 11, y + 13, 12, 6, '#2e1e14');
    }
  },
  bench(ctx, x) {
    rect(ctx, x - 24, 70, 48, 30, '#3a2418');
    rect(ctx, x - 22, 72, 44, 22, '#3f6a4a');
    for (let i = -15; i < 20; i += 11) rect(ctx, x + i, 72, 1, 22, '#2a4a34');
    rect(ctx, x - 24, 96, 48, 7, '#5a8a62');
    rect(ctx, x - 24, 103, 48, 12, '#2a1a12');
  },
  coal(ctx, x) {
    for (let i = -46; i < 46; i++) {
      const h = 34 * Math.sqrt(Math.max(0, 1 - (i / 46) ** 2)) + noise(i, x) * 6;
      rect(ctx, x + i, 114 - h, 1, h + 3, noise(i, 3) > 0.5 ? '#1c1a24' : '#26242f');
    }
    for (let i = 0; i < 40; i++) rect(ctx, x - 36 + noise(i, 1) * 70, 90 + noise(i, x) * 22, 3, 2, i % 3 ? '#3a3844' : '#5c5868');
  },
  door(ctx, x) {
    rect(ctx, x - 24, 18, 48, 98, '#22130f');
    rect(ctx, x - 20, 22, 40, 94, '#5a3420');
    for (const [dx, y] of [[-16, 28], [2, 28], [-16, 72], [2, 72]]) {
      rect(ctx, x + dx, y, 14, 36, '#3e2216');
      rect(ctx, x + dx, y, 14, 1, '#7a4a2c');
    }
    disc(ctx, x + 15, 68, 2, '#e0b050');
  },
};

/** O que fica na parede ou na água não faz sombra no chão. */
const HUNG = new Set<Piece>(['window', 'frame', 'water', 'curtain', 'tree']);

/** Um corpo coberto: cabeça à esquerda, pés à direita. Só o pano, sem rosto e sem ferida. */
function body(ctx: Ctx): void {
  const top = (x: number) => x < -50 || x > 52 ? 0
    : Math.max(x < -28 ? Math.sqrt(Math.max(0, 1 - ((x + 40) / 11) ** 2)) * 15 : 0, x > -36 && x < 54 ? 11 + 5 * Math.exp(-(((x + 16) / 15) ** 2)) - Math.max(0, x - 26) * 0.14 + 7 * Math.exp(-(((x - 47) / 5) ** 2)) - 14 * Math.exp(-(((x + 36) / 6) ** 2)) : 0);
  for (let x = -58; x <= 60; x++) rect(ctx, x, 12 - 3 * Math.sqrt(Math.max(0, 1 - (x / 62) ** 2)), 1, 8, '#120a10');
  for (let x = -52; x <= 55; x++) {
    const h = Math.round(Math.max(3, top(x)) + Math.sin(x / 2.6));
    for (let y = 0; y < h + 2; y++) {
      const t = y / (h + 2);
      const fold = Math.sin(x / 2.3 + y / 3) > 0.72;
      rect(ctx, x, 14 - h + y, 1, 1, t < 0.16 ? '#fff8ea' : fold ? '#a89ca4' : t < 0.5 ? '#ded2c8' : t < 0.8 ? '#bcaeb0' : '#8a7c88');
    }
  }
}

const PROPS: Record<Prop, (ctx: Ctx) => void> = {
  body,
  lantern(ctx) {
    glow(ctx, 0, 6, 13, '#5a3420', 0.5);
    rect(ctx, -13, 0, 4, 10, '#8a6428');
    rect(ctx, -9, -1, 15, 12, '#c89840');
    rect(ctx, -7, 1, 11, 8, '#2c3840');
    rect(ctx, -5, 2, 2, 6, '#a8c4cc');
    rect(ctx, -2, 4, 5, 3, '#f0e4c8');
    rect(ctx, 6, -2, 4, 14, '#8a6428');
    rect(ctx, 10, 3, 6, 1, '#c89840');
    for (const [x, y] of [[-16, 12], [9, 13], [15, 10]]) rect(ctx, x, y, 2, 1, '#cfe4ea');
  },
  trail(ctx) {
    for (let i = 0; i < 4; i++) {
      const s = 1 - i * 0.17;
      const [x, y] = [-16 + i * 11 + (i % 2 ? 4 : -4), 14 - i * 9];
      ctx.fillStyle = '#0e080c';
      ctx.beginPath();
      ctx.ellipse(x, y, 3.4 * s, 4.6 * s, 0.35, 0, Math.PI * 2);
      ctx.ellipse(x - 3 * s, y + 7 * s, 2.4 * s, 2.2 * s, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  rag(ctx) {
    for (let x = -24; x < 24; x++) {
      const h = 7 + Math.sin(x / 4) * 3 + Math.sin(x / 1.7) * 1.6 - Math.abs(x) * 0.16;
      rect(ctx, x, 10 - h, 1, h + 2, x % 7 === 0 ? '#4a3c58' : '#231a2c');
      rect(ctx, x, 10 - h, 1, 1, '#6a5a7c');
    }
  },
  safe(ctx) {
    rect(ctx, -24, -28, 48, 46, '#14161c');
    rect(ctx, -22, -26, 44, 42, '#3c424e');
    rect(ctx, -18, -22, 36, 34, '#0a090e');
    rect(ctx, -18, -4, 36, 2, '#3c424e');
    for (let i = 0; i < 40; i++) rect(ctx, 22 + i * 0.5, -26 + i * 0.12, 1, 42 - i * 0.1, i > 34 ? '#8a92a0' : '#525a68');
    disc(ctx, 33, -8, 5, '#c89840');
    disc(ctx, 33, -8, 2, '#3c2a14');
    for (let i = 0; i < 5; i++) rect(ctx, 28 + i * 2, 2 + (i % 2), 3, 1, '#dfe6ee');
  },
  papers(ctx) {
    for (const [x, y, w] of [[-26, 2, 16], [-8, -4, 15], [6, 5, 18], [-18, 10, 14], [20, -3, 13]]) {
      rect(ctx, x, y, w, 9, '#9a8c80');
      rect(ctx, x, y, w, 8, '#e6dcc8');
      for (let i = 0; i < 3; i++) rect(ctx, x + 2, y + 2 + i * 2, w - 5, 1, '#8a7c78');
    }
  },
  window(ctx) {
    rect(ctx, -22, -32, 44, 62, '#2a1a16');
    rect(ctx, -18, -28, 36, 54, '#54708a');
    for (let i = 0; i < 80; i++) rect(ctx, -18 + noise(i, 1) * 35, -28 + noise(i, 2) * 50, 1, 4, '#8cacc0');
    rect(ctx, -1, -28, 2, 54, '#3a241c');
    rect(ctx, -18, -2, 36, 2, '#3a241c');
    rect(ctx, -26, 27, 52, 5, '#6a4630');
    rect(ctx, -5, -4, 10, 5, '#d0a048');
  },
  gap(ctx) {
    rect(ctx, -24, -32, 48, 62, '#2a1a16');
    rect(ctx, -20, -28, 40, 54, '#6a8aa4');
    for (let i = 0; i < 90; i++) rect(ctx, -20 + noise(i, 1) * 39, -28 + noise(i, 2) * 50, 1, 5, '#a8c4d4');
    // As folhas abertas para dentro, e a cortina que o vento puxa
    for (const way of [-1, 1]) for (let i = 0; i < 12; i++) rect(ctx, way * (22 + i), -34 + i * 0.5, 1, 66 + i, i % 11 === 0 ? '#2a1a16' : i > 2 && i < 9 ? '#58788e' : '#6a4630');
    for (let y = 0; y < 50; y++) rect(ctx, 6 + Math.sin(y / 9) * 5 - y * 0.2, -28 + y, 9 + y * 0.16, 1, y % 7 ? '#d8ccc4' : '#b0a4a8');
    rect(ctx, -26, 27, 52, 5, '#6a4630');
    for (let i = 0; i < 4; i++) rect(ctx, -14 + i * 4, 28, 2, 3, '#d8b890');
  },
  cup(ctx) {
    rect(ctx, -9, -15, 18, 3, '#e8d8e0');
    for (let i = 0; i < 12; i++) rect(ctx, -9 + i * 0.45, -12 + i, 18 - i * 0.9, 1, i > 6 ? '#8a1f38' : '#a8a0b0');
    rect(ctx, -6, -11, 1, 7, '#ffffff');
    rect(ctx, -1, 0, 3, 9, '#b8b0c0');
    rect(ctx, -8, 9, 16, 3, '#d8d0dc');
  },
  tea(ctx) {
    rect(ctx, -15, 9, 30, 3, '#d8d0dc');
    rect(ctx, -11, 12, 22, 1, '#8a8290');
    for (let i = 0; i < 13; i++) rect(ctx, -10 + i * 0.35, -4 + i, 20 - i * 0.7, 1, i > 9 ? '#b8b0c0' : '#efe6dc');
    rect(ctx, -9, -4, 18, 2, '#8a5a2c');
    rect(ctx, -5, -4, 6, 1, '#efe6dc');
    for (const [x, y, w, h] of [[10, -1, 4, 2], [13, 0, 2, 5], [9, 5, 5, 2]]) rect(ctx, x, y, w, h, '#d8d0dc');
    rect(ctx, -10, 2, 20, 1, '#a8283a');
  },
  bolt(ctx) {
    rect(ctx, -28, -42, 56, 76, '#1c140f');
    for (let x = -24; x < 24; x += 12) rect(ctx, x, -39, 11, 73, '#4a3626');
    rect(ctx, -24, -32, 48, 5, '#2c2a32');
    rect(ctx, -24, 16, 48, 5, '#2c2a32');
    rect(ctx, -18, -5, 42, 8, '#16141a');
    rect(ctx, -14, -3, 36, 4, '#aab2bc');
    rect(ctx, -14, -3, 36, 1, '#e8eef4');
    rect(ctx, -4, -8, 5, 6, '#d0a048');
  },
  shovel(ctx) {
    for (let i = 0; i < 54; i++) rect(ctx, 14 - i * 0.32, -40 + i, 3, 1, i % 9 ? '#9a6a3e' : '#b88650');
    rect(ctx, 9, -43, 13, 4, '#7a4e2e');
    for (let i = 0; i < 20; i++) rect(ctx, -12 - Math.min(i, 5) * 0.8, 8 + i, 15 + Math.min(i, 5) * 1.2 - Math.max(0, i - 14), 1, i < 3 ? '#9aa2ae' : '#5c636e');
    for (let i = 0; i < 12; i++) rect(ctx, -12 + noise(i, 5) * 12, 9 + noise(i, 6) * 8, 4, 3, i % 3 ? '#17151c' : '#3c3a46');
  },
  tarp(ctx) {
    for (let x = -38; x < 38; x++) {
      const h = 9 + Math.sin(x / 7) * 4 + Math.sin(x / 2.6) * 1.5 - Math.abs(x) * 0.13;
      rect(ctx, x, 12 - h, 1, h + 2, x % 9 === 0 ? '#3c4a3a' : x % 9 < 4 ? '#66785c' : '#54654c');
      rect(ctx, x, 12 - h, 1, 1, '#8a9c78');
    }
    for (const x of [-30, 28]) disc(ctx, x, 10, 1, '#d0a048');
  },
  lever(ctx) {
    rect(ctx, -16, 24, 32, 10, '#2c2a32');
    rect(ctx, -14, 24, 28, 2, '#5c636e');
    for (let i = 0; i < 62; i++) rect(ctx, -3 + (62 - i) * 0.24, -36 + i, 5, 1, '#8a929e');
    for (let i = 0; i < 62; i++) rect(ctx, -3 + (62 - i) * 0.24, -36 + i, 1, 1, '#d4dce4');
    rect(ctx, 10, -42, 7, 11, '#8a2434');
    rect(ctx, 11, -41, 2, 9, '#c8505a');
    // O corte: um risco claro que não atravessa
    rect(ctx, 2, 2, 5, 2, '#0c0a10');
    rect(ctx, 2, 1, 5, 1, '#fff4d0');
    for (let i = 0; i < 14; i++) rect(ctx, -8 + noise(i, 8) * 24, 20 + noise(i, 9) * 4, 1, 1, '#ffe8a8');
  },
  saw(ctx) {
    rect(ctx, -26, -6, 50, 2, '#8a929e');
    rect(ctx, -26, -6, 2, 14, '#8a929e');
    rect(ctx, 22, -6, 2, 14, '#8a929e');
    rect(ctx, -26, 7, 50, 2, '#dfe6ee');
    for (let x = -24; x < 22; x += 3) rect(ctx, x, 9, 1, 1, '#8a929e');
    rect(ctx, 24, -3, 12, 7, '#7a4028');
    rect(ctx, 24, -3, 12, 2, '#a86038');
    for (let i = 0; i < 24; i++) rect(ctx, -24 + noise(i, 1) * 46, 12 + noise(i, 2) * 4, 1, 1, i % 2 ? '#ffe8a8' : '#b8c0ca');
  },
  vial(ctx) {
    rect(ctx, -3, -14, 6, 5, '#8a5a3a');
    rect(ctx, -2, -9, 4, 4, '#4a7a68');
    rect(ctx, -6, -5, 12, 17, '#3c6a5a');
    rect(ctx, -4, -3, 2, 12, '#9ad0b8');
    rect(ctx, -5, 9, 10, 2, '#1e3a34');
  },
  shelf(ctx) {
    rect(ctx, -26, -24, 52, 46, '#50321f');
    rect(ctx, -23, -21, 46, 40, '#140c0b');
    rect(ctx, -23, -2, 46, 2, '#6a4630');
    for (const x of [-20, -12, 7, 15]) rect(ctx, x, -13, 6, 11, x % 3 ? '#a8703c' : '#8a9a8a');
    for (const x of [-19, -10, -1, 8, 16]) rect(ctx, x, 9, 5, 10, x % 2 ? '#6a7a9a' : '#b8a888');
    for (let i = 0; i < 16; i++) rect(ctx, 26 + i * 0.6, -24 + i * 0.4, 1, 46, '#6a4630');
  },
  ash(ctx) {
    for (let x = -44; x < 44; x++) {
      const h = 10 * Math.sqrt(Math.max(0, 1 - (x / 44) ** 2)) + noise(x, 1) * 5;
      rect(ctx, x, 12 - h, 1, h + 3, noise(x, 2) > 0.6 ? '#2e2a30' : '#151218');
    }
    for (let i = 0; i < 26; i++) rect(ctx, -34 + noise(i, 3) * 68, 4 + noise(i, 4) * 9, 2, 1, i % 3 ? '#e8702c' : '#ffb04c');
  },
  oil(ctx) {
    rect(ctx, -9, -10, 18, 22, '#6a3428');
    rect(ctx, -9, -10, 4, 22, '#9a5038');
    rect(ctx, -6, -14, 8, 4, '#8a949e');
    for (let i = 0; i < 9; i++) rect(ctx, 8 + i, -9 - i, 2, 3, '#8a949e');
    rect(ctx, -7, -2, 14, 6, '#d8c898');
  },
  halter(ctx) {
    rect(ctx, -18, -18, 36, 3, '#8a949e');
    for (const x of [-10, 9]) for (let a = 0; a < 44; a++) {
      const t = (a / 44) * Math.PI * 2;
      rect(ctx, x + Math.cos(t) * 7, 2 + Math.sin(t) * 15, 2, 2, '#b07a44');
    }
    rect(ctx, -12, 12, 6, 4, '#d0a048');
  },
  letter(ctx) {
    rect(ctx, -17, -11, 34, 25, '#b0a088');
    rect(ctx, -17, -11, 34, 24, '#efe4cc');
    ([[-13, -7, 5], [-6, -6, 4], [1, -8, 5], [8, -7, 5], [-12, 1, 4], [-5, 2, 5], [3, 1, 4], [9, 2, 4]] as const).forEach(([x, y, w], i) => {
      rect(ctx, x, y, w, 5, ['#8a2434', '#1e2a44', '#d6a548'][i % 3]);
      rect(ctx, x + 1, y + 1, w - 2, 3, '#f8f0e0');
    });
    rect(ctx, -2, -30, 5, 14, '#4a2a1c');
    rect(ctx, -4, -17, 9, 2, '#c89840');
    rect(ctx, -1, -15, 3, 9, '#dfe6ee');
  },
  scraps(ctx) {
    for (let i = 0; i < 22; i++) {
      const [x, y] = [-30 + noise(i, 1) * 56, -4 + noise(i, 2) * 18];
      rect(ctx, x, y, 5 + (i % 3), 5, ['#efe4cc', '#8a2434', '#d6a548', '#c8d2e0'][i % 4]);
      rect(ctx, x + 2, y + 1, 1, 3, '#1a1418');
    }
    rect(ctx, 24, 2, 12, 2, '#c8d2dc');
    rect(ctx, 24, 6, 12, 2, '#c8d2dc');
    rect(ctx, 34, 1, 5, 8, '#8a2434');
  },
  stool(ctx) {
    rect(ctx, -20, -8, 7, 24, '#8a5a34');
    rect(ctx, -20, -8, 2, 24, '#b07a44');
    for (const y of [-6, 11]) {
      rect(ctx, -13, y, 32, 4, '#9a6a3e');
      rect(ctx, -13, y + 3, 32, 1, '#4a2c1c');
    }
    rect(ctx, 3, -3, 3, 14, '#7a4e2e');
  },
  bed(ctx) {
    rect(ctx, -44, -22, 7, 42, '#44261a');
    rect(ctx, -37, -4, 82, 10, '#c8bcb4');
    rect(ctx, -35, -11, 24, 9, '#efe6dc');
    rect(ctx, -29, -9, 11, 5, '#b8acb0');
    rect(ctx, -37, 6, 82, 8, '#5a3420');
    for (let x = -8; x < 44; x++) rect(ctx, x, -6 + Math.sin(x / 4) * 3, 1, 20 + Math.sin(x / 6) * 5, x % 9 < 3 ? '#4a5c74' : '#647a94');
  },
};

/** Os rastros que pedem a lupa. De longe não dizem nada: só que há algo ali. */
const HINTS: Record<TraitKind, (ctx: Ctx) => void> = {
  hair(ctx) {
    rect(ctx, -3, -4, 7, 3, '#b4aec4');
    rect(ctx, -1, -1, 3, 6, '#6a6278');
    for (let i = 0; i < 14; i++) rect(ctx, 1 + Math.sin(i / 3) * 3 + i * 0.3, 2 + i, 1, 1, '#8d8090');
  },
  hand(ctx) {
    for (let i = 0; i < 46; i++) rect(ctx, -8 + noise(i, 1) * 15, -9 + noise(i, 2) * 17, 2, 2, i % 3 ? '#7a2c20' : '#a8482c');
  },
  shoes(ctx) {
    for (const [x, y] of [[-10, 3], [-1, -1], [9, 2]]) {
      rect(ctx, x, y, 7, 3, '#120a0c');
      rect(ctx, x + 2, y + 4, 4, 2, '#120a0c');
    }
  },
  scent(ctx) {
    for (let x = -13; x < 14; x++) {
      const h = 6 + Math.sin(x / 2.4) * 2 - Math.abs(x) * 0.2;
      rect(ctx, x, 5 - h, 1, h + 1, x % 5 === 0 ? '#a89ca4' : '#ded2c8');
    }
  },
};

/** Uma camada com o zero no meio, já no tamanho da tela. */
function canvasOf(scene: Phaser.Scene, key: string, w: number, h: number, midX: number, midY: number, draw: (ctx: Ctx) => void): string {
  if (!scene.textures.exists(key)) {
    const canvas = scene.textures.createCanvas(key, w, h)!;
    canvas.context.translate(midX, midY);
    draw(canvas.context);
    canvas.refresh();
  }
  return key;
}

export function roomView(scene: Phaser.Scene, room: string): string {
  const place = PLACES[room] ?? PLACES.corridor;
  return canvasOf(scene, `vista-${room}`, HALF * 2, VIEW_H, HALF, 0, (ctx) => {
    wall(ctx, place);
    floor(ctx, place);
    for (const [piece, x] of place.pieces) {
      if (!HUNG.has(piece)) {
        ctx.globalAlpha = 0.45;
        rect(ctx, x - 36, BASE, 72, 7, '#08050a');
        ctx.globalAlpha = 1;
      }
      PIECES[piece](ctx, x);
    }
    // Ao ar livre não há parede: dois mourões seguram o que se prendeu neles
    if (place.look === 'open') for (const x of [-58, 58]) {
      rect(ctx, x - 9, 46, 18, 76, '#1c1214');
      rect(ctx, x - 8, 47, 16, 74, '#5a3e2c');
      rect(ctx, x - 8, 47, 3, 74, '#7a563a');
      rect(ctx, x + 3, 52, 1, 60, '#33201a');
    }
  });
}

export function propView(scene: Phaser.Scene, prop: Prop): string {
  return canvasOf(scene, `coisa-${prop}`, 132, 76, 66, 42, PROPS[prop]);
}

export function hintView(scene: Phaser.Scene, kind: TraitKind): string {
  return canvasOf(scene, `rastro-${kind}`, 36, 36, 18, 18, HINTS[kind]);
}

/** A mesa da Cozinha, na frente de quem olha: é nela que estão o frasco e a taça. */
export function tableView(scene: Phaser.Scene): string {
  return canvasOf(scene, 'vista-mesa', 150, 60, 75, 4, (ctx) => {
    rect(ctx, -72, 0, 144, 7, '#8a5a34');
    rect(ctx, -72, 0, 144, 1, '#c08850');
    for (let i = -60; i < 70; i += 23) rect(ctx, i, 2, 14, 1, '#6a4226');
    rect(ctx, -72, 7, 144, 4, '#4a2c1c');
    for (const x of [-66, 58]) rect(ctx, x, 11, 8, 45, '#3c2216');
  });
}

/** As lembranças da casa: gente feita de noite, com um fio de luar na borda. A capa é igual para todos. */
export type Shade = 'hood' | 'reach' | 'guest' | 'fallen';
type Row = [number, number];
const GUEST: Row[] = [[-96, 4], [-94, 6], [-90, 7], [-84, 7], [-80, 6], [-78, 4], [-77, 3], [-74, 3], [-73, 7], [-71, 11], [-66, 12], [-52, 10], [-46, 9], [-40, 11], [-34, 12]];
const HOOD: Row[] = [[-98, 1], [-95, 5], [-90, 9], [-82, 11], [-76, 11], [-72, 13], [-66, 17], [-56, 18], [-36, 17], [-14, 20], [-2, 23]];

/** Uma silhueta a partir de larguras por altura, com a borda clara do lado da luz. */
function silhouette(ctx: Ctx, rows: Row[], [mid, dark, rim]: [string, string, string], lean = 0): void {
  const [top, end] = [rows[0][0], rows[rows.length - 1][0]];
  for (let y = top; y <= end; y++) {
    const i = Math.max(0, rows.findIndex(([at]) => at >= y));
    const [y1, w1] = rows[i];
    const [y0, w0] = rows[Math.max(0, i - 1)];
    const w = Math.round(y1 === y0 ? w1 : w0 + ((w1 - w0) * (y - y0)) / (y1 - y0));
    const x = Math.round(lean * ((y - end) / (top - end)));
    rect(ctx, x - w, y, w * 2, 1, mid);
    rect(ctx, x - w, y, Math.ceil(w * 0.55), 1, dark);
    rect(ctx, x + w - 2, y, 2, 1, rim);
    rect(ctx, x - w, y, 1, 1, rim);
  }
}

function person(ctx: Ctx): void {
  const tone: [string, string, string] = ['#6f93c8', '#4c6ca4', '#d4e6ff'];
  for (const [x, w] of [[-9, 8], [2, 8]]) {
    rect(ctx, x, -35, w, 32, tone[1]);
    rect(ctx, x + w - 2, -35, 2, 32, tone[0]);
    rect(ctx, x - 1, -4, w + 3, 4, '#2c4270');
  }
  // O braço de trás, caído ao lado do corpo
  rect(ctx, -15, -69, 5, 30, tone[1]);
  rect(ctx, -15, -69, 1, 30, tone[2]);
  silhouette(ctx, GUEST, tone);
  rect(ctx, -7, -96, 13, 6, '#2c4270');
  rect(ctx, -7, -91, 4, 8, '#2c4270');
  rect(ctx, -1, -72, 2, 34, '#3c5a92');
  rect(ctx, -4, -73, 8, 3, '#d4e6ff');
}

export function shadeView(scene: Phaser.Scene, shade: Shade): string {
  return canvasOf(scene, `nevoa-${shade}`, 112, 104, 50, 102, (ctx) => {
    if (shade === 'guest') {
      person(ctx);
      // O outro braço ergue a lanterna
      for (let i = 0; i < 18; i++) rect(ctx, 9 + i, -68 + i * 0.7, 2, 6, i > 13 ? '#d4e6ff' : '#6f93c8');
      glow(ctx, 29, -46, 15, '#e0a050', 0.8);
      rect(ctx, 25, -53, 8, 12, '#8a6428');
      rect(ctx, 26, -51, 6, 8, '#ffe2a0');
      return;
    }
    if (shade === 'fallen') {
      ctx.rotate(-Math.PI / 2);
      ctx.translate(12, 46);
      ctx.scale(0.8, 0.95);
      person(ctx);
      return;
    }
    const cloak: [string, string, string] = ['#1c2342', '#10152c', '#8aa4e6'];
    if (shade === 'reach') {
      for (let i = 0; i < 27; i++) {
        rect(ctx, 11 + i, -66 + i * 0.25, 1, 11 - i * 0.2, i % 6 < 2 ? '#10152c' : '#1c2342');
        rect(ctx, 11 + i, -66 + i * 0.25, 1, 1, '#8aa4e6');
      }
      rect(ctx, 38, -59, 7, 5, '#0a0c18');
      rect(ctx, 43, -60, 4, 2, '#8aa4e6');
    }
    silhouette(ctx, HOOD, cloak, 5);
    for (const x of [-9, -2, 6, 12]) for (let y = -60; y < -2; y++) rect(ctx, x + Math.round(((y + 60) / 58) * (x / 4)), y, 1, 1, x > 0 ? '#2c3660' : '#0a0e20');
    disc(ctx, 8, -84, 6, '#04050c');
  });
}
