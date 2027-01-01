import type { Secret } from '../secrets';
import type { Placement, Rug } from '../layout';
import type { GatedDoor, KeyItem, Room, SecretLever } from '../world';

/**
 * O Noturno de Velhart: dezessete vagões em linha, da cauda (esquerda) à
 * locomotiva (direita). Só há um caminho entre dois vagões, e é disso que
 * vive a dedução daqui: para ir longe, é preciso passar por alguém.
 */
const TOP = 72;
const TALL = 176;
const LEFT = 104;
const DOOR = 104;

const CARS: Array<[id: string, label: string, w: number, glow: number]> = [
  ['sealed', 'Vagão Lacrado', 176, 0x6a4a7a], ['mirador', 'Vagão-Mirante', 224, 0x5a7a9a], ['saloon', 'Vagão-Bar', 256, 0x9a5a3a], ['reading', 'Vagão de Leitura', 240, 0x4a8a6a],
  ['sleeperA', 'Primeiro Leito', 288, 0x8a5a7a], ['sleeperB', 'Segundo Leito', 288, 0x5a5a9a], ['linen', 'Rouparia', 160, 0x8a9aa8], ['diner', 'Vagão-Restaurante', 288, 0xa8703a],
  ['galley', 'Cozinha de Bordo', 192, 0xa88a5a], ['clinic', 'Cabine Médica', 176, 0x8aa8a0], ['purser', 'Cabine do Chefe', 192, 0x5a7aa0], ['mail', 'Vagão-Correio', 224, 0xa08a5a],
  ['parcels', 'Vagão de Bagagem', 240, 0x8a6a4a], ['freight', 'Vagão de Carga', 224, 0x6a6a5a], ['third', 'Terceira Classe', 256, 0x8a7a5a], ['tender', 'Vagão do Carvão', 176, 0x5a5a6a], ['engine', 'Locomotiva', 192, 0xc8602a],
];

export const TRAIN_ROOMS: Room[] = CARS.map(([id, label, w, glowColor], i) => ({
  id, label, w, glowColor, y: TOP, h: TALL, x: LEFT + CARS.slice(0, i).reduce((sum, car) => sum + car[2], 0),
  doorways: [...(i > 0 ? [{ side: 'left' as const, offset: DOOR }] : []), ...(i < CARS.length - 1 ? [{ side: 'right' as const, offset: DOOR }] : [])],
}));
export const TRAIN_WORLD = { w: 4000, h: 320 };
const car = (id: string): Room => TRAIN_ROOMS.find((r) => r.id === id)!;

/** O lugar na fila, da cauda para a frente. Fora do trem, -1. */
export function lineOf(room: string): number {
  return CARS.findIndex(([id]) => id === room);
}

/** Todos saem daqui depois do jantar. */
export const TABLE_CAR = 'diner';

export const TRAIN_WINGS = [
  { name: 'Cauda', where: 'na metade de trás do trem', rooms: ['mirador', 'saloon', 'reading', 'sleeperA', 'sleeperB', 'linen'] },
  { name: 'Meio', where: 'perto do restaurante', rooms: ['diner', 'galley', 'clinic', 'purser'] },
  { name: 'Frente', where: 'na metade da frente do trem', rooms: ['mail', 'parcels', 'freight', 'third', 'tender'] },
];

export const TRAIN_GATES: GatedDoor[] = [
  { id: 'door_engine', room: 'tender', side: 'right', offset: DOOR, kind: 'locked', keyId: 'key_engine', lockedHint: 'A porta da Locomotiva está trancada. O foguista devia ter a chave.',
    unlockHint: '[E] destrancar a Locomotiva', openText: 'A chave gira, e o calor sai primeiro. A cabine está vazia: o trem anda com as alavancas amarradas.' },
  { id: 'door_sealed', room: 'mirador', side: 'left', offset: DOOR, kind: 'secret', lockedHint: '', unlockHint: '[E] examinar o painel solto',
    openText: 'O painel cede. Atrás dele, um lacre de chumbo e um vagão que não consta da lista do chefe do trem.' },
];
export const TRAIN_KEYS: KeyItem[] = [
  { id: 'key_engine', name: 'Chave do foguista', x: car('freight').x + 60, y: TOP + 118, description: 'Uma chave preta de fuligem, debaixo de um saco de carvão. O dono dela não embarcou de volta na última parada.' },
];
export const TRAIN_LEVERS: SecretLever[] = [{ doorId: 'door_sealed', x: car('mirador').x + 34, y: TOP + 66 }];
export const TRAIN_SPAWN = { x: car('diner').x + 40, y: TOP + 92 };
export const TRAIN_KNOWN = ['saloon', 'reading', 'sleeperA', 'sleeperB', 'diner', 'galley', 'purser'];

/** Onde se pode estar de madrugada. O restaurante fica de fora: é de lá que todos saem. */
export const TRAIN_NIGHT_ROOMS = ['mirador', 'saloon', 'reading', 'sleeperA', 'sleeperB', 'linen', 'galley', 'clinic', 'purser', 'mail', 'parcels', 'freight', 'third', 'tender'];

export const TRAIN_BEDS = [
  ...[40, 104, 184, 248].map((x) => ({ room: 'sleeperA', x, y: 92 })), ...[40, 104, 184, 248].map((x) => ({ room: 'sleeperB', x, y: 92 })),
];

export const TRAIN_IN: Record<string, string> = {
  sealed: 'no Vagão Lacrado', mirador: 'no Vagão-Mirante', saloon: 'no Vagão-Bar', reading: 'no Vagão de Leitura', sleeperA: 'no Primeiro Leito', sleeperB: 'no Segundo Leito', linen: 'na Rouparia',
  diner: 'no Vagão-Restaurante', galley: 'na Cozinha de Bordo', clinic: 'na Cabine Médica', purser: 'na Cabine do Chefe', mail: 'no Vagão-Correio', parcels: 'no Vagão de Bagagem', freight: 'no Vagão de Carga',
  third: 'na Terceira Classe', tender: 'no Vagão do Carvão', engine: 'na Locomotiva',
};
export const TRAIN_SHORT: Record<string, string> = {
  sealed: 'Lacrado', mirador: 'Mirante', saloon: 'Bar', reading: 'Leitura', sleeperA: 'Leito 1', sleeperB: 'Leito 2', linen: 'Rouparia', diner: 'Restaurante', galley: 'Cozinha', clinic: 'Médica', purser: 'Chefe',
  mail: 'Correio', parcels: 'Bagagem', freight: 'Carga', third: 'Terceira', tender: 'Carvão', engine: 'Locomotiva',
};

export const TRAIN_RUGS: Record<string, Rug> = {
  mirador: { x: 120, y: 112, w: 150, h: 40, color: 0x2c3a6a }, saloon: { x: 128, y: 112, w: 200, h: 40, color: 0x7a3020 }, reading: { x: 120, y: 112, w: 180, h: 40, color: 0x2f5a4a },
  sleeperA: { x: 144, y: 112, w: 248, h: 34, color: 0x6a2f58 }, sleeperB: { x: 144, y: 112, w: 248, h: 34, color: 0x34407a }, diner: { x: 144, y: 110, w: 250, h: 44, color: 0x8a3040 }, purser: { x: 96, y: 112, w: 130, h: 36, color: 0x2f4468 },
};

/** O corredor do meio, na altura das portas, fica sempre livre. */
export const TRAIN_LAYOUT: Record<string, Placement[]> = {
  sealed: [['torch', 88, 26], ['crate', 30, 56], ['crate', 146, 56], ['sarcophagus', 88, 70], ['candelabra', 30, 158], ['candelabra', 146, 158], ['crate', 88, 160]],
  mirador: [['window', 60, 28], ['window', 112, 28], ['window', 164, 28], ['lever', 34, 54], ['lamp', 204, 60], ['armchair', 64, 160], ['armchair', 112, 160], ['armchair', 160, 160], ['plant', 204, 158]],
  saloon: [['counter', 70, 52], ['wineRack', 158, 50], ['mirror', 212, 28], ['candelabra', 234, 58], ['stool', 48, 76], ['stool', 92, 76], ['armchair', 60, 160], ['tableRead', 128, 160], ['armchair', 196, 160]],
  reading: [['shelf', 36, 50], ['shelf2', 88, 50], ['window', 136, 28], ['shelf', 186, 50], ['lamp', 222, 58], ['armchair', 48, 160], ['tableRead', 120, 160], ['armchair', 190, 160]],
  sleeperA: [['bed', 40, 78], ['bedRed', 104, 78], ['bed', 184, 78], ['bedRed', 248, 78], ['torch', 72, 26], ['torch', 216, 26], ['wardrobe', 50, 158], ['wardrobe', 144, 158], ['candelabra', 236, 158]],
  sleeperB: [['bedRed', 40, 78], ['bed', 104, 78], ['bedRed', 184, 78], ['bed', 248, 78], ['torch', 72, 26], ['torch', 216, 26], ['candelabra', 50, 158], ['wardrobe', 144, 158], ['wardrobe', 236, 158]],
  linen: [['window', 80, 28], ['wardrobe', 30, 54], ['wardrobe', 130, 54], ['washtub', 50, 158], ['sack', 110, 160], ['sack', 130, 162]],
  diner: [['window', 30, 28], ['window', 258, 28], ['banner', 84, 28], ['banner', 204, 28], ['candelabra', 60, 58], ['candelabra', 228, 58], ['tableDining', 144, 64], ['tableDining', 72, 164], ['tableDining', 216, 164], ['chairFront', 144, 162]],
  galley: [['counter', 62, 50], ['stove', 134, 52], ['pans', 166, 25], ['tableDining', 60, 162], ['barrel', 168, 160], ['sack', 146, 162]],
  clinic: [['medCabinet', 40, 52], ['window', 88, 28], ['candelabra', 148, 56], ['screen', 46, 158], ['bench', 122, 160]],
  purser: [['window', 40, 28], ['safe', 84, 50], ['clock', 116, 50], ['shelfLow', 156, 50], ['desk', 64, 162], ['candelabra', 160, 158]],
  mail: [['mailRack', 48, 52], ['mailRack', 112, 52], ['torch', 156, 26], ['safe', 190, 50], ['desk', 64, 162], ['sack', 140, 160], ['sack', 160, 164], ['crate', 196, 160]],
  parcels: [['crate', 34, 54], ['crate', 60, 54], ['torch', 92, 26], ['wardrobe', 126, 54], ['crate', 180, 54], ['crate', 206, 54], ['crate', 48, 160], ['sarcophagus', 128, 164], ['crate', 204, 160]],
  freight: [['barrel', 28, 54], ['barrel', 50, 54], ['hay', 92, 54], ['torch', 132, 26], ['crate', 166, 54], ['crate', 194, 54], ['sack', 30, 160], ['crate', 110, 160], ['barrel', 190, 160]],
  third: [['window', 48, 28], ['window', 128, 28], ['window', 208, 28], ['trainSeat', 48, 62], ['trainSeat', 128, 62], ['trainSeat', 208, 62], ['trainSeat', 48, 162], ['trainSeat', 128, 162], ['trainSeat', 208, 162]],
  tender: [['coal', 50, 56], ['coal', 124, 56], ['lamp', 88, 56], ['coal', 60, 162], ['sack', 130, 160]],
  engine: [['boiler', 96, 64], ['coal', 40, 162], ['crate', 150, 160]],
};

export const TRAIN_SECRETS: Secret[] = [
  { id: 't-drink', room: 'saloon', confession: 'Estava no Vagão-Bar, bebendo a garrafa que não era minha. Tive vergonha de contar.',
    found: 'Uma garrafa vazia enrolada numa toalha, e um copo escondido atrás do balcão. A história se sustenta.', missing: 'As garrafas estão todas no nível da marca a lápis. Ninguém bebeu aqui.' },
  { id: 't-pills', room: 'clinic', confession: 'Estava na Cabine Médica, atrás de um remédio para dormir. Não queria que soubessem que preciso dele.',
    found: 'Um frasco aberto e dois comprimidos no chão. A história se sustenta.', missing: 'O armário está lacrado, com a etiqueta de antes da partida. Ninguém o abriu.' },
  { id: 't-letter', room: 'mail', confession: 'Estava no Vagão-Correio, tentando pegar de volta uma carta que eu não devia ter mandado.',
    found: 'Um malote desamarrado, e uma carta aberta com vapor. A letra é a mesma do remetente. A história se sustenta.', missing: 'Os malotes estão amarrados com o nó do chefe do trem. Ninguém mexeu neles.' },
  { id: 't-coal', room: 'tender', confession: 'Estava no Vagão do Carvão, queimando umas fotografias na boca da fornalha. Assunto meu.',
    found: 'Um canto de fotografia, preto nas bordas, preso entre as pedras de carvão. A história se sustenta.', missing: 'O carvão está úmido de chuva e liso por cima. Ninguém pisou aqui.' },
  { id: 't-jump', room: 'mirador', confession: 'Estava no Vagão-Mirante, criando coragem para pular do trem. Não criei.',
    found: 'O portãozinho da varanda está destrancado, e há uma mala pequena encostada nele. A história se sustenta.', missing: 'O portãozinho está coberto de ferrugem e fechado. Ninguém saiu para a varanda.' },
  { id: 't-hide', room: 'freight', confession: 'Estava no Vagão de Carga, levando comida para alguém que embarcou escondido. Prometi não contar.',
    found: 'Migalhas, uma manta e um copo ainda úmido entre as caixas. A história se sustenta.', missing: 'As caixas não saem do lugar há dias. Não há espaço para ninguém entre elas.' },
  { id: 't-sheet', room: 'linen', confession: 'Estava na Rouparia, trocando um lençol. Derramei uma coisa. Achei que ninguém acreditaria que era chá.',
    found: 'Um lençol molhado no fundo do cesto, com uma mancha que cheira a chá. A história se sustenta.', missing: 'Os lençóis estão empilhados por número. Não falta nenhum.' },
];
