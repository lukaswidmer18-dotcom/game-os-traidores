import type { PlayerRole } from '../systems/RunState';
import type { Rules } from '../systems/rules';

/**
 * As Meias-Noites de Velhart. A casa repete a mesma noite até alguém contar a
 * verdade, e só o jogador se lembra. Quem abriu o cofre foi ele.
 */
export type Backdrop = 'letter' | 'clock' | 'mirror' | 'dark' | 'envelopes' | 'host' | 'sunrise';

export interface Page {
  art: Backdrop;
  text: string;
}

export interface Chapter {
  title: string;
  epigraph: string;
  role: PlayerRole;
  rules: Partial<Rules>;
  /** O que muda nas regras, em uma linha cada. */
  changes: string[];
  /** Substitui o resumo do primeiro dia. */
  opening: string;
  intro: Page[];
  won: Page[];
  lost: Page[];
}

export const CAMPAIGN_TITLE = 'As Meias-Noites de Velhart';

export const CHAPTERS: Chapter[] = [
  {
    title: 'A Primeira Meia-Noite',
    epigraph: 'Uma carta sem assinatura sempre foi escrita por alguém.',
    role: 'investigator',
    rules: { traitors: 1, actions: 8, plants: 'never' },
    changes: ['Um só Traidor entre os oito', 'Nenhuma pista plantada', 'Oito ações por dia'],
    opening:
      'O cofre do anfitrião foi arrombado na véspera, e um dos oito hóspedes é o Traidor. Pergunte onde cada um estava: quem mente deixa duas histórias que não cabem no mesmo cômodo.',
    intro: [
      { art: 'letter', text: 'A carta chegou sem assinatura. "Venha à Mansão Velhart. Haverá um crime, e só você saberá explicá-lo."' },
      { art: 'letter', text: 'A letra era firme. Parecia familiar, como parecem familiares as coisas que esquecemos de propósito.' },
      { art: 'clock', text: 'No saguão, um relógio de pé. Você reparou nele antes de reparar em qualquer pessoa.' },
    ],
    won: [
      { art: 'sunrise', text: 'O culpado saiu pela porta da frente. Atrás das cortinas, o céu começou a clarear.' },
      { art: 'clock', text: 'Então o relógio bateu doze vezes. Os ponteiros correram para trás. A chuva voltou a cair, de baixo para cima e depois do jeito certo.' },
      { art: 'dark', text: 'Quando você abriu os olhos, os oito estavam à mesa do jantar. Todos vivos. Alguém disse "bem-vindo", como se fosse a primeira vez.' },
    ],
    lost: [
      { art: 'dark', text: 'A última luz da casa se apagou, e você ainda não tinha um nome.' },
      { art: 'clock', text: 'Então o relógio bateu doze vezes. Os ponteiros correram para trás, sem pressa, como quem já fez isso muitas vezes.' },
      { art: 'dark', text: 'Os oito estavam à mesa do jantar outra vez. Mas uma das cadeiras olhava para você sem piscar.' },
    ],
  },
  {
    title: 'O Relógio Volta',
    epigraph: 'Ninguém se lembra. É assim que a casa os mantém educados.',
    role: 'investigator',
    rules: {},
    changes: ['Dois Traidores, que se protegem', 'Pistas podem ser plantadas'],
    opening:
      'A mesma véspera, o mesmo cofre, mas os culpados mudaram: agora são dois. Só você se lembra da outra noite. Cruze os álibis e desconfie de quem confirma a história de alguém depressa demais.',
    intro: [
      { art: 'clock', text: 'Você contou a eles o que tinha acontecido. Riram com gentileza. Rosa pôs a mão na sua testa.' },
      { art: 'dark', text: 'Os rostos eram os mesmos. A culpa, não. Quem tinha matado na outra noite agora servia o chá.' },
      { art: 'clock', text: 'A casa não escolhe os maus. Ela empresta a raiva a alguém e observa o que acontece.' },
    ],
    won: [
      { art: 'sunrise', text: 'Dois culpados, duas confissões. Você anotou os motivos no punho da camisa, para não perdê-los.' },
      { art: 'clock', text: 'Doze batidas. Quando a chuva recomeçou, a tinta ainda estava no punho. Nem tudo volta.' },
    ],
    lost: [
      { art: 'dark', text: 'Eles venceram, e mesmo assim não pareciam felizes. Pareciam aliviados de terminar.' },
      { art: 'clock', text: 'Doze batidas. A casa recolocou cada um no seu lugar. Quase todos.' },
    ],
  },
  {
    title: 'As Velas Apagadas',
    epigraph: 'No escuro, a verdade tem cheiro.',
    role: 'investigator',
    rules: { dark: true },
    changes: ['A casa está às escuras', 'Pistas só aparecem de perto', 'O mapa não mostra os hóspedes'],
    opening:
      'As velas não acendem. Leve sua lanterna a cada cômodo: as pistas só brilham quando você está perto, e o mapa não diz onde estão as pessoas. Escute os passos.',
    intro: [
      { art: 'dark', text: 'Desta vez as velas não acenderam. Túlio tentou três fósforos e pediu desculpas ao quarto.' },
      { art: 'dark', text: 'Você já conhecia a planta de cor. Sabia quantos passos separam a Biblioteca da Capela. Sabia porque já os tinha contado, correndo.' },
      { art: 'mirror', text: 'No escuro, o espelho do Foyer mostrou alguém de luvas. Você olhou para as próprias mãos.' },
    ],
    won: [
      { art: 'envelopes', text: 'Atrás do cofre aberto havia um fundo falso. Oito envelopes, oito nomes. Estavam vazios, mas você sabia o que diziam.' },
      { art: 'clock', text: 'Doze batidas. Você pensou, com clareza: eu já segurei esses envelopes.' },
    ],
    lost: [
      { art: 'dark', text: 'Você errou no escuro, e o escuro não pediu desculpas.' },
      { art: 'mirror', text: 'Antes das doze batidas, o vulto do espelho tirou uma das luvas. A mão era igual à sua.' },
    ],
  },
  {
    title: 'O Outro Lado do Espelho',
    epigraph: 'A luva serviu.',
    role: 'traitor',
    rules: {},
    changes: ['A casa emprestou a raiva a você', 'Você precisa de um álibi', 'A mesa pode votar em você'],
    opening:
      'Desta vez o cofre foi aberto pela sua mão, e a casa espera que você termine o que começou. Descubra que cômodo ficou vazio na véspera: esse será o seu álibi. Recolha os rastros antes do Conselho.',
    intro: [
      { art: 'mirror', text: 'Você acordou de luvas. O cofre já estava aberto, e o segredo ainda estava na ponta dos seus dedos.' },
      { art: 'envelopes', text: 'Quatro à direita, dois à esquerda, cinco à direita. Ninguém tinha lhe contado a combinação nesta noite. Nem nas outras.' },
      { art: 'mirror', text: 'A casa não estava pedindo que você descobrisse o culpado. Estava pedindo que se lembrasse.' },
    ],
    won: [
      { art: 'host', text: 'No silêncio que sobrou, você lembrou. O velho Velhart, sentado diante do relógio, contratando você: "Abra o meu cofre e queime o que está dentro."' },
      { art: 'envelopes', text: 'Oito envelopes, com o que ele tinha feito a cada um dos oito convidados. Você leu o primeiro. E não conseguiu queimar.' },
      { art: 'clock', text: 'Doze batidas.' },
    ],
    lost: [
      { art: 'host', text: 'Quando apontaram para você, a lembrança veio inteira. Velhart diante do relógio: "Abra o meu cofre e queime o que está dentro."' },
      { art: 'envelopes', text: 'Oito envelopes, com o que ele tinha feito a cada um. Você devia ter gritado isso na mesa. Só conseguiu olhar para as luvas.' },
      { art: 'clock', text: 'Doze batidas.' },
    ],
  },
  {
    title: 'Todos Têm um Envelope',
    epigraph: 'Uma mentira por vergonha faz o mesmo barulho que uma mentira por sangue.',
    role: 'investigator',
    rules: { keepers: 2, plants: 'always' },
    changes: ['Dois inocentes escondem segredos', 'Sempre há uma pista plantada por noite'],
    opening:
      'Mais gente mente esta noite, e nem todos por maldade. Quando alguém mudar a própria história, vá ao cômodo e verifique: só o lugar separa a vergonha do crime.',
    intro: [
      { art: 'envelopes', text: 'Agora você sabia o que cada um tinha perdido. Era mais difícil interrogá-los assim.' },
      { art: 'host', text: 'Lembrou também do resto: Velhart se levantando da cadeira ao ver os envelopes inteiros na sua mão. O rosto dele. A mão no peito.' },
      { art: 'clock', text: 'O velho caiu contra o relógio. O pêndulo parou. Era meia-noite. É meia-noite desde então.' },
    ],
    won: [
      { art: 'dark', text: 'Ninguém matou Velhart. Ele morreu de medo de ser lido.' },
      { art: 'clock', text: 'E a casa, que sempre obedeceu ao dono, parou de contar as horas para que ninguém chegasse a ler. Doze batidas.' },
    ],
    lost: [
      { art: 'dark', text: 'Você defendeu quem devia acusar. Talvez porque já não soubesse mais querer mal a nenhum deles.' },
      { art: 'clock', text: 'Ninguém tinha matado Velhart. Ele morreu de medo de ser lido, e a casa parou as horas junto com ele. Doze batidas.' },
    ],
  },
  {
    title: 'A Última Corda',
    epigraph: 'Toda noite acaba quando alguém diz o que fez.',
    role: 'investigator',
    rules: { actions: 6, keepers: 2 },
    changes: ['Só seis ações por dia', 'Dois inocentes escondem segredos', 'O desfecho decide a casa'],
    opening:
      'O relógio está no fim da corda. Seis ações por dia, e nenhuma para desperdiçar. Encontre os dois, e a casa terá de escutar você.',
    intro: [
      { art: 'clock', text: 'O tique veio mais lento. A mola está gasta: a casa só consegue repetir a noite mais uma vez.' },
      { art: 'envelopes', text: 'Os oito envelopes estavam no seu bolso ao acordar. Cheios. Era a primeira vez que voltavam com você.' },
      { art: 'host', text: 'No alto da escada, a cadeira de Velhart estava virada para o relógio. Vazia. Quase convidando.' },
    ],
    won: [
      { art: 'host', text: 'Os dois últimos confessaram. O relógio marcava um minuto para a meia-noite, e esperou.' },
      { art: 'envelopes', text: 'Nas suas mãos, a verdade de cada um deles. À sua frente, a cadeira e a chave que dá corda ao relógio.' },
    ],
    lost: [
      { art: 'dark', text: 'A mola arrebentou no meio da nona batida. As outras três nunca vieram.' },
      { art: 'mirror', text: 'Na parede da escada há oito retratos. Se você olhar bem, há um prego novo, e uma moldura do seu tamanho.' },
    ],
  },
];

export type Ending = 'truth' | 'host' | 'ninth';

export const ENDING_CHOICES: Record<'truth' | 'host', { title: string; text: string }> = {
  truth: { title: 'Entregar os envelopes', text: 'Conte o que Velhart fez e o que você fez. O relógio volta a andar. Quem a casa já tomou fica nos retratos.' },
  host: { title: 'Dar corda no relógio', text: 'Sente-se na cadeira. A casa solta os oito, até os que já tinha tomado, e fica com você.' },
};

export const ENDINGS: Record<Ending, { title: string; pages: (taken: string[]) => Page[] }> = {
  truth: {
    title: 'O Amanhecer',
    pages: (taken) => [
      { art: 'envelopes', text: 'Você disse em voz alta: "Fui eu quem abriu o cofre." Depois entregou os envelopes, um por um, olhando nos olhos de cada um.' },
      { art: 'clock', text: 'O pêndulo se mexeu. Meia-noite e um. Ninguém ali tinha ouvido um som tão bonito.' },
      taken.length > 0
        ? { art: 'sunrise', text: `A tempestade passou. Na parede da escada, ${taken.length === 1 ? 'um retrato continuou olhando' : `${taken.length} retratos continuaram olhando`} para a porta aberta.` }
        : { art: 'sunrise', text: 'A tempestade passou. Os oito saíram juntos, e nenhum retrato ficou olhando para trás.' },
    ],
  },
  host: {
    title: 'O Novo Anfitrião',
    pages: (taken) => [
      { art: 'host', text: 'A cadeira ainda estava quente. Você girou a chave até a mola gemer.' },
      { art: 'sunrise', text: taken.length > 0
        ? 'Lá embaixo, a porta se abriu. Saíram oito pessoas, piscando para o sol, inclusive as que a casa tinha guardado. Nenhuma se lembrou do seu nome.'
        : 'Lá embaixo, a porta se abriu. Saíram oito pessoas, piscando para o sol. Nenhuma se lembrou do seu nome.' },
      { art: 'letter', text: 'Você esperou a chuva voltar. Então molhou a pena e escreveu, com a sua letra firme: "Venha à Mansão Velhart. Haverá um crime, e só você saberá explicá-lo."' },
      { art: 'letter', text: 'Não assinou.' },
    ],
  },
  ninth: {
    title: 'O Nono Retrato',
    pages: () => [
      { art: 'mirror', text: 'Do lado de dentro da moldura dá para ver o Foyer inteiro. O tapete. A porta. O relógio, parado.' },
      { art: 'letter', text: 'Às vezes chega alguém com uma carta na mão. Você tenta avisar. A boca é só tinta.' },
    ],
  },
};
