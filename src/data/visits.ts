import type { TraitKind } from './traits';
import { TRAIN_HAIL } from './train/cast';

/**
 * Falas de quem procura o jogador. Todas servem à verdade e à mentira: o texto
 * nunca muda com o papel de quem fala, só o que ele cita pode estar errado.
 */
export type VisitCause = 'council' | 'clash' | 'clue' | 'grief' | 'quiet';

/** O que se ouve antes de a pessoa chegar. */
export const HAIL: Record<string, string> = {
  helena: 'Espere.', bento: 'Ei, você!', marina: 'Ai, achei você!', davi: 'Um momento.',
  cassia: 'Você. Aqui.', otto: 'Preciso falar!', rosa: 'Psiu, vem cá.', tulio: 'Com licença.',
  amalia: 'Chegue perto.', inacio: 'Tem um minuto?', vicente: 'Não se mexa.', zilda: 'Uma palavra.',
  ...TRAIN_HAIL,
};

export const OPENERS: Record<VisitCause, string[]> = {
  council: ['Ontem havia votos com o meu nome. Quero que você ouça isto de mim.', 'Quase me mandaram embora ontem. Então escute.', 'Contei os votos de ontem. Alguns eram meus.'],
  clash: ['Soube que a minha história não bate com a de {outro}.', 'Você anda comparando o que eu disse com o que {outro} disse.', 'Entre mim e {outro}, alguém está errado. Escute o meu lado.'],
  clue: ['Vi você guardar alguma coisa agora há pouco.', 'Você achou uma pista. Talvez isto ajude.', 'Então você também anda juntando coisas do chão.'],
  grief: ['Não paro de pensar em {vitima}.', 'Se eu tivesse falado antes, talvez {vitima} estivesse à mesa.', 'A cadeira de {vitima} ainda está puxada. Não consigo calar por mais tempo.'],
  quiet: ['Prefiro falar aqui, longe dos outros.', 'Eu não ia dizer nada. Mudei de ideia.', 'Não olhe agora. Só escute.', 'Esperei você ficar longe dos outros.', 'Se perguntarem, nós falamos do tempo.'],
};

export const DEFENSE = ['Eu estava {onde}, {com}. É tudo.', 'Passei a noite {onde}, {com}. Não tenho o que esconder.', 'Anote: {onde}, {com}. A noite toda.', 'É simples: {onde}, {com}. Não há mais nada para contar.', 'Vou dizer uma vez só. {Onde}, {com}.'];
/** Contada de novo, quando se aperta. O cômodo pode não ser o mesmo. */
export const DEFENSE_AGAIN = [
  'De novo? Cheguei cedo, sentei, ouvi a chuva. {Onde}, até clarear.',
  'Do começo, então. Desci, apaguei a vela, fiquei {onde}. Só saí de manhã.',
  'Quantas vezes? {Onde}. Eu me lembro até do barulho da calha.',
];

export const REPORT = ['Devia ter dito antes: {quando} eu vi {nome} {onde}.', '{Quando} passei por uma porta aberta e vi {nome} {onde}.', 'Era {nome}, {onde}, {quando}. Eu vi.', 'Pensei muito antes de contar. {Quando}, {nome} estava {onde}.'];
export const REPORT_AGAIN = ['Eu tenho certeza. {detalhe}', 'Não vi o rosto por muito tempo, mas {detalhe_min}'];
export const REPORT_DETAIL: Record<TraitKind, Record<string, string>> = {
  hair: { escuro: 'Vi o cabelo escuro contra a janela.', castanho: 'Vi o cabelo castanho contra a janela.', grisalho: 'Vi o cabelo grisalho contra a janela.' },
  shoes: { botas: 'Reconheci o barulho das botas.', sapatos: 'Reconheci os sapatos, de sola fina.' },
  hand: { destra: 'Segurava a vela com a mão direita.', canhota: 'Segurava a vela com a mão esquerda.' },
  scent: { tabaco: 'Ficou no ar aquele cheiro de tabaco.', lavanda: 'Ficou no ar aquele cheiro de lavanda.', canela: 'Ficou no ar aquele cheiro de canela.' },
};

export const WHISPER_AGAIN: Record<TraitKind, Record<string, string>> = {
  hair: { escuro: 'Já disse: um vulto na escada, de cabelo escuro.', castanho: 'Já disse: um vulto na escada, de cabelo castanho.', grisalho: 'Já disse: um vulto na escada, de cabelo grisalho.' },
  shoes: { botas: 'Já disse: passos no corredor. Botas, com certeza.', sapatos: 'Já disse: passos no corredor. Sapatos, com certeza.' },
  hand: { destra: 'Já disse: alguém com uma vela, na mão direita.', canhota: 'Já disse: alguém com uma vela, na mão esquerda.' },
  scent: { tabaco: 'Já disse: aquele cheiro na porta. Tabaco.', lavanda: 'Já disse: aquele cheiro na porta. Lavanda.', canela: 'Já disse: aquele cheiro na porta. Canela.' },
};

export const MOTIVE = 'Melhor saber por mim do que por outra pessoa.';
export const SUSPECT_YOU = [
  'Bati na sua porta de madrugada. Ninguém abriu. Onde você estava?',
  'Você faz perguntas a todo mundo, e ninguém faz a você. Onde passou a noite?',
  'Ouvi a sua porta de madrugada. Quer me contar aonde foi?',
];

export const THANKED = ['Você me ouviu. Quase ninguém ouve, aqui.', 'Era só isso. Já respiro melhor.', 'Guarde com você. E tome cuidado.', 'Agradeço por não rir. Eu esperava que risse.'];
export const DOUBTED = ['Eu vim até aqui de boa vontade. Não venho mais.', 'Então não acredite. Só não diga que não avisei.', 'É assim que você agradece? Está bem.', 'Quando for tarde, lembre desta conversa.'];
export const RETOLD_FINE = ['Pronto. Já chega de interrogatório?', 'Pode perguntar cem vezes. A noite foi uma só.'];
export const WRONGLY_CORNERED = ['Não foi o que eu disse. Você nem estava escutando.', 'Você quer tanto um erro que inventou um. Com licença.'];
export const CORNERED = ['Eu... não. Eu me confundi. Não me olhe desse jeito.', 'Foi isso que eu disse? Espere. É tarde, eu não durmo há dias.'];
