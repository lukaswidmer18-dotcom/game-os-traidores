import type Phaser from 'phaser';
import { SIDE_MAX, VIEW } from './constants';

/**
 * Tela larga. Tudo é composto em 800x560, ao centro; o que sobra dos lados
 * numa janela larga é a margem, e o cenário continua por ela. Assim nada
 * estica nem é cortado, e as contas de posição seguem as mesmas em toda tela.
 */
let margin = 0;
const listeners = new Set<(margin: number, change: number) => void>();

export function sideMargin(): number {
  return margin;
}

/** Margem de cada lado para uma janela deste tamanho. */
export function marginFor(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 0;
  return Math.max(0, Math.min(SIDE_MAX, Math.floor(((VIEW.h * width) / height - VIEW.w) / 2)));
}

export function gameWidth(): number {
  return (VIEW.w + margin * 2) * VIEW.scale;
}

export function measureScreen(): void {
  margin = marginFor(window.innerWidth, window.innerHeight);
}

/** Chama agora e a cada mudança de janela, enquanto a cena viver. */
export function onMargin(scene: Phaser.Scene, fit: (margin: number, change: number) => void): void {
  fit(margin, margin);
  listeners.add(fit);
  scene.events.once('shutdown', () => listeners.delete(fit));
}

/** Prende objetos à borda da tela: -1 à esquerda, 1 à direita. */
export function pin(scene: Phaser.Scene, side: -1 | 1, ...objects: Array<Phaser.GameObjects.GameObject & { x: number }>): void {
  onMargin(scene, (_, change) => {
    for (const object of objects) if (object.active) object.x += side * change;
  });
}

/** Acompanha a janela: ao entrar em tela cheia ou redimensionar, a margem muda na hora. */
export function followWindow(game: Phaser.Game): void {
  const fit = () => {
    const before = margin;
    measureScreen();
    if (margin === before) return;
    // O Phaser só mede a janela no quadro seguinte; aqui a medida precisa ser a de agora
    game.scale.getParentBounds();
    game.scale.setGameSize(gameWidth(), VIEW.h * VIEW.scale);
    listeners.forEach((listener) => listener(margin, margin - before));
  };
  window.addEventListener('resize', fit);
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) toggleFullscreen();
  });
}

export function canFullscreen(): boolean {
  return document.fullscreenEnabled ?? false;
}

export function toggleFullscreen(): void {
  if (!canFullscreen()) return;
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else void document.documentElement.requestFullscreen().catch(() => {});
}
