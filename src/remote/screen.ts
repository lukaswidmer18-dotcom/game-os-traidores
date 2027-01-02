import type Phaser from 'phaser';
import { local } from '../data/local';
import { VIEW } from '../design/constants';
import { NAME, PANEL, Slider, SLIDER, TABLE } from './names';
import type { View, WalkView } from './protocol';
import { listOf, Spot } from './reading';

type Piece = Phaser.GameObjects.GameObject & {
  visible: boolean; alpha: number; depth: number; list?: Piece[]; text?: string; cameraFilter: number;
  getBounds?: () => Phaser.Geom.Rectangle; style?: Phaser.GameObjects.TextStyle;
};

const ids = new WeakMap<Piece, number>();
let hits = new Map<number, Piece>();
let count = 0;

/** A cena por cima de todas, a que recebe os toques agora. */
function front(game: Phaser.Game): Phaser.Scene | null {
  return game.scene.getScenes(true).filter((s) => s.scene.key !== 'TransitionScene' && s.scene.isVisible() && s.input.enabled).pop() ?? null;
}

/** Lê a tela como quem olha: só o que aparece, e só o que está na frente. */
export function readScreen(game: Phaser.Game): Pick<View, 'mode' | 'walk' | 'lines'> {
  const scene = front(game) as (Phaser.Scene & { remoteWalk?: () => WalkView | null; cutscene?: { active: boolean } }) | null;
  hits = new Map();
  if (!scene?.sys.isActive()) return { mode: 'wait', lines: [] };
  const walk = scene.remoteWalk?.();
  if (walk) return { mode: 'walk', walk, lines: [] };

  const [main, ...others] = scene.cameras.cameras;
  let spots: Spot[] = [];
  let table = false;
  const visit = (piece: Piece, alpha: number): void => {
    if (!piece.active || !piece.visible) return;
    const seen = alpha * (piece.alpha ?? 1);
    if (seen < 0.05) return;
    if (piece.getData?.(PANEL)) spots = [];
    if (piece.getData?.(TABLE)) table = true;
    const called = piece.getData?.(NAME) as { name: () => string; more: () => string } | undefined;
    if (piece.list) {
      const from = spots.length;
      piece.list.forEach((child) => visit(child, seen));
      // Um nome dado ao botão inteiro vale para a parte que se toca
      const hit = called && spots.slice(from).find((s) => s.hit)?.hit;
      if (hit) Object.assign(hit, { name: local(called.name()), more: local(called.more()) });
      return;
    }
    if (!piece.getBounds) return;
    const live = piece.input?.enabled && piece.listenerCount('pointerdown') > 0;
    const isText = piece.type === 'Text';
    if (called?.name() === '') return;
    if (!piece.input?.enabled && !isText) return;
    const { x, y, width: w, height: h } = piece.getBounds();
    // Uma sombra do tamanho da tela, que segura os toques, esconde o que veio antes
    if (!isText && w >= VIEW.w && h >= VIEW.h) {
      spots = [];
      return;
    }
    const spot: Spot = { x, y, w, h };
    if (isText) Object.assign(spot, { text: piece.text, title: /IM Fell/.test(String(piece.style?.fontFamily)), color: String(piece.style?.color) });
    if (live) {
      const name = called && local(called.name());
      if (!ids.has(piece)) ids.set(piece, ++count);
      const id = ids.get(piece)!;
      hits.set(id, piece);
      const slider = piece.getData?.(SLIDER) as Slider | undefined;
      spot.hit = { id, name, more: called && local(called.more()), ...(seen < 0.5 && piece.parentContainer ? { off: true } : {}), ...(slider ? { slider: { name: slider.name, v: slider.get() } } : {}) };
    }
    if (isText || live) spots.push(spot);
  };
  // Com duas câmeras, a principal é o mundo; palavras de tela são as que ela ignora
  const onScreen = (piece: Piece) => others.length === 0 || (piece.cameraFilter & main.id) !== 0;
  const list = [...(scene.children.list as unknown as Piece[])].filter(onScreen).sort((a, b) => a.depth - b.depth);
  list.forEach((piece) => visit(piece, 1));
  const film = scene.scene.key === 'CinematicScene' || !!scene.cutscene?.active;
  return { mode: film ? 'film' : 'panel', lines: listOf(spots, table) };
}

/** Toca na peça, se ela ainda estava na última leitura. */
export function tap(id: number): void {
  const piece = hits.get(id);
  if (!piece?.active || !piece.input?.enabled || !piece.scene.input.enabled) return;
  const box = piece.getBounds!();
  const pointer = { x: box.centerX * VIEW.scale, y: box.centerY * VIEW.scale, isDown: false, wasTouch: true };
  piece.emit('pointerdown', pointer);
}

export function slide(id: number, v: number): void {
  const piece = hits.get(id);
  if (!piece?.active) return;
  (piece.getData(SLIDER) as Slider | undefined)?.set(Math.max(0, Math.min(1, v)));
  piece.emit('pointerup');
}
