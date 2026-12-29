import Phaser from 'phaser';
import { portraitKey } from '../assets/portraits';
import { GREETINGS } from '../data/dialogues';
import { g, nameOf, NPCData } from '../data/npcs';
import { TRAIT_KINDS, TRAIT_LABEL } from '../data/traits';
import { UI, VIEW } from '../design/constants';
import { Answer, QuestionId } from '../systems/InterrogationSystem';
import { RunState } from '../systems/RunState';
import { Button, button, heading, label, panel, Typewriter } from './kit';

const TOP = 268;
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];

export interface InterrogationCallbacks {
  ask(npc: NPCData, question: QuestionId): Answer;
  isAsked(npcId: string, question: QuestionId): boolean;
  onClose(): void;
}

/** Conversa em estilo visual novel: o cômodo continua visível acima da fala. */
export class InterrogationPanel {
  private root: Phaser.GameObjects.Container | null = null;
  private shade: Phaser.GameObjects.Rectangle | null = null;
  private npc: NPCData | null = null;
  private body!: Phaser.GameObjects.Text;
  private note!: Phaser.GameObjects.Text;
  private mood!: Phaser.GameObjects.Text;
  private typewriter!: Typewriter;
  private readonly buttons = new Map<QuestionId, Button>();
  private readonly handlers = new Map<string, () => void>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly run: RunState,
    private readonly callbacks: InterrogationCallbacks,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void,
  ) {}

  isVisible(): boolean {
    return this.root !== null;
  }

  open(npc: NPCData): void {
    this.destroy();
    this.npc = npc;
    this.run.notebook.meet(npc.id);
    const { scene } = this;

    this.shade = scene.add.rectangle(0, 0, VIEW.w, VIEW.h, 0x05020a, 0.35).setOrigin(0).setDepth(20).setInteractive();
    this.shade.on('pointerdown', () => this.typewriter.skip());

    const frame = panel(scene, 14, TOP, VIEW.w - 28, VIEW.h - TOP - 12, 1);
    const plate = scene.add.rectangle(98, TOP + 34, 124, 154, 0x0c0712).setStrokeStyle(2, UI.brass);
    const portrait = scene.add.image(98, TOP + 34, portraitKey(npc.id)).setScale(5);
    const name = heading(scene, 178, TOP + 10, npc.name, 27);
    this.mood = label(scene, VIEW.w - 32, TOP + 18, '', { size: 14, color: UI.dim }).setOrigin(1, 0);
    const traits = label(scene, 98, TOP + 120,
      TRAIT_KINDS.map((k) => TRAIT_LABEL[k][this.run.traits[npc.id][k]]).join('\n'),
      { size: 14, color: '#d9c7b4', align: 'center', lineSpacing: 1 }).setOrigin(0.5, 0);
    const about = label(scene, 98, TOP + 206, npc.personality.split('.')[0] + '.', { size: 13, color: UI.dim, wrap: 140, align: 'center' }).setOrigin(0.5, 0);

    this.body = label(scene, 180, TOP + 48, '', { size: 18, wrap: 572, lineSpacing: 2 });
    this.note = label(scene, 180, TOP + 124, '', { size: 15, color: UI.gold, fontStyle: 'bold', wrap: 572 });
    this.typewriter = new Typewriter(scene, this.body);

    const night = this.run.lastNight.night === 0 ? 'na véspera' : 'na noite passada';
    const labels: Array<[QuestionId, string]> = [
      ['alibi', `1  Onde você estava ${night}?`],
      ['sighting', '2  Viu ou ouviu alguém?'],
      ['opinion', '3  De quem você desconfia?'],
      ['confront', '4  Confrontar contradição'],
      ['alliance', '5  Propor aliança'],
    ];
    const parts: Phaser.GameObjects.GameObject[] = [frame, plate, portrait, name, this.mood, traits, about, this.body, this.note];
    labels.forEach(([id, text], i) => {
      const x = 180 + (i % 2) * 290 + 140;
      const y = TOP + 176 + Math.floor(i / 2) * 37;
      const b = button(scene, x, y, 280, 31, text, () => this.ask(id), { size: 15, align: 'left', tone: id === 'confront' ? 'red' : 'plain' });
      this.buttons.set(id, b);
      parts.push(b.root);
      this.bind(KEYS[i], () => this.ask(id));
    });
    parts.push(button(scene, 180 + 290 + 140, TOP + 176 + 74, 280, 31, 'E  Encerrar conversa', () => this.close(), { size: 15, align: 'left' }).root);

    this.root = scene.add.container(0, 24, parts).setDepth(21).setAlpha(0);
    scene.tweens.add({ targets: this.root, y: 0, alpha: 1, duration: 200, ease: 'Quad.easeOut' });
    this.claimUI([this.shade, this.root]);
    this.refresh();
    this.typewriter.play(`"${GREETINGS[npc.id][this.run.day - 1]}"`, npc.voice);
  }

  close(): void {
    if (!this.isVisible()) return;
    this.destroy();
    this.callbacks.onClose();
  }

  private destroy(): void {
    this.typewriter?.stop();
    for (const [key, handler] of this.handlers) this.scene.input.keyboard!.off(`keydown-${key}`, handler);
    this.handlers.clear();
    this.buttons.clear();
    this.root?.destroy(true);
    this.shade?.destroy();
    this.root = this.shade = null;
    this.npc = null;
  }

  private bind(key: string, handler: () => void): void {
    this.handlers.set(key, handler);
    this.scene.input.keyboard!.on(`keydown-${key}`, handler);
  }

  private ask(question: QuestionId): void {
    if (!this.npc || !this.available(question)) return;
    const answer = this.callbacks.ask(this.npc, question);
    this.note.setText('');
    this.typewriter.play(answer.text, this.npc.voice, () => this.note?.active && this.note.setText(answer.note ?? ''));
    this.refresh();
  }

  private available(question: QuestionId): boolean {
    const npc = this.npc!;
    if (question === 'confront') return this.run.notebook.confrontable(npc.id) !== undefined;
    return !this.callbacks.isAsked(npc.id, question);
  }

  private refresh(): void {
    const npc = this.npc!;
    for (const [id, b] of this.buttons) b.setEnabled(this.available(id));
    const trust = this.run.trustSystem.getTrust(npc.id);
    const suspicion = this.run.trustSystem.getSuspicion(npc.id);
    const feeling = trust >= 60 ? 'Confia em você' : trust >= 24 ? 'Ainda avalia você' : 'Não confia em você';
    const group = suspicion >= 50 ? 'malvisto pelo grupo' : suspicion >= 28 ? 'sob observação' : 'bem-visto pelo grupo';
    const partner = this.run.isPlayerTraitor() && npc.role === 'traitor';
    this.mood.setText(partner ? `Cúmplice de ${nameOf('player').toLowerCase()}` : `${feeling}, ${g(npc, group, group.replace('visto', 'vista'))}`);
  }
}
