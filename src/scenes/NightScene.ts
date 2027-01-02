import { say } from '../remote/names';
import { onTrain } from '../data/venue';
import Phaser from 'phaser';
import { ensurePortraits } from '../assets/portraits';
import { nameOf, NPCData } from '../data/npcs';
import { PALETTE, UI, VIEW, WIDE } from '../design/constants';
import { drawTwinStars, fadeOutTo, fogRise } from '../design/effects';
import { endingFilm, nightFilm } from '../cinematics/films';
import { playFilm } from './CinematicScene';
import { audio } from '../systems/AudioSystem';
import type { NightErrand } from './NightWalkScene';
import { advanceDay, catchRisk, NightAction, nightRisk, NightResult, resolveNight } from '../systems/NightSystem';
import { nightNote } from '../systems/Guide';
import { notesFor, saveRun } from '../systems/SaveSystem';
import { PausePanel } from '../ui/PausePanel';
import { NoteSlip } from '../ui/NoteSlip';
import { getRun, MAX_DAYS, RunState } from '../systems/RunState';
import { LivePortrait } from '../ui/LivePortrait';
import { TRAP_ORDER, TrapKind, TRAPS } from '../data/traps';
import { rememberShape, setTrap, trapTonight, usedLastNight } from '../systems/Traps';
import { watchGlass } from './GlassScene';
import { button, heading, label, panel, Typewriter, useLogicalView, vignette } from '../ui/kit';

const CX = VIEW.w / 2;

export class NightScene extends Phaser.Scene {
  private run!: RunState;
  private leaving = false;
  private decided = false;
  private slip: NoteSlip | null = null;
  private stage!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'NightScene' });
  }

  create(data: { result?: NightResult } = {}): void {
    this.run = getRun();
    this.leaving = this.decided = false;
    ensurePortraits(this);
    useLogicalView(this.cameras.main);
    audio.startAmbient('night');
    audio.toll();
    this.drawNight();
    heading(this, CX, 26, `Noite ${this.run.day}`, 38).setOrigin(0.5, 0);
    this.stage = this.add.container(0, 0).setDepth(5);
    // Só vale o resultado desta noite: um que sobrasse da anterior pularia a noite de hoje
    const played = this.run.lastNight.night === this.run.day;
    const result = played ? data.result ?? (this.run.bookmark?.scene === 'night' ? this.run.bookmark.result : undefined) : undefined;
    this.keep(result);
    const pause = new PausePanel(this, () => 'A partida continua desta noite.', undefined, () => { this.leaving = true; });
    button(this, 60, 24, 92, 26, 'Menu', () => !this.leaving && pause.toggle(), { size: 14 }).root.setDepth(8);
    this.input.keyboard!.on('keydown-ESC', () => !this.leaving && pause.toggle());
    if (result) {
      this.showResult(result);
      return;
    }
    if (this.run.isPlayerTraitor()) {
      this.pickPerson('Quem não verá o amanhecer?', 'Mortos não desmentem álibis.', (npc) => this.choosePath(npc));
    } else {
      this.slip = notesFor(this.run) ? new NoteSlip(this, { x: CX - 160, y: 398, w: 320, depth: 6 }) : null;
      this.slip?.show(nightNote(this.run));
      this.chooseAction();
    }
  }

  private keep(result?: NightResult): void {
    saveRun(this.run, result ? { scene: 'night', result } : { scene: 'night' });
  }

  private drawNight(): void {
    const sky = this.add.graphics().setDepth(-10);
    sky.fillGradientStyle(0x05040f, 0x05040f, 0x1b1538, 0x1b1538, 1).fillRect(WIDE.x, 0, WIDE.w, VIEW.h);
    drawTwinStars(this, VIEW.w, VIEW.h, 80);
    this.add.circle(716, 62, 58, PALETTE.atmosphere.moon, 0.06).setDepth(-5);
    this.add.circle(716, 62, 30, PALETTE.atmosphere.moon, 0.95).setDepth(-4);
    this.add.circle(707, 56, 6, 0xb9c2d6, 0.6).setDepth(-4);
    this.add.circle(724, 71, 4, 0xb9c2d6, 0.5).setDepth(-4);

    // Silhueta do lugar: uma janela acesa por hóspede vivo
    const m = this.add.graphics().setDepth(-3);
    m.fillStyle(0x0a0714, 1);
    if (onTrain()) {
      for (const x of [-214, 16, 246, 476, 706]) {
        m.fillRect(x, 404, 218, 84).fillRect(x + 8, 394, 202, 10);
        for (const dx of [34, 66, 152, 184]) m.fillCircle(x + dx, 496, 13);
      }
      m.fillRect(WIDE.x, 508, WIDE.w, 4);
    } else m.fillRect(130, 392, 540, 170).fillRect(180, 350, 110, 60).fillRect(510, 350, 110, 60).fillRect(350, 330, 100, 70);
    if (!onTrain()) m.fillTriangle(170, 352, 300, 352, 235, 300).fillTriangle(500, 352, 630, 352, 565, 300).fillTriangle(340, 332, 460, 332, 400, 268);
    const alive = this.run.aliveNPCs.length;
    for (let i = 0; i < 8; i++) {
      const x = 168 + i * 60 + (i > 3 ? 24 : onTrain() ? -14 : 0);
      const lit = i < alive;
      const pane = this.add.rectangle(x, 440, 16, 24, lit ? 0xffb560 : 0x17112a, lit ? 0.95 : 1).setDepth(-2);
      if (lit) this.tweens.add({ targets: pane, alpha: 0.65, duration: 700 + i * 130, yoyo: true, repeat: -1 });
    }
    fogRise(this, VIEW.w, VIEW.h);
    vignette(this).setDepth(-1);
  }

  private put<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.stage.add(object);
    return object;
  }

  // --- Escolha do Fiel ---

  private chooseAction(): void {
    this.stage.removeAll(true);
    this.put(label(this, CX, 78, 'Os corredores estão vazios. O que você faz?', { size: 19, color: UI.dim }).setOrigin(0.5, 0));
    const options = [
      { kind: 'lock' as const, title: 'Trancar a porta', text: 'Ninguém entra. Pelo vidro da porta, você só vê sombras.', act: () => this.resolve({ kind: 'lock' }) },
      { kind: 'watch' as const, title: 'Vigiar o corredor', text: 'Ande pela casa no escuro: siga os passos, veja quem não está na cama.', walk: () => this.walk({ kind: 'watch' }), act: () => this.resolve({ kind: 'watch' }) },
      {
        kind: 'guard' as const, title: 'Proteger alguém', text: 'Comece a noite ao lado de alguém. Se o vulto vier, a sua luz pode impedir.',
        walk: () => this.pickPerson('Perto de quem você começa a noite?', 'O alvo costuma ser quem desmente uma mentira ou quem anda com você.', (npc) => this.walk({ kind: 'guard', targetId: npc.id })),
        act: () => this.pickPerson('Diante de qual porta você passa a noite?', 'O alvo costuma ser quem desmente uma mentira ou quem anda com você.', (npc) => this.resolve({ kind: 'guard', targetId: npc.id })),
      },
    ];
    options.forEach((option, i) => {
      const x = 32 + i * 250;
      this.put(panel(this, x, 124, 236, 212));
      this.put(heading(this, x + 118, 138, option.title, 23).setOrigin(0.5, 0));
      this.put(label(this, x + 118, 176, option.text, { size: 16, wrap: 204, align: 'center' }).setOrigin(0.5, 0));
      const risk = Math.round(nightRisk(this.run, option.kind) * 100);
      const danger = option.walk ? Math.round(catchRisk(this.run) * 100) : 0;
      this.put(label(this, x + 118, 248, danger === 0 ? 'Sem risco' : `Se alcançarem você: ${danger}% de morrer`, {
        size: 14, fontStyle: 'bold', color: danger === 0 ? UI.good : danger < 35 ? UI.gold : UI.danger,
      }).setOrigin(0.5, 0));
      if (!option.walk) {
        say(this.put(button(this, x + 118, 288, 190, 30, 'Escolher', option.act, { size: 16, tone: 'gold' }).root), () => option.title, () => `${option.text} Sem risco.`);
        return;
      }
      say(this.put(button(this, x + 118, 288, 190, 30, 'Sair do quarto', option.walk, { size: 16, tone: 'gold' }).root), () => option.title, () => `${option.text} ${danger === 0 ? 'Sem risco.' : `Se alcançarem você: ${danger}% de morrer.`}`);
      const skip = this.put(label(this, x + 118, 307, risk === 0 ? 'Resolver sem jogar' : `Resolver sem jogar (${risk}%)`, { size: 13, color: '#b3a2ac' }).setOrigin(0.5, 0).setPadding(10, 2, 10, 4).setInteractive({ useHandCursor: true }));
      say(skip, () => `${option.title}, sem jogar`, () => (risk === 0 ? 'Sem risco.' : `${risk}% de morrer.`));
      skip.on('pointerdown', option.act);
      skip.on('pointerover', () => skip.setColor('#efe6da'));
      skip.on('pointerout', () => skip.setColor('#b3a2ac'));
    });
    this.trapButton();
  }

  /** Antes de decidir a noite, dá para deixar uma armadilha armada. */
  private trapButton(): void {
    const trap = trapTonight(this.run);
    const text = trap ? `${TRAPS[trap.kind].title}: ${nameOf(trap.targetId)}. Trocar` : 'Armar uma armadilha antes';
    this.put(button(this, CX, 362, 320, 34, text, () => this.chooseTrap(), { size: 16, tone: trap ? 'plain' : 'gold' }).root);
  }

  private chooseTrap(): void {
    if (this.leaving || this.decided) return;
    this.stage.removeAll(true);
    this.put(label(this, CX, 78, 'Uma por noite. De manhã, você vê o que ela apanhou.', { size: 19, color: UI.dim }).setOrigin(0.5, 0));
    TRAP_ORDER.forEach((kind: TrapKind, i) => {
      const { title, question, text, who, hint } = TRAPS[kind];
      const x = 150 + i * 250;
      this.put(panel(this, x - 118, 124, 236, 212));
      this.put(heading(this, x, 138, title, 23).setOrigin(0.5, 0));
      this.put(label(this, x, 174, question, { size: 16, wrap: 204, align: 'center', color: UI.gold, fontStyle: 'bold' }).setOrigin(0.5, 0));
      this.put(label(this, x, 218, text, { size: 16, wrap: 204, align: 'center' }).setOrigin(0.5, 0));
      const spent = usedLastNight(this.run, kind);
      const choose = this.put(button(this, x, 308, 190, 32, spent ? 'Usada ontem' : 'Escolher', () => this.pickPerson(who, hint, (npc) => {
        setTrap(this.run, kind, npc.id);
        this.keep();
        audio.chime();
        this.chooseAction();
      }), { size: 16, tone: 'gold' }).root);
      say(choose, () => (spent ? `${title}: usada ontem` : title), () => `${question} ${text}`);
      if (spent) choose.setAlpha(0.4).iterate((part: Phaser.GameObjects.GameObject) => part.disableInteractive?.());
    });
    this.put(button(this, CX, 362, 140, 30, 'Voltar', () => this.chooseAction(), { size: 15 }).root);
  }

  private pickPerson(title: string, hint: string, choose: (npc: NPCData) => void): void {
    this.stage.removeAll(true);
    this.put(label(this, CX, 76, title, { size: 21 }).setOrigin(0.5, 0));
    this.put(label(this, CX, 104, hint, { size: 16, color: UI.dim, wrap: 640, align: 'center' }).setOrigin(0.5, 0));
    const people = this.run.isPlayerTraitor() ? this.run.getAliveFaithfulNPCs() : this.run.aliveNPCs;
    const gap = Math.min(94, 740 / people.length);
    people.forEach((npc, i) => {
      const x = CX + (i - (people.length - 1) / 2) * gap;
      const frame = this.add.rectangle(x, 194, 74, 92, 0x0f0914).setStrokeStyle(2, UI.brass).setInteractive({ useHandCursor: true });
      frame.on('pointerover', () => frame.setStrokeStyle(3, this.run.isPlayerTraitor() ? 0xd8483c : 0xf0cd84));
      frame.on('pointerout', () => frame.setStrokeStyle(2, UI.brass));
      say(frame, () => npc.name);
      frame.on('pointerdown', () => choose(npc));
      this.put(frame);
      const face = this.put(new LivePortrait(this, x, 194, npc.id, 3));
      frame.on('pointerover', () => face.setMood('nervous'));
      frame.on('pointerout', () => face.setMood('neutral'));
      this.put(label(this, x, 244, npc.name, { size: 16, fontStyle: 'bold' }).setOrigin(0.5, 0));
    });
    if (!this.run.isPlayerTraitor()) this.put(button(this, CX, 296, 140, 30, 'Voltar', () => this.chooseAction(), { size: 15 }).root);
  }

  /** O Traidor vai pessoalmente, ou deixa a noite correr. */
  private choosePath(npc: NPCData): void {
    this.stage.removeAll(true);
    this.put(label(this, CX, 96, `${npc.name} está em algum lugar da casa.`, { size: 21 }).setOrigin(0.5, 0));
    this.put(label(this, CX, 128, 'Há outros acordados. Quem reconhecer você no caminho vai se lembrar amanhã. Sem jogar, a suspeita sobre você sobe um pouco mais.', { size: 16, color: UI.dim, wrap: 520, align: 'center' }).setOrigin(0.5, 0));
    this.put(button(this, CX, 214, 240, 42, 'Ir pelo escuro', () => this.walk({ kind: 'kill', targetId: npc.id }), { size: 18, tone: 'gold' }).root);
    this.put(button(this, CX, 262, 240, 32, 'Resolver sem jogar', () => this.resolve({ kind: 'kill', targetId: npc.id }), { size: 15 }).root);
  }

  private walk(errand: NightErrand): void {
    if (this.leaving || this.decided) return;
    this.leaving = this.decided = true;
    this.slip?.show(null);
    fadeOutTo(this, 'NightWalkScene', errand);
  }

  // --- Desfecho ---

  private resolve(action: NightAction): void {
    // Durante a transição os botões ainda recebem toque: a noite só acontece uma vez
    if (this.leaving || this.decided) return;
    this.decided = true;
    this.slip?.show(null);
    this.stage.removeAll(true);
    const result = resolveNight(this.run, action);
    this.keep(result);
    const film = () => playFilm(this, nightFilm(result.saved), () => this.showResult(result));
    if (!result.glass) {
      film();
      return;
    }
    const { glass } = result;
    watchGlass(this, glass, result.victimId !== null, (shape) => {
      if (shape) rememberShape(this.run, glass.night, shape);
      this.keep(result);
      film();
    });
  }

  private showResult(result: NightResult): void {
    if (result.saved) audio.stinger('victory');
    else audio.heartbeat();
    this.put(panel(this, 100, 96, 600, 176));
    const text = this.put(label(this, 126, 118, '', { size: 19, wrap: 548, lineSpacing: 4, color: result.saved ? UI.good : UI.text }));
    const typewriter = new Typewriter(this, text);
    let go: (() => void) | null = null;
    typewriter.play(result.message, undefined, () => {
      if (go) return;
      go = () => this.after(result.playerDead);
      this.put(button(this, CX, 306, 230, 40, result.playerDead ? 'A vela se apaga' : 'Amanhecer [E]', go, { tone: 'gold', size: 18 }).root);
    });
    const next = () => {
      if (!typewriter.skip()) go?.();
    };
    this.input.keyboard!.on('keydown-E', next);
    this.input.keyboard!.on('keydown-SPACE', next);
  }

  private after(playerDead: boolean): void {
    // Dois toques rápidos não podem virar o dia duas vezes
    if (this.leaving) return;
    this.leaving = true;
    const end = (won: boolean, reason: string) => playFilm(this, endingFilm(this.run, won), () => fadeOutTo(this, 'GameOverScene', { won, reason }));
    if (playerDead) {
      end(false, 'Você fez perguntas demais e saiu do quarto na noite errada.');
      return;
    }
    const outcome = this.run.outcome();
    const traitor = this.run.isPlayerTraitor();
    if (outcome) {
      end(outcome === 'victory', traitor ? 'Ao amanhecer, não restavam Fiéis para reagir. A mansão é sua.' : this.run.downfall());
      return;
    }
    if (this.run.day >= MAX_DAYS) {
      end(traitor, traitor ? 'A estrada reabriu e ninguém descobriu quem você é.' : 'A estrada reabriu. Entre os que partiram, havia um Traidor.');
      return;
    }
    advanceDay(this.run);
    this.run.bookmark = null;
    fadeOutTo(this, 'GameScene');
  }
}
