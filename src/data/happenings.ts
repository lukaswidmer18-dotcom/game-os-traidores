/**
 * O que interrompe o dia. Cada acontecimento pede uma decisão que custa ou
 * rende alguma coisa. O texto nunca muda com o papel de quem aparece nele.
 */
export type HappeningId =
  | 'blackout' | 'quarrel' | 'faint' | 'letter' | 'locked' | 'dinner' | 'deal' | 'luggage' | 'storm' | 'toast' | 'confession' | 'clock' | 'station';

/** O que só existe no trem tem texto próprio, em `train/line.ts`. */
export type HouseHappening = Exclude<HappeningId, 'station'>;

export const HAPPENINGS: Record<HouseHappening, { title: string; texts: string[] }> = {
  blackout: { title: 'Todas as velas', texts: [
    'Uma rajada abre as janelas ao mesmo tempo, e a casa inteira fica às escuras. Alguém grita. Depois, passos.',
    'As velas se apagam uma a uma, do fundo do corredor até você. Ninguém passou soprando.',
  ] },
  quarrel: { title: 'Vozes altas', texts: [
    '{a} e {b} discutem no meio do salão, e desta vez não é em voz baixa. "Diga na frente de todos!" Os dois olham para você.',
    'Um copo se quebra. {a} aponta o dedo para {b}: "Pergunte a essa pessoa o que ela me fez!" Todos esperam que você diga alguma coisa.',
  ] },
  faint: { title: 'Uma queda', texts: [
    '{a} perde a cor no meio de uma frase e cai. O quarto de {a} ficou aberto. As pessoas começam a juntar em volta.',
    'Um baque no corredor. {a} está no chão, de olhos abertos, sem conseguir responder. Ninguém sabe o que fazer.',
  ] },
  letter: { title: 'Por baixo da porta', texts: [
    'Um envelope desliza até o seu pé. Dentro, uma linha só: "{a} e {b}. Um dos dois mentiu sobre a noite. O outro, não."',
    'Alguém deixou um papel dentro do seu chapéu: "Compare {a} com {b}. Só uma dessas histórias é verdadeira."',
  ] },
  locked: { title: 'Batidas', texts: [
    'Batidas fracas atrás de uma porta que ninguém usa. É {a}, do lado de dentro, sem voz de tanto chamar. A chave sumiu.',
    'Você encosta o ouvido na parede e escuta o seu nome. {a} está do outro lado, numa despensa trancada por fora.',
  ] },
  dinner: { title: 'A mesa posta', texts: [
    'O jantar foi servido mais cedo, e há três lugares vagos. Perto de quem você se senta?',
    'A cozinha mandou chamar: sopa quente, pouca gente, muito silêncio. Três pessoas olham para a cadeira vazia ao lado.',
  ] },
  deal: { title: 'Uma troca', texts: [
    '{a} fecha a porta atrás de si. "{b} me contou onde passou a noite. Eu conto a você. Em troca, quero saber o que há no seu Livro."',
    '"Eu sei uma coisa sobre {b}", diz {a}, sem se sentar. "E você sabe muitas. Podemos nos ajudar."',
  ] },
  luggage: { title: 'Abram as malas', texts: [
    '"Chega de conversa", diz {a}. "Vamos abrir todas as malas, agora, no meio do salão." Metade da casa concorda. A outra metade olha para o chão.',
    '{a} sobe numa cadeira. "Quem não deve não teme. Tragam as malas." Todos se viram para você, à espera de uma opinião.',
  ] },
  storm: { title: 'A água entra', texts: [
    'Uma calha arrebenta, e a água invade a casa por dois lados. Há um rastro {a} e outro {b}. Só dá tempo de salvar um.',
    'O teto cede em dois pontos. O que houver no chão {a} e {b} vai embora em minutos. Você só consegue chegar a um deles.',
  ] },
  toast: { title: 'Um brinde', texts: [
    '{a} bate com a colher no copo. "Aos que não estão mais aqui." Todos levantam a taça e esperam que você diga algumas palavras.',
    'Alguém pôs um prato para quem já não vem. {a} pede silêncio, e o silêncio acaba olhando para você.',
  ] },
  confession: { title: 'Um peso', texts: [
    '{a} segura a sua manga. "Tenho uma coisa para dizer. Não é sobre a noite. É sobre mim. Você tem um minuto?"',
    'Na escada, com uma carta velha na mão, {a} chama você. "Se eu não contar a alguém hoje, não conto nunca."',
  ] },
  clock: { title: 'Treze badaladas', texts: [
    'O relógio do saguão bate treze vezes. O pêndulo está solto, e a portinhola, aberta. Bastaria um dedo para atrasar a hora do Conselho.',
    'Ninguém está olhando para o relógio. Você, sim. Os ponteiros cedem fácil, e a casa inteira obedece a eles.',
  ] },
};
