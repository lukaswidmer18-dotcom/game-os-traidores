import type { PortraitConfig } from '../../assets/portraits';
import type { Motive } from '../motives';
import type { NPCData } from '../npcs';
import type { Haunt } from '../routines';
import type { Shape } from '../shapes';
import type { Voice } from '../voices';

/**
 * Os oito do Noturno de Velhart. Tudo que é de cada um mora aqui; as tabelas
 * gerais (`voices`, `motives`, `traces`...) só juntam este arquivo às suas.
 */
export const TRAIN_CAST: NPCData[] = [
  { id: 'celeste', name: 'Celeste', gender: 'f', role: 'faithful', personality: 'Trapezista aposentada. Mede distâncias e quedas em tudo.', trustLevel: 55, color: 0xd8704a, startRoom: 'mirador', voice: 340 },
  { id: 'heitor', name: 'Heitor', gender: 'm', role: 'faithful', personality: 'Chefe do trem. Acredita em horários mais do que em pessoas.', trustLevel: 50, color: 0x3f5f9a, startRoom: 'purser', voice: 128 },
  { id: 'olivia', name: 'Olívia', gender: 'f', role: 'faithful', personality: 'Telegrafista. Fala como escreve: curto, sem sobra.', trustLevel: 48, color: 0x6aa890, startRoom: 'mail', voice: 310 },
  { id: 'genaro', name: 'Genaro', gender: 'm', role: 'faithful', personality: 'Caixeiro-viajante. Vende qualquer coisa, inclusive a própria versão.', trustLevel: 58, color: 0xd0a040, startRoom: 'saloon', voice: 182 },
  { id: 'irina', name: 'Irina', gender: 'f', role: 'faithful', personality: 'Enxadrista. Joga contra si mesma e, às vezes, perde.', trustLevel: 46, color: 0x7a5aa0, startRoom: 'reading', voice: 245 },
  { id: 'lazaro', name: 'Lázaro', gender: 'm', role: 'faithful', personality: 'Agente funerário de bom humor. Conhece o fim de todo mundo.', trustLevel: 54, color: 0x565268, startRoom: 'parcels', voice: 142 },
  { id: 'noemia', name: 'Noêmia', gender: 'f', role: 'faithful', personality: 'Viúva três vezes. Gentil demais com quem está vivo.', trustLevel: 56, color: 0xb04a6a, startRoom: 'sleeperA', voice: 268 },
  { id: 'tome', name: 'Tomé', gender: 'm', role: 'faithful', personality: 'Ajudante do foguista. Embarcou sem bilhete e acha que ninguém sabe.', trustLevel: 60, color: 0x8a9a4a, startRoom: 'tender', voice: 208 },
];

export const TRAIN_HAIR: Record<string, string> = { celeste: 'castanho', heitor: 'grisalho', olivia: 'escuro', genaro: 'castanho', irina: 'grisalho', lazaro: 'escuro', noemia: 'grisalho', tome: 'castanho' };
export const TRAIN_SHAPES: Record<string, Shape> = { celeste: 'bun', irina: 'bun', olivia: 'full', genaro: 'full', noemia: 'full', heitor: 'close', lazaro: 'close', tome: 'close' };

export const TRAIN_PORTRAITS: Record<string, PortraitConfig> = {
  celeste: { skin: 0xe8b48c, hair: 0x9a4e28, cloth: 0xd06a44, hairStyle: 'updo', iris: 0x4a7a8a, lips: 0xb84848, face: [10, 14, 0.46], eye: 2, brow: 1, outfit: 'choker', lashes: true, freckles: true, earrings: 0xd8b24c },
  heitor: { skin: 0xd8a482, hair: 0xa8a8b4, cloth: 0x3c5890, hairStyle: 'combed', iris: 0x4a5a70, lips: 0x98605a, face: [11.5, 14.5, 0.2], eye: 1, brow: 2, outfit: 'butler', moustache: 'grey', wrinkles: true },
  olivia: { skin: 0xa06a48, hair: 0x1e1822, cloth: 0x649e88, hairStyle: 'curls', iris: 0x3a2a20, lips: 0x93443f, face: [10.5, 13.5, 0.36], eye: 2, brow: 1, outfit: 'vest', glasses: true, lashes: true },
  genaro: { skin: 0xdca878, hair: 0x7c4a28, cloth: 0xc8983c, hairStyle: 'curls', iris: 0x5a4a2a, lips: 0xa85a50, face: [12, 13.5, 0.2], eye: 3, brow: 2, outfit: 'suit', moustache: 'pencil' },
  irina: { skin: 0xf2d2c0, hair: 0xc2c0cc, cloth: 0x70529a, hairStyle: 'updo', iris: 0x6a8aa8, lips: 0x9a4a5c, face: [10, 15, 0.5], eye: 1, brow: 1, outfit: 'lace', wrinkles: true, lashes: true },
  lazaro: { skin: 0x7c4e34, hair: 0x1c171e, cloth: 0x4a465c, hairStyle: 'crop', iris: 0x2e2018, lips: 0x7e4038, face: [11, 14.5, 0.28], eye: 2, brow: 2, outfit: 'coat', beard: true },
  noemia: { skin: 0xecbfa4, hair: 0xb2aeba, cloth: 0xa04462, hairStyle: 'waves', iris: 0x5a6a4a, lips: 0xb04a58, face: [11.5, 13.5, 0.26], eye: 2, brow: 1, outfit: 'gown', wrinkles: true, lashes: true, earrings: 0xf3ead8 },
  tome: { skin: 0xd09a70, hair: 0x6e4226, cloth: 0x7e8e42, hairStyle: 'messy', iris: 0x4a6a3a, lips: 0xa4604e, face: [10, 13, 0.38], eye: 3, brow: 1, outfit: 'braces', freckles: true },
};

export const TRAIN_GREETINGS: Record<string, string[]> = {
  celeste: ['Repare como o vagão balança. Quem cai aqui cai para a esquerda.', 'Trabalhei vinte anos sem rede. Nunca senti medo de altura. De gente, sim.', 'Confiança é soltar a barra. Hoje eu não soltaria.', 'Já vi queda ensaiada e queda empurrada. O barulho é diferente.', 'Falta um salto. Não olhe para baixo.'],
  heitor: ['O Noturno nunca atrasou. Esta viagem está testando a minha paciência.', 'Risquei um nome da lista de passageiros. A lista ficou torta.', 'Cada porta deste trem tem um número. Cada pessoa devia ter um também.', 'Estamos no horário. É a única coisa que está no lugar.', 'Chegamos amanhã. Eu gostaria que chegássemos todos.'],
  olivia: ['Bom dia. Ponto. Assunto: a noite. Ponto.', 'Mandei três telegramas. Nenhum respondeu. Isso também é resposta.', 'Gente fala demais quando tem medo. Eu corto.', 'Última linha livre. Use bem.', 'Mensagem final. Não erre o nome.'],
  genaro: ['Posso lhe oferecer um pente, um canivete ou uma opinião. A opinião é grátis.', 'Hoje ninguém compra nada. Nem desculpa.', 'Eu sei quando o cliente mente. Ele elogia o produto.', 'Estou com a mala cheia e o vagão vazio. Mau negócio.', 'Última oferta do dia: a verdade. Leve antes que acabe.'],
  irina: ['Sente. Não, desse lado. Eu jogo com as pretas.', 'Perdemos uma peça. A questão é quem queria a troca.', 'O adversário acha que está três lances à frente. Está dois.', 'Final de partida. Os reis começam a andar.', 'Xeque é aviso. Hoje é outra palavra.'],
  lazaro: ['Lázaro, serviços funerários. Relaxe, estou de folga.', 'Fechei mais um par de olhos. Ofício é ofício. Mas este eu conhecia.', 'Os mortos não me dão trabalho. Os parentes, sim.', 'Tenho medidas de cabeça para todos aqui. Desculpe. Hábito.', 'Quero muito não trabalhar amanhã.'],
  noemia: ['Você está comendo direito? Ninguém come direito numa viagem destas.', 'Já fiquei viúva em março, em junho e em dezembro. A gente nunca acerta a roupa.', 'Fiz chá para oito. Tive de jogar um resto fora.', 'Não gosto de acusar ninguém. Mas gosto menos de enterrar.', 'Se for eu hoje, as joias são falsas. Avise a minha irmã.'],
  tome: ['Bilhete? Tenho sim! Está... em algum lugar.', 'O carvão não mente. Quem mexe nele fica com a mão preta.', 'Não dormi. Lá na frente a gente ouve o trem inteiro.', 'Se pararem o trem, eu pulo. Não fiz nada, mas pulo.', 'Chefe disse que depois da serra é só descida. Tomara.'],
};

export const TRAIN_ALIBIS: Record<string, [string, string]> = {
  celeste: ['"Estava {onde}. Ninguém na outra barra."', '"Estava {onde}, com {com}. Ninguém soltou ninguém."'],
  heitor: ['"Encontrava-me {onde}, em ronda. Sem companhia."', '"Encontrava-me {onde}, com {com}. Consta da minha folha."'],
  olivia: ['"{onde}. Ponto. Ninguém mais. Ponto."', '"{onde}. Ponto. Com {com}. Ponto."'],
  genaro: ['"Estava {onde}, arrumando o mostruário. Nenhum cliente, nenhuma testemunha."', '"Estava {onde} com {com}. Quase fechei uma venda!"'],
  irina: ['"Fiquei {onde}, jogando contra mim. Empatei."', '"Fiquei {onde}, com {com}. Movemos poucas peças."'],
  lazaro: ['"Estava {onde}, no maior sossego. O meu público não reclama."', '"Estava {onde} com {com}. Vivos, todos. Conferi."'],
  noemia: ['"Estava {onde}, com as minhas lembranças. São três."', '"Estava {onde}, com {com}. Foi até agradável, Deus me perdoe."'],
  tome: ['"Eu tava {onde}! Só eu. Eu sei, parece ruim."', '"Eu tava {onde} com {com}, pode perguntar!"'],
};

export const TRAIN_NOTHING: Record<string, string> = {
  celeste: '"Nada. E eu durmo leve, por ofício."', heitor: '"Nenhuma ocorrência. Está assim na minha folha."', olivia: '"Sem sinal. Ponto."',
  genaro: '"Não vi nada. E olhe que eu vendo óculos."', irina: '"Não vi o lance. Só o resultado."', lazaro: '"Nada. Dormi como um cliente."',
  noemia: '"Nada, meu bem. Com este barulho de trilho, quem ouve?"', tome: '"Nada! Com a caldeira roncando, só se gritassem."',
};

export const TRAIN_HAIL: Record<string, string> = {
  celeste: 'Aqui, depressa.', heitor: 'Um instante, por favor.', olivia: 'Urgente. Venha.', genaro: 'Psst! Interessa?',
  irina: 'É a sua vez.', lazaro: 'Ainda entre nós?', noemia: 'Venha cá, meu bem.', tome: 'Ô, espera!',
};

export const TRAIN_KEEPSAKES: Record<string, string> = {
  celeste: 'Magnésio em pó, sapatilhas gastas e um cartaz com dois nomes. Um foi cortado.', heitor: 'Doze relógios de bolso, todos na mesma hora.',
  olivia: 'Um maço de telegramas nunca enviados, todos para o mesmo endereço.', genaro: 'Amostras de tudo e, no fundo, um diploma de medicina incompleto.',
  irina: 'Um tabuleiro de viagem com a mesma posição colada com cera.', lazaro: 'Uma fita métrica, um terno infantil e um caderno de piadas.',
  noemia: 'Três alianças na mesma corrente e três atestados de óbito.', tome: 'Um boné queimado, um pão duro e uma carta que ele não sabe ler.',
};

export const TRAIN_BELONGINGS: Record<string, string[]> = {
  celeste: ['Uma sapatilha de lona, com resina na sola.', 'Um punhado de magnésio embrulhado em papel.', 'Meio cartaz de circo. O outro nome foi cortado a tesoura.', 'Uma faixa de punho, lavada muitas vezes.', 'Um desenho a lápis com alturas e distâncias.'],
  heitor: ['Um apito de metal, polido.', 'Um relógio de bolso, certo até no segundo.', 'Uma folha de ronda com uma hora em branco.', 'Um picotador de bilhetes.', 'Um botão com uma roda alada.'],
  olivia: ['Uma tira de papel com pontos e traços.', 'Um telegrama sem destinatário.', 'Um lápis atrás do qual falta uma orelha, de tão mordido.', 'Um par de óculos de aro fino.', 'Um cartão com o alfabeto de Morse. Uma letra está circulada.'],
  genaro: ['Um cartão: "Genaro, tudo para todos".', 'Um pente de amostra, com o preço riscado três vezes.', 'Um vidrinho de perfume, quase só água.', 'Um catálogo com uma página arrancada.', 'Um recibo de penhor de um estetoscópio.'],
  irina: ['Um peão de marfim, com a base gasta.', 'Um caderno de lances. O último está sem resposta.', 'Um bispo preto, lascado.', 'Um xale roxo, desses de noite longa.', 'Um recorte sobre um torneio abandonado no meio.'],
  lazaro: ['Uma fita métrica, dessas de alfaiate.', 'Um cartão de visita com borda preta e uma piada no verso.', 'Um par de moedas, polidas de tanto uso.', 'Um cravo branco, ainda fresco.', 'Uma lista de nomes com alturas ao lado.'],
  noemia: ['Uma aliança presa numa corrente fina.', 'Um saquinho de chá, com uma etiqueta escrita à mão.', 'Um lenço bordado com três iniciais diferentes.', 'Uma foto de casamento. O noivo foi recortado.', 'Um frasco de sais, pela metade.'],
  tome: ['Um boné chamuscado.', 'Um pedaço de carvão, embrulhado como se fosse joia.', 'Um bilhete de trem de outra pessoa.', 'Uma carta dobrada, com marcas de dedo preto.', 'Um estilingue.'],
};

const at = (room: string, piece: string, doing: string, mutter: string): Haunt => ({ room, piece, doing, mutter });
export const TRAIN_ROUTINES: Record<string, [Haunt, Haunt, Haunt]> = {
  celeste: [at('mirador', 'armchair', 'olha os trilhos fugindo', 'Daqui não tem rede.'), at('saloon', 'stool', 'equilibra um copo na borda do balcão', 'Três segundos. Quatro.'), at('parcels', 'crate', 'mede com os olhos a altura das caixas', 'Dava para saltar.')],
  heitor: [at('purser', 'desk', 'acerta doze relógios, um por um', 'Seis e quatorze. Seis e quatorze.'), at('diner', 'tableDining', 'confere os lugares à mesa', 'Oito talheres. Por enquanto.'), at('third', 'trainSeat', 'conta bancos vazios e anota', 'Vazio. Vazio. Vazio.')],
  olivia: [at('mail', 'mailRack', 'separa cartas que ninguém veio buscar', 'Devolver. Devolver. Devolver.'), at('reading', 'tableRead', 'bate pontos e traços na mesa', 'Traço. Ponto. Nada.'), at('clinic', 'medCabinet', 'procura algo para dor de cabeça', 'Uma dose. Ponto.')],
  genaro: [at('saloon', 'armchair', 'arruma o mostruário sobre o joelho', 'O pente fica na frente. Sempre.'), at('third', 'trainSeat', 'ensaia uma venda para ninguém', 'E leva dois pelo preço de um!'), at('galley', 'counter', 'tenta trocar um canivete por um café', 'Negócio fechado?')],
  irina: [at('reading', 'tableRead', 'move uma peça e vira o tabuleiro', 'Eu não devia ter feito isso.'), at('mirador', 'armchair', 'joga sem tabuleiro, de olhos fechados', 'Cavalo. Não. Torre.'), at('sleeperB', 'bed', 'anota lances na margem de um jornal', 'Mate em nove, se ele errar.')],
  lazaro: [at('parcels', 'crate', 'bate de leve numa caixa comprida', 'Carvalho. Bom gosto.'), at('diner', 'tableDining', 'conta uma piada para a cadeira vazia', 'E então o morto levantou...'), at('linen', 'wardrobe', 'dobra lençóis com muito cuidado', 'Canto com canto.')],
  noemia: [at('sleeperA', 'bed', 'arruma a cama de outra pessoa', 'Assim você pega frio.'), at('galley', 'stove', 'prepara um chá que ninguém pediu', 'Duas colheres. Três, hoje.'), at('reading', 'armchair', 'lê a página dos óbitos', 'Este eu conhecia.')],
  tome: [at('tender', 'coal', 'empilha carvão sem precisar', 'Assim ninguém me pergunta nada.'), at('freight', 'crate', 'cochila entre as caixas', 'Não tô dormindo.'), at('galley', 'tableDining', 'come depressa, de pé', 'Ninguém viu.')],
};

const say = (v: Voice): Voice => v;
export const TRAIN_VOICES: Record<string, Voice> = {
  celeste: say({
    arrival: ['O trem faz a curva, e todo mundo procura onde segurar. Repare em quem não procura.', 'Ganhei a passagem num envelope sem remetente. Aceitei. Sempre fui de pular primeiro.'],
    later: ['Hoje de manhã contei as mãos à mesa. Estavam firmes demais.', 'Andei pelo trem todo, no escuro, só no equilíbrio. Não fui a única.', 'O corpo avisa antes da cabeça. O meu está avisando.', 'Quando um parceiro erra o tempo, não dá para consertar no ar.'],
    again: ['Mais uma volta?', 'De novo na barra. Vamos.'],
    alone: ['{onde}. Sem parceiro. Estou acostumada.', 'Eu estava {onde}, treinando o equilíbrio. Ninguém viu. Nem precisava.'],
    together: ['{onde}, com {com}. Ficamos onde dava para sentir a curva.', 'Com {com}, {onde}. Se alguém tivesse caído, eu teria ouvido.'],
    nothing: ['Só o trilho. Ele tem um ritmo, e ninguém saiu dele.', 'Nenhum passo fora do tempo.'],
    suspect: ['{nome} segura em tudo antes de andar. Isso é medo de quê?', 'Eu não daria a mão para {nome}.', '{nome} não olha para baixo. Olha para os lados.', 'Se fosse número de circo, {nome} seria quem solta.'],
    closed: ['Você me deixou cair uma vez. Não há segunda.', 'Sem rede, sem conversa.'],
    allyYes: ['Então é isto: você segura, eu salto.'], allyNo: ['Ainda não sei se você segura.', 'Primeiro quero ver você pular.'],
    firm: ['{outro} perdeu o tempo da história. Eu, não.', 'Conte os passos. Os meus batem.'],
    council: ['Solto a mão de {nome}.', '{nome}. E sem rede.'], mutter: ['Um, dois, e...', 'Não olhe para baixo.', 'O balanço mudou.'],
  }),
  heitor: say({
    arrival: ['Passagem, por favor. Obrigado. Pura formalidade: a sua não diz quem pagou.', 'Vinte e dois anos neste trem. Nunca levei oito convidados e nenhum anfitrião.'],
    later: ['Às duas e dez havia uma luz acesa que não consta da ronda.', 'Uma porta entre os vagões ficou mal fechada. Eu fecho todas.', 'Perdi uma chave. Quer dizer: alguém achou.', 'A folha de hoje está rasurada. Nunca rasurei uma folha.'],
    again: ['Já conversamos às nove e quinze.', 'Pois não. De novo.'],
    alone: ['Ronda noturna, {onde}. O chefe do trem trabalha sem companhia.', '{onde}. Das onze em diante. Pode anotar a hora, mas não há quem confirme.'],
    together: ['{onde}, com {com}. Registrei a entrada e a saída.', 'Estive {onde}, na companhia de {com}. Às onze em ponto.'],
    nothing: ['Nada fora do horário.', 'Noite regular. Regular até demais.'],
    suspect: ['{nome} nunca está no vagão que consta da lista.', 'Pedi o bilhete de {nome}. A mão tremeu.', 'Se eu pudesse parar este trem, seria por causa de {nome}.', '{nome} perguntou a que horas eu durmo.'],
    closed: ['Dirija-se ao guichê.', 'Estou em serviço. Para você, estarei sempre.'],
    allyYes: ['Combinado. Às sete, no meu vagão. Não se atrase.'], allyNo: ['O regulamento não prevê alianças.', 'Confiança se ganha com pontualidade.'],
    firm: ['O meu relato tem hora e minuto. O de {outro}, não.', 'Erro de {outro}. Eu não cometo erros de horário.'],
    council: ['Desembarque imediato: {nome}.', '{nome}. Próxima parada.'], mutter: ['Atrasado. Impossível.', 'Porta sete, fechada. Porta oito...', 'Quem mexeu no meu apito?'],
  }),
  olivia: say({
    arrival: ['Olívia. Telégrafo. Falo pouco. Ponto.', 'Recebi a passagem por telegrama. Sem remetente. Isso não existe. Ponto.'],
    later: ['Linha muda desde a serra. Alguém cortou ou alguém pagou.', 'Alguém usou o meu aparelho de noite. A chave estava morna.', 'Ouvi batidas na parede. Não era código. Era nervoso.', 'Transcrevi as conversas do café. Duas não fecham.'],
    again: ['Repita. Câmbio.', 'Mensagem recebida duas vezes. Por quê?'],
    alone: ['{onde}. Só eu. Fim da mensagem.', 'Local: {onde}. Testemunhas: zero. Lamento. Ponto.'],
    together: ['Local: {onde}. Presentes: {com}. Ponto.', 'Noite inteira {onde}. Ponto. Comigo: {com}. Ponto.'],
    nothing: ['Silêncio na linha.', 'Nada recebido. Ponto.'],
    suspect: ['{nome}. Ponto. Não me peça para explicar.', '{nome} fala muito e informa pouco.', 'Entre uma frase e outra de {nome}, falta uma linha.', '{nome} perguntou se o telégrafo guarda cópia.'],
    closed: ['Linha ocupada.', 'Mensagem recusada. Devolver ao remetente.'],
    allyYes: ['Aceito. Ponto. Não me faça repetir.'], allyNo: ['Sinal fraco. Tente mais tarde.', 'Ainda não. Ponto.'],
    firm: ['Transmiti certo. {outro} recebeu errado.', 'Mantenho cada palavra. São poucas.'],
    council: ['{nome}. Ponto final.', 'Urgente: {nome}. Ponto.'], mutter: ['Traço, traço, ponto...', 'Quem cortou a linha?', 'Sem resposta.'],
  }),
  genaro: say({
    arrival: ['Genaro, às suas ordens! Pente, navalha, elixir, conversa. O que falta na sua mala?', 'Viagem de graça, e ainda por cima jantar? Eu vendo. Sei quando estão me vendendo.'],
    later: ['Vendi um lenço de manhã. À tarde, acharam um igual onde não devia. Não me olhe assim.', 'Todo mundo aqui tem preço. O problema é quem já foi comprado.', 'Ofereci um elixir para os nervos. Acabou o estoque.', 'Quem não pechincha tem pressa. Repare em quem tem pressa.'],
    again: ['Cliente que volta é cliente satisfeito!', 'Esqueceu alguma coisa? Ou eu esqueci?'],
    alone: ['{onde}, eu e a minha mala. Ela é boa ouvinte e péssima testemunha.', 'Ninguém comigo, {onde}. Se quiser, vendo a você uma história melhor.'],
    together: ['{onde}! Com {com}. Dei desconto para todo mundo.', 'Eu e {com}, {onde}. Mostrei o catálogo inteiro. Duas vezes.'],
    nothing: ['Nada, infelizmente. Informação é o que mais vende.', 'Dormi. É o único produto que ninguém me devolve.'],
    suspect: ['{nome} comprou uma navalha e pediu para eu esquecer. Esqueci. Agora lembrei.', 'Eu não venderia fiado para {nome}.', '{nome} elogia demais. Quem elogia quer levar de graça.', 'Conheço embalagem bonita com coisa estragada dentro. {nome}.'],
    closed: ['A loja está fechada. Para você, faliu.', 'Não aceito devolução nem conversa.'],
    allyYes: ['Negócio fechado! Aperte aqui.'], allyNo: ['Sem garantia, eu não compro.', 'Qual é a sua oferta? Não, a verdadeira.'],
    firm: ['{outro} está vendendo gato por lebre. Confira a etiqueta.', 'Mantenho o preço e a história.'],
    council: ['Por mim, leva-se {nome}. Sem troca.', '{nome}. Liquidação total.'], mutter: ['Cadê a navalha número três?', 'Doze pentes. Eram treze.', 'Sorria, Genaro. Sorria.'],
  }),
  irina: say({
    arrival: ['Oito peças e um tabuleiro comprido. Interessante. Alguém já fez o primeiro lance.', 'Não vim pela viagem. Vim porque o convite tinha um problema de xadrez no verso.'],
    later: ['Quem mata uma peça se expõe no quadrado em que ela estava.', 'Refiz a noite no tabuleiro. Em todas as versões, alguém passa por dentro de outro.', 'Três pessoas aqui jogam com as brancas e fingem que não.', 'Sacrificaram alguém. Sacrifício tem propósito.'],
    again: ['Repetição de lances. Três vezes, e é empate.', 'Você volta para o mesmo quadrado. Curioso.'],
    alone: ['{onde}. Joguei comigo até o sono. Não recomendo o adversário.', 'Nenhum parceiro. {onde}. Sei que enfraquece a minha posição.'],
    together: ['{onde}, com {com}. Uma abertura lenta, sem trocas.', 'A noite toda {onde}, com {com}. Eu teria visto qualquer lance.'],
    nothing: ['Nada no tabuleiro. Ou não enxerguei, o que é pior.', 'Silêncio. O tipo que vem antes de uma combinação.'],
    suspect: ['{nome} responde antes de eu terminar o lance.', 'Se eu fosse trocar uma peça, seria {nome}.', '{nome} defende um ponto que ninguém atacou.', 'Observe {nome}. Cede território sem reclamar.'],
    closed: ['Abandono esta partida.', 'Não jogo com quem vira o tabuleiro.'],
    allyYes: ['Jogaremos do mesmo lado. Por ora.'], allyNo: ['Ainda não vi a sua abertura.', 'Aliança é peça pesada. Não a desenvolvo cedo.'],
    firm: ['{outro} moveu a peça errada. A minha está onde deixei.', 'Anotei todos os lances. Confira.'],
    council: ['{nome}. Xeque.', 'Retiro {nome} do tabuleiro.'], mutter: ['Cavalo toma... não.', 'Quem moveu o meu bispo?', 'Nove lances.'],
  }),
  lazaro: say({
    arrival: ['Boas-vindas a bordo. Lázaro. Sim, como aquele. Não, não volto.', 'Me mandaram uma passagem e uma encomenda: oito caixões. Achei que era para revender.'],
    later: ['Alguém me perguntou quanto tempo leva. Quanto tempo leva o quê, eu disse. A pessoa riu.', 'Preparei quem se foi. Estava sereno. Conhecia quem chegou perto.', 'Abriram uma das minhas caixas. Só para ver se cabia alguém, espero.', 'Rir ajuda. Hoje eu ri só com metade da boca.'],
    again: ['Voltou! Isso, no meu ramo, é raro.', 'Ainda respirando? Ótimo, ótimo.'],
    alone: ['{onde}. Ninguém vivo por perto. Nem morto, que eu saiba.', 'Eu estava {onde}, contando piada para a lanterna. Ela já sabia o fim.'],
    together: ['{onde}, com {com}. Todos respirando, palavra de profissional.', 'Passei a noite {onde}, com {com}. Contei aquela do coveiro. Ninguém riu.'],
    nothing: ['Nada. E eu tenho ouvido para última palavra.', 'Uma noite morta. Com perdão da expressão.'],
    suspect: ['{nome} não fez nenhuma pergunta sobre o corpo. Todo mundo faz.', 'Eu já tirei as medidas de {nome}. Por precaução.', '{nome} lavou as mãos como quem trabalha comigo.', 'De todos aqui, {nome} é quem menos olha para as caixas.'],
    closed: ['Falo com os mortos antes de falar com você.', 'Hoje não. Nem com desconto.'],
    allyYes: ['Fechado. Até que a morte nos separe, e eu faço preço bom.'], allyNo: ['Calma. No meu ofício ninguém tem pressa.', 'Conte uma piada primeiro. Preciso saber quem você é.'],
    firm: ['{outro} enterrou a verdade em cova rasa.', 'A minha história está bem fechada. Oito parafusos.'],
    council: ['Sinto muito, {nome}. É o meu trabalho dizer isso.', '{nome}. Descanse em paz, mas lá fora.'], mutter: ['Um e setenta e dois...', 'Essa do coveiro é boa.', 'Quem abriu esta tampa?'],
  }),
  noemia: say({
    arrival: ['Que bom ver um rosto novo. Os que eu conhecia já se foram.', 'Uma passagem de presente! Meu segundo marido também me dava surpresas. Ele durou pouco.'],
    later: ['Deixei chá na porta de todos. Uma xícara voltou cheia e fria.', 'Sonhei com os três. Estavam no mesmo vagão, conversando.', 'Alguém chorou de noite, baixinho. Não fui eu. Eu sei como eu choro.', 'A gente se acostuma com cadeira vazia. Não devia.'],
    again: ['Voltou para o chá?', 'Diga, meu bem. Não tenha pressa.'],
    alone: ['Fiquei {onde}. Sem ninguém. É como eu sei ficar.', '{onde}, meu bem, rezando pelos meus três. Eles podem confirmar.'],
    together: ['{onde}, com {com}. Dividi uma manta.', 'Com {com}, {onde}. Falamos dos mortos e rimos um pouco.'],
    nothing: ['Nada. Tomei as minhas gotas.', 'Só os trilhos. Parecem alguém contando.'],
    suspect: ['{nome} me lembra o meu primeiro marido. Ele também tinha resposta para tudo.', 'Ofereci chá a {nome}. Cheirou antes de beber. Quem faz isso?', 'Não é maldade minha, mas {nome} sorri na hora errada.', '{nome} me perguntou como foi que eles morreram. Os três. Com detalhes.'],
    closed: ['Meu chá acabou.', 'Eu sou gentil, não sou boba.'],
    allyYes: ['Claro, meu bem. Mas cuide-se: quem fica do meu lado não dura.'], allyNo: ['Devagar. Já me apressei três vezes.', 'Ainda estou olhando para as suas mãos.'],
    firm: ['{outro} deve ter sonhado. Acontece.', 'Já respondi isso a três delegados. A história nunca mudou.'],
    council: ['Com pena, com muita pena: {nome}.', '{nome}. Eu levo flores.'], mutter: ['Açúcar para dois... não.', 'Março, junho, dezembro.', 'Coitadinho.'],
  }),
  tome: say({
    arrival: ['Oi! Eu trabalho aqui. Quase. O foguista deixou.', 'Não conta para o chefe que eu tô sem bilhete? Obrigado. Você é legal.'],
    later: ['Tinha marca de pé no carvão. Não era minha. A minha é menor.', 'O foguista sumiu na outra parada e ninguém perguntou dele.', 'De noite o trem fica mais pesado de um lado. Juro.', 'Ouvi alguém chamar o meu nome. Ninguém aqui sabia o meu nome.'],
    again: ['Fiz alguma coisa?', 'Oi de novo!'],
    alone: ['{onde}. Só eu. Ninguém nunca acredita em mim mesmo.', 'Tava {onde}, escondido. Não de vocês! Do chefe.'],
    together: ['{onde}, com {com}! Até dividimos um pão.', 'Eu e {com}, {onde}. Foi a melhor parte da viagem.'],
    nothing: ['Nada. Eu tapei o ouvido, pra falar a verdade.', 'Só o apito. E o apito fui eu, desculpa.'],
    suspect: ['{nome} me deu uma moeda pra eu não contar. Não contar o quê, eu não sei!', 'Eu desço do trem andando se {nome} vier pra frente.', '{nome} sabe abrir a porta dos vagões por fora. Eu vi.', 'O carvão tava remexido. {nome} tava com a unha preta.'],
    closed: ['O chefe disse pra eu não falar com você.', 'Não quero. Me deixa.'],
    allyYes: ['Sério? Comigo? Combinado!'], allyNo: ['Não sei... da última vez me deixaram na estação.', 'E se você contar pro chefe?'],
    firm: ['Não fui eu que mudei a história! Foi {outro}!', 'Eu posso não saber ler, mas sei onde eu tava.'],
    council: ['Acho que... {nome}. Desculpa.', '{nome}! Pronto, falei.'], mutter: ['Ninguém me viu. Ninguém me viu.', 'Mais duas pás.', 'Que fome.'],
  }),
};

export const TRAIN_MOTIVES: Record<string, Motive> = {
  celeste: { caught: 'Muito bem. Você contou o tempo certo.', triumph: 'Ninguém olha para cima. Nunca olharam.', mood: 'angry', grudges: [
    { title: 'A rede vendida', art: 'stage', hint: 'O circo era de Velhart. A rede também. Até ele vender a rede.', memory: ['O circo dava prejuízo. Velhart vendeu a rede de segurança e não avisou ninguém.', 'Meu parceiro soltou a barra às nove e quarenta. Eu ainda sinto a mão dele.'], farewell: 'Ele fechou os olhos antes de cair. Eu nunca mais fechei os meus.' },
    { title: 'O cartaz cortado', art: 'contract', hint: 'Assinei um contrato com ele aos quinze anos. Não li. Quem lê, aos quinze?', memory: ['Aos quinze, assinei vinte anos de trabalho. Velhart disse que era um autógrafo.', 'Quando quis sair, ele mostrou a multa. Era maior do que tudo o que eu ganharia na vida.'], farewell: 'Saí pela janela do camarim, num dia de chuva. Hoje saio pela porta.' },
  ] },
  heitor: { caught: 'Às dezenove e dois, descoberto. Anote.', triumph: 'Chegamos no horário. Era só o que eu tinha prometido.', mood: 'neutral', grudges: [
    { title: 'O desvio das dez e seis', art: 'train', hint: 'Houve um acidente nesta linha. O relatório diz erro de sinal. O relatório foi comprado.', memory: ['Velhart economizou nos freios. Às dez e seis, dois trens ocupavam o mesmo trilho.', 'Ele me pagou para escrever "erro de sinal". Havia quarenta pessoas no outro trem.'], farewell: 'Dou corda em doze relógios toda manhã. Nenhum volta para as dez e seis.' },
    { title: 'O filho do maquinista', art: 'grave', hint: 'Meu filho trabalhava na caldeira. Ele pediu uma peça nova. Três vezes.', memory: ['Meu filho escreveu três cartas pedindo uma válvula nova. Velhart respondeu com um calendário.', 'A caldeira cedeu na subida da serra. O calendário ainda estava na parede.'], farewell: 'Ele teria trinta anos. Eu sei o dia e a hora.' },
  ] },
  olivia: { caught: 'Recebido. Ponto.', triumph: 'Cortei a linha no primeiro dia. Ninguém verificou. Ponto.', mood: 'neutral', grudges: [
    { title: 'O telegrama retido', art: 'marina', hint: 'Transmiti um aviso de incêndio, uma vez. Mandaram segurar.', memory: ['Recebi: "Fogo na fábrica. Mandem ajuda." Velhart mandou reter a mensagem até vender as ações.', 'Segurei por quarenta minutos. Ponto. Depois não havia mais quem ajudar. Ponto.'], farewell: 'Última mensagem. Destinatário: todos. Texto: perdão. Ponto.' },
    { title: 'A voz do outro lado', art: 'darkroom', hint: 'Conheci alguém pela linha. Só por código. Trabalhava para Velhart.', memory: ['Durante dois anos, conversei por código com alguém do escritório de Velhart. Nunca vi o rosto.', 'Um dia ele transmitiu: "ele sabe". A linha parou no meio de uma letra.'], farewell: 'Era um V. Passei anos tentando terminar a palavra.' },
  ] },
  genaro: { caught: 'Ora, você leu as letras miúdas.', triumph: 'Vendi a vocês a história inteira, e ninguém pediu o recibo.', mood: 'smile', grudges: [
    { title: 'O elixir', art: 'rosa', hint: 'Já vendi um tônico dele. Vendi muito bem. Esse é o problema.', memory: ['Vendi o tônico de Velhart em trinta e duas vilas. Eu sorria, e as mães compravam.', 'Era água com corante. Voltei a uma das vilas. Não havia mais crianças na praça.'], farewell: 'Guardei um frasco. Nunca tive coragem de jogar fora, nem de beber.' },
    { title: 'O diploma penhorado', art: 'contract', hint: 'Eu ia ser médico. Faltava um ano. Velhart comprou a minha dívida.', memory: ['Faltava um ano para eu ser médico. Velhart comprou a minha dívida e cobrou no dia seguinte.', 'Penhorei o estetoscópio. Meu pai morreu de uma coisa que eu já sabia tratar.'], farewell: 'Aprendi a vender de tudo. Ainda sei o que ele tinha.' },
  ] },
  irina: { caught: 'Abandono. Boa partida.', triumph: 'Mate. Vocês ainda olhavam para os peões.', mood: 'neutral', grudges: [
    { title: 'A partida comprada', art: 'bento', hint: 'Joguei uma final, há muitos anos. Velhart apostou contra mim.', memory: ['Na final, Velhart apostou contra mim. Na véspera, levou o meu filho para "um passeio".', 'Perdi em nove lances. Ele devolveu o menino e ficou com o dinheiro. Nunca mais me deixaram jogar.'], farewell: 'O lance certo era cavalo. Eu sabia. Eu sempre soube.' },
    { title: 'A correspondência', art: 'helena', hint: 'Jogava por carta com um prisioneiro. As cartas passavam por Velhart.', memory: ['Joguei por carta com um preso político durante seis anos. Era tudo o que ele tinha.', 'Velhart lia as cartas e vendeu os lances como código. Fuzilaram um homem por causa de um roque.'], farewell: 'A última carta dele dizia: "sua vez".' },
  ] },
  lazaro: { caught: 'Finalmente alguém riu no lugar certo.', triumph: 'A graça era esta: as caixas eram mesmo para vocês.', mood: 'smile', grudges: [
    { title: 'Os caixões vazios', art: 'grave', hint: 'Velhart me encomendou caixões, uma vez. Mandou enterrar vazios.', memory: ['Velhart encomendou doze caixões para os operários. Mandou enterrar vazios e calar a boca.', 'As famílias choraram em cima de tábua. Eu estava ao lado, de chapéu na mão.'], farewell: 'Faz nove anos que só conto piada. É para não contar o resto.' },
    { title: 'O terno pequeno', art: 'ward', hint: 'Há um terno de criança na minha mala. Não é mostruário.', memory: ['Meu menino ficou doente no inverno em que Velhart fechou o hospital.', 'Eu preparo os filhos dos outros. Não deixei ninguém preparar o meu.'], farewell: 'Ele ria de todas. Até da do coveiro.' },
  ] },
  noemia: { caught: 'Ah, meu bem. Até hoje, só você perguntou direito.', triumph: 'Ninguém desconfia de quem serve o chá.', mood: 'sad', grudges: [
    { title: 'O terceiro marido', art: 'wedding', hint: 'Os dois primeiros foram o destino. O terceiro trabalhava para Velhart.', memory: ['Meu terceiro marido cuidava dos livros de Velhart. Um dia achou uma conta que não fechava.', 'Disseram que foi o coração. Ele tinha trinta e oito anos e subia escada assobiando.'], farewell: 'Os outros dois eu chorei. Este eu esperei.' },
    { title: 'O seguro', art: 'contract', hint: 'Velhart me pagou um seguro de vida. Duas vezes. Acha normal?', memory: ['Velhart me casou com um sócio dele, e o sócio morreu. Depois me casou com outro.', 'Os dois seguros foram para ele. Eu recebi flores e a fama de dar azar.'], farewell: 'Não dou azar, meu bem. Só me casaram com gente marcada.' },
  ] },
  tome: { caught: 'Eu sabia que você ia ver a minha mão preta.', triumph: 'Todo mundo me deu pão. Ninguém me perguntou por quê.', mood: 'angry', grudges: [
    { title: 'O portão fechado', art: 'marina', hint: 'Minha mãe trabalhava na fábrica dele. Aquela que queimou.', memory: ['Minha mãe me deixou no portão e disse "já volto". O portão era trancado por fora, por segurança.', 'Eu tinha seis anos. Fiquei segurando a grade até ela esquentar.'], farewell: 'A carta que eu não sei ler é dela. Alguém lê pra mim?' },
    { title: 'O orfanato de inverno', art: 'cassia', hint: 'Cresci num orfanato com o nome dele na porta.', memory: ['O orfanato tinha o nome de Velhart na porta. Ele vinha uma vez por ano, com o fotógrafo.', 'Davam casacos para a foto. Depois recolhiam os casacos.'], farewell: 'Eu não queria o trem. Queria o casaco.' },
  ] },
};
