import Phaser from 'phaser';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { Choice, Happening, Outcome } from '../systems/Happenings';
import { button, heading, label, panel } from './kit';
import { LivePortrait } from './LivePortrait';

/** O dia para e pede uma decisão. Não se fecha sem escolher. */
export class HappeningPanel {
  private root: Phaser.GameObjects.Container | null = null;
  private picks: Array<() => void> = [];
  private openedAt = 0;
  private readonly onKey = (e: KeyboardEvent) => {
    if (this.scene.time.now - this.openedAt < 500) return;
    if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
      if (this.picks.length === 1) this.picks[0]();
    } else this.picks[Number(e.key) - 1]?.();
  };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly choose: (choice: Choice) => Outcome,
    private readonly done: () => void,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void,
  ) {}

  isVisible(): boolean {
    return this.root !== null;
  }

  open(happening: Happening): void {
    this.scene.input.keyboard!.on('keydown', this.onKey);
    const { choices } = happening;
    this.picks = choices.map((choice) => () => {
      audio.click();
      this.answer(happening, this.choose(choice));
    });
    this.show(happening, happening.text, choices.map((c, i) => `${i + 1}  ${c.label}${c.cost ? '  (1 ação)' : ''}`));
  }

  private answer(happening: Happening, outcome: Outcome): void {
    this.picks = [() => this.close()];
    this.show(happening, outcome.text, ['Continuar [E]'], outcome.note);
  }

  private close(): void {
    this.root?.destroy(true);
    this.root = null;
    this.picks = [];
    this.scene.input.keyboard!.off('keydown', this.onKey);
    this.done();
  }

  private show(happening: Happening, text: string, options: string[], note?: string): void {
    const { scene } = this;
    this.root?.destroy(true);
    this.openedAt = scene.time.now;
    const [x, y, w, h] = [80, 96, VIEW.w - 160, 368];
    const shade = scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0.74).setOrigin(0).setInteractive();
    const parts: Phaser.GameObjects.GameObject[] = [shade, panel(scene, x, y, w, h, 1), heading(scene, x + 28, y + 16, happening.title, 32)];
    const faces = happening.who.map((id, i) => {
      const at = { x: x + w - 62 - (happening.who.length - 1 - i) * 74, y: y + 66 };
      parts.push(scene.add.rectangle(at.x, at.y, 64, 78, 0x0f0914).setStrokeStyle(1.5, UI.brass, 0.9));
      return new LivePortrait(scene, at.x, at.y, id, 2.5);
    });
    parts.push(...faces);
    const body = label(scene, x + 28, y + (faces.length > 0 ? 118 : 78), text, { size: 19, wrap: w - 56, lineSpacing: 4 });
    parts.push(body);
    if (note) parts.push(label(scene, x + 28, body.y + body.height + 12, note, { size: 16, color: UI.gold, fontStyle: 'bold', wrap: w - 56 }));
    const top = y + h - 30 - (options.length - 1) * 42;
    options.forEach((option, i) => {
      const single = options.length === 1;
      parts.push(button(scene, single ? x + w - 124 : VIEW.w / 2, top + i * 42, single ? 196 : w - 56, 36, option, () => this.picks[i]?.(), { size: 17, align: single ? 'center' : 'left', tone: single ? 'gold' : 'plain' }).root);
    });
    this.root = scene.add.container(0, 0, parts).setDepth(26);
    this.root.setAlpha(0);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 220 });
    this.claimUI([this.root]);
  }
}
