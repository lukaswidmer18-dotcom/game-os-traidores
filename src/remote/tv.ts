import type Phaser from 'phaser';
import qrcode from 'qrcode-generator';
import { toggleFullscreen } from '../design/screen';
import { audio } from '../systems/AudioSystem';
import { Link } from './link';
import { cleanCode, Image, IMAGES, KeyName, KEYS, Message, newCode, View } from './protocol';
import { readScreen, slide, tap } from './screen';
import { remoteStick } from './stick';
import './tv.css';

const CODE = 'traidores.tv.codigo';
const IMAGE = 'traidores.tv.imagem';
/** Sem notícia do direcional, o personagem para. */
const STICK_MS = 700;
/** Sem notícia do celular, o convite volta à tela. */
const LOST_MS = 9000;
const READ_MS = 140;
const PULSE_MS = 2000;

function recall(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function keep(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem memória, o código muda a cada visita
  }
}

/** O lado da tela grande: convida o celular, conta a ele o que há na tela e obedece. */
class Tv {
  private game!: Phaser.Game;
  private link: Link | null = null;
  private card: HTMLElement | null = null;
  private heard = 0;
  private stuck = 0;
  private sent = '';
  private sentAt = 0;
  private readonly isTv = document.documentElement.dataset.tv !== undefined;

  /** A cópia de um arquivo só não tem a página do celular. */
  readonly offered = !import.meta.env.VITE_SOLO;

  start(game: Phaser.Game): void {
    this.game = game;
    if (this.isTv) this.invite();
  }

  /** Mostra o código. O mesmo aparelho guarda o mesmo código. */
  invite(): void {
    const code = cleanCode(recall(CODE) ?? '') ?? newCode();
    keep(CODE, code);
    if (!this.link) {
      this.link = new Link(code, 'tv', (m) => this.obey(m), () => this.status());
      window.setInterval(() => this.tick(), READ_MS);
    }
    this.draw(code);
  }

  get paired(): boolean {
    return this.heard > 0 && performance.now() - this.heard < LOST_MS;
  }

  private tick(): void {
    const now = performance.now();
    if (now - this.stuck > STICK_MS) remoteStick.x = remoteStick.y = 0;
    if (!this.paired) {
      if (this.heard > 0) {
        this.heard = 0;
        this.invite();
      }
      return;
    }
    const view: View = {
      ...readScreen(this.game), sound: audio.ready, fps: 0,
      image: this.isTv ? (IMAGES.find((i) => i === recall(IMAGE)) ?? 'media') : null,
    };
    const text = JSON.stringify(view);
    if (text === this.sent && now - this.sentAt < PULSE_MS) return;
    this.sent = text;
    this.sentAt = now;
    this.link!.send({ t: 'view', view: { ...view, fps: Math.round(this.game.loop.actualFps) } });
  }

  private obey(message: Message): void {
    const first = !this.paired;
    this.heard = performance.now();
    if (first) {
      this.close();
      audio.chime();
    }
    switch (message.t) {
      case 'oi':
        this.sent = '';
        break;
      case 'stick': {
        const [x, y] = [Number(message.x) || 0, Number(message.y) || 0];
        const far = Math.max(1, Math.hypot(x, y));
        remoteStick.x = x / far;
        remoteStick.y = y / far;
        this.stuck = this.heard;
        break;
      }
      case 'key':
        if (Object.keys(KEYS).includes(message.key)) this.press(message.key);
        break;
      case 'tap':
        tap(message.id);
        break;
      case 'slide':
        slide(message.id, Number(message.v) || 0);
        break;
      case 'image':
        if (this.isTv && IMAGES.includes(message.image)) this.reload(message.image);
        break;
    }
  }

  /** A mesma porta do teclado: a cena não sabe de onde veio. */
  private press(name: KeyName): void {
    const [key, keyCode] = KEYS[name];
    const send = (type: string) => {
      const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'keyCode', { value: keyCode });
      window.dispatchEvent(event);
    };
    send('keydown');
    window.setTimeout(() => send('keyup'), 70);
  }

  private reload(image: Image): void {
    keep(IMAGE, image);
    window.location.reload();
  }

  // --- O convite ---

  private draw(code: string): void {
    this.card?.remove();
    const url = new URL('cel.html', window.location.href);
    url.search = '';
    url.hash = code;
    const local = ['localhost', '127.0.0.1'].includes(url.hostname);
    const qr = qrcode(0, 'M');
    qr.addData(url.href);
    qr.make();
    const card = document.createElement('div');
    card.id = 'convite';
    card.innerHTML = `<div class="folha">
      <div class="qr">${qr.createSvgTag({ cellSize: 8, margin: 16, scalable: true })}</div>
      <div class="texto">
        <h1>O celular é o controle</h1>
        <p>Aponte a câmera do celular para o desenho e toque no link.</p>
        <p class="codigo">${code}</p>
        <p class="estado"></p>
        <div class="botoes"><button class="sim">${this.isTv ? 'Ligar o som e a tela cheia' : 'Tela cheia'}</button><button class="nao">Jogar sem celular</button></div>
      </div></div>`;
    if (local) card.querySelector('.qr + .texto p')!.textContent = 'Este endereço só existe neste computador. Abra o jogo pelo endereço da rede ou da internet para o celular achar.';
    card.querySelector<HTMLButtonElement>('.sim')!.onclick = () => document.fullscreenElement === null && toggleFullscreen();
    card.querySelector<HTMLButtonElement>('.nao')!.onclick = () => this.close();
    // As teclas do convite não chegam ao jogo por trás dele, mas ligam o som
    card.addEventListener('keydown', (e) => {
      audio.ensureStarted();
      e.stopPropagation();
      if (e.key === 'Escape') this.close();
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const other = document.activeElement?.className === 'sim' ? '.nao' : '.sim';
        card.querySelector<HTMLButtonElement>(other)!.focus();
        e.preventDefault();
      }
    });
    document.body.append(card);
    this.card = card;
    card.querySelector<HTMLButtonElement>('.sim')!.focus();
    this.status();
  }

  private status(): void {
    const line = this.card?.querySelector('.estado');
    if (line) line.textContent = this.link?.ready ? 'Esperando o celular.' : 'Procurando a internet...';
  }

  private close(): void {
    this.card?.remove();
    this.card = null;
  }
}

export const tv = new Tv();
