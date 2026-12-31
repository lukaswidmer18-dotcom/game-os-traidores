/**
 * Falas do Conselho. Servem a Fiéis e Traidores: nenhuma muda com o papel de
 * quem fala, só com a prova que está na mesa.
 */
export type ProofKind = 'exposed' | 'conflict' | 'self' | 'revised' | 'motive' | 'trait' | 'pact' | 'hushed' | 'stumble' | 'witnessed' | 'hidden' | 'place' | 'belonging';

export const PROOF_REPLIES: Record<ProofKind, string[]> = {
  exposed: ['Você revirou um cômodo e achou poeira. Parabéns.', 'Se eu mentisse, mentiria melhor do que isso.', 'Uma mentira velha não prova um crime novo.'],
  conflict: ['É a palavra de {outro} contra a minha.', '{outro} se enganou. Estava escuro para todo mundo.', 'Por que {outro} vale mais do que eu nesta mesa?'],
  self: ['Eu me expressei mal. Quem aqui dormiu esta semana?', 'Uma palavra trocada, e você já vê sangue.', 'Você decorou o que eu disse. Eu, não.'],
  revised: ['Eu menti por vergonha. Vergonha não mata ninguém.', 'Contei a verdade depois. Alguém mais fez isso?', 'Mudei a história porque a primeira me envergonhava.'],
  motive: ['E quem nesta mesa não tinha motivo? Levante a mão.', 'Eu odiava Velhart. E daí?', 'Motivo todo mundo tem. Coragem, quase ninguém.'],
  trait: ['Olhe em volta. Metade da mesa é assim.', 'Vai prender todo mundo que se parece comigo?', 'Eu e mais três. Já perguntou aos outros?'],
  pact: ['Qualquer pessoa escreve um nome num papel.', 'Se o meu nome está lá, pergunte quem o escreveu.'],
  hidden: ['Você mexeu nas minhas coisas? E ainda conta?', 'Cada um traz o que quer na própria mala.'],
  witnessed: ['Você me viu? E o que você fazia fora do quarto?', 'No escuro, qualquer um é qualquer um.'],
  hushed: ['Você estava escutando atrás da porta?', 'Eu pedi segredo. Repare em quem não soube guardar.'],
  place: ['Você contou xícaras. Eu passei a noite lá.', 'Poeira não vota nesta mesa.', 'E quem garante que ninguém arrumou o cômodo depois?'],
  belonging: ['Isso nem é meu. Ou é, e eu perdi há dias.', 'Qualquer pessoa pode ter deixado aquilo lá, para vocês acharem.', 'Uma coisa caída no chão agora tem testemunho?'],
  stumble: ['Eu tremia de medo. Você não?', 'Você me apertou até eu errar. Queria o quê?'],
};

export const CRACK = 'Chega! Está bem. Eu menti sobre aquela noite. {confissao}';
export const NO_PROOF_REPLY = ['É só isso? Um pressentimento?', 'Vocês ouviram alguma prova? Eu não ouvi.', 'Traga alguma coisa que se possa segurar na mão.'];
export const DEFENDED = ['Eu já contava os votos contra mim.', 'Pelo menos uma pessoa aqui sabe escutar.', 'Não esperava isso. Muito menos de você.'];

/** Réplica de quem acaba de ser citado no debate. */
export const REPLICA = {
  deny: ['Eu? Diga logo a prova, ou diga outro nome.', 'Falar é fácil. Alguém viu alguma coisa?', 'Se é para chutar nomes, eu também sei.', 'Já me chamaram de coisa pior, e com mais imaginação.', 'Olhe para mim e repita.'],
  counter: ['Engraçado ouvir isso de {quem}.', 'E {quem}, que fala tanto, onde estava?', '{quem} aponta o dedo antes que apontem de volta.', 'Se {quem} está com pressa de me ver longe, perguntem o motivo.'],
  alibi: ['Eu estava {onde}, {com}. Está dito diante de todos.', 'Anotem: {onde}, {com}. Não vou repetir.'],
};

export const SIDE = {
  rival: ['Finalmente alguém disse.', 'Eu avisei. Ninguém me ouve.', 'Continue. Isso está ficando interessante.'],
  friend: ['Isso é pouco. É muito pouco.', 'Conheço essa pessoa. Não foi.', 'Vão se arrepender disso amanhã cedo.'],
};

export const NODS = ['Faz sentido.', 'Eu também reparei.', 'Continue.', 'Hum.', 'Pode ser.', 'Escutem isso.'];
export const SWITCHES = ['Mudei de ideia.', 'Então meu voto é outro.', 'Isso muda tudo.', 'Está bem. Me convenceu.', 'Eu não tinha visto por esse lado.', 'Retiro o que pensei.'];

export const LAST_WORD = [
  'Se for eu, amanhã vocês vão contar os pratos de novo.',
  'Olhem para mim quando votarem. Só peço isso.',
  'Vocês vão se lembrar desta noite. Eu garanto.',
  'Quem ganha com o meu nome naquele papel? Pensem.', 'Deixem a minha cadeira onde está. Vocês vão querer lembrar.', 'Se eu sair por aquela porta, contem quem ficou.', 'Tenho medo. Mas não é da mesa.',
];

export const INTERRUPT = {
  proof: 'Com que prova você diz isso?',
  agree: 'Concordo. Também notei alguma coisa.',
  shield: 'Deixem {nome} falar.',
  deflect: 'Antes de mim, olhem para {nome}.',
  calm: 'Pode perguntar. Eu não tenho pressa.',
};

/** Quando o jogador escolhe não acusar ninguém. A mesa repara, e alguém sempre preenche o silêncio. */
export const SILENCE = {
  /** Primeira vez, e o Livro está vazio. */
  honest: ['Pelo menos alguém aqui admite que não sabe.', 'Prefiro o seu silêncio a um nome jogado na mesa.'],
  /** O Livro tinha o que mostrar. */
  hiding: ['Você passou o dia fazendo perguntas. E agora não tem nada a dizer?', 'Você anotou o dia inteiro. Leia para nós. Não? Está bem.'],
  /** Não é a primeira vez. */
  again: ['De novo, nada? Isso já é uma resposta.', 'Quem se cala duas vezes está escolhendo um lado.'],
  /** Alguém não aguenta e fala de si. */
  fills: ['Ninguém vai falar? Falo eu. Eu estava {onde}, {com}.', 'Não aguento esse silêncio. Eu estava {onde}, {com}. Pronto.'],
};
