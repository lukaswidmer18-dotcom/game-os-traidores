import { Rng } from '../core/rng';
import { NPCData } from '../data/npcs';
import { NIGHT_ROOMS } from '../data/rooms';
import { SECRETS, Secret } from '../data/secrets';
import { TRAIT_KINDS, TRAIT_VALUES, TraitFact, Traits } from '../data/traits';

/** O que alguém DIZ sobre a própria noite. Pode ser mentira. */
export interface Claim {
  npcId: string;
  night: number;
  room: string;
  with: string[];
  /** Segunda versão, dada depois de um confronto. */
  revised?: boolean;
}

/** O que alguém diz ter visto. Fiéis dizem a verdade; Traidores plantam o traço de outra pessoa. */
export interface Sighting {
  npcId: string;
  night: number;
  trait: TraitFact;
  /** Conclusão do jogador diante de uma pista: pode estar errada. */
  deduced?: boolean;
  /** Achado na cena do crime, com a lupa. */
  scene?: boolean;
  /** Lido numa pista por quem ficou com ela uma noite. */
  studied?: boolean;
}

/** O que de fato aconteceu numa noite, mais as versões que cada um contará. */
export interface NightRecord {
  night: number;
  crimeRoom: string;
  culpritId: string;
  victimId: string | null;
  truth: Record<string, string>;
  claims: Record<string, Claim>;
  sightings: Record<string, Sighting>;
}

/** Alguém diz ter visto uma pessoa num cômodo. `by === about`: a própria pessoa se traiu. */
export interface Testimony {
  by: string;
  night: number;
  about: string;
  room: string;
  /** Derrubado: quem contou se atrapalhou. */
  struck?: boolean;
  /** Não foi visto: o giz nos sapatos mostrou. */
  chalk?: boolean;
  /** Recado de quem o jogador mandou seguir a pessoa. */
  errand?: boolean;
}

/** Com `a === b`, a pessoa contradisse a si mesma. */
export interface Conflict {
  night: number;
  a: string;
  b: string;
  room: string;
  chalk?: boolean;
  /** No trem: ninguém viu esta pessoa passar. */
  line?: boolean;
}

/** Cômodo a verificar depois que alguém muda a própria história. */
export interface Verification {
  id: string;
  npcId: string;
  night: number;
  secretId: string;
  room: string;
  holds: boolean;
  done: boolean;
}

export interface SecretKeeper {
  npcId: string;
  secretId: string;
}

export function secretById(id: string): Secret {
  return SECRETS.find((s) => s.id === id) ?? SECRETS[0];
}

interface NightInput {
  rng: Rng;
  night: number;
  alive: NPCData[];
  traits: Record<string, Traits>;
  culpritId: string;
  victimId: string | null;
  keepers: SecretKeeper[];
  /** Cena da véspera. As noites seguintes sorteiam a sua. */
  scene?: string;
}

/**
 * Simula uma noite: distribui as pessoas pelos cômodos, comete o crime e
 * escreve o que cada um dirá depois. Toda contradição do jogo nasce daqui, e
 * por isso sempre tem uma explicação verdadeira.
 */
export function simulateNight(input: NightInput): NightRecord {
  const { rng, night, alive, traits, culpritId, victimId, keepers, scene = 'office' } = input;
  const active = keepers.filter((k) =>
    k.npcId !== victimId && alive.some((n) => n.id === k.npcId) && (night === 0 || rng.chance(0.6)));
  const hideouts = active.map((k) => secretById(k.secretId).room);

  const rooms = rng.shuffle(NIGHT_ROOMS.filter((r) => !hideouts.includes(r) && !(night === 0 && r === scene)));
  const crimeRoom = night === 0 ? scene : rooms.pop()!;

  const truth: Record<string, string> = {};
  if (culpritId !== 'player') truth[culpritId] = crimeRoom;
  if (victimId) truth[victimId] = crimeRoom;
  active.forEach((k, i) => {
    truth[k.npcId] = hideouts[i];
  });

  const others = rng.shuffle(alive.filter((n) => !(n.id in truth)).map((n) => n.id));
  const groups: Array<{ room: string; ids: string[] }> = [];
  while (others.length > 0) {
    const roll = rng.next();
    const size = roll < 0.18 ? 1 : roll < 0.72 ? 2 : 3;
    const ids = others.splice(0, size);
    const room = rooms.pop()!;
    groups.push({ room, ids });
    for (const id of ids) truth[id] = room;
  }

  const claims: Record<string, Claim> = {};
  for (const group of groups) {
    for (const id of group.ids) {
      claims[id] = { npcId: id, night, room: group.room, with: group.ids.filter((o) => o !== id) };
    }
  }

  const emptyRoom = () => rooms[Math.floor(rng.next() * rooms.length)] ?? NIGHT_ROOMS[1];
  const inventAlibi = (id: string, boldness: number): Claim => {
    if (groups.length > 0 && rng.chance(boldness)) {
      const group = rng.pick(groups);
      return { npcId: id, night, room: group.room, with: rng.chance(0.5) ? [...group.ids] : [] };
    }
    return { npcId: id, night, room: emptyRoom(), with: [] };
  };

  for (const k of active) claims[k.npcId] = inventAlibi(k.npcId, 0.7);

  if (culpritId !== 'player') {
    const partner = alive.find((n) => n.role === 'traitor' && n.id !== culpritId);
    const partnerGroup = partner && groups.find((group) => group.ids.includes(partner.id));
    if (partner && partnerGroup && rng.chance(0.35)) {
      // Álibi combinado: o cúmplice confirma o culpado
      claims[culpritId] = { npcId: culpritId, night, room: partnerGroup.room, with: [...partnerGroup.ids] };
      claims[partner.id] = { ...claims[partner.id], with: [...claims[partner.id].with, culpritId] };
    } else {
      claims[culpritId] = inventAlibi(culpritId, 0.5);
    }
  }

  const sightings: Record<string, Sighting> = {};
  const culpritTraits = traits[culpritId];
  for (const npc of alive) {
    if (npc.id === victimId) continue;
    if (npc.role === 'faithful') {
      if (!rng.chance(0.45)) continue;
      const kind = rng.pick(TRAIT_KINDS);
      sightings[npc.id] = { npcId: npc.id, night, trait: { kind, value: culpritTraits[kind] } };
    } else if (rng.chance(0.6)) {
      sightings[npc.id] = { npcId: npc.id, night, trait: falseTrait(rng, culpritTraits) };
    }
  }

  return { night, crimeRoom, culpritId, victimId, truth, claims, sightings };
}

/** Um traço que o culpado NÃO tem. */
export function falseTrait(rng: Rng, real: Traits): TraitFact {
  const kind = rng.pick(TRAIT_KINDS);
  return { kind, value: rng.pick(TRAIT_VALUES[kind].filter((v) => v !== real[kind])) };
}

/**
 * Contradições entre versões da mesma noite: duas pessoas dizem ter estado no
 * mesmo cômodo sem se citarem, ou uma cita alguém que se declara em outro lugar.
 */
export function findConflicts(claims: Claim[]): Conflict[] {
  const out: Conflict[] = [];
  for (let i = 0; i < claims.length; i++) {
    for (let j = i + 1; j < claims.length; j++) {
      const a = claims[i];
      const b = claims[j];
      if (a.night !== b.night) continue;
      const aCites = a.with.includes(b.npcId);
      const bCites = b.with.includes(a.npcId);
      const clash = a.room === b.room ? !(aCites && bCites) : aCites || bCites;
      if (clash) out.push({ night: a.night, a: a.npcId, b: b.npcId, room: aCites || a.room === b.room ? a.room : b.room });
    }
  }
  return out;
}

/** Nova versão de quem foi apanhado. O Fiel conta a verdade; o Traidor inventa outra desculpa. */
export function reviseStory(
  rng: Rng,
  record: NightRecord,
  npc: NPCData,
  keepers: SecretKeeper[],
  /** Cômodo que a pessoa já deixou escapar: a nova versão parte dele. */
  slipped?: string,
): { claim: Claim; verification: Verification } {
  const own = npc.role === 'faithful' ? keepers.find((k) => k.npcId === npc.id) : undefined;
  const occupied = new Set(Object.values(record.truth));
  const free = SECRETS.filter((s) => !occupied.has(s.room) && !keepers.some((k) => k.secretId === s.id));
  const hinted = SECRETS.find((s) => s.room === slipped);
  const secret = own ? secretById(own.secretId) : hinted ?? rng.pick(free.length > 0 ? free : SECRETS);
  return {
    claim: { npcId: npc.id, night: record.night, room: secret.room, with: [], revised: true },
    verification: {
      id: `verify_${record.night}_${npc.id}`,
      npcId: npc.id, night: record.night, secretId: secret.id, room: secret.room, holds: own !== undefined, done: false,
    },
  };
}
