export const PALETTE = {
  bg: {
    mansion: 0x0f0c1a,
    mansionRoom: 0x181426,
    wall: 0x251e3a,
    boot: 0x07051a,
    council: 0x090610,
    night: 0x02020a,
    gameover: 0x060413,
  },
  text: {
    primary: '#eeeeff',
    secondary: '#aaaacc',
    dim: '#778899',
    golden: '#ffdd88',
    success: '#88ffaa',
    danger: '#ff5566',
    hint: '#666688',
    title: '#ddbbff',
  },
  particle: {
    dust: 0xbbbbcc,
    cluePickup: 0xffee44,
    vote: 0xcc2233,
    victory: 0x88ffaa,
    defeat: 0xff4455,
    gold: 0xffdd44,
    ember: 0xff7722,
  },
  atmosphere: {
    candle: 0xff9944,
    moon: 0xddeeff,
    star: 0xffffff,
    fog: 0x8899cc,
    windowLight: 0xff9944,
  },
  room: {
    library:  0xff9944,
    kitchen:  0xff8833,
    garden:   0x44ff88,
    hall:     0x9988ff,
    corridor: 0xcc77ff,
    council:  0xff2244,
  },
};

/** Área lógica do jogo e fator de resolução do canvas. */
export const VIEW: { readonly w: 800; readonly h: 560; readonly scale: number } = { w: 800, h: 560, scale: detail() };

/** A placa de vídeo de uma TV é a de um celular simples: lá o canvas nasce menor. O celular-controle muda isto. */
function detail(): number {
  if (typeof document === 'undefined' || document.documentElement.dataset.tv === undefined) return 2;
  try {
    return { leve: 1, nitida: 2 }[localStorage.getItem('traidores.tv.imagem') ?? ''] ?? 1.5;
  } catch {
    return 1.5;
  }
}

/** Maior margem de cada lado numa tela larga (até 21:9). Ver `design/screen.ts`. */
export const SIDE_MAX = 256;
/** Faixa que qualquer fundo precisa cobrir para nunca faltar cenário. */
export const WIDE = { x: -SIDE_MAX, w: VIEW.w + SIDE_MAX * 2 } as const;

export const FONT = {
  family: '"Alegreya Sans", "Segoe UI", sans-serif',
  title: '"IM Fell English SC", Georgia, serif',
  resolution: 2,
} as const;

/** Interface: noite cor de vinho, latão e papel. */
export const UI = {
  panel: 0x160e1c,
  button: 0x2a1a30,
  buttonHover: 0x46284a,
  brass: 0xa8803c,
  blood: 0xb23a3a,
  text: '#efe6da',
  dim: '#b3a2ac',
  gold: '#f0cd84',
  danger: '#ff8f80',
  good: '#a5dba0',
} as const;

export const SIZES = {
  player: 18,
  npc: 14,
  clueMarker: 12,
  npcRing: 30,
  playerGlow: 28,
};

export const TIMING = {
  fadeIn: 350,
  fadeOut: 260,
  flash: 200,
  btnHover: 80,
  btnPress: 50,
  particleBurst: 350,
  npcBob: 1300,
  starTwinkle: 700,
};

export const SPECTACLE = {
  shakeIntensity: 0.006,
  shakeDuration: 110,
  burstCount: 14,
  victoryCount: 22,
};
