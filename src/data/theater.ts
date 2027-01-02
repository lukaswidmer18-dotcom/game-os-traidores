import type { Ending, Page, Story, Chapter } from './campaign';
import type { Confidence, Reply } from './confidences';
import { beforeTheWill, fromTheTrain } from './epilogue';
import { stillInFrames } from './legacy';
import { guest, joinNames, nameOf, NPCData } from './npcs';

/**
 * O Teatro de Velhart. O testamento obriga oito convidados a representar uma
 * peça em cinco atos, um crime por noite. Aqui ninguém esquece: quem morre em
 * cena espera na coxia e volta no ato seguinte. Quem a casa toma não consegue
 * mais largar o papel.
 *
 * Os cinco crimes aconteceram com a família do jogador. Quem escreveu a peça
 * foi a mãe dele, e a criança levada no quarto ato está à mesa.
 *
 * Mesma regra das Meias-Noites: nada aqui supõe o que o jogo pode desmentir.
 */
export const THEATER_TITLE = 'O Teatro de Velhart';
export const THEATER_CAST: NPCData[] = ['amalia', 'inacio', 'vicente', 'zilda', 'tulio', 'rosa', 'helena', 'bento'].map((id) => guest(id)!);

const note = (text: string): Page => ({ scene: 'letter.read', text });
const all = THEATER_CAST.map((n) => n.id);

export const THEATER_CHAPTERS: Chapter[] = [
  {
    title: 'Ato I: O Tônico',
    epigraph: 'Todo mundo mente no palco. É por isso que se paga ingresso.',
    role: 'investigator',
    crime: 'poison',
    rules: { plants: 'never' },
    changes: ['Dois Traidores entre os oito', 'Nenhuma pista plantada', '{acoes} ações por dia'],
    morning: 'Na peça, a taça era de cena. O gosto amargo, não.',
    opening:
      'Os envelopes já escolheram os dois Traidores deste ato, e só eles sabem. A sua parte é escutar. Pergunte onde cada um estava na véspera: ator nenhum decora o álibi do outro.',
    second: 'Quem saiu de cena ontem espera na coxia. O combinado é voltar no próximo ato. O combinado.',
    greeting: 'Você é o ponto, não é? A voz sem rosto. Prazer em conhecer o rosto.',
    intro: (s) => [
      ...beforeTheWill(s.past),
      note('A carta, desta vez, tinha assinatura: a de um tabelião. "O testamento de Velhart exige que a peça seja representada. Cinco atos, oito convidados, e alguém para soprar o texto."'),
      { scene: 'theater.empty', text: 'Você aceitou ser o ponto: a voz na caixa, embaixo do palco, que ninguém vê e todos escutam.' },
      { scene: 'theater.curtain', text: 'As regras cabiam numa página. A cada noite, envelopes dizem quem faz os Traidores. Quem morre em cena espera na coxia e volta no ato seguinte. Um ator contratado faz o anfitrião.' },
      ...stillInFrames(s.past, s.taken),
      ...fromTheTrain(0, s.past),
      { scene: 'parlor.cold', text: `Você trazia no bolso metade de uma fotografia. No jantar, ${s.ex.name} inclinou a cabeça para ouvir. Você conhecia aquele gesto de algum lugar.` },
    ],
    won: (s) => [
      { scene: 'theater.bow', text: `${joinNames(s.culprits)} agradeceram ao público. A plateia estava vazia. Mesmo assim, alguém aplaudiu.` },
      { scene: 'table.return', text: 'Quem tinha morrido voltou da coxia, com fome. Riram todos um pouco alto demais.' },
      note('No pé da última página do ato, a lápis: "Tomei este tônico por um ano. Era água com açúcar." Você conhecia aquela letra.'),
    ],
    lost: (s) => [
      { scene: 'dark.out', text: `As luzes do palco caíram antes da hora. ${joinNames(s.culprits)} tinham enganado a casa inteira.` },
      note('No pé da última página do ato, a lápis: "Tomei este tônico por um ano. Era água com açúcar." Você conhecia aquela letra.'),
      { scene: 'theater.empty', text: 'Da coxia, voltaram todos. Ou quase.' },
    ],
  },
  {
    title: 'Ato II: Os Portões',
    epigraph: 'Fogo de cena não queima. Foi o que nos disseram da outra vez.',
    role: 'investigator',
    crime: 'arson',
    rules: { keepers: 2 },
    changes: ['Dois Traidores e dois inocentes com segredos', 'Pistas podem ser plantadas', '{acoes} ações por dia'],
    morning: 'O cenário ainda cheirava a fumaça. Ninguém tinha acendido nada.',
    opening:
      'Papéis novos, dois Traidores novos. Nesta noite, dois inocentes também escondem alguma coisa. Quando alguém mudar a história, vá ao lugar e verifique antes de acusar.',
    second: 'De madrugada tocou um sino de incêndio. A casa não tem sino de incêndio.',
    greeting: 'Hoje eu entro pela esquerda. Se eu travar, você me sopra.',
    intro: (s) => [
      note('O segundo ato era um incêndio. Uma fábrica, uma noite de inverno, os portões fechados "por segurança". O cenário foi montado no Estábulo.'),
      ...fromTheTrain(1, s.past),
      { scene: 'dark.match', text: `Quando riscaram o fogo de cena, ${s.ex.name} deu um passo para trás. Não estava no texto.` },
      { scene: 'clock.tick', text: 'Você conhecia aquela história. O seu pai trabalhava lá. Tinha saído, e voltou para abrir o portão por dentro.' },
    ],
    won: (s) => [
      { scene: 'theater.bow', text: `${joinNames(s.culprits)} largaram o papel e foram buscar água, mesmo sem haver fogo nenhum.` },
      note('"Ele voltou três vezes", dizia a nota a lápis. "Na quarta, não voltou. A criança menor estava no meu colo. A outra segurava o meu casaco." A outra era você.'),
    ],
    lost: (s) => [
      { scene: 'dark.out', text: `O pano desceu sobre a fumaça. Ninguém tinha olhado para ${joinNames(s.culprits)}.` },
      note('"Ele voltou três vezes", dizia a nota a lápis. "Na quarta, não voltou. A criança menor estava no meu colo. A outra segurava o meu casaco." A outra era você.'),
    ],
  },
  {
    title: 'Ato III: A Testemunha',
    epigraph: 'Quem recorta letras não quer que reconheçam a sua.',
    role: 'investigator',
    crime: 'blackmail',
    rules: { plants: 'always', keepers: 2 },
    changes: ['Dois Traidores e dois inocentes com segredos', 'Sempre há uma pista plantada por noite', '{acoes} ações por dia'],
    morning: 'A carta de recortes era um objeto de cena. As letras vinham do jornal de hoje.',
    opening:
      'Dois Traidores, e desta vez alguém do elenco fabrica provas: por noite, uma pista é falsa. O texto dela tem um defeito. Leia devagar, como quem procura erro de cópia.',
    second: 'Alguém mudou uma fala do terceiro ato durante a noite. Só uma. Ninguém confessa qual.',
    greeting: 'Eu decorei o meu papel. O que eu não decorei foi o motivo dele.',
    intro: (s) => [
      { scene: 'theater.curtain', text: 'Terceiro ato. Uma mulher viu quem fechou os portões. Recebe uma carta de letras recortadas e, na manhã seguinte, já não se lembra de nada.' },
      { scene: 'safe.open', text: 'No texto, ela guarda o que sabe num cofre. O do palco era de papelão. O do Escritório, não.' },
      { scene: 'parlor.warm', text: `${s.ex.name} deixou o chá esfriar. "Quem escreveu isto sofreu. Dá para ouvir." Você quase respondeu.` },
    ],
    won: (s) => [
      { scene: 'theater.bow', text: `${joinNames(s.culprits)} devolveram as tesouras. Faltava uma.` },
      note('"Disseram que tirariam de mim o que restava, se eu falasse", dizia a nota. "Eu me calei. Tiraram assim mesmo."'),
    ],
    lost: (s) => [
      { scene: 'dark.out', text: `${joinNames(s.culprits)} escreveram o fim do ato sozinhos. Ninguém percebeu que o texto tinha mudado.` },
      note('"Disseram que tirariam de mim o que restava, se eu falasse", dizia a nota. "Eu me calei. Tiraram assim mesmo."'),
    ],
  },
  {
    title: 'Ato IV: A Criança',
    epigraph: 'O ponto também representa, quando falta alguém.',
    role: 'traitor',
    crime: 'kidnap',
    rules: { traitors: 1 },
    changes: ['Nesta noite, o Traidor é você', 'Um dos oito é seu cúmplice', '{acoes} ações por dia'],
    morning: 'Uma cama vazia, uma janela aberta. A rubrica dizia: "Ninguém grita."',
    opening:
      'O envelope que sobrou era o seu. Neste ato, quem leva a criança embora é você, com ajuda de uma pessoa do elenco. O caseiro faz o papel dela. Recolha os rastros, escolha um álibi vazio e não deixe a mesa olhar para a sua caixa.',
    second: 'Você decorou a fala do sequestrador em uma noite. Levou anos para esquecer a voz dele.',
    greeting: 'Hoje você está em cena. Fica diferente, com luz no rosto.',
    intro: (s) => [
      { scene: 'envelopes.drop', text: 'Quarto ato. Os envelopes correram a mesa, e sobrou um na sua frente. "O ponto também representa", dizia uma regra que ninguém tinha lido.' },
      { scene: 'envelopes.lie', text: 'Dentro, uma palavra só. Nesta noite, quem leva a criança é você.' },
      note('A cena era num quarto de empregados, debaixo de chuva. Duas crianças dormindo. A rubrica mandava levar uma. Como faltavam crianças no elenco, o caseiro deitou na cama dela.'),
      { scene: 'parlor.cold', text: `${s.ex.name} leu a cena em pé e não quis se sentar depois.` },
    ],
    won: () => [
      { scene: 'theater.spot', who: ['player'], text: 'Você representou tão bem que ninguém aplaudiu.' },
      { scene: 'mirror.watch', text: 'No camarim, o espelho mostrava um casaco que não era seu. Você se lembrou de outro igual, parado à porta de um quarto, quando você tinha oito anos e fingiu que dormia.' },
      note('"Levaram a menor. Deixaram a outra para que eu tivesse o que perder", dizia a nota. "Nunca mais escrevi outra coisa. Só esta peça."'),
    ],
    lost: () => [
      { scene: 'theater.spot', who: ['player'], text: 'Descobriram você antes do fim da cena. Foi um alívio que não estava no texto.' },
      { scene: 'mirror.watch', text: 'No camarim, o espelho mostrava um casaco que não era seu. Você se lembrou de outro igual, parado à porta de um quarto, quando você tinha oito anos e fingiu que dormia.' },
      note('"Levaram a menor. Deixaram a outra para que eu tivesse o que perder", dizia a nota. "Nunca mais escrevi outra coisa. Só esta peça."'),
    ],
  },
  {
    title: 'Ato V: O Fundo Falso',
    epigraph: 'Uma peça só acaba quando alguém diz a última fala em voz alta.',
    role: 'investigator',
    crime: 'theft',
    rules: { actions: 6, keepers: 2, plants: 'always' },
    changes: ['Só {acoes} ações por dia', 'Dois Traidores e dois inocentes com segredos', 'O desfecho decide a peça'],
    morning: 'O cofre de papelão estava fechado. O outro, aberto.',
    opening:
      'Falta a última página, e dois Traidores vão fazer de tudo para que ninguém a encontre. São {acoes} ações por dia. Você já sabe o que Velhart tirou de cada um: o texto inteiro estava falando disso.',
    second: 'Restam poucas falas. O elenco começou a dizer "eu" em vez do nome do personagem.',
    greeting: 'É hoje, não é? Dá para sentir quando uma peça vai acabar.',
    intro: (s) => [
      { scene: 'theater.empty', text: 'Quinto ato, e faltava a última página. No lugar dela, uma indicação: "O fim está onde ele guardava o que não queria ler."' },
      { scene: 'safe.open', text: 'Quatro à direita, dois à esquerda, cinco à direita. Um cofre com fundo falso, que o serralheiro não quis pôr na nota.' },
      ...fromTheTrain(4, s.past),
      { scene: 'clock.weary', text: 'Naquela noite, alguém ia abrir um cofre em cena. E alguém ia abrir o outro.' },
    ],
    won: (s) => [
      { scene: 'theater.bow', text: `${joinNames(s.culprits)} saíram pela plateia, sem agradecer. O palco ficou em silêncio.` },
      { scene: 'safe.open', text: 'Você abriu o fundo falso. Havia uma certidão de nascimento e a outra metade da fotografia.' },
      note('A última página estava dobrada junto: "Se os dois estiverem aí, leiam em voz alta. Se for só um, queime. Não quero que você procure a vida inteira, como eu procurei."'),
    ],
    lost: () => [
      { scene: 'dark.out', text: 'O pano desceu antes da última fala. Ninguém avisou a caixa do ponto.' },
      { scene: 'theater.empty', text: 'Você ficou com o dedo na linha, esperando a deixa.' },
    ],
  },
];

export const THEATER_CONFIDENCES: Confidence[] = [
  {
    question: 'Você não tira os olhos de mim desde o jantar. A gente se conhece?',
    options: { truth: 'Acho que sim. De muito antes desta casa.', lie: 'Você me lembra alguém que vi no palco.', silence: 'Voltar os olhos para o roteiro.' },
    reactions: {
      truth: 'De muito antes eu não tenho nada. A minha primeira lembrança é de um orfanato, aos cinco anos. Depois uma família me levou, e eu nunca contei a ninguém. Antes disso, só fumaça.',
      lie: 'Espero que fosse alguém que representava bem.', silence: 'Está bem. O ponto não fala fora de hora.',
    },
  },
  {
    question: 'Na cena do fogo eu chorei, e não estava no texto. Você viu. Por que eu chorei?',
    options: { truth: 'Porque aconteceu. E acho que você estava lá.', lie: 'Porque a cena é boa. Só isso.', silence: 'Soprar a próxima fala.' },
    reactions: {
      truth: 'Eu não suporto sino de incêndio, e nunca soube por quê. Não me diga mais nada hoje. Amanhã, sim.',
      lie: 'Deve ser. Que cena, não é?', silence: 'Essa não é a minha fala. Mas entendi.',
    },
  },
  {
    question: 'Caiu isto da sua pasta. Meia fotografia, uma criança de mão dada com ninguém. Quem falta?',
    options: { truth: 'Eu sou essa. Acho que quem falta é você.', lie: 'Achei na coxia. Não é de ninguém.', silence: 'Guardar a foto no bolso.' },
    reactions: {
      truth: 'A mão que aparece aqui tem uma cicatriz no polegar. Olhe. Olhe a minha.',
      lie: 'Coisas sem dono. Esta casa está cheia delas.', silence: 'Você guardou depressa demais para uma coisa sem importância.',
    },
  },
  {
    question: 'No ato de hoje, quem leva a criança é você. Já sabia, antes de abrir o envelope?',
    options: { truth: 'Não. E nunca foi tão difícil ler uma fala.', lie: 'É só um papel.', silence: 'Apagar a luz da caixa.' },
    reactions: {
      truth: 'Então leia até o fim. Eu quero saber para onde levaram essa criança.',
      lie: 'Você leu sem tremer. Isso me assustou mais do que a cena.', silence: 'No escuro eu também me lembro melhor.',
    },
  },
  {
    question: 'Falta a última página, e você procura por ela em mim desde o primeiro dia. O que está escrito?',
    options: { truth: 'Um nome. O seu, o de verdade.', lie: 'Só a deixa para a cortina.', silence: 'Estender a mão, sem dizer nada.' },
    reactions: {
      truth: 'Então diga baixo. Se for mesmo meu, quero ouvir uma vez antes dos outros.',
      lie: 'Cinco atos, e você ainda lê para mim em vez de falar comigo.', silence: 'Isso não é uma resposta. Mas eu fico mais um pouco.',
    },
  },
];

/** Aqui ninguém esquece: a saudação lembra de verdade a resposta do ato anterior. */
export const THEATER_ECHOES: Array<Partial<Record<Reply, string>>> = [
  {},
  { truth: 'Passei a noite tentando lembrar de antes dos cinco anos. Só veio fumaça.', lie: 'Continua me olhando. E continua fingindo que procurava outra coisa.' },
  { truth: 'Você disse que eu estava lá. Então pare de me soprar o texto e me sopre a verdade.', lie: 'A cena é boa. Foi o que você disse. Eu ainda estou com o lenço molhado.' },
  { truth: 'Dormi segurando a sua metade da foto. Você vai querer de volta, imagino.', lie: 'Se aquela foto não é de ninguém, por que você dorme com ela?' },
  { truth: 'Hoje eu fico perto da sua caixa. Se eu esquecer tudo, você me sopra.', lie: 'Último ato. Depois, cada um para o seu lado. Não é assim?' },
];

export const THEATER_CHOICES: Record<'truth' | 'host', { title: string; text: string }> = {
  truth: { title: 'Ler a última página', text: 'Diga em voz alta quem escreveu a peça, e de quem é o nome. Quem não conseguiu largar o papel fica nos retratos.' },
  host: { title: 'Descer à caixa', text: 'A peça continua, com você no ponto. A casa solta os oito, até os que não largavam o papel, e fica com você.' },
};

export const THEATER_ENDINGS: Record<Ending, { title: string; pages(s: Story): Page[] }> = {
  truth: {
    title: 'O Nome na Última Página',
    pages: ({ ex, taken, closeness }) => [
      { scene: 'theater.spot', who: ['player'], text: `Você saiu da caixa e subiu ao palco. "Quem escreveu esta peça foi a minha mãe", disse. "E a última fala é um nome." Então olhou para ${ex.name}.` },
      {
        close: { scene: 'parlor.warm', mood: 'smile', text: `${ex.name} juntou as duas metades da foto antes de você terminar. "Eu já sabia. Você me contou em pedaços. Eu só queria ouvir inteiro."` } as Page,
        apart: { scene: 'parlor.warm', mood: 'sad', text: `${ex.name} olhou a foto por muito tempo. "Cinco noites", disse. "Você teve cinco noites para me contar."` } as Page,
        broken: { scene: 'parlor.cold', mood: 'angry', text: `"Você mentiu para mim mais de uma vez", disse ${ex.name}. "Como é que eu faço para acreditar nesta?"` } as Page,
      }[closeness],
      { scene: 'theater.bow', text: 'Os outros se levantaram, um por um. Não era aplauso. Era por quem tinha escrito.' },
      { scene: 'dawn.leave', who: all.filter((id) => !taken.includes(id)), text: taken.length > 0
        ? `A porta se abriu. Na escada, ${taken.length === 1 ? 'um retrato continuou' : `${taken.length} retratos continuaram`} em cena.` : 'A porta se abriu, e saíram os oito, cada um com o próprio nome.' },
      {
        close: { scene: 'dawn.wait', text: `Na estrada, ${ex.name} andava ao seu lado, experimentando o nome novo em voz baixa. Combinava.` } as Page,
        apart: { scene: 'dawn.wait', text: `${ex.name} esperou por você na estrada. "Eu não sei ser da família de ninguém", disse. "Vou precisar de um ponto."` } as Page,
        broken: { scene: 'dawn.gate', text: `No portão, ${ex.name} rasgou a fotografia onde ela já tinha sido rasgada, e devolveu a sua metade.` } as Page,
      }[closeness],
    ],
  },
  host: {
    title: 'O Ponto',
    pages: ({ ex, closeness }) => closeness === 'close' ? twoVoices(ex) : [
      { scene: 'letter.ink', text: 'Você queimou a última página na vela da caixa. Se fosse só um, era para queimar.' },
      { scene: 'theater.empty', text: 'Uma peça precisa de alguém embaixo do palco. Você desceu e fechou a tampa.' },
      { scene: 'dawn.leave', who: all, text: 'Lá em cima, a cortina caiu e a porta se abriu. Saíram os oito, até os que não conseguiam largar o papel.' },
      { scene: 'dawn.gate', text: `No portão, ${ex.name} parou, tentando se lembrar de uma palavra. Você soprou. Estava longe demais para ouvir.` },
      { scene: 'letter.write', text: 'No inverno seguinte, outros oito nomes. Você começou pelo primeiro ato, com a sua letra.' },
    ],
  },
  ninth: {
    title: 'Fora de Cena',
    pages: ({ ex, closeness }) => [
      { scene: 'theater.empty', text: 'Do lado de dentro da caixa dá para ver o palco inteiro. As tábuas. A cortina. A luz acesa para ninguém.' },
      {
        close: { scene: 'theater.spot', who: [ex.id], text: `Todo inverno, ${ex.name} volta e fica um tempo no meio do palco. Não sabe por quê. Repete baixinho o que você sopra.` } as Page,
        apart: { scene: 'theater.spot', who: [ex.id], text: `Uma vez, ${ex.name} passou pelo teatro, parou debaixo da luz e foi embora assobiando uma cantiga que você conhecia.` } as Page,
        broken: { scene: 'theater.empty', text: `${ex.name} nunca voltou. Você guarda a sua metade da foto na caixa, virada para baixo.` } as Page,
      }[closeness],
      { scene: 'theater.curtain', text: 'Às vezes chega gente nova, com envelopes na mão. Você sopra o texto. É a única parte de você que ainda se ouve.' },
    ],
  },
};

/** O desfecho escondido: a tampa não fecha quando alguém a segura. */
function twoVoices(ex: NPCData): Page[] {
  return [
    { scene: 'theater.empty', text: 'Uma peça precisa de alguém embaixo do palco. Você desceu e puxou a tampa. Ela não fechou: havia uma mão segurando.' },
    { scene: 'parlor.warm', mood: 'smile', text: `"Cabe mais uma pessoa aí?", perguntou ${ex.name}. "Eu passei a vida fora de cena. Não me deixe de fora do fim."` },
    { scene: 'letter.write', text: 'Escreveram a última página juntos, uma linha cada um. Não era um crime. Era um fim.' },
    { scene: 'dawn.leave', who: all.filter((id) => id !== ex.id), text: 'A casa não tinha resposta para uma peça que acaba bem. Abriu a porta, e deixou sair até quem não largava o papel.' },
    { scene: 'dawn.wait', text: 'Vocês saíram por último, e deixaram uma luz acesa no palco, como manda o costume.' },
  ];
}

export function theaterTaken(id: string, _npc: NPCData, first: boolean): Page {
  return {
    scene: first ? 'table.taken' : 'stairs.taken', who: [id],
    text: first
      ? `Só ${nameOf(id)} não saiu do papel. "A noite está agradável", disse para o prato, com a voz do personagem. Na escada, um retrato novo.`
      : `Mais um retrato na escada. À mesa, ${nameOf(id)} dizia as falas de ontem, com os gestos de ontem.`,
  };
}
