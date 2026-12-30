/**
 * Lembra o que já foi ouvido neste navegador e prefere o que ainda não foi.
 * Nenhuma frase volta antes de as outras do mesmo grupo terem tido a vez.
 * Só escolhe palavras: nunca usa o sorteio do caso, que continua o mesmo.
 */
const KEY = 'traidores.falas';
let state: { salt: number; heard: Record<string, number[]> } | null = null;

function load(): NonNullable<typeof state> {
  if (state) return state;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    if (saved && typeof saved.salt === 'number' && saved.heard) return (state = saved);
    state = { salt: Math.floor(Math.random() * 9973), heard: {} };
  } catch {
    state = { salt: 0, heard: {} };
  }
  return state;
}

export function fresh(group: string, options: string[]): string {
  const { salt, heard } = load();
  const counts = options.map((_, i) => heard[group]?.[i] ?? 0);
  const start = [...group].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, salt) % options.length;
  let best = start;
  for (let k = 1; k < options.length; k++) {
    const i = (start + k) % options.length;
    if (counts[i] < counts[best]) best = i;
  }
  counts[best]++;
  heard[group] = counts;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Vale só para esta sessão
  }
  return options[best];
}

/** Troca as lacunas e põe maiúscula em começo de frase. */
export function fill(text: string, parts: Record<string, string>): string {
  const filled = text.replace(/\{(\w+)\}/g, (all, key: string) => parts[key] ?? all);
  return filled.replace(/(^|[.!?]\s+)("?)(\p{Ll})/gu, (_, before: string, quote: string, letter: string) => before + quote + letter.toUpperCase());
}
