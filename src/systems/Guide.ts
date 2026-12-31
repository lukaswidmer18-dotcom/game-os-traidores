import { nameOf } from '../data/npcs';
import { inRoom } from '../data/rooms';
import { Conflict, findConflicts } from './CaseFile';
import { RunState } from './RunState';

/**
 * Os bilhetes do primeiro capítulo: o tutorial, na mesma letra da carta sem
 * assinatura. Quem escreve já viveu esta noite, então sabe com quem falar, mas
 * nunca diz quem mente.
 *
 * Um bilhete por vez, e só quando a ação dele faz sentido. O que o jogador já
 * fez sozinho não é ensinado.
 */
export interface Note {
  id: string;
  /** Voz de quem escreveu. */
  text: string;
  /** O que fazer, em palavras de controle. */
  how: string;
  /** Pessoas a procurar: a seta aponta a mais próxima. */
  people?: string[];
  /** Ponto no chão a examinar. */
  spot?: 'clue' | 'verify';
}

/** O que a cena sabe e o caderno não. */
export interface GuideContext {
  touch: boolean;
  moved: boolean;
  /** O Livro foi aberto depois de haver algo para comparar. */
  bookRead: boolean;
  actionsLeft: number;
  /** Quem está mais perto. */
  nearest: string | null;
  /** Com quem se está conversando agora. */
  talkingTo?: string | null;
  /** Há rastro dourado ainda por examinar. */
  clueLeft: boolean;
}

/** Dois hóspedes cujas histórias da véspera não cabem juntas, de preferência com o culpado no meio. */
export function lessonPair(run: RunState): Conflict | null {
  const { claims, culpritId } = run.lastNight;
  const all = findConflicts(Object.values(claims));
  return all.find((c) => c.a === culpritId || c.b === culpritId) ?? all[0] ?? null;
}

export function explorationNote(run: RunState, at: GuideContext): Note | null {
  const { notebook: book } = run;
  const act = at.touch ? 'toque em Agir' : 'aperte E';
  const night = run.lastNight.night;
  const known = book.claims.filter((c) => c.night === night).length;

  if (run.day > 1) {
    return run.day === 2 && known === 0 && at.actionsLeft > 0 ? {
      id: 'newday', text: 'Outra noite, outros álibis. O que disseram ontem não vale para hoje.',
      how: 'Pergunte de novo onde cada um estava, e compare no Livro.',
    } : null;
  }

  const council: Note = {
    id: 'council', text: 'Chega por hoje. Vão votar com ou sem você, então leve o que descobriu.',
    how: at.touch ? 'Toque em Ir ao Conselho.' : 'Aperte Tab para ir ao Conselho.',
  };
  if (at.actionsLeft <= 0) return council;
  if (!at.moved && known === 0) {
    return { id: 'move', text: 'Você chegou. Ande um pouco, até os olhos se acostumarem.', how: at.touch ? 'Arraste o dedo no lado esquerdo da tela.' : 'Ande com as setas ou WASD. Shift corre.' };
  }
  if (known === 0) {
    return {
      id: 'alibi', text: at.nearest ? `Comece por ${nameOf(at.nearest)}. Escute a história, não o tom de voz: inocente também fica nervoso.` : 'Escute a história, não o tom de voz: inocente também fica nervoso.',
      how: at.talkingTo ? 'Pergunte: onde você estava? Cada pergunta gasta uma ação, no alto da tela.' : `Chegue perto, ${act} e pergunte onde a pessoa estava.`,
      people: at.nearest ? [at.nearest] : undefined,
    };
  }

  const lookup = book.verifications.find((v) => !v.done);
  if (lookup) {
    return { id: 'verify', text: `${nameOf(lookup.npcId)} mudou a história. Mentir não é matar: só o lugar separa a vergonha do crime.`, how: `Procure a lupa azul ${inRoom(lookup.room)} e examine.`, spot: 'verify' };
  }
  const open = run.aliveNPCs.filter((n) => book.confrontable(n.id)).map((n) => n.id);
  if (open.length > 0 && book.confronted.length === 0) {
    return {
      id: 'confront', text: 'Duas histórias que não cabem juntas. Alguém mentiu, e eu não vou lhe dizer quem.',
      how: at.talkingTo && open.includes(at.talkingTo) ? 'Escolha Confrontar contradição.' : `Fale com ${open.slice(0, 2).map(nameOf).join(' ou ')} e escolha Confrontar contradição.`, people: open,
    };
  }
  const pair = lessonPair(run);
  const missing = pair && book.confronted.length === 0 ? [pair.a, pair.b].filter((id) => run.isAlive(id) && !book.claimOf(id, night)) : [];
  const travel = at.touch ? 'Siga a seta, ou toque no mapa para ir direto a um cômodo.' : 'Siga a seta, ou aperte Q e escolha um cômodo no mapa.';
  if (at.talkingTo && missing.includes(at.talkingTo)) {
    return { id: 'pair', text: 'Uma história sozinha não prova nada. Agora há com o que comparar.', how: `Pergunte onde ${nameOf(at.talkingTo)} estava.`, people: missing };
  }
  if (missing.length > 0) {
    return { id: 'pair', text: `Uma história sozinha não prova nada. Ouça ${missing.map(nameOf).join(' e ')}.`, how: travel, people: missing };
  }
  if (!pair && known < 3) return { id: 'pair', text: 'Uma história sozinha não prova nada. Ouça mais gente.', how: travel };
  if (!at.bookRead) {
    return {
      id: 'book', text: run.level.guidance ? 'Tudo o que disserem está no Livro. O que não fecha aparece em vermelho.' : 'Tudo o que disserem está no Livro. Achar o que não fecha é com você.',
      how: at.touch ? 'Toque em Livro, no alto da tela.' : 'Aperte J para abrir o Livro.',
    };
  }
  if (at.clueLeft && run.clueSystem.getCollected().length === 0) {
    return { id: 'clue', text: 'Alguém passou com pressa. Rastro não diz nome: diz como era, quantos eram ou o que caiu do bolso.', how: `Siga a seta até o brilho dourado e ${act}.`, spot: 'clue' };
  }
  return at.actionsLeft <= 2 ? council : null;
}

/** Bilhete deixado sobre a mesa do Conselho. */
export function councilNote(run: RunState, picked: boolean): Note | null {
  if (run.day > 1) return null;
  return picked ? { id: 'vote', text: 'Uma boa prova muda o voto dos outros. Acusar sem provas vira contra você.', how: 'Mostre até três provas, uma por vez, e veja quem muda de ideia. Depois vote.' }
    : { id: 'seat', text: 'Eu já errei nesta mesa. Olhe o que você tem antes de escolher um nome.', how: 'Toque num rosto para ver as provas. Sem provas, você também pode ficar em silêncio.' };
}

export function nightNote(run: RunState): Note | null {
  return run.day > 1 ? null : { id: 'night', text: 'Alguém pode não descer amanhã. Porta trancada salva você, e só você.', how: 'Hoje ninguém morre por sair do quarto. É a melhor noite para aprender a andar no escuro.' };
}

/** A primeira conversa às escondidas. */
export function listenNote(place: string): Note {
  return { id: 'listen', text: 'Nem tudo se pergunta. Há coisas que só dizem quando acham que você não está.', how: `Há vozes ${place}. Entre no círculo dourado para entender. No vermelho, notam você.` };
}

/** Quando alguém procura o jogador pela primeira vez. */
export const VISIT_NOTE: Note = { id: 'visit', text: 'Quem vem até você também pode mentir.', how: 'Peça que conte de novo e compare as duas versões.' };
