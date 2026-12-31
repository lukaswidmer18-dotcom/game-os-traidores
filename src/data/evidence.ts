import type { TraitKind } from './traits';

/** O que há para examinar de perto na cena do crime. O texto descreve; quem conclui é o jogador. */
export const OBSERVATIONS: Record<TraitKind, { title: string; question: string; signs: Record<string, string[]> }> = {
  hair: {
    title: 'Um fio preso num prego', question: 'De que cor é este cabelo?',
    signs: {
      escuro: ['O fio some contra o veludo preto e só aparece quando você põe o papel por trás.', 'Contra o vidro da janela, o fio se confunde com a noite lá fora.', 'Sobre a página de um livro, o fio parece um risco de tinta.', 'Você precisou do dedo para achá-lo na sombra. Contra a pele, ele salta.', 'Na lente, o fio não deixa passar luz nenhuma.'],
      castanho: ['Contra a chama da vela, o fio fica da cor de chá forte.', 'Você quase o deixa passar por uma farpa da madeira.', 'Na lente, o fio tem a cor da casca de uma noz.', 'Sobre a mesa de carvalho, ele quase desaparece.', 'Ao lado de uma folha seca do jardim, a cor é a mesma.'],
      grisalho: ['Você achou que fosse teia de aranha. Era cabelo.', 'O fio brilha contra a vela como linha de pesca.', 'Na lente, o fio é quase transparente na raiz.', 'Parece um fiapo da toalha de linho. Não é da toalha.', 'Sobre o veludo preto, ele reluz sem ajuda.'],
    },
  },
  shoes: {
    title: 'Marcas no chão', question: 'O que esta pessoa calçava?',
    signs: {
      botas: ['A lama secou em quadrados fundos, com o desenho de um solado grosso.', 'O tapete afundou sob um calcanhar largo e não voltou ao lugar.', 'Há um prego torto no assoalho. Foi preciso muito peso, e uma sola dura, para entortá-lo.', 'As marcas têm riscos cruzados, como pneu de carroça.', 'Uma pedrinha ficou presa e saiu aqui: só um solado fundo carrega isso.'],
      sapatos: ['Só há meia marca: uma sola lisa e fina, quase sem peso.', 'O salto deixou um ponto pequeno na cera do assoalho.', 'A cera está riscada em linhas finas, como se alguém tivesse patinado.', 'Não há lama nenhuma, só o brilho de graxa preta num canto.', 'A ponta que tocou o rodapé é fina, quase em bico.'],
    },
  },
  hand: {
    title: 'Um bilhete e uma xícara', question: 'Com que mão esta pessoa escreve?',
    signs: {
      destra: ['A xícara foi largada com a asa para a direita. No bilhete, a tinta está limpa.', 'As linhas do bilhete não têm um borrão: a mão nunca passou por cima do que tinha escrito.', 'O tinteiro ficou à direita da folha, com a pena apoiada para fora.', 'O abridor de cartas cortou o envelope da esquerda para a direita.', 'A cera do lacre escorreu para a esquerda, para longe da mão que segurava a vela.'],
      canhota: ['A tinta está borrada em todas as linhas: a mão passou por cima do que acabava de escrever.', 'A xícara foi largada com a asa para a esquerda. No bilhete, a tinta fresca foi arrastada.', 'O tinteiro ficou à esquerda da folha, com a pena apoiada para fora.', 'O abridor de cartas cortou o envelope da direita para a esquerda.', 'A cera do lacre escorreu para a direita, para longe da mão que segurava a vela.'],
    },
  },
  scent: {
    title: 'Algo no ar', question: 'Que cheiro ficou aqui?',
    signs: {
      tabaco: ['Há cinza fina no parapeito, e ninguém acendeu a lareira.', 'O ar arranha a garganta, como numa sala de jogos depois da meia-noite.', 'Há um furo redondo na toalha, de borda queimada.', 'Um fiapo marrom, enrolado, ficou entre as tábuas.', 'O teto tem uma mancha amarelada bem em cima da cadeira.'],
      lavanda: ['O lugar cheira a gaveta de lençóis bem passados.', 'Há um raminho roxo, seco, esmagado junto ao rodapé.', 'Cheira ao armário de uma avó cuidadosa.', 'Um saquinho de pano, costurado à mão, com flores secas dentro.', 'O ar está limpo demais, como depois de um banho.'],
      canela: ['Por um segundo, você pensou em torta saindo do forno.', 'Há um pó avermelhado no tapete. Não é ferrugem: é doce.', 'O cheiro é de vinho quente em noite de festa.', 'Uma lasca enrolada, da cor de tijolo, quebrou sob a sua unha.', 'A língua lembra antes do nariz: arroz-doce.'],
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
  'uma vela gasta até o fim, embrulhada num lenço', 'uma planta da mansão com um cômodo riscado a lápis', 'uma camisa molhada, enrolada para não pingar', 'um relógio parado, com o vidro quebrado de propósito', 'uma passagem de trem só de ida, comprada ontem', 'um lenço com uma mancha que alguém tentou lavar', 'uma carta que começa com "se você ler isto" e não continua', 'um pedaço de corda, cortado há pouco',
];
export const DIARY = [
  'Na última página, com pressa: "Vi {nome} {onde}. Amanhã eu conto."', 'Um bilhete que não chegou a ser entregue: "{nome} estava {onde}. Ninguém mais sabe."',
  'No verso de uma foto: "{nome}, {onde}, naquela noite. Se eu sumir, comecem por aí."', 'Uma folha arrancada: "Perguntei a {nome} sobre a noite. Mentiu. Eu vi que estava {onde}."',
];
