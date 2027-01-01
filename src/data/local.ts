import { onTrain } from './venue';

/**
 * As falas gerais foram escritas para a mansão. No trem, as mesmas frases
 * trocam de palavras na hora de aparecer. Ordem importa: do mais longo ao mais curto.
 */
const SWAPS: Array<[RegExp, string]> = [
  [/A estrada reabriu/g, 'O trem chegou'], [/a estrada abria/g, 'o trem parava'],
  [/Ontem à noite o cofre do anfitrião foi arrombado, no Escritório/g, 'Ontem à noite abriram o cofre do Vagão-Correio'],
  [/\ba mansão( agora)? é sua/g, 'o trem$1 é seu'], [/\bA mansão( agora)? é sua/g, 'O trem$1 é seu'], [/A mansão caiu/g, 'O trem é deles'],
  [/(a casa inteira|a casa) ficou( um pouco)? mais fria/gi, 'O trem ficou$2 mais frio'],
  [/meio do salão/g, 'meio do vagão'], [/no andar de cima/g, 'dois vagões atrás'],
  [/na escada\b/gi, 'no corredor'], [/da escada\b/g, 'do corredor'], [/a escada\b/g, 'o corredor'],
  [/O cão do caseiro/g, 'O cachorro do foguista'], [/As abelhas da estufa seguem lavanda por toda parte\. Nesta noite não seguiram ninguém\./g, 'O gato da cozinha segue lavanda por toda parte. Nesta noite não seguiu ninguém.'],
  [/no pacto da Cripta/g, 'no papel do Vagão Lacrado'], [/o patamar/g, 'o corredor'],
  [/desta casa\b/g, 'deste trem'], [/nesta casa\b/g, 'neste trem'], [/esta casa\b/g, 'este trem'], [/numa casa destas/g, 'num trem destes'], [/uma casa como esta/g, 'um trem como este'],
  [/a casa inteira/g, 'o trem inteiro'], [/A casa inteira/g, 'O trem inteiro'], [/da casa inteira/g, 'do trem inteiro'],
  [/Tomado pela casa/g, 'Tomado pelo trem'], [/Tomada pela casa/g, 'Tomada pelo trem'],
  [/\b(d|n|pel)a (mansão|propriedade|casa)\b/g, '$1o trem'], [/\b(D|N|Pel)a (mansão|propriedade|casa)\b/g, '$1o trem'],
  [/\bà (mansão|casa)\b/g, 'ao trem'], [/\ba (mansão|casa)\b/g, 'o trem'], [/\bA (mansão|casa)\b/g, 'O trem'],
  [/\b(a|A) lareira\b/g, '$1 fornalha'], [/\bna lareira\b/g, 'na fornalha'],
  [/\bcômodos\b/g, 'vagões'], [/\bcômodo\b/g, 'vagão'],
  [/\bhóspedes\b/g, 'passageiros'], [/\bhóspede\b/g, 'passageiro'], [/\bHóspedes\b/g, 'Passageiros'],
  [/\b(C|c)onvidados\b/g, 'passageiros'], [/relógio do saguão/g, 'relógio do restaurante'], [/o relógio de pé/gi, 'O relógio do chefe'],
  [/A cozinha mandou/g, 'A cozinha mandou'], [/o chão da casa/g, 'o chão do trem'], [/Chuva e casa/g, 'Chuva e casa'],
];

export function local(text: string): string {
  if (!onTrain() || !text) return text;
  return SWAPS.reduce((out, [from, to]) => out.replace(from, to), text);
}
