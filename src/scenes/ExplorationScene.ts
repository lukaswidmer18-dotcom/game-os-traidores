import { tv } from '../remote/tv';
import type { WalkView } from '../remote/protocol';
import Phaser from 'phaser';
import { ensureCharacterArt } from '../assets/characterArt';
import { ensurePortraits } from '../assets/portraits';
import { ensureRuntimeTextures, surfaceOf, TEXTURE_KEYS } from '../assets/runtimeTextures';
import { RUGS } from '../data/layout';
import { onTrain } from '../data/venue';
import { ensureFurniture, furnitureKey } from '../assets/furnitureArt';
import { g as inflect, joinNames, nameOf, NPC_DATA, NPCData } from '../data/npcs';
import { heardUse } from '../systems/Household';
import { inRoom } from '../data/rooms';
import { BOND_EVENT, TIE_GRIEF, TIE_INTRO } from '../data/relations';
import { ARCHIVE, ARCHIVE_FINALE } from '../data/archive';
import { CRIMES } from '../data/crimes';
import { narration } from '../cinematics/narration';
import { playFilm } from './CinematicScene';
import { generateSpontaneousEvent } from '../data/spontaneousEvents';
import { chapterOf } from '../data/sagas';
import { withActions } from '../systems/Campaign';
import { STORY_DAYS } from '../data/storyDays';
import {
  CLUE_POSITIONS, DOOR_SIZE, GATED_DOORS, GatedDoor, getGatedDoorCenter, getNPCSpawnPosition,
  KEY_ITEMS, PLAYER_SPAWN, ROOMS, SECRET_LEVERS, SecretLever, WALL_THICKNESS, WORLD_HEIGHT, WORLD_WIDTH,
  OUTDOORS, SECRET_ROOMS,
} from '../data/world';
import { FONT, PALETTE, SPECTACLE, VIEW } from '../design/constants';
import { burst, fadeOutTo } from '../design/effects';
import { Lighting, roomAt } from '../design/Lighting';
import { NPC } from '../entities/NPC';
import { Player } from '../entities/Player';
import { audio } from '../systems/AudioSystem';
import { CutscenePlayer, CutsceneStep } from '../systems/CutscenePlayer';
import { Answer, ask, pendingConfidence, QuestionId, replyTo, verifyStory } from '../systems/InterrogationSystem';
import { DaySoFar, drawVisit, hearVisit, replyToVisit, Visit, visitDue } from '../systems/Visits';
import { enterCrime } from './CrimeViewScene';
import { bedOf, canPlant, plantIn, searched, searchLuggage } from '../systems/Search';
import { drawHappening, Happening, happeningDue, settleHappening } from '../systems/Happenings';
import { HappeningPanel } from '../ui/HappeningPanel';
import { canSend, errandDue, errandReport, foundOut, sendAlly, unspoken } from '../systems/Errands';
import { LAMP_LESSON } from '../data/lamp';
import { tracksTo, unseen } from '../systems/Lamp';
import { readChalk } from '../systems/Traps';
import { ExaminePanel } from '../ui/ExaminePanel';
import { HAIL } from '../data/visits';
import { explorationNote, listenNote, Note, VISIT_NOTE } from '../systems/Guide';
import { getRun, RunState } from '../systems/RunState';
import { DayMark, recap } from '../systems/Bookmark';
import { firstTime, notesFor, onAway, saveNotes, saveRun, unlockArchive } from '../systems/SaveSystem';
import { DialogueBox } from '../ui/DialogueBox';
import { HUD } from '../ui/HUD';
import { InterrogationPanel } from '../ui/InterrogationPanel';
import { houseEmitters } from '../world/emitters';
import { Clue, reword } from '../data/clues';
import { washAway, washingDue } from '../systems/Plans';
import { readPlace } from '../systems/Search';
import { Journal, JournalTab } from '../ui/Journal';
import { button, heading, label, useLogicalView, vignette } from '../ui/kit';
import { showClash } from '../ui/clash';
import { NoteSlip } from '../ui/NoteSlip';
import { MapPanel } from '../ui/MapPanel';
import { TrainMap } from '../ui/TrainMap';
import { TrainSide } from '../world/TrainSide';
import { PausePanel } from '../ui/PausePanel';
import { TouchControls } from '../ui/TouchControls';
import { DoorLeaves } from '../world/DoorLeaves';
import { NavGrid } from '../world/nav';
import { HouseLife } from '../world/HouseLife';
import { Weather } from '../world/Weather';
import { MansionMap } from '../world/MansionMap';
import { Torch } from '../world/Torch';
import { Relief } from '../world/Relief';

/** Zoom do mundo em pixels de tela: cada pixel de arte vira 4x4 no canvas de alta resolução. */
const WORLD_ZOOM = 2 * VIEW.scale;
const TALK_RANGE = 40;
/** Quanto tempo alguém segue o jogador antes de desistir e esperar. */
const PATIENCE = 22_000;

/** Algo no chão que se examina com E. */
interface Spot {
  id: string;
  x: number;
  y: number;
  hint: string;
  range: number;
  parts: Phaser.GameObjects.GameObject[];
  use: () => void;
}

export class ExplorationScene extends Phaser.Scene {
  private run!: RunState;
  private map!: MansionMap;
  private relief!: Relief;
  private torch!: Torch;
  /** O que o jogador decidiu sobre a lanterna; null, a casa decide. */
  private lampWish: boolean | null = null;
  private needsLamp = false;
  /** Pegadas que só aparecem na luz, e as marcas que ela ainda não achou. */
  private tracks: Array<{ x: number; y: number; ux: number; uy: number }> = [];
  private tracksDrawn!: Phaser.GameObjects.Graphics;
  private tracking = false;
  private marks: Array<{ clue: Clue; x: number; y: number; lit: number }> = [];
  private nav!: NavGrid;
  private lighting!: Lighting;
  private player!: Player;
  private doors!: DoorLeaves;
  private weather!: Weather;
  private lastPuff = 0;
  private lastHeard = 0;
  private veils: Phaser.GameObjects.Rectangle[] = [];
  private npcs: NPC[] = [];
  private spots: Spot[] = [];
  private doorBlockers = new Map<string, Phaser.GameObjects.GameObject[]>();

  private hud!: HUD;
  private touch!: TouchControls;
  private dialogueBox!: DialogueBox;
  private journal!: Journal;
  private conversation!: InterrogationPanel;
  private cutscene!: CutscenePlayer;
  private pause!: PausePanel;
  private councilButton: Phaser.GameObjects.Container | null = null;
  private atlas!: MapPanel | TrainMap;
  private side: TrainSide | null = null;
  private traveling = false;
  private uiCamera!: Phaser.Cameras.Scene2D.Camera;

  private nearNPC: NPC | null = null;
  private nearSpot: Spot | null = null;
  private asked = new Set<string>();
  /** O lugar guardado de onde este dia continua. */
  private resumed: DayMark | null = null;
  /** A abertura do dia já passou: antes disso não há lugar a guardar. */
  private opened = false;
  private actionsUsed = 0;
  private councilOpen = false;
  private leaving = false;
  private eventsFired = 0;
  private dayProgress = 0;
  private finale = false;
  /** Quem quer falar com o jogador agora, e o que veio dizer. */
  private visitor: { npc: NPC; visit: Visit; since: number; goal?: { x: number; y: number }; bubble: Phaser.GameObjects.Text } | null = null;
  private life!: HouseLife;
  private examine!: ExaminePanel;
  private happening!: HappeningPanel;
  private current: Happening | null = null;
  /** Alguém apagou as velas: vale até o Conselho. */
  private darkened = false;
  private today: DaySoFar = { made: 0, visitors: [] };
  private talkOpenedAt = 0;
  /** Bilhetes do primeiro capítulo. Nulo quando o jogador não precisa deles. */
  private slip: NoteSlip | null = null;
  private lesson: Note | null = null;
  private walked = 0;
  private bookRead = false;
  private visiting = false;
  private trail!: Phaser.GameObjects.Graphics;
  private arrow!: Phaser.GameObjects.Triangle;
  private arrowAt = 0;
  private arrowTo: { x: number; y: number } | null = null;
  private scenery: Phaser.GameObjects.Image[] = [];
  private culledAt: Phaser.Math.Vector2 | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.run = getRun();
    // O Phaser reaproveita a instância da cena entre os dias
    this.npcs = [];
    this.spots = [];
    this.doorBlockers.clear();
    this.nearNPC = null;
    this.nearSpot = null;
    this.resumed = this.run.bookmark?.scene === 'day' ? this.run.bookmark : null;
    this.opened = false;
    this.asked = new Set(this.resumed?.asked);
    this.actionsUsed = this.resumed?.used ?? 0;
    this.councilOpen = false;
    this.councilButton = null;
    this.leaving = false;
    this.traveling = false;
    this.eventsFired = this.resumed?.events ?? 0;
    this.dayProgress = this.actionsUsed / this.run.actionsPerDay;
    this.visitor = null;
    this.notice = null;
    this.today = this.resumed?.today ?? { made: 0, visitors: [] };
    saveRun(this.run, this.resumed);

    ensureRuntimeTextures(this);
    ensureFurniture(this);
    this.nav = new NavGrid(this.run.openedDoors, this.run.roster.length - this.run.aliveNPCs.length);
    ensurePortraits(this);
    ensureCharacterArt(this);
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.map = new MansionMap(this, this.run);
    const before = new Set(this.children.list);
    this.map.buildMap();
    // Peças soltas da casa: só as de perto da câmera são desenhadas
    this.scenery = (this.children.list as Phaser.GameObjects.Image[]).filter((o) => !before.has(o) && 'displayWidth' in o && o.x > 0 && o.displayWidth < 700);
    this.culledAt = null;
    this.setupGatedDoors();
    this.veils = [];
    this.hideSecretRooms();
    const start = this.resumed ? this.nav.nearestFree(this.resumed.at) : PLAYER_SPAWN;
    this.player = new Player(this, start.x, start.y);
    this.physics.add.collider(this.player.sprite, this.map.walls);
    this.doors = new DoorLeaves(this, this.run);
    this.weather = new Weather(this);
    this.side = onTrain() ? new TrainSide(this) : null;
    this.map.onSpawn = (obj) => this.claimWorld(obj);
    this.spawnNPCs();
    this.spawnClues();
    this.drawTrail();
    this.layMarks();
    this.spawnKeys();
    this.spawnDocument();
    for (const v of this.run.notebook.verifications) if (!v.done) this.spawnVerification(v.id);
    this.drawCrimeScene();
    this.placeLuggage();
    if (!this.run.isPlayerTraitor()) this.markScene();
    this.relief = new Relief(this, this.map, this.npcs.length + 1);
    this.torch = new Torch(this, this.map, this.doors, this.player);
    const world = [...this.children.list];

    this.lighting = new Lighting(this, this.map.lights, this.map.beams, this.run.rules.dark);
    vignette(this).setDepth(-40);
    this.hud = new HUD(this, () => this.toggleJournal('board'), () => this.toggleMap(), () => this.togglePause());
    this.touch = new TouchControls(this, () => this.pressAction(), () => this.toggleLamp());
    this.dialogueBox = new DialogueBox(this, VIEW.w, VIEW.h);
    const claimUI = (objs: Phaser.GameObjects.GameObject[]) => this.claimUI(objs);
    this.journal = new Journal(this, this.run, claimUI, (clue) => {
      this.journal.close();
      this.examine.askOwner(clue, (note) => {
        this.toast(note);
        this.refreshDay();
      });
    });
    this.conversation = new InterrogationPanel(this, this.run, {
      ask: (npc, question) => this.handleAsk(npc, question),
      hearVisit: (visit) => this.withClash(visit.npcId, () => hearVisit(this.run, visit)),
      replyToVisit: (visit, reply) => this.withClash(visit.npcId, () => replyToVisit(this.run, visit, reply)),
      send: (npc, kind, target) => {
        audio.chime();
        const answer = sendAlly(this.run, npc.id, kind, target, this.actionsUsed);
        this.refreshDay();
        return answer;
      },
      canAct: () => this.actionsUsed < this.run.actionsPerDay,
      reply: (npc, reply) => {
        const answer = replyTo(this.run, npc, reply);
        if (!answer.free) this.spendAction();
        // Respondida a pergunta do capítulo, o assunto fica para amanhã
        this.asked.add(`${npc.id}:us`);
        if (reply === 'truth') audio.stinger('discovery');
        else audio.heartbeat();
        this.refreshDay();
        return answer;
      },
      isAsked: (npcId, question) =>
        question === 'alliance' && this.run.allies.has(npcId) && !this.run.isPlayerTraitor() ? !canSend(this.run, npcId) && !foundOut(this.run, npcId)
          : (question === 'alliance' && (this.run.allies.has(npcId) || this.isPartner(npcId))) || this.asked.has(`${npcId}:${question}`),
      onClose: () => {
        this.frameTalk(false);
        this.visiting = false;
        this.refreshDay();
      },
    }, claimUI);
    this.examine = new ExaminePanel(this, this.run, claimUI);
    this.happening = new HappeningPanel(this, (choice) => {
      if (choice.cost) this.spendAction();
      const outcome = settleHappening(this.run, this.current!, choice.id);
      if (outcome.bonus) this.actionsUsed = Math.max(0, this.actionsUsed - 1);
      if (outcome.dark) this.goDark();
      for (const id of outcome.gone ?? []) this.removeSpot(id, PALETTE.particle.cluePickup);
      this.refreshDay();
      return outcome;
    }, () => {
      // O trem só parte depois que o jogador volta a bordo
      if (this.current?.id === 'station') this.side?.ride(1, 3800);
      this.current = null;
      this.refreshDay();
    }, claimUI);
    this.cutscene = new CutscenePlayer(this, claimUI);
    this.pause = new PausePanel(this, () => (this.keep() ? 'Partida salva neste lugar.' : 'O seu lugar fica guardado sozinho.'), claimUI, () => { this.leaving = true; });
    this.atlas = new (onTrain() ? TrainMap : MapPanel)(this, this.run, {
      people: () => (this.run.rules.dark || this.darkened ? [] : this.npcs.map((n) => ({ id: n.data.id, roomId: roomAt(n.x, n.y)?.id ?? n.roomId }))),
      here: () => roomAt(this.player.x, this.player.y)?.id ?? '',
      me: () => this.player,
      whispering: () => this.life.whispering(),
      waiting: () => this.visitor?.visit.npcId ?? this.lesson?.people?.[0] ?? null,
      waitingText: (name) => (this.visitor ? `${name} quer falar com você.` : `O bilhete manda procurar ${name}.`),
      travel: (roomId) => this.travel(roomId),
    }, claimUI);

    this.lesson = null;
    this.walked = 0;
    this.bookRead = this.visiting = false;
    this.arrowTo = null;
    this.arrow = this.add.triangle(0, 0, 0, 12, 7, 0, 14, 12, 0xffe7ac).setStrokeStyle(1.5, 0x33201a).setDepth(8.5).setVisible(false);
    world.push(this.arrow);
    this.slip = notesFor(this.run) ? new NoteSlip(this, { x: 12, y: 46, w: 252, depth: 22, side: -1 }, () => {
      saveNotes(false);
      this.slip?.show(null);
      this.slip = this.lesson = null;
      this.refreshDay();
    }, claimUI) : null;

    this.setupCameras(world);
    this.current = null;
    this.darkened = false;
    if (this.resumed?.dark) this.goDark();
    this.life = new HouseLife(this, this.run, this.npcs, {
      nav: this.nav,
      player: () => this.player,
      busy: () => this.busy(),
      actions: () => ({ used: this.actionsUsed, max: this.run.actionsPerDay }),
      engaged: (npc) => npc === this.visitor?.npc || npc === this.nearNPC,
      quiet: () => this.visitor !== null || this.leaving || (this.slip !== null && this.run.day === 1),
      claimWorld: (object) => this.claimWorld(object),
      claimUI: (object) => this.claimUI(object),
      toast: (text) => this.toast(text),
      heard: (chat, note) => this.dialogueBox.show(`Você ouviu ${joinNames(chat.ids)}`, `${note} ${heardUse(chat)} A conversa inteira está no Livro.`),
      changed: () => this.refreshDay(),
      chatsMade: this.resumed?.chats,
    });
    this.setupInput();
    this.refreshDay();
    this.scheduleHouseLife();
    onAway(this, () => this.keep());
    this.time.addEvent({ delay: 4000, loop: true, callback: () => this.keep() });
    if (this.resumed) this.comeBack(this.resumed);
    else this.startDay();
  }

  // --- Câmeras: uma para o mundo, outra fixa para a interface ---

  private setupCameras(world: Phaser.GameObjects.GameObject[]): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT).setZoom(WORLD_ZOOM);
    cam.startFollow(this.player.sprite, true, 0.12, 0.12);
    const worldSet = new Set(world);
    cam.ignore(this.children.list.filter((obj) => !worldSet.has(obj)));
    this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height, false, 'ui');
    useLogicalView(this.uiCamera);
    this.uiCamera.ignore(world);
  }

  private claimUI(objs: Phaser.GameObjects.GameObject | Phaser.GameObjects.GameObject[]): void {
    this.cameras.main.ignore(objs);
  }

  private claimWorld<T extends Phaser.GameObjects.GameObject | Phaser.GameObjects.GameObject[]>(objs: T): T {
    this.uiCamera?.ignore(objs);
    return objs;
  }

  // --- Abertura do dia ---

  /** Retoma o dia no meio: sem abertura, com um lembrete do que já se sabe. */
  private comeBack(mark: DayMark): void {
    this.opened = true;
    const npc = mark.visit && this.npcs.find((n) => n.data.id === mark.visit!.npcId);
    if (npc) this.summon(npc, mark.visit!);
    this.cameras.main.centerOn(this.player.x, this.player.y);
    audio.startAmbient('day');
    this.placeSounds();
    this.dialogueBox.show('Onde você parou', recap(this.run, mark.used));
  }

  private startDay(): void {
    const begin = () => {
      this.opened = true;
      const cam = this.cameras.main;
      // Pular a abertura não interrompe sozinho o movimento em curso
      cam.panEffect.reset();
      cam.zoomEffect.reset();
      cam.setZoom(WORLD_ZOOM);
      cam.centerOn(this.player.x, this.player.y);
      cam.startFollow(this.player.sprite, true, 0.12, 0.12);
      audio.startAmbient('day');
      this.placeSounds();
      this.showBanner();
      const story = STORY_DAYS[this.run.day - 1];
      const partner = this.run.isPlayerTraitor() ? this.run.getAliveTraitorNPCs()[0] : undefined;
      this.dialogueBox.show(
        this.run.isPlayerTraitor() ? 'Voz interior' : 'O que se sabe',
        this.briefing(this.run.isPlayerTraitor() ? story.traitor : story.investigator) +
          (partner && this.run.day === 1 ? ` ${partner.name} é ${inflect(partner, 'seu cúmplice', 'sua cúmplice')}.` : ''),
      );
    };

    const home: CutsceneStep = { caption: '', panTo: { x: this.player.x, y: this.player.y, duration: 1300 }, zoomTo: { zoom: WORLD_ZOOM, duration: 1300 }, hold: 100 };
    const record = this.run.lastNight;
    const room = ROOMS.find((r) => r.id === record.crimeRoom)!;
    const scene = this.crimeSpot();
    const victim = this.run.lastNightVictim;
    const cam = this.cameras.main;

    if (this.run.day === 1) {
      cam.stopFollow();
      cam.setZoom(WORLD_ZOOM * (onTrain() ? 0.9 : 0.65)).centerOn(PLAYER_SPAWN.x, PLAYER_SPAWN.y + 44);
      this.cutscene.play([
        { caption: this.run.chapter === null ? CRIMES[this.run.crime].morning : chapterOf(this.run)!.morning, panTo: { ...scene, duration: 1800 }, zoomTo: { zoom: WORLD_ZOOM, duration: 1800 }, hold: 1500 },
        home,
      ], begin);
      return;
    }
    if (!victim) {
      this.cutscene.play([{ caption: 'Todos desceram para o café. Pela primeira vez, ninguém faltou.', hold: 2200 }], begin);
      return;
    }
    cam.stopFollow();
    this.cutscene.play([
      { caption: 'Ao amanhecer, um grito.', hold: 1100 },
      { caption: `${victim.name} foi ${inflect(victim, 'encontrado', 'encontrada')} sem vida ${inRoom(room.id)}.`, panTo: { ...scene, duration: 1600 }, hold: 1700 },
      home,
    ], begin);
  }

  /** O texto que abre o dia: o capítulo, o laço do jogador e quem se perdeu. */
  private briefing(plain: string): string {
    const { run } = this;
    const chapter = chapterOf(run);
    const { npcId, kind } = run.tie;
    if (run.day === 1) return chapter ? withActions(chapter.opening, run.actionsPerDay) : `${CRIMES[run.crime][run.isPlayerTraitor() ? 'traitor' : 'investigator']} ${TIE_INTRO[kind].replace('{nome}', nameOf(npcId))}`;
    const parts = [plain];
    if (chapter && run.day === 2) parts.unshift(chapter.second);
    if (run.lastNight.victimId === npcId && !run.isPlayerTraitor()) parts.unshift(TIE_GRIEF[kind].replace('{nome}', nameOf(npcId)));
    return parts.join(' ');
  }

  private showBanner(): void {
    const banner = heading(this, VIEW.w / 2, VIEW.h * 0.3, this.run.day === 1 && this.run.chapter !== null ? chapterOf(this.run)!.title : this.run.day === 1 ? CRIMES[this.run.crime].title : STORY_DAYS[this.run.day - 1].title, 40).setOrigin(0.5).setDepth(15).setAlpha(0);
    this.claimUI(banner);
    this.tweens.add({ targets: banner, alpha: 1, duration: 450, hold: 1700, yoyo: true, onComplete: () => banner.destroy() });
  }

  // --- Vida da casa ---

  private scheduleHouseLife(): void {
    this.time.addEvent({ delay: 600, loop: true, callback: () => this.guideVisitor() });
    this.time.addEvent({
      delay: 26000, repeat: 2,
      callback: () => {
        // No primeiro dia dos bilhetes a casa fica quieta: uma coisa de cada vez
        if (this.busy() || this.eventsFired >= 3 || this.life.chatPlace() !== null || (this.slip && this.run.day === 1)) return;
        this.eventsFired++;
        if (this.revealBond()) return;
        const event = generateSpontaneousEvent(this.run.aliveNPCs, this.run.rng);
        for (const { npcId, delta } of event.suspicion) this.run.addSuspicion(npcId, delta);
        audio.blip();
        this.run.logEvent(event.text);
        this.toast(event.text);
      },
    });
    this.time.addEvent({
      delay: 19000, loop: true,
      callback: () => {
        if (this.run.day % 2 === 0 || Math.random() < 0.35) {
          this.lighting.lightning();
          this.time.delayedCall(500 + Math.random() * 900, () => audio.thunder());
        }
      },
    });
  }

  /** Às vezes o que se flagra não é crime, é a vida dos outros. */
  private revealBond(): boolean {
    const { run } = this;
    const hidden = run.relations.filter((r) => !run.notebook.bonds.includes(r.a) && run.isAlive(r.a) && run.isAlive(r.b));
    if (hidden.length === 0 || !run.rng.chance(0.5)) return false;
    const relation = run.rng.pick(hidden);
    run.notebook.learnBond(relation.a, relation.b);
    const text = BOND_EVENT[relation.bond].replace('{a}', nameOf(relation.a)).replace('{b}', nameOf(relation.b)).replace('{assunto}', relation.topic);
    audio.blip();
    run.logEvent(text);
    this.toast(text);
    return true;
  }

  /** A pessoa larga o que faz e vem. */
  private summon(npc: NPC, visit: Visit): void {
    const bubble = this.claimWorld(label(this, npc.x, npc.y - 32, HAIL[visit.npcId] ?? 'Ei!', {
      size: 13, color: '#1a1020', fontStyle: 'bold', backgroundColor: '#ffe7ac', padding: { x: 5, y: 1 },
    }).setOrigin(0.5, 1).setDepth(9));
    this.visitor = { npc, visit, since: this.time.now, bubble };
    this.life.cancel(npc);
    npc.release();
    npc.pace = 84;
    audio.knock(1);
    this.refreshDay();
  }

  /** Um Traidor aproveita que você está longe. O barulho entrega o cômodo. */
  private hearWashing(): void {
    const washed = washAway(this.run, roomAt(this.player.x, this.player.y)?.id ?? '');
    if (!washed) return;
    this.removeSpot(washed.gone, 0x8fc7ff);
    this.spawnClue(washed.left);
    audio.creak();
    this.run.logEvent(washed.text);
    this.toast(washed.text);
  }

  private goDark(): void {
    this.darkened = true;
    this.lighting.blackout();
  }

  /** No meio do dia, uma coisa interrompe tudo. No primeiro dia dos bilhetes, não. */
  private interruptDay(): boolean {
    if (this.slip && this.run.day === 1) return false;
    if (this.visitor || this.life.chatPlace() || !happeningDue(this.run, this.actionsUsed)) return false;
    this.current = drawHappening(this.run);
    if (!this.current) return false;
    this.player.freeze();
    audio.stinger('discovery');
    this.cameras.main.shake(180, 0.003);
    if (this.current.id === 'station') {
      this.side?.ride(0, 900);
      audio.toll();
    }
    this.happening.open(this.current);
    return true;
  }

  /** Alguém tem um motivo para procurar o jogador: atravessa a casa até ele. */
  private guideVisitor(): void {
    if (this.busy() || this.interruptDay()) return;
    if (washingDue(this.run, this.actionsUsed)) this.hearWashing();
    // Recado de aliado não conta como visita, mas também não corta uma conversa às escondidas
    const news = !this.visitor && !this.life.chatPlace() ? errandDue(this.run, this.actionsUsed) : undefined;
    const messenger = news && this.npcs.find((n) => n.data.id === news.allyId);
    if (news && messenger) this.summon(messenger, errandReport(this.run, news));
    if (!this.visitor) {
      // Quem está aprendendo primeiro procura os outros; depois é procurado
      if (this.slip && this.run.day === 1 && this.run.notebook.confronted.length === 0 && this.actionsUsed < 5) return;
      // Uma coisa de cada vez: ninguém interrompe quem está à escuta
      if (this.life.chatPlace()) return;
      if (!visitDue(this.run, this.today.made, this.actionsUsed)) return;
      const visit = drawVisit(this.run, this.today);
      this.today.made++;
      this.today.clash = undefined;
      this.today.clue = false;
      const npc = visit && this.npcs.find((n) => n.data.id === visit.npcId);
      if (!visit || !npc) return;
      this.today.visitors.push(visit.npcId);
      this.summon(npc, visit);
    }
    if (!this.visitor) return;
    const { npc, goal, since } = this.visitor;
    if (npc === this.nearNPC) {
      this.meetVisitor();
      return;
    }
    // Desistiu de seguir: fica à espera, com o aviso no mapa
    if (this.time.now - since > PATIENCE) {
      npc.pace = 34;
      if (!npc.traveling) npc.hold(0, 1);
      return;
    }
    if (goal && npc.traveling && Phaser.Math.Distance.BetweenPoints(goal, this.player) < 30) return;
    let path = this.nav.path(npc, this.player);
    if (path.length === 0) return;
    path = this.shortcut(npc, path);
    const room = roomAt(this.player.x, this.player.y) ?? ROOMS.find((r) => r.id === npc.roomId)!;
    npc.roomId = room.id;
    this.visitor.goal = { x: this.player.x, y: this.player.y };
    npc.travelAlong(path, room);
  }

  /** Ninguém precisa esperar a pessoa atravessar a mansão: o trecho fora da tela é cortado. */
  private shortcut(npc: NPC, path: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> {
    const view = Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(this.cameras.main.worldView), 36, 44);
    if (view.contains(npc.x, npc.y)) return path;
    const points = [{ x: npc.x, y: npc.y }, ...path];
    for (let i = points.length - 1; i > 0; i--) {
      const [near, far] = [points[i], points[i - 1]];
      const steps = Math.max(1, Math.ceil(Phaser.Math.Distance.BetweenPoints(near, far) / 12));
      for (let s = 0; s <= steps; s++) {
        const x = Phaser.Math.Linear(near.x, far.x, s / steps);
        const y = Phaser.Math.Linear(near.y, far.y, s / steps);
        if (view.contains(x, y)) continue;
        npc.placeAt(x, y);
        return points.slice(i);
      }
    }
    return path;
  }

  private meetVisitor(): void {
    const { npc, visit, bubble } = this.visitor!;
    this.visitor = null;
    npc.pace = 34;
    npc.release();
    bubble.destroy();
    this.talkTo(npc, visit);
  }

  private talkTo(npc: NPC, visit?: Visit): void {
    if (this.life.chatting(npc)) this.life.interrupt();
    this.life.cancel(npc);
    npc.face(this.player.x - npc.x, this.player.y - npc.y);
    this.today.last = npc.data.id;
    this.talkOpenedAt = this.time.now;
    this.player.freeze();
    this.hud.setHint('');
    npc.setLit(false);
    this.visiting = Boolean(visit) && this.slip !== null && firstTime('visita');
    npc.speak(2600);
    this.conversation.open(npc.data, visit);
    this.frameTalk(true);
  }

  /** Um aviso por vez: o novo toma o lugar do anterior. */
  private notice: Phaser.GameObjects.Text | null = null;

  private toast(text: string): void {
    this.notice?.destroy();
    const t = label(this, VIEW.w / 2, 70, text, { size: 16, backgroundColor: '#160e1c', padding: { x: 14, y: 8 }, wrap: 520, align: 'center' })
      .setOrigin(0.5, 0).setDepth(14).setAlpha(0);
    this.notice = t;
    this.claimUI(t);
    this.tweens.add({ targets: t, alpha: 0.96, y: 78, duration: 300, hold: 4600, yoyo: true, onComplete: () => t.destroy() });
  }

  private spawnNPCs(): void {
    for (const data of this.run.aliveNPCs) {
      const saved = this.resumed?.guests[data.id];
      const pos = this.nav.nearestFree(saved ?? getNPCSpawnPosition(data));
      const npc = new NPC(this, pos.x, pos.y, data, (from, to) => this.nav.path(from, to));
      const room = ROOMS.find((r) => r.id === (saved?.room ?? data.startRoom))!;
      npc.roomId = room.id;
      if (this.run.isTaken(data.id)) npc.sprite.setTint(0x7c86a8);
      npc.startWander(room);
      this.npcs.push(npc);
    }
  }

  // --- Pontos de interesse ---

  /** Marcador flutuante com halo. A cor diz o tipo: dourado é pista, azul é verificação. */
  private addSpot(id: string, x: number, y: number, texture: string, color: number, hint: string, use: () => void): void {
    const marker = this.add.image(x, y, texture).setDepth(5.9);
    const halo = this.add.circle(x, y, 17, color, 0.12).setDepth(2);
    this.tweens.add({ targets: marker, y: y - 5, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: halo, alpha: 0.32, scale: 1.3, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Brilho que pisca no canto do objeto
    const glint = this.add.star(x + 6, y - 7, 4, 1, 4, 0xffffff).setDepth(5.95).setScale(0);
    this.tweens.add({ targets: glint, scale: 1, angle: 90, duration: 260, yoyo: true, repeat: -1, repeatDelay: 1500 + Math.random() * 900 });
    const light = { x, y, radius: 34, color: 'fire' as const, strength: 0.75, roomId: roomAt(x, y)?.id ?? '' };
    // Na casa às escuras a pista não ilumina nada: é preciso chegar perto
    if (!this.run.rules.dark) this.map.lights.push(light);
    this.claimWorld([marker, halo, glint]);
    this.spots.push({ id, x, y, hint, range: 30, parts: [marker, halo, glint], use });
  }

  private removeSpot(id: string, color: number): void {
    const spot = this.spots.find((s) => s.id === id);
    if (!spot) return;
    this.spots = this.spots.filter((s) => s !== spot);
    const light = this.map.lights.findIndex((l) => l.x === spot.x && l.y === spot.y && l.radius === 34);
    if (light >= 0) this.map.lights.splice(light, 1);
    for (const part of spot.parts) {
      this.tweens.killTweensOf(part);
      part.destroy();
    }
    this.claimWorld(burst(this, spot.x, spot.y, SPECTACLE.burstCount, color));
    this.nearSpot = null;
  }

  private spawnClues(): void {
    for (const clue of this.run.clueSystem.getAvailable(this.run.day)) this.spawnClue(clue);
  }

  private spawnClue(clue: Clue): void {
    const destroy = this.run.isPlayerTraitor();
    const pos = clue.trap === 'flour' ? this.nav.bedside(bedOf(this.run, clue.about!)) : CLUE_POSITIONS[clue.id] && !onTrain() ? this.nav.nearestFree(CLUE_POSITIONS[clue.id]) : this.spotIn(clue.room, clue.id);
    const icon = clue.trap ? 'shoes' : clue.lost ? 'trinket' : clue.count !== undefined ? 'cup' : clue.not?.length ? 'paper' : clue.names ? 'paper' : clue.traits.length > 1 ? 'cloak' : clue.traits[0].kind;
    this.addSpot(clue.id, pos.x, pos.y, TEXTURE_KEYS[icon], 0xffd257, destroy ? '[E] recolher o rastro' : '[E] examinar', () => {
      if (!this.spendAction()) return;
      this.run.clueSystem.collect(clue.id);
      reword(clue);
      this.today.clue = true;
      this.removeSpot(clue.id, PALETTE.particle.cluePickup);
      audio.chime();
      this.cameras.main.shake(80, 0.003);
      if (clue.id === tracksTo(this.run)?.id || clue.id.startsWith('clue_lamp')) this.tracks = [];
      if (clue.lost) this.examine.askOwner(clue, (note) => {
        this.toast(note);
        this.refreshDay();
      });
      else if (clue.trap) this.readTrap(clue);
      else if (clue.count !== undefined) this.dialogueBox.show('O que o cômodo conta', `${clue.description} ${readPlace(this.run, clue)}`);
      else if (clue.lamp) this.dialogueBox.show('Fim das pegadas', firstTime('lanterna') ? `${clue.description} ${LAMP_LESSON}` : clue.description);
      else this.dialogueBox.show(destroy ? 'Rastro recolhido' : clue.not?.length ? 'Pista: quem não foi' : 'Pista', clue.description);
      this.refreshDay();
    });
  }

  /** Deixa no lugar o que só a lanterna vai mostrar. */
  private layMarks(): void {
    this.lampWish = null;
    this.needsLamp = this.tracking = false;
    this.tracksDrawn = this.add.graphics().setDepth(-6.85);
    this.marks = unseen(this.run).map((clue) => ({ clue, ...this.spotIn(clue.room, clue.id), lit: 0 }));
    const end = tracksTo(this.run);
    this.tracks = end ? this.footsteps(this.nav.nearestFree(this.crimeSpot()), this.spotIn(end.room, end.id)) : [];
  }

  /** Uma pegada a cada passo, alternando os pés, pelo caminho que a pessoa faria. */
  private footsteps(from: { x: number; y: number }, to: { x: number; y: number }): Array<{ x: number; y: number; ux: number; uy: number }> {
    const out: Array<{ x: number; y: number; ux: number; uy: number }> = [];
    let last = from;
    let gone = 0;
    for (const point of [...this.nav.path(from, to), to]) {
      const d = Phaser.Math.Distance.BetweenPoints(last, point);
      const [ux, uy] = d > 0 ? [(point.x - last.x) / d, (point.y - last.y) / d] : [0, 0];
      for (let at = 13 - gone; at <= d; at += 13) {
        const side = out.length % 2 ? 4 : -4;
        out.push({ x: last.x + ux * at - uy * side, y: last.y + uy * at + ux * side + 8, ux, uy });
      }
      gone = (gone + d) % 13;
      last = point;
    }
    return out;
  }

  /** O feixe acende as pegadas que toca e, com um instante de atenção, revela uma marca. */
  private searchByLamp(delta: number): void {
    const g = this.tracksDrawn.clear();
    if (this.torch.power < 0.3) return;
    let seen = 0;
    for (const p of this.tracks) {
      const light = this.torch.reaches(p) ? this.torch.on({ x: p.x, y: p.y - 6 }) : 0;
      if (light < 0.04) continue;
      seen++;
      g.fillStyle(0xd6f1ff, 0.85 * light).fillEllipse(p.x, p.y, 3.4 + Math.abs(p.ux) * 3.6, 3.4 + Math.abs(p.uy) * 3.6);
      g.fillStyle(0xd6f1ff, 0.6 * light).fillCircle(p.x - p.ux * 5, p.y - p.uy * 5, 1.5);
    }
    if (seen > 3 && !this.tracking) {
      this.tracking = true;
      audio.blip();
      this.refreshDay();
    }
    if (this.busy()) return;
    for (const mark of this.marks) {
      const light = this.torch.reaches(mark) ? this.torch.on(mark) : 0;
      mark.lit = light > 0.25 ? mark.lit + delta : 0;
      if (mark.lit < 450) continue;
      this.marks = this.marks.filter((m) => m !== mark);
      mark.clue.hidden = false;
      this.spawnClue(mark.clue);
      this.claimWorld(burst(this, mark.x, mark.y, SPECTACLE.burstCount, 0xd6f1ff));
      audio.blip();
      this.toast('A luz mostrou alguma coisa.');
      return;
    }
  }

  private toggleLamp(): void {
    if (this.busy() || !this.opened) return;
    this.lampWish = !(this.lampWish ?? this.needsLamp);
    if (this.lampWish) audio.latch();
    else audio.snuff();
  }

  private readTrap(clue: Clue): void {
    const before = this.run.stats.contradictions;
    const note = readChalk(this.run, clue);
    if (this.run.stats.contradictions > before) audio.contradiction();
    this.dialogueBox.show('A sua armadilha', `${clue.description} ${note}`.trim());
    this.tweens.add({ targets: this.trail, alpha: 0, duration: 2600 });
  }

  /** O giz desenha no chão o caminho da cama até onde a pessoa passou a noite. */
  private drawTrail(): void {
    const clue = this.run.clueSystem.getAvailable(this.run.day).find((c) => c.trap === 'chalk');
    this.trail = this.add.graphics().setDepth(-6.9);
    const spot = clue && this.spots.find((s) => s.id === clue.id);
    if (!clue || !spot) return;
    const from = this.nav.bedside(bedOf(this.run, clue.about!));
    for (const { x, y, ux, uy } of this.footsteps(from, spot)) {
      this.trail.fillStyle(0xf4f0ff, 0.85).fillEllipse(x, y, 3 + Math.abs(ux) * 3, 3 + Math.abs(uy) * 3).fillStyle(0xf4f0ff, 0.6).fillCircle(x - ux * 4.5, y - uy * 4.5, 1.3);
    }
  }

  /** Posição estável dentro do cômodo, derivada do id e afastada das paredes. */
  private spotIn(roomId: string, id: string): { x: number; y: number } {
    const room = ROOMS.find((r) => r.id === roomId)!;
    const hash = [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 7);
    return this.nav.nearestFree({ x: room.x + 34 + (hash % (room.w - 68)), y: room.y + 58 + ((hash * 7) % (room.h - 100)) });
  }

  private spawnVerification(id: string): void {
    const v = this.run.notebook.verifications.find((x) => x.id === id)!;
    const pos = this.spotIn(v.room, id);
    this.addSpot(id, pos.x, pos.y, TEXTURE_KEYS.lens, 0x8fc7ff, `[E] verificar a história de ${nameOf(v.npcId)}`, () => {
      if (!this.spendAction()) return;
      const text = verifyStory(this.run, id);
      this.removeSpot(id, v.holds ? 0xa5dba0 : 0xff6655);
      if (v.holds) audio.chime(true);
      else audio.contradiction();
      this.dialogueBox.show(v.holds ? 'História confirmada' : 'Outra mentira', text);
      this.refreshDay();
    });
  }

  private spawnKeys(): void {
    for (const item of KEY_ITEMS) {
      if (this.run.items.has(item.id)) continue;
      const at = this.nav.nearestFree(item);
      this.addSpot(item.id, at.x, at.y, TEXTURE_KEYS.key, 0xd8a838, '[E] pegar', () => {
        this.run.items.add(item.id);
        this.removeSpot(item.id, 0xd8a838);
        audio.chime(true);
        this.run.logEvent(`Você encontrou: ${item.name}.`);
        this.dialogueBox.show(item.name, item.description);
      });
    }
  }

  private crimeSpot(): { x: number; y: number } {
    const room = ROOMS.find((r) => r.id === this.run.lastNight.crimeRoom)!;
    return this.nav.nearestFree({ x: room.x + room.w / 2, y: room.y + room.h * 0.73 });
  }

  private drawCrimeScene(): void {
    const victim = this.run.lastNightVictim;
    if (!victim) {
      if (this.run.day === 1) this.drawFirstScene();
      return;
    }
    const { x, y } = this.crimeSpot();
    // Silhueta de giz no chão
    const chalk = this.add.graphics({ x, y }).setDepth(-5);
    chalk.fillStyle(0x3a0d12, 0.6).fillEllipse(0, 4, 48, 20);
    chalk.lineStyle(2, 0xe8e0d0, 0.8).strokeCircle(-16, 0, 6);
    chalk.beginPath();
    chalk.moveTo(-10, -3).lineTo(8, -5).lineTo(20, -10).moveTo(8, -5).lineTo(10, 5).lineTo(22, 8).moveTo(10, 5).lineTo(-10, 4).moveTo(-4, 4).lineTo(-8, 14);
    chalk.strokePath();
    this.add.text(x, y + 20, victim.name, { fontFamily: FONT.title, fontSize: '13px', color: '#e0b0b0', stroke: '#000', strokeThickness: 3 })
      .setResolution(FONT.resolution * 2).setOrigin(0.5).setDepth(-5);
  }

  /** O que o crime da véspera deixou no chão. */
  private drawFirstScene(): void {
    const { x, y } = this.crimeSpot();
    const mark = this.add.graphics({ x, y }).setDepth(-5);
    switch (this.run.crime) {
      case 'poison':
        mark.fillStyle(0x5e1426, 0.75).fillEllipse(0, 4, 40, 15).fillEllipse(20, 9, 16, 7).fillStyle(0x8f2440, 0.6).fillEllipse(-5, 3, 20, 7);
        mark.fillStyle(0xc8d2e6, 0.9).fillRect(13, -4, 10, 3).fillRect(8, -5, 5, 5).fillRect(23, -6, 2, 7);
        break;
      case 'arson':
        mark.fillStyle(0x0c080c, 0.8).fillEllipse(0, 0, 84, 40).fillStyle(0x2a1c1c, 0.8).fillEllipse(8, 3, 52, 22);
        for (let i = 0; i < 9; i++) {
          const ember = this.add.rectangle(x - 34 + ((i * 29) % 68), y - 10 + ((i * 13) % 22), 2, 2, 0xff8a3a).setDepth(-4.9);
          this.tweens.add({ targets: ember, alpha: 0.15, duration: 600 + i * 90, yoyo: true, repeat: -1 });
        }
        break;
      case 'blackmail':
        for (let i = 0; i < 12; i++) mark.fillStyle([0xf4ead2, 0x8a2434, 0xd6a548, 0xc8d2e0][i % 4], 0.95).fillRect(-26 + ((i * 23) % 54), -8 + ((i * 11) % 20), 5 + (i % 3), 6);
        break;
      case 'kidnap':
        mark.lineStyle(3, 0x1a1014, 0.55).lineBetween(-30, -4, 34, 6).lineBetween(-28, 4, 36, 14);
        mark.fillStyle(0x8a6428, 1).fillRect(-6, -8, 14, 3).fillRect(-6, 3, 14, 3).fillStyle(0x3a2a20, 1).fillRect(-4, -5, 10, 8);
        break;
      case 'stoker':
        for (let i = 0; i < 16; i++) mark.fillStyle(i % 3 ? 0x17151c : 0x3c3a46, 0.95).fillRect(-30 + ((i * 23) % 60), -8 + ((i * 11) % 20), 4 + (i % 3), 3);
        mark.fillStyle(0x9a6a3e, 1).fillRect(-16, 0, 30, 2).fillStyle(0x8a929e, 1).fillRect(14, -3, 10, 8);
        break;
      case 'brake':
        mark.fillStyle(0x54654c, 0.9).fillEllipse(-16, 2, 34, 15).fillStyle(0x8a929e, 1).fillRect(4, -1, 24, 2).fillStyle(0x7a4028, 1).fillRect(28, -3, 7, 6);
        for (let i = 0; i < 12; i++) mark.fillStyle(0xffe8a8, 0.9).fillRect(2 + ((i * 17) % 30), 4 + ((i * 7) % 9), 1, 1);
        break;
      default:
        break;
    }
  }

  /** A cena do crime, em primeira pessoa. Dá para voltar o dia todo; a lupa é que só serve uma vez. */
  private markScene(): void {
    const at = this.crimeSpot();
    const spot = this.nav.nearestFree({ x: at.x + 30, y: at.y + 8 });
    this.addSpot('cena', spot.x, spot.y, TEXTURE_KEYS.lens, 0xd8683c, '[E] olhar a cena de perto', () => {
      enterCrime(this, this.run, () => this.spendAction(), (note) => {
        if (note) {
          this.today.clue = true;
          this.toast(note);
        }
        this.refreshDay();
      });
    });
  }

  // --- Malas ---

  /** A mala de cada um ao lado da cama. Sem brilho: é preciso saber que se quer olhar. */
  private placeLuggage(): void {
    const colors = [0x6b3a24, 0x3a4a5e, 0x5e2a34, 0x4a5a38];
    this.run.roster.forEach((npc, i) => {
      const { x, y } = this.nav.bedside(bedOf(this.run, npc.id));
      const bag = this.add.graphics({ x, y: y + 9 }).setDepth(4.2);
      bag.fillStyle(0x000000, 0.35).fillEllipse(0, 5, 18, 5).fillStyle(colors[i % 4], 1).fillRect(-8, -5, 16, 10);
      bag.fillStyle(0xffffff, 0.14).fillRect(-8, -5, 16, 2).fillStyle(0xd6a548, 1).fillRect(-5, -1, 2, 3).fillRect(3, -1, 2, 3).lineStyle(1, 0x1a0f14, 1).strokeRect(-8, -5, 16, 10).lineBetween(-3, -7, 3, -7);
      const spot: Spot = { id: `mala_${npc.id}`, x, y: y + 6, range: 17, parts: [], hint: '', use: () => this.openLuggage(npc) };
      Object.defineProperty(spot, 'hint', { get: () => this.luggageHint(npc) });
      this.spots.push(spot);
    });
  }

  private luggageHint(npc: NPCData): string {
    if (searched(this.run, npc.id)) return `A mala de ${npc.name}. Você já mexeu nela hoje.`;
    if (canPlant(this.run) && !this.isPartner(npc.id)) return `[E] plantar uma prova na mala de ${npc.name} (1 ação)`;
    return `[E] abrir a mala de ${npc.name} (1 ação)${this.watchers().length > 0 ? ', com gente olhando' : ''}`;
  }

  /** Quem está no cômodo, perto o bastante para notar. */
  private watchers(): NPC[] {
    const here = roomAt(this.player.x, this.player.y)?.id;
    return this.npcs.filter((n) => roomAt(n.x, n.y)?.id === here && Phaser.Math.Distance.BetweenPoints(n, this.player) < 150);
  }

  private openLuggage(npc: NPCData): void {
    if (searched(this.run, npc.id) || !this.spendAction()) return;
    const noticed = this.watchers().length > 0;
    const plant = canPlant(this.run) && !this.isPartner(npc.id) && this.run.isAlive(npc.id);
    const { text, note } = plant ? plantIn(this.run, npc.id, noticed) : searchLuggage(this.run, npc.id, noticed);
    audio.latch();
    if (noticed) audio.heartbeat();
    this.dialogueBox.show(`A mala de ${npc.name}`, `${text} ${note}`);
    this.refreshDay();
  }

  // --- O documento do Arquivo ---

  /** Um papel fora do lugar: não gasta ação, mas pede que se explore a casa. */
  private spawnDocument(): void {
    const { document: paper } = this.run;
    if (!paper || this.run.items.has('documento')) return;
    const at = this.spotIn(paper.room, 'documento');
    this.addSpot('documento', at.x, at.y, TEXTURE_KEYS.paper, 0xc8b8ff, '[E] ler o papel velho', () => {
      const page = ARCHIVE[paper.page];
      this.run.items.add('documento');
      this.removeSpot('documento', 0xc8b8ff);
      unlockArchive(paper.page);
      audio.stinger('discovery');
      this.run.logEvent(`Arquivo Velhart, ${paper.page + 1} de ${ARCHIVE.length}: ${page.title}.`);
      this.dialogueBox.show(`Arquivo Velhart, ${paper.page + 1} de ${ARCHIVE.length}: ${page.title}`, page.text);
      if (paper.page === ARCHIVE.length - 1) this.finale = true;
    });
  }

  /** Fecha o último documento: a história de fundo se revela. */
  private showFinale(): void {
    this.finale = false;
    this.leaving = true;
    playFilm(this, [narration(ARCHIVE_FINALE, { ex: NPC_DATA[0], taken: [] })], () => {
      this.leaving = false;
      audio.startAmbient('day');
    });
  }

  // --- Mapa e viagem ---

  private toggleMap(): void {
    if (this.examine.isVisible() || this.happening.isVisible() || this.leaving || this.traveling || this.cutscene.active || this.conversation.isVisible() || this.journal.isVisible() || this.pause.isVisible()) return;
    if (this.dialogueBox.isVisible()) this.dialogueBox.hide();
    this.atlas.toggle();
  }

  /** Um corte curto no escuro. Andar não gasta ação, então viajar também não. */
  private travel(roomId: string): void {
    const room = ROOMS.find((r) => r.id === roomId)!;
    const cam = this.cameras.main;
    this.traveling = true;
    audio.latch();
    cam.fadeOut(190, 5, 2, 10);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const at = this.life.quietSpot(roomId) ?? this.nav.nearestFree({ x: room.x + room.w / 2, y: room.y + room.h * 0.62 });
      this.player.sprite.setPosition(at.x, at.y);
      cam.centerOn(at.x, at.y);
      audio.step(surfaceOf(roomId), 0.5, 0);
      cam.fadeIn(260, 5, 2, 10);
      this.traveling = false;
    });
  }

  // --- Portas condicionadas ---

  private setupGatedDoors(): void {
    for (const door of GATED_DOORS) {
      if (this.run.openedDoors.has(door.id)) continue;
      const { x, y } = getGatedDoorCenter(door);
      const horizontal = door.side === 'top' || door.side === 'bottom';
      const blocker = this.add.tileSprite(x, y, horizontal ? DOOR_SIZE : WALL_THICKNESS, horizontal ? WALL_THICKNESS : DOOR_SIZE, furnitureKey('wall')).setDepth(-7);
      if (door.kind === 'locked') blocker.setTint(0x9a6a3a);
      this.physics.add.existing(blocker, true);
      this.map.walls.add(blocker);
      const visuals: Phaser.GameObjects.GameObject[] = [blocker];
      if (door.kind === 'locked') {
        visuals.push(this.add.rectangle(x, y, 6, 7, 0xd8a838).setDepth(-6), this.add.rectangle(x, y + 1, 2, 3, 0x1a1408).setDepth(-6));
      }
      this.doorBlockers.set(door.id, visuals);
    }
  }

  /** Porão e Cripta ficam no breu até alguém abrir um caminho: segredo não se vê pela parede. */
  private hideSecretRooms(): void {
    if (this.run.openedDoors.size > 0) return;
    for (const room of ROOMS.filter((r) => SECRET_ROOMS.has(r.id))) {
      this.veils.push(this.add.rectangle(room.x - 5, room.y + 5, room.w + 10, room.h, 0x0b0812).setOrigin(0).setDepth(7));
    }
  }

  private openDoor(door: GatedDoor): void {
    this.run.openedDoors.add(door.id);
    this.tweens.add({ targets: this.veils, alpha: 0, duration: 900 });
    this.veils = [];
    for (const visual of this.doorBlockers.get(door.id) ?? []) {
      if (visual instanceof Phaser.GameObjects.TileSprite) this.map.walls.remove(visual, true, true);
      else visual.destroy();
    }
    this.doorBlockers.delete(door.id);
    const { x, y } = getGatedDoorCenter(door);
    this.claimWorld(burst(this, x, y, SPECTACLE.burstCount, 0xd8b868));
    this.cameras.main.shake(180, 0.0035);
    audio.creak(true);
    audio.stinger('discovery');
    this.run.logEvent(door.openText);
    this.dialogueBox.show('Descoberta', door.openText);
    this.refreshDay();
  }

  private nearbyDoor(): { door: GatedDoor; lever?: SecretLever } | null {
    const near = (x: number, y: number, r: number) => Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < r;
    for (const door of GATED_DOORS) {
      if (this.run.openedDoors.has(door.id)) continue;
      const lever = SECRET_LEVERS.find((l) => l.doorId === door.id);
      if (lever && near(lever.x + 8, lever.y, 36)) return { door, lever };
      const center = getGatedDoorCenter(door);
      if (door.kind === 'locked' && near(center.x, center.y, 44)) return { door };
    }
    return null;
  }

  // --- Entrada ---

  private setupInput(): void {
    const keys = this.input.keyboard!;
    keys.addCapture('TAB');
    keys.on('keydown-E', () => this.pressAction());
    keys.on('keydown-SPACE', () => !this.cutscene.active && this.pressAction());
    keys.on('keydown-Q', () => this.toggleMap());
    keys.on('keydown-L', () => this.toggleLamp());
    keys.on('keydown-J', () => this.toggleJournal('board'));
    keys.on('keydown-C', () => this.toggleJournal('clues'));
    keys.on('keydown-TAB', () => this.goToCouncil());
    keys.on('keydown-M', () => this.toast(audio.toggleMuted() ? 'Som desligado. M liga de novo.' : 'Som ligado.'));
    keys.on('keydown-ESC', () => {
      if (this.examine.isVisible()) this.examine.close();
      else if (this.atlas.isVisible()) this.atlas.close();
      else if (this.pause.isVisible()) this.pause.close();
      else if (this.conversation.isVisible()) this.conversation.close();
      else if (this.journal.isVisible()) this.journal.close();
      else if (this.dialogueBox.isVisible()) this.dialogueBox.hide();
      else this.togglePause();
    });
    this.input.on('pointerdown', () => {
      if (this.dialogueBox.isVisible() && !this.journal.isVisible() && !this.conversation.isVisible()) this.dialogueBox.hide();
    });
  }

  private togglePause(): void {
    if (this.leaving || this.traveling || this.cutscene.active) return;
    if (this.dialogueBox.isVisible()) this.dialogueBox.hide();
    this.pause.toggle();
  }

  // --- O lugar guardado ---

  /**
   * Guarda a partida com o lugar exato. Durante a abertura do dia ou no meio de
   * uma pergunta que espera resposta, vale o último lugar guardado.
   */
  private keep(): boolean {
    if (!this.opened || this.leaving || this.cutscene.active || this.conversation.isAwaiting() || this.current) return false;
    const { x, y } = this.player;
    saveRun(this.run, {
      scene: 'day', at: { x: Math.round(x), y: Math.round(y) }, room: roomAt(x, y)?.id ?? 'hall',
      used: this.actionsUsed, asked: [...this.asked], events: this.eventsFired, chats: this.life.chatsDone(), dark: this.darkened || undefined, today: this.today, visit: this.visitor?.visit,
      guests: Object.fromEntries(this.npcs.map((n) => [n.data.id, { x: Math.round(n.x), y: Math.round(n.y), room: n.roomId }])),
    });
    return true;
  }

  /** O que o celular mostra enquanto se anda. Nulo quando há algo aberto por cima. */
  remoteWalk(): WalkView | null {
    const words = this.hud.words();
    return this.opened && !this.busy() ? { ...words, goal: this.slip?.text || words.goal, lamp: this.lampWish ?? this.needsLamp, council: !!this.councilButton, day: true } : null;
  }

  private busy(): boolean {
    return this.leaving || this.traveling || this.atlas.isVisible() || this.examine.isVisible() || this.happening.isVisible() || this.cutscene.active || this.dialogueBox.isVisible() || this.journal.isVisible() || this.conversation.isVisible() || this.pause.isVisible();
  }

  private toggleJournal(tab: JournalTab): void {
    if (this.examine.isVisible() || this.happening.isVisible() || this.leaving || this.traveling || this.atlas.isVisible() || this.cutscene.active || this.conversation.isVisible()) return;
    if (this.journal.isVisible()) {
      this.journal.close();
      this.refreshDay();
      return;
    }
    if (this.dialogueBox.isVisible()) this.dialogueBox.hide();
    if (this.run.notebook.claims.length > 1) this.bookRead = true;
    this.journal.open(tab);
  }

  private pressAction(): void {
    if (this.examine.isVisible() || this.happening.isVisible() || this.leaving || this.traveling || this.atlas.isVisible() || this.cutscene.active || this.journal.isVisible() || this.pause.isVisible()) return;
    if (this.dialogueBox.isVisible()) {
      this.dialogueBox.hide();
      return;
    }
    if (this.conversation.isVisible()) {
      // Quem vem até você pode chegar no instante em que se aperta E
      if (this.time.now - this.talkOpenedAt > 700) this.conversation.close();
      return;
    }
    if (this.nearSpot) {
      this.nearSpot.use();
      return;
    }
    if (this.nearNPC) {
      if (this.nearNPC === this.visitor?.npc) this.meetVisitor();
      else this.talkTo(this.nearNPC);
      return;
    }
    const near = this.nearbyDoor();
    if (!near) return;
    if (near.lever || (near.door.keyId && this.run.items.has(near.door.keyId))) this.openDoor(near.door);
    else this.dialogueBox.show('Porta trancada', near.door.lockedHint);
  }

  // --- Loop ---

  private cullScenery(): void {
    const { centerX, centerY, width, height } = this.cameras.main.worldView;
    if (this.culledAt && Math.hypot(this.culledAt.x - centerX, this.culledAt.y - centerY) < 40) return;
    this.culledAt = new Phaser.Math.Vector2(centerX, centerY);
    for (const piece of this.scenery) {
      if (piece.active) piece.setVisible(Math.abs(piece.x - centerX) < (width + piece.displayWidth) / 2 + 110 && Math.abs(piece.y - centerY) < (height + piece.displayHeight) / 2 + 110);
    }
  }

  update(time: number, delta: number): void {
    const target = this.actionsUsed / this.run.actionsPerDay;
    this.dayProgress += (target - this.dayProgress) * Math.min(1, delta / 1500);
    // Atrás de um painel, o botão só espiava pela borda
    this.councilButton?.setVisible(!this.busy());
    this.cullScenery();
    this.shine(delta);
    this.lighting.update(this.cameras.main, this.player, this.dayProgress, time);
    this.relief.update(this.lighting, this.player, this.npcs);

    audio.listen(this.player.x, this.player.y, roomAt(this.player.x, this.player.y)?.id ?? '');
    if (!this.cutscene.active) this.hearSteps(time);
    this.doors.update(this.player, this.npcs);
    this.weather.update(this.cameras.main.worldView);
    this.side?.update(delta);

    this.teach(time);
    if (this.finale && !this.busy()) this.showFinale();
    this.hud.showGoal(!this.busy());
    if (this.busy()) {
      this.life.rest();
      this.player.freeze();
      if (!this.cutscene.active) this.hud.setHint('');
      return;
    }
    this.player.update(delta, this.touch.stick);
    this.walked += (this.player.body.velocity.length() * delta) / 1000;
    if (this.player.body.velocity.lengthSq() > 0) {
      audio.footstep(this.surfaceAt(this.player.x, this.player.y), this.player.running);
      if (this.player.running && time - this.lastPuff > 130) this.puff(time);
    }
    this.lookAround();
    this.life.update(time);
    this.visitor?.bubble.setPosition(this.visitor.npc.x, this.visitor.npc.y - 32);
    this.hud.drawDots(this.player, this.run.rules.dark || this.darkened ? [] : this.npcs.map((n) => ({ x: n.x, y: n.y, color: n.data.color })));
  }

  /** Onde não há velas, a lanterna sai do cinto: casa apagada ou do lado de fora. */
  private shine(delta: number): void {
    const here = roomAt(this.player.x, this.player.y);
    const needs = this.lighting.isDark || OUTDOORS.has(here?.id ?? '');
    // Mudou a luz em volta: a escolha anterior não vale mais
    if (needs !== this.needsLamp) this.lampWish = needs ? null : this.lampWish;
    this.needsLamp = needs;
    const held = this.opened && (this.lampWish ?? needs);
    this.torch.update(delta, held, this.busy());
    this.lighting.torch = this.torch;
    this.lighting.lantern = 1 - 0.55 * this.torch.power;
    this.searchByLamp(delta);
    if (this.torch.power > 0.5 && !this.busy()) for (const npc of this.npcs) if (this.torch.on(npc) > 0.45) npc.dazzle(this.player);
  }

  /** Tapete por cima do piso abafa o passo. */
  private surfaceAt(x: number, y: number): ReturnType<typeof surfaceOf> {
    const room = roomAt(x, y);
    if (!room) return 'wood';
    const rug = RUGS[room.id];
    if (rug && Math.abs(x - room.x - rug.x) < rug.w / 2 && Math.abs(y + 12 - room.y - rug.y) < rug.h / 2) return 'carpet';
    return surfaceOf(room.id);
  }

  private placeSounds(): void {
    audio.setEmitters(houseEmitters());
  }

  /** Ouvem-se os passos de quem anda no mesmo cômodo ou logo do outro lado da porta. */
  private hearSteps(time: number): void {
    if (time - this.lastHeard < 330) return;
    this.lastHeard = time;
    const here = roomAt(this.player.x, this.player.y);
    for (const npc of this.npcs) {
      const distance = Phaser.Math.Distance.Between(npc.x, npc.y, this.player.x, this.player.y);
      if (!npc.traveling || distance > 170) continue;
      const near = 1 - distance / 170;
      audio.step(this.surfaceAt(npc.x, npc.y), near * (roomAt(npc.x, npc.y) === here ? 0.26 : 0.08), (npc.x - this.player.x) / 150);
    }
  }

  private puff(time: number): void {
    this.lastPuff = time;
    const dust = this.claimWorld(this.add.ellipse(this.player.x + Math.random() * 6 - 3, this.player.y + 14, 6, 4, 0xd8c8b8, 0.4).setDepth(4));
    this.tweens.add({ targets: dust, scale: 2, alpha: 0, y: dust.y - 5, duration: 380, onComplete: () => dust.destroy() });
  }

  /** Aproxima a câmera e deixa os dois visíveis acima da caixa de fala. */
  private frameTalk(on: boolean): void {
    const cam = this.cameras.main;
    cam.zoomTo(on ? WORLD_ZOOM * 1.35 : WORLD_ZOOM, 420, 'Sine.easeInOut', true);
    cam.setFollowOffset(0, on ? -42 : 0);
  }

  private lookAround(): void {
    const distance = (o: { x: number; y: number }) => Phaser.Math.Distance.Between(o.x, o.y, this.player.x, this.player.y);
    const nearest = [...this.npcs].sort((a, b) => distance(a) - distance(b))[0];
    this.nearNPC = nearest && distance(nearest) < TALK_RANGE ? nearest : null;
    const here = roomAt(this.player.x, this.player.y);
    if (here) {
      this.hud.setRoom(here.label);
      if (!this.run.visited.has(here.id)) {
        this.run.visited.add(here.id);
        this.hud.drawRooms(this.run.openedDoors, this.run.lastNight.crimeRoom, this.run.visited);
        audio.blip();
      }
    }
    for (const npc of this.npcs) {
      npc.setProximityVisible(npc === this.nearNPC);
      npc.setLit(roomAt(npc.x, npc.y) === here);
    }
    if (this.run.rules.dark) {
      for (const s of this.spots) for (const part of s.parts) (part as Phaser.GameObjects.Image).setVisible(distance(s) < 62 || this.torch.on(s) > 0.2);
    }
    this.nearSpot = this.spots.find((s) => distance(s) < s.range) ?? null;

    const door = this.nearSpot || this.nearNPC ? null : this.nearbyDoor();
    this.hud.setHint(
      this.nearSpot?.hint
        ?? (this.nearNPC ? this.talkHint(this.nearNPC) : null)
        ?? (door ? (door.lever || this.run.items.has(door.door.keyId ?? '') ? door.door.unlockHint : '[E] porta trancada') : this.tracks.length > 0 && !this.tracking && here?.id === this.run.lastNight.crimeRoom && this.torch.power < 0.3
          ? (this.touch.enabled || tv.paired ? 'Acenda a lanterna e olhe o chão' : '[L] acender a lanterna e olhar o chão') : ''),
    );
  }

  private talkHint(npc: NPC): string {
    const doing = this.life.doing(npc);
    return doing ? `${npc.data.name} ${doing}. [E] falar` : `[E] falar com ${npc.data.name}`;
  }

  // --- Ações do dia ---

  private spendAction(): boolean {
    if (this.actionsUsed >= this.run.actionsPerDay) {
      this.dialogueBox.show('O dia acabou', 'Todos se dirigem à Mesa do Conselho. Não há tempo para mais nada.');
      return false;
    }
    this.actionsUsed++;
    this.run.stats.actions++;
    return true;
  }

  private handleAsk(npc: NPCData, question: QuestionId): Answer {
    if (this.actionsUsed >= this.run.actionsPerDay) return { text: `"Agora não. Já estão chamando para o Conselho."`, free: true };
    const pending = this.run.notebook.verifications.length;
    const answer = this.withClash(npc.id, () => ask(this.run, npc, question));
    if (!answer.free) {
      this.spendAction();
      if (question !== 'confront') this.asked.add(`${npc.id}:${question}`);
    }
    const fresh = this.run.notebook.verifications[pending];
    if (fresh) this.spawnVerification(fresh.id);
    this.refreshDay();
    return answer;
  }

  /** Se a conversa abriu uma contradição nova, a tela parte ao meio. */
  private withClash(npcId: string, talk: () => Answer): Answer {
    const { notebook } = this.run;
    const before = notebook.conflicts().length;
    const answer = talk();
    const all = notebook.conflicts();
    if (all.length > before) {
      audio.contradiction();
      const mine = all.filter((c) => c.a === npcId || c.b === npcId);
      const clash = mine[mine.length - 1] ?? all[all.length - 1];
      this.today.clash = clash;
      showClash(this, clash, (objs) => this.claimUI(objs));
    }
    this.refreshDay();
    return answer;
  }

  private isPartner(npcId: string): boolean {
    return this.run.isPlayerTraitor() && this.run.npc(npcId)?.role === 'traitor';
  }

  private refreshDay(): void {
    const left = this.run.actionsPerDay - this.actionsUsed;
    this.hud.setDay(this.run.day);
    this.hud.setClueCount(this.run.clueSystem.getCollected().length);
    this.hud.setThreat(this.run.playerThreat, this.run.isPlayerTraitor());
    this.hud.setActions(left, this.run.actionsPerDay);
    audio.setTension(1 - left / this.run.actionsPerDay);
    this.hud.drawRooms(this.run.openedDoors, this.run.lastNight.crimeRoom, this.run.visited);
    this.hud.setGoal(this.goal(left));
    if (this.actionsUsed >= 3 && !this.councilOpen) {
      this.councilOpen = true;
      const b = button(this, VIEW.w / 2, VIEW.h - 26, 236, 34, 'Ir ao Conselho [Tab]', () => this.goToCouncil(), { tone: 'gold' });
      b.root.setDepth(8);
      this.claimUI(b.root);
      this.councilButton = b.root;
    }
  }

  /** Mostra o bilhete do momento e aponta o caminho até quem ele cita. */
  private teach(time: number): void {
    if (!this.slip || this.cutscene.active || this.leaving) {
      this.arrow.setVisible(false);
      return;
    }
    if (time - this.arrowAt > 350) {
      this.arrowAt = time;
      const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Phaser.Math.Distance.BetweenPoints(a, this.player) - Phaser.Math.Distance.BetweenPoints(b, this.player);
      const clues = this.spots.filter((s) => this.run.clueSystem.getAvailable(this.run.day).some((c) => c.id === s.id)).filter((s) => this.nav.path(this.player, s).length > 0);
      // Enquanto ninguém falou, o bilhete não troca de nome a cada passo
      const first = this.lesson?.id === 'alibi' ? this.lesson.people?.[0] : undefined;
      const voices = this.life.chatPlace();
      const next = this.dialogueBox.isVisible() && !this.lesson ? null : this.visiting ? VISIT_NOTE : voices ? listenNote(inRoom(voices.room)) : explorationNote(this.run, {
        touch: this.touch.enabled || tv.paired, moved: this.walked > 70, bookRead: this.bookRead, actionsLeft: this.run.actionsPerDay - this.actionsUsed,
        nearest: this.conversation.isVisible() ? this.today.last ?? null : first ?? [...this.npcs].sort(near)[0]?.data.id ?? null, clueLeft: clues.length > 0,
        talkingTo: this.conversation.isVisible() ? this.today.last : null,
      });
      if (next?.id !== this.lesson?.id) {
        this.lesson = next;
        this.refreshDay();
      }
      this.lesson = next;
      this.slip.show(next);
      const goals = next?.people ? this.npcs.filter((n) => next.people!.includes(n.data.id))
        : next?.spot === 'clue' ? clues : next?.spot === 'verify' ? this.spots.filter((s) => s.id.startsWith('verify_')) : [];
      const goal = [...goals].sort(near)[0];
      const path = goal && Phaser.Math.Distance.BetweenPoints(goal, this.player) > 46 ? this.nav.path(this.player, goal) : [];
      this.arrowTo = path.find((p) => Phaser.Math.Distance.BetweenPoints(p, this.player) > 30) ?? path[path.length - 1] ?? null;
    }
    const on = this.arrowTo !== null && !this.busy();
    this.arrow.setVisible(on);
    if (!on) return;
    const angle = Phaser.Math.Angle.BetweenPoints(this.player, this.arrowTo!);
    const reach = 34 + Math.sin(time / 160) * 3;
    this.arrow.setPosition(this.player.x + Math.cos(angle) * reach, this.player.y + Math.sin(angle) * reach).setRotation(angle + Math.PI / 2);
  }

  /** Um passo de cada vez: o objetivo ensina o ciclo sem tutorial separado. */
  private goal(left: number): string {
    if (this.lesson) return '';
    const book = this.run.notebook;
    if (left <= 0) return 'O dia acabou. Vá ao Conselho.';
    if (this.visitor) return `${nameOf(this.visitor.visit.npcId)} quer falar com você.`;
    const voices = this.life?.hint();
    if (voices) return voices;
    if (this.run.isPlayerTraitor()) {
      const known = book.claims.filter((c) => c.night === this.run.lastNight.night).length;
      if (known < 3) return 'Pergunte onde as pessoas estavam. Seu álibi precisa ser um cômodo vazio.';
      return this.spots.some((s) => s.id.startsWith('clue_scene') || s.id.startsWith('clue_trail'))
        ? 'Recolha os rastros dourados: o que sobrar vai à mesa do Conselho.'
        : 'Descubra em quem o grupo já não confia. É essa pessoa que deve cair.';
    }
    const mute = this.run.errands.map((e) => e.allyId).find((id) => unspoken(this.run, id));
    if (mute) return `${nameOf(mute)} morreu com um recado para você. Procure na mala, ${inRoom(bedOf(this.run, mute).room)}.`;
    if (!this.run.level.guidance) return 'Compare as versões no Livro. Ninguém vai fazer isso por você.';
    if (this.tracking && this.tracks.length > 0) return 'Siga as pegadas. Elas só aparecem na luz da lanterna.';
    const chalk = this.run.clueSystem.getAvailable(this.run.day).find((c) => c.trap === 'chalk' && c.night === this.run.lastNight.night);
    if (chalk && left > 0) return `O giz sai da cama de ${nameOf(chalk.about!)}, ${inRoom(bedOf(this.run, chalk.about!).room)}. Siga as marcas.`;
    const { exId } = this.run.story ?? {};
    if (exId && this.run.isAlive(exId) && this.actionsUsed >= 2 && pendingConfidence(this.run, exId)) return `${nameOf(exId)} quer falar com você. O mapa mostra onde.`;
    const pending = book.verifications.find((v) => !v.done);
    if (pending) return `Verifique ${inRoom(pending.room)}: a nova história de ${nameOf(pending.npcId)} é verdade?`;
    const open = this.run.aliveNPCs.find((n) => book.confrontable(n.id));
    if (open) return `Há uma contradição em aberto. Confronte ${open.name}.`;
    const known = book.claims.filter((c) => c.night === this.run.lastNight.night).length;
    if (known < 4) return `Pergunte onde cada um estava ${this.run.day === 1 ? 'na véspera' : 'na noite passada'}. Compare no Livro.`;
    return 'Examine os rastros dourados e compare os traços com o Livro.';
  }

  private goToCouncil(): void {
    if (!this.councilOpen || this.busy()) return;
    this.leaving = true;
    fadeOutTo(this, 'CouncilScene');
  }
}
