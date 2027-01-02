/** O que a tela da TV tem agora, em ordem de leitura. */
export type Line =
  | { k: 'h' | 'p'; t: string }
  | { k: 'b'; t: string; s?: string; id: number; tone?: 'gold' | 'red'; off?: boolean }
  | { k: 'r'; t: string; id: number; v: number };

/** Andando: o que o botão Agir faz agora, onde se está e o que procurar. */
export interface WalkView {
  act: string;
  room: string;
  goal: string;
  lamp: boolean;
  council: boolean;
  day: boolean;
}

/** panel: há algo para ler e escolher. film: cena que avança. wait: troca de tela. */
export interface View {
  mode: 'walk' | 'panel' | 'film' | 'wait';
  walk?: WalkView;
  lines: Line[];
  /** Sem um toque na própria TV, o navegador dela não deixa o som começar. */
  sound: boolean;
  /** Quadros por segundo, e a nitidez escolhida na TV. Fora dela, nulo. */
  fps: number;
  image: Image | null;
}

export const IMAGES = ['leve', 'media', 'nitida'] as const;
export type Image = (typeof IMAGES)[number];

export type Message =
  | { t: 'oi' }
  | { t: 'view'; view: View }
  | { t: 'stick'; x: number; y: number }
  | { t: 'key'; key: KeyName }
  | { t: 'tap'; id: number }
  | { t: 'slide'; id: number; v: number }
  | { t: 'image'; image: Image }
  | { t: 'sdp'; sdp: RTCSessionDescriptionInit }
  | { t: 'ice'; ice: RTCIceCandidateInit };

/** Só estas teclas atravessam. */
export const KEYS = {
  E: ['e', 69], SPACE: [' ', 32], ESC: ['Escape', 27], TAB: ['Tab', 9], J: ['j', 74], Q: ['q', 81], L: ['l', 76],
} as const;
export type KeyName = keyof typeof KEYS;

/** Sem letras que se confundem. Seis dão quase um bilhão de salas. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newCode(random: () => number = Math.random): string {
  return Array.from({ length: 6 }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join('');
}

export function cleanCode(text: string): string | null {
  const code = text.trim().toUpperCase();
  return /^[A-HJ-NP-Z2-9]{6}$/.test(code) ? code : null;
}

/** O celular não tem teclas: "[E] conversar" vira "Conversar". */
export function plain(text: string): string {
  const bare = text.replace(/\s*\[[^\]]{1,5}\]\s*/g, ' ').replace(/^[A-Z1-9] {2}/, '').replace(/\s*\n\s*/g, ' ').trim();
  return bare.charAt(0).toUpperCase() + bare.slice(1);
}
