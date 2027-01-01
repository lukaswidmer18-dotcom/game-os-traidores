import { TRAIN_CAST } from './train/cast';

export type Role = 'faithful' | 'traitor';

export interface NPCData {
  id: string;
  name: string;
  gender: 'f' | 'm';
  role: Role;
  personality: string;
  trustLevel: number; // 0-100: confiança inicial no jogador
  color: number; // cor da roupa no retrato e no mapa
  startRoom: string;
  /** Altura da "voz" sintetizada nas falas, em Hz. */
  voice: number;
}

/** Os oito da campanha. O papel aqui é só o valor inicial: cada partida sorteia os Traidores. */
export const NPC_DATA: NPCData[] = [
  {
    id: 'helena', name: 'Helena', gender: 'f', role: 'faithful',
    personality: 'Observadora e cautelosa. Suspeita de todos, mas raramente se expõe.',
    trustLevel: 42, color: 0xe8a0c0, startRoom: 'library', voice: 330,
  },
  {
    id: 'bento', name: 'Bento', gender: 'm', role: 'faithful',
    personality: 'Carismático e falante. Sempre tem uma explicação para tudo.',
    trustLevel: 58, color: 0x7090e8, startRoom: 'hall', voice: 175,
  },
  {
    id: 'marina', name: 'Marina', gender: 'f', role: 'faithful',
    personality: 'Ansiosa e hiperativa. Fala demais e às vezes se atropela.',
    trustLevel: 55, color: 0xa0d888, startRoom: 'kitchen', voice: 420,
  },
  {
    id: 'davi', name: 'Davi', gender: 'm', role: 'faithful',
    personality: 'Calmo e analítico. Prefere ouvir antes de falar.',
    trustLevel: 50, color: 0xf0c060, startRoom: 'garden', voice: 150,
  },
  {
    id: 'cassia', name: 'Cássia', gender: 'f', role: 'faithful',
    personality: 'Fria e estratégica. Mede cada palavra antes de soltá-la.',
    trustLevel: 45, color: 0xd080d0, startRoom: 'corridor', voice: 280,
  },
  {
    id: 'otto', name: 'Otto', gender: 'm', role: 'faithful',
    personality: 'Leal e direto. Defende os outros sem calcular os riscos.',
    trustLevel: 62, color: 0xe87050, startRoom: 'hall', voice: 120,
  },
  {
    id: 'rosa', name: 'Rosa', gender: 'f', role: 'faithful',
    personality: 'Cozinheira supersticiosa. Vê presságios em tudo e ouve cada conversa da casa.',
    trustLevel: 55, color: 0x88d8c0, startRoom: 'kitchen', voice: 250,
  },
  {
    id: 'tulio', name: 'Túlio', gender: 'm', role: 'faithful',
    personality: 'Mordomo formal. Conhece cada corredor da mansão e nunca esquece um rosto.',
    trustLevel: 50, color: 0xb8b8d8, startRoom: 'corridor', voice: 135,
  },
];

/** Quem só aparece nos casos avulsos. */
const NEWCOMERS: NPCData[] = [
  {
    id: 'amalia', name: 'Amália', gender: 'f', role: 'faithful',
    personality: 'Cantora que perdeu a voz. Fala baixo e escuta como ninguém.',
    trustLevel: 52, color: 0xc84a5a, startRoom: 'theater', voice: 295,
  },
  {
    id: 'inacio', name: 'Inácio', gender: 'm', role: 'faithful',
    personality: 'Ex-padre. Ouve confissões por hábito e acredita em poucas.',
    trustLevel: 56, color: 0x55506e, startRoom: 'chapel', voice: 112,
  },
  {
    id: 'vicente', name: 'Vicente', gender: 'm', role: 'faithful',
    personality: 'Fotógrafo de jornal. Repara na luz antes de reparar nas pessoas.',
    trustLevel: 54, color: 0x4a9aa8, startRoom: 'gallery', voice: 188,
  },
  {
    id: 'zilda', name: 'Zilda', gender: 'f', role: 'faithful',
    personality: 'Médica de poucas palavras. Pergunta curto e anota as pausas.',
    trustLevel: 48, color: 0xe6dccb, startRoom: 'infirmary', voice: 235,
  },
];

/** Todos que podem ser convidados à mansão. Cada caso avulso senta oito à mesa. */
export const HOUSE_POOL: NPCData[] = [...NPC_DATA, ...NEWCOMERS];
/** Todo mundo, da mansão e do trem. A ordem decide motivos: gente nova entra no fim. */
export const GUEST_POOL: NPCData[] = [...HOUSE_POOL, ...TRAIN_CAST];
export const TABLE_SIZE = NPC_DATA.length;

export function guest(id: string): NPCData | undefined {
  return GUEST_POOL.find((n) => n.id === id);
}

const NAME_BY_ID = new Map(GUEST_POOL.map((n) => [n.id, n.name]));

export function nameOf(id: string): string {
  return id === 'player' ? 'Você' : (NAME_BY_ID.get(id) ?? id);
}

/** Flexão de gênero: g(npc, 'eliminado', 'eliminada'). */
export function g(npc: Pick<NPCData, 'gender'>, masc: string, fem: string): string {
  return npc.gender === 'f' ? fem : masc;
}

/** "Rosa", "Rosa e Otto", "Rosa, Otto e Davi". */
export function joinNames(ids: string[]): string {
  const names = ids.map(nameOf);
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}
