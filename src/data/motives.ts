import type { Mood } from '../assets/portraits';

/** Por que cada hóspede trairia. O papel é sorteado; o motivo é da pessoa. */
export interface Motive {
  /** Resumo para a tela final. */
  title: string;
  /** Primeira frase depois de descoberto. */
  caught: string;
  /** Primeira frase quando venceu. */
  triumph: string;
  /** Duas falas sobre a lembrança ilustrada. */
  memory: [string, string];
  /** Última frase. */
  farewell: string;
  mood: Mood;
}

export const MOTIVES: Record<string, Motive> = {
  helena: {
    title: 'O livro da irmã',
    caught: 'Você lê bem as pessoas. Eu devia ter ficado calada até o fim.',
    triumph: 'Eu contei as cadeiras vazias. Você nunca perguntou por que eu sabia o número.',
    memory: [
      'O romance que enriqueceu os Velhart foi escrito pela minha irmã, num sótão, à luz de vela.',
      'Ele pôs o próprio nome na capa. Ela morreu devendo o aluguel. O manuscrito estava no cofre.',
    ],
    farewell: 'Alguém precisava devolver a ela a última página.',
    mood: 'sad',
  },
  bento: {
    title: 'A dívida de jogo',
    caught: 'Bom, essa história eu não consigo contar de um jeito engraçado.',
    triumph: 'Eu conto três histórias por noite, e só uma é verdadeira. Todo mundo ri das três.',
    memory: [
      'Começou com uma mão boa. Uma só. Depois passei dois anos tentando repetir aquela noite.',
      'Os homens para quem eu devo não aceitam piada como pagamento. O cofre pagava tudo.',
    ],
    farewell: 'Eu gostava de vocês. Essa é a parte que ninguém vai acreditar.',
    mood: 'nervous',
  },
  marina: {
    title: 'O incêndio da fábrica',
    caught: 'Eu falo demais. Eu sempre falo demais. Era para eu ter parado.',
    triumph: 'Todo mundo achou que era nervoso. Era pressa.',
    memory: [
      'Eu tinha sete anos. A fábrica dos Velhart pegou fogo com o turno da noite lá dentro.',
      'As portas estavam trancadas, para ninguém sair mais cedo. Minha mãe estava no turno da noite.',
    ],
    farewell: 'Desde então eu confiro toda porta. Toda. Agora posso parar.',
    mood: 'sad',
  },
  davi: {
    title: 'O irmão condenado',
    caught: 'As peças se encaixaram. Eu teria chegado à mesma conclusão.',
    triumph: 'Você tinha todas as peças. Só montou a figura errada.',
    memory: [
      'Meu irmão foi condenado por uma carta que nunca escreveu. Eu provei que era falsa. Ninguém leu a prova.',
      'O original estava no cofre, com a assinatura de Velhart. Doze anos numa cela, e cabia num envelope.',
    ],
    farewell: 'Fui metódico. Não confunda isso com ter sido fácil.',
    mood: 'neutral',
  },
  cassia: {
    title: 'A filha sem nome',
    caught: 'Parabéns. Guarde essa sensação, ela dura pouco.',
    triumph: 'Você devia ter feito mais perguntas. Eu teria.',
    memory: [
      'Minha mãe me trouxe até este portão, num inverno. Bateu até as mãos sangrarem.',
      'Velhart olhou da janela e fechou a cortina. O testamento diz que ele nunca teve filhos.',
    ],
    farewell: 'Não vim roubar esta casa. Vim buscar o que era meu.',
    mood: 'angry',
  },
  otto: {
    title: 'Os fuzis defeituosos',
    caught: 'Fui eu. Digo olhando na sua cara, como deve ser.',
    triumph: 'Eu nunca disse que era inocente. Disse que era leal. Você não perguntou a quem.',
    memory: [
      'Éramos vinte no meu pelotão. Os fuzis travaram todos na mesma manhã.',
      'Velhart sabia do defeito quando assinou a venda. O laudo estava no cofre. Voltei só eu.',
    ],
    farewell: 'Dezenove nomes. Eu digo todos antes de dormir. Hoje vou dormir.',
    mood: 'angry',
  },
  rosa: {
    title: 'O remédio negado',
    caught: 'Os corvos não erram. Eu é que não quis ouvir para quem eles vinham.',
    triumph: 'Pus sal em todas as soleiras. Menos na minha. Você não estranhou?',
    memory: [
      'Meu menino ardeu em febre três noites, no quartinho atrás da cozinha.',
      'Pedi um médico. Velhart mandou não atrasar o jantar. Servi a sopa. Quando voltei, a vela tinha apagado.',
    ],
    farewell: 'Rezei por cada um de vocês. Antes e depois.',
    mood: 'sad',
  },
  tulio: {
    title: 'Vinte anos de serviço',
    caught: 'Lamento o transtorno. A culpa, de fato, é do mordomo.',
    triumph: 'O jantar está servido. Receio que haja lugares de sobra.',
    memory: [
      'Vinte anos. Ele prometeu que eu envelheceria nesta casa, e eu acreditei como se acredita num contrato.',
      'Encontrei a carta no cofre: a mansão vendida, a criadagem dispensada. Para mim, um relógio.',
    ],
    farewell: 'Deixei a prataria polida. Não é por estar de saída que se perde o ofício.',
    mood: 'sad',
  },
};
