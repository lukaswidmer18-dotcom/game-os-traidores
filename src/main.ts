import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/im-fell-english-sc/latin-400.css';
import Phaser from 'phaser';
import * as films from './cinematics/films';
import { narration } from './cinematics/narration';
import { GAME_CONFIG } from './config/gameConfig';
import { local } from './data/local';
import { followWindow } from './design/screen';
import { tv } from './remote/tv';
import { armAudioUnlock, audio } from './systems/AudioSystem';

// O canvas mede o texto ao desenhar: as fontes precisam chegar antes da primeira cena.
const fonts = ['500 16px "Alegreya Sans"', '700 16px "Alegreya Sans"', '16px "IM Fell English SC"'];
const timeout = new Promise((resolve) => setTimeout(resolve, 2500));
await Promise.race([Promise.allSettled(fonts.map((f) => document.fonts.load(f, 'Traição'))), timeout]);

// Quem pede menos movimento no sistema não recebe tremores nem clarões.
if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
  Phaser.Cameras.Scene2D.Camera.prototype.shake = function () { return this; };
  Phaser.Cameras.Scene2D.Camera.prototype.flash = function () { return this; };
}

// As frases escritas para a mansão trocam de palavras em outro lugar, num ponto só: quando viram texto na tela.
const { setText } = Phaser.GameObjects.Text.prototype;
Phaser.GameObjects.Text.prototype.setText = function (value: string | string[]) {
  return setText.call(this, Array.isArray(value) ? value.map((v) => local(String(v))) : typeof value === 'string' ? local(value) : value);
};

const game = new Phaser.Game(GAME_CONFIG);
armAudioUnlock();
followWindow(game);
tv.start(game);

// Exposto para ferramentas de teste/automação (Playwright) inspecionarem cenas.
(window as unknown as { __game: Phaser.Game }).__game = game;
(window as unknown as { __audio: typeof audio }).__audio = audio;
(window as unknown as { __films: object }).__films = { ...films, narration };
