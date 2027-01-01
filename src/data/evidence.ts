import type { TraitKind } from './traits';
import { TRAIN_KEEPSAKES } from './train/cast';

/**
 * O que há para examinar de perto na cena do crime. O texto diz o que é, sem
 * charada: a escolha é o que olhar, e o raciocínio, quem combina.
 */
export const OBSERVATIONS: Record<TraitKind, { title: string; teaches: string; signs: Record<string, string[]> }> = {
  hair: {
    title: 'Um fio preso num prego', teaches: 'Mostra a cor do cabelo',
    signs: {
      escuro: ['Um fio de cabelo escuro, enrolado na cabeça do prego. Arrancado há pouco: ainda tem a raiz.', 'Alguém passou rente à parede e deixou um fio escuro. Está na altura da cabeça.', 'Um fio comprido, escuro, esticado entre o prego e a madeira.'],
      castanho: ['Um fio de cabelo castanho, enrolado na cabeça do prego. Arrancado há pouco: ainda tem a raiz.', 'Alguém passou rente à parede e deixou um fio castanho. Está na altura da cabeça.', 'Um fio castanho, esticado entre o prego e a madeira.'],
      grisalho: ['Um fio de cabelo grisalho, enrolado na cabeça do prego. Arrancado há pouco: ainda tem a raiz.', 'Alguém passou rente à parede e deixou um fio grisalho. Está na altura da cabeça.', 'Um fio grisalho, esticado entre o prego e a madeira.'],
    },
  },
  shoes: {
    title: 'Marcas no chão', teaches: 'Mostra o que a pessoa calçava',
    signs: {
      botas: ['Uma pegada inteira, de solado grosso e sulcos fundos. É de bota.', 'Lama seca em quadradinhos, caída dos sulcos de uma bota.', 'No meio do tapete, o salto largo de uma bota afundou o pelo.'],
      sapatos: ['Uma pegada inteira, estreita e sem sulcos. É de sapato.', 'Um risco de graxa preta no rodapé: a ponta de um sapato bateu ali.', 'Uma sola lisa, de sapato, escorregou na cera e deixou o risco.'],
    },
  },
  hand: {
    title: 'A marca de uma mão', teaches: 'Mostra qual mão a pessoa usa',
    signs: {
      destra: ['Alguém se apoiou na parede para se levantar. A palma marcada é a da mão direita.', 'O castiçal foi agarrado com força. Os dedos na cera são os de uma mão direita.', 'Uma mão suja limpou-se na cortina, com o polegar para a esquerda. É a direita.'],
      canhota: ['Alguém se apoiou na parede para se levantar. A palma marcada é a da mão esquerda.', 'O castiçal foi agarrado com força. Os dedos na cera são os de uma mão esquerda.', 'Uma mão suja limpou-se na cortina, com o polegar para a direita. É a esquerda.'],
    },
  },
  scent: {
    title: 'Um pano caído', teaches: 'Mostra o cheiro que a pessoa carrega',
    signs: {
      tabaco: ['Um pano usado para limpar as mãos. Cheira forte a tabaco.', 'Um lenço sem iniciais, com fiapos de fumo na dobra. Cheira a tabaco.', 'O pano que abafou o barulho. Quem o trazia no bolso cheirava a tabaco.'],
      lavanda: ['Um pano usado para limpar as mãos. Cheira a lavanda.', 'Um lenço sem iniciais, com um raminho roxo na dobra. Cheira a lavanda.', 'O pano que abafou o barulho. Quem o trazia no bolso cheirava a lavanda.'],
      canela: ['Um pano usado para limpar as mãos. Cheira a canela.', 'Um lenço sem iniciais, com pó avermelhado na dobra. Cheira a canela.', 'O pano que abafou o barulho. Quem o trazia no bolso cheirava a canela.'],
    },
  },
};

/** Ao ar livre não há parede, cortina nem tapete. */
export const OPEN_SIGNS: Partial<Record<TraitKind, Record<string, string[]>>> = {
  hair: { escuro: ['Um fio de cabelo escuro, preso no prego de um mourão. Está na altura da cabeça.'], castanho: ['Um fio de cabelo castanho, preso no prego de um mourão. Está na altura da cabeça.'], grisalho: ['Um fio de cabelo grisalho, preso no prego de um mourão. Está na altura da cabeça.'] },
  shoes: { botas: ['Uma pegada inteira na lama, de solado grosso e sulcos fundos. É de bota.'], sapatos: ['Uma pegada inteira na lama, estreita e sem sulcos. É de sapato.'] },
  hand: { destra: ['Alguém se apoiou no mourão com a mão suja. A palma marcada é a da mão direita.'], canhota: ['Alguém se apoiou no mourão com a mão suja. A palma marcada é a da mão esquerda.'] },
};

/** O que cada um traz na mala quando não há nada a esconder. */
export const KEEPSAKES: Record<string, string> = {
  helena: 'Manuscritos com a mesma frase riscada em todas as páginas.', bento: 'Um baralho com cinco ases e um bilhete: "Desta vez, não."',
  marina: 'Três relógios de bolso, todos adiantados.', davi: 'Um caderno de horários de trem de um país que não existe mais.',
  cassia: 'Luvas brancas, doze pares, contados.', otto: 'Uma medalha enrolada em jornal, como quem embrulha louça quebrada.',
  rosa: 'Sal grosso, arruda e a foto de uma cozinha cheia de gente.', tulio: 'O uniforme de reserva e uma carta de demissão sem data.',
  amalia: 'Partituras anotadas até o compasso doze. Depois, nada.', inacio: 'Um colarinho clerical e um livro de xadrez.',
  vicente: 'Negativos de rostos de costas.', zilda: 'Uma ficha médica com o próprio nome, preenchida à mão.',
  ...TRAIN_KEEPSAKES,
};

/** Coisas que quem mentiu sobre a noite esconde no fundo da mala. Culpa e vergonha têm a mesma aparência. */
export const HIDDEN = [
  'uma chave que não é de nenhum quarto de hóspedes', 'um par de luvas ainda úmidas de chuva', 'um bilhete rasgado: "não conte a ninguém onde eu estava"',
  'uma vela gasta até o fim, embrulhada num lenço', 'uma planta da mansão com um cômodo riscado a lápis', 'uma camisa molhada, enrolada para não pingar', 'um relógio parado, com o vidro quebrado de propósito', 'uma passagem de trem só de ida, comprada ontem', 'um lenço com uma mancha que alguém tentou lavar', 'uma carta que começa com "se você ler isto" e não continua', 'um pedaço de corda, cortado há pouco',
];
export const DIARY = [
  'Na última página, com pressa: "Vi {nome} {onde}. Amanhã eu conto."', 'Um bilhete que não chegou a ser entregue: "{nome} estava {onde}. Ninguém mais sabe."',
  'No verso de uma foto: "{nome}, {onde}, naquela noite. Se eu sumir, comecem por aí."', 'Uma folha arrancada: "Perguntei a {nome} sobre a noite. Mentiu. Eu vi que estava {onde}."',
];
