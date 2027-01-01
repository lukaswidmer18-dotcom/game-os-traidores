import Phaser from 'phaser';
import type { TraitKind } from '../data/traits';

/**
 * O que a lupa mostra, um desenho por resposta. 20x20, uma letra por cor.
 * Mão esquerda e direita são o mesmo desenho, espelhado.
 */
const INK: Record<string, string> = {
  k: '#120c18', b: '#5c3a26', B: '#8a5a3a', m: '#3c2a22', o: '#c8743c', O: '#e8a060', p: '#7a5cb0', P: '#a98be0', g: '#4a7a4c', w: '#e6dcc8', W: '#fff6e0', d: '#a89a88', r: '#a8482c',
};

const PIPE = [
  '....................', '....................', '.............d......', '............d.......', '............dd......', '.............dd.....', '............dd......', '...kkkkkk...d.......',
  '...kmmmmk...........', '...kOoOok.........kk', '...kBBBBk.......kkbk', '...kBBBbk.....kkbbk.', '...kBBBbk...kkbbkk..', '...kBBBbkkkkbbkk....', '...kbBBBBbbbkk......', '....kbBBbbkk........', '.....kkkkk..........', '....................', '....................', '....................',
];
const LAVENDER = [
  '............kk......', '...........kPPk.....', '..........kPpPk.....', '..........kpPpk.....', '.........kPpPpk.....', '.........kpPpPk.....', '........kPpPpk......', '........kpPpPk......', '........kPpPk.......', '.......kkpPk........',
  '.......kgkk.........', '...kk..kgk..........', '..kggk.kgk.kk.......', '...kggkkgkkggk......', '....kggggggk........', '.....kkggkk.........', '......kgk...........', '......kgk...........', '.....kgk............', '.....kk.............',
];
const CINNAMON = [
  '....................', '..............kkk...', '.............kOrOk..', '............koOrOk..', '...........kooOOk...', '..........kooork....', '.........koorkkkk...', '........koorkkOrOk..', '.......koorkkoOrOk..', '......koorkkooOOk...',
  '.....koorkkooork....', '....koorkkoork......', '...koorkkoork.......', '...kork.koork.......', '....kk.koork........', '.......kork.........', '........kk....r.....', '...r..r.....r...r...', '.....r...r....r.....', '....................',
];
const BOOT = [
  '......kkkkkkk.......', '.....kBBBBBBBk......', '....kBkkBkkBkBk.....', '....kBBBBBBBBBk.....', '....kBkkBkkBkBk.....', '....kBBBBBBBBBk.....', '....kBkkBkkBkBk.....', '....kBBBBBBBBBk.....', '.....kBkkBkkBk......', '.....kBBBBBBBk......',
  '......kBBBBBk.......', '......kBBBBBk.......', '.....kkkkkkkkk......', '....................', '.....kkkkkkkkk......', '.....kBBBBBBBk......', '.....kBkkBkkBk......', '.....kBBBBBBBk......', '......kkkkkkk.......', '....................',
];
const SHOE = [
  '.........kkk........', '........kdddk.......', '.......kdwwddk......', '......kdwwdddk......', '......kdwddddk......', '......kdwddddk......', '......kdwddddk......', '......kdwddddk......', '......kddddddk......', '.......kdddddk......', '.......kddddk.......', '.......kddddk.......', '.......kkkkkk.......', '.......kddddk.......', '......kdwddddk......', '......kdwddddk......', '......kdwddddk......', '......kddddddk......', '.......kddddk.......', '........kkkk........',
];
/** A marca deixada na parede, com o polegar à esquerda: mão direita. */
const PALM = [
  '.........kk.........', '......kkkrrkkk......', '.....krrkrrkrrk.....', '.....krrkrrkrrkkk...', '.....krrkrrkrrkrrk..', '.....krrkrrkrrkrrk..', '.....krrkrrkrrkrrk..', '.....krrrrrrrrkrrk..', '.kk..krrrrrrrrrrrk..', 'krrk.krrrrrrrrrrrk..',
  'krrrkkrrrrrrrrrrrk..', '.krrrrrrrrrrrrrrrk..', '..krrrrrrrrrrrrrrk..', '...krrrrrrrrrrrrk...', '....krrrrrrrrrrrk...', '.....krrrrrrrrrk....', '......krrrrrrrrk....', '......krrrrrrrk.....', '.......kkkkkkk......', '....................',
];
const ART: Record<string, string[]> = { tabaco: PIPE, lavanda: LAVENDER, canela: CINNAMON, botas: BOOT, sapatos: SHOE, destra: PALM, canhota: PALM.map((row) => [...row].reverse().join('')) };
const HAIR: Record<string, [string, string]> = { escuro: ['#15101c', '#4a3f58'], castanho: ['#6a3f22', '#a8703c'], grisalho: ['#9a96a2', '#e8e6ee'] };

export function findKey(scene: Phaser.Scene, kind: TraitKind, value: string): string {
  const key = `achado-${kind}-${value}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, 20, 20)!;
  const ctx = canvas.context;
  if (kind === 'hair') {
    // O prego e o fio pendurado nele, sobre papel claro; o grisalho pede fundo escuro
    ctx.fillStyle = value === 'grisalho' ? '#34263e' : '#e6dcc8';
    ctx.fillRect(1, 2, 18, 16);
    const [dark, light] = HAIR[value];
    for (let i = 0; i < 160; i++) {
      const t = i / 159;
      const x = 15 - t * 12 + Math.sin(t * 9) * 1.4;
      const y = 6 + t * 9 + Math.sin(t * 6) * 2.4;
      ctx.fillStyle = i % 32 < 11 ? light : dark;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    ctx.fillStyle = '#6a6278';
    ctx.fillRect(14, 4, 4, 2);
    ctx.fillRect(15, 6, 2, 4);
    ctx.fillStyle = '#b4aec4';
    ctx.fillRect(14, 4, 3, 1);
  } else {
    ART[value].forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '.') return;
      ctx.fillStyle = INK[c];
      ctx.fillRect(x, y, 1, 1);
    }));
  }
  canvas.refresh();
  return key;
}
