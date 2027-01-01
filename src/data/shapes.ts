import { TRAIN_SHAPES } from './train/cast';
/** O contorno da cabeça contra a luz. Vem do penteado do retrato e não muda com o caso. */
export type Shape = 'bun' | 'full' | 'close' | 'veiled';

/** Quem cobriu a cabeça não entra aqui: um pano serve para qualquer pessoa. */
export const SHAPE_BY_NPC: Record<string, Shape> = {
  helena: 'bun', rosa: 'bun', marina: 'full', cassia: 'full', amalia: 'full', vicente: 'full', zilda: 'full',
  bento: 'close', davi: 'close', otto: 'close', tulio: 'close', inacio: 'close',
  ...TRAIN_SHAPES,
};
