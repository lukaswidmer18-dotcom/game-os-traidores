/** Lembranças que atravessam a meia-noite: vantagens da campanha. */
export type Boon = 'hour' | 'friend' | 'memory' | 'candle' | 'bonds';

export const BOONS: Record<Boon, { title: string; text: string }> = {
  hour: { title: 'Hora roubada', text: 'Uma ação a mais por dia.' },
  friend: { title: 'Um rosto amigo', text: 'Um hóspede Fiel começa cada noite como seu aliado.' },
  memory: { title: 'Já ouvi isto', text: 'Dois álibis da véspera já aparecem no Livro.' },
  candle: { title: 'Passo leve', text: 'Vigiar à noite rende mais e arrisca metade.' },
  bonds: { title: 'Conheço vocês', text: 'Todos os laços já vêm anotados, e todos confiam um pouco mais em você.' },
};

export type Difficulty = 'easy' | 'normal' | 'hard';

/** A dificuldade nunca muda o mistério, só a margem de erro de quem investiga. */
export interface Level {
  name: string;
  text: string;
  /** Ações somadas ao dia. */
  actions: number;
  /** Peso das suas provas diante da mesa. */
  proof: number;
  /** Multiplica o risco de circular à noite. */
  risk: number;
  /** Chance de um Traidor confrontado sustentar a mentira. */
  nerve: number;
  /** O Livro pinta as contradições sozinho e a casa dá conselhos. */
  guidance: boolean;
}

export const LEVELS: Record<Difficulty, Level> = {
  easy: { name: 'Fácil', text: 'Uma ação a mais por dia, provas mais fortes e metade do risco à noite.', actions: 1, proof: 1.3, risk: 0.5, nerve: 0.15, guidance: true },
  normal: { name: 'Normal', text: 'O caso como foi pensado.', actions: 0, proof: 1, risk: 1, nerve: 0.35, guidance: true },
  hard: { name: 'Difícil', text: 'Uma ação a menos, provas mais fracas, e o Livro não aponta contradições.', actions: -1, proof: 0.8, risk: 1.5, nerve: 0.55, guidance: false },
};

export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

/** O que pode variar de um caso para outro. O padrão é o jogo avulso. */
export interface Rules {
  difficulty: Difficulty;
  /** Traidores entre os hóspedes. */
  traitors: number;
  actions: number;
  /** Fiéis que mentem para esconder um segredo. */
  keepers: number;
  plants: 'never' | 'sometimes' | 'always';
  dark: boolean;
  /** Hóspedes tomados pela casa: só dizem onde estavam e votam ao acaso. */
  taken: string[];
  boons: Boon[];
}

export function defaultRules(traitorPlayer: boolean): Rules {
  return { difficulty: 'normal', traitors: traitorPlayer ? 1 : 2, actions: 7, keepers: 1, plants: 'sometimes', dark: false, taken: [], boons: [] };
}
