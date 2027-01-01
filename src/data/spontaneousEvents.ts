import { Rng } from '../core/rng';
import { inRoom, NIGHT_ROOMS } from './rooms';
import { NPCData } from './npcs';
import { onTrain } from './venue';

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
        `${a.name} queimou um papel na lareira e esperou virar cinza.`,
        `${a.name} perguntou duas vezes a que horas é o Conselho.`,
        `${a.name} parou de falar no meio de uma frase e saiu ${where.replace(/^n/, 'd')}.`,
        `${a.name} lavou as mãos três vezes seguidas.`,
      ].map((t) => (a.gender === 'm' ? t.replace('ser vista', 'ser visto') : t))),
      suspicion: [{ npcId: a.id, delta: 4 }],
    };
  }
  if (roll < 0.6 && b) {
    return {
      text: rng.pick([`Você ouve ${a.name} dizer que não confia em ${b.name}.`, `${a.name} mudou de cadeira para não ficar ao lado de ${b.name}.`, `${b.name} entrou, e ${a.name} achou um motivo para sair.`]),
      suspicion: [{ npcId: b.id, delta: 4 }],
    };
  }
  if (roll < 0.75 && b) {
    return {
      text: rng.pick([`${a.name} e ${b.name} se calaram quando você se aproximou.`, `${a.name} passou um bilhete a ${b.name} por baixo da mesa.`, `${a.name} e ${b.name} riram de alguma coisa e não quiseram dizer do quê.`]),
      suspicion: [{ npcId: a.id, delta: 2 }, { npcId: b.id, delta: 2 }],
    };
  }
  return {
    text: rng.pick(onTrain() ? TRAIN_OMENS : [
      'As velas do corredor tremulam, embora não haja vento.',
      'Um retrato antigo caiu da parede do Salão Principal.',
      'O relógio de pé parou exatamente à meia-noite. De novo.',
      'Você sente um olhar nas costas. Ao virar, não há ninguém.',
      'Um corvo pousa na janela e observa o interior por um longo minuto.',
      'Uma porta bate no andar de cima. A casa não tem andar de cima aberto há anos.',
      'Alguém deixou uma xícara ainda quente no peitoril.',
      'O piano soa uma nota. Quando você chega, a tampa está fechada.',
      'A chuva para por um instante, e a casa inteira prende a respiração.',
      'Um dos retratos da escada foi virado para a parede.',
      'Cheiro de vela apagada, num cômodo sem velas.',
    ]),
    suspicion: [],
  };
}

const TRAIN_OMENS = [
  'O trem entra num túnel. Quando sai, uma janela que estava aberta está fechada.', 'O apito soa duas vezes. O chefe do trem diz que não foi ele.',
  'Uma xícara anda devagar pela mesa, ao sabor da curva, e para na sua frente.', 'Alguém passou pelo teto. Ou foi um galho. Os galhos não param para escutar.',
  'O relógio do chefe está certo. O do restaurante, também. Eles não marcam a mesma hora.', 'Do lado de fora, por um segundo, outro trem corre ao lado. As janelas dele estão acesas e vazias.',
  'A lâmpada do corredor pisca três vezes, no ritmo de alguém que bate à porta.', 'Passa uma estação sem nome. Há uma pessoa na plataforma, de costas.', 'Você sente um olhar nas costas. Ao virar, só a porta do vagão, balançando.',
];
