/** O que os hóspedes guardam do que o jogador fez. As falas servem aos dois papéis. */
export type Deed = 'saved' | 'defended' | 'accused' | 'voted' | 'cornered' | 'condemned' | 'searched';

export const REMEMBERED: Record<Deed, { greeting: string[]; book: string }> = {
  saved: { greeting: ['Eu estou aqui por sua causa. Não vou me esquecer disso.', 'Dormi com a luz acesa. Mas dormi. Graças a você.'], book: 'Deve a vida a você' },
  defended: { greeting: ['Ontem você falou por mim. Ninguém tinha feito isso.', 'Guardei um lugar para você no café. É o mínimo.'], book: 'Lembra que você o defendeu' },
  accused: { greeting: ['Veio pedir mais uma prova contra mim?', 'Ontem você me pôs contra a parede. Hoje quer conversar.'], book: 'Guarda mágoa: você o acusou' },
  voted: { greeting: ['Eu vi o seu voto. Tinha o meu nome.', 'Bom dia. Eu ainda estou aqui, apesar do seu voto.'], book: 'Guarda mágoa: você votou contra' },
  cornered: { greeting: ['Escolha bem as palavras. Da outra vez você inventou as minhas.', 'Vai distorcer isto também?'], book: 'Guarda mágoa: você o apertou à toa' },
  searched: { greeting: ['Minha mala estava virada para o outro lado hoje.', 'Achou o que procurava entre as minhas coisas?'], book: 'Guarda mágoa: você mexeu na mala' },
  condemned: { greeting: ['{nome} jurou inocência olhando para você. Lembra?', 'O lugar de {nome} está vazio por sua causa.'], book: 'Culpa você pela saída de {nome}' },
};

export const AMENDS = {
  sorry: { label: 'Errei com você.', reply: ['Não apaga nada. Mas é a primeira vez que alguém diz isso nesta casa.', 'Está bem. Não me faça repetir que está bem.'] },
  firm: { label: 'Eu faria tudo de novo.', reply: ['Pelo menos você não finge.', 'Ótimo. Agora sei com quem estou falando.'] },
  later: { label: 'Vim falar de outra coisa.', reply: ['Claro que veio.', 'Então fale.'] },
};

export const DEBT_VISIT = ['Eu devo isto a você.', 'Não durmo devendo favor.'];
export const SIDE_MEMORY = {
  grateful: ['Eu devo a vida a essa pessoa. Se ela aponta, eu escuto.', 'Quem me salvou não mente por esporte. Continuem ouvindo.'],
  hurt: ['Ontem fui eu. Hoje é {nome}. Amanhã, quem?', 'Essa certeza toda eu já vi. Era contra mim, e estava errada.'],
};
