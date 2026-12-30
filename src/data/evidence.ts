import type { TraitKind } from './traits';

/** O que há para examinar de perto na cena do crime. O texto descreve; quem conclui é o jogador. */
export const OBSERVATIONS: Record<TraitKind, { title: string; question: string; signs: Record<string, string[]> }> = {
  hair: {
    title: 'Um fio preso num prego', question: 'De que cor é este cabelo?',
    signs: {
      escuro: ['O fio some contra o veludo preto e só aparece quando você põe o papel por trás.', 'Contra o vidro da janela, o fio se confunde com a noite lá fora.'],
      castanho: ['Contra a chama da vela, o fio fica da cor de chá forte.', 'Você quase o deixa passar por uma farpa da madeira.'],
      grisalho: ['Você achou que fosse teia de aranha. Era cabelo.', 'O fio brilha contra a vela como linha de pesca.'],
    },
  },
  shoes: {
    title: 'Marcas no chão', question: 'O que esta pessoa calçava?',
    signs: {
      botas: ['A lama secou em quadrados fundos, com o desenho de um solado grosso.', 'O tapete afundou sob um calcanhar largo e não voltou ao lugar.'],
      sapatos: ['Só há meia marca: uma sola lisa e fina, quase sem peso.', 'O salto deixou um ponto pequeno na cera do assoalho.'],
    },
  },
  hand: {
    title: 'Um bilhete e uma xícara', question: 'Com que mão esta pessoa escreve?',
    signs: {
      destra: ['A xícara foi largada com a asa para a direita. No bilhete, a tinta está limpa.', 'As linhas do bilhete não têm um borrão: a mão nunca passou por cima do que tinha escrito.'],
      canhota: ['A tinta está borrada em todas as linhas: a mão passou por cima do que acabava de escrever.', 'A xícara foi largada com a asa para a esquerda. No bilhete, a tinta fresca foi arrastada.'],
    },
  },
  scent: {
    title: 'Algo no ar', question: 'Que cheiro ficou aqui?',
    signs: {
      tabaco: ['Há cinza fina no parapeito, e ninguém acendeu a lareira.', 'O ar arranha a garganta, como numa sala de jogos depois da meia-noite.'],
      lavanda: ['O lugar cheira a gaveta de lençóis bem passados.', 'Há um raminho roxo, seco, esmagado junto ao rodapé.'],
      canela: ['Por um segundo, você pensou em torta saindo do forno.', 'Há um pó avermelhado no tapete. Não é ferrugem: é doce.'],
    },
  },
};

/** O que cada um traz na mala quando não há nada a esconder. */
export const KEEPSAKES: Record<string, string> = {
  helena: 'Manuscritos com a mesma frase riscada em todas as páginas.', bento: 'Um baralho com cinco ases e um bilhete: "Desta vez, não."',
  marina: 'Três relógios de bolso, todos adiantados.', davi: 'Um caderno de horários de trem de um país que não existe mais.',
  cassia: 'Luvas brancas, doze pares, contados.', otto: 'Uma medalha enrolada em jornal, como quem embrulha louça quebrada.',
  rosa: 'Sal grosso, arruda e a foto de uma cozinha cheia de gente.', tulio: 'O uniforme de reserva e uma carta de demissão sem data.',
  amalia: 'Partituras anotadas até o compasso doze. Depois, nada.', inacio: 'Um colarinho clerical e um livro de xadrez.',
  vicente: 'Negativos de rostos de costas.', zilda: 'Uma ficha médica com o próprio nome, preenchida à mão.',
};

/** Coisas que quem mentiu sobre a noite esconde no fundo da mala. Culpa e vergonha têm a mesma aparência. */
export const HIDDEN = [
  'uma chave que não é de nenhum quarto de hóspedes', 'um par de luvas ainda úmidas de chuva', 'um bilhete rasgado: "não conte a ninguém onde eu estava"',
  'uma vela gasta até o fim, embrulhada num lenço', 'uma planta da mansão com um cômodo riscado a lápis',
];
export const DIARY = 'Na última página, com pressa: "Vi {nome} {onde}. Amanhã eu conto."';
