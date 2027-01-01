import { TRAIN_IN, TRAIN_SHORT } from './train/place';

/** Cômodos onde os hóspedes passam a noite, com a preposição certa. */
const ROOM_IN: Record<string, string> = {
  foyer: 'no Foyer', library: 'na Biblioteca', office: 'no Escritório', hall: 'no Salão Principal',
  corridor: 'no Corredor dos Quartos', kitchen: 'na Cozinha', cellar: 'na Adega', greenhouse: 'na Estufa',
  council: 'na Mesa do Conselho', garden: 'no Jardim', chapel: 'na Capela', master: 'no Quarto do Anfitrião',
  basement: 'no Porão', crypt: 'na Cripta', gallery: 'na Galeria', observatory: 'no Observatório',
  billiard: 'no Salão de Jogos', theater: 'no Teatro', lake: 'no Lago', stable: 'no Estábulo', cemetery: 'no Cemitério',
  boathouse: 'na Casa de Barcos', laundry: 'na Lavanderia', infirmary: 'na Enfermaria', servants: 'na Ala dos Criados',
  ...TRAIN_IN,
};

const ROOM_SHORT: Record<string, string> = {
  foyer: 'Foyer', library: 'Biblioteca', office: 'Escritório', hall: 'Salão', corridor: 'Corredor',
  kitchen: 'Cozinha', cellar: 'Adega', greenhouse: 'Estufa', council: 'Conselho', garden: 'Jardim',
  chapel: 'Capela', master: 'Qto. Anfitrião', basement: 'Porão', crypt: 'Cripta',
  gallery: 'Galeria', observatory: 'Observatório', billiard: 'Jogos', theater: 'Teatro', lake: 'Lago', stable: 'Estábulo',
  cemetery: 'Cemitério', boathouse: 'Barcos', laundry: 'Lavanderia', infirmary: 'Enfermaria', servants: 'Criados',
  ...TRAIN_SHORT,
};

export const NIGHT_ROOMS = ['library', 'hall', 'corridor', 'kitchen', 'garden', 'cellar', 'greenhouse', 'chapel', 'master',
  'gallery', 'observatory', 'billiard', 'theater', 'lake', 'boathouse', 'laundry', 'infirmary', 'servants', 'cemetery'];

export function inRoom(id: string): string {
  return ROOM_IN[id] ?? id;
}

/** "até a Biblioteca", para onde um caminho leva. */
export function toRoom(id: string): string {
  return inRoom(id).replace(/^na /, 'até a ').replace(/^no /, 'até o ');
}

export function roomShort(id: string): string {
  return ROOM_SHORT[id] ?? id;
}
