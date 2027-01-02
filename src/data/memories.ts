/** O que os hóspedes guardam do que o jogador fez. As falas servem aos dois papéis. */
export type Deed = 'saved' | 'defended' | 'accused' | 'voted' | 'cornered' | 'condemned' | 'searched'
  // Trazidos do capítulo anterior: no Teatro todos se lembram; nas outras histórias, só sobra a sensação
  | 'grudge' | 'kept' | 'uneasy' | 'warm';

export const REMEMBERED: Record<Deed, { greeting: string[]; book: string }> = {
  saved: { greeting: ['Eu estou aqui por sua causa. Não vou me esquecer disso.', 'Dormi com a luz acesa. Mas dormi. Graças a você.'], book: 'Deve a vida a você' },
  defended: { greeting: ['Ontem você falou por mim. Ninguém tinha feito isso.', 'Guardei um lugar para você no café. É o mínimo.'], book: 'Lembra que você o defendeu' },
  accused: { greeting: ['Veio pedir mais uma prova contra mim?', 'Ontem você me pôs contra a parede. Hoje quer conversar.'], book: 'Guarda mágoa: você o acusou' },
  voted: { greeting: ['Eu vi o seu voto. Tinha o meu nome.', 'Bom dia. Eu ainda estou aqui, apesar do seu voto.'], book: 'Guarda mágoa: você votou contra' },
  cornered: { greeting: ['Escolha bem as palavras. Da outra vez você inventou as minhas.', 'Vai distorcer isto também?'], book: 'Guarda mágoa: você o apertou à toa' },
  searched: { greeting: ['Minha mala estava virada para o outro lado hoje.', 'Achou o que procurava entre as minhas coisas?'], book: 'Guarda mágoa: você mexeu na mala' },
  condemned: { greeting: ['{nome} jurou inocência olhando para você. Lembra?', 'O lugar de {nome} está vazio por sua causa.'], book: 'Culpa você pela saída de {nome}' },
  grudge: { greeting: ['O ato acabou. O que você fez nele, não.', 'Eu voltei da coxia. Voltei lembrando.'], book: 'Não esqueceu o que você fez no ato passado' },
  kept: { greeting: ['No ato passado você ficou do meu lado. Hoje eu fico do seu.', 'Quem me ajuda em cena, eu ajudo fora dela.'], book: 'Lembra que você ajudou no ato passado' },
  uneasy: { greeting: ['Não sei por quê, mas hoje eu não aceitaria nem um copo de água da sua mão.', 'Você me dá um aperto no peito. E nós nem nos conhecemos. Ou nos conhecemos?'], book: 'Desconfia de você, e não sabe por quê' },
  warm: { greeting: ['Engraçado. Tenho a impressão de que devo alguma coisa a você.', 'Sente aqui. Não sei explicar, mas perto de você eu fico mais em paz.'], book: 'Confia em você, e não sabe por quê' },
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
