import { TRAIN_LAYOUT, TRAIN_RUGS } from './train/place';

/**
 * Planta da mobília. Coordenadas relativas ao cômodo: x é o centro da peça e
 * y é onde ela toca o chão. Sem Phaser aqui: a navegação e os testes leem o
 * mesmo arquivo que desenha a casa.
 */
export type Placement = [piece: string, x: number, y: number];

/** Área que bloqueia a passagem, no pé da peça: [largura, profundidade]. */
export const FOOTPRINT: Record<string, [number, number]> = {
  shelf: [46, 16], shelf2: [46, 16], shelfLow: [32, 12], lever: [32, 14], desk: [46, 18], tableRead: [52, 18],
  tableDining: [68, 22], sofa: [54, 16], armchair: [26, 14], piano: [46, 16], fireplace: [52, 16], bed: [34, 46],
  bedRed: [34, 46], bedMaster: [54, 50], wardrobe: [36, 14], barrel: [18, 12], wineRack: [48, 14], crate: [22, 14],
  sack: [14, 8], counter: [96, 18], stove: [32, 18], plant: [12, 8], bush: [14, 8], candelabra: [8, 6],
  councilTable: [136, 40], altar: [56, 18], pew: [42, 12], statue: [22, 12], tomb: [22, 8], sarcophagus: [64, 28],
  fountain: [62, 32], tree: [12, 8], treeRed: [12, 8], hedge: [48, 14], flowerbed: [44, 14], seedTable: [62, 18],
  clock: [18, 12], safe: [30, 12], chairFront: [12, 7], chairBack: [12, 7], chairLeft: [12, 7], chairRight: [12, 7],
  easel: [22, 8], telescope: [24, 10], globe: [18, 8], billiard: [80, 30], stage: [160, 26], pond: [138, 56], lamp: [6, 6],
  stall: [54, 16], hay: [32, 14], boat: [80, 18], washtub: [36, 16], line: [4, 4], medCabinet: [38, 14], screen: [48, 8], bench: [44, 10],
  trainSeat: [52, 20], boiler: [96, 30], mailRack: [54, 16], coal: [46, 20], stool: [10, 7],
};

/** Peças penduradas na parede do fundo. */
export const WALL_PIECES = new Set(['window', 'painting', 'portrait', 'mirror', 'banner', 'doorWall', 'doorMain', 'torch', 'pans', 'cueRack']);

/** Chamas de cada peça, a partir do ponto de apoio. */
export const FLAMES: Record<string, Array<[number, number]>> = {
  candelabra: [[0, -38]], tableRead: [[20, -27]], desk: [[17, -27]], fireplace: [[0, -12]], stove: [[0, -8]],
  altar: [[-21, -39], [22, -39]], tableDining: [[-13, -33], [16, -33]], councilTable: [[-34, -51], [34, -51]], torch: [[0, -15]], lamp: [[0, -39]], boiler: [[0, -14]], stage: [[-66, -13], [-32, -13], [0, -13], [32, -13], [66, -13]],
};

export interface Rug {
  x: number;
  y: number;
  w: number;
  h: number;
  color: number;
}

export const RUGS: Record<string, Rug> = {
  foyer: { x: 144, y: 152, w: 76, h: 150, color: 0x9a3040 },
  library: { x: 90, y: 164, w: 116, h: 84, color: 0x3a5a4c },
  office: { x: 150, y: 146, w: 124, h: 92, color: 0x3c4a72 },
  hall: { x: 144, y: 150, w: 108, h: 108, color: 0x9a3040 },
  corridor: { x: 144, y: 128, w: 220, h: 44, color: 0x5a3a68 },
  council: { x: 144, y: 134, w: 204, h: 124, color: 0x7a2030 },
  chapel: { x: 80, y: 160, w: 34, h: 172, color: 0x54407a },
  master: { x: 82, y: 140, w: 100, h: 68, color: 0x7a4030 },
  gallery: { x: 144, y: 134, w: 232, h: 46, color: 0x7a2030 },
  observatory: { x: 112, y: 142, w: 96, h: 76, color: 0x2c3a6a },
  theater: { x: 134, y: 176, w: 26, h: 130, color: 0x8a2436 },
  servants: { x: 144, y: 116, w: 100, h: 52, color: 0x5a4a38 },
  ...TRAIN_RUGS,
};

export const LAYOUT: Record<string, Placement[]> = {
  foyer: [
    ['doorMain', 144, 29], ['banner', 98, 28], ['banner', 190, 28], ['mirror', 54, 28], ['portrait', 234, 28],
    ['clock', 24, 50], ['statue', 84, 62], ['statue', 204, 62], ['candelabra', 92, 122], ['candelabra', 196, 122],
    ['armchair', 46, 212], ['armchair', 242, 212], ['plant', 20, 240], ['bush', 268, 240],
  ],
  library: [
    ['shelf', 38, 50], ['shelf2', 88, 50], ['shelf', 138, 50], ['window', 186, 28], ['shelf2', 240, 50],
    ['chairFront', 90, 146], ['tableRead', 90, 168], ['chairBack', 78, 188], ['candelabra', 148, 150],
    ['armchair', 232, 204], ['shelfLow', 34, 240], ['plant', 266, 240],
  ],
  office: [
    ['shelf', 46, 50], ['window', 98, 28], ['portrait', 130, 28], ['safe', 166, 50], ['shelf2', 216, 50],
    ['chairFront', 150, 122], ['desk', 150, 148], ['armchair', 54, 212], ['clock', 234, 240], ['bush', 20, 240],
  ],
  hall: [
    ['clock', 22, 52], ['window', 58, 28], ['painting', 96, 26], ['fireplace', 214, 48], ['mirror', 264, 28],
    ['sofa', 76, 100], ['armchair', 178, 92], ['armchair', 248, 92], ['piano', 52, 208], ['candelabra', 96, 212],
    ['tableRead', 226, 206], ['chairFront', 226, 184], ['plant', 268, 240],
  ],
  corridor: [
    ['doorWall', 34, 29], ['doorWall', 92, 29], ['doorWall', 200, 29], ['doorWall', 254, 29], ['portrait', 62, 27],
    ['painting', 227, 26], ['torch', 113, 26], ['torch', 175, 26],
    ['bed', 28, 250], ['bedRed', 78, 250], ['bed', 210, 250], ['bedRed', 260, 250],
  ],
  kitchen: [
    ['counter', 60, 48], ['stove', 132, 50], ['pans', 172, 25], ['window', 212, 28], ['shelfLow', 236, 50],
    ['chairFront', 108, 156], ['chairFront', 148, 156], ['tableDining', 128, 180], ['barrel', 20, 238], ['sack', 42, 242], ['crate', 236, 240],
  ],
  cellar: [
    ['wineRack', 34, 48], ['wineRack', 90, 48], ['torch', 130, 26], ['barrel', 142, 54], ['barrel', 142, 78],
    ['candelabra', 84, 150], ['barrel', 142, 188], ['barrel', 20, 226], ['barrel', 42, 240], ['crate', 138, 238], ['sack', 114, 242],
  ],
  greenhouse: [
    ['tree', 36, 86], ['bush', 92, 60], ['bush', 198, 60], ['treeRed', 252, 86], ['seedTable', 74, 146], ['seedTable', 214, 146],
    ['flowerbed', 52, 204], ['flowerbed', 236, 204], ['hedge', 144, 118],
  ],
  council: [
    ['window', 38, 28], ['banner', 86, 28], ['banner', 202, 28], ['window', 250, 28], ['torch', 62, 26], ['torch', 226, 26],
    ['chairFront', 92, 98], ['chairFront', 144, 92], ['chairFront', 196, 98], ['councilTable', 144, 148],
    ['candelabra', 20, 206], ['candelabra', 268, 206], ['lever', 96, 218],
  ],
  garden: [
    ['tree', 36, 74], ['treeRed', 220, 74], ['fountain', 128, 132], ['flowerbed', 60, 172], ['flowerbed', 196, 172],
  ],
  chapel: [
    ['banner', 34, 28], ['banner', 126, 28], ['altar', 80, 64], ['candelabra', 22, 74], ['candelabra', 138, 74],
    ['pew', 36, 130], ['pew', 36, 164], ['pew', 124, 172], ['pew', 36, 198], ['pew', 124, 206], ['plant', 18, 242],
  ],
  master: [
    ['wardrobe', 26, 56], ['mirror', 124, 28], ['plant', 144, 58], ['bedMaster', 38, 248], ['chairFront', 122, 196], ['desk', 122, 222],
  ],
  basement: [
    ['barrel', 20, 50], ['barrel', 42, 50], ['shelfLow', 80, 46], ['wineRack', 204, 46], ['candelabra', 160, 112],
    ['crate', 236, 150], ['crate', 236, 176], ['crate', 210, 180], ['sack', 30, 176], ['sack', 48, 180],
  ],
  crypt: [
    ['torch', 108, 26], ['torch', 180, 26], ['tomb', 36, 60], ['tomb', 80, 60], ['tomb', 208, 60], ['tomb', 252, 60],
    ['candelabra', 98, 118], ['sarcophagus', 144, 122], ['candelabra', 190, 118],
    ['tomb', 36, 178], ['tomb', 80, 178], ['tomb', 208, 178], ['tomb', 252, 178],
  ],
  gallery: [
    ['painting', 34, 26], ['portrait', 72, 27], ['painting', 110, 26], ['portrait', 148, 27], ['painting', 186, 26], ['portrait', 224, 27], ['painting', 262, 26],
    ['statue', 46, 88], ['statue', 242, 88], ['easel', 144, 98], ['bench', 90, 200], ['candelabra', 24, 236], ['candelabra', 172, 236], ['plant', 268, 238],
  ],
  observatory: [
    ['window', 46, 28], ['window', 112, 28], ['window', 178, 28], ['telescope', 112, 134], ['globe', 28, 72], ['shelfLow', 196, 50],
    ['chairFront', 56, 196], ['desk', 56, 222], ['candelabra', 200, 112], ['plant', 204, 176],
  ],
  billiard: [
    ['cueRack', 128, 28], ['painting', 178, 26], ['mirror', 226, 28], ['billiard', 132, 170], ['armchair', 224, 76], ['armchair', 224, 236],
    ['candelabra', 178, 66], ['wardrobe', 226, 206], ['tableRead', 178, 232], ['plant', 18, 240],
  ],
  theater: [
    ['stage', 164, 98], ['pew', 88, 160], ['pew', 184, 160], ['pew', 88, 194], ['pew', 184, 194], ['pew', 88, 228], ['pew', 184, 228],
    ['candelabra', 240, 150], ['candelabra', 24, 226],
  ],
  lake: [
    ['pond', 160, 138], ['tree', 40, 66], ['tree', 284, 66], ['treeRed', 146, 54], ['lamp', 60, 182], ['lamp', 262, 182], ['bench', 48, 208],
    ['flowerbed', 284, 206], ['bush', 96, 46],
  ],
  stable: [
    ['stall', 40, 62], ['stall', 100, 62], ['stall', 160, 62], ['hay', 200, 128], ['hay', 26, 206], ['hay', 200, 210], ['barrel', 204, 56], ['crate', 56, 208], ['torch', 206, 26],
  ],
  cemetery: [
    ['treeRed', 22, 62], ['tree', 300, 60], ['statue', 160, 122], ['lamp', 126, 118], ['lamp', 194, 118], ['bush', 24, 178], ['bush', 296, 178],
  ],
  boathouse: [
    ['torch', 40, 26], ['torch', 184, 26], ['boat', 156, 134], ['crate', 30, 56], ['barrel', 56, 54], ['crate', 200, 60], ['sack', 24, 176], ['barrel', 206, 180], ['bench', 70, 178],
  ],
  laundry: [
    ['window', 32, 28], ['window', 128, 28], ['washtub', 32, 64], ['washtub', 128, 64], ['line', 60, 168], ['barrel', 20, 212], ['sack', 136, 212], ['sack', 118, 214],
  ],
  infirmary: [
    ['window', 32, 28], ['medCabinet', 132, 52], ['bed', 26, 92], ['bed', 26, 166], ['screen', 126, 178], ['candelabra', 56, 48],
  ],
  servants: [
    ['window', 60, 28], ['painting', 220, 26], ['shelfLow', 30, 50], ['stove', 250, 52], ['wardrobe', 206, 52], ['chairFront', 144, 104], ['tableRead', 144, 126],
    ['bed', 66, 182], ['bedRed', 108, 182], ['bed', 218, 182], ['bedRed', 262, 182], ['candelabra', 176, 176],
  ],
  ...TRAIN_LAYOUT,
};

/** Lugares das lápides de hóspedes no Cemitério. */
export const GRAVES: Array<[number, number]> = [[52, 146], [92, 146], [228, 146], [268, 146], [52, 92], [92, 92], [228, 92], [268, 92]];
