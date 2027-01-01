/** Uma cama para cada hóspede da mansão: quatro no Corredor, quatro na Ala dos Criados. */
export const HOUSE_LAYOUT_BEDS = [
  ...[28, 78, 210, 260].map((x) => ({ room: 'corridor', x, y: 196 })), ...[66, 108, 218, 262].map((x) => ({ room: 'servants', x, y: 188 })),
];
