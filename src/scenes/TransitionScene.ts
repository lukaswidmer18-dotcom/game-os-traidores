import Phaser from 'phaser';
import { VIEW } from '../design/constants';
import { useLogicalView } from '../ui/kit';

const FULL = Math.hypot(VIEW.w, VIEW.h) / 2 + 10;

/** Íris preta por cima de tudo: fecha, troca a cena, abre. Fica sempre ativa. */
export class TransitionScene extends Phaser.Scene {
  private iris!: Phaser.GameObjects.Graphics;
  private hole = { r: 0 };
  private running = false;

  constructor() {
    super({ key: 'TransitionScene', active: true });
  }

  create(): void {
    useLogicalView(this.cameras.main);
    this.iris = this.add.graphics();
    this.open();
  }

  swap(change: () => void): void {
    if (this.running) return;
    this.running = true;
    this.tweens.killTweensOf(this.hole);
    this.tweens.add({
      targets: this.hole, r: 0, duration: 380, ease: 'Cubic.easeIn', onUpdate: () => this.draw(),
      onComplete: () => {
        this.draw();
        change();
        this.time.delayedCall(140, () => this.open());
      },
    });
  }

  private open(): void {
    this.running = false;
    this.tweens.add({ targets: this.hole, r: FULL, duration: 560, ease: 'Cubic.easeOut', onUpdate: () => this.draw(), onComplete: () => this.iris.clear() });
  }

  private draw(): void {
    const { r } = this.hole;
    const thick = FULL * 2;
    this.iris.clear();
    if (r <= 1) {
      this.iris.fillStyle(0x05020a, 1).fillRect(0, 0, VIEW.w, VIEW.h);
      return;
    }
    this.iris.lineStyle(thick, 0x05020a, 1).strokeCircle(VIEW.w / 2, VIEW.h / 2, r + thick / 2);
    this.iris.lineStyle(2, 0xa8803c, 0.7).strokeCircle(VIEW.w / 2, VIEW.h / 2, r);
  }
}
