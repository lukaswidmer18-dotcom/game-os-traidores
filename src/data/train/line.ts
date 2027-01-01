export { lineOf, TABLE_CAR } from './place';

/** Dito junto do álibi: ninguém, um, vários. {n} é o número, {lado} a direção. */
export const PASSING: [string[], string[], string[]] = [
  ['Depois de mim, ninguém passou {lado}.', 'Fiquei de olho na porta. Ninguém seguiu {lado}.', 'E ninguém passou por ali {lado}, a noite toda.'],
  ['Depois do jantar, uma pessoa passou por mim {lado}.', 'Alguém passou {lado}. Uma pessoa só. Não vi o rosto.', 'Ouvi a porta uma vez. Uma pessoa, {lado}.'],
  ['Depois do jantar, contei quem passou {lado}. {n} pessoas.', 'A porta abriu e fechou. {n} pessoas passaram {lado}. Não olhei os rostos.', '{n} pessoas seguiram {lado} depois de mim. Disso tenho certeza.'],
];

/** As paradas de água, uma por dia. Não há ninguém na plataforma. */
export const STATIONS = ['Santa Inês', 'Pedra Alta', 'Vau do Norte', 'Três Pontes', 'Serra Fria'];

export const STATION_TEXT = {
  loose: [
    'O trem para em {estacao} para beber água. Três minutos. A plataforma está vazia, mas alguém desce com um embrulho debaixo do casaco: uma prova que você ainda não achou. Há duas portas abertas, a da frente e a da cauda. Só dá para vigiar uma.',
    'Apito. {estacao}, três minutos. Ninguém na plataforma. Dentro do trem, alguém está com pressa de se livrar de um rastro que você não viu. Pode sair pela frente ou pela cauda. Você não consegue estar nas duas.',
  ],
  calm: ['O trem para em {estacao} para beber água. Três minutos. A plataforma está vazia, e ninguém desce. O telégrafo da estação estala sozinho.', 'Apito. {estacao}, três minutos. Chuva, um banco, uma lâmpada. Ninguém sai do trem. Lá dentro, o telégrafo ainda funciona.'],
  hint: 'Pense em que metade do trem você procurou menos.',
  caught: 'Você chega à porta {lado} no mesmo instante que um vulto. O embrulho cai no estribo, e o vulto some no vapor. {pista}',
  missed: 'Você espera à porta {lado}. Ninguém. Do outro lado do trem, uma coisa pequena cai entre os trilhos. O apito soa.',
  wire: 'Você pergunta por {nome}. O aparelho responde antes de você terminar: "{dica}" Não há assinatura.',
  wireLost: 'Quando o trem parte, alguma coisa ficou para trás na plataforma. Tarde demais.',
  legs: 'Você anda até o fim da plataforma e volta. Quem estava na janela acena. É o primeiro aceno em dois dias.',
};
