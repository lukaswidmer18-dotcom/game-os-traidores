import type Phaser from 'phaser';

/**
 * O celular lê a tela da TV: textos e botões. O que só tem desenho diz aqui o
 * próprio nome. Nome vazio tira a peça da lista, para quando ela não responde.
 */
type Piece = Phaser.GameObjects.GameObject;
export interface Slider { name: string; get: () => number; set: (v: number) => void }
export const NAME = 'cel-nome';
export const SLIDER = 'cel-barra';
export const PANEL = 'cel-painel';
export const TABLE = 'cel-tabela';

export function say<T extends Piece>(piece: T, name: () => string, more: () => string = () => ''): T {
  piece.setData(NAME, { name, more });
  return piece;
}

export function asSlider(piece: Piece, name: string, get: () => number, set: (v: number) => void): void {
  piece.setData(SLIDER, { name, get, set } satisfies Slider);
}

/** Uma caixa que fala sozinha: enquanto aberta, o celular ignora o que está atrás. */
export const asPanel = (piece: Piece): void => void piece.setData(PANEL, true);
/** Enfeite: o celular não repete. */
export const asDecor = <T extends Piece>(piece: T): T => piece.setData(NAME, { name: () => '', more: () => '' });
/** Textos na mesma altura formam uma linha só. */
export const asTable = (piece: Piece): void => void piece.setData(TABLE, true);
