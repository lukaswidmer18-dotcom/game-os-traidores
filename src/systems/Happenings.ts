import { Rng } from '../core/rng';
import { Clue, reword } from '../data/clues';
import { HIDDEN } from '../data/evidence';
import { HappeningId, HAPPENINGS, HouseHappening } from '../data/happenings';
import { nameOf } from '../data/npcs';
import { isHostile, partnerIn } from '../data/relations';
import { inRoom } from '../data/rooms';
import { ask, claimText, sightingText } from './InterrogationSystem';
import { fill, fresh } from './Lines';
import { isSilenced } from './Plans';
import { remember } from './Memory';
import { RunState } from './RunState';
import { readPlace, searchLuggage } from './Search';
import { drawStation, settleStation } from './Station';

export interface Choice {
  id: string;
  label: string;
  /** Gasta uma ação. */
  cost?: boolean;
}

export interface Happening {
  id: HappeningId;
  title: string;
  text: string;
  /** Quem aparece no quadro. */
  who: string[];
  /** Cômodos ou pistas em jogo, quando há. */
  clues?: string[];
  choices: Choice[];
}

export interface Outcome {
  text: string;
  note?: string;
  /** A casa fica às escuras até o Conselho. */
  dark?: boolean;
  /** Tempo ganho. */
  bonus?: boolean;
  /** Pistas que saíram do chão, salvas ou perdidas. */
  gone?: string[];
}

/** Metade do dia: já se fez alguma coisa, e ainda dá tempo de reagir. */
export function happeningDue(run: RunState, used: number): boolean {
  return used >= 3 && used < run.actionsPerDay && !run.happened.some((h) => h.startsWith(`${run.day}:`));
}

/**
 * O acontecimento de hoje. Sorteio próprio, e nenhum se repete na partida.
 * Devolve nulo se nada couber na situação da casa.
 */
export function drawHappening(run: RunState): Happening | null {
  if (run.venue === 'train') return drawStation(run);
  const rng = new Rng(run.seed ^ (run.day * 0x4f1bbcdd) ^ 0x51);
  const past = new Set(run.happened.map((h) => h.split(':')[1]));
  const free = rng.shuffle(run.aliveNPCs.filter((n) => !run.isTaken(n.id) && !(run.isPlayerTraitor() && n.role === 'traitor')).map((n) => n.id));
  const { claims, truth, night } = run.lastNight;
  const seeker = !run.isPlayerTraitor();
  const lied = (id: string) => Boolean(claims[id]) && truth[id] !== claims[id].room;
  const make = (id: HouseHappening, who: string[], choices: Choice[], parts: Record<string, string> = { a: nameOf(who[0] ?? ''), b: nameOf(who[1] ?? '') }, clues?: string[]): Happening =>
    ({ id, who, choices, clues, title: HAPPENINGS[id].title, text: fill(fresh(`acontece:${id}`, HAPPENINGS[id].texts), parts) });

  const builders: Record<HouseHappening, () => Happening | null> = {
    blackout: () => (run.rules.dark || free.length === 0 ? null : make('blackout', [], [
      { id: 'light', label: 'Ir de vela em vela, acendendo tudo de novo', cost: true }, { id: 'listen', label: 'Ficar no escuro e escutar' },
    ])),
    quarrel: () => {
      const pair = rng.shuffle(run.relations).find((r) => isHostile(r.bond) && free.includes(r.a) && free.includes(r.b));
      return pair ? make('quarrel', [pair.a, pair.b], [
        { id: pair.a, label: `Dar razão a ${nameOf(pair.a)}` }, { id: pair.b, label: `Dar razão a ${nameOf(pair.b)}` }, { id: 'part', label: 'Separar os dois' },
      ]) : null;
    },
    faint: () => (free[0] ? make('faint', [free[0]], [
      { id: 'help', label: `Cuidar de ${nameOf(free[0])}`, cost: true }, ...(seeker ? [{ id: 'search', label: 'Aproveitar e abrir a mala' }] : []), { id: 'call', label: 'Chamar alguém e seguir' },
    ]) : null),
    letter: () => {
      const known = free.filter((id) => claims[id]);
      const liar = known.find(lied);
      const honest = known.find((id) => !lied(id));
      return seeker && liar && honest ? make('letter', rng.shuffle([liar, honest]), [{ id: 'keep', label: 'Guardar e comparar as histórias' }, { id: 'read', label: 'Ler em voz alta, na frente de todos' }]) : null;
    },
    locked: () => (free[0] ? make('locked', [free[0]], [{ id: 'free', label: 'Procurar a chave', cost: true }, { id: 'leave', label: 'Avisar alguém e seguir' }]) : null),
    dinner: () => (free.length >= 3 ? make('dinner', free.slice(0, 3), free.slice(0, 3).map((id) => ({ id, label: `Ao lado de ${nameOf(id)}` }))) : null),
    deal: () => {
      const about = free.find((id) => claims[id] && !run.notebook.claimOf(id, night));
      const other = free.find((id) => id !== about);
      return about && other ? make('deal', [other, about], [{ id: 'accept', label: 'Aceitar a troca' }, { id: 'refuse', label: 'O meu Livro não está à venda' }]) : null;
    },
    luggage: () => (seeker && free[0] ? make('luggage', [free[0]], [{ id: 'support', label: 'Apoiar. Que se abra tudo' }, { id: 'oppose', label: 'Ser contra. Ninguém aqui é polícia' }]) : null),
    storm: () => {
      const loose = run.clueSystem.getAvailable(run.day).filter((c) => c.plain && c.night >= 0);
      const [first] = rng.shuffle(loose);
      const second = loose.find((c) => c.room !== first?.room);
      return seeker && first && second ? make('storm', [], [first, second].map((c) => ({ id: c.id, label: `Correr para o rastro ${inRoom(c.room)}` })), { a: inRoom(first.room), b: inRoom(second.room) }, [first.id, second.id]) : null;
    },
    toast: () => (run.day > 1 && free[0] ? make('toast', [free[0]], [
      { id: 'mourn', label: 'Falar de quem fez falta hoje' }, { id: 'warn', label: 'Lembrar que o culpado está ouvindo' }, { id: 'pass', label: 'Beber em silêncio' },
    ]) : null),
    confession: () => {
      const id = free.find((n) => !run.notebook.motives.includes(n));
      return id ? make('confession', [id], [{ id: 'hear', label: 'Sentar e ouvir', cost: true }, { id: 'later', label: 'Agora não' }]) : null;
    },
    clock: () => make('clock', [], [{ id: 'delay', label: 'Atrasar o relógio' }, { id: 'leave', label: 'Fechar a portinhola' }]),
  };
  for (const id of rng.shuffle(Object.keys(builders) as HouseHappening[])) {
    const happening = past.has(id) ? null : builders[id]();
    if (happening) return happening;
  }
  return null;
}

/** O que a pessoa sabe e ainda não disse: um relato, onde estava, ou o que a liga a Velhart. */
function tell(run: RunState, id: string): { text: string; note: string } {
  const { night, sightings, claims } = run.lastNight;
  const book = run.notebook;
  book.meet(id);
  const seen = sightings[id];
  if (seen && !isSilenced(run, id) && !book.sightings.some((s) => s.npcId === id && s.night === night)) {
    book.addSighting(seen);
    return { text: sightingText(seen.trait), note: `Relato de ${nameOf(id)} no Livro.` };
  }
  if (claims[id] && !book.claimOf(id, night)) {
    book.addClaim(claims[id]);
    return { text: `"Aquela noite eu estava ${claimText(claims[id])}."`, note: `Álibi de ${nameOf(id)} no Livro.` };
  }
  const { text, note } = ask(run, run.npc(id)!, 'motive');
  return { text, note: note ?? '' };
}

const everyone = (run: RunState, delta: number): void => run.aliveNPCs.forEach((n) => run.trustSystem.changeTrust(n.id, delta));

/** Aplica a escolha. Quem gasta a ação é a cena. */
export function settleHappening(run: RunState, happening: Happening, choice: string): Outcome {
  const stop = happening.id === 'station' ? settleStation(run, choice) : null;
  run.happened.push(`${run.day}:${happening.id}`);
  if (stop) {
    run.logEvent(`Parada em ${happening.title}.`);
    return stop;
  }
  const [a, b] = happening.who;
  const trust = (id: string, delta: number) => run.trustSystem.changeTrust(id, delta);
  const book = run.notebook;
  const { claims, truth, night } = run.lastNight;
  const rng = new Rng(run.seed ^ (run.day * 0x1f123bb5));
  run.logEvent(`${happening.title}.`);

  switch (happening.id as HouseHappening) {
    case 'blackout': {
      if (choice === 'light') {
        everyone(run, 4);
        return { text: 'Você acende a última vela e encontra a casa inteira olhando para você. Alguém diz obrigado. É a primeira vez hoje.', note: 'Todos confiam um pouco mais em você.' };
      }
      const teller = rng.shuffle(run.aliveNPCs).find((n) => !run.isTaken(n.id) && claims[n.id] && !book.claimOf(n.id, night));
      if (!teller) return { dark: true, text: 'Só a chuva, e a respiração de alguém que também estava escutando.', note: 'A casa fica às escuras até o Conselho.' };
      book.addClaim(claims[teller.id]);
      return { dark: true, text: `No escuro, as pessoas falam mais baixo e dizem mais. ${teller.name} repete para alguém: "Eu estava ${claimText(claims[teller.id])}."`, note: `Álibi de ${teller.name} no Livro. A casa fica às escuras até o Conselho.` };
    }
    case 'quarrel': {
      const relation = run.relationOf(a)!;
      book.learnBond(relation.a, relation.b);
      if (choice === 'part') {
        trust(a, 3);
        trust(b, 3);
        return { text: `Você se põe no meio. Demora, mas os dois recuam. O assunto era antigo: ${relation.topic}.`, note: 'Laço no Livro. Os dois confiam um pouco mais em você.' };
      }
      const other = partnerIn(relation, choice);
      trust(choice, 11);
      trust(other, -9);
      run.addSuspicion(other, 6);
      return { text: `${nameOf(choice)} respira fundo, como quem ganhou um julgamento. ${nameOf(other)} não diz nada, e guarda. O assunto era antigo: ${relation.topic}.`, note: `Laço no Livro. ${nameOf(other)} não vai esquecer.` };
    }
    case 'faint': {
      if (choice === 'help') {
        trust(a, 14);
        const said = tell(run, a);
        return { text: `${nameOf(a)} volta a si segurando a sua mão, e fala antes de pensar. ${said.text}`, note: said.note };
      }
      if (choice === 'search') {
        const found = searchLuggage(run, a, false);
        return { text: `Com todos em volta de ${nameOf(a)}, ninguém vê você entrar no quarto. ${found.text}`, note: found.note };
      }
      everyone(run, 1);
      return { text: `Chega gente com água e sais. ${nameOf(a)} melhora. Você já estava longe.` };
    }
    case 'letter': {
      if (choice === 'read') {
        for (const id of happening.who) {
          run.addSuspicion(id, 8);
          trust(id, -6);
        }
        run.changeThreat(8);
        book.notes.push({ day: run.day, title: 'Carta anônima, lida em voz alta', text: `Entre ${nameOf(a)} e ${nameOf(b)}, um mentiu sobre a noite, e o outro não.` });
        return { text: `A sala inteira passa a olhar de ${nameOf(a)} para ${nameOf(b)}. Em algum lugar, alguém também passou a olhar para você.`, note: 'A suspeita sobre os dois cresceu. Seu risco à noite, também.' };
      }
      book.notes.push({ day: run.day, title: 'Carta anônima', text: `Entre ${nameOf(a)} e ${nameOf(b)}, um mentiu sobre a noite, e o outro não.` });
      return { text: 'Você dobra o papel e não comenta com ninguém. Quem escreveu sabia o que estava dizendo. Mentir, porém, não é matar.', note: 'Anotado no Livro.' };
    }
    case 'locked': {
      if (choice === 'free') {
        trust(a, 12);
        remember(run, a, 'saved');
        return { text: `A chave estava num vaso, a dois passos da porta. ${nameOf(a)} sai sem dizer nada, e depois não solta o seu braço.`, note: `${nameOf(a)} deve isso a você.` };
      }
      trust(a, -7);
      return { text: `Alguém acaba abrindo. ${nameOf(a)} passa por você no corredor e não cumprimenta. Sabia que você tinha ouvido.`, note: `${nameOf(a)} confia menos em você.` };
    }
    case 'dinner': {
      trust(choice, 7);
      const said = tell(run, choice);
      return { text: `Entre a sopa e o pão, ${nameOf(choice)} fala sem que você pergunte. ${said.text}`, note: said.note };
    }
    case 'deal': {
      if (choice === 'refuse') {
        trust(a, -3);
        return { text: `"Está no seu direito." ${nameOf(a)} abre a porta de novo. "Espero que você não precise de mim amanhã."` };
      }
      book.addClaim(claims[b]);
      trust(a, 6);
      run.changeThreat(7);
      return { text: `${nameOf(a)} lê duas páginas do seu Livro e cumpre o combinado. "${nameOf(b)} diz que estava ${claimText(claims[b])}."`, note: `Álibi de ${nameOf(b)} no Livro. O que há no seu, agora, a casa também sabe.` };
    }
    case 'luggage': {
      if (choice === 'oppose') {
        trust(a, -5);
        for (const n of run.aliveNPCs) if (n.id !== a) trust(n.id, 3);
        return { text: `"Então ficamos assim, cada um com o seu segredo", diz ${nameOf(a)}. Há mais gente aliviada na sala do que devia.`, note: `Quase todos confiam um pouco mais em você. ${nameOf(a)}, não.` };
      }
      everyone(run, -3);
      const liars = rng.shuffle(run.aliveNPCs.filter((n) => claims[n.id] && truth[n.id] !== claims[n.id].room && !book.hidden.some((h) => h.npcId === n.id)));
      if (liars.length === 0) return { text: 'Roupa, cartas, remédio, mais roupa. Todo mundo exposto, e nada que sirva. Ninguém se olha ao fechar as malas.', note: 'A casa inteira ficou um pouco mais fria com você.' };
      const item = rng.pick(HIDDEN);
      book.hidden.push({ npcId: liars[0].id, item });
      run.addSuspicion(liars[0].id, 8);
      return { text: `As malas se abrem uma a uma. Na de ${liars[0].name}, debaixo do forro: ${item}. Faz-se um silêncio comprido.`, note: 'Está no Livro. Culpa ou vergonha, todos viram. A casa ficou mais fria com você.' };
    }
    case 'storm': {
      const saved = run.clueSystem.collect(choice) as Clue;
      reword(saved);
      const lost = run.clueSystem.all().find((c) => happening.clues!.includes(c.id) && c.id !== choice)!;
      lost.expires = run.day - 1;
      const more = saved.count !== undefined ? ` ${readPlace(run, saved)}` : saved.lost ? ' De quem é? Decida no Livro.' : '';
      return { gone: [saved.id, lost.id], text: `Você chega antes da água. ${saved.description}${more}`, note: `O que havia ${inRoom(lost.room)} se perdeu.` };
    }
    case 'toast': {
      if (choice === 'mourn') {
        everyone(run, 5);
        return { text: 'Você fala pouco, e de coisas pequenas: um casaco, um jeito de rir. Alguém chora. Alguém enche o seu copo.', note: 'Todos confiam um pouco mais em você.' };
      }
      if (choice === 'warn') {
        const top = [...run.aliveNPCs].sort((x, y) => run.suspicionOf(y.id) - run.suspicionOf(x.id))[0];
        run.addSuspicion(top.id, 9);
        run.changeThreat(7);
        return { text: `"Um brinde a quem matou, que está bebendo conosco." Ninguém bebe. Muitos olhos procuram ${top.name}. Alguns param em você.`, note: `A suspeita sobre ${top.name} cresceu, e a atenção sobre você também.` };
      }
      return { text: 'Você levanta o copo e não diz nada. É aceito como resposta.' };
    }
    case 'confession': {
      if (choice === 'later') {
        trust(a, -6);
        return { text: `"Claro. Outra hora." ${nameOf(a)} guarda a carta. Os dois sabem que não vai haver outra hora.`, note: `${nameOf(a)} confia menos em você.` };
      }
      trust(a, 10);
      const { text } = ask(run, run.npc(a)!, 'motive');
      const relation = run.relationOf(a);
      const bond = relation && book.learnBond(relation.a, relation.b) ? ` E há mais: com ${nameOf(partnerIn(relation, a))}, existe ${relation.topic}.` : '';
      return { text: `${text}${bond}`, note: 'Está no Livro. Ter motivo não é ter culpa.' };
    }
    case 'clock': {
      if (choice === 'leave') return { text: 'Você fecha a portinhola. O relógio pensa um pouco e volta a bater certo.' };
      run.changeThreat(9);
      return { bonus: true, text: 'Você empurra o ponteiro para trás. Por um tempo, a casa inteira acredita que é mais cedo.', note: 'Você ganhou uma ação. Alguém notou quem estava perto do relógio.' };
    }
  }
}
