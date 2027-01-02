import { say, asTable } from '../remote/names';
import Phaser from 'phaser';
import { portraitKey } from '../assets/portraits';
import { Clue, clueOrigin } from '../data/clues';
import { g, joinNames, nameOf } from '../data/npcs';
import { bondLabel, tieLabel } from '../data/relations';
import { inRoom, roomShort, toRoom } from '../data/rooms';
import { SHAPE_TEXT } from '../data/traps';
import { TRAIT_KINDS, TRAIT_LABEL } from '../data/traits';
import { UI, VIEW, WIDE } from '../design/constants';
import { audio } from '../systems/AudioSystem';
import { memoryLine } from '../systems/Memory';
import { RunState } from '../systems/RunState';
import { passageTitle, tally, tallyText } from '../systems/Line';
import { ownerCheck, placeCheck } from '../systems/Search';
import { sameShape } from '../systems/Traps';
import { button, heading, label, panel } from './kit';

export type JournalTab = 'board' | 'clues' | 'people' | 'diary';

const TABS: Array<{ id: JournalTab; text: string }> = [
  { id: 'board', text: '1  Quadro de álibis' },
  { id: 'clues', text: '2  Pistas e relatos' },
  { id: 'people', text: '3  Laços e motivos' },
  { id: 'diary', text: '4  Diário e votos' },
];
const KEYS = ['ONE', 'TWO', 'THREE', 'FOUR'];
const X = 24;
const Y = 24;
const W = VIEW.w - 48;
const H = VIEW.h - 48;
const TRAIT_SHORT: Record<string, string> = {
  escuro: 'cabelo escuro', castanho: 'cabelo castanho', grisalho: 'cabelo grisalho', botas: 'botas', sapatos: 'sapatos',
  destra: 'mão direita', canhota: 'mão esquerda', tabaco: 'tabaco', lavanda: 'lavanda', canela: 'canela',
};

/** O caderno do jogador. Mostra o que foi dito, e pinta de vermelho o que não fecha. */
export class Journal {
  private root: Phaser.GameObjects.Container | null = null;
  private shade: Phaser.GameObjects.Rectangle | null = null;
  private handlers: Array<() => void> = [];
  private tab: JournalTab = 'board';
  private page = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly run: RunState,
    private readonly claimUI: (objs: Phaser.GameObjects.GameObject[]) => void = () => {},
    /** Rever de quem é um objeto. Só na exploração. */
    private readonly onOwner?: (clue: Clue) => void,
    private readonly depth = 24,
  ) {}

  isVisible(): boolean {
    return this.root !== null;
  }

  open(tab: JournalTab = this.tab): void {
    this.close();
    this.tab = tab;
    this.page = 0;
    this.shade = this.scene.add.rectangle(WIDE.x, 0, WIDE.w, VIEW.h, 0x05020a, 0.7).setOrigin(0).setDepth(this.depth).setInteractive();
    this.claimUI([this.shade]);
    KEYS.forEach((key, i) => {
      const handler = () => this.show(TABS[i].id);
      this.scene.input.keyboard!.on(`keydown-${key}`, handler);
      this.handlers.push(() => this.scene.input.keyboard!.off(`keydown-${key}`, handler));
    });
    this.render();
    audio.page();
  }

  close(): void {
    this.handlers.forEach((off) => off());
    this.handlers = [];
    this.root?.destroy(true);
    this.shade?.destroy();
    this.root = this.shade = null;
  }

  private show(tab: JournalTab, page = 0): void {
    audio.page();
    this.tab = tab;
    this.page = page;
    this.render();
  }

  private render(): void {
    this.root?.destroy(true);
    this.root = this.scene.add.container(0, 0, [panel(this.scene, X, Y, W, H, 1)]).setDepth(this.depth + 1);
    asTable(this.root);
    this.put(heading(this.scene, X + 20, Y + 10, this.run.isPlayerTraitor() ? 'Livro do Traidor' : 'Livro do Investigador', 24));
    this.put(button(this.scene, X + W - 62, Y + 26, 96, 26, 'J  Fechar', () => this.close(), { size: 14 }).root);
    TABS.forEach((tab, i) => {
      const b = button(this.scene, X + 108 + i * 182, Y + 60, 174, 28, tab.text, () => this.show(tab.id), {
        size: 15, tone: tab.id === this.tab ? 'gold' : 'plain',
      });
      if (tab.id !== this.tab) b.root.setAlpha(0.72);
      this.put(b.root);
    });
    if (this.tab === 'board') this.renderBoard();
    if (this.tab === 'clues') this.renderClues();
    if (this.tab === 'people') this.renderPeople();
    if (this.tab === 'diary') this.renderDiary();
    this.claimUI([this.root]);
  }

  private put<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.root!.add(object);
    return object;
  }

  private renderBoard(): void {
    const { run, scene } = this;
    const book = run.notebook;
    const nights = run.nights.map((n) => n.night).slice(-3);
    const colX = (i: number) => X + 316 + i * 142;
    const top = Y + 104;
    const rowH = 46;

    this.put(label(scene, X + 20, top - 20, 'Toque no retrato para marcar', { size: 13, color: UI.dim }));
    this.put(label(scene, X + 188, top - 20, 'Traços', { size: 14, color: UI.dim }));
    nights.forEach((n, i) => this.put(label(scene, colX(i), top - 20, n === 0 ? 'Véspera' : `Noite ${n}`, { size: 14, color: UI.gold, fontStyle: 'bold' })));

    run.roster.forEach((npc, r) => {
      const y = top + r * rowH;
      const alive = run.isAlive(npc.id);
      const mark = book.markOf(npc.id);
      const line = scene.add.rectangle(X + 12, y, W - 24, rowH - 3, r % 2 ? 0x1e1426 : 0x24182c).setOrigin(0);
      this.put(line);
      const color = { none: 0x5d4a58, suspect: 0xd8483c, clear: 0x6fae6a }[mark];
      const frame = this.put(scene.add.rectangle(X + 34, y + 21.5, 32, 38, 0x0c0712).setStrokeStyle(mark === 'none' ? 1 : 3, color));
      const face = this.put(scene.add.image(X + 34, y + 21.5, portraitKey(npc.id)).setScale(0.58));
      if (!alive) face.setTint(0x55505c);
      else if (run.isTaken(npc.id)) face.setTint(0x7c86a8);
      say(frame, () => `Marcar ${npc.name}`, () => ({ none: 'sem marca', suspect: 'suspeita', clear: 'confiança' })[book.markOf(npc.id)]);
      frame.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        book.cycleMark(npc.id);
        this.render();
      });

      const name = this.put(label(scene, X + 60, y + 2, npc.name, { size: 17, fontStyle: 'bold', color: alive ? UI.text : '#7d7280' }));
      const revealed = !alive ? this.fate(npc.id) : run.isTaken(npc.id) ? g(npc, 'Tomado pela casa', 'Tomada pela casa') : run.allies.has(npc.id) ? g(npc, 'Aliado', 'Aliada')
        : mark === 'suspect' ? 'Suspeito para você'.replace('Suspeito', g(npc, 'Suspeito', 'Suspeita')) : mark === 'clear' ? 'Confiável para você' : '';
      const relation = book.bonds.includes(npc.id) ? run.relationOf(npc.id) : undefined;
      const status = revealed || (relation ? bondLabel(relation, npc.id) : '');
      // Sem nada escrito embaixo, o nome fica no meio da linha
      if (!status) name.y = y + 10;
      const fateColor = revealed.includes('Traidor') ? UI.danger : alive ? UI.dim : '#8d8090';
      this.put(label(scene, X + 60, y + 21, status, { size: 13, color: fateColor }));

      const known = book.hasMet(npc.id) || !alive;
      const traits = known ? TRAIT_KINDS.map((k) => TRAIT_SHORT[run.traits[npc.id][k]]) : ['ainda não', 'conversou'];
      this.put(label(scene, X + 188, y + 2, known ? `${traits[0]}\n${traits[1]}, ${traits[3]}\n${traits[2]}` : 'Converse para\nobservar', {
        size: 12, color: known ? '#d9c7b4' : '#75687a', lineSpacing: -4,
      }));

      nights.forEach((night, i) => {
        const claim = book.claimOf(npc.id, night);
        if (!claim) {
          const relay = book.relays.find((r) => r.npcId === npc.id && r.night === night && !r.struck);
          if (relay) {
            this.put(label(scene, colX(i), y + 3, `${roomShort(relay.room)}?`, { size: 15, color: UI.dim }));
            this.put(label(scene, colX(i), y + 22, `segundo ${nameOf(relay.by)}`, { size: 13, color: UI.dim }));
            return;
          }
          const died = run.nights.find((n) => n.victimId === npc.id);
          const gone = !alive && night >= (died?.night ?? run.notebook.councils.find((c) => c.eliminatedId === npc.id)?.day ?? 99);
          this.put(label(scene, colX(i), y + 11, gone ? '✝' : '?', { size: 15, color: '#6a5c70' }));
          return;
        }
        const clashes = book.conflictsOf(npc.id).filter((c) => c.night === night);
        if (clashes.length > 0 && run.level.guidance) this.put(scene.add.rectangle(colX(i) - 6, y + 1, 137, rowH - 5, 0x6d1f24, 0.8).setOrigin(0).setStrokeStyle(1, 0xd8483c));
        const check = book.verifications.find((v) => v.npcId === npc.id && v.night === night);
        this.put(label(scene, colX(i), y + 3, `${roomShort(claim.room)}${check?.done ? (check.holds ? ' ✓' : ' ✗') : claim.revised ? ' *' : ''}`, {
          size: 15, fontStyle: 'bold', color: check?.done ? (check.holds ? UI.good : UI.danger) : UI.text,
        }));
        const detail = clashes.length > 0 && run.level.guidance
          ? `${claim.with.length > 0 ? `com ${claim.with.map(nameOf).join(', ')} ` : ''}≠ ${[...new Set(clashes.map((c) => (c.a === c.b ? 'si' : nameOf(c.a === npc.id ? c.b : c.a))))].join(', ')}`
          : claim.with.length > 0 ? `com ${claim.with.map(nameOf).join(', ')}` : 'sem companhia';
        this.put(label(scene, colX(i), y + 22, detail, { size: detail.length > 22 ? 11 : 13, color: clashes.length > 0 && run.level.guidance ? '#ffc3b8' : UI.dim }));
      });
    });

    this.put(label(scene, X + 20, Y + H - 30,
      `${run.level.guidance ? 'Vermelho: versões que não cabem juntas.' : 'Difícil: as contradições não são pintadas.'}   * mudou a história   ✓ confirmado no local   ✗ mentiu de novo`,
      { size: 13, color: UI.dim }));
  }

  private fate(id: string): string {
    if (this.run.nights.some((n) => n.victimId === id)) return 'Morreu à noite: Fiel';
    return this.run.npc(id)!.role === 'traitor' ? 'Eliminado: Traidor' : 'Eliminado: Fiel';
  }

  /** Quem é quem: o laço de cada um e o que Velhart lhe fez. Nada aqui prova culpa. */
  private renderPeople(): void {
    const { run, scene } = this;
    const book = run.notebook;
    run.roster.forEach((npc, i) => {
      const y = Y + 84 + i * 47;
      this.put(scene.add.rectangle(X + 12, y, W - 24, 44, i % 2 ? 0x1e1426 : 0x24182c).setOrigin(0));
      this.put(scene.add.rectangle(X + 34, y + 22, 32, 38, 0x0c0712).setStrokeStyle(1, UI.brass, 0.7));
      const face = this.put(scene.add.image(X + 34, y + 22, portraitKey(npc.id)).setScale(0.58));
      if (!run.isAlive(npc.id)) face.setTint(0x55505c);
      this.put(label(scene, X + 60, y + 11, npc.name, { size: 17, fontStyle: 'bold' }));
      const mine = run.tie.npcId === npc.id;
      const bond = book.bonds.includes(npc.id) ? bondLabel(run.relationOf(npc.id)!, npc.id) : '';
      this.put(label(scene, X + 134, y + ([mine, bond, memoryLine(run, npc.id)].filter(Boolean).length > 1 ? 2 : 12), [mine ? tieLabel(run.tie.kind, npc) : '', bond, memoryLine(run, npc.id)].filter(Boolean).slice(0, 3).join('\n') || 'Laço desconhecido', {
        size: 13, wrap: 172, color: mine ? UI.gold : bond ? UI.text : '#75687a', lineSpacing: -4,
      }));
      const known = book.motives.includes(npc.id);
      const grudge = run.grudgeOf(npc.id);
      this.put(label(scene, X + 312, y + (known ? 3 : 12), known ? `${grudge.title}. ${grudge.hint}` : 'Motivo desconhecido', {
        size: known ? 13 : 14, color: known ? '#d9c7b4' : '#75687a', wrap: 424, lineSpacing: -2,
      }));
    });
    this.put(label(scene, X + 20, Y + H - 30, 'Todos têm um motivo contra Velhart. Motivo sozinho não prova nada: some-o a uma contradição.', { size: 13, color: UI.dim }));
  }

  private renderClues(): void {
    const { run } = this;
    const clues = run.clueSystem.getCollected();
    const entries = [
      ...clues.map((c) => ({
        title: `${c.trap ? 'A sua armadilha' : c.lamp ? 'À luz da lanterna' : c.lost ? 'Objeto perdido' : c.count !== undefined ? 'O que o cômodo conta' : c.not?.length ? 'Quem não foi' : 'Pista'}, ${clueOrigin(c)}`,
        text: c.description + (c.doubtedBy ? ` Segundo ${nameOf(c.doubtedBy)}, foi posta ali. Enquanto isso, não conta no Conselho.` : '') + (c.lost ? ` ${ownerCheck(run, c)}` : c.count !== undefined ? ` ${placeCheck(run, c)}` : ''), color: UI.gold as string,
        act: c.lost && this.onOwner ? () => this.onOwner!(c) : undefined,
      })),
      ...run.notebook.sightings.map((s) => ({
        title: `${s.studied ? `Estudo de ${nameOf(s.npcId)}` : s.deduced ? 'Sua conclusão' : s.scene ? 'Na cena do crime' : s.npcId === 'player' ? 'Você viu' : `Relato de ${nameOf(s.npcId)}`}, ${s.night === 0 ? 'véspera' : `noite ${s.night}`}`,
        text: TRAIT_LABEL[s.trait.kind][s.trait.value] + (s.studied ? '. Lido na pista que você emprestou.' : s.deduced ? '. Foi o que você leu na cena do crime.' : s.scene ? '. Estava lá, e não mente.' : s.npcId === 'player' ? '. Você viu com os próprios olhos.' : '. É a palavra de quem contou.'),
        color: UI.text as string,
      })),
      ...run.notebook.passages.map((p) => ({
        title: `${passageTitle(p)}, ${p.night === 0 ? 'véspera' : `noite ${p.night}`}`, text: `${nameOf(p.by)} contou. ${tallyText(run, p)}`, color: (['over', 'short'].includes(tally(run, p).state) ? UI.danger : UI.text) as string,
      })),
      ...run.notebook.relays.map((r) => ({
        title: `${r.struck ? 'Recado derrubado de' : 'Recado de'} ${nameOf(r.by)}, ${r.night === 0 ? 'véspera' : `noite ${r.night}`}`, color: (r.struck ? UI.dim : UI.text) as string,
        text: `${nameOf(r.npcId)} teria dito que estava ${inRoom(r.room)}${r.with.length > 0 ? `, com ${joinNames(r.with)}` : ''}.`,
      })),
      ...run.notebook.betrayals.map((b) => ({ title: `Aliança desfeita, dia ${b.day}`, text: `${nameOf(b.npcId)}: ${b.why}`, color: UI.danger as string })),
      ...run.notebook.shapes.map((s) => {
        const like = sameShape(run, s.shape);
        return { title: `Pelo vidro da porta, noite ${s.night}`, text: `${SHAPE_TEXT[s.shape].seen}. ${like.length > 0 ? `Na casa, têm esse contorno: ${joinNames(like)}.` : 'Pode ser qualquer pessoa.'}`, color: UI.text as string };
      }),
      ...run.notebook.hidden.map((h) => ({ title: `Na mala de ${nameOf(h.npcId)}`, text: `Escondia ${h.item}.`, color: UI.text as string })),
      ...run.notebook.afraid.map((a) => ({ title: `${nameOf(a.npcId)} tem medo, dia ${a.day}`, text: 'Viu alguma coisa e recebeu uma ameaça. Se confiar mais em você, talvez fale.', color: UI.text as string })),
      ...run.notebook.notes.map((o) => ({ title: `${o.title}, dia ${o.day}`, text: o.text, color: UI.gold as string })),
      ...run.notebook.overheard.map((o) => ({ title: `Ouvido às escondidas, dia ${o.day}`, text: o.text, color: UI.text as string })),
      ...run.notebook.testimonies.map((t) => ({
        title: t.chalk ? `O giz nas solas, noite ${t.night}` : t.by === 'player' ? `Você viu, noite ${t.night}` : `${t.struck ? 'Relato derrubado de' : t.by === t.about ? 'Deslize de' : 'Relato de'} ${nameOf(t.by)}, ${t.night === 0 ? 'véspera' : `noite ${t.night}`}`,
        text: t.chalk ? `As marcas de ${nameOf(t.about)} levaram ${toRoom(t.room)}.` : t.by === 'player' ? `${nameOf(t.about)} estava ${inRoom(t.room)}. Você viu com os próprios olhos.` : t.by === t.about ? `Ao repetir a história, disse que estava ${inRoom(t.room)}.`
          : `${t.errand ? 'Seguiu' : 'Diz ter visto'} ${nameOf(t.about)}${t.errand ? '. Diz que passou a noite' : ''} ${inRoom(t.room)}.${t.struck ? ' Atrapalhou-se ao repetir.' : ' É a palavra de quem contou.'}`,
        color: (t.struck ? UI.dim : UI.text) as string,
      })),
    ].reverse();
    this.paged(entries, 'Nenhuma pista ainda. Procure os pontos dourados pela casa e pergunte o que as pessoas viram.');
  }

  private renderDiary(): void {
    const { run } = this;
    const votes = run.notebook.councils.map((c) => ({
      day: c.day,
      title: `Dia ${c.day}, Conselho: saiu ${nameOf(c.eliminatedId)}${c.tied ? ', no desempate' : ''}`,
      text: (c.silent ? 'Você ficou em silêncio.   ' : c.ballots.some((b) => b.voterId === 'player') ? '' : 'Você não votou.   ') + c.ballots.map((b) => `${nameOf(b.voterId)} → ${nameOf(b.targetId)}${b.said ? ` (dizia ${b.said === 'player' ? 'você' : nameOf(b.said)})` : ''}`).join('   ')
        + (c.tied ? `\nEmpate entre ${joinNames(c.tied)}. Desempate: ${c.runoff!.length > 0 ? c.runoff!.map((b) => `${nameOf(b.voterId)} → ${nameOf(b.targetId)}`).join('   ') : 'ninguém podia votar'}` : ''),
      color: UI.gold as string,
    }));
    const events = run.eventLog.map((e) => ({ day: e.day, title: `Dia ${e.day}`, text: e.text, color: UI.dim as string }));
    this.paged([...votes, ...events].sort((a, b) => b.day - a.day), 'Nada digno de nota até agora.');
  }

  private paged(entries: Array<{ title: string; text: string; color: string; act?: () => void }>, empty: string): void {
    const top = Y + 92;
    if (entries.length === 0) {
      this.put(label(this.scene, X + 22, top, empty, { size: 16, color: UI.dim, wrap: W - 50 }));
      return;
    }
    const size = 5;
    const pages = Math.ceil(entries.length / size);
    let y = top;
    for (const entry of entries.slice(this.page * size, this.page * size + size)) {
      this.put(label(this.scene, X + 22, y, entry.title, { size: 14, color: entry.color, fontStyle: 'bold' }));
      if (entry.act) this.put(button(this.scene, X + W - 78, y + 8, 116, 22, 'De quem é?', entry.act, { size: 13 }).root);
      const text = this.put(label(this.scene, X + 22, y + 17, entry.text, { size: 15, wrap: W - (entry.act ? 170 : 50), lineSpacing: 0 }));
      y += 25 + text.height;
    }
    if (pages > 1) {
      this.put(button(this.scene, X + W - 100, Y + H - 26, 160, 28, `Página ${this.page + 1} de ${pages}  →`, () => this.show(this.tab, (this.page + 1) % pages), { size: 14 }).root);
    }
  }
}
