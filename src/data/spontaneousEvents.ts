import { Rng } from '../core/rng';
import { inRoom, NIGHT_ROOMS } from './rooms';
import { NPCData } from './npcs';

export interface SpontaneousEvent {
  text: string;
  suspicion: Array<{ npcId: string; delta: number }>;
}

/**
 * Vida da casa durante o dia. Boatos mexem na suspeita pública, mas o texto
 * não depende do papel de ninguém: nada aqui entrega um Traidor.
 */
export function generateSpontaneousEvent(alive: NPCData[], rng: Rng): SpontaneousEvent {
  const roll = rng.next();
  const [a, b] = rng.shuffle(alive);
  const where = inRoom(rng.pick(NIGHT_ROOMS));

  if (roll < 0.35) {
    return {
      text: rng.pick([
        `${a.name} saiu às pressas ao ser vista por perto ${where}.`,
        `${a.name} guardou algo no bolso ao notar companhia.`,
        `${a.name} passou um longo tempo sem ninguém por perto ${where}.`,
      ].map((t) => (a.gender === 'm' ? t.replace('ser vista', 'ser visto') : t))),
      suspicion: [{ npcId: a.id, delta: 4 }],
    };
  }
  if (roll < 0.6 && b) {
    return {
      text: `Você ouve ${a.name} dizer que não confia em ${b.name}.`,
      suspicion: [{ npcId: b.id, delta: 4 }],
    };
  }
  if (roll < 0.75 && b) {
    return {
      text: `${a.name} e ${b.name} se calaram quando você se aproximou.`,
      suspicion: [{ npcId: a.id, delta: 2 }, { npcId: b.id, delta: 2 }],
    };
  }
  return {
    text: rng.pick([
      'As velas do corredor tremulam, embora não haja vento.',
      'Um retrato antigo caiu da parede do Salão Principal.',
      'O relógio de pé parou exatamente à meia-noite. De novo.',
      'Você sente um olhar nas costas. Ao virar, não há ninguém.',
      'Um corvo pousa na janela e observa o interior por um longo minuto.',
    ]),
    suspicion: [],
  };
}
