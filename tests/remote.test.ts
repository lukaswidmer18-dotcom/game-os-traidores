import { describe, expect, it } from 'vitest';
import { packet, unpack } from '../src/remote/broker';
import { cleanCode, newCode, plain } from '../src/remote/protocol';
import { listOf, Spot } from '../src/remote/reading';

const at = (x: number, y: number, w: number, h: number, rest: Partial<Spot>): Spot => ({ x, y, w, h, ...rest });

describe('controle pelo celular', () => {
  it('lê pacotes aos pedaços, juntos e compridos', () => {
    const a = packet(0x30, new Uint8Array(300).fill(7));
    const b = packet(0x90, [0, 1, 0]);
    const all = new Uint8Array([...a, ...b]);
    expect(unpack(all).packets.map((p) => [p.kind, p.body.length])).toEqual([[3, 300], [9, 3]]);
    let rest = new Uint8Array();
    const got: number[] = [];
    for (const byte of all) {
      const step = unpack(new Uint8Array([...rest, byte]));
      rest = new Uint8Array(step.rest);
      got.push(...step.packets.map((p) => p.body.length));
    }
    expect(got).toEqual([300, 3]);
    expect(rest.length).toBe(0);
  });

  it('o código sorteado é sempre aceito, e só ele', () => {
    for (let i = 0; i < 300; i++) expect(cleanCode(newCode())).not.toBeNull();
    expect(cleanCode(' ab2cd3 ')).toBe('AB2CD3');
    for (const bad of ['', 'ABC', 'ABCDE0', 'ABCDE1', 'ABC/+#', 'ABCDEFG']) expect(cleanCode(bad)).toBeNull();
  });

  it('tira as teclas do texto', () => {
    expect(plain('[E] falar')).toBe('Falar');
    expect(plain('Voltar ao jogo [Esc]')).toBe('Voltar ao jogo');
    expect(plain('Q  Fechar')).toBe('Fechar');
    expect(plain('1  Deixa para lá.')).toBe('Deixa para lá.');
  });

  it('o texto de um botão é o nome dele, e nada sai duas vezes', () => {
    const lines = listOf([
      at(10, 10, 200, 30, { text: 'Pausa', title: true }),
      at(10, 100, 200, 40, { hit: { id: 1 } }), at(30, 110, 90, 20, { text: 'Voltar [Esc]' }),
      at(10, 150, 80, 80, { hit: { id: 2, name: 'Bento', more: 'aliado' } }), at(10, 232, 80, 15, { text: 'Bento' }),
      at(10, 300, 200, 30, { hit: { id: 3, slider: { name: 'Música', v: 0.4 } } }), at(0, 260, 60, 20, { text: 'Música' }),
      at(10, 400, 200, 30, { hit: { id: 4 } }),
    ]);
    expect(lines).toEqual([
      { k: 'h', t: 'Pausa' }, { k: 'b', t: 'Voltar', id: 1 }, { k: 'b', t: 'Bento', s: 'aliado', id: 2 }, { k: 'r', t: 'Música', id: 3, v: 0.4 },
    ]);
  });
});
