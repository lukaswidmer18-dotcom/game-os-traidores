import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/im-fell-english-sc/latin-400.css';
import './cel.css';
import { Link } from './link';
import { cleanCode, Image, IMAGES, KeyName, Line, Message, plain, View } from './protocol';

/** A página do celular: o que a TV mostra, em letras grandes, e um direcional. */
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const IMAGE_NAMES: Record<Image, string> = { leve: 'Leve', media: 'Média', nitida: 'Nítida' };
const CALL_MS = 1500;
const LOST_MS = 6000;
const REACH = 62;
/** Botões que não respondem à pergunta da tela: sozinhos, não dispensam o "Continuar". */
const SIDE_DOORS = /^(Menu|Livro|Pular|Mapa|Sair|Dispensar bilhetes)$/;
const BACK = /^(Voltar|Fechar)$/;

let link: Link | null = null;
let code = '';
let view: View | null = null;
let heard = 0;
let called = 0;
let calledDirect = false;
let drawn = '';

const send = (message: Message) => link?.send(message);
const key = (name: KeyName) => send({ t: 'key', key: name });

function connect(): void {
  link?.close();
  calledDirect = false;
  heard = performance.now();
  link = new Link(code, 'cel', receive, () => link && send({ t: 'oi' }));
}

function receive(message: Message): void {
  if (message.t !== 'view') return;
  heard = performance.now();
  view = message.view;
  if (!calledDirect) {
    calledDirect = true;
    void link!.call();
  }
  draw();
}

window.setInterval(() => {
  if (!link || document.hidden) return;
  const now = performance.now();
  if (now - called > CALL_MS) {
    called = now;
    send({ t: 'oi' });
  }
  if (now - heard > LOST_MS) {
    view = null;
    connect();
  }
  draw();
}, 500);

// O iPhone corta as conexões ao trocar de aplicativo: na volta, liga de novo
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !link) return;
  connect();
  void stayAwake();
});

async function stayAwake(): Promise<void> {
  try {
    await navigator.wakeLock?.request('screen');
  } catch {
    // A tela apaga no tempo normal do aparelho
  }
}

// --- Desenho ---

function button(text: string, act: () => void, more = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.textContent = text;
  if (more) {
    const small = document.createElement('small');
    small.textContent = more;
    b.append(small);
  }
  b.onclick = () => {
    // Dois toques rápidos no mesmo lugar escolheriam algo na tela seguinte
    if (performance.now() - lastTap < 260) return;
    lastTap = performance.now();
    act();
  };
  return b;
}
let lastTap = 0;

function row(line: Line): HTMLElement {
  if (line.k === 'b') {
    const b = button(line.t, () => send({ t: 'tap', id: line.id }), line.s);
    b.className = line.tone ?? '';
    b.disabled = line.off ?? false;
    return b;
  }
  if (line.k === 'r') {
    const label = document.createElement('label');
    label.className = 'barra';
    label.textContent = line.t;
    const input = document.createElement('input');
    input.type = 'range';
    input.max = '100';
    input.value = String(Math.round(line.v * 100));
    input.oninput = () => send({ t: 'slide', id: line.id, v: Number(input.value) / 100 });
    label.append(input);
    return label;
  }
  const p = document.createElement(line.k === 'h' ? 'h2' : 'p');
  p.textContent = line.t;
  return p;
}

function draw(): void {
  const notice = !view ? 'Procurando a TV. O jogo precisa estar aberto nela.' : !view.sound ? 'Para ligar o som, aperte OK uma vez no controle da TV.' : '';
  if ($('aviso').textContent !== notice) $('aviso').textContent = notice;
  const mode = view?.mode ?? 'wait';
  // O que muda a cada segundo fica fora da comparação: refazer a lista perderia a rolagem
  const now = JSON.stringify([mode, view?.walk, view?.lines, view?.image]);
  if (now === drawn) {
    speed();
    return;
  }
  drawn = now;
  document.body.dataset.mode = mode;
  if (mode !== 'walk') drop();
  if (view?.walk) {
    const { act, room, goal, lamp, council, day } = view.walk;
    $('lugar').textContent = room;
    $('busca').textContent = plain(goal);
    // "Fulano lê à janela. [E] falar": a ação vai grande, o resto embaixo
    const [about, does = ''] = act.includes('[E]') ? act.split('[E]') : [act];
    const small = document.createElement('small');
    small.textContent = plain(about);
    $('agir').replaceChildren(plain(does) || 'Agir', ...(about.trim() ? [small] : []));
    $('agir').classList.toggle('vivo', act.includes('[E]'));
    $('atalhos').replaceChildren(
      ...(day ? [button('Livro', () => key('J')), button('Mapa', () => key('Q'))] : []),
      button(lamp ? 'Apagar luz' : 'Acender luz', () => key('L')),
      ...(council ? [button('Conselho', () => key('TAB'))] : []),
      ...(day ? [button('Pausa', () => key('ESC'))] : []),
    );
  }
  const lines = view?.lines ?? [];
  if (mode === 'film') $('legenda').textContent = lines.filter((l) => l.k !== 'b').map((l) => l.t).join(' ');
  const list = $('lista');
  const words = lines.filter((l) => l.k === 'h').map((l) => l.t).join();
  const same = list.dataset.de === words;
  const { scrollTop } = list;
  list.dataset.de = words;
  if (mode === 'panel') {
    const isBack = (l: Line) => l.k === 'b' && BACK.test(l.t);
    const isSide = (l: Line) => l.k === 'b' && SIDE_DOORS.test(l.t);
    const back = lines.find(isBack);
    list.replaceChildren(...lines.filter((l) => !isBack(l) && !isSide(l)).map(row), ...lines.filter(isSide).map(row));
    list.scrollTop = same ? scrollTop : 0;
    const answers = lines.some((l) => l.k === 'r' || (l.k === 'b' && !SIDE_DOORS.test(l.t)));
    const menu = lines.some((l) => l.k === 'b' && l.t === 'Menu');
    $('rodape').replaceChildren(
      ...(back || !menu ? [button('Voltar', () => (back?.k === 'b' ? send({ t: 'tap', id: back.id }) : key('ESC')))] : []),
      ...(answers ? [] : [Object.assign(button('Continuar', () => key('E')), { className: 'gold' })]),
      ...(view!.image ? [picture(view!.image)] : []),
    );
  }
  speed();
}

/** A TV é lenta? Aqui se vê o número e se troca a nitidez. */
function picture(image: Image): HTMLElement {
  const box = document.createElement('details');
  box.innerHTML = '<summary>Imagem da TV</summary><p>Trocar reabre o jogo no menu. Depois, toque em Continuar.</p>';
  for (const id of IMAGES) {
    const b = button(IMAGE_NAMES[id], () => id !== image && send({ t: 'image', image: id }));
    b.className = id === image ? 'gold' : '';
    box.append(b);
  }
  box.open = open;
  box.ontoggle = () => { open = box.open; };
  return box;
}
let open = false;

function speed(): void {
  const summary = document.querySelector('summary');
  if (summary && view) summary.textContent = `Imagem da TV: ${view.fps} quadros por segundo`;
}

// --- Direcional ---

let finger = -1;
let from = { x: 0, y: 0 };
let stick = { x: 0, y: 0 };
let stickSent = 0;
const area = $('area');

function place(x: number, y: number): void {
  const far = Math.hypot(x, y);
  const k = far > REACH ? REACH / far : 1;
  $('pino').style.transform = `translate(${x * k}px, ${y * k}px)`;
  const push = Math.min(1, far / REACH);
  stick = push < 0.16 ? { x: 0, y: 0 } : { x: Math.round((x / (far || 1)) * push * 100) / 100, y: Math.round((y / (far || 1)) * push * 100) / 100 };
}

function push(force = false): void {
  const now = performance.now();
  if (!force && now - stickSent < 45) return;
  stickSent = now;
  send({ t: 'stick', ...stick });
}

function drop(): void {
  if (finger < 0) return;
  finger = -1;
  area.classList.remove('preso');
  $('base').style.cssText = '';
  place(0, 0);
  push(true);
}

area.onpointerdown = (e) => {
  if (finger >= 0) return;
  finger = e.pointerId;
  area.setPointerCapture(finger);
  const box = area.getBoundingClientRect();
  from = { x: e.clientX, y: e.clientY };
  $('base').style.cssText = `left:${e.clientX - box.left}px;top:${e.clientY - box.top}px`;
  area.classList.add('preso');
};
area.onpointermove = (e) => {
  if (e.pointerId !== finger) return;
  place(e.clientX - from.x, e.clientY - from.y);
  push();
};
area.onpointerup = area.onpointercancel = (e) => e.pointerId === finger && drop();
// Parado no mesmo ponto não há movimento: o direcional precisa continuar chegando
window.setInterval(() => finger >= 0 && push(), 150);

$('agir').onclick = () => key('E');
$('avancar').onclick = () => key('SPACE');
$('pular').onclick = () => key('ESC');

// --- Entrada ---

function enter(wanted: string): boolean {
  const clean = cleanCode(wanted);
  if (!clean) return false;
  code = clean;
  if (window.location.hash.slice(1) !== code) window.location.replace(`#${code}`);
  $('entrar').hidden = true;
  $('controle').hidden = false;
  connect();
  draw();
  return true;
}

$<HTMLFormElement>('entrar').onsubmit = (e) => {
  e.preventDefault();
  void stayAwake();
  if (!enter($<HTMLInputElement>('codigo').value)) $('erro').textContent = 'O código tem seis letras e números, sem I, O, 0 e 1.';
};
document.addEventListener('pointerup', () => void stayAwake(), { once: true });
if (!enter(window.location.hash.slice(1))) $('entrar').hidden = false;
