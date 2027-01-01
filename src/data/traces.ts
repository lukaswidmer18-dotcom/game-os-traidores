import type { TraitKind } from './traits';
import { TRAIN_BELONGINGS } from './train/cast';

/**
 * O texto das pistas. Cada família pede um raciocínio diferente:
 * - rastro: um traço de quem passou;
 * - exclusão: um traço que quem passou NÃO tem;
 * - lugar: quanta gente esteve num cômodo, para comparar com os álibis;
 * - objeto: uma coisa perdida, cujo dono o jogador precisa adivinhar.
 * Nada aqui cita cômodo ou móvel que o lugar possa não ter: o que é só de
 * dentro de casa fica em `inside`, e o que é só da chuva, em `outside`.
 */
export const OPEN_AIR = new Set(['garden', 'lake', 'cemetery', 'stable', 'tender']);

type Lines = Record<TraitKind, Record<string, string[]>>;

export const TRAILS: { inside: Lines; outside: Lines } = {
  inside: {
    hair: {
      escuro: ['Preso numa farpa da porta, um fio de cabelo escuro.', 'Na escova largada às pressas, dois fios escuros que não são de quem dorme aqui.', 'Um fio de cabelo escuro atravessado no batente, à altura do ombro.', 'Alguém encostou a cabeça na parede para escutar. Deixou um fio escuro no papel.', 'Um fio escuro enrolado no botão de uma gaveta forçada.', 'Na fita adesiva de um embrulho rasgado, um fio de cabelo escuro.'],
      castanho: ['Preso numa farpa da porta, um fio de cabelo castanho.', 'Na escova largada às pressas, dois fios castanhos que não são de quem dorme aqui.', 'Um fio de cabelo castanho atravessado no batente, à altura do ombro.', 'Alguém encostou a cabeça na parede para escutar. Deixou um fio castanho no papel.', 'Um fio castanho enrolado no botão de uma gaveta forçada.', 'Na fita adesiva de um embrulho rasgado, um fio de cabelo castanho.'],
      grisalho: ['Preso numa farpa da porta, um fio de cabelo grisalho.', 'Na escova largada às pressas, dois fios grisalhos que não são de quem dorme aqui.', 'Um fio de cabelo grisalho atravessado no batente, à altura do ombro.', 'Alguém encostou a cabeça na parede para escutar. Deixou um fio grisalho no papel.', 'Um fio grisalho enrolado no botão de uma gaveta forçada.', 'Na fita adesiva de um embrulho rasgado, um fio de cabelo grisalho.'],
    },
    shoes: {
      botas: ['Marca de salto largo no assoalho. Alguém de botas parou aqui.', 'Uma vela caiu e foi apagada com o pé. O solado que a esmagou é de bota.', 'O tapete guarda uma dobra funda, do tamanho de um calcanhar de bota.', 'Lama em pedaços quadrados, caída dos sulcos de uma bota.', 'Um cadarço grosso arrebentado, encerado contra a chuva. É de bota.', 'Alguém subiu na cadeira para alcançar o alto. O estofado ficou com a sola da bota.'],
      sapatos: ['O pó guarda a marca de um sapato fino, de sola lisa.', 'Uma vela caiu e foi apagada com o pé. O solado que a esmagou é liso, de sapato.', 'Um risco de graxa preta no rodapé, na altura da ponta de um sapato.', 'Pegadas leves, sem lama e sem sulco: sapatos, não botas.', 'Um cadarço fino de algodão, arrebentado. É de sapato.', 'Alguém subiu na cadeira para alcançar o alto. O estofado ficou com a sola lisa de um sapato.'],
    },
    hand: {
      destra: ['O ferrolho foi forçado da esquerda para a direita: trabalho de mão direita.', 'Um risco de faca na madeira, no ângulo de quem usa a mão direita.', 'Os fósforos foram riscados todos para o mesmo lado. É o gesto de um destro.', 'Uma vela carregada até aqui pingou cera só do lado direito dos passos.', 'O nó da cortina foi refeito por mão destra: a volta sai pela direita.', 'Uma conta feita às pressas, a tinta. Nenhum número borrado: quem escreveu é destro.'],
      canhota: ['O ferrolho foi forçado da direita para a esquerda: trabalho de mão esquerda.', 'Um risco de faca na madeira, no ângulo de quem usa a mão esquerda.', 'Os fósforos foram riscados todos ao contrário. É o gesto de um canhoto.', 'Uma vela carregada até aqui pingou cera só do lado esquerdo dos passos.', 'O nó da cortina foi refeito por mão canhota: a volta sai pela esquerda.', 'Uma conta feita às pressas, a tinta. A mão arrastou os números, como faz quem é canhoto.'],
    },
    scent: {
      tabaco: ['Um cheiro de tabaco ainda preso na cortina.', 'Cinza de cachimbo esmagada no chão, cheirando a tabaco.', 'Um lenço esquecido. Cheira a tabaco, e a pressa.', 'A maçaneta ainda cheira a dedos de tabaco.', 'Uma página marcada com um fiapo de fumo.', 'A almofada foi mudada de lugar. Embaixo, um resto de tabaco.'],
      lavanda: ['Um lenço caído, com perfume de lavanda.', 'O ar parado guarda um rastro de lavanda.', 'A maçaneta foi limpa com um pano que cheira a lavanda.', 'Entre duas páginas, um raminho seco de lavanda, usado como marcador.', 'A almofada foi mudada de lugar. Ficou nela um cheiro de lavanda.', 'Uma luva sozinha. Por dentro, cheira a sabonete de lavanda.'],
      canela: ['Um cheiro doce de canela, fora de lugar aqui.', 'Um papel de bala de canela, amassado às pressas.', 'Farelo doce na poeira. Cheira a canela.', 'A maçaneta está pegajosa e cheira a canela.', 'Um guardanapo dobrado em quatro, com pó de canela dentro.', 'A almofada foi mudada de lugar. Ficou nela um cheiro de canela.'],
    },
  },
  outside: {
    hair: {
      escuro: ['Num galho quebrado, à altura da cabeça, um fio de cabelo escuro.', 'Uma teia rasgada no caminho. Ficou presa nela um fio de cabelo escuro.'],
      castanho: ['Num galho quebrado, à altura da cabeça, um fio de cabelo castanho.', 'Uma teia rasgada no caminho. Ficou presa nela um fio de cabelo castanho.'],
      grisalho: ['Num galho quebrado, à altura da cabeça, um fio de cabelo grisalho.', 'Uma teia rasgada no caminho. Ficou presa nela um fio de cabelo grisalho.'],
    },
    shoes: {
      botas: ['Pegadas de solado grosso na lama, fundas nos sulcos: botas.', 'A lama guardou uma única pegada, debaixo da pedra. É de bota.'],
      sapatos: ['Pegadas lisas e estreitas na lama: sapatos sociais, não botas.', 'Alguém escorregou aqui. Sola lisa, de sapato.'],
    },
    hand: {
      destra: ['Um ramo cortado de um golpe só, da direita para a esquerda. Mão direita.', 'Uma corda amarrada com nó de quem é destro.'],
      canhota: ['Um ramo cortado de um golpe só, da esquerda para a direita. Mão esquerda.', 'Uma corda amarrada com nó de quem é canhoto.'],
    },
    scent: {
      tabaco: ['Debaixo do beiral, onde a chuva não pega, um resto de tabaco ainda seco.', 'Uma ponta de charuto enterrada com o pé, malfeita. Cheira a tabaco bom.'],
      lavanda: ['Um lenço encharcado preso num arbusto. A chuva não tirou o cheiro de lavanda.', 'Alguém pisou num sachê de pano. A lama em volta cheira a lavanda.'],
      canela: ['Um papel de bala de canela, boiando numa poça.', 'As formigas acharam primeiro: uma bala de canela, pela metade.'],
    },
  },
};

/** O que quem passou NÃO tem. Uma pista fraca, que corta nomes em vez de apontar. */
export const EXCLUSIONS: Partial<Record<TraitKind, Record<string, string[]>>> = {
  hair: {
    escuro: ['Num bilhete sem assinatura: "Passou de costas para mim. O cabelo não era escuro, disso eu tenho certeza."', 'Um chapéu emprestado, com fios no forro. Nenhum deles é escuro.'],
    castanho: ['Um chapéu emprestado, com fios no forro. Nenhum deles é castanho.', 'Num bilhete sem assinatura: "Não vi quem era. Só sei que o cabelo não era castanho."'],
    grisalho: ['Um chapéu emprestado, com fios no forro. Nenhum deles é grisalho.', 'Num bilhete sem assinatura: "Era gente de cabelo ainda sem um fio grisalho. Mais que isso não vi."'],
  },
  scent: {
    tabaco: ['O canário da casa morre de fumaça, e está cantando. Quem passou por aqui não cheirava a tabaco.', 'O cão do caseiro só late para cheiro de tabaco. Naquela noite, não latiu.'],
    lavanda: ['As abelhas da estufa seguem lavanda por toda parte. Nesta noite não seguiram ninguém. Não era lavanda.', 'Uma peça de roupa trocada às pressas. Cheira a gente, não a lavanda.'],
    canela: ['Há formigas em todo canto onde alguém passa com canela. Aqui, nenhuma. Não era canela.', 'O gato espirra com canela e dormiu aqui a noite toda, em paz. Quem passou não cheirava a canela.'],
  },
};

/** Um cômodo em que ninguém esteve naquela noite. */
export const NOBODY = {
  inside: [
    'A poeira do chão está inteira, sem uma pegada. Ninguém entrou aqui naquela noite.', 'Uma aranha teceu de um lado ao outro da porta. A teia tem mais de um dia. Ninguém passou.',
    'As velas estão com o pavio branco. Ninguém acendeu nada aqui naquela noite.', 'O jarro de água está cheio até a borda, como a criada o deixou ao anoitecer. Nem uma mão tocou em nada.',
    'Alguém deixou um fio de linha atravessado na fechadura, de propósito. Está intacto. Ninguém entrou.', 'O tapete foi escovado na véspera, e o pelo ainda está todo para o mesmo lado. Ninguém pisou nele.',
  ],
  outside: [
    'A lama está lisa como prato limpo. Ninguém andou por aqui naquela noite.', 'Folhas inteiras cobrem o caminho, e nenhuma foi pisada. Ninguém passou.',
    'Um pássaro fez ninho no trinco da cancela. Ninguém a abriu naquela noite.',
  ],
};

/** Quantas pessoas estiveram num cômodo. */
export const COMPANY: { inside: Record<number, string[]>; outside: Record<number, string[]> } = {
  inside: {
    1: ['Uma xícara usada. Uma só, e uma cadeira fora do lugar. Aqui esteve uma pessoa.', 'Um único prato com migalhas. Quem passou a noite aqui não teve companhia.', 'Uma manta, um travesseiro, uma vela gasta. Uma pessoa.', 'Uma partida de paciência deixada pela metade. Isso se joga sem ninguém.'],
    2: ['Duas xícaras, dois restos de chá. Aqui estiveram duas pessoas.', 'Duas cadeiras viradas uma para a outra, e duas pontas de vela. Duas pessoas, nem mais, nem menos.', 'Um tabuleiro com a partida no fim. Duas pessoas jogaram até tarde.', 'Uma manta dividida em dois lugares. Duas pessoas.'],
    3: ['Três copos usados e uma garrafa no fim. Aqui estiveram três pessoas.', 'Cartas dadas em três mãos, largadas na mesa. Três pessoas.', 'Três almofadas no chão, em roda. Três pessoas passaram a noite aqui.', 'Três xícaras lavadas às pressas, ainda molhadas. Três pessoas.'],
  },
  outside: {
    1: ['Um rastro de ida e outro de volta, do mesmo pé. Uma pessoa.', 'Um lugar seco debaixo da árvore, do tamanho de alguém. Uma pessoa esperou aqui.'],
    2: ['Duas trilhas lado a lado na lama, que param juntas e voltam juntas. Duas pessoas.', 'Dois lugares secos no banco molhado. Duas pessoas sentaram aqui durante a chuva.'],
    3: ['Três trilhas se cruzam na lama e saem juntas. Três pessoas.', 'Três lanternas penduradas no mesmo galho. Três pessoas ficaram aqui.'],
  },
};

/** Coisas que caem do bolso. O texto não diz de quem são: quem conversou com as pessoas reconhece. */
export const BELONGINGS: Record<string, string[]> = {
  helena: ['Uma página de manuscrito, com a mesma frase riscada três vezes.', 'Um lápis apontado dos dois lados, mordido no meio.', 'Uma lista de nomes. Um deles foi riscado e escrito de novo.', 'Um grampo de cabelo torto, usado para testar uma fechadura.', 'Uma caderneta com os horários em que cada porta foi trancada.'],
  bento: ['Um ás de copas sobressalente, dobrado num canto.', 'Uma ficha de aposta, gasta de tanto ser virada entre os dedos.', 'Um papel com três finais diferentes para a mesma piada.', 'Uma promissória rasgada ao meio, sem a metade da assinatura.', 'Uma gravata-borboleta azul, desfeita.'],
  marina: ['Um relógio de bolso, adiantado em sete minutos.', 'Uma chave pequena, amarrada ao pulso de alguém por uma fita que arrebentou.', 'Um garfo de sobremesa embrulhado num guardanapo, por via das dúvidas.', 'Um bilhete de trem usado, dobrado até virar um quadradinho.', 'Uma lista: "porta, janela, porta de novo, janela de novo".'],
  davi: ['Uma tabela de horários feita à régua, com uma linha em branco.', 'Um par de óculos de leitura, dobrado com cuidado.', 'Uma folha com setas entre oito iniciais. Uma das setas tem um ponto de interrogação.', 'Um horário de trens de uma linha desativada.', 'Uma conta de probabilidades no verso de um cardápio.'],
  cassia: ['Uma luva branca, impecável. Só uma.', 'Um lenço passado a ferro em quadrados perfeitos.', 'Um cartão de visita com o sobrenome raspado.', 'Um alfinete de prata, do tipo que se usa para prender o que não se diz.', 'Um convite recusado, com a recusa em uma única palavra.'],
  otto: ['Uma medalha de guerra, enrolada em jornal.', 'Um parafuso e uma chave de fenda pequena, de bolso.', 'Um botão de farda.', 'Um canivete gasto, com quatro iniciais riscadas no cabo.', 'Uma carta do front, aberta e fechada muitas vezes.'],
  rosa: ['Um saquinho de sal grosso, amarrado com linha vermelha.', 'Um ramo de arruda, já murcho.', 'Uma colher de pau pequena, queimada na ponta.', 'Uma receita de sopa com um aviso no fim: "não mexer para a esquerda".', 'Uma carta de baralho antigo: a Torre.'],
  tulio: ['Um pano de polir prata, dobrado em oito.', 'Uma relação de talheres, conferida duas vezes, com a mesma caligrafia dura.', 'Um botão dourado de libré.', 'Uma carta de demissão, sem data.', 'Um cartão com o horário das refeições, corrigido em cinco minutos.'],
  amalia: ['Uma partitura anotada até o compasso doze.', 'Uma pastilha para a garganta, embrulhada em papel de seda.', 'Um programa de teatro, com um nome cortado do elenco.', 'Um diapasão pequeno.', 'Uma echarpe vermelha, dessas de proteger o pescoço.'],
  inacio: ['Um rosário com uma conta a menos.', 'Uma estola roxa de confissão, dobrada bem pequena.', 'Um colarinho clerical, guardado no bolso por anos.', 'Um papel com um pecado escrito e nenhum nome.', 'Uma página de breviário, usada para marcar um livro de aventuras.'],
  vicente: ['Um pedaço de negativo. Contra a luz, uma nuca.', 'Uma lâmpada de flash, queimada.', 'A tampa de uma lente.', 'Um rolo de filme, com a data escrita e a hora em branco.', 'Um recorte de jornal com a legenda corrigida à mão.'],
  zilda: ['Uma ampola vazia, enrolada em algodão.', 'Uma ficha com quatro nomes e a palavra "insônia" ao lado de três.', 'Um termômetro no estojo.', 'Uma receita médica que ninguém consegue ler.', 'Uma tesoura curva, muito limpa.'],
  ...TRAIN_BELONGINGS,
};

/** O defeito das pistas plantadas. Cada um é um modo de estar bem demais no lugar. */
export const PLANTED_TELLS = [
  'Está bem à vista, no centro do cômodo, como se quisesse ser encontrado.', 'Há poeira em volta, mas não embaixo. Foi posto ali há pouco.',
  'Tudo ao redor está revirado. Só isto ficou no lugar, virado para a porta.', 'Choveu ali a noite inteira. Isto está seco.',
  'Ninguém perde uma coisa assim e a deixa tão arrumada.', 'A criada limpou aqui de manhã. De manhã, isto não estava aqui.',
  'Alguém pôs uma vela perto. Para que ninguém deixasse de ver.', 'É a única coisa neste lugar sem um grão de pó.',
];

export const CLOAKS = [
  'Um manto negro dobrado atrás dos caixotes, de quem jurou lealdade e mentiu. Junto dele:', 'Uma máscara de pano, ainda morna de respiração. Com ela, dois descuidos:',
  'Um baú com fundo falso. Quem o usa guardou ali a roupa da noite. Nela:', 'Atrás de um tijolo solto, um embrulho com o que se veste para não ser visto. Nele:',
];

export const TRAIN_PACTS: Array<(names: string) => string> = [
  (names) => `Uma lista de passageiros que não é a do chefe do trem. Três nomes sublinhados: ${names}. Ao lado de um só, a lápis: "este aceitou". A umidade apagou qual.`,
  (names) => `Três bilhetes com a mesma data e destinos em branco: ${names}. Um deles foi pago duas vezes. O canhoto não diz qual.`,
  (names) => `Uma folha com o lacre de Velhart: ${names}. Embaixo: "um dos três sabe o que há no envelope". Ele não diz quem.`,
];

export const PACTS: Array<(names: string) => string> = [
  (names) => `Um pacto sobre o túmulo central. Três nomes no papel: ${names}. Só um deles tem ao lado uma gota de sangue seco, mas a umidade apagou qual.`,
  (names) => `Três velas negras, e um nome riscado em cada uma: ${names}. Só uma foi acesa por vontade própria. As três derreteram juntas.`,
  (names) => `Uma lista de Velhart, escondida na mão de uma estátua: ${names}. Embaixo: "um dos três já me traiu". Ele não diz qual.`,
  (names) => `Um livro de contas dos mortos. Na última página, três assinaturas: ${names}. Uma é de quem jurou. Duas foram imitadas para esconder a primeira.`,
];
