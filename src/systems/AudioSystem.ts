import { hallImpulse, record, sampleFor, Surface } from '../audio/samples';
import { arrange, BEATS, Mood, STINGERS, TEMPO } from '../audio/score';
import { RATE, Wave } from '../audio/dsp';
import { DUCK, SCORE_TRIM, spaceOf, trimOf } from '../audio/mix';
import { toGain } from '../audio/loudness';
import { onTrain } from '../data/venue';
import { OUTDOORS } from '../data/world';

/**
 * Mesa de som do jogo. Quatro volumes para o jogador (música, vozes, efeitos e
 * ambiente), cinco canais por dentro, uma sala e um limitador comuns. As
 * gravações vêm de audio/samples.ts, a partitura de audio/score.ts e os
 * volumes de audio/mix.ts; aqui só se toca, posiciona e mistura.
 *
 * O contexto nasce no primeiro gesto do jogador (regra dos navegadores).
 * Antes disso toda chamada é ignorada, mas a cena pedida fica guardada.
 */
export type Channel = 'music' | 'voice' | 'sfx' | 'ambience';
const CHANNELS: Channel[] = ['music', 'voice', 'sfx', 'ambience'];
/** Canal da mesa. 'world' é a casa (passos, portas) e cede à fala; 'sfx' são sustos e botões. */
type Bus = Channel | 'world';
export type StingerKind = keyof typeof STINGERS;
type Loop = 'rain' | 'wind' | 'fire' | 'water' | 'clock' | 'rails';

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
  /** Corte de agudos, para o que vem do outro lado da parede. */
  cutoff?: number;
}

/** Um canal: volume, depois o recuo automático. O que vai para a sala passa pelos dois também. */
interface Strip {
  dry: GainNode;
  wet: GainNode;
  fades: GainNode[];
  duck: { depth: number; until: number };
}

/** Onde uma nota ou efeito entra na mesa. */
interface Send {
  dry: AudioNode;
  wet: AudioNode;
}

interface LoopVoice {
  gain: GainNode;
  filter: BiquadFilterNode;
  pan: StereoPannerNode;
}

/** [volume, corte de agudos] de cada laço por ambiente. Corte baixo = som do outro lado da parede. */
const BEDS: Record<Mood, Partial<Record<Loop, [number, number]>>> = {
  title: { rain: [0.42, 6000], wind: [0.4, 4000] },
  day: { rain: [0.34, 800], wind: [0.22, 900] },
  night: { rain: [0.34, 1600], wind: [0.5, 3000] },
  council: { fire: [0.6, 5000], clock: [0.45, 5000], rain: [0.16, 600] },
  clock: { clock: [0.9, 9000], wind: [0.25, 1200] },
  dawn: { wind: [0.2, 3000] },
  ruin: { rain: [0.4, 3500], wind: [0.55, 4000] },
};

const SETTINGS_KEY = 'traidores.som';
const DEFAULTS: Record<Channel, number> = { music: 0.7, voice: 0.8, sfx: 0.8, ambience: 0.7 };

/** No padrão o canal toca no volume da tabela; o resto do curso segue o ouvido, não a régua. */
const faderGain = (channel: Channel, value: number): number => Math.pow(value / DEFAULTS[channel], 1.7);

/** Volume da sala no cômodo de referência. */
const HALL = 0.5;
/** Cenas em que se anda pela casa, e o som segue a posição. */
const WALKING = new Set<Mood>(['day', 'night']);

class AudioSystem {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private hall!: GainNode;
  private readonly bus = {} as Record<Bus, Strip>;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly trims = new Map<string, number>();
  private readonly lastPlayed = new Map<string, number>();
  private readonly loops = new Map<Loop, LoopVoice>();
  private readonly levels: Record<Channel, number>;
  private muted = false;

  private mood: Mood | null = null;
  private part: { dry: GainNode; wet: GainNode } | null = null;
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
      // Quem ajustou o som antes de haver um volume só para as vozes ajustou os dois juntos
      saved.voice ??= saved.sfx;
      for (const channel of CHANNELS) {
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
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    const floor = ctx.createBiquadFilter();
    floor.type = 'highpass';
    floor.frequency.value = 32;
    // Primeiro junta com calma; só depois segura os picos. Um compressor só, rápido, fazia a trilha bombear
    const glue = ctx.createDynamicsCompressor();
    [glue.threshold.value, glue.knee.value, glue.ratio.value, glue.attack.value, glue.release.value] = [-16, 12, 2, 0.03, 0.3];
    const limiter = ctx.createDynamicsCompressor();
    [limiter.threshold.value, limiter.knee.value, limiter.ratio.value, limiter.attack.value, limiter.release.value] = [-4, 0, 20, 0.001, 0.09];
    this.master.connect(floor).connect(glue).connect(limiter).connect(ctx.destination);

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
    this.hall.gain.value = HALL;
    // A sala não devolve grave: é o que embolava a mistura
    const thin = ctx.createBiquadFilter();
    thin.type = 'highpass';
    thin.frequency.value = 180;
    this.hall.connect(thin).connect(convolver).connect(this.master);

    for (const name of ['music', 'voice', 'sfx', 'world', 'ambience'] as Bus[]) this.bus[name] = this.strip(name);
    this.prepare([
      'tick', 'latch', 'whoosh', 'page', 'paper', 'step:wood:0', 'step:wood:1', 'step:marble:0', 'step:marble:1',
      'clash', 'thunderFar', 'creak', 'gavel', 'heartbeat', 'thunderNear', 'slam', 'snuff', 'keys', 'toll', 'creakLong', 'strike12',
    ]);
  }

  private strip(name: Bus): Strip {
    const ctx = this.ctx!;
    const level = faderGain(this.faderOf(name), this.levels[this.faderOf(name)]);
    const lane = (to: AudioNode, carve: boolean): [GainNode, GainNode] => {
      const fader = ctx.createGain();
      fader.gain.value = level;
      const fade = ctx.createGain();
      let last: AudioNode = fader;
      if (carve) {
        // Abre espaço para a fala na região em que ela mora
        const dip = ctx.createBiquadFilter();
        dip.type = 'peaking';
        [dip.frequency.value, dip.Q.value, dip.gain.value] = [1500, 0.7, name === 'music' ? -2 : -3];
        last = fader.connect(dip);
      }
      last.connect(fade).connect(to);
      return [fader, fade];
    };
    const [dry, dryFade] = lane(this.master, name === 'music' || name === 'ambience');
    const [wet, wetFade] = lane(this.hall, false);
    return { dry, wet, fades: [dryFade, wetFade], duck: { depth: 1, until: 0 } };
  }

  private faderOf(bus: Bus): Channel {
    return bus === 'world' ? 'sfx' : bus;
  }

  get ready(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  level(channel: Channel): number {
    return this.levels[channel];
  }

  setLevel(channel: Channel, value: number): void {
    this.levels[channel] = Math.max(0, Math.min(1, value));
    if (this.ctx) {
      for (const name of Object.keys(this.bus) as Bus[]) {
        if (this.faderOf(name) !== channel) continue;
        const { dry, wet } = this.bus[name];
        for (const node of [dry, wet]) node.gain.setTargetAtTime(faderGain(channel, this.levels[channel]), this.ctx.currentTime, 0.04);
      }
    }
    this.remember();
  }

  toggleMuted(): boolean {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.06);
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
      this.trims.set(key, trimOf(key, wave));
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

  private play(key: string, options: PlayOptions = {}, out: Send = this.bus.sfx): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const { gain = 1, rate = 1, pan = 0, delay = 0, wet = 0.25, cutoff } = options;
    const source = ctx.createBufferSource();
    source.buffer = this.buffer(key);
    source.playbackRate.value = rate;
    const level = ctx.createGain();
    level.gain.value = gain * this.trims.get(key)!;
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    if (cutoff) {
      const wall = ctx.createBiquadFilter();
      wall.type = 'lowpass';
      wall.frequency.value = cutoff;
      source.connect(wall).connect(level);
    } else source.connect(level);
    level.connect(panner).connect(out.dry);
    if (wet > 0) {
      const send = ctx.createGain();
      send.gain.value = wet;
      panner.connect(send).connect(out.wet);
    }
    source.onended = () => panner.disconnect();
    source.start(ctx.currentTime + delay);
  }

  /** Efeito que não se empilha: a mesma gravação duas vezes no mesmo instante só soa mais alta. */
  private once(key: string, options: PlayOptions = {}, out: Send = this.bus.sfx, gap = 45): void {
    const now = performance.now();
    if (now - (this.lastPlayed.get(key) ?? -1000) < gap) return;
    this.lastPlayed.set(key, now);
    this.play(key, options, out);
  }

  private note(at: number, instrument: string, note: number, gain: number, pan: number, wet: number, out: Send): void {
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
    for (const node of [part.dry, part.wet]) {
      node.gain.setTargetAtTime(0, ctx.currentTime, time);
      window.setTimeout(() => node.disconnect(), time * 6000);
    }
  }

  private enter(mood: Mood): void {
    const ctx = this.ctx!;
    this.leave(0.6);
    const part = { dry: ctx.createGain(), wet: ctx.createGain() };
    for (const side of ['dry', 'wet'] as const) {
      part[side].gain.value = toGain(SCORE_TRIM[mood]);
      part[side].connect(this.bus.music[side]);
    }
    this.part = part;
    this.bar = 0;
    this.tension = 0;
    if (!WALKING.has(mood)) this.emitters = [];
    this.setSpace(WALKING.has(mood) ? 0.7 : 1);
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

  /**
   * A mesa recua para o que importa ser ouvido. Pedidos que se sobrepõem somam
   * tempo, nunca profundidade: uma fala no meio de um susto não traz a música de volta.
   */
  private duck(kind: keyof typeof DUCK, hold: number = DUCK[kind].hold): void {
    if (!this.ready) return;
    const now = this.ctx!.currentTime;
    for (const name of ['music', 'ambience', 'world'] as const) {
      const depth = toGain(DUCK[kind][name]);
      const { duck, fades } = this.bus[name];
      if (depth >= 1) continue;
      const active = now < duck.until;
      duck.depth = active ? Math.min(duck.depth, depth) : depth;
      duck.until = Math.max(active ? duck.until : 0, now + hold);
      for (const { gain } of fades) {
        gain.cancelScheduledValues(now);
        gain.setTargetAtTime(duck.depth, now, 0.045);
        gain.setTargetAtTime(1, duck.until, kind === 'voice' ? 0.25 : 0.6);
      }
    }
  }

  private setSpace(size: number): void {
    this.hall.gain.setTargetAtTime(HALL * size, this.ctx!.currentTime, 0.25);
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
      source.connect(voice.filter).connect(voice.gain).connect(voice.pan).connect(this.bus.ambience.dry);
      source.start(0, Math.random() * source.buffer.duration);
      this.loops.set(name, voice);
    }
    return voice;
  }

  private setLoop(name: Loop, gain: number, cutoff: number, pan: number, time: number): void {
    if (gain <= 0 && !this.loops.has(name)) return;
    const voice = this.loop(name);
    const now = this.ctx!.currentTime;
    voice.gain.gain.setTargetAtTime(gain * this.trims.get(name)!, now, time);
    voice.filter.frequency.setTargetAtTime(cutoff, now, time);
    voice.pan.pan.setTargetAtTime(pan, now, time);
  }

  /** Ajusta os laços: base da cena mais o que estiver perto do jogador. */
  private layBed(mood: Mood, at: { x: number; y: number; roomId: string } | null): void {
    // No trem, os trilhos soam em todo lugar, e mais alto perto de uma porta aberta
    const rails: [number, number] = [at && OUTDOORS.has(at.roomId) ? 0.9 : 0.55, at && OUTDOORS.has(at.roomId) ? 5200 : 1100];
    const bed = { ...BEDS[mood], ...(onTrain() && ['day', 'night', 'council'].includes(mood) ? { rails } : {}) };
    const time = at ? 0.18 : 0.9;
    for (const name of ['rain', 'wind', 'fire', 'water', 'clock', 'rails'] as Loop[]) {
      let [gain, cutoff] = bed[name] ?? [0, 2000];
      let pan = 0;
      if (at) {
        if (name === 'rain' && OUTDOORS.has(at.roomId)) [gain, cutoff] = [0.62, 8000];
        if (name === 'rain' && at.roomId === 'greenhouse') [gain, cutoff] = [0.5, 2600];
        if (name === 'wind' && OUTDOORS.has(at.roomId)) [gain, cutoff] = [0.42, 3000];
        for (const e of this.emitters) {
          if (e.loop !== name) continue;
          const distance = Math.hypot(e.x - at.x, e.y - at.y);
          const inside = e.roomId === at.roomId;
          const near = Math.pow(Math.max(0, 1 - distance / 260), 1.6) * (inside ? 0.85 : 0.22);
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
    if (!this.ready || !this.mood || !WALKING.has(this.mood) || performance.now() - this.lastSpace < 125) return;
    this.lastSpace = performance.now();
    this.layBed(this.mood, { x, y, roomId });
    this.setSpace(spaceOf(roomId));
  }

  // --- Efeitos ---

  /** Passo do jogador, no piso certo. */
  footstep(surface: Surface = 'wood', running = false): void {
    const now = performance.now();
    if (now - this.lastStep < (running ? 215 : 320)) return;
    this.lastStep = now;
    this.step(surface, running ? 0.6 : 0.42, 0);
  }

  /** Um passo qualquer, com volume e lado: serve para os hóspedes. 0.42 é o passo do jogador. */
  step(surface: Surface, gain: number, pan: number): void {
    const variant = Math.floor(Math.random() * 4);
    this.play(`step:${surface}:${variant}`, { gain: (gain / 0.42) * (0.85 + Math.random() * 0.3), rate: 0.94 + Math.random() * 0.12, pan, wet: surface === 'carpet' || surface === 'grass' ? 0.06 : 0.22 }, this.bus.world);
  }

  /** Pista recolhida; high para algo mais precioso, como chave ou história confirmada. */
  chime(high = false): void {
    if (high) this.once('keys');
    else this.once('paper', { wet: 0.1 });
    if (high) this.duck('voice', 0.7);
    const notes = high ? [74, 78, 81] : [69, 74, 77];
    notes.forEach((note, i) => this.ready && this.note(this.ctx!.currentTime + 0.08 + i * 0.085, 'celesta', note + 12, 0.2, 0, 0.6, this.bus.sfx));
  }

  page(): void {
    this.once('page', { rate: 0.92 + Math.random() * 0.16, wet: 0.08 });
  }

  creak(long = false): void {
    this.once(long ? 'creakLong' : 'creak', { rate: 0.92 + Math.random() * 0.16, wet: 0.45 }, this.bus.world);
  }

  slam(): void {
    this.duck('moment', 0.5);
    this.once('slam', { wet: 0.6 });
  }

  /** Vela apagada com um sopro. */
  snuff(): void {
    this.once('snuff', { wet: 0.35 }, this.bus.world);
  }

  whoosh(): void {
    this.once('whoosh', { rate: 0.9 + Math.random() * 0.25, wet: 0.15 });
  }

  /** Relógio batendo as horas. */
  toll(times = 1): void {
    this.duck('voice', times * 1.05);
    for (let i = 0; i < times; i++) this.play(times > 1 ? 'strike12' : 'toll', { delay: i * 1.05, wet: 0.7 });
  }

  stinger(kind: StingerKind): void {
    if (!this.ready) return;
    if (kind === 'discovery') this.duck('moment');
    else this.duck('shock', 2.6);
    if (kind === 'death') this.play('toll', { gain: 0.8, wet: 0.7 });
    for (const [at, instrument, note, gain] of STINGERS[kind]) this.note(this.ctx!.currentTime + 0.02 + at, instrument, note, gain, 0, 0.55, this.bus.sfx);
  }

  /** Uma sílaba na altura de voz de quem fala. */
  voice(freq: number): void {
    const now = performance.now();
    if (now - this.lastVoice < 58) return;
    this.lastVoice = now;
    const female = freq >= 200;
    const rate = Math.max(0.72, Math.min(1.6, freq / (female ? 270 : 140))) * (0.94 + Math.random() * 0.13);
    this.duck('voice');
    this.play(`voice:${female ? 'f' : 'm'}:${Math.floor(Math.random() * 10)}`, { gain: 0.9 + Math.random() * 0.2, rate, wet: 0.12 }, this.bus.voice);
  }

  /** Sílaba de uma conversa alheia: tem lado, distância e parede. Não faz a música recuar tanto quanto a fala. */
  murmur(freq: number, gain: number, pan: number, cutoff?: number): void {
    const female = freq >= 200;
    const rate = Math.max(0.72, Math.min(1.6, freq / (female ? 270 : 140))) * (0.94 + Math.random() * 0.13);
    if (!cutoff) this.duck('voice');
    this.play(`voice:${female ? 'f' : 'm'}:${Math.floor(Math.random() * 10)}`, { gain, rate, pan, cutoff, wet: cutoff ? 0.4 : 0.15 }, this.bus.voice);
  }

  latch(pan = 0): void {
    this.once('latch', { rate: 0.93 + Math.random() * 0.14, pan, wet: 0.25 }, this.bus.world);
  }

  click(): void {
    this.once('tick', { rate: 0.95 + Math.random() * 0.1, wet: 0.05 });
  }

  hover(): void {
    this.once('hover', { wet: 0 });
  }

  /** Voto na mesa: a madeira soa mais tensa a cada revelação. */
  knock(step: number): void {
    this.once('gavel', { rate: 0.9 + Math.max(-3, step) * 0.035, wet: 0.45 });
    if (step > 0 && this.ready) this.note(this.ctx!.currentTime + 0.03, 'celloShort', 38 + step, 0.35, 0, 0.4, this.bus.sfx);
  }

  heartbeat(): void {
    this.duck('voice', 0.6);
    this.once('heartbeat', { wet: 0.05 });
  }

  contradiction(): void {
    this.duck('shock', 1.8);
    this.once('whoosh', { gain: 1.2, rate: 1.2 });
    this.play('clash', { delay: 0.24, wet: 0.5 });
  }

  thunder(): void {
    this.play(Math.random() < 0.4 ? 'thunderNear' : 'thunderFar', { rate: 0.88 + Math.random() * 0.22, pan: Math.random() * 1.2 - 0.6, wet: 0.2 }, this.bus.world);
  }

  /** O sino que o jogador amarrou: pequeno, aflito, com lado. */
  ring(pan = 0): void {
    if (!this.ready) return;
    this.duck('voice', 1.2);
    for (let i = 0; i < 9; i++) this.note(this.ctx!.currentTime + 0.02 + i * 0.12, 'celesta', i % 2 ? 93 : 96, 0.34 - i * 0.022, pan, 0.6, this.bus.world);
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
