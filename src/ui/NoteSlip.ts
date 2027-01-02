import { pin } from '../design/screen';
import Phaser from 'phaser';
import { audio } from '../systems/AudioSystem';
import { Note } from '../systems/Guide';
import { label } from './kit';

/** Um bilhete preso na tela, no mesmo papel da carta. Não bloqueia nada. */
export class NoteSlip {
  private root: Phaser.GameObjects.Container | null = null;
  private shown = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly place: { x: number; y: number; w: number; depth: number; side?: -1 | 1 },
    private readonly dismiss?: () => void,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void = () => {},
  ) {}

  /** O bilhete de agora, para o celular. */
  get text(): string {
    return this.shown.split('|').slice(1).join(' ');
  }

  show(note: Note | null): void {
    const key = note ? `${note.id}|${note.text}|${note.how}` : '';
    if (key === this.shown) return;
    this.shown = key;
    const old = this.root;
    this.root = null;
    if (old) {
      this.scene.tweens.killTweensOf(old);
      this.scene.tweens.add({ targets: old, x: old.x - 30, alpha: 0, angle: -5, duration: 220, ease: 'Quad.easeIn', onComplete: () => old.destroy(true) });
    }
    if (!note) return;

    const { scene, place } = this;
    const { x, y, w, depth } = place;
    const text = label(scene, 14, 12, note.text, { size: 15, color: '#33201a', fontStyle: 'italic', wrap: w - 28, lineSpacing: 0 });
    const how = label(scene, 14, 18 + text.height, note.how, { size: 14, color: '#8f1f22', fontStyle: 'bold', wrap: w - 28, lineSpacing: 0 });
    const h = how.y + how.height + (this.dismiss ? 24 : 11);
    const paper = scene.add.graphics();
    paper.fillStyle(0x05020a, 0.4).fillRect(4, 5, w, h);
    paper.fillStyle(0xdcc9a0, 1).fillRect(0, 0, w, h);
    paper.fillStyle(0xeadbb4, 0.55).fillRect(0, 0, w, h * 0.45);
    paper.lineStyle(1, 0x8a7257, 0.9).strokeRect(0.5, 0.5, w - 1, h - 1);
    paper.lineStyle(1, 0x8a7257, 0.35).lineBetween(w / 2, 0, w / 2, h);
    // Alfinete
    paper.fillStyle(0x05020a, 0.35).fillCircle(w / 2 + 2, 5, 4).fillStyle(0xa02222, 1).fillCircle(w / 2, 3, 4).fillStyle(0xffb3a8, 1).fillCircle(w / 2 - 1.3, 1.7, 1.3);
    const parts: Phaser.GameObjects.GameObject[] = [paper, text, how];
    if (this.dismiss) {
      const close = label(scene, w - 12, h - 6, 'Dispensar bilhetes', { size: 13, color: '#6a5238' }).setOrigin(1, 1).setPadding(14, 8, 2, 4).setInteractive({ useHandCursor: true });
      close.on('pointerover', () => close.setColor('#33201a'));
      close.on('pointerout', () => close.setColor('#6a5238'));
      close.on('pointerdown', () => this.dismiss!());
      parts.push(close);
    }
    this.root = scene.add.container(x, y - 24, parts).setDepth(depth).setAlpha(0).setAngle(2);
    if (place.side) pin(scene, place.side, this.root);
    this.claimUI([this.root]);
    scene.tweens.add({ targets: this.root, y, alpha: 1, angle: -0.8, duration: 380, delay: old ? 200 : 0, ease: 'Back.easeOut' });
    audio.page();
  }
}
