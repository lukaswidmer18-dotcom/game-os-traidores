import Phaser from 'phaser';
import { g, nameOf, NPCData } from '../data/npcs';
import { bondLabel, GRIEF, TIE_GREETING, tieLabel } from '../data/relations';
import { TRAIT_KINDS, TRAIT_LABEL } from '../data/traits';
import { UI, VIEW, WIDE } from '../design/constants';
import { chapterOf, sagaBy } from '../data/sagas';
import { REPLIES, Reply } from '../data/confidences';
import { greet, Answer, pendingConfidence, QuestionId } from '../systems/InterrogationSystem';
import { AMENDS } from '../data/memories';
import { Amends, makeAmends, memoryGreeting, owesTalk } from '../systems/Memory';
import { repliesTo, ReplyId, Visit } from '../systems/Visits';
import { RunState } from '../systems/RunState';
import { LivePortrait } from './LivePortrait';
import { Button, button, heading, label, panel, Typewriter } from './kit';

const TOP = 268;
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN'];

export interface InterrogationCallbacks {
  ask(npc: NPCData, question: QuestionId): Answer;
  /** Quem veio procurar o jogador: ouvir, e depois responder. */
  hearVisit(visit: Visit): Answer;
  replyToVisit(visit: Visit, reply: ReplyId): Answer;
  /** Resposta à pergunta do ex. */
  reply(npc: NPCData, reply: Reply): Answer;
  canAct(): boolean;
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
  /** Botões das perguntas, escondidos enquanto o ex espera resposta. */
  private menu: Phaser.GameObjects.Container[] = [];
  private choices: Phaser.GameObjects.Container[] = [];
  private readonly metToday = new Set<string>();
  private picks: Array<() => void> = [];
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

  open(npc: NPCData, visit?: Visit): void {
    this.destroy();
    this.npc = npc;
    this.run.notebook.meet(npc.id);
    const { scene } = this;

    this.shade = scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0.35).setOrigin(0).setDepth(20).setInteractive();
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
    if (this.run.tie.npcId === npc.id) labels.push(['us', this.usLabel()]);
    const parts: Phaser.GameObjects.GameObject[] = [frame, plate, this.portrait, name, this.mood, traits, about, this.body, this.note];
    labels.forEach(([id, text], i) => {
      const x = 180 + (i % 2) * 290 + 140;
      const y = TOP + 170 + Math.floor(i / 2) * 31;
      const b = button(scene, x, y, 280, 27, id === 'us' && pendingConfidence(this.run, npc.id) ? `7  ${npc.name} quer falar com você` : text, () => this.ask(id), {
        size: 15, align: 'left', tone: id === 'confront' ? 'red' : id === 'us' && pendingConfidence(this.run, npc.id) ? 'gold' : 'plain',
      });
      this.buttons.set(id, b);
      parts.push(b.root);
      this.bind(KEYS[i], () => (this.choices.length > 0 ? this.pick(i) : this.ask(id)));
    });
    const leave = button(scene, 180 + 290 + 140, TOP + 170 + 93, 280, 27, 'E  Encerrar conversa', () => this.close(), { size: 15, align: 'left' }).root;
    parts.push(leave);
    this.menu = [...[...this.buttons.values()].map((b) => b.root), leave];

    this.root = scene.add.container(0, 70, parts).setDepth(21).setAlpha(0);
    scene.tweens.add({ targets: this.root, y: 0, alpha: 1, duration: 320, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: [plate, this.portrait], x: { from: -40, to: 98 }, duration: 420, ease: 'Cubic.easeOut' });
    this.claimUI([this.shade, this.root]);
    this.refresh();
    if (visit) this.hearVisit(visit);
    else if (owesTalk(this.run, npc.id) && !this.run.isTaken(npc.id)) this.settleScore(npc);
    else this.speak(`"${this.greeting(npc)}"`);
  }

  private usLabel(): string {
    return this.run.tie.kind === 'sibling' ? '7  Falar sobre a foto' : '7  Falar sobre nós';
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
    if (run.tie.npcId === npc.id && run.day === 1) {
      if (run.chapter === null) return TIE_GREETING[run.tie.kind];
      const echo = run.story?.echo;
      return (echo && sagaBy(run.story?.saga).echoes[run.chapter][echo]) || chapterOf(run)!.greeting;
    }
    const met = this.metToday.has(`${run.day}:${npc.id}`);
    this.metToday.add(`${run.day}:${npc.id}`);
    return (met ? null : memoryGreeting(run, npc.id)) ?? greet(run, npc, met);
  }

  /** Há uma pergunta à espera de resposta: a conversa não pode ser guardada pela metade. */
  isAwaiting(): boolean {
    return this.isVisible() && this.choices.length > 0;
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
    this.menu = [];
    this.choices = [];
    this.picks = [];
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

  /** O ex pergunta, e as perguntas do jogador dão lugar a três respostas. */
  private hearEx(): void {
    const npc = this.npc!;
    const talk = pendingConfidence(this.run, npc.id)!;
    this.note.setText('');
    this.portrait.setMood('sad');
    this.offer(REPLIES.map((reply) => ({
      label: talk.options[reply],
      pick: () => {
        this.buttons.get('us')?.setText(this.usLabel());
        this.show(this.callbacks.reply(npc, reply));
      },
    })));
    this.speak(`"${talk.question}"`);
  }

  /** A pessoa veio até você: primeiro ela fala, depois você decide como reagir. */
  private hearVisit(visit: Visit): void {
    const respond = (retold: boolean) => this.offer(repliesTo(this.run, visit, retold).map(({ id, label: text }) => ({
      label: text,
      pick: () => {
        const answer = this.callbacks.replyToVisit(visit, id);
        if (id === 'press') respond(true);
        this.show(answer);
      },
    })));
    respond(false);
    this.show(this.callbacks.hearVisit(visit));
  }

  /** A pessoa guarda mágoa: antes das perguntas, o assunto entre vocês. */
  private settleScore(npc: NPCData): void {
    this.portrait.setMood('angry');
    this.speak(`"${memoryGreeting(this.run, npc.id)}"`);
    this.offer((Object.keys(AMENDS) as Amends[]).map((how) => ({ label: AMENDS[how].label, pick: () => this.show({ ...makeAmends(this.run, npc.id, how), free: true }) })));
  }

  /** Troca o menu de perguntas por respostas, até uma ser escolhida. */
  private offer(options: Array<{ label: string; pick: () => void }>): void {
    this.menu.forEach((b) => b.setVisible(false));
    this.picks = options.map((o) => o.pick);
    this.choices = options.map((option, i) => {
      const b = button(this.scene, 180 + 286, TOP + 176 + i * 34, 572, 30, `${i + 1}  ${option.label}`, () => this.pick(i), { size: 16, align: 'left' }).root;
      this.root!.add(b.setAlpha(0));
      this.scene.tweens.add({ targets: b, alpha: 1, x: { from: 446, to: 466 }, delay: 300 + i * 130, duration: 260, ease: 'Quad.easeOut' });
      return b;
    });
    this.claimUI(this.choices);
  }

  private pick(i: number): void {
    const chosen = this.picks[i];
    if (!this.npc || !chosen) return;
    this.scene.tweens.killTweensOf(this.choices);
    this.choices.forEach((b) => b.destroy());
    this.choices = [];
    this.picks = [];
    this.menu.forEach((b) => b.setVisible(true));
    chosen();
  }

  private ask(question: QuestionId): void {
    if (!this.npc || !this.available(question)) return;
    if (question === 'us' && this.callbacks.canAct() && pendingConfidence(this.run, this.npc.id)) this.hearEx();
    else this.show(this.callbacks.ask(this.npc, question));
  }

  private show(answer: Answer): void {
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
