import type { Mood } from '../assets/portraits';
import { TRAIN_MOTIVES } from './train/cast';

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
  amalia: {
    caught: 'Então é assim que se ouve o fim de uma apresentação. Eu não me lembrava.',
    triumph: 'Vocês prestaram atenção em quem gritava. Ninguém escutou quem falava baixo.',
    mood: 'sad',
    grudges: [
      {
        title: 'A estreia cancelada', art: 'stage',
        hint: 'Velhart pagou pela minha estreia. Pergunte por que ninguém assistiu.',
        memory: ['Velhart patrocinou a minha estreia. Recusei jantar com ele, e o teatro fechou na mesma noite.', 'Cantei para as cadeiras vazias até perder a voz. A ordem de fechar estava no cofre, assinada na sobremesa.'],
        farewell: 'Hoje eu alcancei a nota. Só vocês ouviram.',
      },
      {
        title: 'Os discos quebrados', art: 'contract',
        hint: 'Gravei um disco, uma vez. Velhart comprou todas as cópias. Todas.',
        memory: ['Vendi a ele os direitos da minha voz. O papel dizia para sempre, em letra miúda.', 'Ele mandava quebrar uma matriz por ano, no meu aniversário. Os recibos estavam no cofre.'],
        farewell: 'Sobrou um disco. Está arranhado. É a coisa mais bonita que eu tenho.',
      },
    ],
  },
  inacio: {
    caught: 'Eu me acuso. Conheço bem a fórmula. É estranho estar deste lado.',
    triumph: 'Vocês me contaram tudo, um por um. É difícil largar certos hábitos.',
    mood: 'neutral',
    grudges: [
      {
        title: 'O segredo do confessionário', art: 'booth',
        hint: 'Velhart se confessou comigo, uma vez. É tudo o que posso dizer. Era, pelo menos.',
        memory: ['Velhart se confessou comigo. A fábrica, os fuzis, tudo. Contou rindo, porque sabia que eu não podia falar.', 'Larguei a batina para poder. Ninguém acreditou num padre sem batina. A minha denúncia estava no cofre, fechada.'],
        farewell: 'Não peço absolvição. Só queria que alguém, enfim, soubesse.',
      },
      {
        title: 'O recibo das flores', art: 'grave',
        hint: 'Enterrei gente por culpa desta casa. Mandaram flores. Eram bonitas.',
        memory: ['Enterrei onze dos que caíram com a ponte. Velhart pagou as flores e pediu recibo.', 'O recibo estava no cofre, ao lado da nota da obra. As flores tinham custado mais que os parafusos.'],
        farewell: 'Li onze nomes em voz alta. Faltava dizer o dele.',
      },
    ],
  },
  vicente: {
    caught: 'Boa foto. Me pegaram de frente, com a luz na cara.',
    triumph: 'Eu avisei que todo mundo tem um lado que evita mostrar. Ninguém pediu o meu.',
    mood: 'nervous',
    grudges: [
      {
        title: 'A foto que não saiu', art: 'darkroom',
        hint: 'Tirei um retrato de Velhart que ele não gostou. Foi há muitos anos, numa noite clara demais.',
        memory: ['Fotografei Velhart na noite do incêndio, diante da fábrica, com a chave do portão na mão.', 'O jornal era dele. A foto sumiu, e o meu emprego também. O negativo estava no cofre.'],
        farewell: 'Guardem a câmera. O último filme ainda está dentro.',
      },
      {
        title: 'A mala da irmã', art: 'train',
        hint: 'Minha irmã trabalhou nesta casa. Parou de escrever numa terça-feira.',
        memory: ['Minha irmã veio trabalhar aqui e parou de escrever. Disseram que ela tinha pegado o trem.', 'Perguntei em todas as estações da linha. Ninguém a viu. A mala dela estava atrás do cofre.'],
        farewell: 'Trouxe um retrato dela. Alguém pendure, por favor. Num lugar com luz.',
      },
    ],
  },
  zilda: {
    caught: 'Diagnóstico correto. Demorou, mas correto.',
    triumph: 'Os sintomas estavam todos à vista. Vocês trataram a pessoa errada.',
    mood: 'neutral',
    grudges: [
      {
        title: 'O inverno do hospital', art: 'ward',
        hint: 'O hospital da vila era mantido por Velhart. Até um certo inverno.',
        memory: ['Velhart mantinha o hospital da vila. Cortou o carvão em julho, para fechar as contas.', 'Perdi seis pacientes numa semana, de frio. O memorando estava no cofre. Tinha duas linhas.'],
        farewell: 'Anotei a hora de cada um. Hoje anotei mais uma e guardei o caderno.',
      },
      {
        title: 'A fórmula engavetada', art: 'contract',
        hint: 'Entreguei uma pesquisa ao laboratório dele. Ainda espero resposta.',
        memory: ['Encontrei um remédio para a febre dos mineiros. Assinei com o laboratório de Velhart.', 'Ele engavetou a fórmula, porque o xarope vendia mais. Estava no cofre, com o meu nome riscado.'],
        farewell: 'A fórmula está no meu bolso. Entreguem a qualquer farmácia. De graça.',
      },
    ],
  },
  ...TRAIN_MOTIVES,
};
