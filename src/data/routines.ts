import { TRAIN_ROUTINES } from './train/cast';
/**
 * O que cada hóspede faz quando ninguém o interroga: manhã, tarde e fim do
 * dia. É retrato da pessoa, nunca pista: o papel não entra aqui.
 */
export interface Haunt {
  room: string;
  /** Peça da mobília onde a pessoa para (ver `layout.ts`). */
  piece: string;
  /** Completa a frase "Rosa ...". */
  doing: string;
  /** Dito para si, quando o jogador entra no cômodo. */
  mutter: string;
}

const at = (room: string, piece: string, doing: string, mutter: string): Haunt => ({ room, piece, doing, mutter });

export const ROUTINES: Record<string, [Haunt, Haunt, Haunt]> = {
  helena: [
    at('library', 'tableRead', 'lê a mesma página há meia hora', 'Esta frase estava aqui ontem?'),
    at('gallery', 'bench', 'conta os retratos da parede', 'Dezessete. Eram dezesseis.'),
    at('corridor', 'bed', 'confere se a porta tranca', 'Duas voltas. Sempre duas.'),
  ],
  bento: [
    at('hall', 'fireplace', 'conta uma história para a lareira', 'E então o bispo disse... ah, deixa.'),
    at('billiard', 'billiard', 'treina uma tacada impossível', 'Três tabelas. Quase.'),
    at('theater', 'stage', 'ensaia um brinde no palco vazio', 'Senhoras e senhores que restaram...'),
  ],
  marina: [
    at('kitchen', 'counter', 'arruma os talheres por tamanho', 'Garfo, garfo, faca... cadê a outra faca?'),
    at('greenhouse', 'seedTable', 'rega plantas que já estão encharcadas', 'Só mais um pouquinho de água.'),
    at('hall', 'clock', 'olha o relógio a cada dez segundos', 'Ainda? Ainda.'),
  ],
  davi: [
    at('garden', 'fountain', 'observa a chuva cair na fonte', 'Regular. Tudo aqui é regular demais.'),
    at('observatory', 'telescope', 'aponta o telescópio para as nuvens', 'Nada. Também é um dado.'),
    at('library', 'shelfLow', 'procura um livro fora do lugar', 'Alguém mexeu na letra M.'),
  ],
  cassia: [
    at('corridor', 'bedRed', 'dobra o mesmo lenço pela quarta vez', 'Os cantos têm de se encontrar.'),
    at('gallery', 'easel', 'julga uma pintura inacabada', 'Falta coragem no traço.'),
    at('chapel', 'pew', 'senta no último banco, de olhos abertos', 'Não estou rezando.'),
  ],
  otto: [
    at('hall', 'piano', 'testa uma nota só no piano', 'Desafinado. Eu também.'),
    at('stable', 'stall', 'escova um cavalo que não é dele', 'Você não mentiria para mim.'),
    at('kitchen', 'crate', 'carrega caixas sem que ninguém peça', 'Melhor do que ficar parado.'),
  ],
  rosa: [
    at('kitchen', 'stove', 'prova a sopa e faz uma careta', 'Falta sal. Falta gente.'),
    at('greenhouse', 'flowerbed', 'colhe arruda e guarda no avental', 'Para a soleira. Nunca se sabe.'),
    at('chapel', 'candelabra', 'acende uma vela para cada hóspede', 'Esta não quer pegar.'),
  ],
  tulio: [
    at('corridor', 'bed', 'alisa a colcha de uma cama vazia', 'Vinco às oito, vinco às dez.'),
    at('cellar', 'wineRack', 'confere as garrafas uma a uma', 'O senhor Velhart notaria a falta.'),
    at('council', 'councilTable', 'põe a mesa para o Conselho', 'Oito lugares. Por hábito.'),
  ],
  amalia: [
    at('theater', 'stage', 'mexe os lábios sem som', 'Aqui entrava a orquestra.'),
    at('hall', 'piano', 'segue uma partitura com o dedo', 'Compasso doze. Era aqui que eu respirava.'),
    at('lake', 'bench', 'escuta a chuva no lago', 'Lá menor.'),
  ],
  inacio: [
    at('chapel', 'altar', 'endireita o altar por costume', 'Vinte anos, e ainda peço licença.'),
    at('cemetery', 'statue', 'lê nomes gastos em voz baixa', 'Este ninguém visita.'),
    at('library', 'tableRead', 'discute com um livro de teologia', 'Isso não responde nada.'),
  ],
  vicente: [
    at('gallery', 'easel', 'mede a luz com a mão aberta', 'Meio ponto a mais. Perfeito.'),
    at('lake', 'lamp', 'espera um relâmpago com a câmera pronta', 'Vamos. Agora. Agora!'),
    at('infirmary', 'medCabinet', 'revela uma foto atrás do biombo', 'Quem é esse no fundo?'),
  ],
  zilda: [
    at('infirmary', 'medCabinet', 'conta os frascos do armário', 'Um a menos que ontem. Ou contei mal.'),
    at('servants', 'tableRead', 'escreve fichas de todos os hóspedes', 'Mãos trêmulas: quatro. Interessante.'),
    at('kitchen', 'tableDining', 'cheira a comida antes de provar', 'Hábito profissional.'),
  ],
  ...TRAIN_ROUTINES,
};

/** Quando o dia não é como os outros. */
export const REACTIONS = {
  mourning: at('cemetery', 'statue', 'olha para a lápide de {nome}', 'Eu ainda tinha uma coisa para dizer.'),
  curious: at('', '', 'examina o chão onde {nome} foi {morto}', 'Não chegue perto. Ou chegue.'),
  shunned: at('observatory', 'chairFront', 'evita os outros depois do Conselho', 'Ontem quase fui eu.'),
  taken: at('', '', 'sorri para a parede', 'A noite está agradável.'),
};

export type ChatKind = 'rivals' | 'friends' | 'lovers' | 'married' | 'divorced' | 'alibi' | 'cover' | 'vote';

/** Conversas para ouvir de longe: quem fala (0 ou 1) e o quê. */
export const CHATS: Record<ChatKind, Array<[0 | 1, string]>> = {
  rivals: [[0, 'Nem finja que esqueceu.'], [1, '{Assunto}. Eu me lembro muito bem.'], [0, 'Aqui dentro a gente se cumprimenta. Lá fora, não.']],
  friends: [[0, 'Ando pensando nisso. {Assunto}.'], [1, 'Não me faça rir agora. Vão ouvir.'], [0, 'Se der errado hoje, foi bom ter você aqui.']],
  lovers: [[0, 'Solte a minha mão, pode vir alguém.'], [1, 'Que venha. {Assunto}: disso ninguém sabe.'], [0, 'Eu tenho medo por você. Só isso.']],
  married: [[0, '{Assunto}. De novo.'], [1, 'Tantos anos discutindo isso, e você escolhe hoje.'], [0, 'Se eu não disser hoje, posso não dizer nunca.']],
  divorced: [[0, 'Não vim falar de nós.'], [1, 'Nem eu. {Assunto}: isso fica para depois, como sempre.'], [0, 'Se me acontecer alguma coisa, queime as cartas.']],
  alibi: [[0, 'Para quem perguntar: eu estava {onde}, {com}.'], [1, 'E por que está me dizendo isso?'], [0, 'Porque hoje vão perguntar a você também.']],
  cover: [[0, 'Se perguntarem de mim, você não sabe de nada.'], [1, 'E onde você estava, afinal?'], [0, 'Não importa. Só não diga nada.'], [1, 'Está bem. Mas é a última vez.']],
  vote: [[0, 'Em quem você está pensando?'], [1, '{Alvo}. Não consigo explicar.'], [0, 'Fale baixo. Ainda não decidi o meu.']],
};

/** Outras conversas dos mesmos tipos, para a casa não repetir a cena. */
export const CHATS_MORE: Record<ChatKind, Array<Array<[0 | 1, string]>>> = {
  rivals: [[[0, 'Mude de lugar à mesa. Não quero olhar para você.'], [1, 'Por causa disso ainda? {Assunto}.'], [0, 'Principalmente por causa disso.']]],
  friends: [[[0, 'Lembra? {Assunto}.'], [1, 'Lembro do frio. E de você reclamando.'], [0, 'Fique perto de mim hoje.']]],
  lovers: [[[0, 'Você me evitou no café.'], [1, 'Para não olhar demais. {Assunto}, lembra?'], [0, 'Eu não penso em outra coisa.']]],
  married: [[[0, 'Não vá dormir com isso na cabeça.'], [1, '{Assunto}. Eu nem me lembrava mais.'], [0, 'Lembrava, sim. Mas venha aqui.']]],
  divorced: [[[0, 'Você ainda usa o mesmo casaco.'], [1, 'E você ainda pensa nisso: {assunto}.'], [0, 'Só quando chove.']]],
  alibi: [
    [[0, 'Vou repetir para ver se soa bem: eu estava {onde}, {com}.'], [1, 'Soa bem. Soa ensaiado.'], [0, 'É porque eu não paro de pensar nisso.']],
    [[1, 'Onde você se meteu aquela noite?'], [0, '{Onde}, {com}. Por quê?'], [1, 'Por nada. Todo mundo está perguntando.']],
  ],
  cover: [
    [[0, 'Você vai manter o que combinamos?'], [1, 'Vou. Mas ninguém me explicou o motivo.'], [0, 'É melhor para você não saber.']],
    [[0, 'Eu não estava onde disse que estava.'], [1, 'Por que está me contando?'], [0, 'Porque alguém precisa saber, se me acontecer alguma coisa.'], [1, 'Não me conte mais nada.']],
  ],
  vote: [
    [[0, 'Se a mesa fosse agora, quem saía?'], [1, 'Por mim? {Alvo}.'], [0, 'Você disse isso rápido demais.']],
    [[1, 'Vou dizer um nome, e você não vai gostar. {Alvo}.'], [0, 'Tem certeza?'], [1, 'Aqui ninguém tem certeza de nada.']],
  ],
};
