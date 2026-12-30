import Phaser from 'phaser';
import { VIEW, WIDE } from '../design/constants';
import { fadeOutTo } from '../design/effects';
import { SoundPanel } from './SoundPanel';
import { button, heading, label, panel } from './kit';

/** Pausa: voltar, som, ou guardar o lugar e sair. */
export class PausePanel {
  private root: Phaser.GameObjects.Container | null = null;
  private readonly sound: SoundPanel;

  constructor(
    private readonly scene: Phaser.Scene,
    /** Guarda a partida e diz, em uma frase, de onde ela vai continuar. */
    private readonly save: () => string,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void = () => {},
    private readonly onLeave: () => void = () => {},
  ) {
    this.sound = new SoundPanel(scene, claimUI);
  }

  isVisible(): boolean {
    return this.root !== null || this.sound.isVisible();
  }

  toggle(): void {
    if (this.isVisible()) this.close();
    else this.open();
  }

  close(): void {
    if (this.sound.isVisible()) this.sound.close();
    this.root?.destroy(true);
    this.root = null;
  }

  private open(): void {
    const { scene } = this;
    const [w, h] = [360, 288];
    const [x, y] = [VIEW.w / 2 - w / 2, 128];
    const shade = scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0.66).setOrigin(0).setInteractive();
    shade.on('pointerdown', () => this.close());
    const frame = scene.add.rectangle(x, y, w, h, 0, 0).setOrigin(0).setInteractive();
    const row = (i: number, text: string, act: () => void, gold = false) =>
      button(scene, VIEW.w / 2, y + 124 + i * 48, 250, 40, text, act, { size: 17, tone: gold ? 'gold' : 'plain' }).root;
    this.root = scene.add.container(0, 0, [
      shade, frame, panel(scene, x, y, w, h, 1),
      heading(scene, VIEW.w / 2, y + 14, 'Pausa', 28).setOrigin(0.5, 0),
      label(scene, VIEW.w / 2, y + 54, this.save(), { size: 15, color: '#c9b5ac', wrap: w - 48, align: 'center' }).setOrigin(0.5, 0),
      row(0, 'Voltar ao jogo [Esc]', () => this.close(), true),
      row(1, 'Volume do som', () => {
        this.close();
        this.sound.toggle();
      }),
      row(2, 'Salvar e sair', () => {
        this.save();
        this.onLeave();
        fadeOutTo(scene, 'BootScene');
      }),
    ]).setDepth(68);
    this.claimUI([this.root]);
  }
}
