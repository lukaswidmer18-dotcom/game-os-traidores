/** Cômodos onde os hóspedes passam a noite, com a preposição certa. */
const ROOM_IN: Record<string, string> = {
  foyer: 'no Foyer', library: 'na Biblioteca', office: 'no Escritório', hall: 'no Salão Principal',
  corridor: 'no Corredor dos Quartos', kitchen: 'na Cozinha', cellar: 'na Adega', greenhouse: 'na Estufa',
  council: 'na Mesa do Conselho', garden: 'no Jardim', chapel: 'na Capela', master: 'no Quarto do Anfitrião',
  basement: 'no Porão', crypt: 'na Cripta',
};

const ROOM_SHORT: Record<string, string> = {
  foyer: 'Foyer', library: 'Biblioteca', office: 'Escritório', hall: 'Salão', corridor: 'Corredor',
  kitchen: 'Cozinha', cellar: 'Adega', greenhouse: 'Estufa', council: 'Conselho', garden: 'Jardim',
  chapel: 'Capela', master: 'Qto. Anfitrião', basement: 'Porão', crypt: 'Cripta',
};

export const NIGHT_ROOMS = ['library', 'hall', 'corridor', 'kitchen', 'garden', 'cellar', 'greenhouse', 'chapel', 'master'];

export function inRoom(id: string): string {
  return ROOM_IN[id] ?? id;
}

export function roomShort(id: string): string {
  return ROOM_SHORT[id] ?? id;
}
