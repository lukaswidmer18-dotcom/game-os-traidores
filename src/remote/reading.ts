import { Line, plain } from './protocol';

/** Uma peça da tela, já sem o Phaser: texto, ou algo que se toca. */
export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  size?: number;
  title?: boolean;
  color?: string;
  hit?: { id: number; name?: string; more?: string; off?: boolean; slider?: { name: string; v: number } };
}

const inside = (t: Spot, h: Spot) => {
  const [x, y] = [t.x + t.w / 2, t.y + t.h / 2];
  return x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h;
};
const byPlace = (a: Spot, b: Spot) => (Math.abs(a.y - b.y) > 9 ? a.y - b.y : a.x - b.x);

/**
 * Transforma a tela em uma lista para o celular: primeiro o que se lê, depois o
 * que se escolhe. O texto dentro de um botão é o nome dele. Nada sai duas vezes.
 */
export function listOf(spots: Spot[], table = false): Line[] {
  const hits = spots.filter((s) => s.hit);
  const inner = new Map<Spot, Spot[]>();
  const loose: Spot[] = [];
  for (const spot of spots) {
    if (!spot.text?.trim()) continue;
    if (spot.hit) continue;
    const own = hits.filter((h) => h.text === undefined && inside(spot, h)).sort((a, b) => a.w * a.h - b.w * b.h)[0];
    if (own) inner.set(own, [...(inner.get(own) ?? []), spot]);
    else loose.push(spot);
  }
  const buttons: Line[] = [];
  const said = new Set<string>();
  for (const spot of [...hits].sort(byPlace)) {
    const { id, name, more, off, slider } = spot.hit!;
    if (slider) {
      buttons.push({ k: 'r', t: slider.name, id, v: slider.v });
      said.add(slider.name);
      continue;
    }
    const texts = (spot.text !== undefined ? [spot] : (inner.get(spot) ?? []).sort(byPlace)).map((t) => plain(t.text!)).filter(Boolean);
    texts.forEach((t) => said.add(t));
    const t = name ?? texts[0];
    if (!t) continue;
    const s = name !== undefined ? more : texts.slice(1).join(' ');
    const color = (spot.text !== undefined ? spot : inner.get(spot)?.[0])?.color;
    const tone = color === '#ffb3a8' ? 'red' : color === '#f0cd84' ? 'gold' : undefined;
    buttons.push({ k: 'b', t, id, ...(s ? { s } : {}), ...(tone ? { tone } : {}), ...(off ? { off } : {}) });
    said.add(t);
  }
  const extra = buttons.map((b) => ('s' in b ? b.s ?? '' : '')).join('\n');
  const words: Line[] = [];
  const rows: Spot[][] = [];
  for (const spot of loose.sort(byPlace)) {
    const last = rows[rows.length - 1];
    if (table && last && Math.abs(last[0].y - spot.y) < 9) last.push(spot);
    else rows.push([spot]);
  }
  for (const row of rows) {
    // "[E] ou toque: continuar" só serve a quem tem teclado
    const t = row.filter((s) => !/^\[E\] ou toque|^Espaço ou toque|^Esc: /.test(s.text!)).map((s) => plain(s.text!)).filter((x) => x && !said.has(x) && !extra.includes(x) && (table || /\p{L}/u.test(x))).join(', ');
    if (t && !words.some((w) => w.t === t)) words.push({ k: row[0].title && row.length === 1 ? 'h' : 'p', t });
  }
  return [...words, ...buttons];
}
