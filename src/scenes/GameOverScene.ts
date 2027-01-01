import Phaser from 'phaser';
import { ensurePortraits } from '../assets/portraits';
import { g, joinNames, nameOf } from '../data/npcs';
import { CRIMES } from '../data/crimes';
import { inRoom } from '../data/rooms';
import { UI, VIEW, WIDE } from '../design/constants';
import { defeatDrizzle, fadeOutTo, spawnDust, victoryRain } from '../design/effects';
import { openingFilm } from '../cinematics/films';
import { playFilm } from './CinematicScene';
import { audio } from '../systems/AudioSystem';
import { claimText } from '../systems/InterrogationSystem';
import { getRun, RunState, startNewRun } from '../systems/RunState';
import { chapterOf } from '../data/sagas';
import { finishChapter, newCampaign } from '../systems/Campaign';
import { clearSavedRun, loadCampaign, freshCase, loadCareer, loadDifficulty, recordResult, saveCampaign, saveNotes, slotOf } from '../systems/SaveSystem';
import { LivePortrait } from '../ui/LivePortrait';
import { solutionFilm } from '../cinematics/solution';
import { button, heading, label, panel, useLogicalView, vignette } from '../ui/kit';


/** Nota do caso: vencer pesa mais, depois acerto de voto, vidas salvas e rapidez. */
export function gradeRun(run: RunState, won: boolean): string {
  if (!won) return run.stats.rightVotes > 0 ? 'C' : 'D';
  if (run.isPlayerTraitor()) return run.getAliveTraitorNPCs().length > 0 ? 'S' : 'A';
  const score = 3 - run.stats.wrongVotes + run.stats.saved + (run.day <= 2 ? 1 : 0);
  return score >= 4 ? 'S' : score >= 2 ? 'A' : 'B';
}

export function shareText(run: RunState, won: boolean): string {
  const votes = run.notebook.councils
    .map((c) => (run.npc(c.eliminatedId)?.role === 'traitor' ? '🟥' : '⬜')).join('');
  return [
    `Entre Fiéis e Traidores, ${run.daily ? 'Caso do Dia' : run.venue === 'train' ? 'Noturno' : 'Caso'} nº ${run.seed}`,
    `${run.isPlayerTraitor() ? '🗡️ Traidor' : '🔍 Investigador'}: ${won ? 'venceu' : 'perdeu'} no dia ${run.day}, nota ${gradeRun(run, won)}${run.rules.difficulty === 'normal' ? '' : `, ${run.level.name}`}`,
    ...(votes ? [`Conselhos: ${votes}`] : []),
  ].join('\n');
}

export class GameOverScene extends Phaser.Scene {
  private won = false;
  private reason = '';

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: { won: boolean; reason: string }): void {
    this.won = data.won;
    this.reason = data.reason;
  }

  create(): void {
    const run = getRun();
    ensurePortraits(this);
    useLogicalView(this.cameras.main);
    clearSavedRun(slotOf(run));
    // A campanha tem o próprio placar
    const career = run.chapter === null ? recordResult(run.playerRole, this.won) : loadCareer(run.playerRole);
    if (run.chapter === 0 && (run.story?.saga ?? 'midnights') === 'midnights') saveNotes(false);
    if (run.chapter !== null) saveCampaign(finishChapter(loadCampaign(run.story?.saga) ?? newCampaign(), run, this.won));
    audio.startAmbient(this.won ? 'dawn' : 'ruin');
    audio.stinger(this.won ? 'victory' : 'defeat');

    this.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, this.won ? 0x15121a : 0x1a0a10).setOrigin(0);
    spawnDust(this, VIEW.w, VIEW.h, 12);
    vignette(this);
    if (this.won) victoryRain(this, VIEW.w);
    else defeatDrizzle(this, VIEW.w);

    heading(this, 32, 14, this.won ? 'Vitória' : 'Derrota', 48, this.won ? UI.gold : UI.danger);
    label(this, 34, 72, this.reason, { size: 18, wrap: 560 });
    heading(this, VIEW.w - 40, 10, gradeRun(run, this.won), 66, this.won ? UI.gold : UI.dim).setOrigin(1, 0);
    label(this, VIEW.w - 40, 84, 'nota do caso', { size: 14, color: UI.dim }).setOrigin(1, 0);

    this.drawCulprits(run);
    this.drawReconstruction(run);

    label(this, 34, 494, `${run.chapter !== null ? `Capítulo ${run.chapter + 1}` : `${run.daily ? 'Caso do Dia' : 'Caso'} nº ${run.seed}, ${run.level.name.toLowerCase()}`}`, { size: 16, color: UI.gold, fontStyle: 'bold' });
    label(this, 34, 514, run.chapter !== null ? `${chapterOf(run)!.title}, ${run.level.name.toLowerCase()}` : `${career.won} de ${career.played} vencidas, sequência de ${career.streak}`, { size: 14, color: UI.dim });
    const share = button(this, 372, 512, 190, 40, 'Copiar resultado', () => {
      const copied = () => (share.root.list[1] as Phaser.GameObjects.Text).setText('Copiado');
      navigator.clipboard?.writeText(shareText(run, this.won)).then(copied, () => {});
    }, { size: 16 });
    button(this, 541, 512, 134, 40, 'Início', () => fadeOutTo(this, 'BootScene'), { size: 16 });
    const again = () => {
      if (run.chapter !== null) {
        fadeOutTo(this, 'CampaignScene');
        return;
      }
      startNewRun(run.playerRole, { ...(run.venue === 'train' ? { venue: run.venue } : freshCase()), rules: { difficulty: loadDifficulty() } });
      playFilm(this, openingFilm(getRun()), () => fadeOutTo(this, 'GameScene'));
    };
    button(this, 696, 512, 160, 40, run.chapter === null ? 'Novo caso' : 'A história segue', again, { size: run.chapter === null ? 18 : 16, tone: 'gold' });
    this.input.keyboard!.once('keydown-ENTER', again);
  }

  private drawCulprits(run: RunState): void {
    panel(this, 24, 112, 204, 364);
    const traitors = run.roster.filter((n) => n.role === 'traitor');
    const alone = traitors.length === 1 && !run.isPlayerTraitor();
    heading(this, 126, 122, alone ? g(traitors[0], 'O Traidor', 'A Traidora') : 'Os Traidores', 22).setOrigin(0.5, 0);
    traitors.forEach((npc, i) => {
      const y = 202 + i * 138;
      this.add.rectangle(126, y, 74, 92, 0x0c0712).setStrokeStyle(2, 0xd8483c);
      const face = new LivePortrait(this, 126, y, npc.id, 3).setMood(this.won === run.isPlayerTraitor() ? 'smile' : 'angry');
      if (!run.isAlive(npc.id)) face.setTint(0x8a7480);
      label(this, 126, y + 48, `${npc.name}${run.isAlive(npc.id) ? '' : ' ✝'}`, { size: 17, fontStyle: 'bold' }).setOrigin(0.5, 0);
      label(this, 126, y + 66, run.grudgeOf(npc.id).title, { size: 13, color: UI.gold }).setOrigin(0.5, 0);
    });
    if (run.isPlayerTraitor()) label(this, 126, 346, 'e você.', { size: 20, color: UI.danger }).setOrigin(0.5, 0);
    else label(this, 126, 444, `Segredo inocente: ${joinNames(run.keepers.map((k) => k.npcId))}`, { size: 14, color: UI.dim, align: 'center' }).setOrigin(0.5, 0);
  }

  /** O que aconteceu de verdade, noite a noite, e onde estava a brecha. */
  private drawReconstruction(run: RunState): void {
    panel(this, 240, 112, 536, 364);
    heading(this, 260, 122, 'Reconstituição do caso', 22);
    const film = solutionFilm(run, this.won);
    if (film.length > 0) button(this, 706, 136, 116, 28, 'Ver em cena', () => playFilm(this, film, () => {}), { size: 14 });
    let y = 158;
    for (const night of run.nights.slice(-4)) {
      const crime = night.victimId ? `matou ${nameOf(night.victimId)}` : night.night === 0 ? CRIMES[run.crime].deed : 'atacou e fracassou';
      const lie = night.claims[night.culpritId];
      const witnesses = lie ? Object.values(night.claims).filter((c) => c.npcId !== lie.npcId && c.room === lie.room && !c.with.includes(lie.npcId)) : [];
      label(this, 260, y, `${night.night === 0 ? 'Véspera' : `Noite ${night.night}`}: ${nameOf(night.culpritId)} ${crime} ${inRoom(night.crimeRoom)}.`, {
        size: 16, fontStyle: 'bold', color: UI.gold,
      });
      const detail = !lie
        ? 'Você agiu sem deixar versão registrada.'
        : `Disse que estava ${claimText(lie)}. ` +
          (witnesses.length > 0 ? `${joinNames(witnesses.map((w) => w.npcId))} ${witnesses.length > 1 ? 'podiam' : 'podia'} desmentir.` : 'Ninguém podia desmentir com certeza.');
      const text = label(this, 260, y + 20, detail, { size: 15, wrap: 496, lineSpacing: 0 });
      y += 32 + text.height;
    }
    label(this, 260, 452, `Ações: ${run.stats.actions}    Contradições encontradas: ${run.stats.contradictions}    Vidas salvas: ${run.stats.saved}`, { size: 14, color: UI.dim });
  }
}
