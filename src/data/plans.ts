/**
 * O que os Traidores estão tentando fazer neste caso. O jogador não é avisado:
 * percebe pelos efeitos. Cada plano deixa uma brecha para quem repara.
 */
export type PlanId = 'cleaner' | 'framer' | 'friend' | 'silencer';

export const PLANS: Record<PlanId, { title: string; /** {a} age, {b} é o alvo. */ story: string; tell: string }> = {
  cleaner: {
    title: 'Apagar os rastros', story: 'O plano era limpar. Todo dia, enquanto você conversava, uma pista sumia do chão.',
    tell: 'A brecha: quem lava um chão também pisa nele.',
  },
  framer: {
    title: 'Um culpado de encomenda', story: 'O plano era entregar {b}. Os boatos, as pistas falsas, tudo apontava para a mesma pessoa.',
    tell: 'A brecha: provas de verdade nunca concordam tanto.',
  },
  friend: {
    title: 'Perto de você', story: 'O plano era a sua confiança. {a} procurou você antes de todos, e prometia um voto que nunca dava.',
    tell: 'A brecha: na mesa, a promessa de {a} e o voto de {a} não batiam.',
  },
  silencer: {
    title: 'Quem viu não fala', story: 'O plano era calar as testemunhas. Quem tinha visto alguma coisa recebia um bilhete de madrugada.',
    tell: 'A brecha: o medo de alguém dizia quem proteger naquela noite.',
  },
};

/** A pista que a limpeza deixa no lugar da que levou. */
export const WASHED = [
  'O chão foi lavado há pouco e ainda está molhado. Quem limpou, porém, deixou o seu:', 'Alguém esfregou esta parte do assoalho até clarear. No balde esquecido ao lado:',
  'Havia alguma coisa aqui. Agora há um retângulo limpo na poeira e, no canto dele:', 'Cheira a sabão. A pressa de quem lavou também deixou rastro:',
];
export const WASHING = ['Água correndo {onde}. Alguém está limpando alguma coisa.', 'Um balde se arrasta {onde}. Quando para, faz-se silêncio demais.', 'O som de um pano no assoalho, {onde}. A esta hora?'];

/** Quem recebeu a ameaça não conta o que viu, mas conta que tem medo. */
export const SILENCED = [
  '"Não me pergunte isso. Por favor." {nome} olha para a porta antes de olhar para você.', '"Eu não vi nada. Entendeu? Nada." A mão de {nome} amassa um bilhete dentro do bolso.',
  '{nome} abre a boca, muda de ideia e balança a cabeça. "Ainda quero acordar amanhã."',
];
export const SILENCED_NOTE = '{nome} sabe de alguma coisa e recebeu uma ameaça. Se confiar mais em você, talvez fale. À noite, pode precisar de proteção.';

/** O forro da mala de quem está sendo incriminado: o objeto é igual aos outros, a costura, não. */
export const RESEWN = 'O forro foi descosturado e refeito há pouco, com linha nova.';
