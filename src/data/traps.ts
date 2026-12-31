import type { Shape } from './shapes';

/** O que se arma antes de dormir. Cada armadilha responde a uma pergunta, e sempre com a verdade. */
export type TrapKind = 'chalk' | 'flour' | 'bell';

export const TRAPS: Record<TrapKind, { title: string; question: string; text: string; who: string; hint: string }> = {
  chalk: {
    title: 'Giz nas solas', question: 'Onde esta pessoa vai estar?', text: 'As marcas mostram, de manhã, o caminho que ela fez.',
    who: 'Nos sapatos de quem você passa o giz?', hint: 'De manhã, siga as marcas até o cômodo. Se a pessoa contar outra coisa, você vai saber.',
  },
  flour: {
    title: 'Farinha no chão', question: 'Quem vem atrás desta pessoa?', text: 'Se o vulto for até ela, deixa a pegada e a marca da mão.',
    who: 'Ao pé de qual cama você espalha a farinha?', hint: 'Só serve se atacarem essa pessoa. O alvo costuma ser quem desmente uma mentira ou quem anda com você.',
  },
  bell: {
    title: 'Sino na porta', question: 'Dá tempo de salvar?', text: 'Se o vulto for até ela, o sino toca. Às vezes, basta.',
    who: 'Em qual porta você amarra o sino?', hint: 'Só serve se atacarem essa pessoa. O barulho espanta o vulto em pouco mais da metade das vezes.',
  },
};
export const TRAP_ORDER: TrapKind[] = ['chalk', 'flour', 'bell'];

export const FLOUR_MARKS = {
  shoes: {
    botas: ['Um solado grosso, de sulcos fundos, vem até a cama e volta. São botas.', 'O salto largo de uma bota esperou aqui, parado, até a farinha assentar em volta.'],
    sapatos: ['Uma sola lisa e estreita vem até a cama e volta. São sapatos.', 'Quem esperou aqui usava sapatos: a farinha ficou lisa debaixo do pé.'],
  },
  hand: {
    destra: ['No batente, a palma branca de uma mão direita.', 'Cinco dedos de farinha na maçaneta, da mão direita.'],
    canhota: ['No batente, a palma branca de uma mão esquerda.', 'Cinco dedos de farinha na maçaneta, da mão esquerda.'],
  },
} as const;

export const CHALK_END = [
  'As marcas de giz de {nome} terminam aqui, em volta de uma cadeira. Foi {onde} que passou a noite.', 'O giz de {nome} entra neste cômodo e só sai de manhã. Foi {onde} que passou a noite.',
  'Aqui o giz se espalha: idas e voltas, horas a fio. {nome} passou a noite {onde}.',
];
export const CHALK_DEAD = 'As marcas de giz de {nome} terminam aqui, e não voltam. Ao lado, sem giz, a pegada de outra pessoa:';

/** O que se vê pelo vidro da porta trancada. */
export const GLASS_LINES = {
  passing: ['Alguém passa sem pressa.', 'Passos. Seguem em frente.', 'Uma sombra cruza a luz do corredor.', 'Alguém vai na direção da escada.'],
  stopping: ['Esta sombra para diante da sua porta.', 'A sua maçaneta gira uma vez, devagar.', 'Depois, a sombra segue. Mais tarde, um grito.'],
};

export const GLASS_ASK = 'Como era a sombra que parou?';
export const SHAPE_TEXT: Record<Shape, { title: string; seen: string }> = {
  bun: { title: 'Um coque no alto', seen: 'Tinha um coque no alto da cabeça' },
  full: { title: 'Cabelo cheio ou solto', seen: 'Tinha o cabelo cheio ou solto' },
  close: { title: 'Cabeça de contorno liso', seen: 'Tinha a cabeça de contorno liso' },
  veiled: { title: 'Um pano na cabeça', seen: 'Cobria a cabeça com um pano' },
};
