import type { Page } from './campaign';

/**
 * O Arquivo Velhart: a história por trás dos casos avulsos. Cada caso esconde
 * um documento; juntos, eles contam quem chama as pessoas para esta casa. A
 * última página é a porta de entrada da campanha.
 */
export interface ArchivePage {
  title: string;
  /** Onde foi achado, em poucas palavras. */
  source: string;
  text: string;
}

export const ARCHIVE: ArchivePage[] = [
  { title: 'Um convite', source: 'Papel grosso, sem assinatura',
    text: '"Venha à Mansão Velhart. Haverá um crime, e só você saberá explicá-lo." No verso, a lápis, alguém escreveu: o primeiro.' },
  { title: 'Nota do serralheiro', source: 'Recibo dobrado em quatro',
    text: 'Um cofre de parede, instalado no Escritório. Quatro à direita, dois à esquerda, cinco à direita. "O fundo falso não consta desta nota, a pedido do cliente."' },
  { title: 'Diário de Velhart, março', source: 'Página arrancada',
    text: 'Voltaram a perguntar pela fábrica. Paguei. Quem pergunta tem sempre um preço, e eu tenho sempre troco.' },
  { title: 'Fórmula do tônico', source: 'Cartão de farmácia',
    text: 'Água, açúcar, corante. Embaixo, na letra do dono: "Não faz mal. Não faz nada. Aumentar o preço."' },
  { title: 'Recorte de jornal', source: 'Amarelado, com uma foto cortada',
    text: 'Incêndio na fábrica dos Velhart. "Os portões estavam fechados por segurança", diz a família, que lamenta. Alguém recortou a foto e guardou a legenda.' },
  { title: 'Trinta e quatro cartas', source: 'Maço com barbante',
    text: 'Correio do front, nunca entregue. No barbante, uma etiqueta: "Reter. Mencionam os fuzis."' },
  { title: 'Lista de convidados', source: 'Caderneta do mordomo',
    text: 'Doze nomes. Ao lado de cada um, o que Velhart lhe tirou. No fim da página: "Oito por noite. Nunca os doze. Juntos, eles conversariam."' },
  { title: 'Diário de Velhart, agosto', source: 'A tinta está borrada',
    text: 'Contratei alguém para abrir o cofre e queimar o que há dentro. Mãos firmes, letra bonita. Não perguntou nada. Devia ter perguntado.' },
  { title: 'Parecer do relojoeiro', source: 'Papel timbrado',
    text: 'O relógio do saguão não tem defeito. Para à meia-noite porque alguma coisa na casa o manda parar. Não cobrei a visita. Não pretendo voltar.' },
  { title: 'Outro convite', source: 'O papel é novo',
    text: 'As mesmas palavras, a mesma letra. No verso: o trigésimo primeiro. A tinta ainda mancha o dedo.' },
  { title: 'Bilhete no seu casaco', source: 'No bolso de dentro',
    text: '"Se você está lendo isto, já esteve aqui. Não confie na sua memória. Compare a letra."' },
  { title: 'Uma folha em branco', source: 'Sobre a escrivaninha, com uma pena',
    text: 'Você escreveu a frase do convite, para comparar. Não foi preciso comparar.' },
];

/** Toca quando o último documento é achado. */
export const ARCHIVE_FINALE: Page[] = [
  { scene: 'letter.write', text: '"Venha à Mansão Velhart. Haverá um crime, e só você saberá explicá-lo." A pena correu sozinha, como quem já tinha feito isso trinta vezes.' },
  { scene: 'letter.read', text: 'A mesma inclinação. O mesmo corte no "V". Todos os convites tinham saído da sua mão.' },
  { scene: 'mirror.watch', text: 'Alguém contratou você para abrir aquele cofre. Alguém fez você esquecer. E a casa continua chamando gente para lembrar no seu lugar.' },
  { scene: 'clock.stopped', text: 'O que aconteceu na primeira noite está na Campanha. Agora você sabe quem procurar.' },
];
