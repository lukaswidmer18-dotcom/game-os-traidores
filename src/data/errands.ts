/**
 * O que se pede a quem fez aliança com você. As falas são as mesmas para Fiéis
 * e Traidores: só o que elas contam pode estar errado. {nome} pode ser
 * qualquer hóspede, então nada de adjetivo com gênero.
 */
export type ErrandKind = 'follow' | 'ask' | 'study';

export const ERRANDS: Record<ErrandKind, { offer: string; who: string; none: string }> = {
  follow: { offer: 'Siga alguém esta noite.', who: 'Quem devo seguir?', none: '' },
  ask: { offer: 'Pergunte por mim onde alguém passou a noite.', who: 'A quem eu pergunto?', none: 'Você já perguntou a todo mundo.' },
  study: { offer: 'Leve uma pista e estude com calma.', who: 'Qual delas?', none: 'Você não tem pista para emprestar.' },
};

export const TAKEN_ON: Record<ErrandKind, string[]> = {
  follow: ['Vou de meias. {nome} não vai ouvir nada.', 'Está bem. Fico atrás de {nome}, longe da vela.', 'Se eu não aparecer no café, você sabe atrás de quem eu fui: {nome}.'],
  ask: ['Deixe comigo. {nome} fala mais quando não é você quem pergunta.', 'Puxo conversa com {nome} e volto já.', 'Pergunto a {nome} como quem não quer nada.'],
  study: ['Empreste. Com uma lente e uma boa luz, isto ainda fala.', 'Fico com isto hoje. Amanhã digo o que encontrei.', 'Ninguém mais tocou nisso? Ótimo. Amanhã eu conto.'],
};
export const TAKEN_ON_NOTE: Record<ErrandKind, string> = {
  follow: 'O recado vem amanhã. Compare com o que você mesmo descobrir.',
  ask: 'A resposta vem ainda hoje. Se quiser conferir, pergunte à própria pessoa.',
  study: 'O resultado vem amanhã. Compare com as outras pistas daquela noite.',
};

export const FOLLOWED = [
  'Segui {nome}, como você pediu. Entrou {onde} e não saiu até tarde.', 'Fiquei atrás de {nome}. A porta que se fechou foi {onde}.', 'Fui de meias. {nome} passou a noite {onde}.',
];
export const LOST_SIGHT = [
  'Perdi {nome} na escada. Apagaram a vela, e quando acendi a minha já não havia ninguém.', 'Segui {nome} até a primeira curva do corredor. Depois, só escuro. Sinto muito.',
];
/** A mesa mandou a pessoa embora antes da noite. */
export const GONE = 'Não houve quem seguir. {nome} saiu desta casa antes de escurecer, e você sabe por quê.';
export const FOLLOWED_VICTIM = 'Eu estava atrás de {nome}, como você pediu. {Onde}, a porta bateu na minha cara. Depois veio o grito. Eu não entrei.';
export const ASKED = ['Falei com {nome}. Diz que estava {onde}, {com}.', '{nome} respondeu sem pestanejar: {onde}, {com}.', 'Perguntei a {nome}. Foi {onde}, {com}. Palavras dessa pessoa.'];
export const ASKED_AGAIN = ['Foi o que eu ouvi: {onde}.', 'Repito: {onde}. Foi essa a resposta.'];
export const STUDIED = ['Olhei aquela pista com calma. Há mais uma coisa nela.', 'Virei a pista do avesso, e apareceu outra marca.', 'Passei a noite com a pista e uma lente. Valeu a pena.'];
export const STUDIED_FAKE = ['Olhei com calma. Esta pista foi posta ali. Alguém queria que você achasse.', 'Isto não caiu: arrumaram no chão. Eu não confiaria nela.'];

/** Bilhete no bolso de quem morreu antes de contar. */
export const LAST_NOTE = 'No forro, um papel dobrado com o seu nome.';

export const CALLED_OUT = [
  'Eu contei o que vi. Ou o que achei que vi. Estava escuro, você sabe.', 'Então eu errei. As pessoas erram. Você nunca errou?', 'Está bem. Não vou discutir. Mas não me peça mais nada.',
];
export const FOUND_OUT: Record<ErrandKind, string> = {
  follow: 'O recado sobre {nome} não bate com o que você descobriu.',
  ask: '{nome} contou outra coisa a você.',
  study: 'O traço que leu na pista não é o que você viu.',
};
