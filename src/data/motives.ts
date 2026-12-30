import type { Mood } from '../assets/portraits';

/** Uma das histórias que ligam a pessoa a Velhart. */
export interface Grudge {
  /** Resumo para o Livro e a tela final. */
  title: string;
  /** O que a pessoa admite quando perguntam o que a liga a Velhart. */
  hint: string;
  /** Duas falas sobre a lembrança ilustrada. */
  memory: [string, string];
  /** Última frase. */
  farewell: string;
  /** Chave da pintura em `cinematics/memories`. */
  art: string;
}

/**
 * Por que cada hóspede trairia. Todos têm motivo, Fiéis inclusive: saber o
 * motivo nunca prova nada. Cada caso usa uma das duas histórias.
 */
export interface Motive {
  /** Primeira frase depois de descoberto. */
  caught: string;
  /** Primeira frase quando venceu. */
  triumph: string;
  mood: Mood;
  grudges: [Grudge, Grudge];
}

export const MOTIVES: Record<string, Motive> = {
  helena: {
    caught: 'Você lê bem as pessoas. Eu devia ter ficado calada até o fim.',
    triumph: 'Eu contei as cadeiras vazias. Você nunca perguntou por que eu sabia o número.',
    mood: 'sad',
    grudges: [
      {
        title: 'O livro da irmã', art: 'helena',
        hint: 'Minha irmã escrevia. Velhart publicava. Pergunte a ele qual dos dois assinou.',
        memory: ['O romance que enriqueceu os Velhart foi escrito pela minha irmã, num sótão, à luz de vela.', 'Ele pôs o próprio nome na capa. Ela morreu devendo o aluguel. O manuscrito estava no cofre.'],
        farewell: 'Alguém precisava devolver a ela a última página.',
      },
      {
        title: 'A noiva deixada', art: 'wedding',
        hint: 'Um noivo meu recebeu dinheiro desta casa. Nunca soube quanto. Nem para quê.',
        memory: ['Velhart pagou ao meu noivo para sumir na semana do casamento. Eu já tinha o vestido.', 'O recibo estava no cofre, com o valor. Custei menos que um cavalo.'],
        farewell: 'Guardei o vestido todos esses anos. Hoje eu posso queimar.',
      },
    ],
  },
  bento: {
    caught: 'Bom, essa história eu não consigo contar de um jeito engraçado.',
    triumph: 'Eu conto três histórias por noite, e só uma é verdadeira. Todo mundo ri das três.',
    mood: 'nervous',
    grudges: [
      {
        title: 'A dívida de jogo', art: 'bento',
        hint: 'Devo dinheiro a uns amigos dele. Amigos é modo de dizer. Dinheiro também.',
        memory: ['Começou com uma mão boa. Uma só. Depois passei dois anos tentando repetir aquela noite.', 'Os homens para quem eu devo trabalham para Velhart. A promissória com o meu nome estava no cofre.'],
        farewell: 'Eu gostava de vocês. Essa é a parte que ninguém vai acreditar.',
      },
      {
        title: 'O remédio falso', art: 'grave',
        hint: 'Tive um sócio que tomava o tônico dos Velhart. Boa gente. Péssimo tônico.',
        memory: ['Anselmo era meu sócio. Velhart vendeu a ele um remédio que era água com açúcar.', 'Contei piadas no velório, porque ele tinha pedido. A fórmula estava no cofre. Água. Açúcar.'],
        farewell: 'Foi a única plateia que não riu.',
      },
    ],
  },
  marina: {
    caught: 'Eu falo demais. Eu sempre falo demais. Era para eu ter parado.',
    triumph: 'Todo mundo achou que era nervoso. Era pressa.',
    mood: 'sad',
    grudges: [
      {
        title: 'O incêndio da fábrica', art: 'marina',
        hint: 'Minha mãe trabalhou para ele! Na fábrica! Antes de, enfim, antes.',
        memory: ['Eu tinha sete anos. A fábrica dos Velhart pegou fogo com o turno da noite lá dentro.', 'As portas estavam trancadas, para ninguém sair mais cedo. Minha mãe estava no turno da noite.'],
        farewell: 'Desde então eu confiro toda porta. Toda. Agora posso parar.',
      },
      {
        title: 'O outro vagão', art: 'train',
        hint: 'Eu tinha um irmão. Tenho! Tenho um irmão. Os papéis passaram por esta casa.',
        memory: ['Velhart assinou os papéis do orfanato. Eu fui num trem. Meu irmão, em outro.', 'Procurei por vinte anos. O endereço dele estava no cofre o tempo todo.'],
        farewell: 'Decorei a rua e o número. É lá que eu vou, se me deixarem.',
      },
    ],
  },
  davi: {
    caught: 'As peças se encaixaram. Eu teria chegado à mesma conclusão.',
    triumph: 'Você tinha todas as peças. Só montou a figura errada.',
    mood: 'neutral',
    grudges: [
      {
        title: 'O irmão condenado', art: 'davi',
        hint: 'Meu irmão cumpre pena por um documento. Velhart sabe qual.',
        memory: ['Meu irmão foi condenado por uma carta que nunca escreveu. Eu provei que era falsa. Ninguém leu a prova.', 'O original estava no cofre, com a assinatura de Velhart. Doze anos numa cela, e cabia num envelope.'],
        farewell: 'Fui metódico. Não confunda isso com ter sido fácil.',
      },
      {
        title: 'O laudo da ponte', art: 'contract',
        hint: 'Fui engenheiro. Dei um parecer que não agradou ao dono desta casa.',
        memory: ['Assinei um laudo dizendo que a ponte de Velhart ia cair. Ele comprou outro laudo e cassou o meu diploma.', 'A ponte caiu em março. O meu parecer estava no cofre, sem uma dobra.'],
        farewell: 'Quarenta e uma pessoas. Eu tinha feito a conta certa.',
      },
    ],
  },
  cassia: {
    caught: 'Parabéns. Guarde essa sensação, ela dura pouco.',
    triumph: 'Você devia ter feito mais perguntas. Eu teria.',
    mood: 'angry',
    grudges: [
      {
        title: 'A filha sem nome', art: 'cassia',
        hint: 'Digamos que o retrato da escada me parece familiar. Digamos só isso.',
        memory: ['Minha mãe me trouxe até este portão, num inverno. Bateu até as mãos sangrarem.', 'Velhart olhou da janela e fechou a cortina. O testamento diz que ele nunca teve filhos.'],
        farewell: 'Não vim roubar esta casa. Vim buscar o que era meu.',
      },
      {
        title: 'O casamento por dívida', art: 'wedding',
        hint: 'Já fui casada por decisão de terceiros. Um dos terceiros mora aqui.',
        memory: ['Velhart me casou com um homem que devia a ele. Eu fui a forma de pagamento.', 'O contrato estava no cofre. Havia uma cláusula de devolução. Li três vezes, para ter certeza.'],
        farewell: 'Assinei meu nome hoje pela primeira vez. Com a mão que eu quis.',
      },
    ],
  },
  otto: {
    caught: 'Fui eu. Digo olhando na sua cara, como deve ser.',
    triumph: 'Eu nunca disse que era inocente. Disse que era leal. Você não perguntou a quem.',
    mood: 'angry',
    grudges: [
      {
        title: 'Os fuzis defeituosos', art: 'otto',
        hint: 'Servi com armas que ele vendeu. Sou o único que pode dizer isso.',
        memory: ['Éramos vinte no meu pelotão. Os fuzis travaram todos na mesma manhã.', 'Velhart sabia do defeito quando assinou a venda. O laudo estava no cofre. Voltei só eu.'],
        farewell: 'Dezenove nomes. Eu digo todos antes de dormir. Hoje vou dormir.',
      },
      {
        title: 'As cartas do front', art: 'train',
        hint: 'Escrevi do front todo mês. O correio militar era dos Velhart. Faça a conta.',
        memory: ['Todo mês eu escrevia para casa. Velhart segurou as cartas, porque falavam dos fuzis.', 'Em casa acharam que eu tinha morrido. Quando desci do trem, ninguém me esperava.'],
        farewell: 'As cartas estavam no cofre. Trinta e quatro. Eu só queria que alguém lesse.',
      },
    ],
  },
  rosa: {
    caught: 'Os corvos não erram. Eu é que não quis ouvir para quem eles vinham.',
    triumph: 'Pus sal em todas as soleiras. Menos na minha. Você não estranhou?',
    mood: 'sad',
    grudges: [
      {
        title: 'O remédio negado', art: 'rosa',
        hint: 'Meu menino nasceu nesta casa. Morreu nela também. Pergunte ao patrão do quê.',
        memory: ['Meu menino ardeu em febre três noites, no quartinho atrás da cozinha.', 'Pedi um médico. Velhart mandou não atrasar o jantar. Servi a sopa. Quando voltei, a vela tinha apagado.'],
        farewell: 'Rezei por cada um de vocês. Antes e depois.',
      },
      {
        title: 'A irmã sem nome', art: 'grave',
        hint: 'Minha irmã cozinhava aqui antes de mim. Procure a cova dela. Vai cansar de procurar.',
        memory: ['Minha irmã provava a comida dele, por medo de veneno. Um dia, havia veneno.', 'Ele mandou enterrar sem nome, para não assustar os convidados.'],
        farewell: 'Risquei o nome dela na pedra, com a faca de pão. Agora tem.',
      },
    ],
  },
  tulio: {
    caught: 'Lamento o transtorno. A culpa, de fato, é do mordomo.',
    triumph: 'O jantar está servido. Receio que haja lugares de sobra.',
    mood: 'sad',
    grudges: [
      {
        title: 'Vinte anos de serviço', art: 'tulio',
        hint: 'Sirvo nesta casa há duas décadas. Havia uma promessa. Prefiro não comentar.',
        memory: ['Vinte anos. Ele prometeu que eu envelheceria nesta casa, e eu acreditei como se acredita num contrato.', 'Encontrei a carta no cofre: a mansão vendida, a criadagem dispensada. Para mim, um relógio.'],
        farewell: 'Deixei a prataria polida. Não é por estar de saída que se perde o ofício.',
      },
      {
        title: 'A culpa assinada', art: 'contract',
        hint: 'Assinei um papel pelo senhor Velhart, há onze anos. Um mordomo assina muitos papéis.',
        memory: ['Há onze anos, Velhart atropelou uma moça na estrada. Eu assinei que era eu ao volante.', 'Jurou que rasgaria o papel quando eu me aposentasse. Estava no cofre, inteiro.'],
        farewell: 'Levei flores a ela todo domingo. Era a parte do acordo que ninguém me pediu.',
      },
    ],
  },
};
