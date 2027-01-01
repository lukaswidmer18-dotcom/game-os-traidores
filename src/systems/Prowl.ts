import { Rng } from '../core/rng';
import { nameOf } from '../data/npcs';
import type { PlanId } from '../data/plans';
import { planOf, scapegoatOf } from './Plans';
import type { RunState } from './RunState';

/**
 * Como o vulto anda. O jeito vem do plano dos Traidores, então quem o observa
 * aprende o que eles querem, e nunca quem é: o jogo conta só o que se viu.
 */
export interface Gait {
  /** Passo na perseguição, em px por segundo. */
  chase: number;
  /** Quanto insiste depois de perder você de vista, em ms. */
  patience: number;
  /** De quão mais longe percebe você. */
  senses: number;
  /** Quantas vezes se esconde da sua luz na mesma noite. */
  lurks: number;
  /** Na primeira vez que vê você, vai embora em vez de atacar. */
  shy?: boolean;
  /** Passa antes pela cama desta pessoa. */
  detour?: string;
}

const GAITS: Record<PlanId | 'none', Gait> = {
  none: { chase: 108, patience: 2200, senses: 1, lurks: 1 },
  cleaner: { chase: 102, patience: 1800, senses: 1, lurks: 3 },
  framer: { chase: 108, patience: 2200, senses: 1, lurks: 1 },
  friend: { chase: 108, patience: 2000, senses: 1, lurks: 1, shy: true },
  silencer: { chase: 118, patience: 3400, senses: 1.25, lurks: 0 },
};

export function gaitOf(run: RunState, victimId: string): Gait {
  const goat = scapegoatOf(run);
  return { ...GAITS[planOf(run) ?? 'none'], ...(goat && goat !== victimId ? { detour: goat } : {}) };
}

/** Os cômodos que ainda têm velas acesas quando a noite começa: uns três em cada cinco. */
export function candlesLeft(run: RunState, rooms: string[]): string[] {
  const rng = new Rng(run.seed ^ (run.day * 0x35a7c11d));
  return rng.shuffle([...new Set(rooms)]).slice(0, Math.ceil(new Set(rooms).size * 0.6));
}

export type Sight = 'detour' | 'fled';

/** O que se viu do vulto vai para o Livro. A conclusão é de quem lê. */
export function noteSight(run: RunState, sight: Sight, detour?: string): string {
  const text = sight === 'detour'
    ? `Antes de ir atrás de alguém, o vulto parou diante da cama de ${nameOf(detour!)} e mexeu em alguma coisa.`
    : 'O vulto reconheceu você, hesitou e foi embora. Podia ter atacado.';
  if (!run.notebook.notes.some((n) => n.day === run.day && n.text === text)) run.notebook.notes.push({ day: run.day, title: 'O vulto, de noite', text });
  return text;
}
