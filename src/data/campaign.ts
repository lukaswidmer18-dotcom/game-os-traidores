import type { Mood } from '../assets/portraits';
import type { CrimeId } from './crimes';
import type { PlayerRole } from '../systems/RunState';
import type { Rules } from '../systems/rules';
import type { Closeness, Reply } from './confidences';
import type { Past } from './epilogue';
import { inThePocket, theNumbers } from './legacy';
import { g, joinNames, nameOf, NPC_DATA, NPCData } from './npcs';

/**
 * As Meias-Noites de Velhart. A casa repete a mesma noite até alguém contar a
 * verdade, e só o jogador se lembra. Quem abriu o cofre foi ele, para proteger
 * a pessoa com quem foi casado.
 *
 * Regra da casa: nenhum texto daqui pode supor algo que o jogo pode desmentir.
 * Quantos Traidores há, quantas ações existem, quem caiu e quem foi tomado
 * vêm de `Story` ou dos marcadores {acoes}.
 */
export type SceneId =
  | 'letter.write' | 'letter.read' | 'letter.unsigned' | 'letter.ink' | 'letter.sign'
  | 'clock.tick' | 'clock.reflect' | 'clock.rewind' | 'clock.stopped' | 'clock.weary' | 'clock.restart'
  | 'mirror.watch' | 'mirror.closer' | 'mirror.bare'
  | 'parlor.cold' | 'parlor.warm' | 'parlor.hands' | 'parlor.release' | 'parlor.gone'
  | 'dark.still' | 'dark.match' | 'dark.walk' | 'dark.out' | 'dark.face'
  | 'safe.open' | 'table.return' | 'table.taken' | 'stairs.taken' | 'stairs.nail'
  | 'frame.look' | 'frame.visit' | 'frame.guest'
  | 'envelopes.drop' | 'envelopes.single' | 'envelopes.hollow' | 'envelopes.spare' | 'envelopes.give' | 'envelopes.lie'
  | 'study.order' | 'study.death' | 'study.empty' | 'study.minute' | 'study.sit'
  | 'theater.curtain' | 'theater.empty' | 'theater.spot' | 'theater.bow'
  | 'cabin.window' | 'cabin.tie' | 'cabin.gone' | 'cabin.faded' | 'cabin.row' | 'cabin.tunnel' | 'cabin.dark'
  | 'seal.whole' | 'seal.cut' | 'seal.open' | 'seal.burn'
  | 'stop.leave' | 'stop.arrive' | 'stop.pass' | 'stop.eight' | 'stop.last' | 'stop.walk'
  | 'dawn.culprit' | 'dawn.leave' | 'dawn.gate' | 'dawn.wait';

/** Uma página: o texto e a direção de cena (cenário e ato, em `cinematics/stages`). */
export interface Page {
  scene: SceneId;
  text: string;
  /** Quem aparece, quando não é o ex. */
  who?: string[];
  mood?: Mood;
}

/** O que a história sabe sobre o que já aconteceu nesta campanha. */
export interface Story {
  /** Os oito desta campanha, na ordem da mesa. */
  eight?: NPCData[];
  ex: NPCData;
  /** Traidores do capítulo anterior (ou do que acabou de terminar, no desfecho). */
  culprits: string[];
  won: boolean;
  /** O ex ainda estava na casa quando o capítulo terminou. */
  exHere: boolean;
  /** Resposta dada ao ex no capítulo que terminou, e o que todas somam. */
  reply: Reply | null;
  closeness: Closeness;
  taken: string[];
  /** Como terminaram as outras campanhas, para quem já as viu. */
  past?: Past;
  /** Primeiro nome da lista que ainda está livre e não é o ex. */
  someone(...prefer: string[]): string;
}

export interface Chapter {
  title: string;
  epigraph: string;
  role: PlayerRole;
  /** Crime da véspera. Sem isto, o cofre. */
  crime?: CrimeId;
  rules: Partial<Rules>;
  /** O que muda nas regras, em uma linha cada. */
  changes: string[];
  /** Legenda da câmera na primeira manhã. */
  morning: string;
  /** Substitui o resumo do primeiro dia. */
  opening: string;
  /** Abre o segundo dia: a história continua dentro da casa. */
  second: string;
  /** Primeira fala do ex neste capítulo. */
  greeting: string;
  intro(s: Story): Page[];
  won(s: Story): Page[];
  lost(s: Story): Page[];
}

export const CAMPAIGN_TITLE = 'As Meias-Noites de Velhart';

const he = (npc: NPCData): string => g(npc, 'ele', 'ela');

export const CHAPTERS: Chapter[] = [
  {
    title: 'A Primeira Meia-Noite',
    epigraph: 'Uma carta sem assinatura sempre foi escrita por alguém.',
    role: 'investigator',
    rules: { traitors: 1, actions: 8, plants: 'never' },
    changes: ['Um só Traidor entre os oito', 'Nenhuma pista plantada', '{acoes} ações por dia'],
    morning: 'De manhã, o cofre do Escritório estava vazio. E a estrada, debaixo d\'água.',
    opening:
      'O cofre do anfitrião foi arrombado na véspera, e um dos oito hóspedes é o Traidor. Um só. Pergunte onde cada um estava: quem mente deixa duas histórias que não cabem no mesmo cômodo.',
    second: 'A carta dizia que haveria um crime. Não dizia que haveria outro na noite seguinte.',
    greeting: 'Não sabia que você vinha. Se soubesse, eu não teria vindo.',
    // As duas primeiras páginas vêm antes da chegada à mansão; o resto, já à mesa
    intro: (s) => [
      { scene: 'letter.write', text: 'A carta chegou sem assinatura. "Venha à Mansão Velhart. Haverá um crime, e só você saberá explicá-lo."' },
      { scene: 'letter.read', text: 'A letra era firme. Parecia familiar, como parecem familiares as coisas que esquecemos de propósito.' },
      ...inThePocket(s.past),
      { scene: 'clock.tick', text: 'No saguão, um relógio de pé. Você reparou nele antes de reparar em qualquer pessoa.' },
      { scene: 'clock.reflect', text: `Depois, pelo reflexo no vidro, reparou em ${s.ex.name}. Vocês foram casados por seis anos. O dedo ainda tinha a marca da aliança.` },
    ],
    won: (s) => [
      { scene: 'dawn.culprit', text: `${joinNames(s.culprits)} confessou e saiu pela porta da frente. Atrás das cortinas, o céu começou a clarear.`, who: s.culprits },
      { scene: 'clock.rewind', text: 'Então o relógio bateu doze vezes. Os ponteiros correram para trás. A chuva voltou a cair, de baixo para cima e depois do jeito certo.' },
      { scene: 'table.return', text: 'Quando você abriu os olhos, os oito estavam à mesa do jantar. Todos vivos. Alguém disse "boa noite", como se fosse a primeira vez.' },
    ],
    lost: (s) => [
      { scene: 'dark.out', text: `A última luz da casa se apagou. Era ${joinNames(s.culprits)}. Você soube tarde demais.` },
      { scene: 'clock.rewind', text: 'Então o relógio bateu doze vezes. Os ponteiros correram para trás, sem pressa, como quem já fez isso muitas vezes.' },
      { scene: 'table.return', text: 'Os oito estavam à mesa do jantar outra vez. Vivos. Ou quase.' },
    ],
  },
  {
    title: 'O Relógio Volta',
    epigraph: 'Ninguém se lembra. É assim que a casa os mantém educados.',
    role: 'investigator',
    rules: {},
    changes: ['Agora são dois Traidores, que se protegem', 'Pistas podem ser plantadas', '{acoes} ações por dia'],
    morning: 'O mesmo cofre. A mesma chuva. Só você já tinha visto aquilo.',
    opening:
      'A mesma véspera, o mesmo cofre, mas a culpa mudou de lugar: agora são dois. Só você se lembra da outra noite. Cruze os álibis e desconfie de quem confirma a história de alguém depressa demais.',
    second: 'Você tentou avisar que haveria uma morte. Agora olham para você de outro jeito.',
    greeting: 'Você me olha como se já tivesse me visto hoje.',
    intro: (s) => {
      const [name] = s.culprits.map(nameOf);
      const isEx = s.culprits.includes(s.ex.id);
      const gone = s.culprits.some((id) => s.taken.includes(id));
      return [
        { scene: 'table.return', text: `Você contou a eles o que tinha acontecido. Riram com gentileza. ${s.someone('rosa', 'otto', 'tulio')} pôs a mão na sua testa.` },
        {
          scene: isEx ? 'parlor.cold' : gone ? 'table.taken' : 'dark.face',
          who: s.culprits,
          mood: gone ? undefined : 'smile',
          text: isEx
            ? `Na outra noite, a culpa era de ${name}. Seis anos de casamento, e você não tinha percebido. Nesta, ${name} só perguntou se você tinha feito boa viagem.`
            : `Na outra noite, a culpa era de ${name}. ${gone ? `Nesta, ${name} sorria para o prato vazio.` : `Nesta, ${name} servia o chá e perguntava se você queria açúcar.`}`,
        },
        { scene: 'clock.tick', text: 'A casa não escolhe os maus. Ela empresta a raiva a alguém e observa o que acontece. Desta vez, emprestou a dois.' },
      ];
    },
    won: (s) => [
      { scene: 'dawn.culprit', text: `Duas confissões: ${joinNames(s.culprits)}. Você anotou os nomes no punho da camisa, para não perdê-los.`, who: s.culprits },
      s.exHere
        ? { scene: 'parlor.cold', text: s.reply === 'truth'
            ? `Antes da meia-noite, ${s.ex.name} parou ao seu lado. "Você me disse uma coisa impossível hoje, e eu acreditei. Não sei o que fazer com isso."`
            : `Antes da meia-noite, ${s.ex.name} parou ao seu lado. "Você sempre soube quando os outros mentiam. Nunca disse quando era você."` }
        : { scene: 'parlor.gone', text: `A cadeira de ${s.ex.name} estava vazia. Você ficou olhando para ela mais tempo do que pretendia.` },
      { scene: 'clock.rewind', text: 'Doze batidas. Quando a chuva recomeçou, a tinta ainda estava no punho. Nem tudo volta.' },
    ],
    lost: (s) => [
      { scene: 'dark.face', text: `Eram ${joinNames(s.culprits)}. Venceram, e mesmo assim não pareciam felizes. Pareciam aliviados de terminar.`, who: s.culprits, mood: 'sad' },
      { scene: 'clock.rewind', text: 'Doze batidas. A casa recolocou cada um no seu lugar. Quase todos.' },
    ],
  },
  {
    title: 'As Velas Apagadas',
    epigraph: 'No escuro, a verdade tem cheiro.',
    role: 'investigator',
    rules: { dark: true },
    changes: ['A casa está às escuras', 'Pistas só aparecem de perto', 'O mapa não mostra os hóspedes', '{acoes} ações por dia'],
    morning: 'O cofre estava vazio de novo. Desta vez, foi preciso tatear para saber.',
    opening:
      'As velas não acendem, e outra vez há dois Traidores entre os oito. Leve sua lanterna a cada cômodo: as pistas só brilham quando você está perto, e o mapa não diz onde estão as pessoas. Escute os passos.',
    second: 'Você se pegou desviando de um móvel antes de iluminá-lo. Quantas vezes já andou por aqui?',
    greeting: 'Você anda por esta casa no escuro como quem mora nela.',
    intro: (s) => [
      { scene: 'dark.match', text: `Desta vez as velas não acenderam. ${s.someone('tulio', 'rosa', 'bento')} tentou três fósforos e pediu desculpas ao quarto.` },
      { scene: 'dark.walk', text: 'Você já conhecia a planta de cor. Sabia quantos passos separam a Biblioteca da Capela. Sabia porque já os tinha contado, correndo.' },
      { scene: 'mirror.watch', text: 'No escuro, o espelho do Foyer mostrou alguém de luvas. Você olhou para as próprias mãos.' },
    ],
    won: (s) => [
      { scene: 'envelopes.hollow', text: `Atrás do cofre aberto havia um fundo falso. Oito envelopes, oito nomes. Um deles era o de ${s.ex.name}. Estavam vazios, mas você sabia o que diziam.` },
      { scene: 'clock.rewind', text: 'Doze batidas. Você pensou, com clareza: eu já segurei esses envelopes.' },
    ],
    lost: () => [
      { scene: 'dark.out', text: 'Você errou no escuro, e o escuro não pediu desculpas.' },
      { scene: 'mirror.bare', text: 'Antes das doze batidas, o vulto do espelho tirou uma das luvas. A mão era igual à sua.' },
    ],
  },
  {
    title: 'O Outro Lado do Espelho',
    epigraph: 'A luva serviu.',
    role: 'traitor',
    rules: {},
    changes: ['A casa emprestou a raiva a você', 'Você precisa de um álibi', 'A mesa pode votar em você', '{acoes} ações por dia'],
    morning: 'O cofre estava vazio. Desta vez, você sabia onde estavam as luvas.',
    opening:
      'Desta vez o cofre foi aberto pela sua mão, e a casa espera que você termine o que começou. Descubra que cômodo ficou vazio na véspera: esse será o seu álibi. Recolha os rastros antes do Conselho.',
    second: 'Ninguém desconfia de como foi fácil. Você, sim.',
    greeting: 'Por que você está de luvas? Aqui dentro não faz frio.',
    intro: (s) => [
      { scene: 'mirror.watch', text: 'Você acordou de luvas. O cofre já estava aberto, e o segredo ainda estava na ponta dos seus dedos.' },
      { scene: 'safe.open', text: 'Quatro à direita, dois à esquerda, cinco à direita. Ninguém tinha lhe contado a combinação nesta noite. Nem nas outras.' },
      ...theNumbers(s.past),
      { scene: 'mirror.closer', text: 'A casa não estava pedindo que você descobrisse o culpado. Estava pedindo que se lembrasse.' },
    ],
    won: (s) => [
      { scene: 'study.order', text: 'No silêncio que sobrou, você lembrou. O velho Velhart, sentado diante do relógio, contratando você: "Abra o meu cofre e queime o que está dentro."' },
      ...remember(s),
    ],
    lost: (s) => [
      { scene: 'study.order', text: 'Quando apontaram para você, a lembrança veio inteira. Velhart diante do relógio: "Abra o meu cofre e queime o que está dentro."' },
      ...remember(s),
    ],
  },
  {
    title: 'Todos Têm um Envelope',
    epigraph: 'Uma mentira por vergonha faz o mesmo barulho que uma mentira por sangue.',
    role: 'investigator',
    rules: { keepers: 2, plants: 'always' },
    changes: ['Você já sabe o motivo de cada um', 'Dois inocentes escondem segredos', 'Sempre há uma pista plantada por noite', '{acoes} ações por dia'],
    morning: 'O cofre estava vazio. Os envelopes estavam com você desde o começo.',
    opening:
      'São dois Traidores, como sempre, mas hoje mais gente mente, e nem todos por maldade. Quando alguém mudar a própria história, vá ao cômodo e verifique: só o lugar separa a vergonha do crime.',
    second: 'Você leu o que Velhart fez a cada um deles. É difícil acusar alguém depois disso. Acuse mesmo assim.',
    greeting: 'Você está com cara de quem tem uma coisa para me dizer. Diga amanhã.',
    intro: (s) => [
      { scene: 'envelopes.lie', text: 'Agora você sabia o que cada um tinha perdido. Era mais difícil interrogá-los assim.' },
      { scene: 'study.death', text: 'Lembrou também do resto: Velhart se levantando da cadeira ao ver os envelopes inteiros na sua mão. O rosto dele. A mão no peito.' },
      { scene: 'clock.stopped', text: 'O velho caiu contra o relógio. O pêndulo parou. Era meia-noite. É meia-noite desde então.' },
      { scene: 'parlor.cold', text: `Você quis contar tudo a ${s.ex.name} antes do jantar. ${s.ex.name} pediu que esperasse até amanhã. Não ia haver amanhã.` },
    ],
    won: (s) => [
      s.exHere
        ? { scene: 'parlor.hands', text: s.reply === 'truth'
            ? `${s.ex.name} já sabia por que você tinha ido embora. Sentou-se ao seu lado, ainda com raiva, e segurou a sua mão onde ficava a aliança.`
            : `No fim, você contou a ${s.ex.name} por que foi embora. ${s.ex.name} ouviu tudo, e segurou a sua mão onde ficava a aliança.`, mood: 'sad' }
        : { scene: 'parlor.gone', text: `${s.ex.name} já não estava na casa. Você repetiu à cadeira vazia por que foi embora, e prometeu dizer de novo.` },
      { scene: 'study.empty', text: 'Ninguém matou Velhart. Ele morreu de medo de ser lido. E a casa, que sempre obedeceu ao dono, parou as horas para que ninguém chegasse a ler.' },
      { scene: s.exHere ? 'parlor.release' : 'clock.rewind', mood: 'sad', text: s.exHere
        ? `Doze batidas. ${s.ex.name} soltou a sua mão e perguntou se vocês precisavam mesmo se sentar perto.`
        : `Doze batidas. ${s.ex.name} estava de volta à mesa, e não tinha ouvido nada.` },
    ],
    lost: (s) => [
      { scene: 'dark.still', text: 'Você defendeu quem devia acusar. Talvez porque já não soubesse mais querer mal a nenhum deles.' },
      { scene: 'study.empty', text: 'Ninguém tinha matado Velhart. Ele morreu de medo de ser lido, e a casa parou as horas para que ninguém chegasse a ler.' },
      { scene: 'clock.rewind', text: s.reply === 'truth'
        ? `Doze batidas. ${s.ex.name} esqueceu tudo o que você tinha contado. Você, não.`
        : `Doze batidas. Você ainda não tinha contado nada a ${s.ex.name}.` },
    ],
  },
  {
    title: 'A Última Corda',
    epigraph: 'Toda noite acaba quando alguém diz o que fez.',
    role: 'investigator',
    rules: { actions: 6, keepers: 2 },
    changes: ['Só {acoes} ações por dia', 'Dois Traidores e dois inocentes com segredos', 'O desfecho decide a casa'],
    morning: 'O cofre estava vazio. O relógio, atrasado. Pela primeira vez, a casa parecia cansada.',
    opening:
      'O relógio está no fim da corda. São {acoes} ações por dia, e nenhuma para desperdiçar. Encontre os dois Traidores, e a casa terá de escutar você.',
    second: 'O tique do saguão falhou uma vez, e todos os retratos piscaram. Falta pouco.',
    greeting: 'Sonhei que você me pedia desculpas. Era um sonho tão comprido.',
    intro: (s) => [
      { scene: 'clock.weary', text: 'O tique veio mais lento. A mola está gasta: a casa só consegue repetir a noite mais uma vez.' },
      { scene: 'envelopes.single', text: `Os oito envelopes estavam no seu bolso ao acordar. Cheios. O de ${s.ex.name} estava por cima.` },
      { scene: 'study.empty', text: 'No alto da escada, a cadeira de Velhart estava virada para o relógio. Vazia. Quase convidando.' },
    ],
    won: (s) => [
      { scene: 'study.minute', text: `${joinNames(s.culprits)} confessaram. O relógio marcava um minuto para a meia-noite, e esperou. Quem tinha caído naquela noite estava de volta à mesa.` },
      { scene: 'envelopes.lie', text: 'Nas suas mãos, a verdade de cada um deles. À sua frente, a cadeira e a chave que dá corda ao relógio.' },
    ],
    lost: () => [
      { scene: 'clock.stopped', text: 'A mola arrebentou no meio da nona batida. As outras três nunca vieram.' },
      { scene: 'stairs.nail', text: 'Na parede da escada há oito retratos. Se você olhar bem, há um prego novo, e uma moldura do seu tamanho.' },
    ],
  },
];

/** O coração da história: vale para quem venceu e para quem perdeu o capítulo 4. */
function remember(s: Story): Page[] {
  return [
    { scene: 'envelopes.spare', text: 'Oito envelopes, com o que ele tinha feito a cada um dos oito convidados. Você leu todos. E não conseguiu queimar nenhum.' },
    { scene: 'envelopes.single', text: `O de ${s.ex.name} foi o último. Anos antes, Velhart tinha dado a escolha a você: sumir da vida de ${s.ex.name}, ou ver aquilo no jornal. Você sumiu. ${s.ex.name} nunca soube por quê.` },
    { scene: 'clock.rewind', text: 'Doze batidas.' },
  ];
}

/** Página acrescentada quando a derrota custa um hóspede. */
export function takenPage(id: string, npc: NPCData, first: boolean): Page {
  return {
    scene: first ? 'table.taken' : 'stairs.taken',
    who: [id],
    text: first
      ? `Só ${nameOf(id)} não levantou os olhos do prato. "A noite está agradável", disse, para ninguém. A casa tinha ficado com ${he(npc)}. Na escada, um retrato novo.`
      : `Na escada havia mais um retrato. À mesa, ${nameOf(id)} sorria para um ponto atrás de você. "A noite está agradável."`,
  };
}

export type Ending = 'truth' | 'host' | 'ninth';

export const ENDING_CHOICES: Record<'truth' | 'host', { title: string; text: string }> = {
  truth: { title: 'Entregar os envelopes', text: 'Conte o que Velhart fez e o que você fez. O relógio volta a andar. Quem a casa já tomou fica nos retratos.' },
  host: { title: 'Dar corda no relógio', text: 'Sente-se na cadeira. A casa solta os oito, até os que já tinha tomado, e fica com você.' },
};

export const ENDINGS: Record<Ending, { title: string; pages(s: Story): Page[] }> = {
  truth: {
    title: 'O Amanhecer',
    pages: ({ taken, ex, closeness }) => [
      { scene: 'envelopes.give', text: 'Você disse em voz alta: "Fui eu quem abriu o cofre." Depois entregou os envelopes, um por um, olhando nos olhos de cada um.' },
      {
        close: { scene: 'parlor.warm', text: `${ex.name} leu o seu e dobrou o papel. "Eu acho que já sabia. Você me contou. Só não sei em que noite."`, mood: 'smile' } as Page,
        apart: { scene: 'parlor.warm', text: `${ex.name} leu o seu duas vezes. "Você podia ter me contado", disse. Você podia. Era a única coisa que a casa queria ouvir.`, mood: 'sad' } as Page,
        broken: { scene: 'parlor.cold', text: `${ex.name} leu o seu duas vezes. "E quantas vezes você teve a chance de me contar?" Você sabia o número exato.`, mood: 'angry' } as Page,
      }[closeness],
      { scene: 'clock.restart', text: 'O pêndulo se mexeu. Meia-noite e um. Ninguém ali tinha ouvido um som tão bonito.' },
      taken.length > 0
        ? { scene: 'dawn.leave', text: `A tempestade passou. Na parede da escada, ${taken.length === 1 ? 'um retrato continuou olhando' : `${taken.length} retratos continuaram olhando`} para a porta aberta.`, who: NPC_DATA.map((n) => n.id).filter((id) => !taken.includes(id)) }
        : { scene: 'dawn.leave', text: 'A tempestade passou. Os oito saíram juntos, e nenhum retrato ficou olhando para trás.', who: NPC_DATA.map((n) => n.id) },
      {
        close: { scene: 'dawn.wait', text: `Na estrada, ${ex.name} esperou por você e segurou a sua mão, em cima da marca. Foram embora devagar. Havia muito o que contar, e agora havia amanhã.` } as Page,
        apart: { scene: 'dawn.wait', text: `Na estrada, ${ex.name} esperou por você. Não disse nada. Mas esperou.` } as Page,
        broken: { scene: 'dawn.gate', text: `No portão, ${ex.name} parou um instante, sem olhar para trás. Depois seguiu com os outros. Você esperou a estrada ficar vazia.` } as Page,
      }[closeness],
    ],
  },
  host: {
    title: 'O Novo Anfitrião',
    pages: ({ taken, ex, closeness }) => closeness === 'close' ? twoChairs(ex) : [
      { scene: 'study.sit', text: 'A cadeira ainda estava quente. Você girou a chave até a mola gemer.' },
      { scene: 'dawn.leave', who: NPC_DATA.map((n) => n.id), text: taken.length > 0
        ? 'Lá embaixo, a porta se abriu. Saíram oito pessoas, piscando para o sol, inclusive as que a casa tinha guardado. Nenhuma se lembrou do seu nome.'
        : 'Lá embaixo, a porta se abriu. Saíram oito pessoas, piscando para o sol. Nenhuma se lembrou do seu nome.' },
      closeness === 'broken'
        ? { scene: 'dawn.leave', who: [ex.id], text: `${ex.name} não parou no portão. Talvez fosse a única pessoa que se lembrava de alguma coisa, e por isso andava depressa.` }
        : { scene: 'dawn.gate', text: `No portão, ${ex.name} parou e olhou para a marca no dedo, tentando se lembrar de quê. Depois seguiu com os outros.` },
      { scene: 'letter.write', text: 'Você esperou a chuva voltar. Então molhou a pena e escreveu, com a sua letra firme: "Venha à Mansão Velhart. Haverá um crime, e só você saberá explicá-lo."' },
      { scene: 'letter.unsigned', text: 'Não assinou.' },
    ],
  },
  ninth: {
    title: 'O Nono Retrato',
    pages: ({ ex, closeness }) => [
      { scene: 'frame.look', text: 'Do lado de dentro da moldura dá para ver o Foyer inteiro. O tapete. A porta. O relógio, parado.' },
      {
        close: { scene: 'frame.visit', text: `Uma vez, ${ex.name} parou diante de você e disse o seu nome, baixo, como quem experimenta uma chave. Voltou na noite seguinte. E na outra.` } as Page,
        apart: { scene: 'frame.visit', text: `Uma vez, ${ex.name} parou diante de você e franziu a testa. Depois endireitou a moldura e foi embora.` } as Page,
        broken: { scene: 'frame.look', text: `${ex.name} nunca para diante deste quadro. Passa depressa, com os olhos no chão.` } as Page,
      }[closeness],
      { scene: 'frame.guest', text: 'Às vezes chega alguém com uma carta na mão. Você tenta avisar. A boca é só tinta.' },
    ],
  },
};

/** O desfecho escondido: só para quem contou a verdade noites seguidas. */
function twoChairs(ex: NPCData): Page[] {
  return [
    { scene: 'study.sit', text: 'A cadeira ainda estava quente. Você girou a chave até a mola gemer. Faltava uma volta.' },
    { scene: 'parlor.hands', mood: 'sad', text: `Então ouviu passos. "Eu me lembro", disse ${ex.name}. "De todas as noites." E pôs a mão sobre a sua, em cima da chave.` },
    { scene: 'clock.restart', text: 'Giraram juntos, para o outro lado. A mola estalou, e o pêndulo voltou a andar sozinho. A casa não sabe obedecer a duas pessoas.' },
    { scene: 'dawn.leave', who: NPC_DATA.map((n) => n.id).filter((id) => id !== ex.id), text: 'Lá embaixo, a porta se abriu, e a tempestade tinha passado. Sete pessoas saíram piscando para o sol. Lembravam-se de tudo.' },
    { scene: 'dawn.wait', text: 'Vocês dois desceram por último, sem pressa. Ninguém nunca mais escreveu um convite.' },
  ];
}
