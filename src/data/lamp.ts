import type { TraitKind } from './traits';

/** O que a pessoa largou no fim das pegadas. Só a luz rente ao chão chega até lá. */
export const STASHED: Record<TraitKind, Record<string, string[]>> = {
  hair: {
    escuro: ['As pegadas acabam diante de um vão no rodapé. Dentro, um capuz. No forro, fios de cabelo escuro.', 'Debaixo de uma tábua solta, uma máscara de pano. Preso ao elástico, um fio escuro.', 'Um pente, chutado para o canto mais escuro. Entre os dentes, cabelo escuro.'],
    castanho: ['As pegadas acabam diante de um vão no rodapé. Dentro, um capuz. No forro, fios de cabelo castanho.', 'Debaixo de uma tábua solta, uma máscara de pano. Preso ao elástico, um fio castanho.', 'Um pente, chutado para o canto mais escuro. Entre os dentes, cabelo castanho.'],
    grisalho: ['As pegadas acabam diante de um vão no rodapé. Dentro, um capuz. No forro, fios de cabelo grisalho.', 'Debaixo de uma tábua solta, uma máscara de pano. Preso ao elástico, um fio grisalho.', 'Um pente, chutado para o canto mais escuro. Entre os dentes, cabelo grisalho.'],
  },
  shoes: {
    botas: ['O rastro acaba onde alguém limpou os pés às pressas. No pano, o desenho de um solado grosso. Botas.', 'Aqui a pessoa parou e esperou. Com a luz deitada, a marca aparece inteira: uma bota.', 'Atrás do móvel, um calçador comprido e um torrão de barro com sulcos fundos. De bota.'],
    sapatos: ['O rastro acaba onde alguém limpou os pés às pressas. No pano, uma sola lisa e estreita. Sapatos.', 'Aqui a pessoa parou e esperou. Com a luz deitada, a marca aparece inteira: um sapato, de sola lisa.', 'Atrás do móvel, um cadarço fino, partido. É de sapato, não de bota.'],
  },
  hand: {
    destra: ['No fim do rastro, a parede guardou uma palma suada. Só a luz de lado mostra: é uma mão direita.', 'Um fósforo riscado, da esquerda para a direita, e a marca do polegar. Mão direita.', 'Alguém se apoiou no batente para respirar. Cinco dedos, da mão direita.'],
    canhota: ['No fim do rastro, a parede guardou uma palma suada. Só a luz de lado mostra: é uma mão esquerda.', 'Um fósforo riscado, da direita para a esquerda, e a marca do polegar. Mão esquerda.', 'Alguém se apoiou no batente para respirar. Cinco dedos, da mão esquerda.'],
  },
  scent: {
    tabaco: ['Atrás de um quadro torto, um lenço enfiado às pressas. Cheira a tabaco.', 'No fim do rastro, um par de luvas num vaso. Por dentro, cheiro de tabaco.', 'Uma capa dobrada no fundo do vão. Ainda cheira a tabaco.'],
    lavanda: ['Atrás de um quadro torto, um lenço enfiado às pressas. Cheira a lavanda.', 'No fim do rastro, um par de luvas num vaso. Por dentro, cheiro de lavanda.', 'Uma capa dobrada no fundo do vão. Ainda cheira a lavanda.'],
    canela: ['Atrás de um quadro torto, um lenço enfiado às pressas. Cheira a canela.', 'No fim do rastro, um par de luvas num vaso. Por dentro, cheiro de canela.', 'Uma capa dobrada no fundo do vão. Ainda cheira a canela.'],
  },
};

/** Quantas pessoas a poeira guardou, vista de lado. */
export const DUST: Record<number, string[]> = {
  0: ['Com a luz deitada, a poeira aparece inteira, sem uma marca. Ninguém entrou aqui naquela noite.', 'O feixe corre pelo chão e não encontra nada: nem pé, nem cadeira arrastada. Ninguém esteve aqui.', 'Há um véu de pó sobre o assento das cadeiras. Ninguém se sentou aqui naquela noite.'],
  1: ['De lado, a luz mostra um único par de pegadas, que entra e se senta. Uma pessoa.', 'Uma cadeira só tem o pó desfeito. Aqui esteve uma pessoa.', 'No pó da mesa, dois cotovelos. Uma pessoa passou a noite aqui.'],
  2: ['A luz deitada separa dois pares de pegadas, lado a lado. Duas pessoas.', 'Dois assentos sem pó, um de frente para o outro. Duas pessoas.', 'Na poeira da mesa, a marca de quatro cotovelos. Duas pessoas.'],
  3: ['As pegadas se cruzam, e a luz as conta: três pares. Três pessoas.', 'Três assentos sem pó, em roda. Três pessoas passaram a noite aqui.', 'No pó, três copos deixaram o seu círculo. Três pessoas.'],
};

export const LAMP_LESSON = 'A luz rente ao chão mostra o que a vela esconde. Passe a lanterna também nos cômodos onde as pessoas dizem ter estado.';
