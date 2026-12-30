/**
 * As conversas difíceis com o ex, uma por capítulo da campanha. A pessoa
 * esquece à meia-noite, mas alguma coisa fica: muda a saudação do capítulo
 * seguinte e, somadas, as respostas mudam os três finais.
 */
export type Reply = 'truth' | 'lie' | 'silence';

export interface Confidence {
  question: string;
  options: Record<Reply, string>;
  reactions: Record<Reply, string>;
}

export const REPLIES: Reply[] = ['truth', 'lie', 'silence'];
export const REPLY_NAME: Record<Reply, string> = { truth: 'Verdade', lie: 'Mentira', silence: 'Silêncio' };

/** Nada aqui pode depender de quem é Traidor nem do que já houve no capítulo. */
export const CONFIDENCES: Confidence[] = [
  {
    question: 'Seis anos, e você saiu com uma mala. Só quero saber uma coisa. Havia outra pessoa?',
    options: {
      truth: 'Não havia ninguém. Eu não me lembro do motivo, e isso me assusta.',
      lie: 'Não foi nada com você. Eu só precisava de ar.',
      silence: 'Olhar para a marca da aliança e não responder.',
    },
    reactions: {
      truth: 'Isso não é uma resposta. Mas é a primeira vez que você parece ter tanto medo quanto eu tive.',
      lie: 'Ar. Está bem. É uma palavra pequena para seis anos.',
      silence: 'Foi o que você fez da outra vez também. Pelo menos é coerente.',
    },
  },
  {
    question: 'Você me olha como se já soubesse o que eu vou dizer. Pare com isso, ou me explique.',
    options: {
      truth: 'Esta noite já aconteceu. Só eu me lembro.',
      lie: 'É impressão sua. A viagem foi longa.',
      silence: 'Mudar de assunto.',
    },
    reactions: {
      truth: 'Você nunca soube contar mentira esquisita. Só as simples. Então eu não sei o que fazer com essa.',
      lie: 'Claro. A viagem.',
      silence: 'Falar da chuva. Que ideia. Fomos casados, eu conheço as suas portas de saída.',
    },
  },
  {
    question: 'Você passou por três móveis no escuro sem encostar em nenhum. Como conhece esta casa?',
    options: {
      truth: 'Acho que já estive aqui. Acho que fiz alguma coisa.',
      lie: 'Estudei a planta antes de vir.',
      silence: 'Apagar a lanterna por um instante.',
    },
    reactions: {
      truth: 'Então descubra o quê. E quando descobrir, eu quero ouvir de você, e não de outra pessoa.',
      lie: 'Você trouxe uma planta e esqueceu o guarda-chuva. Sei.',
      silence: 'No escuro também dá para ouvir quando você não responde.',
    },
  },
  {
    question: 'Tire as luvas. Deixe eu ver as suas mãos.',
    options: {
      truth: 'Tirar as luvas. Fui eu quem abriu o cofre.',
      lie: 'Estou com frio. Só isso.',
      silence: 'Esconder as mãos nos bolsos.',
    },
    reactions: {
      truth: 'Fale mais baixo. Eu não vou contar a ninguém. Mas não me peça para achar isso normal.',
      lie: 'Suas mãos nunca ficaram frias. Eu me lembro das suas mãos.',
      silence: 'É, foi o que eu pensei.',
    },
  },
  {
    question: 'Está bem, amanhã pode não chegar. Você está com isso preso na garganta desde o jantar. O que é?',
    options: {
      truth: 'Velhart ia publicar o que fez a você. Eu sumi para que ele se calasse.',
      lie: 'Nada. Era só saudade.',
      silence: 'Dizer que não é a hora.',
    },
    reactions: {
      truth: 'Você decidiu isso sem me perguntar. Seis anos, e não me perguntou. Fique aqui. Eu ainda não terminei de sentir raiva.',
      lie: 'Saudade. Você ensaiou uma coisa grande e me disse uma pequena.',
      silence: 'Nunca é. Um dia você vai olhar para o relógio e não vai haver mais hora nenhuma.',
    },
  },
  {
    question: 'Eu sonho com você há dias, e sempre me deve uma explicação. Qual é?',
    options: {
      truth: 'Escolhi por nós dois e chamei isso de proteger você. Me desculpe.',
      lie: 'Sonho não quer dizer nada.',
      silence: 'Pedir só mais uma noite.',
    },
    reactions: {
      truth: 'Era isso. Engraçado. No sonho eu também demorava a responder. Vá, termine o que veio fazer. Eu espero.',
      lie: 'Talvez não. Mas quem acordou com o travesseiro molhado fui eu.',
      silence: 'Noite é a única coisa que nesta casa nunca faltou.',
    },
  },
];

/** Como o ex recebe o jogador no capítulo seguinte, conforme a última resposta. */
export const ECHOES: Array<Partial<Record<Reply, string>>> = [
  {},
  {
    truth: 'Acordei achando que você tinha me contado uma coisa importante. Que bobagem. Boa noite.',
    lie: 'Não sei por quê, mas hoje eu não acreditaria em você nem se me dissesse as horas.',
  },
  {
    truth: 'Tive um sonho em que a noite se repetia, e era você quem me avisava.',
    lie: 'Fique onde eu possa ouvir os seus passos. Não sei de onde veio isso. Só fique.',
  },
  {
    truth: 'Que bom que é você. Mas por que está de luvas? Aqui dentro não faz frio.',
    lie: 'Luvas, aqui dentro. E você vai ter uma explicação ótima, não vai?',
  },
  {
    truth: 'Quando você entrou, tive vontade de segurar a sua mão. Não comente.',
    lie: 'Você está com cara de quem ensaiou alguma coisa no espelho.',
  },
  {
    truth: 'Sonhei que você me pedia desculpas. E que eu já tinha aceitado, antes de você começar.',
    lie: 'Sonhei com você numa sala com oito cadeiras. Você mentia para as oito.',
  },
];

export type Closeness = 'close' | 'apart' | 'broken';

/** O que as respostas somam ao fim da campanha. */
export function closeness(replies: Array<Reply | null>): Closeness {
  const count = (kind: Reply) => replies.filter((r) => r === kind).length;
  if (count('truth') >= 3 && count('truth') > count('lie')) return 'close';
  return count('lie') >= 2 && count('lie') >= count('truth') ? 'broken' : 'apart';
}
