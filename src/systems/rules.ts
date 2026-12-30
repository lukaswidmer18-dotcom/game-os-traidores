/** Lembranças que atravessam a meia-noite: vantagens da campanha. */
export type Boon = 'hour' | 'friend' | 'memory' | 'candle' | 'bonds';

export const BOONS: Record<Boon, { title: string; text: string }> = {
  hour: { title: 'Hora roubada', text: 'Uma ação a mais por dia.' },
  friend: { title: 'Um rosto amigo', text: 'Um hóspede Fiel começa cada noite como seu aliado.' },
  memory: { title: 'Já ouvi isto', text: 'Dois álibis da véspera já aparecem no Livro.' },
  candle: { title: 'Passo leve', text: 'Vigiar à noite rende mais e arrisca metade.' },
  bonds: { title: 'Conheço vocês', text: 'Todos os laços já vêm anotados, e todos confiam um pouco mais em você.' },
};

/** O que pode variar de um caso para outro. O padrão é o jogo avulso. */
export interface Rules {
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
  return { traitors: traitorPlayer ? 1 : 2, actions: 7, keepers: 1, plants: 'sometimes', dark: false, taken: [], boons: [] };
}
