import Phaser from 'phaser';
import { TEXTURE_KEYS } from '../assets/runtimeTextures';
import { OBSERVATIONS } from '../data/evidence';
import { TRAIT_LABEL, TRAIT_VALUES } from '../data/traits';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { conclude, Find, sceneFinds } from '../systems/Search';
import { RunState } from '../systems/RunState';
import { button, heading, label, panel } from './kit';

/** A cena do crime com a lupa: escolhe-se uma coisa para olhar, e a conclusão é do jogador. */
export class ExaminePanel {
  private root: Phaser.GameObjects.Container | null = null;
  private picks: Array<() => void> = [];
  private readonly onKey = (e: KeyboardEvent) => this.picks[Number(e.key) - 1]?.();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly run: RunState,
    /** Devolve falso se não há mais tempo no dia. */
    private readonly spend: () => boolean,
    private readonly done: (note: string) => void,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void,
  ) {}

  isVisible(): boolean {
    return this.root !== null;
  }

  close(): void {
    this.root?.destroy(true);
    this.root = null;
    this.picks = [];
    this.scene.input.keyboard!.off('keydown', this.onKey);
  }

  open(place: string): void {
    this.close();
    this.scene.input.keyboard!.on('keydown', this.onKey);
    audio.page();
    const parts = this.frame('A cena, de perto', `${place}. Só dá tempo de olhar uma coisa com calma. Gasta uma ação.`);
    const finds = sceneFinds(this.run);
    this.picks = finds.map((find) => () => this.look(find));
    finds.forEach((find, i) => {
      const x = 180 + i * 220;
      const card = this.scene.add.rectangle(x, 290, 200, 190, UI.button).setStrokeStyle(1.5, UI.brass, 0.9).setInteractive({ useHandCursor: true });
      card.on('pointerover', () => card.setFillStyle(UI.buttonHover));
      card.on('pointerout', () => card.setFillStyle(UI.button));
      card.on('pointerdown', () => this.picks[i]?.());
      parts.push(card, this.icon(x, 260, find.kind, 4),
        label(this.scene, x, 330, `${i + 1}  ${OBSERVATIONS[find.kind].title}`, { size: 17, fontStyle: 'bold', wrap: 180, align: 'center' }).setOrigin(0.5, 0));
    });
    parts.push(button(this.scene, VIEW.w / 2, 426, 180, 32, 'Deixar para depois', () => this.close(), { size: 15 }).root);
    this.show(parts);
  }

  private look(find: Find): void {
    if (!this.spend()) {
      this.close();
      return;
    }
    audio.blip();
    const { title, question } = OBSERVATIONS[find.kind];
    const parts = this.frame(title, '');
    const { scene } = this;
    const image = this.icon(180, 270, find.kind, 7);
    const lens = scene.add.circle(180, 270, 78, 0xfff0c8, 0.08).setStrokeStyle(6, 0xa8803c);
    scene.tweens.add({ targets: image, angle: { from: -4, to: 4 }, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    parts.push(scene.add.rectangle(236, 336, 12, 64, 0x6b432e).setAngle(-42), lens, image,
      label(scene, 300, 196, find.text, { size: 20, wrap: 400, lineSpacing: 4 }), label(scene, 300, 300, question, { size: 17, color: UI.gold, fontStyle: 'bold' }));
    const values = TRAIT_VALUES[find.kind];
    this.picks = values.map((value) => () => {
      const note = conclude(this.run, find.kind, value);
      audio.chime();
      this.close();
      this.done(note);
    });
    values.forEach((value, i) => parts.push(button(scene, 440, 340 + i * 34, 280, 29, `${i + 1}  ${TRAIT_LABEL[find.kind][value]}`, () => this.picks[i]?.(), { size: 16, align: 'left' }).root));
    this.show(parts);
  }

  /** O desenho não entrega a resposta: o fio de cabelo aparece só em silhueta. */
  private icon(x: number, y: number, kind: Find['kind'], scale: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, kind === 'hand' ? TEXTURE_KEYS.paper : TEXTURE_KEYS[kind]).setScale(scale);
    return kind === 'hair' ? image.setTintFill(0x8d8090) : image;
  }

  private frame(title: string, sub: string): Phaser.GameObjects.GameObject[] {
    const { scene } = this;
    const shade = scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0.72).setOrigin(0).setInteractive();
    return [shade, panel(scene, 56, 110, VIEW.w - 112, 350, 1), heading(scene, 80, 124, title, 28), label(scene, 80, 164, sub, { size: 16, color: UI.dim })];
  }

  private show(parts: Phaser.GameObjects.GameObject[]): void {
    this.root?.destroy(true);
    this.root = this.scene.add.container(0, 0, parts).setDepth(25);
    this.claimUI([this.root]);
  }
}
