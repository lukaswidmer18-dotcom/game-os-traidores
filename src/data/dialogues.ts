import { TraitKind } from './traits';

/** Saudações por dia, iguais para qualquer papel: cor, não informação. */
export const GREETINGS: Record<string, string[]> = {
  helena: [
    'Você chegou por último. Quem chega por último vê o que os outros já combinaram.',
    'Contei as cadeiras no café. Contei de novo. Odeio estar certa.',
    'Parei de dormir. Passei a escutar.',
    'Restam poucos rostos, e eu já não olho nenhum deles nos olhos.',
    'Se eu errar hoje, quero que seja por ter pensado, não por ter tremido.',
  ],
  bento: [
    'Bem-vindo! Péssima semana para visitar, ótima para fazer amigos.',
    'Eu faria uma piada, mas a mesa ficou com um lugar vazio.',
    'Já me defendi tantas vezes que decorei meus próprios gestos.',
    'Todo mundo sorri menos agora. Eu sorrio por teimosia.',
    'Última noite. Prometo um brinde a quem estiver aqui amanhã.',
  ],
  marina: [
    'Oi! Desculpa, eu falo rápido, é o nervoso, e esta casa range, já reparou?',
    'Eu avisei! Quer dizer, não avisei ninguém, mas eu senti!',
    'Tranquei a porta, depois destranquei para ver se estava trancada.',
    'Não me deixa sozinha num corredor. Por favor. Nem você.',
    'Se acabar hoje, eu juro que durmo por uma semana inteira.',
  ],
  davi: [
    'Prefiro observar antes de concluir. Você deveria fazer o mesmo.',
    'Pessoas mentem. Horários, nem tanto.',
    'Duas versões não cabem no mesmo cômodo. Comece por aí.',
    'Quanto menos gente resta, mais cada palavra pesa.',
    'Já temos o que precisamos. Falta coragem para juntar as peças.',
  ],
  cassia: [
    'Seja breve. Curiosidade é um hábito caro nesta casa.',
    'Lamento a perda. Lamentar não muda a contagem.',
    'Estão todos procurando um culpado. Poucos procuram a verdade.',
    'Você faz perguntas demais. Eu, no seu lugar, faria mais.',
    'Escolha bem. Não haverá outra chance de se arrepender.',
  ],
  otto: [
    'Se precisar de alguém para falar sem rodeio, é comigo.',
    'Era gente boa. Alguém aqui vai responder por isso.',
    'Me acusaram ontem. Tudo bem. Hoje eu acuso de volta.',
    'Estou cansado. Mas cansado não é vencido.',
    'Hoje a gente resolve isso na mesa, cara a cara.',
  ],
  rosa: [
    'A sopa queimou hoje. Isso nunca é bom sinal, escute o que digo.',
    'As velas apagaram sozinhas de madrugada. Todas menos uma.',
    'Sonhei com corvos. Três na janela, um já dentro de casa.',
    'Pus sal na soleira. Não adiantou para os outros, mas pus.',
    'A casa está quieta. Casa quieta está esperando alguma coisa.',
  ],
  tulio: [
    'Sirvo esta casa há vinte anos. Nunca recebi hóspedes tão peculiares.',
    'Retirei um prato da mesa. É a parte do ofício que não se ensina.',
    'Cada porta desta mansão range de um jeito. Algumas rangeram ontem.',
    'O protocolo não previa tantos lugares vagos.',
    'O jantar será servido, haja quantos houver para comê-lo.',
  ],
};

/** [sem companhia, com companhia]. A mesma frase serve à verdade e à mentira. */
export const ALIBI_LINES: Record<string, [string, string]> = {
  helena: ['"Fiquei {onde}. Sem companhia, o que sei que não ajuda."', '"Estava {onde}, com {com}. Pode conferir, eu conferiria."'],
  bento: ['"Eu? {onde}, curtindo a minha própria companhia. Ela é ótima."', '"Estava {onde} com {com}. Contei três histórias, só uma verdadeira."'],
  marina: ['"Eu estava {onde}, só eu, a noite toda, juro, eu e os barulhos!"', '"{com}! Eu estava com {com}, {onde}, não saí nem para beber água!"'],
  davi: ['"{onde}. Sem testemunhas. Anote assim mesmo."', '"{onde}, com {com}. As versões devem coincidir."'],
  cassia: ['"{onde}. Ninguém pode confirmar, e isso não me preocupa."', '"{onde}. {com} estava lá. Pergunte, se minha palavra não basta."'],
  otto: ['"Estava {onde}, sem ninguém. É a verdade, goste ou não."', '"{onde}, com {com}. Ponho a mão no fogo."'],
  rosa: ['"Fiquei {onde}, só eu e os santos."', '"Estava {onde} mais {com}. Ouvimos a casa gemer a noite inteira."'],
  tulio: ['"Encontrava-me {onde}, desacompanhado. Lamento não poder ajudar mais."', '"Encontrava-me {onde}, na presença de {com}."'],
};

export const NOTHING_SEEN: Record<string, string> = {
  helena: '"Nada. E eu estava prestando atenção, o que é pior."',
  bento: '"Só ouvi meu próprio ronco, e nem esse eu confirmo."',
  marina: '"Ouvi tudo! Quer dizer, nada que desse para entender."',
  davi: '"Nada que eu possa afirmar com certeza."',
  cassia: '"Se eu tivesse visto algo, você já saberia."',
  otto: '"Não vi nada. Queria ter visto."',
  rosa: '"Só o vento. E o vento, dessa vez, não disse nome nenhum."',
  tulio: '"Lamento. Nada digno de registro."',
};

export const SIGHTING_LINES: Record<TraitKind, Record<string, string>> = {
  hair: {
    escuro: '"Passou um vulto na escada. De costas, mas o cabelo era escuro."',
    castanho: '"Passou um vulto na escada. De costas, mas o cabelo era castanho."',
    grisalho: '"Passou um vulto na escada. De costas, mas o cabelo era grisalho."',
  },
  shoes: {
    botas: '"Ouvi passos pesados no corredor, tarde da noite. Eram botas."',
    sapatos: '"Ouvi passos leves no corredor, tarde da noite. Sapatos, não botas."',
  },
  hand: {
    destra: '"Vi alguém com uma vela pela fresta. Segurava na mão direita."',
    canhota: '"Vi alguém com uma vela pela fresta. Segurava na mão esquerda."',
  },
  scent: {
    tabaco: '"Alguém passou pela minha porta. Ficou um cheiro de tabaco."',
    lavanda: '"Alguém passou pela minha porta. Ficou um cheiro de lavanda."',
    canela: '"Alguém passou pela minha porta. Ficou um cheiro de canela."',
  },
};

export const OPINION_LINES = [
  '"Se me obrigam a dizer um nome: {nome}. É mais sensação do que prova."',
  '"Repare em {nome}. Calmaria demais para uma casa como esta."',
  '"Eu não viraria as costas para {nome}. Só isso."',
  '"Tenho pensado em {nome}. As respostas chegam rápido demais."',
];
