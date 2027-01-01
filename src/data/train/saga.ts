import type { Chapter, Ending, Page, Story } from '../campaign';
import type { Confidence, Reply } from '../confidences';
import { joinNames, nameOf, NPCData } from '../npcs';
import { TRAIN_CAST } from './cast';

/**
 * O Noturno de Velhart. A viagem que levou o jogador à mansão pela primeira
 * vez, antes da primeira meia-noite. Ela volta como lembrança, e a lembrança
 * não sabe de quem foi a culpa: por isso os oito estão de novo nos bancos a
 * cada capítulo. Quem ela perde fica sem rosto.
 *
 * O envelope roubado era do próprio jogador. Dentro, a combinação do cofre das
 * Meias-Noites. A história termina onde a outra começa.
 *
 * Nada aqui supõe o que o jogo pode desmentir, nem usa as palavras que
 * `local` troca: estas páginas aparecem também fora do trem.
 */
export const JOURNEY_TITLE = 'O Noturno de Velhart';

const ALL = TRAIN_CAST.map((n) => n.id);
const note = (text: string): Page => ({ scene: 'letter.read', text });

/** O túnel: a viagem recomeça. Só na primeira vez é preciso explicar. */
const TUNNEL: Page = { scene: 'cabin.tunnel', text: 'Então veio um túnel. Quando a luz voltou, todos os bancos estavam ocupados de novo, e a viagem começava outra vez.' };

const velhartNote = (found: string): Page[] => [
  { scene: 'seal.cut', text: found },
  note('Debaixo do lacre, a letra de Velhart: "Pus oito pessoas neste trem. Todas têm motivo para me odiar. Se o envelope chegar mesmo assim, quem o traz serve para o meu cofre."'),
  TUNNEL,
];

const secret: Page[] = [
  { scene: 'seal.open', text: 'Você cortou o último lacre. "Eu sabia que você ia abrir. Quatro à direita, dois à esquerda, cinco à direita. Decore e queime este papel. O resto eu digo pessoalmente."' },
  { scene: 'seal.burn', text: 'Você decorou, e queimou. Foi a única ordem de Velhart que você cumpriu até o fim.' },
  TUNNEL,
];

export const JOURNEY_CHAPTERS: Chapter[] = [
  {
    title: 'Primeira Parada: O Envelope',
    epigraph: 'Quem viaja de noite não vê o que deixou para trás.',
    role: 'investigator',
    crime: 'mail',
    rules: { plants: 'never' },
    changes: ['Dois Traidores entre os oito', 'Nenhuma pista plantada', '{acoes} ações por dia'],
    morning: 'De manhã, o cofre do Vagão-Correio estava aberto. O envelope era seu.',
    opening:
      'O envelope roubado era o seu, e você não pode dizer isso a ninguém. Dois dos oito passageiros são Traidores. Pergunte onde cada um estava e quantos viu passar: o número tem de bater com os álibis.',
    second: 'Perguntaram o que havia no envelope. Ninguém perguntou de quem era.',
    greeting: 'Você não dormiu. Eu conheço essa cara. Passei um inverno inteiro olhando para ela.',
    // As duas primeiras páginas vêm antes do embarque
    intro: (s) => [
      { scene: 'cabin.window', text: 'A lembrança volta pelo barulho: ferro contra ferro, e chuva no vidro. Antes da primeira meia-noite, houve uma viagem de trem.' },
      note('Velhart tinha escrito uma vez só. "Preciso de alguém que não faça perguntas. A passagem vai junto, e um envelope. Traga-o fechado."'),
      { scene: 'seal.whole', text: 'Três lacres. Você deixou o envelope no cofre do Vagão-Correio e disse a si que não tinha curiosidade.' },
      { scene: 'cabin.tie', text: `No banco da frente estava ${s.ex.name}. Anos antes, na noite em que você largou tudo, foi quem abriu a porta. Nenhum dos dois esperava aquele encontro.` },
    ],
    won: (s) => [
      { scene: 'stop.leave', who: s.culprits, text: `${joinNames(s.culprits)} desceram numa estação sem nome. Revistaram as duas malas. O envelope não apareceu.` },
      TUNNEL,
      { scene: 'cabin.window', text: 'Não era o trem que voltava. Era a lembrança. Ela sabe que houve um crime. Só não sabe mais de quem foi a culpa.' },
    ],
    lost: (s) => [
      { scene: 'cabin.dark', text: `A última luz do vagão se apagou. Eram ${joinNames(s.culprits)}. Você soube tarde demais.` },
      TUNNEL,
      { scene: 'cabin.window', text: 'Não era o trem que voltava. Era a lembrança. Ela sabe que houve um crime. Só não sabe mais de quem foi a culpa.' },
    ],
  },
  {
    title: 'Segunda Parada: O Foguista',
    epigraph: 'No túnel, todo mundo fecha os olhos ao mesmo tempo.',
    role: 'investigator',
    crime: 'stoker',
    rules: { dark: true },
    changes: ['O trem está às escuras', 'Pistas só aparecem de perto', 'O mapa não mostra os passageiros', '{acoes} ações por dia'],
    morning: 'Sem foguista não havia luz. O trem andava mesmo assim.',
    opening:
      'Alguém trancou o foguista para fora na última parada, e o trem ficou às escuras. São dois Traidores, outra vez. Leve a lanterna a cada vagão: as pistas só brilham quando você está perto, e o mapa não diz onde estão as pessoas.',
    second: 'De noite, no escuro, alguém parou diante da sua porta. Ficou ali o tempo de um túnel, e foi embora.',
    greeting: 'Cuidado com o degrau. No meu você também tropeçava.',
    intro: (s) => [
      { scene: 'cabin.dark', text: 'Desta vez a lembrança veio sem luz. Ficaram a chuva, os trilhos e algumas vozes falando baixo.' },
      { scene: 'cabin.row', text: `Na outra vez, a culpa era de ${joinNames(s.culprits)}. Desta, ninguém se lembrava disso. Só você.` },
      { scene: 'cabin.window', text: 'Ninguém a bordo tinha pago a própria passagem. Alguém quis aquelas oito pessoas neste trem, com você.' },
    ],
    won: (s) => [
      { scene: 'stop.leave', who: s.culprits, text: `${joinNames(s.culprits)} desceram com a lanterna na mão, para procurar o foguista na linha.` },
      ...velhartNote('No Vagão do Carvão, entre as pedras, estava o seu envelope. Um dos lacres tinha sido cortado.'),
    ],
    lost: (s) => [
      { scene: 'cabin.dark', text: `No escuro, ninguém viu ${joinNames(s.culprits)} chegarem perto. Nem você.` },
      ...velhartNote('De manhã, o envelope estava no seu banco, como se nunca tivesse saído dali. Um dos lacres tinha sido cortado.'),
    ],
  },
  {
    title: 'Terceira Parada: A Sua Mão',
    epigraph: 'Ninguém rouba o que já é seu. É o que se diz.',
    role: 'traitor',
    crime: 'mail',
    rules: {},
    changes: ['Nesta lembrança, o Traidor é você', 'Uma pessoa a bordo é sua cúmplice', '{acoes} ações por dia'],
    morning: 'O cofre do correio estava aberto de novo. Desta vez, a lâmina quente estava na sua mala.',
    opening:
      'Nesta lembrança, quem abriu o cofre foi você: queria ler o envelope antes dos outros. Agora há oito pessoas contando quem passou. Descubra que vagão ficou vazio, porque esse será o seu álibi, e recolha os rastros antes do Conselho.',
    second: 'Você mentiu para a mesa inteira e dormiu bem. Talvez fosse isso que Velhart queria saber.',
    greeting: 'Você está com cheiro de lacre queimado. Não me diga nada. Ainda não.',
    intro: () => [
      { scene: 'seal.cut', text: 'A lembrança mudou de lado. O envelope estava no seu colo, e a lâmina ainda estava quente.' },
      { scene: 'cabin.row', text: 'Oito pessoas que Velhart tinha prejudicado. Se soubessem para quem você trabalhava, nenhuma delas ia querer que você chegasse.' },
      { scene: 'seal.cut', text: 'Faltava um lacre. Você já sabia que ia abrir.' },
    ],
    won: () => [{ scene: 'cabin.dark', text: 'Ninguém desconfiou a tempo. O silêncio do trem era todo seu, e não era bom.' }, ...secret],
    lost: () => [{ scene: 'stop.leave', who: ['player'], text: 'Apontaram para você, e com razão. Deixaram você numa plataforma vazia, debaixo de chuva, com o envelope na mão.' }, ...secret],
  },
  {
    title: 'Última Parada: O Freio',
    epigraph: 'Todo trem para. A questão é onde.',
    role: 'investigator',
    crime: 'brake',
    rules: { actions: 6, keepers: 2, plants: 'always' },
    changes: ['Só {acoes} ações por dia', 'Dois Traidores e dois inocentes com segredos', 'Sempre há uma pista plantada por noite', 'Você já sabe o motivo de cada um'],
    morning: 'A alavanca do freio estava serrada até a metade. A próxima estação era Velhart.',
    opening:
      'Alguém serrou o freio para que o trem passe direto por Velhart, com você dentro. São dois Traidores e {acoes} ações por dia. Dois inocentes também escondem alguma coisa: quando a história mudar, vá ao lugar e verifique.',
    second: 'A chuva apertou. Pela janela, lá no alto, apareceu uma construção escura com uma luz acesa.',
    greeting: 'É amanhã que você desce, não é? Então a gente tem hoje.',
    intro: (s) => [
      { scene: 'cabin.window', text: 'A última lembrança tem cheiro de chuva e de ferro. O trem descia a serra, e a próxima parada era Velhart.' },
      { scene: 'cabin.tie', mood: 'sad', text: `"Eu olhei a tabela", disse ${s.ex.name}. "Há anos que ninguém desce nessa estação."` },
      { scene: 'seal.burn', text: 'A combinação você já sabia de cor. Faltava lembrar por que tinha aceitado o trabalho.' },
    ],
    won: (s) => [
      { scene: 'stop.arrive', text: `${joinNames(s.culprits)} confessaram, e ajudaram a amarrar a alavanca. O trem gemeu, soltou faísca e parou onde devia.` },
      { scene: 'cabin.window', text: 'E você lembrou. No cofre de Velhart havia uma história que, anos antes, tinha obrigado você a ir embora de casa sem explicar. Você queria queimá-la com as próprias mãos.' },
    ],
    lost: (s) => [
      { scene: 'cabin.dark', text: `${joinNames(s.culprits)} ficaram ao lado da alavanca partida, sem dizer nada. Ninguém precisou perguntar.` },
      { scene: 'stop.pass', text: 'A estação de Velhart passou pela janela: um poste, uma placa, um relógio. O trem não parou.' },
    ],
  },
];

export const JOURNEY_CONFIDENCES: Confidence[] = [
  {
    question: 'Você jurou que nunca mais chegaria perto desse nome. E a sua passagem diz "Velhart". O que vai fazer lá?',
    options: { truth: 'Abrir um cofre. Ele me contratou.', lie: 'Visitar a família.', silence: 'Olhar pela janela.' },
    reactions: {
      truth: 'Para ele. Você vai trabalhar para ele. Me dê um minuto, que eu preciso não dizer o que estou pensando.',
      lie: 'Que família? Você passou um inverno comigo e não recebeu uma carta.',
      silence: 'Lá fora está tudo preto. Não tem nada aí para olhar.',
    },
  },
  {
    question: 'Aqui no escuro ninguém vê a sua cara. Então me diga: o que tem nessa viagem que valha isto?',
    options: { truth: 'Uma história que ele usou para me afastar de alguém.', lie: 'Dinheiro. Só dinheiro.', silence: 'Apagar a lanterna.' },
    reactions: {
      truth: 'Então era isso, naquela noite. Você chegou sem mala e sem explicar. Eu achei que alguém tinha morrido.',
      lie: 'Você me devolveu até o troco do pão. Dinheiro nunca foi.',
      silence: 'Apagou. Está bem. Eu também sei ficar no escuro.',
    },
  },
  {
    question: 'O envelope está no seu casaco. Eu vi. Você roubou uma coisa que já era sua?',
    options: { truth: 'Roubei. Tive medo de que lessem antes de mim.', lie: 'Achei no corredor. Ia devolver.', silence: 'Fechar o casaco.' },
    reactions: {
      truth: 'É a primeira coisa que você me diz sem eu perguntar duas vezes. Não vou contar a ninguém. Mas não me peça para gostar.',
      lie: 'No corredor. Com a lâmina ainda quente.',
      silence: 'Feche melhor. Ainda dá para ver o lacre.',
    },
  },
  {
    question: 'A próxima estação é a sua. Você desce mesmo?',
    options: { truth: 'Desço. Estou com medo, e desço.', lie: 'Não. Vou até o fim da linha com você.', silence: 'Conferir a passagem de novo.' },
    reactions: {
      truth: 'Então desça. Mas quem vai com medo tem de levar alguma coisa na mão. Deixe eu pensar no quê.',
      lie: 'A sua mala já está arrumada. Está atrás de você.',
      silence: 'Ela não mudou desde ontem. Velhart. Só ida.',
    },
  },
];

/** A lembrança guarda as conversas, mesmo quando troca os culpados. */
export const JOURNEY_ECHOES: Array<Partial<Record<Reply, string>>> = [
  {},
  { truth: 'Pensei no que você disse do cofre. Ainda estou com raiva. Mas guardei o seu lugar.', lie: 'E a família, como vai? Já inventou os nomes?' },
  { truth: 'Então é por alguém. Você podia ter começado por aí, naquele inverno.', lie: 'Fique com o seu dinheiro. Eu fico com a lanterna.' },
  { truth: 'Não contei a ninguém. E é amanhã que você desce.', lie: 'Achou mais alguma coisa no corredor?' },
];

export const JOURNEY_CHOICES: Record<'truth' | 'host', { title: string; text: string }> = {
  truth: { title: 'Descer do trem', text: 'Vá até o portão, como aconteceu de verdade. Quem perdeu o rosto na lembrança continua sem ele.' },
  host: { title: 'Ficar no trem', text: 'Invente outra noite. Os oito descem, até os que perderam o rosto, e você segue viagem.' },
};

const NINTH_HAND = {
  close: (name: string) => `Você quase se lembra de uma mão sobre a alavanca. Se fosse de ${name}, não seria a primeira vez que abria uma porta para você.`,
  apart: (name: string) => `Pode ter sido ${name}. Você nunca perguntou, e já não há a quem perguntar.`,
  broken: (name: string) => `Não foi ${name}. Disso você se lembra muito bem.`,
};

export const JOURNEY_ENDINGS: Record<Ending, { title: string; pages(s: Story): Page[] }> = {
  truth: {
    title: 'A Chegada',
    pages: ({ ex, taken, closeness }) => [
      {
        close: { scene: 'cabin.tie', mood: 'smile', text: `${ex.name} pôs um livro em branco na sua mão. "Você esquece o que dói", disse. "Então escreva. Se um dia não se lembrar de mim, leia."` } as Page,
        apart: { scene: 'cabin.tie', mood: 'sad', text: `${ex.name} deu a você a própria lanterna. "Não vou perguntar de novo", disse. "Só não ande no escuro."` } as Page,
        broken: { scene: 'cabin.tie', mood: 'angry', text: `${ex.name} ficou no banco. "Eu abri a porta uma vez", disse. "Devia ter perguntado quem era."` } as Page,
      }[closeness],
      { scene: 'stop.eight', who: ALL.filter((id) => !taken.includes(id) && (closeness !== 'broken' || id !== ex.id)), text: taken.length > 0
        ? 'Os que você ainda sabia descrever desceram para se despedir, debaixo de chuva. Ninguém mais ia ficar em Velhart.'
        : closeness === 'broken' ? 'Os outros sete desceram para se despedir, debaixo de chuva. Ninguém mais ia ficar em Velhart.'
        : 'Os oito desceram para se despedir, debaixo de chuva. Ninguém mais ia ficar em Velhart.' },
      { scene: 'stop.walk', text: 'Da estação até o portão são novecentos passos. Você contou, porque contar era mais fácil do que pensar.' },
      { scene: 'study.order', text: 'Velhart esperava diante do relógio. "Sabe os números?", perguntou. Você sabia. "Então abra o meu cofre e queime o que está dentro."' },
      {
        close: { scene: 'clock.tick', text: 'No saguão, outras oito pessoas tiravam os casacos molhados. Você apertou o livro no bolso. Carrega esse livro até hoje, e nunca soube quem tinha dado.' } as Page,
        apart: { scene: 'clock.tick', text: 'No saguão, outras oito pessoas tiravam os casacos molhados. Você apagou a lanterna. Carrega essa lanterna até hoje, e nunca soube de onde ela veio.' } as Page,
        broken: { scene: 'clock.tick', text: 'No saguão, outras oito pessoas tiravam os casacos molhados. Antes da meia-noite, você já tinha esquecido a viagem, e quem ficou no banco.' } as Page,
      }[closeness],
    ],
  },
  host: {
    title: 'A Janela Acesa',
    pages: ({ ex, closeness }) => closeness === 'close' ? twoTickets(ex) : [
      { scene: 'stop.eight', who: ALL, text: 'Os oito desceram em Velhart, até os que tinham perdido o rosto. Acharam um caminho que não passava pelo portão.' },
      { scene: 'cabin.gone', text: closeness === 'broken'
        ? `${ex.name} desceu primeiro, e não olhou para a sua janela.`
        : `Da plataforma, ${ex.name} acenou para a janela errada. Você acenou de volta assim mesmo.` },
      { scene: 'stop.last', text: 'O trem partiu com uma janela acesa. Lá no alto, um velho esperou diante do relógio até a meia-noite passar, como passa em qualquer lugar.' },
      { scene: 'cabin.tunnel', text: 'Depois veio um túnel, e a viagem recomeçou. Não foi assim, e você sabe. Mas nesta noite ninguém precisou abrir cofre nenhum.' },
    ],
  },
  ninth: {
    title: 'Velhart, Sem Parar',
    pages: ({ ex, closeness }) => [
      { scene: 'stop.pass', text: 'A lembrança acaba sempre no mesmo lugar, com a estação fugindo pela janela.' },
      { scene: 'cabin.window', text: 'Mas você sabe que chegou. Então alguém parou este trem, e você não se lembra de quem foi.' },
      { scene: closeness === 'broken' ? 'cabin.gone' : 'cabin.tie', mood: 'sad', text: NINTH_HAND[closeness](ex.name) },
      { scene: 'stop.walk', text: 'O que sobra da viagem é isto: chuva, novecentos passos e um portão aberto. O resto ainda está no trem.' },
    ],
  },
};

/** O desfecho escondido: quem foi ouvido não desce. */
function twoTickets(ex: NPCData): Page[] {
  return [
    { scene: 'stop.eight', who: ALL.filter((id) => id !== ex.id), text: 'Sete pessoas desceram em Velhart, até as que tinham perdido o rosto, e acharam um caminho que não passava pelo portão.' },
    { scene: 'cabin.tie', mood: 'smile', text: `${ex.name} continuou no banco da frente. "Se a noite é sua, invente direito", disse. "Invente para onde a gente vai."` },
    { scene: 'seal.burn', text: 'Queimaram o envelope na lanterna, com lacre e tudo. Não foi assim que aconteceu. Na noite de verdade, você desceu.' },
    note('Mas na primeira página do seu livro há uma linha que não é a sua letra: "Quando você lembrar, venha. A porta continua aberta."'),
    { scene: 'stop.last', text: 'Você fechou o livro e pegou o casaco. Havia um trem às seis e quatorze. Desta vez, quem pagou a passagem foi você.' },
  ];
}

export function journeyTaken(id: string, _npc: NPCData, first: boolean): Page {
  return {
    scene: 'cabin.faded', who: [id],
    text: first
      ? `Só de ${nameOf(id)} você já não se lembrava direito. O rosto estava apagado, e a voz dizia uma frase só: "A noite está agradável."`
      : `E ${nameOf(id)} também começou a se apagar. Na lembrança, olhava para um ponto atrás de você. "A noite está agradável."`,
  };
}
