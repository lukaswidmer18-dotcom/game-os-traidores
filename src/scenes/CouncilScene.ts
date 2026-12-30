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
import { accuse, alibiOptions, declareAlibi, defend, evidenceAgainst, exposeLooseEvidence, runDebate, settleVote, Speech } from '../systems/CouncilSystem';
import { councilNote } from '../systems/Guide';
import { notesFor } from '../systems/SaveSystem';
import { NoteSlip } from '../ui/NoteSlip';
import { getRun, RunState } from '../systems/RunState';
import { computeVotes, VoteResult } from '../systems/VoteSystem';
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
  private next: (() => void) | null = null;
  private typewriter: Typewriter | null = null;
  private selected: string | null = null;
  private speaker = '';
  private spoke = false;
  private voting = false;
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
    this.voting = false;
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

    const keys = this.input.keyboard!;
    keys.on('keydown-J', () => this.toggleBook());
    keys.on('keydown-ESC', () => this.journal.close());
    keys.on('keydown-E', () => this.advance());
    keys.on('keydown-SPACE', () => this.advance());

    this.time.delayedCall(500, () => (this.run.isPlayerTraitor() ? this.askForAlibi() : this.debate()));
  }

  private toggleBook(): void {
    if (this.voting) return;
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
    if (npc) {
      face = new LivePortrait(this, x, y, npc.id, 2.4).setDepth(2);
      parts.push(face);
      if (this.run.isTaken(npc.id)) face.setTint(0x7c86a8);
      parts.push(label(this, x, y + 38, npc.name, { size: 15, fontStyle: 'bold', stroke: '#0a0508', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(2));
      const partner = this.run.isPlayerTraitor() && npc.role === 'traitor';
      const mark = this.run.notebook.markOf(id);
      if (partner || mark !== 'none' || this.run.allies.has(id)) {
        const [color, text] = partner ? [UI.danger, g(npc, 'cúmplice', 'cúmplice')] : mark === 'suspect' ? [UI.danger, g(npc, 'suspeito', 'suspeita')]
          : mark === 'clear' ? [UI.good, 'confiável'] : [UI.gold, g(npc, 'aliado', 'aliada')];
        parts.push(label(this, x, y - 39, text, { size: 13, color, stroke: '#0a0508', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(2));
      }
      frame.setInteractive({ useHandCursor: true });
      frame.on('pointerover', () => this.canPick() && frame.setStrokeStyle(3, 0xf0cd84));
      frame.on('pointerout', () => this.styleSeats());
      frame.on('pointerdown', () => this.canPick() && this.select(id));
    } else {
      parts.push(label(this, x, y, 'Você', { size: 16, fontStyle: 'bold', color: UI.gold }).setOrigin(0.5).setDepth(2));
    }
    this.seats.set(id, { id, x, y, frame, parts: parts as Seat['parts'], votes: 0, face });
  }

  private canPick(): boolean {
    return this.selected !== null && !this.voting && !this.journal.isVisible();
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
  }

  private put<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.dock.add(object);
    return object;
  }

  /** Fala em destaque; E, espaço ou toque avança. */
  private say(who: string, text: string, voice: number | undefined, then: () => void, color: string = UI.gold): void {
    this.clearDock();
    this.put(heading(this, DOCK.x + 20, DOCK.y + 10, who, 22, color));
    const body = this.put(label(this, DOCK.x + 20, DOCK.y + 44, '', { size: 18, wrap: DOCK.w - 190 }));
    this.typewriter = new Typewriter(this, body);
    const face = this.seats.get(this.speaker)?.face;
    face?.setTalking(true);
    this.typewriter.play(text, voice, () => face?.active && face.setTalking(false));
    this.put(button(this, DOCK.x + DOCK.w - 84, DOCK.y + DOCK.h - 30, 136, 32, 'Continuar [E]', () => this.advance(), { size: 15 }).root);
    this.next = then;
  }

  private advance(): void {
    if (this.journal.isVisible() || this.typewriter?.skip()) return;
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
    const speeches = runDebate(this.run);
    const play = (i: number) => {
      this.lines.clear();
      this.styleSeats();
      this.speaker = '';
      for (const seat of this.seats.values()) seat.face?.setMood('neutral');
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
      const speak = () => this.say(speech.testimony ? `${speaker.name} (depoimento)` : speaker.name, `"${speech.text}"`, speaker.voice, () => play(i + 1));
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
    this.clearDock();
    this.styleSeats();
    this.slip?.show(councilNote(this.run, Boolean(this.selected)));
    if (!this.selected) {
      this.put(heading(this, DOCK.x + 20, DOCK.y + 10, this.run.isPlayerTraitor() ? 'Quem vai cair no seu lugar?' : 'A mesa espera por você', 22));
      this.put(label(this, DOCK.x + 20, DOCK.y + 46, 'Escolha uma pessoa à mesa para ver o que o seu Livro sustenta contra ela. Você pode acusar ou defender alguém uma vez. Depois, vote.', { size: 17, wrap: DOCK.w - 40 }));
      return;
    }
    const id = this.selected;
    const npc = this.run.npc(id)!;
    const evidence = evidenceAgainst(this.run, id);
    this.put(heading(this, DOCK.x + 20, DOCK.y + 8, npc.name, 22));
    this.put(label(this, DOCK.x + 130, DOCK.y + 15, `Suspeita do grupo: ${this.describeSuspicion(id)}`, { size: 15, color: UI.dim }));
    const text = message
      ?? (evidence.length > 0 ? evidence.slice(0, 5).map((e) => `•  ${e.text}`).join('\n') : 'Seu Livro não tem nada contra esta pessoa.');
    this.put(label(this, DOCK.x + 20, DOCK.y + 38, text, { size: 15, wrap: DOCK.w - 230, lineSpacing: 0, color: message ? UI.gold : UI.text }));

    const x = DOCK.x + DOCK.w - 104;
    const speak = (act: () => string) => {
      this.spoke = true;
      this.seats.get(id)?.face?.setMood('angry');
      const line = act();
      audio.knock(2);
      this.cameras.main.shake(90, 0.002);
      this.renderTurn(line);
    };
    const accuseBtn = button(this, x, DOCK.y + 26, 176, 30, 'Acusar', () => speak(() => accuse(this.run, id).text), { size: 15 });
    const defendBtn = button(this, x, DOCK.y + 62, 176, 30, 'Defender', () => {
      speak(() => defend(this.run, id));
      this.seats.get(id)?.face?.setMood('smile');
    }, { size: 15 });
    accuseBtn.setEnabled(!this.spoke);
    defendBtn.setEnabled(!this.spoke);
    this.put(accuseBtn.root);
    this.put(defendBtn.root);
    this.put(button(this, x, DOCK.y + 103, 176, 38, `Votar em ${npc.name}`, () => this.castVote(id), { size: 17, tone: 'red' }).root);
  }

  private describeSuspicion(id: string): string {
    const s = this.run.suspicionOf(id);
    return s >= 60 ? 'muito alta' : s >= 42 ? 'alta' : s >= 26 ? 'moderada' : 'baixa';
  }

  // --- Ato 4: revelação dos votos ---

  private castVote(targetId: string): void {
    if (this.voting) return;
    this.voting = true;
    this.slip?.show(null);
    this.clearDock();
    const result = computeVotes(this.run, targetId);
    const title = this.put(heading(this, DOCK.x + 20, DOCK.y + 12, 'Os votos são abertos', 22));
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
          : `${nameOf(ballot.voterId)} votou em ${ballot.targetId === 'player' ? 'você' : nameOf(ballot.targetId)}.`);
        const slot = seat.votes++;
        const chip = this.add.circle(from.x, from.y, 7, 0xc8382f).setStrokeStyle(2, 0xffd9b0).setDepth(6);
        this.tweens.add({ targets: chip, x: seat.x - 24 + (slot % 5) * 12, y: seat.y + 26 - Math.floor(slot / 5) * 13, duration: 330, ease: 'Cubic.easeIn' });
      });
    });
    this.time.delayedCall(700 + result.ballots.length * 780 + pause + 500, () => {
      title.destroy();
      tally.destroy();
      this.reveal(targetId, result);
    });
  }

  private reveal(playerVote: string, result: VoteResult): void {
    const id = result.eliminatedId;
    const npc = this.run.npc(id);
    this.run.notebook.councils.push({ day: this.run.day, eliminatedId: id, ballots: result.ballots });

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
      this.run.logEvent(`O Conselho eliminou ${npc.name}: era ${traitor ? 'Traidor' : 'Fiel'}.`);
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
