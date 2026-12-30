import Phaser from 'phaser';
import { GREETINGS } from '../data/dialogues';
import { g, nameOf, NPCData } from '../data/npcs';
import { bondLabel, GRIEF, TIE_GREETING, tieLabel } from '../data/relations';
import { TRAIT_KINDS, TRAIT_LABEL } from '../data/traits';
import { UI, VIEW } from '../design/constants';
import { CHAPTERS } from '../data/campaign';
import { Answer, QuestionId } from '../systems/InterrogationSystem';
import { RunState } from '../systems/RunState';
import { LivePortrait } from './LivePortrait';
import { Button, button, heading, label, panel, Typewriter } from './kit';

const TOP = 268;
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN'];

export interface InterrogationCallbacks {
  ask(npc: NPCData, question: QuestionId): Answer;
  isAsked(npcId: string, question: QuestionId): boolean;
  onClose(): void;
}

/** Conversa em estilo visual novel: o cômodo continua visível acima da fala. */
export class InterrogationPanel {
  private root: Phaser.GameObjects.Container | null = null;
  private shade: Phaser.GameObjects.Rectangle | null = null;
  private portrait!: LivePortrait;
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
    this.portrait = new LivePortrait(scene, 98, TOP + 34, npc.id, 5);
    const name = heading(scene, 178, TOP + 10, npc.name, 27);
    this.mood = label(scene, VIEW.w - 32, TOP + 18, '', { size: 14, color: UI.dim }).setOrigin(1, 0);
    const traits = label(scene, 98, TOP + 120,
      TRAIT_KINDS.map((k) => TRAIT_LABEL[k][this.run.traits[npc.id][k]]).join('\n'),
      { size: 14, color: '#d9c7b4', align: 'center', lineSpacing: 1 }).setOrigin(0.5, 0);
    const about = label(scene, 98, TOP + 206, this.aboutLine(npc), { size: 13, color: this.run.tie.npcId === npc.id ? UI.gold : UI.dim, wrap: 140, align: 'center' }).setOrigin(0.5, 0);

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
      ['motive', `6  O que liga você a Velhart?`],
    ];
    if (this.run.tie.npcId === npc.id) labels.push(['us', '7  Falar sobre nós']);
    const parts: Phaser.GameObjects.GameObject[] = [frame, plate, this.portrait, name, this.mood, traits, about, this.body, this.note];
    labels.forEach(([id, text], i) => {
      const x = 180 + (i % 2) * 290 + 140;
      const y = TOP + 170 + Math.floor(i / 2) * 31;
      const b = button(scene, x, y, 280, 27, text, () => this.ask(id), { size: 15, align: 'left', tone: id === 'confront' ? 'red' : 'plain' });
      this.buttons.set(id, b);
      parts.push(b.root);
      this.bind(KEYS[i], () => this.ask(id));
    });
    parts.push(button(scene, 180 + 290 + 140, TOP + 170 + 93, 280, 27, 'E  Encerrar conversa', () => this.close(), { size: 15, align: 'left' }).root);

    this.root = scene.add.container(0, 70, parts).setDepth(21).setAlpha(0);
    scene.tweens.add({ targets: this.root, y: 0, alpha: 1, duration: 320, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: [plate, this.portrait], x: { from: -40, to: 98 }, duration: 420, ease: 'Cubic.easeOut' });
    this.claimUI([this.shade, this.root]);
    this.refresh();
    this.speak(`"${this.greeting(npc)}"`);
  }

  private aboutLine(npc: NPCData): string {
    const { run } = this;
    if (run.tie.npcId === npc.id) return tieLabel(run.tie.kind, npc);
    if (run.notebook.bonds.includes(npc.id)) return bondLabel(run.relationOf(npc.id)!, npc.id);
    return `${npc.personality.split('.')[0]}.`;
  }

  /** Saudação do dia, ou o luto, se quem morreu esta noite era alguém próximo. */
  private greeting(npc: NPCData): string {
    const { run } = this;
    const relation = run.relationOf(npc.id);
    const other = relation && (relation.a === npc.id ? relation.b : relation.a);
    if (relation && other && run.lastNight.victimId === other) {
      run.notebook.learnBond(relation.a, relation.b);
      this.portrait.setMood('sad');
      return GRIEF[relation.bond].replace('{nome}', nameOf(other));
    }
    if (run.isTaken(npc.id)) return '... A noite está agradável.';
    if (run.tie.npcId === npc.id && run.day === 1) return run.chapter === null ? TIE_GREETING[run.tie.kind] : CHAPTERS[run.chapter].greeting;
    return GREETINGS[npc.id][run.day - 1];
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
    if (this.root) this.scene.tweens.killTweensOf(this.root.list);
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
    this.portrait.setMood(answer.mood ?? 'neutral');
    this.speak(answer.text, () => {
      this.note.setText(answer.note ?? '').setAlpha(0);
      this.scene.tweens.add({ targets: this.note, alpha: 1, x: { from: 172, to: 180 }, duration: 260, ease: 'Quad.easeOut' });
    });
    this.refresh();
  }

  private speak(text: string, then?: () => void): void {
    const { portrait } = this;
    portrait.setTalking(true);
    this.typewriter.play(text, this.npc!.voice, () => {
      if (!portrait.active) return;
      portrait.setTalking(false);
      then?.();
    });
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
    if (this.run.isTaken(npc.id)) {
      this.mood.setText(g(npc, 'Tomado pela casa', 'Tomada pela casa'));
      this.portrait.setTint(0x8490b4);
      return;
    }
    const partner = this.run.isPlayerTraitor() && npc.role === 'traitor';
    this.mood.setText(partner ? `Cúmplice de ${nameOf('player').toLowerCase()}` : `${feeling}, ${g(npc, group, group.replace('visto', 'vista'))}`);
  }
}
