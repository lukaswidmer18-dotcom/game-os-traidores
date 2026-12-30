import { hallImpulse, record, sampleFor, Surface } from '../audio/samples';
import { arrange, BEATS, Mood, STINGERS, TEMPO } from '../audio/score';
import { RATE, Wave } from '../audio/dsp';

/**
 * Mesa de som do jogo. Três canais (música, efeitos, ambiente) com
 * reverberação e limitador comuns. As gravações vêm de audio/samples.ts e a
 * partitura de audio/score.ts; aqui só se toca, posiciona e mistura.
 *
 * O contexto nasce no primeiro gesto do jogador (regra dos navegadores).
 * Antes disso toda chamada é ignorada, mas a cena pedida fica guardada.
 */
export type Channel = 'music' | 'sfx' | 'ambience';
export type StingerKind = keyof typeof STINGERS;
type Loop = 'rain' | 'wind' | 'fire' | 'water' | 'clock';

/** Fonte de som parada no mapa: lareira, relógio, fonte. */
export interface Emitter {
  loop: Loop;
  x: number;
  y: number;
  roomId: string;
}

interface PlayOptions {
  gain?: number;
  rate?: number;
  pan?: number;
  delay?: number;
  /** Quanto vai para a reverberação. */
  wet?: number;
}

interface LoopVoice {
  gain: GainNode;
  filter: BiquadFilterNode;
  pan: StereoPannerNode;
}

/** [volume, corte de agudos] de cada laço por ambiente. Corte baixo = som do outro lado da parede. */
const BEDS: Record<Mood, Partial<Record<Loop, [number, number]>>> = {
  title: { rain: [0.42, 6000], wind: [0.4, 4000] },
  day: { rain: [0.22, 700], wind: [0.16, 900] },
  night: { rain: [0.34, 2200], wind: [0.5, 4000] },
  council: { fire: [0.5, 5000], clock: [0.22, 5000], rain: [0.14, 600] },
  clock: { clock: [0.55, 9000], wind: [0.2, 1200] },
  dawn: { wind: [0.1, 3000] },
  ruin: { rain: [0.4, 3500], wind: [0.55, 4000] },
};

const SETTINGS_KEY = 'traidores.som';
const DEFAULTS: Record<Channel, number> = { music: 0.7, sfx: 0.85, ambience: 0.7 };
/** Teto de cada canal: o jogador ajusta de 0 a 100% disto. */
const HEADROOM: Record<Channel, number> = { music: 0.85, sfx: 0.8, ambience: 0.5 };
/** Ganho final, antes do limitador. */
const LOUDNESS = 1.7;
const OUTDOORS = new Set(['garden', 'greenhouse']);

class AudioSystem {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private hall!: GainNode;
  private readonly bus = {} as Record<Channel, GainNode>;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly loops = new Map<Loop, LoopVoice>();
  private readonly levels: Record<Channel, number>;
  private muted = false;

  private mood: Mood | null = null;
  private part: GainNode | null = null;
  private musicTimer = 0;
  private bar = 0;
  private nextBar = 0;
  private tension = 0;

  private queue: string[] = [];
  private baking = 0;
  private emitters: Emitter[] = [];
  private lastStep = 0;
  private lastSpace = 0;
  private lastVoice = 0;

  constructor() {
    this.levels = { ...DEFAULTS };
    try {
      const saved = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? '{}');
      for (const channel of ['music', 'sfx', 'ambience'] as Channel[]) {
        if (typeof saved[channel] === 'number') this.levels[channel] = Math.max(0, Math.min(1, saved[channel]));
      }
      this.muted = saved.muted === true;
    } catch {
      // Sem armazenamento: volumes padrão
    }
  }

  // --- Início e volumes ---

  /** Cria ou acorda o contexto. Chamar em resposta a um gesto. */
  ensureStarted(): void {
    if (!this.ctx) this.build();
    void this.ctx?.resume().then(() => {
      if (this.mood && !this.part) this.enter(this.mood);
    });
  }

  private build(): void {
    const Ctor = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 10;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.22;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : LOUDNESS;
    this.master.connect(limiter).connect(ctx.destination);

    const convolver = ctx.createConvolver();
    // O convolver só aceita a taxa da placa de som: reamostra a resposta
    const impulse = ctx.createBuffer(2, Math.round(ctx.sampleRate * 2.1), ctx.sampleRate);
    [11, 23].forEach((seed, side) => {
      const wave = hallImpulse(2.1, seed);
      const out = impulse.getChannelData(side);
      for (let i = 0; i < out.length; i++) {
        const at = (i * RATE) / ctx.sampleRate;
        const cell = Math.floor(at);
        out[i] = (wave[cell] ?? 0) + ((wave[cell + 1] ?? 0) - (wave[cell] ?? 0)) * (at - cell);
      }
    });
    convolver.buffer = impulse;
    this.hall = ctx.createGain();
    this.hall.gain.value = 0.55;
    this.hall.connect(convolver).connect(this.master);

    for (const channel of ['music', 'sfx', 'ambience'] as Channel[]) {
      this.bus[channel] = ctx.createGain();
      this.bus[channel].gain.value = this.levels[channel] * HEADROOM[channel];
      this.bus[channel].connect(this.master);
    }
    this.prepare([
      'tick', 'latch', 'whoosh', 'page', 'paper', 'step:wood:0', 'step:wood:1', 'step:marble:0', 'step:marble:1',
      'clash', 'thunderFar', 'creak', 'gavel', 'heartbeat', 'thunderNear', 'slam', 'snuff', 'keys', 'toll', 'creakLong', 'strike12',
    ]);
  }

  get ready(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  level(channel: Channel): number {
    return this.levels[channel];
  }

  setLevel(channel: Channel, value: number): void {
    this.levels[channel] = Math.max(0, Math.min(1, value));
    if (this.ctx) this.bus[channel].gain.setTargetAtTime(this.levels[channel] * HEADROOM[channel], this.ctx.currentTime, 0.04);
    this.remember();
  }

  toggleMuted(): boolean {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : LOUDNESS, this.ctx.currentTime, 0.06);
    this.remember();
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private remember(): void {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...this.levels, muted: this.muted }));
    } catch {
      // Vale só para esta sessão
    }
  }

  // --- Gravações ---

  private buffer(key: string): AudioBuffer {
    let buffer = this.buffers.get(key);
    if (!buffer) {
      const wave: Wave = record(key);
      buffer = this.ctx!.createBuffer(1, wave.length, RATE);
      buffer.copyToChannel(wave as Float32Array<ArrayBuffer>, 0);
      this.buffers.set(key, buffer);
    }
    return buffer;
  }

  /** Grava aos poucos, entre quadros, o que a cena vai precisar. */
  private prepare(keys: string[], first = false): void {
    const fresh = keys.filter((k) => !this.buffers.has(k) && !this.queue.includes(k));
    this.queue = first ? [...fresh, ...this.queue] : [...this.queue, ...fresh];
    if (this.baking) return;
    const next = () => {
      const key = this.queue.shift();
      if (!key || !this.ctx) {
        this.baking = 0;
        return;
      }
      this.buffer(key);
      this.baking = window.setTimeout(next, 12);
    };
    this.baking = window.setTimeout(next, 12);
  }

  private play(key: string, options: PlayOptions = {}, out: AudioNode = this.bus.sfx): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const { gain = 1, rate = 1, pan = 0, delay = 0, wet = 0.25 } = options;
    const source = ctx.createBufferSource();
    source.buffer = this.buffer(key);
    source.playbackRate.value = rate;
    const level = ctx.createGain();
    level.gain.value = gain;
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(level).connect(panner).connect(out);
    if (wet > 0) {
      const send = ctx.createGain();
      // A reverberação acompanha o volume do canal
      send.gain.value = wet * this.levels[out === this.bus.sfx ? 'sfx' : 'music'];
      panner.connect(send).connect(this.hall);
      source.onended = () => send.disconnect();
    }
    source.start(ctx.currentTime + delay);
  }

  private note(at: number, instrument: string, note: number, gain: number, pan: number, wet: number, out: AudioNode): void {
    const { key, rate } = instrument === 'drum' ? { key: 'drum', rate: 1 } : sampleFor(instrument, note);
    this.play(key, { gain, rate, pan, wet, delay: Math.max(0, at - this.ctx!.currentTime) }, out);
  }

  // --- Ambiente e trilha ---

  /** Troca de cena sonora, com fusão. Repetir a mesma não faz nada. */
  startAmbient(mood: Mood): void {
    if (this.mood === mood && (this.part || !this.ready)) return;
    this.mood = mood;
    if (this.ready) this.enter(mood);
  }

  stopAmbient(): void {
    this.mood = null;
    this.leave(0.5);
    for (const voice of this.loops.values()) voice.gain.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.4);
  }

  private leave(time: number): void {
    window.clearTimeout(this.musicTimer);
    const { part, ctx } = this;
    if (!part || !ctx) return;
    this.part = null;
    part.gain.setTargetAtTime(0, ctx.currentTime, time);
    window.setTimeout(() => part.disconnect(), time * 6000);
  }

  private enter(mood: Mood): void {
    const ctx = this.ctx!;
    this.leave(0.6);
    const part = ctx.createGain();
    part.connect(this.bus.music);
    this.part = part;
    this.bar = 0;
    this.tension = 0;
    if (mood !== 'day') this.emitters = [];
    this.layBed(mood, null);

    const needed = new Set<string>();
    for (let bar = 0; bar < 48; bar++) {
      for (const e of arrange(mood, bar, 1, () => 0.5)) needed.add(e.instrument === 'drum' ? 'drum' : sampleFor(e.instrument, e.note).key);
    }
    this.prepare([...needed], true);

    this.nextBar = 0;
    const run = () => {
      if (this.part !== part) return;
      const barTime = (60 / TEMPO[mood]) * BEATS;
      const ready = [...needed].every((key) => this.buffers.has(key));
      if (ready && ctx.state === 'running') {
        if (this.nextBar < ctx.currentTime) this.nextBar = ctx.currentTime + 0.25;
        // Folga maior que 1 s: abas em segundo plano só acordam uma vez por segundo
        while (this.nextBar < ctx.currentTime + 1.3) {
          for (const e of arrange(mood, this.bar, this.tension, Math.random)) {
            const human = Math.random() * 0.012;
            this.note(this.nextBar + e.beat * (60 / TEMPO[mood]) + human, e.instrument, e.note, e.gain * (0.88 + Math.random() * 0.2), e.pan, 0.4, part);
          }
          this.nextBar += barTime;
          this.bar++;
        }
      }
      this.musicTimer = window.setTimeout(run, 300);
    };
    run();
  }

  /** 0 = calma, 1 = no limite. A trilha adensa no compasso seguinte. */
  setTension(value: number): void {
    this.tension = Math.max(0, Math.min(1, value));
  }

  /** Abaixa a música por um instante para um momento importante respirar. */
  private duck(depth: number, time: number): void {
    if (!this.part || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.part.gain.cancelScheduledValues(now);
    this.part.gain.setTargetAtTime(depth, now, 0.05);
    this.part.gain.setTargetAtTime(1, now + time, 0.7);
  }

  private loop(name: Loop): LoopVoice {
    let voice = this.loops.get(name);
    if (!voice) {
      const ctx = this.ctx!;
      const source = ctx.createBufferSource();
      source.buffer = this.buffer(name);
      source.loop = true;
      voice = { gain: ctx.createGain(), filter: ctx.createBiquadFilter(), pan: ctx.createStereoPanner() };
      voice.gain.gain.value = 0;
      voice.filter.type = 'lowpass';
      source.connect(voice.filter).connect(voice.gain).connect(voice.pan).connect(this.bus.ambience);
      source.start(0, Math.random() * source.buffer.duration);
      this.loops.set(name, voice);
    }
    return voice;
  }

  private setLoop(name: Loop, gain: number, cutoff: number, pan: number, time: number): void {
    if (gain <= 0 && !this.loops.has(name)) return;
    const voice = this.loop(name);
    const now = this.ctx!.currentTime;
    voice.gain.gain.setTargetAtTime(gain, now, time);
    voice.filter.frequency.setTargetAtTime(cutoff, now, time);
    voice.pan.pan.setTargetAtTime(pan, now, time);
  }

  /** Ajusta os laços: base da cena mais o que estiver perto do jogador. */
  private layBed(mood: Mood, at: { x: number; y: number; roomId: string } | null): void {
    const bed = BEDS[mood];
    const time = at ? 0.18 : 0.9;
    for (const name of ['rain', 'wind', 'fire', 'water', 'clock'] as Loop[]) {
      let [gain, cutoff] = bed[name] ?? [0, 2000];
      let pan = 0;
      if (at) {
        if (name === 'rain' && OUTDOORS.has(at.roomId)) [gain, cutoff] = at.roomId === 'garden' ? [0.62, 9000] : [0.5, 2600];
        for (const e of this.emitters) {
          if (e.loop !== name) continue;
          const distance = Math.hypot(e.x - at.x, e.y - at.y);
          const inside = e.roomId === at.roomId;
          const near = Math.pow(Math.max(0, 1 - distance / 260), 1.6) * (inside ? 0.85 : 0.22) * (name === 'fire' ? 2.6 : 1);
          if (near <= gain) continue;
          gain = near;
          cutoff = inside ? 9000 : 600;
          pan = Math.max(-0.7, Math.min(0.7, (e.x - at.x) / 180));
        }
      }
      this.setLoop(name, gain, cutoff, pan, time);
    }
  }

  setEmitters(emitters: Emitter[]): void {
    this.emitters = emitters;
  }

  /** Chamar a cada quadro na exploração; o trabalho real ocorre 8 vezes por segundo. */
  listen(x: number, y: number, roomId: string): void {
    if (!this.ready || this.mood !== 'day' || performance.now() - this.lastSpace < 125) return;
    this.lastSpace = performance.now();
    this.layBed('day', { x, y, roomId });
  }

  // --- Efeitos ---

  /** Passo do jogador, no piso certo. */
  footstep(surface: Surface = 'wood', running = false): void {
    const now = performance.now();
    if (now - this.lastStep < (running ? 215 : 320)) return;
    this.lastStep = now;
    this.step(surface, running ? 0.6 : 0.42, 0);
  }

  /** Um passo qualquer, com volume e lado: serve para os hóspedes. */
  step(surface: Surface, gain: number, pan: number): void {
    const variant = Math.floor(Math.random() * 4);
    this.play(`step:${surface}:${variant}`, { gain: gain * (0.85 + Math.random() * 0.3), rate: 0.94 + Math.random() * 0.12, pan, wet: surface === 'carpet' || surface === 'grass' ? 0.06 : 0.22 });
  }

  /** Pista recolhida; high para algo mais precioso, como chave ou história confirmada. */
  chime(high = false): void {
    if (high) this.play('keys', { gain: 0.35 });
    else this.play('paper', { gain: 0.5, wet: 0.1 });
    const notes = high ? [74, 78, 81] : [69, 74, 77];
    notes.forEach((note, i) => this.ready && this.note(this.ctx!.currentTime + 0.08 + i * 0.085, 'celesta', note + 12, 0.3, 0, 0.6, this.bus.sfx));
  }

  page(): void {
    this.play('page', { gain: 0.6, rate: 0.92 + Math.random() * 0.16, wet: 0.08 });
  }

  creak(long = false): void {
    this.play(long ? 'creakLong' : 'creak', { gain: 0.6, rate: 0.92 + Math.random() * 0.16, wet: 0.45 });
  }

  slam(): void {
    this.play('slam', { gain: 0.95, wet: 0.6 });
  }

  /** Vela apagada com um sopro. */
  snuff(): void {
    this.play('snuff', { gain: 0.7, wet: 0.35 });
  }

  whoosh(): void {
    this.play('whoosh', { gain: 0.5, rate: 0.9 + Math.random() * 0.25, wet: 0.15 });
  }

  /** Relógio batendo as horas. */
  toll(times = 1): void {
    for (let i = 0; i < times; i++) this.play(times > 1 ? 'strike12' : 'toll', { gain: 0.6, delay: i * 1.05, wet: 0.7 });
  }

  stinger(kind: StingerKind): void {
    if (!this.ready) return;
    this.duck(0.25, kind === 'discovery' ? 1.2 : 2.6);
    if (kind === 'death') this.play('toll', { gain: 0.5, wet: 0.7 });
    for (const [at, instrument, note, gain] of STINGERS[kind]) this.note(this.ctx!.currentTime + 0.02 + at, instrument, note, gain, 0, 0.55, this.bus.sfx);
  }

  /** Uma sílaba na altura de voz de quem fala. */
  voice(freq: number): void {
    const now = performance.now();
    if (now - this.lastVoice < 58) return;
    this.lastVoice = now;
    const female = freq >= 200;
    const rate = Math.max(0.72, Math.min(1.6, freq / (female ? 270 : 140))) * (0.94 + Math.random() * 0.13);
    this.play(`voice:${female ? 'f' : 'm'}:${Math.floor(Math.random() * 10)}`, { gain: 0.34, rate, wet: 0.12 });
  }

  latch(pan = 0): void {
    this.play('latch', { gain: 0.4, rate: 0.93 + Math.random() * 0.14, pan, wet: 0.25 });
  }

  click(): void {
    this.play('tick', { gain: 0.55, rate: 0.95 + Math.random() * 0.1, wet: 0.05 });
  }

  hover(): void {
    this.play('hover', { gain: 0.22, wet: 0 });
  }

  /** Voto na mesa: a madeira soa mais tensa a cada revelação. */
  knock(step: number): void {
    this.play('gavel', { gain: 0.8, rate: 0.9 + Math.max(-3, step) * 0.035, wet: 0.45 });
    if (step > 0 && this.ready) this.note(this.ctx!.currentTime + 0.03, 'celloShort', 38 + step, 0.35, 0, 0.4, this.bus.sfx);
  }

  heartbeat(): void {
    this.play('heartbeat', { gain: 0.95, wet: 0.05 });
  }

  contradiction(): void {
    this.duck(0.15, 1.8);
    this.play('whoosh', { gain: 0.6, rate: 1.2 });
    this.play('clash', { gain: 0.8, delay: 0.24, wet: 0.5 });
  }

  thunder(): void {
    this.play(Math.random() < 0.4 ? 'thunderNear' : 'thunderFar', { gain: 0.55, rate: 0.88 + Math.random() * 0.22, pan: Math.random() * 1.2 - 0.6, wet: 0.2 });
  }

  /** Boato ou aviso discreto. */
  blip(): void {
    if (this.ready) this.note(this.ctx!.currentTime, 'celesta', 86, 0.14, 0.2, 0.5, this.bus.sfx);
  }
}

export const audio = new AudioSystem();

/**
 * Liga o áudio ao primeiro gesto. Alguns navegadores recusam o primeiro ou
 * suspendem o som ao trocar de aba, então os ouvintes ficam até ele tocar.
 */
export function armAudioUnlock(): void {
  const unlock = () => !audio.ready && audio.ensureStarted();
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}
