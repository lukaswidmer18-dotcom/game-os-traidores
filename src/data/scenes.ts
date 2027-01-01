import type { CrimeId } from './crimes';

/** O que se pode olhar de graça na cena: cada coisa conta um momento da noite. */
export type Prop = 'body' | 'lantern' | 'trail' | 'rag' | 'safe' | 'papers' | 'window' | 'cup' | 'vial' | 'shelf' | 'ash' | 'oil' | 'halter' | 'letter' | 'scraps' | 'stool' | 'bed' | 'gap' | 'tea' | 'bolt' | 'shovel' | 'tarp' | 'lever' | 'saw';
/** O que as sombras encenam quando se olha: chegar, agir, sair. */
export type Act = 'arrive' | 'strike' | 'work' | 'flee' | 'escape' | 'carry' | 'wait';

export interface Moment {
  prop: Prop;
  title: string;
  /** {v} é a vítima. */
  text: string;
  act: Act;
}

export type Happened = CrimeId | 'murder' | 'failed';

/** Sempre três, na ordem em que aconteceram. Nada aqui aponta uma pessoa nem contradiz o caso. */
export const MOMENTS: Record<Happened, [Moment, Moment, Moment]> = {
  murder: [
    { prop: 'lantern', title: 'Uma lanterna caída', text: 'A lanterna de {v}. Ainda tem meia vela: a noite mal tinha começado quando ela se apagou.', act: 'wait' },
    { prop: 'body', title: '{v}', text: 'Alguém cobriu {v} com um lençol. Não há sinal de luta. Quem fez isto chegou por trás, ou foi recebido sem medo.', act: 'strike' },
    { prop: 'trail', title: 'Marcas de saída', text: 'O passo é curto e firme. Quem saiu daqui não correu: sabia que ninguém vinha.', act: 'flee' },
  ],
  failed: [
    { prop: 'lantern', title: 'Uma lanterna caída', text: 'Uma lanterna no chão, com o vidro inteiro. Alguém esperava aqui, no claro.', act: 'wait' },
    { prop: 'rag', title: 'Um pedaço de capa', text: 'Pano preto, rasgado com força. Desta vez houve luta, e quem atacou não venceu.', act: 'escape' },
    { prop: 'trail', title: 'Marcas de saída', text: 'O passo é largo, quase um salto. Quem atacou saiu correndo.', act: 'flee' },
  ],
  theft: [
    { prop: 'window', title: 'A janela', text: 'O trinco está fechado por dentro, e a poeira do peitoril, inteira. Ninguém entrou por aqui. Quem abriu o cofre já estava na casa.', act: 'arrive' },
    { prop: 'safe', title: 'O cofre', text: 'Os riscos na fechadura estão todos no mesmo lugar. Mão paciente, sem pressa nenhuma.', act: 'work' },
    { prop: 'papers', title: 'Papéis no chão', text: 'Cartas e recibos, jogados para o lado. O dinheiro miúdo ficou. Não era isso que se procurava.', act: 'flee' },
  ],
  poison: [
    { prop: 'shelf', title: 'O armário', text: 'Uma porta aberta, e um vazio entre os vidros de tempero. Alguém sabia onde procurar.', act: 'arrive' },
    { prop: 'vial', title: 'Um frasco vazio', text: 'Um frasco sem rótulo, atrás da jarra. Foi despejado inteiro, de uma vez.', act: 'work' },
    { prop: 'cup', title: 'A taça', text: 'A taça do anfitrião, com um dedo de vinho. Ele bebeu quase tudo antes de estranhar o gosto.', act: 'flee' },
  ],
  arson: [
    { prop: 'halter', title: 'Os cabrestos', text: 'Os cabrestos foram soltos antes do fogo. Quem fez isto não queria matar os cavalos. Queria a casa inteira aqui fora.', act: 'arrive' },
    { prop: 'oil', title: 'Uma lata de óleo', text: 'Óleo de lamparina. A lata está vazia e foi largada de pé, com cuidado.', act: 'work' },
    { prop: 'ash', title: 'A palha queimada', text: 'O fogo começou num canto só, longe da porta. Deu tempo de sair andando.', act: 'flee' },
  ],
  blackmail: [
    { prop: 'scraps', title: 'Recortes', text: 'Letras de jornal que sobraram. A carta foi terminada aqui mesmo, no chão, à luz de vela.', act: 'arrive' },
    { prop: 'letter', title: 'A carta', text: '"SEI O QUE VOCÊ FEZ." A faca entrou fundo na moldura. Uma pancada só.', act: 'work' },
    { prop: 'stool', title: 'Um banco tombado', text: 'O banco serviu para alcançar o retrato. Caiu na saída, e ninguém voltou para levantá-lo.', act: 'flee' },
  ],
  mail: [
    { prop: 'tea', title: 'O chá do guarda', text: 'Chá frio, com um pó branco no fundo. O guarda bebeu antes da meia-noite. Foi alguém de quem ele aceitaria uma xícara.', act: 'arrive' },
    { prop: 'safe', title: 'O cofre do correio', text: 'Três lacres no chão, inteiros, cortados com lâmina quente. Quem fez isto queria ler o envelope, e não só levá-lo.', act: 'work' },
    { prop: 'window', title: 'A janela', text: 'Fechada por dentro, e o trem não parou a noite toda. Quem esteve aqui continua a bordo.', act: 'flee' },
  ],
  stoker: [
    { prop: 'lantern', title: 'O lampião do foguista', text: 'Ficou pendurado aqui, com o pavio baixo. Ele desceu na parada para pôr água, e pretendia voltar logo.', act: 'arrive' },
    { prop: 'bolt', title: 'O trinco da escadinha', text: 'Passado pelo lado de dentro. Quem fez isto ouviu o foguista bater, e esperou o trem andar.', act: 'work' },
    { prop: 'shovel', title: 'A pá', text: 'Há carvão fresco nela. Alguém encheu a fornalha para o trem não perder força, e só depois foi embora.', act: 'flee' },
  ],
  brake: [
    { prop: 'tarp', title: 'Uma lona puxada', text: 'A alavanca do freio fica debaixo dela. Não é segredo: há uma placa na parede dizendo isso.', act: 'arrive' },
    { prop: 'lever', title: 'A alavanca do freio', text: 'Serrada até a metade. De longe parece inteira. Ia partir na mão de quem puxasse.', act: 'work' },
    { prop: 'saw', title: 'Uma serra', text: 'Serra de ferro, ainda com limalha nos dentes. Foi largada no chão, sem cuidado. O trabalho já estava feito.', act: 'flee' },
  ],
  kidnap: [
    { prop: 'bed', title: 'A cama do caseiro', text: 'O lençol está no chão, e o travesseiro, ainda fundo. Ele dormia quando alguém chegou.', act: 'arrive' },
    { prop: 'lantern', title: 'A lanterna do caseiro', text: 'Caída de lado, com o vidro partido. Ele ainda tentou acendê-la.', act: 'strike' },
    { prop: 'gap', title: 'A janela aberta', text: 'Aberta por dentro, com o peitoril riscado. Foi por aqui que o levaram, e não faltou força.', act: 'carry' },
  ],
};

/** A noite contada de uma vez, para o Livro. */
export const SUMMARY: Record<Happened, string> = {
  murder: '{v} esperava com a lanterna acesa. Alguém chegou perto sem assustar, e depois saiu andando, sem pressa.',
  failed: 'Alguém esperava no claro. Quem atacou encontrou resistência, perdeu um pedaço da capa e fugiu correndo.',
  theft: 'Ninguém entrou pela janela. Alguém da casa abriu o cofre com paciência, deixou o dinheiro e levou o que procurava.',
  poison: 'Alguém abriu o armário sabendo o que queria, despejou o frasco na taça e saiu antes do brinde.',
  arson: 'Alguém soltou os cavalos, espalhou o óleo num canto só e saiu andando. O fogo era para tirar todos da casa.',
  blackmail: 'Alguém recortou as letras no chão da Galeria, subiu no banco, cravou a carta e saiu às pressas.',
  mail: 'Alguém levou chá ao guarda, esperou, abriu o cofre sem pressa e cortou os lacres do envelope. O trem não parou. Essa pessoa ainda está a bordo.',
  stoker: 'O foguista desceu para pôr água. Alguém passou o trinco por dentro, encheu a fornalha e voltou para o seu lugar. O trem corre sozinho desde então.',
  brake: 'Alguém puxou a lona, serrou a alavanca só até a metade, para ninguém notar, e largou a serra no chão.',
  kidnap: 'O caseiro dormia. Acordou, tentou acender a lanterna e não conseguiu. Saiu pela janela, levado.',
};

export const REBUILT = {
  title: 'A noite, inteira',
  trail: 'As marcas seguem para fora da cena. Com a lanterna acesa, dá para ir atrás.',
  none: 'Agora você sabe como foi. Falta saber quem.',
};
