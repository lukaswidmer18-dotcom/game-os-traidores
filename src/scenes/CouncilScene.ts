import { asDecor, say } from '../remote/names';
import { sideMargin } from '../design/screen';
import Phaser from 'phaser';
import { ensurePortraits } from '../assets/portraits';
import { g, nameOf, NPCData } from '../data/npcs';
import { inRoom, roomShort } from '../data/rooms';
import { UI, VIEW, WIDE } from '../design/constants';
import { burst, candleFlicker, fadeOutTo, spawnDust } from '../design/effects';
import { endingFilm, exileFilm } from '../cinematics/films';
import { playFilm } from './CinematicScene';
import { audio } from '../systems/AudioSystem';
import {
  accuse, alibiOptions, answerDefense, answerNoProof, declareAlibi, defend, Evidence, evidenceAgainst, exposeLooseEvidence, hasProof, interrupt, interruptions, INTERRUPTIONS,
  keepSilent, lastWord, presentProof, PROOFS, replica, Reply, runDebate, settleVote, Speech, takeMemory, takeSides,
} from '../systems/CouncilSystem';
import { councilNote } from '../systems/Guide';
import { notesFor, saveRun } from '../systems/SaveSystem';
import type { CouncilMark } from '../systems/Bookmark';
import { PausePanel } from '../ui/PausePanel';
import { NoteSlip } from '../ui/NoteSlip';
import { portraitKey } from '../assets/portraits';
import { NODS, SWITCHES } from '../data/council';
import { rememberCouncil } from '../systems/Memory';
import { getRun, RunState } from '../systems/RunState';
import type { Ballot } from '../systems/Notebook';
import { Table, VoteResult } from '../systems/VoteSystem';
import { Journal } from '../ui/Journal';
import { showClash } from '../ui/clash';
import { LivePortrait } from '../ui/LivePortrait';
import { button, heading, label, panel, Typewriter, useLogicalView, vignette } from '../ui/kit';

const CX = VIEW.w / 2;
const TABLE_Y = 236;
const DOCK = { x: 14, y: 414, w: VIEW.w - 28, h: 134 };

interface Seat {
  id: string;
  x: number;
  y: number;
  parts: Phaser.GameObjects.Components.AlphaSingle[] & Phaser.GameObjects.GameObject[];
  frame: Phaser.GameObjects.Rectangle;
  votes: number;
  face: LivePortrait | null;
}

/**
 * Conselho em atos: álibi do Traidor (se for você), debate, sua palavra,
 * voto e revelação cédula por cédula.
 */
export class CouncilScene extends Phaser.Scene {
  private run!: RunState;
  private seats = new Map<string, Seat>();
  private dock!: Phaser.GameObjects.Container;
  private lines!: Phaser.GameObjects.Graphics;
  private journal!: Journal;
  private pause!: PausePanel;
  private next: (() => void) | null = null;
  private typewriter: Typewriter | null = null;
  private selected: string | null = null;
  private speaker = '';
  private spoke = false;
  private voting = false;
  /** Entre a primeira contagem e a segunda: a mesa espera o jogador. */
  private deciding = false;
  private chips: Phaser.GameObjects.Arc[] = [];
  private silent = false;
  private table!: Table;
  /** Em quem cada um pensava em votar na última olhada. */
  private minds: Record<string, string | null> = {};
  private tokens = new Map<string, Phaser.GameObjects.Container>();
  private words = INTERRUPTIONS;
  /** Acusação em curso: contra quem, e quais provas já foram à mesa. */
  private case: { id: string; shown: string[] } | null = null;
  private picks: Array<() => void> = [];
  private defended?: string;
  private blamed?: string;
  private slip: NoteSlip | null = null;

  constructor() {
    super({ key: 'CouncilScene' });
  }

  create(): void {
    this.run = getRun();
    this.seats.clear();
    this.next = null;
    this.typewriter = null;
    this.selected = null;
    this.spoke = false;
    this.voting = this.silent = this.deciding = false;
    this.chips = [];
    this.minds = {};
    this.tokens.clear();
    this.words = INTERRUPTIONS;
    this.case = null;
    this.picks = [];
    this.defended = this.blamed = undefined;
    ensurePortraits(this);
    useLogicalView(this.cameras.main);
    audio.startAmbient('council');

    this.drawChamber();
    heading(this, CX, 6, `Mesa do Conselho, dia ${this.run.day}`, 26).setOrigin(0.5, 0);
    button(this, VIEW.w - 66, 24, 104, 26, 'Livro [J]', () => this.toggleBook(), { size: 14 });
    this.lines = this.add.graphics().setDepth(3);
    this.placeSeats();
    panel(this, DOCK.x, DOCK.y, DOCK.w, DOCK.h).setDepth(4);
    this.dock = this.add.container(0, 0).setDepth(5);
    this.slip = notesFor(this.run) ? new NoteSlip(this, { x: CX - 136, y: 192, w: 272, depth: 4 }) : null;
    this.journal = new Journal(this, this.run);
    this.pause = new PausePanel(this, () => 'A partida continua deste Conselho.', undefined, () => { this.voting = true; });
    button(this, 60, 24, 92, 26, 'Menu', () => this.pause.toggle(), { size: 14 });

    const keys = this.input.keyboard!;
    keys.on('keydown-J', () => this.toggleBook());
    keys.on('keydown-ESC', () => (this.journal.isVisible() ? this.journal.close() : this.pause.toggle()));
    keys.on('keydown-E', () => this.advance());
    keys.on('keydown-SPACE', () => this.advance());
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((key, i) => keys.on(`keydown-${key}`, () => !this.journal.isVisible() && this.picks[i]?.()));

    const mark = this.run.bookmark?.scene === 'council' ? this.run.bookmark : null;
    if (!mark) saveRun(this.run, { scene: 'council' });
    this.time.delayedCall(500, () => (mark?.table || mark?.over ? this.comeBack(mark) : this.run.isPlayerTraitor() ? this.askForAlibi() : this.debate()));
  }

  /** Guarda a mesa como está. Vale a cada volta da vez do jogador e quando o voto é dado. */
  private keep(more: Partial<CouncilMark> = {}): void {
    saveRun(this.run, {
      scene: 'council', table: this.table.state(), spoke: this.spoke, silent: this.silent, case: this.case, defended: this.defended, blamed: this.blamed, words: this.words, ...more,
    });
  }

  private comeBack(mark: CouncilMark): void {
    if (mark.over) {
      this.leave();
      return;
    }
    this.table = new Table(this.run, mark.table);
    Object.assign(this, { spoke: mark.spoke ?? false, silent: mark.silent ?? false, case: mark.case ?? null, defended: mark.defended, blamed: mark.blamed, words: mark.words ?? INTERRUPTIONS });
    this.table.courting = mark.case?.id ?? null;
    this.readTheRoom();
    if (mark.vote) this.castVote(mark.vote.id, mark.runoff);
    else this.playerTurn();
  }

  private toggleBook(): void {
    if ((this.voting && !this.deciding) || this.pause.isVisible()) return;
    if (this.journal.isVisible()) this.journal.close();
    else this.journal.open('board');
  }

  private drawChamber(): void {
    this.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x140a10).setOrigin(0);
    const wall = this.add.graphics();
    wall.fillStyle(0x3a121c, 1).fillRect(WIDE.x, 0, WIDE.w, 150);
    wall.fillStyle(0x000000, 0.12);
    for (let x = -280; x < WIDE.x + WIDE.w; x += 40) wall.fillRect(x, 0, 20, 150);
    wall.fillStyle(0x2a1712, 1).fillRect(WIDE.x, 138, WIDE.w, 16);
    wall.fillStyle(0x6b432e, 1).fillRect(WIDE.x, 138, WIDE.w, 2);
    wall.fillStyle(0x241310, 1).fillRect(WIDE.x, 154, WIDE.w, VIEW.h);
    wall.fillStyle(0x000000, 0.25);
    for (let y = 154; y < VIEW.h; y += 18) wall.fillRect(WIDE.x, y, WIDE.w, 1);
    // Mesa oval com quina iluminada
    wall.fillStyle(0x000000, 0.45).fillEllipse(CX, TABLE_Y + 44, 440, 150);
    wall.fillStyle(0x3b1f16, 1).fillEllipse(CX, TABLE_Y + 26, 420, 138);
    wall.fillStyle(0x6e3d28, 1).fillEllipse(CX, TABLE_Y + 14, 420, 138);
    wall.fillStyle(0x82492e, 1).fillEllipse(CX, TABLE_Y + 12, 388, 118);
    wall.lineStyle(1, 0xa8803c, 0.6).strokeEllipse(CX, TABLE_Y + 12, 350, 98);
    for (const dx of [-70, 0, 70]) {
      wall.fillStyle(0xe8dcc0, 1).fillRect(CX + dx - 3, TABLE_Y - 14, 6, 20);
      wall.fillStyle(0xffd27a, 1).fillEllipse(CX + dx, TABLE_Y - 20, 6, 11);
      candleFlicker(this, CX + dx, TABLE_Y - 18);
    }
    const glow = this.add.ellipse(CX, TABLE_Y, 520, 260, 0xff9a4a, 0.1);
    this.tweens.add({ targets: glow, alpha: 0.05, duration: 640, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    spawnDust(this, VIEW.w, 400, 8);
    vignette(this, '8,2,6', 0.8);
  }

  /** Arco de cadeiras em volta da mesa; o lugar do jogador fica embaixo, ao centro. */
  private placeSeats(): void {
    const people = this.run.aliveNPCs;
    const arc = new Phaser.Curves.Path(78, 304).lineTo(78, 190).lineTo(180, 112).lineTo(620, 112).lineTo(722, 190).lineTo(722, 304);
    // Com a mesa cheia usa o arco todo; conforme esvazia, as cadeiras se juntam ao centro
    const margin = (1 - people.length / 8) * 0.3;
    people.forEach((npc, i) => {
      const t = people.length === 1 ? 0.5 : margin + (1 - margin * 2) * (i / (people.length - 1));
      const { x, y } = arc.getPoint(t)!;
      this.addSeat(npc.id, x, y, npc);
    });
    this.addSeat('player', CX, TABLE_Y + 112, null);
  }

  private addSeat(id: string, x: number, y: number, npc: NPCData | null): void {
    const frame = this.add.rectangle(x, y, 60, npc ? 74 : 30, 0x0f0914).setStrokeStyle(2, UI.brass, 0.9).setDepth(2);
    const parts: Phaser.GameObjects.GameObject[] = [frame];
    let face: LivePortrait | null = null;
    let mine = '';
    if (npc) {
      face = new LivePortrait(this, x, y, npc.id, 2.4).setDepth(2);
      parts.push(face);
      if (this.run.isTaken(npc.id)) face.setTint(0x7c86a8);
      parts.push(asDecor(label(this, x, y + 38, npc.name, { size: 15, fontStyle: 'bold', stroke: '#0a0508', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(2)));
      const partner = this.run.isPlayerTraitor() && npc.role === 'traitor';
      const mark = this.run.notebook.markOf(id);
      if (partner || mark !== 'none' || this.run.allies.has(id)) {
        const [color, text] = partner ? [UI.danger, g(npc, 'cúmplice', 'cúmplice')] : mark === 'suspect' ? [UI.danger, g(npc, 'suspeito', 'suspeita')]
          : mark === 'clear' ? [UI.good, 'confiável'] : [UI.gold, g(npc, 'aliado', 'aliada')];
        mine = text;
        parts.push(asDecor(label(this, x, y - 39, text, { size: 13, color, stroke: '#0a0508', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(2)));
      }
      frame.setInteractive({ useHandCursor: true });
      say(frame, () => (this.canPick() ? npc.name : ''), () => [mine, this.selected === id ? 'sua escolha' : ''].filter(Boolean).join(', '));
      frame.on('pointerover', () => this.canPick() && frame.setStrokeStyle(3, 0xf0cd84));
      frame.on('pointerout', () => this.styleSeats());
      frame.on('pointerdown', () => this.canPick() && this.select(id));
    } else {
      parts.push(asDecor(label(this, x, y, 'Você', { size: 16, fontStyle: 'bold', color: UI.gold }).setOrigin(0.5).setDepth(2)));
      // A própria cadeira volta à visão geral da mesa
      frame.setInteractive({ useHandCursor: true });
      say(frame, () => (this.canPick() && this.selected ? 'Ver a mesa inteira' : ''));
      frame.on('pointerdown', () => this.canPick() && this.select(''));
    }
    this.seats.set(id, { id, x, y, frame, parts: parts as Seat['parts'], votes: 0, face });
  }

  private canPick(): boolean {
    return this.selected !== null && this.next === null && !this.voting && !this.journal.isVisible() && !this.pause.isVisible();
  }

  private styleSeats(speaker?: string, target?: string): void {
    for (const seat of this.seats.values()) {
      const active = seat.id === speaker || seat.id === target || seat.id === this.selected;
      const color = seat.id === target ? 0xd8483c : active ? 0xf0cd84 : UI.brass;
      seat.frame.setStrokeStyle(active ? 3 : 2, color, active ? 1 : 0.9);
    }
  }

  private clearDock(): void {
    this.typewriter?.stop();
    for (const seat of this.seats.values()) seat.face?.setTalking(false);
    this.typewriter = null;
    this.dock.removeAll(true);
    this.next = null;
    this.picks = [];
  }

  private put<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.dock.add(object);
    return object;
  }

  /** Fala em destaque; E, espaço ou toque avança. */
  private say(who: string, text: string, voice: number | undefined, then: () => void, color: string = UI.gold, extra?: { label: string; act: () => void }): void {
    this.clearDock();
    this.put(heading(this, DOCK.x + 20, DOCK.y + 10, who, 22, color));
    const body = this.put(label(this, DOCK.x + 20, DOCK.y + 44, '', { size: 18, wrap: DOCK.w - 190 }));
    this.typewriter = new Typewriter(this, body);
    const face = this.seats.get(this.speaker)?.face;
    face?.setTalking(true);
    this.typewriter.play(text, voice, () => face?.active && face.setTalking(false));
    this.put(button(this, DOCK.x + DOCK.w - 84, DOCK.y + DOCK.h - 30, 136, 32, 'Continuar [E]', () => this.advance(), { size: 15 }).root);
    if (extra) {
      this.put(button(this, DOCK.x + DOCK.w - 84, DOCK.y + 28, 136, 32, extra.label, extra.act, { size: 15, tone: 'gold' }).root);
      this.picks = [extra.act];
    }
    this.next = then;
  }

  private advance(): void {
    if (this.journal.isVisible() || this.pause.isVisible() || this.typewriter?.skip()) return;
    const go = this.next;
    this.next = null;
    go?.();
  }

  // --- Ato 1: o álibi do jogador Traidor ---

  private askForAlibi(): void {
    const loose = exposeLooseEvidence(this.run);
    const intro = loose > 0
      ? `Alguém encontrou ${loose === 1 ? 'um rastro que você deixou' : `${loose} rastros que você deixou`} pela casa. A mesa está inquieta.`
      : 'Nenhum rastro seu chegou à mesa.';
    this.say('Voz interior', `${intro} E então a pergunta vem: onde você estava?`, undefined, () => {
      this.clearDock();
      this.put(heading(this, DOCK.x + 20, DOCK.y + 10, 'Onde você estava?', 22));
      this.put(label(this, DOCK.x + 230, DOCK.y + 16, 'Se havia alguém Fiel nesse cômodo, vai saber que é mentira. Consulte o Livro.', { size: 15, color: UI.dim }));
      alibiOptions(this.run).forEach((option, i) => {
        this.put(button(this, DOCK.x + 102 + i * 190, DOCK.y + 86, 178, 44, roomShort(option.room), () => {
          const { text, caught } = declareAlibi(this.run, option.room);
          if (caught) {
            audio.contradiction();
            this.cameras.main.shake(160, 0.004);
          }
          this.say(`"Eu estava ${inRoom(option.room)}."`, text, undefined, () => this.debate(), caught ? UI.danger : UI.gold);
        }, { size: 17 }).root);
      });
    });
  }

  // --- Ato 2: debate ---

  private debate(): void {
    this.table = new Table(this.run);
    this.readTheRoom();
    const speeches = runDebate(this.run);
    this.readTheRoom();
    const play = (i: number) => {
      this.calm();
      if (i >= speeches.length) {
        this.playerTurn();
        return;
      }
      const speech = speeches[i];
      this.pointAt(speech);
      const speaker = this.run.npc(speech.speakerId)!;
      this.speaker = speech.speakerId;
      this.seats.get(speech.speakerId)?.face?.setMood(speech.testimony ? 'angry' : 'neutral');
      this.seats.get(speech.targetId)?.face?.setMood(speech.defense ? 'smile' : 'nervous');
      const speak = () => this.say(speech.testimony ? `${speaker.name} (depoimento)` : speaker.name, `"${speech.text}"`, speaker.voice, () => this.answerBack(speech, () => play(i + 1)), UI.gold,
        this.words > 0 && !speech.defense ? { label: `Interromper (${this.words})`, act: () => this.cutIn(speech, () => play(i + 1)) } : undefined);
      if (!speech.testimony) {
        speak();
        return;
      }
      this.clearDock();
      audio.contradiction();
      const conflict = this.run.notebook.conflicts().find((c) => c.night === this.run.lastNight.night && [c.a, c.b].includes(speech.speakerId) && [c.a, c.b].includes(speech.targetId));
      if (conflict) showClash(this, conflict);
      this.time.delayedCall(conflict ? 2050 : 0, speak);
    };
    play(0);
  }

  private calm(): void {
    this.lines.clear();
    this.styleSeats();
    this.speaker = '';
    for (const seat of this.seats.values()) seat.face?.setMood('neutral');
  }

  /** Quem foi citado responde na hora. */
  private answerBack(speech: Speech, then: () => void): void {
    const reply = replica(this.run, speech);
    if (reply) this.hear(reply, then);
    else then();
  }

  /** O jogador corta o debate. São poucas vezes por Conselho. */
  private cutIn(speech: Speech, then: () => void): void {
    const options = interruptions(this.run, speech);
    this.clearDock();
    this.seats.get(speech.speakerId)?.face?.setTalking(false);
    audio.knock(2);
    this.cameras.main.shake(110, 0.0025);
    this.put(heading(this, DOCK.x + 20, DOCK.y + 8, 'Você interrompe', 21));
    this.put(label(this, DOCK.x + 190, DOCK.y + 14, this.words > 1 ? 'Você ainda pode interromper mais uma vez depois desta.' : 'É a sua última interrupção de hoje.', { size: 14, color: UI.dim }));
    this.picks = options.map(({ id }) => () => {
      this.words--;
      this.hear(interrupt(this.run, speech, id), then);
    });
    options.forEach((option, i) => this.put(button(this, CX, DOCK.y + 50 + i * 30, DOCK.w - 40, 26, `${i + 1}  ${option.label}`, () => this.picks[i]?.(), { size: 16, align: 'left' }).root));
  }

  /** Mostra uma resposta da mesa, com quem fala, para quem aponta e quem mudou de opinião. */
  private hear(reply: Reply, then: () => void, nodFor?: string): void {
    this.calm();
    const npc = this.run.npc(reply.speakerId);
    this.speaker = reply.speakerId;
    if (reply.targetId) this.pointAt({ speakerId: reply.speakerId, targetId: reply.targetId, text: '', testimony: false });
    else this.styleSeats(reply.speakerId);
    this.seats.get(reply.speakerId)?.face?.setMood(reply.mood);
    this.say(npc?.name ?? 'Você', `"${reply.text}"`, npc?.voice, then);
    if (reply.note) this.put(label(this, DOCK.x + 20, DOCK.y + DOCK.h - 32, reply.note, { size: 15, color: UI.gold, fontStyle: 'bold', wrap: DOCK.w - 200 }));
    this.readTheRoom(nodFor);
  }

  /**
   * O retrato pequeno ao lado de cada cadeira: em quem a pessoa pensa em votar
   * agora. Muda na hora em que uma fala pesa, e quem mudou diz.
   */
  private readTheRoom(nodFor?: string): void {
    const now = this.table.leanings();
    const changed: string[] = [];
    for (const [id, target] of Object.entries(now)) {
      if (this.minds[id] === target && this.tokens.has(id)) continue;
      if (this.tokens.has(id)) changed.push(id);
      this.setToken(id, target);
    }
    this.minds = now;
    if (changed.length > 0) {
      audio.page();
      changed.slice(0, 2).forEach((id, i) => this.time.delayedCall(380 + i * 650, () => this.bubble(id, Phaser.Utils.Array.GetRandom(SWITCHES))));
    } else if (nodFor) {
      const ally = Phaser.Utils.Array.GetRandom(Object.keys(now).filter((id) => now[id] === nodFor));
      if (ally) this.time.delayedCall(420, () => this.bubble(ally, Phaser.Utils.Array.GetRandom(NODS)));
    }
  }

  private setToken(id: string, target: string | null): void {
    const seat = this.seats.get(id);
    if (!seat) return;
    const old = this.tokens.get(id);
    if (old) this.tweens.add({ targets: old, scaleX: 0, duration: 130, onComplete: () => old.destroy(true) });
    if (!target) return;
    const parts: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, 0, 25, 30, 0x0f0914).setStrokeStyle(1.5, 0xd8483c)];
    if (target === 'player') parts.push(label(this, 0, 0, 'Você', { size: 11, fontStyle: 'bold', color: UI.gold }).setOrigin(0.5));
    else parts.push(this.add.image(0, 0, portraitKey(target)).setScale(0.46));
    const side = seat.x < CX ? 1 : -1;
    const token = this.add.container(seat.x + side * 44, seat.y - 20, parts).setDepth(2.5).setScale(0, 1);
    this.tokens.set(id, token);
    this.tweens.add({ targets: token, scaleX: 1, delay: old ? 140 : 0, duration: 190, ease: 'Back.easeOut' });
  }

  private bubbles: Phaser.GameObjects.Text[] = [];

  private bubble(id: string, text: string): void {
    const seat = this.seats.get(id);
    if (!seat || this.voting) return;
    this.bubbles = this.bubbles.filter((old) => old.active);
    // Uma fala por cadeira: a nova toma o lugar da antiga
    for (const old of this.bubbles) if (old.getData('seat') === id) old.destroy();
    this.bubbles = this.bubbles.filter((old) => old.active);
    // Estreito o bastante para dois vizinhos falarem juntos sem se cobrir
    const b = label(this, seat.x, seat.y - 30, text, { size: 14, wrap: 112, align: 'center', lineSpacing: -1, color: '#1a1020', backgroundColor: '#efe0c0', fontStyle: 'bold', padding: { x: 7, y: 3 } }).setOrigin(0.5, 1).setDepth(7).setAlpha(0);
    b.x = Phaser.Math.Clamp(b.x, b.width / 2 + 6 - sideMargin(), VIEW.w + sideMargin() - b.width / 2 - 6);
    b.setData('seat', id);
    this.bubbles.push(b);
    this.tweens.add({ targets: b, alpha: 1, y: b.y - 5, duration: 170 });
    this.tweens.add({ targets: b, alpha: 0, delay: 1700, duration: 240, onComplete: () => b.destroy() });
  }

  private pointAt(speech: Speech): void {
    const from = this.seats.get(speech.speakerId);
    const to = this.seats.get(speech.targetId);
    this.styleSeats(speech.speakerId, speech.defense ? undefined : speech.targetId);
    if (!from || !to) return;
    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(from.x, from.y),
      new Phaser.Math.Vector2(CX, TABLE_Y + 10),
      new Phaser.Math.Vector2(to.x, to.y),
    );
    this.lines.lineStyle(3, speech.defense ? 0x8fcf8a : 0xd8483c, 0.75);
    curve.draw(this.lines, 40);
  }

  // --- Ato 3: a palavra do jogador e o voto ---

  private playerTurn(): void {
    this.selected = '';
    this.renderTurn();
  }

  private select(id: string): void {
    audio.click();
    this.selected = id;
    this.renderTurn();
  }

  private renderTurn(message?: string): void {
    this.keep();
    this.clearDock();
    this.styleSeats();
    this.slip?.show(councilNote(this.run, Boolean(this.selected)));
    if (!this.selected) {
      const empty = !hasProof(this.run);
      this.put(heading(this, DOCK.x + 20, DOCK.y + 10, this.run.isPlayerTraitor() ? 'Quem vai cair no seu lugar?' : 'A mesa espera por você', 22));
      this.put(label(this, DOCK.x + 20, DOCK.y + 46, empty
        ? 'Seu Livro não sustenta uma acusação contra ninguém. Escolha uma pessoa para acusar ou defender mesmo assim, ou deixe a mesa decidir sem você.'
        : 'Escolha uma pessoa para ver as provas que você tem contra ela. O retrato pequeno ao lado de cada cadeira mostra em quem aquela pessoa pensa em votar agora, e uma boa prova muda isso.', { size: 17, wrap: DOCK.w - 250 }));
      const used = this.spoke || this.case !== null;
      this.put(button(this, DOCK.x + DOCK.w - 104, DOCK.y + 62, 176, 38, used ? 'Não votar' : 'Ficar em silêncio', () => this.weighSilence(), { size: 16, tone: empty && !used ? 'gold' : undefined }).root);
      this.put(label(this, DOCK.x + DOCK.w - 104, DOCK.y + 88, used ? 'A mesa decide sem você' : 'Sem palavra e sem voto', { size: 13, color: UI.dim }).setOrigin(0.5, 0));
      return;
    }
    const id = this.selected;
    const npc = this.run.npc(id)!;
    const name = this.put(heading(this, DOCK.x + 20, DOCK.y + 8, npc.name, 22));
    this.put(label(this, name.x + name.width + 16, DOCK.y + 15, `Suspeita do grupo: ${this.describeSuspicion(id)}`, { size: 15, color: UI.dim }));
    const x = DOCK.x + DOCK.w - 104;
    const evidence = evidenceAgainst(this.run, id).sort((a, b) => b.weight - a.weight).slice(0, 4);
    const mine = this.case?.id === id;
    const open = !this.spoke && (!this.case || mine);
    const left = PROOFS - (this.case?.shown.length ?? 0);

    if (evidence.length === 0 || !open) {
      const text = message ?? (this.case && !mine ? `Hoje a sua palavra foi contra ${nameOf(this.case.id)}. Ainda dá para votar em quem quiser.` : this.spoke ? 'Você já usou a sua palavra. Agora, vote.' : 'Seu Livro não tem nada contra esta pessoa.');
      this.put(label(this, DOCK.x + 20, DOCK.y + 42, text, { size: 16, wrap: DOCK.w - 240, color: message ? UI.gold : UI.text }));
    } else {
      this.put(label(this, DOCK.x + 20, DOCK.y + 34, message ?? (mine ? `Mostre mais ${left === 1 ? 'uma prova' : `até ${left} provas`}, ou vote.` : `Mostre até ${PROOFS} provas, uma de cada vez.`), { size: 14, color: message ? UI.gold : UI.dim, wrap: DOCK.w - 240 }));
      this.picks = evidence.map((proof) => () => this.show(id, proof));
      evidence.forEach((proof, i) => {
        const used = this.case?.shown.includes(proof.text) ?? false;
        const row = button(this, DOCK.x + 20 + 264, DOCK.y + 60 + i * 19.5, 528, 18, `${i + 1}  ${proof.text}`, () => this.show(id, proof), { size: 14, align: 'left' });
        row.setEnabled(!used);
        this.put(row.root);
      });
    }
    if (open && !this.case) {
      if (evidence.length === 0) this.put(button(this, x, DOCK.y + 26, 176, 30, 'Acusar sem provas', () => this.speakOut(() => {
        this.blamed = id;
        return accuse(this.run, id).text;
      }, () => answerNoProof(this.run, id)), { size: 15 }).root);
      this.put(button(this, x, DOCK.y + 62, 176, 30, 'Defender', () => this.speakOut(() => {
        this.defended = id;
        return defend(this.run, id);
      }, () => answerDefense(this.run, id)), { size: 15 }).root);
    }
    this.put(button(this, x, DOCK.y + 103, 176, 38, `Votar em ${npc.name}`, () => this.callVote(id), { size: 17, tone: 'red' }).root);
  }

  /** Uma prova por vez: a mesa ouve, o acusado responde, e as opiniões se mexem. */
  private show(id: string, proof: Evidence): void {
    if (this.spoke || this.case?.shown.includes(proof.text) || (this.case && this.case.id !== id)) return;
    this.case ??= { id, shown: [] };
    this.table.courting = id;
    const { shown } = this.case;
    const reply = presentProof(this.run, id, proof, shown.length);
    shown.push(proof.text);
    if (shown.length >= PROOFS) this.spoke = true;
    audio.knock(2 + shown.length);
    this.cameras.main.shake(90 + shown.length * 40, 0.002 + shown.length * 0.001);
    // Primeiro quem tem laço com o acusado; depois, quem tem contas com você
    const side = shown.length === 1 ? takeSides(this.run, id) : shown.length === 2 ? takeMemory(this.run, id) : null;
    const back = () => {
      this.calm();
      this.renderTurn(this.spoke ? 'Você mostrou o que tinha. Agora, vote.' : undefined);
    };
    this.hear(reply, () => (side ? this.hear(side, back) : back()), id);
  }

  /** Calar com provas na mão é uma escolha cara: pergunta antes. Sem provas, vai direto. */
  private weighSilence(): void {
    if (this.voting) return;
    if (this.spoke || this.case) {
      this.callVote(null);
      return;
    }
    if (!hasProof(this.run)) {
      this.staySilent();
      return;
    }
    this.clearDock();
    this.put(heading(this, DOCK.x + 20, DOCK.y + 10, 'Você tem provas no Livro', 22));
    this.put(label(this, DOCK.x + 20, DOCK.y + 46, 'Se ficar em silêncio, a mesa vota sem ouvir o que você descobriu, e vai reparar que você não disse nada.', { size: 17, wrap: DOCK.w - 250 }));
    this.picks = [() => this.renderTurn(), () => this.staySilent()];
    this.put(button(this, DOCK.x + DOCK.w - 104, DOCK.y + 40, 176, 36, 'Voltar', () => this.picks[0](), { size: 16, tone: 'gold' }).root);
    this.put(button(this, DOCK.x + DOCK.w - 104, DOCK.y + 86, 176, 36, 'Calar assim mesmo', () => this.picks[1](), { size: 16 }).root);
  }

  private staySilent(): void {
    this.spoke = this.silent = true;
    this.selected = null;
    this.slip?.show(null);
    audio.setTension(0);
    const replies = keepSilent(this.run);
    const play = (i: number): void => {
      if (i < replies.length) this.hear(replies[i], () => play(i + 1));
      else this.callVote(null);
    };
    this.clearDock();
    this.calm();
    this.say('Voz interior', 'Você cruza as mãos sobre a mesa e espera. Alguém sempre fala primeiro.', undefined, () => play(0));
  }

  private speakOut(act: () => string, answer: () => Reply): void {
    this.spoke = true;
    const line = act();
    audio.knock(2);
    this.cameras.main.shake(90, 0.002);
    this.hear(answer(), () => {
      this.calm();
      this.renderTurn(line);
    });
  }

  /** Antes das cédulas, o nome mais citado tem a última palavra. */
  private callVote(id: string | null): void {
    if (this.voting) return;
    this.selected = null;
    this.table.courting = id;
    const counts: Record<string, number> = id === null ? {} : { [id]: 1 };
    for (const target of Object.values(this.table.leanings())) if (target) counts[target] = (counts[target] ?? 0) + 1;
    const leader = Object.keys(counts).reduce<string | null>((a, b) => (a === null || counts[b] > counts[a] ? b : a), null);
    this.slip?.show(null);
    const plea = leader && lastWord(this.run, leader);
    if (plea) this.hear(plea, () => this.castVote(id));
    else this.castVote(id);
  }

  private describeSuspicion(id: string): string {
    const s = this.run.suspicionOf(id);
    return s >= 60 ? 'muito alta' : s >= 42 ? 'alta' : s >= 26 ? 'moderada' : 'baixa';
  }

  // --- Ato 4: revelação dos votos ---

  /** `again`: o desempate já decidido antes de a partida ser retomada. */
  private castVote(targetId: string | null, again?: { id: string | null }): void {
    if (this.voting) return;
    this.voting = true;
    this.keep({ vote: { id: targetId }, runoff: again });
    this.slip?.show(null);
    this.clearDock();
    this.calm();
    this.table.courting = targetId;
    const result = this.table.vote(targetId);
    this.openBallots('Os votos são abertos', result, () => {
      if (result.tied.length === 0) this.reveal(targetId, result);
      else if (again) this.castRunoff(targetId, result, again.id);
      else this.askRunoff(targetId, result);
    });
  }

  /** Empate: todos veem a regra antes de ela valer, e quem não está em jogo vota outra vez. */
  private askRunoff(first: string | null, result: VoteResult): void {
    const { tied, counts } = result;
    this.deciding = true;
    this.calm();
    audio.stinger('discovery');
    for (const seat of this.seats.values()) {
      const inPlay = tied.includes(seat.id);
      this.tweens.add({ targets: seat.parts, alpha: inPlay ? 1 : 0.35, duration: 300 });
      if (!inPlay) continue;
      seat.frame.setStrokeStyle(3, 0xd8483c);
      seat.face?.setMood('nervous');
    }
    this.clearDock();
    const mine = tied.includes('player');
    const names = tied.map((id) => (id === 'player' ? 'você' : nameOf(id)));
    const list = `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
    this.put(heading(this, DOCK.x + 20, DOCK.y + 10, 'Empate', 24, UI.danger));
    this.put(label(this, DOCK.x + 104, DOCK.y + 15, `${list.charAt(0).toUpperCase()}${list.slice(1)}, com ${counts[tied[0]]} ${counts[tied[0]] === 1 ? 'voto' : 'votos'} cada.`, { size: 17, fontStyle: 'bold', wrap: DOCK.w - 130 }));
    this.put(label(this, DOCK.x + 20, DOCK.y + 46, `A mesa vota de novo, só entre ${tied.length === 2 ? 'os dois' : 'eles'}. Quem empatou não vota. Se empatar outra vez, sai quem levanta mais suspeita.`, { size: 16, color: UI.dim, wrap: DOCK.w - 40 }));
    const choose = (id: string | null) => () => {
      if (!this.deciding || this.journal.isVisible() || this.pause.isVisible()) return;
      this.castRunoff(first, result, id);
    };
    if (mine) {
      this.next = choose(null);
      this.put(button(this, DOCK.x + DOCK.w / 2, DOCK.y + DOCK.h - 28, 260, 34, 'Esperar a decisão [E]', () => this.next?.(), { size: 16, tone: 'gold' }).root);
      return;
    }
    const options = [...tied.map((id) => ({ id: id as string | null, text: nameOf(id) })), { id: null, text: 'Não votar' }];
    const w = Math.min(190, (DOCK.w - 40 - (options.length - 1) * 8) / options.length);
    this.picks = options.map(({ id }) => choose(id));
    options.forEach(({ id, text }, i) => this.put(button(this, DOCK.x + DOCK.w / 2 + (i - (options.length - 1) / 2) * (w + 8), DOCK.y + DOCK.h - 28, w, 34, `${i + 1}  ${text}`, () => this.picks[i](), { size: 16, tone: id ? 'gold' : 'plain' }).root));
  }

  private castRunoff(first: string | null, before: VoteResult, choice: string | null): void {
    this.deciding = false;
    this.keep({ vote: { id: first }, runoff: { id: choice } });
    this.clearDock();
    this.calm();
    for (const chip of this.chips) this.tweens.add({ targets: chip, alpha: 0, duration: 200, onComplete: () => chip.destroy() });
    this.chips = [];
    for (const seat of this.seats.values()) {
      seat.votes = 0;
      this.tweens.add({ targets: seat.parts, alpha: 1, duration: 200 });
    }
    const second = this.table.runoff(before.tied, choice);
    const final: VoteResult = { ...before, eliminatedId: second.eliminatedId };
    const end = () => this.reveal(choice ?? first, final, second.ballots);
    this.openBallots('O desempate', second, () => {
      if (second.tied.length === 0) end();
      else this.say('Empate de novo', `Não há terceira votação. Sai quem levanta mais suspeita à mesa: ${second.eliminatedId === 'player' ? 'você' : nameOf(second.eliminatedId)}.`, undefined, end, UI.danger);
    });
  }

  /** As cédulas, uma a uma, com a mesa prendendo a respiração antes da última. */
  private openBallots(name: string, result: VoteResult, done: () => void): void {
    if (result.ballots.length === 0) {
      done();
      return;
    }
    const title = this.put(heading(this, DOCK.x + 20, DOCK.y + 12, name, 22));
    const tally = this.put(label(this, DOCK.x + 20, DOCK.y + 50, '', { size: 19 }));

    // Antes do último voto, a mesa prende a respiração
    const last = result.ballots.length - 1;
    const pause = 1500;
    this.time.delayedCall(700 + last * 780, () => {
      tally.setText('Falta um voto.');
      audio.heartbeat();
      this.time.delayedCall(720, () => audio.heartbeat());
      const most = Math.max(...[...this.seats.values()].map((seat) => seat.votes));
      for (const seat of this.seats.values()) {
        this.tweens.add({ targets: seat.parts, alpha: seat.votes === most ? 1 : 0.28, duration: 420 });
        if (seat.votes === most) seat.face?.setMood('nervous');
      }
      this.tweens.add({ targets: this.cameras.main, zoom: VIEW.scale * 1.05, scrollX: 19 - sideMargin() / 1.05, scrollY: 8, duration: pause, ease: 'Sine.easeInOut' });
      this.time.delayedCall(pause, () => {
        for (const seat of this.seats.values()) this.tweens.add({ targets: seat.parts, alpha: 1, duration: 200 });
        this.tweens.add({ targets: this.cameras.main, zoom: VIEW.scale, scrollX: -sideMargin(), scrollY: 0, duration: 260, ease: 'Back.easeOut' });
      });
    });

    result.ballots.forEach((ballot, i) => {
      this.time.delayedCall(700 + i * 780 + (i === last ? pause : 0), () => {
        const from = this.seats.get(ballot.voterId)!;
        const seat = this.seats.get(ballot.targetId)!;
        this.styleSeats(ballot.voterId, ballot.targetId);
        audio.knock(i);
        audio.setTension(0.4 + (i / result.ballots.length) * 0.6);
        tally.setText(ballot.voterId === 'player'
          ? `Você votou em ${nameOf(ballot.targetId)}.`
          : `${ballot.said ? `${nameOf(ballot.voterId)} dizia ${ballot.said === 'player' ? 'você' : nameOf(ballot.said)}. Votou` : `${nameOf(ballot.voterId)} votou`} em ${ballot.targetId === 'player' ? 'você' : nameOf(ballot.targetId)}.`);
        if (ballot.said) this.setToken(ballot.voterId, ballot.targetId);
        const slot = seat.votes++;
        const chip = this.add.circle(from.x, from.y, 7, 0xc8382f).setStrokeStyle(2, 0xffd9b0).setDepth(6);
        this.chips.push(chip);
        this.tweens.add({ targets: chip, x: seat.x - 24 + (slot % 5) * 12, y: seat.y + 26 - Math.floor(slot / 5) * 13, duration: 330, ease: 'Cubic.easeIn' });
      });
    });
    this.time.delayedCall(700 + result.ballots.length * 780 + pause + 500, () => {
      title.destroy();
      tally.destroy();
      done();
    });
  }

  private reveal(playerVote: string | null, result: VoteResult, runoff?: Ballot[]): void {
    const id = result.eliminatedId;
    const npc = this.run.npc(id);
    this.run.notebook.councils.push({ day: this.run.day, eliminatedId: id, ballots: result.ballots, ...(this.silent ? { silent: true } : {}), ...(runoff ? { tied: result.tied, runoff } : {}) });

    const shade = this.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x050108, 0).setOrigin(0).setDepth(20).setInteractive();
    this.tweens.add({ targets: shade, fillAlpha: 0.9, duration: 500 });
    const beat = this.time.addEvent({ delay: 720, repeat: 3, startAt: 500, callback: () => audio.heartbeat() });

    if (!npc) {
      heading(this, CX, 220, 'A mesa inteira aponta para você.', 32, UI.danger).setOrigin(0.5).setDepth(22);
      this.time.delayedCall(2600, () => fadeOutTo(this, 'GameOverScene', { won: false, reason: 'O Conselho descobriu o seu papel. Sua cadeira ficou vazia antes do amanhecer.' }));
      return;
    }

    const traitor = npc.role === 'traitor';
    const portrait = new LivePortrait(this, CX, 190, id, 4).setAlpha(0).setDepth(21);
    this.tweens.add({ targets: portrait, alpha: 1, scale: 3.2, duration: 2400, ease: 'Sine.easeOut' });
    heading(this, CX, 320, npc.name, 34, UI.text).setOrigin(0.5).setDepth(22);
    const line = label(this, CX, 362, '', { size: 21, color: UI.dim }).setOrigin(0.5).setDepth(22);
    this.time.delayedCall(700, () => line.setText('"Vocês querem mesmo saber?"'));

    this.time.delayedCall(2900, () => {
      beat.remove();
      line.destroy();
      portrait.setMood(traitor ? 'smile' : 'sad');
      settleVote(this.run, playerVote, id);
      this.run.removeNPC(id);
      rememberCouncil(this.run, { accusedId: this.case?.id ?? this.blamed, defendedId: this.defended, votedId: playerVote, outId: id });
      this.run.logEvent(`O Conselho eliminou ${npc.name}: era ${traitor ? 'Traidor' : 'Fiel'}.`);
      saveRun(this.run, this.run.outcome() ? { scene: 'council', over: true } : { scene: 'night' });
      this.cameras.main.flash(260, traitor ? 60 : 130, traitor ? 120 : 10, 30);
      this.cameras.main.shake(240, 0.006);
      audio.stinger(traitor ? 'victory' : 'death');
      burst(this, CX, 190, 26, traitor ? 0xf0cd84 : 0xb23a3a);
      heading(this, CX, 372, traitor ? 'Traidor' : 'Fiel', 50, traitor ? UI.gold : UI.danger).setOrigin(0.5).setDepth(22);
      label(this, CX, 414, this.verdict(npc, traitor), { size: 18, align: 'center', wrap: 560 }).setOrigin(0.5, 0).setDepth(22);
      const b = button(this, CX, 500, 230, 42, 'Continuar [E]', () => this.advance(), { tone: 'gold', size: 18 });
      b.root.setDepth(22);
      this.next = () => playFilm(this, exileFilm(this.run, npc), () => this.leave());
    });
  }

  private verdict(npc: NPCData, traitor: boolean): string {
    if (this.run.isPlayerTraitor()) {
      return traitor ? 'Você acaba de perder quem confirmava as suas mentiras.' : `${npc.name} caiu no seu lugar. Ninguém olhou para você.`;
    }
    const left = this.run.getAliveTraitorNPCs().length;
    if (!traitor && this.silent) return `A mesa condenou ${g(npc, 'um inocente', 'uma inocente')}, e você assistiu em silêncio.`;
    if (!traitor) return `A mesa condenou ${g(npc, 'um inocente', 'uma inocente')}. Alguém nesta sala está sorrindo por dentro.`;
    if (left > 0) return 'Resta mais um. Reveja os votos no Livro: quem tentou proteger esta pessoa?';
    return this.run.rules.traitors === 1 ? 'Era o único. A mesa respira.' : 'Os dois Traidores caíram.';
  }

  private leave(): void {
    const outcome = this.run.outcome();
    if (!outcome) {
      fadeOutTo(this, 'NightScene');
      return;
    }
    const won = outcome === 'victory';
    const reason = this.run.isPlayerTraitor()
      ? 'Os Fiéis perderam a maioria. A mansão agora é sua.'
      : won ? (this.run.rules.traitors === 1 ? 'O único mentiroso com sangue nas mãos foi desmascarado no Conselho.' : 'Os dois Traidores foram desmascarados à mesa do Conselho.') : this.run.downfall();
    playFilm(this, endingFilm(this.run, won), () => fadeOutTo(this, 'GameOverScene', { won, reason }));
  }
}
