import Phaser from 'phaser';

/**
 * Texturas procedurais: pisos e marcadores. Mobília e paredes ficam em
 * furnitureArt.ts; personagens, em characterArt.ts.
 */
export const TEXTURE_KEYS = {
  key: 'key-marker',
  hair: 'clue-hair',
  shoes: 'clue-shoes',
  hand: 'clue-hand',
  scent: 'clue-scent',
  cloak: 'clue-cloak',
  paper: 'clue-paper',
  lens: 'clue-lens',
  cup: 'clue-cup',
  trinket: 'clue-trinket',
} as const;

type Floor = 'marble' | 'wood' | 'darkwood' | 'kitchen' | 'grass' | 'stone' | 'carpet';

const FLOOR_BY_ROOM: Record<string, Floor> = {
  foyer: 'marble', chapel: 'marble', hall: 'wood', library: 'wood', office: 'darkwood', master: 'carpet',
  corridor: 'wood', kitchen: 'kitchen', cellar: 'stone', council: 'darkwood', garden: 'grass',
  greenhouse: 'grass', basement: 'stone', crypt: 'stone',
  gallery: 'marble', observatory: 'darkwood', billiard: 'carpet', theater: 'darkwood', lake: 'grass', stable: 'wood',
  cemetery: 'grass', boathouse: 'wood', laundry: 'kitchen', infirmary: 'kitchen', servants: 'wood',
  sealed: 'stone', mirador: 'wood', saloon: 'darkwood', reading: 'wood', sleeperA: 'carpet', sleeperB: 'carpet', linen: 'kitchen', diner: 'darkwood', galley: 'kitchen', clinic: 'kitchen', purser: 'darkwood',
  mail: 'wood', parcels: 'wood', freight: 'wood', third: 'wood', tender: 'stone', engine: 'stone',
};

export function floorKey(roomId: string): string {
  return `floor-${FLOOR_BY_ROOM[roomId] ?? 'wood'}`;
}

const SURFACE: Record<Floor, 'wood' | 'stone' | 'marble' | 'carpet' | 'grass'> = {
  marble: 'marble', kitchen: 'marble', wood: 'wood', darkwood: 'wood', carpet: 'carpet', stone: 'stone', grass: 'grass',
};

/** Como o piso soa sob os pés. */
export function surfaceOf(roomId: string): 'wood' | 'stone' | 'marble' | 'carpet' | 'grass' {
  return SURFACE[FLOOR_BY_ROOM[roomId] ?? 'wood'];
}

/** Ruído determinístico por pixel: textura sem costura nem variação entre partidas. */
function grain(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function shadeHex(hex: number, k: number): string {
  const c = (shift: number) => Math.max(0, Math.min(255, Math.round(((hex >> shift) & 255) * k)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function checker(a: number, b: number, size: number) {
  return (x: number, y: number): string => {
    const tile = Math.floor(x / size) + Math.floor(y / size);
    const edge = x % size === 0 || y % size === 0 ? 0.8 : x % size === 1 || y % size === 1 ? 1.08 : 1;
    return shadeHex(tile % 2 === 0 ? a : b, edge * (0.97 + grain(x >> 1, y >> 1) * 0.06));
  };
}

function planks(color: number) {
  return (x: number, y: number): string => {
    const row = Math.floor(y / 8);
    const joint = (x + row * 23) % 48 === 0;
    const tone = 0.88 + grain(Math.floor((x + row * 23) / 48) % 2, row) * 0.2;
    return shadeHex(color, y % 8 === 0 || joint ? 0.62 : tone * (y % 8 === 1 ? 1.1 : 1) * (0.97 + grain(x >> 2, y) * 0.06));
  };
}

const FLOORS: Record<Floor, (x: number, y: number) => string> = {
  marble: checker(0xc9bfb4, 0x6d5f70, 16),
  kitchen: checker(0xb9b09a, 0x7f8f88, 12),
  wood: planks(0xa87148),
  darkwood: planks(0x7a4a38),
  carpet: (x, y) => {
    const d = Math.abs((x % 16) - 8) + Math.abs((y % 16) - 8);
    return shadeHex(0x7d3a4a, (d === 7 ? 1.3 : d < 2 ? 1.45 : 1) * (0.94 + grain(x, y) * 0.12));
  },
  stone: (x, y) => {
    const row = Math.floor(y / 12);
    const sx = (x + (row % 2) * 12) % 24;
    return shadeHex(0x77788c, y % 12 === 0 || sx === 0 ? 0.6 : (0.9 + grain(Math.floor((x + (row % 2) * 12) / 24) % 2, row) * 0.18) * (0.95 + grain(x >> 1, y >> 1) * 0.1));
  },
  grass: (x, y) => {
    const n = grain(x >> 1, y >> 1);
    return shadeHex(0x5c8a45, n > 0.93 ? 1.35 : n < 0.1 ? 0.8 : 0.98 + grain(x >> 3, y >> 3) * 0.08);
  },
};

function ensureFloors(scene: Phaser.Scene): void {
  const size = 96;
  for (const [name, pixel] of Object.entries(FLOORS)) {
    if (scene.textures.exists(`floor-${name}`)) continue;
    const canvas = scene.textures.createCanvas(`floor-${name}`, size, size);
    if (!canvas) continue;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        canvas.context.fillStyle = pixel(x, y);
        canvas.context.fillRect(x, y, 1, 1);
      }
    }
    canvas.refresh();
  }
}

const ICON_COLORS: Record<string, string> = {
  o: '#1a0e18', w: '#fff4dc', g: '#ffd257', d: '#a8702c', b: '#7a4a2e', B: '#4c2c20', p: '#efe0c4', q: '#bda98c',
  r: '#c43c4a', R: '#7c2030', s: '#d5def0', S: '#8792ad', c: '#8fc7ff', k: '#2c2438', K: '#473a58',
};

/** Ícones 16x16 desenhados à mão: a pista já sugere no chão o que ela é. */
const ICONS: Record<string, string[]> = {
  [TEXTURE_KEYS.hair]: [
    '................', '..........oo....', '........ooggo...', '......oogdoo....', '.....ogdoo.oo...', '....ogdo.ooggo..', '....ogdoogdoo...', '....oggogdo.....',
    '.....ogggo..oo..', '....ogdogo.oggo.', '...ogdo.ogoogdo.', '..ogdo..oggggdo.', '..ogdo...ogddo..', '...oggo...ooo...', '....oo..........', '................'],
  [TEXTURE_KEYS.shoes]: [
    '................', '...oooo.........', '..obbbbo........', '..obbbbo..oooo..', '..obbbbo.obbbbo.', '..obBBbo.obbbbo.', '..obbbbo.obbbbo.', '...obbo..obBBbo.',
    '...oooo..obbbbo.', '..oBBBo...obbo..', '..obbbo...oooo..', '...ooo...oBBBo..', '.........obbbo..', '..........ooo...', '................', '................'],
  [TEXTURE_KEYS.hand]: [
    '................', '.............oo.', '............osso', '...........ossSo', '..........ossSo.', '.........ossSo..', '........ossSo...', '.......ossSo....',
    '..oo..ossSo.....', '..ogoossSo......', '...oggsSo.......', '....oggo........', '...obogoo.......', '..obBo.oo.......', '..oBo...........', '...o............'],
  [TEXTURE_KEYS.scent]: [
    '................', '......oooo......', '....oowwwwoo....', '...owwpppwwpo...', '..owppwwppwppo..', '..owpwppwppqpo..', '.owppwrrwpppqpo.', '.owpwprrpwpqpqo.',
    '.oppwppppwqppqo.', '..opqwppwpqpqo..', '..oqpqwwqpqpo...', '...oqpqpqpqo....', '....ooqpqqo.....', '......oooo......', '................', '................'],
  [TEXTURE_KEYS.cloak]: [
    '................', '......oooo......', '....ooKKKKoo....', '...oKKkkkkKKo...', '...oKkkkkkkKo...', '..oKKkooookKKo..', '..oKkkoggokkKo..', '..oKkkkookkkKo..',
    '.oKKkkkkkkkkKKo.', '.oKkkKkkkkKkkKo.', '.oKkkKkkkkKkkKo.', '.oKkKKkkkkKKkKo.', '..oooKkkkkKooo..', '.....oooooo.....', '................', '................'],
  [TEXTURE_KEYS.paper]: [
    '................', '..oooooooooo....', '.owwwwwwwwwwo...', '.owwpppppppqo...', '..owBBBBBpqo....', '..owpppppqo.....', '..owBBBBBqo.....', '..owpppppqo.....',
    '..owBBBppqo.....', '..owpppppqoo....', '..owppprrpqo....', '..owpprRRrqo....', '..oqqqqrrqqqo...', '...ooooooooo....', '................', '................'],
  [TEXTURE_KEYS.cup]: [
    '................', '....o....o......', '...owo..owo.....', '....owo..owo....', '...owo..owo.....', '....o....o......', '..oooooooooo....', '..owwwwwwwwqooo.',
    '..owBBBBBBBqowqo', '..owwwwwwwqqo.qo', '..oqwwwwwwqqowo.', '...oqwwwwqqooo..', '....oqqqqqo.....', '.ooooooooooooo..', '.oqwwwwwwwwqqo..', '..ooooooooooo...'],
  // Trouxinha de pano: serve para qualquer coisa que caiu do bolso
  [TEXTURE_KEYS.trinket]: [
    '................', '.....oo..oo.....', '....orro.orro...', '....orrroorro...', '.....orrrrro....', '......ogggo.....', '.....orrrrro....', '....orrRrrRro...', '...orrrRrrrRro..', '..orrrrrrrrrRro.', '..orwrrrrrrrRro.', '..orwrrrrrrRRro.', '..orrrrrrrRRRro.', '...orrrrRRRRro..', '....ooooooooo...', '................'],
  [TEXTURE_KEYS.lens]: [
    '................', '.....oooo.......', '...ooggggoo.....', '..oggccccggo....', '..ogcwwcccgo....', '.ogcwwcccccgo...', '.ogcwccccccgo...', '.ogccccccccgo...',
    '.ogccccccscgo...', '..ogcccsscgo....', '..oggccccggo....', '...ooggggoobo...', '.....oooo.obbo..', '...........obBo.', '............obo.', '.............o..'],
};

function ensureClueIcons(scene: Phaser.Scene): void {
  for (const [key, rows] of Object.entries(ICONS)) {
    if (scene.textures.exists(key)) continue;
    const canvas = scene.textures.createCanvas(key, 16, 16)!;
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!ICON_COLORS[ch]) return;
      canvas.context.fillStyle = ICON_COLORS[ch];
      canvas.context.fillRect(x, y, 1, 1);
    }));
    canvas.refresh();
  }
}

export function ensureRuntimeTextures(scene: Phaser.Scene): void {
  ensureFloors(scene);
  ensureClueIcons(scene);
  if (!scene.textures.exists(TEXTURE_KEYS.key)) {
    // Chave pixelada dourada: argola à esquerda, haste e dentes à direita
    const graphics = scene.add.graphics({ x: 0, y: 0 });
    graphics.setVisible(false);
    graphics.fillStyle(0x7a5a1a, 1);
    graphics.fillRect(2, 5, 7, 7); // argola (contorno)
    graphics.fillStyle(0xd8a838, 1);
    graphics.fillRect(3, 6, 5, 5); // argola (miolo)
    graphics.fillStyle(0x1a1408, 1);
    graphics.fillRect(4, 7, 3, 3); // furo da argola
    graphics.fillStyle(0xd8a838, 1);
    graphics.fillRect(9, 8, 7, 2); // haste
    graphics.fillRect(13, 10, 2, 3); // dente 1
    graphics.fillRect(15, 10, 1, 2); // dente 2
    graphics.generateTexture(TEXTURE_KEYS.key, 18, 18);
    graphics.destroy();
  }
}
