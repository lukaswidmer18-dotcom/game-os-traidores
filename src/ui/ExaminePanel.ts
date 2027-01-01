import Phaser from 'phaser';
import { TEXTURE_KEYS } from '../assets/runtimeTextures';
import { OBSERVATIONS } from '../data/evidence';
import { portraitKey } from '../assets/portraits';
import { TRAIT_LABEL } from '../data/traits';
import { findKey } from '../assets/findArt';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import type { Clue } from '../data/clues';
import { joinNames, nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { Find, giveOwner, possibleOwners, whoFits } from '../systems/Search';
import { RunState } from '../systems/RunState';
import { button, heading, label, panel } from './kit';

function frame(scene: Phaser.Scene, title: string): Phaser.GameObjects.GameObject[] {
  const shade = scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0.72).setOrigin(0).setInteractive();
  return [shade, panel(scene, 56, 110, VIEW.w - 112, 350, 1), heading(scene, 80, 124, title, 28)];
}

/** O que a lupa achou na cena do crime, e quem da casa combina com isso. */
export function findingCard(scene: Phaser.Scene, run: RunState, find: Find, close: () => void): Phaser.GameObjects.Container {
  const parts = frame(scene, OBSERVATIONS[find.kind].title);
  const image = scene.add.image(168, 232, findKey(scene, find.kind, find.value)).setScale(5);
  const lens = scene.add.circle(168, 232, 62, 0xfff0c8, 0.08).setStrokeStyle(5, 0xa8803c);
  scene.tweens.add({ targets: image, angle: { from: -3, to: 3 }, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  parts.push(scene.add.rectangle(213, 285, 10, 46, 0x6b432e).setAngle(-42), lens, image,
    label(scene, 262, 172, TRAIT_LABEL[find.kind][find.value], { size: 24, color: UI.gold, fontStyle: 'bold' }),
    label(scene, 262, 208, find.text, { size: 18, wrap: 440, lineSpacing: 3 }));
  const people = whoFits(run, find);
  const fits = people.filter((p) => p.fits).map((p) => p.id);
  const unknown = people.filter((p) => p.fits === null).length;
  const sum = fits.length > 0 ? `${fits.length === 1 ? 'Combina' : 'Combinam'}: ${joinNames(fits)}.` : 'Ninguém que você conhece combina.';
  parts.push(label(scene, VIEW.w / 2, 310, unknown > 0 ? `${sum} Falta conversar com ${unknown === 1 ? 'uma pessoa' : `${unknown} pessoas`}.` : sum, { size: 17, fontStyle: 'bold', wrap: 660, align: 'center' }).setOrigin(0.5, 0));
  people.forEach(({ id, fits: yes }, i) => {
    const x = VIEW.w / 2 + (i - (people.length - 1) / 2) * 78;
    parts.push(scene.add.rectangle(x, 364, 54, 54, 0x160e1c).setStrokeStyle(yes ? 2 : 1, yes ? 0xffdf9a : UI.brass, yes ? 1 : 0.35),
      scene.add.image(x, 364, portraitKey(id)).setDisplaySize(40, 50).setAlpha(yes ? 1 : yes === null ? 0.5 : 0.22),
      label(scene, x, 393, yes === null ? `${nameOf(id)}?` : nameOf(id), { size: 14, color: yes ? UI.text : UI.dim, fontStyle: yes ? 'bold' : 'normal' }).setOrigin(0.5, 0));
  });
  parts.push(button(scene, VIEW.w / 2, 434, 180, 30, 'Continuar [E]', close, { size: 15, tone: 'gold' }).root);
  return scene.add.container(0, 0, parts);
}

/** Um objeto perdido, na mão: o jogador diz de quem é. */
export class ExaminePanel {
  private root: Phaser.GameObjects.Container | null = null;
  private picks: Array<() => void> = [];
  private readonly onKey = (e: KeyboardEvent) => this.picks[Number(e.key) - 1]?.();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly run: RunState,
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

  /** Um objeto perdido: o jogador decide de quem é, ou deixa para depois. */
  askOwner(clue: Clue, done: (note: string) => void): void {
    this.close();
    this.scene.input.keyboard!.on('keydown', this.onKey);
    const { scene, run } = this;
    const owners = possibleOwners(run, clue);
    const choose = (id: string | null) => {
      const note = giveOwner(run, clue, id);
      audio.blip();
      this.close();
      done(note);
    };
    this.picks = owners.map((id) => () => choose(id));
    const image = scene.add.image(150, 226, TEXTURE_KEYS.trinket).setScale(6);
    scene.tweens.add({ targets: image, angle: { from: -5, to: 5 }, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const parts = frame(scene, 'Um objeto perdido');
    parts.push(image, label(scene, 220, 172, clue.description, { size: 20, wrap: 490, lineSpacing: 4 }),
      label(scene, 220, 240, `Estava ${inRoom(clue.room)}, ${clue.night === 0 ? 'desde a véspera' : `desde a noite ${clue.night}`}. De quem é?`, { size: 16, color: UI.gold, fontStyle: 'bold' }));
    owners.forEach((id, i) => parts.push(button(scene, 160 + (i % 4) * 160, 300 + Math.floor(i / 4) * 42, 150, 34, `${i + 1}  ${nameOf(id)}`, () => this.picks[i]?.(), { size: 16 }).root));
    parts.push(button(scene, VIEW.w / 2, 422, 220, 32, 'Guardar sem decidir', () => choose(null), { size: 15 }).root);
    this.show(parts);
  }

  private show(parts: Phaser.GameObjects.GameObject[]): void {
    this.root?.destroy(true);
    this.root = this.scene.add.container(0, 0, parts).setDepth(25);
    this.claimUI([this.root]);
  }
}
