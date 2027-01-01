import { Rng } from '../core/rng';
import { g, joinNames, nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { onTrain, venueNow } from '../data/venue';
import { ChatKind, CHATS, CHATS_MORE, Haunt, REACTIONS, ROUTINES } from '../data/routines';
import { partnerIn } from '../data/relations';
import { Claim } from './CaseFile';
import { RunState } from './RunState';

/** A vida da casa: onde cada um passa o dia e o que se conversa quando o jogador não está. */
export const PHASES = 3;
export const CHATS_PER_DAY = 2;

/** Manhã, tarde ou fim do dia, conforme as ações gastas. */
export function phaseOf(used: number, max: number): number {
  return Math.min(PHASES - 1, Math.floor((used / Math.max(1, max)) * PHASES));
}

/**
 * O que a pessoa faz nesta parte do dia. O luto, o medo e a curiosidade vêm
 * antes da rotina, e dependem só do que todos viram acontecer.
 */
export function hauntOf(run: RunState, npcId: string, phase: number): Haunt {
  const [morning] = ROUTINES[npcId];
  if (run.isTaken(npcId)) return { ...REACTIONS.taken, room: morning.room, piece: morning.piece };
  const victim = run.lastNightVictim;
  const relation = run.relationOf(npcId);
  const lost = relation && partnerIn(relation, npcId);
  if (run.day > 1 && phase === 1 && lost && !run.isAlive(lost)) {
    return { ...REACTIONS.mourning, ...venueNow().mourn, doing: (onTrain() ? 'olha para o lugar vazio de {nome}' : REACTIONS.mourning.doing).replace('{nome}', nameOf(lost)) };
  }
  if (run.day > 1 && phase === 0 && victim) {
    const crowd = new Rng(run.seed ^ (run.day * 0x41c64e6d)).shuffle(run.aliveNPCs.filter((n) => !run.isTaken(n.id))).slice(0, 2);
    if (crowd.some((n) => n.id === npcId)) {
      return { ...REACTIONS.curious, room: run.lastNight.crimeRoom, doing: REACTIONS.curious.doing.replace('{nome}', victim.name).replace('{morto}', g(victim, 'morto', 'morta')) };
    }
  }
  const ballots = run.notebook.councils.find((c) => c.day === run.day - 1)?.ballots ?? [];
  if (phase === 2 && ballots.filter((b) => b.targetId === npcId).length >= 2) return { ...REACTIONS.shunned, ...venueNow().shun };
  return ROUTINES[npcId][phase];
}

export interface Chat {
  ids: [string, string];
  kind: ChatKind;
  room: string;
  lines: Array<{ who: string; text: string }>;
  claim?: Claim;
  targetId?: string;
}

/** Depois de quantas partes do dia alguém se junta para conversar. */
export function chatDue(made: number, phase: number): boolean {
  return made < CHATS_PER_DAY && phase > made;
}

/** O assunto do laço na boca de quem o viveu: "dividiram" vira "dividimos". */
const ours = (topic: string): string => topic.replace('estudaram', 'estudamos').replace('dividiram', 'dividimos').replace('dariam', 'daríamos');

const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Sorteia uma conversa. Tudo o que se ouve é verdade sobre a conversa: quem
 * pede segredo de fato mentiu sobre a noite, mas pode ser culpa ou vergonha.
 */
export function drawChat(run: RunState, made: number, busy: string[], rooms: string[]): Chat | null {
  const rng = new Rng(run.seed ^ (run.day * 0x5851f42d) ^ ((made + 1) * 0x14057b7e));
  if (made > 0 && !rng.chance(0.4)) return null;
  const free = rng.shuffle(run.aliveNPCs.filter((n) => !run.isTaken(n.id) && !busy.includes(n.id)));
  if (free.length < 2 || rooms.length === 0) return null;
  const book = run.notebook;
  const { night, truth, claims } = run.lastNight;
  const room = rng.pick(rooms);
  const build = (kind: ChatKind, a: string, b: string, fill: (text: string) => string, extra: Partial<Chat> = {}): Chat => ({
    ids: [a, b], kind, room, lines: rng.pick([CHATS[kind], ...CHATS_MORE[kind]]).map(([who, text]) => ({ who: who ? b : a, text: fill(text) })), ...extra,
  });

  for (const kind of rng.shuffle<'bond' | 'alibi' | 'cover' | 'vote'>(['bond', 'bond', 'bond', 'alibi', 'cover', 'vote', 'vote', 'vote'])) {
    if (kind === 'bond') {
      const relation = rng.shuffle(run.relations).find((r) => !book.bonds.includes(r.a) && free.some((n) => n.id === r.a) && free.some((n) => n.id === r.b));
      if (relation) return build(relation.bond, relation.a, relation.b, (t) => t.replace('{Assunto}', upper(ours(relation.topic))).replace('{assunto}', ours(relation.topic)));
    } else if (kind === 'cover') {
      const liar = free.find((n) => claims[n.id] && truth[n.id] !== claims[n.id].room && !book.claimOf(n.id, night)?.revised && !book.hushed.some((h) => h.npcId === n.id && h.night === night));
      if (liar) return build('cover', liar.id, free.find((n) => n !== liar)!.id, (t) => t);
    } else if (kind === 'alibi') {
      const teller = free.find((n) => claims[n.id] && !book.claimOf(n.id, night));
      const claim = teller && claims[teller.id];
      if (claim) {
        // Ninguém recita o próprio álibi a quem estava junto
        const ear = free.find((n) => n !== teller && !claim.with.includes(n.id));
        if (ear) return build('alibi', teller.id, ear.id, (t) => t.replace('{Onde}', upper(inRoom(claim.room))).replace('{onde}', inRoom(claim.room)).replace('{com}', claim.with.length > 0 ? `com ${joinNames(claim.with)}` : 'sem companhia'), { claim });
      }
    } else {
      const [a, b] = free;
      const pool = run.aliveNPCs.filter((n) => n !== a && n !== b && !(b.role === 'traitor' && n.role === 'traitor')).map((n) => n.id);
      if (run.isPlayerTraitor() && b.role === 'faithful' && run.playerThreat >= 10) pool.push('player');
      if (pool.length === 0) continue;
      const targetId = rng.weighted(pool, (id) => (run.suspicionOf(id) + 12) * run.bias(b.id, id));
      return build('vote', a.id, b.id, (t) => t.replace('{Alvo}', targetId === 'player' ? 'Quem chegou por último' : nameOf(targetId)), { targetId });
    }
  }
  return null;
}

/**
 * O que chega de longe: palavras soltas da fala verdadeira. O sorteio é fixo
 * por fala, então insistir de longe não completa a frase. É preciso chegar.
 */
export function muffle(text: string, seed: number): string {
  const rng = new Rng(seed ^ 0x2f6e2b1);
  const words = text.replace(/[".,!?:;]/g, '').split(' ').filter(Boolean);
  const count = Math.max(1, Math.floor(words.length * 0.3));
  const kept = new Set(rng.shuffle(words.map((_, i) => i)).slice(0, count));
  const out = words.map((word, i) => (kept.has(i) ? word.toLowerCase() : '...')).join(' ').replace(/(\.\.\. ?)+/g, '... ').trim();
  return out.startsWith('...') ? out : `... ${out}`;
}

/** Para que serve o que se ouviu. */
export const HEARD_USE: Record<'alibi' | 'cover' | 'vote' | 'bond', string> = {
  alibi: 'Compare com as outras versões no Livro.',
  cover: 'No Conselho, vale como indício, não como prova.',
  vote: 'Lembre disso quando a mesa votar.',
  bond: 'Quem tem laço distorce o que diz do outro, para o bem ou para o mal.',
};

export function heardUse(chat: Chat): string {
  return HEARD_USE[chat.kind === 'alibi' || chat.kind === 'cover' || chat.kind === 'vote' ? chat.kind : 'bond'];
}

/** O jogador ouviu até o fim sem ser notado. Não gasta ação. */
export function overhear(run: RunState, chat: Chat): string {
  const [a, b] = chat.ids;
  const book = run.notebook;
  const note = (() => {
    switch (chat.kind) {
      case 'alibi':
        book.addClaim(chat.claim!);
        return `Álibi de ${nameOf(a)} no Livro.`;
      case 'cover':
        book.hushed.push({ npcId: a, night: run.lastNight.night });
        return `${nameOf(a)} pediu segredo sobre a noite. Culpa ou vergonha?`;
      case 'vote':
        run.addSuspicion(chat.targetId!, 3);
        return chat.targetId === 'player' ? `${nameOf(b)} desconfia de você.` : `${nameOf(b)} está de olho em ${nameOf(chat.targetId!)}.`;
      default:
        book.learnBond(a, b);
        return `Laço no Livro: ${nameOf(a)} e ${nameOf(b)}.`;
    }
  })();
  book.overheard.push({ day: run.day, ids: chat.ids, text: chat.lines.map((l) => `${nameOf(l.who)}: "${l.text}"`).join(' ') });
  run.logEvent(`Você ouviu ${nameOf(a)} e ${nameOf(b)} às escondidas.`);
  return note;
}

/** Notaram o jogador. */
export function caughtListening(run: RunState, chat: Chat): string {
  for (const id of chat.ids) run.trustSystem.changeTrust(id, -5);
  if (run.isPlayerTraitor()) run.changeThreat(3);
  return `${joinNames(chat.ids)} notaram você e se calaram. Confiam menos em você.`;
}
