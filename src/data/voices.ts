import { TRAIN_VOICES } from './train/cast';
/**
 * A voz de cada hóspede: tudo que ele pode dizer além das falas de base. As
 * mesmas frases servem a Fiéis e Traidores, à verdade e à mentira: elas dizem
 * quem a pessoa é, nunca o que ela fez.
 *
 * {nome} pode ser qualquer pessoa ou "você": nada de adjetivo com gênero para
 * ela. Quem joga também não tem gênero.
 */
export interface Voice {
  /** Primeiro dia. */
  arrival: string[];
  /** Do segundo em diante. */
  later: string[];
  /** Segunda conversa no mesmo dia. */
  again: string[];
  /** Álibi sem companhia e com companhia. */
  alone: string[];
  together: string[];
  nothing: string[];
  /** De quem desconfia. */
  suspect: string[];
  /** Confiança baixa demais para conversar. */
  closed: string[];
  allyYes: string[];
  allyNo: string[];
  /** Diante de uma contradição com {outro}, sustenta. */
  firm: string[];
  /** Diz um nome na mesa do Conselho. */
  council: string[];
  /** Dito para si, quando alguém entra. */
  mutter: string[];
}

export const VOICES: Record<string, Voice> = {
  helena: {
    arrival: ['Sente de frente para a porta. Eu cheguei antes e já peguei o outro lugar.', 'Oito cadeiras, oito histórias. Vou acreditar em meia.'],
    later: ['Anotei quem comeu e quem só mexeu no prato.', 'As pessoas mudam de assunto quando eu entro. Isso também é resposta.', 'Tenho uma lista. Hoje risquei um nome e escrevi de novo.', 'Se ouvir passos atrás de você, sou eu. Provavelmente.'],
    again: ['Voltou. Então alguma coisa não fechou.', 'Outra vez? Pergunte direito agora.'],
    alone: ['Só eu, {onde}. Eu também desconfiaria de quem responde isso.', 'Fiquei {onde}. Não havia ninguém. Eu teria percebido.'],
    together: ['Com {com}, {onde}. Fiquei do lado da porta, como sempre.', 'Eu estava {onde}, junto com {com}. Compare as versões. Por favor, compare.'],
    nothing: ['Fiquei acordada para ver, e não vi. Isso me irrita mais do que assusta.', 'Silêncio. Do tipo que alguém faz de propósito.'],
    suspect: ['Observe as mãos de {nome} quando o assunto é a noite.', 'Meu lápis para sempre no mesmo nome: {nome}.', 'Não é certeza. Mas eu não sentaria de costas para {nome}.', 'Há uma pausa antes de cada resposta de {nome}. Eu contei.'],
    closed: ['Você já me custou uma noite de sono. Chega.', 'Não vou alimentar o seu caderno hoje.'],
    allyYes: ['Está bem. Eu vigio a porta, você vigia a mim.'],
    allyNo: ['Ainda estou decidindo se escuto você ou se observo.', 'Aliança pede confiança. Eu só tenho atenção para oferecer.'],
    firm: ['Eu sei onde estava. {outro} que se explique.', 'Repita a pergunta quantas vezes quiser. O cômodo não vai mudar.'],
    council: ['Passei o dia olhando para {nome}. Acho que a mesa devia fazer o mesmo.', 'Eu escrevi um nome. É {nome}.'],
    mutter: ['A cortina estava aberta. Agora não está.', 'Quem deixa uma vela acesa e sai?', 'Sete passos até a porta. Já medi.'],
  },
  bento: {
    arrival: ['Ah, plateia nova! A anterior já conhece todas as minhas piadas.', 'Se vai me interrogar, pelo menos ria no final.'],
    later: ['Contei uma piada no café. Ouviu-se a chuva.', 'Aposto uma ficha que hoje alguém chora. Duas, que sou eu.', 'Tem gente que reza, tem gente que bebe. Eu falo. É o que me resta.', 'Dormi feito pedra. Uma pedra que acorda a cada barulho.'],
    again: ['Sentiu saudade? Todos sentem, mais cedo ou mais tarde.', 'Bis! Eu sabia que você ia pedir bis.'],
    alone: ['Eu, {onde}, sem ninguém para rir de mim. Uma tragédia.', 'Estava {onde}, jogando paciência. Perdi.'],
    together: ['{onde}, com {com}. Eu falava, alguém fingia que escutava.', 'Na melhor companhia: {com}. Foi {onde}. Pode perguntar, só não pergunte sobre as piadas.'],
    nothing: ['Vi o fundo de um copo. Serve?', 'Nada. E olha que eu costumo inventar alguma coisa nessas horas.'],
    suspect: ['Eu já blefei contra muita gente. {nome} está blefando.', 'Se isto fosse uma mesa de cartas, eu pagava para ver a mão de {nome}.', 'Não tem graça nenhuma, mas é em {nome} que eu penso.', '{nome} riu da minha piada mais fraca. Isso é medo ou é culpa.'],
    closed: ['Para você, hoje, acabou o espetáculo.', 'Olhe só. Consegui ficar sem o que dizer. Parabéns.'],
    allyYes: ['Fechado! Nunca tive uma parceria que durasse, mas adoro os começos.'],
    allyNo: ['Eu brinco com tudo, menos com isso. Ainda não.', 'Você tem jeito de quem ganha. Não sei se ganha para o meu lado.'],
    firm: ['Se {outro} conta melhor, contrate {outro}. Eu conto como foi.', 'Eu invento muita coisa. Isso, não.'],
    council: ['Vou estragar o jantar de alguém: {nome}.', 'Minha ficha vai toda em {nome}. E eu odeio perder.'],
    mutter: ['Essa era boa. Pena que ninguém ouviu.', 'Ás de espadas... não, espera.', 'Sorria, Bento. Estão olhando.'],
  },
  marina: {
    arrival: ['Você é de verdade, né? Desculpa! É que hoje já falei com um cabide.', 'Eu ia dizer uma coisa importante e esqueci. Quando lembrar eu grito!'],
    later: ['Contei os degraus de novo. Deu um a mais. Um a mais!', 'Não consigo comer. Quer dizer, comi, mas não consegui gostar.', 'Se eu falar muito, me manda parar. Ninguém manda. Eles só saem andando.', 'Dormi vestida. De sapato! Para correr, se precisar.'],
    again: ['Ai! Você voltou. É bom ou é ruim que você tenha voltado?', 'Eu lembrei de uma coisa! Não, não era isso. Fala você.'],
    alone: ['Só eu, {onde}, eu juro! Eu falei comigo em voz alta, conta como companhia?', 'Fiquei {onde}, encolhida, sem ninguém! É horrível dizer isso, não é?'],
    together: ['Eu estava {onde} com {com}, eu falei a noite toda, coitado de quem ouviu!', 'Com {com}! {onde}! Eu nem pisquei!'],
    nothing: ['Fechei os olhos na hora! Eu sei, eu sei, não ajuda nada!', 'Tinha um barulho! Mas era o meu dente batendo.'],
    suspect: ['Eu não devia dizer. Vou dizer. {nome}!', 'Quando {nome} chega perto, eu tropeço nas palavras. Mais do que o normal!', 'Pode ser bobagem minha, mas {nome} anda sem fazer barulho. Quem anda sem fazer barulho?', 'Eu sonhei com {nome}. Não foi sonho bom.'],
    closed: ['Não! Com você eu fico nervosa do jeito errado.', 'Eu não quero falar. Olha só, eu, não querendo falar!'],
    allyYes: ['Sim! Sim, por favor, sim. Eu fico atrás de você, literalmente.'],
    allyNo: ['Eu queria dizer que sim. Mas eu digo sim para todo mundo, e olha onde eu vim parar.', 'Ainda não, tá? Me deixa ter menos medo de você primeiro.'],
    firm: ['Não, não, não! {outro} está confundindo a noite, eu estava lá!', 'Eu me atrapalho falando, mas não me atrapalho com isso!'],
    council: ['Eu vou falar de uma vez para não perder a coragem: {nome}!', 'Meu coração está na boca, mas o nome é {nome}.'],
    mutter: ['Respira. Um, dois... quanto vem depois?', 'Tranquei? Tranquei. Vou ver se tranquei.', 'Não olha para o corredor. Olhei.'],
  },
  davi: {
    arrival: ['Você pergunta, eu respondo, você confere. É assim que funciona.', 'Há duas noites que não durmo. Isso afeta o meu humor, não a minha memória.'],
    later: ['Montei uma tabela com os álibis. Falta uma linha.', 'A chuva diminuiu às três e quarenta. Achei que alguém devia registrar.', 'Eliminar o impossível dá trabalho. Restou pouca gente, e muita hipótese.', 'Uma conclusão apressada custou caro nesta casa. Tenha calma.'],
    again: ['Dado novo ou a mesma pergunta?', 'Pode repetir. Repetição também é método.'],
    alone: ['Estava {onde}. Não há como provar, e eu sei o que isso vale.', 'Ninguém comigo, {onde}. É a resposta mais fraca possível, e é a que eu tenho.'],
    together: ['Fiquei com {com}, {onde}. Relatos independentes, mesmo cômodo.', 'Com {com}, {onde}. Pergunte em separado, é mais confiável.'],
    nothing: ['Não tenho observação para essa noite. Anote o vazio.', 'Ouvi a chuva. Só posso afirmar a chuva.'],
    suspect: ['Se eu tivesse de apostar com o que tenho: {nome}.', 'Os detalhes de {nome} são precisos demais nas partes que não importam.', '{nome} aparece em toda hipótese que eu não consigo descartar.', 'Correlação não é prova. Mas repare em {nome}.'],
    closed: ['Você tirou conclusões antes dos fatos. Não vou contribuir.', 'Prefiro não responder a quem já decidiu.'],
    allyYes: ['Aceito. Duas pessoas erram menos do que uma.'],
    allyNo: ['Os dados sobre você ainda são insuficientes.', 'Pergunte de novo quando um de nós tiver acertado alguma coisa.'],
    firm: ['Minha versão tem um defeito: é simples. Reveja a de {outro}.', 'Não vou ajustar um fato para que a conta feche.'],
    council: ['Pesando tudo, o nome que sobra é {nome}.', 'Não tenho certeza. Tenho uma probabilidade, e ela se chama {nome}.'],
    mutter: ['Se A é verdade, B mentiu. Se B mentiu...', 'Falta uma variável.', 'Doze minutos. Não dá tempo. Ou dá?'],
  },
  cassia: {
    arrival: ['Outro rosto novo com perguntas velhas.', 'Não me agradeça pela conversa. Ainda não houve uma.'],
    later: ['Todos choram melhor em público. Repare.', 'Meu quarto foi arrumado por mãos que não eram as minhas.', 'Eu não durmo mal. Durmo pouco, de propósito.', 'Você está aprendendo. É uma pena que seja aqui.'],
    again: ['Duas visitas no mesmo dia. Vão falar.', 'Seja mais breve do que da primeira vez.'],
    alone: ['{onde}. Só. Prefiro assim, e hoje isso me prejudica.', 'Eu estava {onde}. Não chamei ninguém para assistir.'],
    together: ['Com {com}, {onde}. Não foi uma conversa agradável, mas foi longa.', 'Estive {onde}. Peça confirmação a {com}, se é que alguém aqui tem memória.'],
    nothing: ['Nada que mereça a sua tinta.', 'Fechei a porta para não ver. Funciona.'],
    suspect: ['{nome} oferece ajuda demais. Ajuda é uma forma de vigiar.', 'Quem ganha com o seu engano? Eu começaria por {nome}.', 'Não gosto de {nome}. Isso não é prova. Mas raramente me engano.', 'Um nome, então: {nome}. Não me peça o resto.'],
    closed: ['Você teve a sua chance de ser interessante.', 'Não.'],
    allyYes: ['Por conveniência. Não confunda com afeto.'],
    allyNo: ['Você ainda não tem nada que eu queira.', 'Alianças são contratos. Leia o seu antes de oferecer.'],
    firm: ['Entre a minha palavra e a de {outro}, escolha a mais bem dita.', 'Não vou me repetir para que você se sinta melhor.'],
    council: ['Poupem o meu tempo e o de vocês. {nome}.', 'Um nome, sem adjetivos: {nome}.'],
    mutter: ['Poeira. Vinte anos de poeira e boas maneiras.', 'Ninguém mais sabe sentar em silêncio.', 'Este quadro mente. Os olhos não combinam.'],
  },
  otto: {
    arrival: ['Aperto de mão firme. Bom. Já é alguma coisa.', 'Eu não falo bonito. Mas o que eu falo, eu seguro.'],
    later: ['Passei a noite de pé. Se alguém viesse, ia ter de passar por mim.', 'Consertei a dobradiça do corredor. Alguém quebrou de novo.', 'Me irrita essa conversa baixa pelos cantos. Quem tem o que dizer, diz.', 'Perdi gente antes. Não fica mais fácil. Só fica conhecido.'],
    again: ['Diga logo. Eu não mordo.', 'Voltou? Então é coisa séria.'],
    alone: ['{onde}. Ninguém comigo. Se não acredita, paciência.', 'Eu estava {onde}, de guarda, por conta própria. Não tenho testemunha.'],
    together: ['Fiquei {onde} com {com}. Quem disser outra coisa, diga na minha cara.', 'Fiquei {onde}, do lado de {com}. Respondo por mim, e respondo por quem estava comigo.'],
    nothing: ['Nada. Se eu tivesse visto, já tinha ido atrás.', 'Fiquei de ouvido colado na porta. Nem um passo.'],
    suspect: ['Vou ser direto: {nome}.', 'Não me desce o jeito de {nome}. Pronto, falei.', 'Eu dividiria o pão com qualquer um aqui, menos com {nome}.', '{nome} nunca responde o que se pergunta. Isso me ferve o sangue.'],
    closed: ['Com você eu não tenho mais conversa.', 'Vá perguntar a outro. Eu já fui bom demais.'],
    allyYes: ['Fechado. Minha palavra vale mais que papel.'],
    allyNo: ['Lealdade eu dou uma vez só. Ainda não é a sua.', 'Me mostre de que lado você está. Depois a gente conversa.'],
    firm: ['Chame {outro} aqui. Quero ver dizer isso olhando para mim.', 'Já disse. Não tenho segunda versão.'],
    council: ['Eu voto em {nome} e não peço desculpa.', 'Chega de rodeio. É {nome}.'],
    mutter: ['Parafuso solto. Tudo aqui tem um parafuso solto.', 'Se vier, que venha de frente.', 'Vinte sacos de farinha. Para oito pessoas?'],
  },
  rosa: {
    arrival: ['Você entrou com o pé esquerdo. Não faz mal, eu já joguei sal.', 'Coma alguma coisa. Ninguém pensa direito de estômago vazio, nem mente direito.'],
    later: ['O pão não cresceu. O pão sabe das coisas.', 'Achei uma pena preta no parapeito. Guardei. Não se joga fora um aviso.', 'Lavei a louça de quem já não está. Não consegui guardar.', 'O gato do estábulo não quis entrar hoje. Gato não é bobo.'],
    again: ['Sabia que você voltava. A colher caiu virada para cá.', 'Senta. Fala enquanto eu descasco.'],
    alone: ['Estava {onde}, rezando baixinho. Santo não dá depoimento, eu sei.', '{onde}, só com o meu terço. É pouca testemunha para vocês, muita para mim.'],
    together: ['Fiquei {onde} com {com}. Levei um chá. Ninguém quis.', 'Tive a companhia de {com}, {onde}. Falamos de gente morta. Que hora para isso.'],
    nothing: ['Nem um passo, Jesus amado. E eu tenho ouvido de cozinheira.', 'A vela não tremeu. Quando não treme, é porque não passou ninguém. Ou passou devagar.'],
    suspect: ['O leite azeda quando {nome} entra na cozinha. Já vi três vezes.', 'Tirei as cartas ontem. Saiu {nome}. Tirei de novo. Saiu de novo.', 'Não aceite nada da mão de {nome}. É só o que eu digo.', 'Tem uma sombra em volta de {nome}. Eu não estou falando de luz.'],
    closed: ['Você me trouxe mau agouro. Fique do lado de lá da mesa.', 'Hoje a minha cozinha está fechada para você.'],
    allyYes: ['Então leve esta arruda no bolso. Agora somos dois.'],
    allyNo: ['Os sinais sobre você ainda não se decidiram.', 'Prove a minha sopa primeiro. Depois falamos de confiança.'],
    firm: ['Pela alma da minha mãe, foi assim. {outro} que jure também.', 'Eu não troco de história como quem troca de avental.'],
    council: ['As cartas disseram, e eu repito: {nome}.', 'Me dói o joelho esquerdo quando olho para {nome}. Dói desde o crime.'],
    mutter: ['Cruz, credo. Outra vela.', 'Três colheres. Eram três.', 'Quieta, chaleira. Eu também ouvi.'],
  },
  tulio: {
    arrival: ['Permita-me o casaco. Está molhado, e as pessoas daqui reparam em tudo.', 'O senhor da casa pede desculpas pela recepção. Ele pediria, se pudesse.'],
    later: ['Lustrei a prataria. Contei a prataria. Contei de novo.', 'Encontrei uma janela aberta que eu mesmo fechei.', 'O café foi servido às oito. Às oito e dez, ninguém falava.', 'Em vinte anos, nunca pedi licença. Tenho pensado nisso.'],
    again: ['Em que mais posso ser útil?', 'De volta tão cedo. Devo trazer uma cadeira?'],
    alone: ['Estava {onde}, em serviço. O serviço, infelizmente, não depõe.', '{onde}, como manda a rotina. Desacompanhado, como também manda a rotina.'],
    together: ['Atendia {com}, {onde}. Não me ausentei.', 'Na companhia de {com}, {onde}. Registrei a hora, por hábito.'],
    nothing: ['Nada a relatar. Receio que isso também me preocupe.', 'A casa estava em ordem. Foi o que mais estranhei.'],
    suspect: ['Não me cabe opinar. Mas eu não deixaria a adega aberta para {nome}.', 'Se me permite a indiscrição: {nome}.', 'Um bom mordomo não comenta. Um mordomo assustado comenta {nome}.', '{nome} agradece por tudo, sempre com as mesmas palavras. Eu desconfio de quem decora gentilezas.'],
    closed: ['Receio estar ocupado. Estarei ocupado o dia inteiro.', 'Com o devido respeito, não.'],
    allyYes: ['Será uma honra. Discretamente, como convém.'],
    allyNo: ['A prudência me recomenda aguardar.', 'Ainda não sei a quem estaria servindo.'],
    firm: ['Lamento contrariar {outro}. Mantenho cada palavra.', 'Minha memória é o meu ofício. Ela não falhou.'],
    council: ['Com pesar, e sem prazer algum: {nome}.', 'A casa merece ordem. Proponho {nome}.'],
    mutter: ['Esta moldura estava reta.', 'Jantar para oito. Jantar para... não. Para oito.', 'O senhor Velhart detestaria isto.'],
  },
  amalia: {
    arrival: ['Eu cantava para mil pessoas. Agora você precisa se inclinar. É mais íntimo.', 'A casa tem boa acústica. Cuidado com o que diz na escada.'],
    later: ['Ouvi alguém ensaiar uma frase ontem à noite, atrás de uma porta. Não a disse hoje.', 'Cada um desafina de um jeito quando tem medo. Já conheço todos.', 'Sonhei que a voz voltava. Acordei e não testei.', 'Repare nas pausas. Quem é inocente respira em qualquer lugar.'],
    again: ['Da capo? Está bem. Do começo.', 'Seus passos têm um ritmo. Eu soube que era você no corredor.'],
    alone: ['Só, {onde}. Eu ouvia a chuva e contava compassos.', 'Eu estava {onde}. Sem plateia. Já me acostumei.'],
    together: ['Escutei {com} até tarde, {onde}. Eu quase não falei.', 'Música de câmara, por assim dizer: eu com {com}, {onde}.'],
    nothing: ['Uma fermata. A casa inteira parada numa nota só.', 'Nem um passo. E eu reconheço todos.'],
    suspect: ['A voz de {nome} sobe meio tom quando perguntam da noite.', '{nome} sorri fora do tempo. Só um pouco. Eu ouço.', 'Se isto fosse ópera, a plateia já saberia que é {nome}.', 'Escute {nome} sem olhar. É outra pessoa.'],
    closed: ['Eu tenho pouca voz. Não vou gastar com você.', 'Silêncio também é resposta. Fique com ele.'],
    allyYes: ['Então cante baixo e fique perto. Eu marco o tempo.'],
    allyNo: ['Ainda não ouvi você dizer nada de verdade.', 'Confiança é ouvido treinado. O meu ainda estranha você.'],
    firm: ['{outro} entrou no compasso errado. Eu, não.', 'Pode repetir a pergunta em outro tom. A resposta é a mesma.'],
    council: ['Falo baixo, então escutem: {nome}.', 'Quando a mesa se calou, uma pessoa respirou aliviada. {nome}.'],
    mutter: ['Mais um semitom... não. Não hoje.', 'A chuva perdeu o compasso.', 'Alguém deixou o piano aberto.'],
  },
  inacio: {
    arrival: ['Não precisa beijar a minha mão. Eu a uso para jogar cartas, agora.', 'Já não absolvo ninguém. Mas ainda escuto de graça.'],
    later: ['Acordei às três, por hábito. A capela tinha uma vela que não era minha.', 'Os mortos eu encomendo. Dos vivos é que ando sem reza.', 'Alguém quis se confessar ontem e desistiu na porta. Não me disse o nome.', 'A culpa tem cheiro de sabão. Gente que lava demais as mãos.'],
    again: ['Sentiu falta do confessionário?', 'Pode continuar. Eu não marquei o tempo.'],
    alone: ['{onde}, em oração. Ou no que sobrou dela. Ninguém viu.', 'Estive {onde}. Só Deus sabe, e ele não fala com investigadores.'],
    together: ['Com {com}, {onde}. Dividimos uma garrafa e meia dúzia de dúvidas.', 'Eu estava {onde} com {com}. Isso eu juro sem a mão no livro, que já não tenho livro.'],
    nothing: ['Ouvi um choro. Mas choro, aqui, é toda noite.', 'O diabo, se passou, veio de meias.'],
    suspect: ['Ouvi muita gente culpada. {nome} me lembra algumas.', '{nome} pede perdão antes de falar. Perdão de quê?', 'Que Deus me corrija, mas é {nome} que me tira o sono.', 'Eu daria uma penitência longa a {nome}, só por garantia.'],
    closed: ['Até o confessionário tem porta. A minha está fechada.', 'Vá com Deus. Mas vá.'],
    allyYes: ['Que seja. Já fiz votos piores.'],
    allyNo: ['Fé, eu gastei. Preciso de um sinal mais concreto.', 'Você me pede confiança como quem pede esmola. Volte com alguma coisa.'],
    firm: ['Perdoo {outro} pelo engano. Mas foi engano.', 'Menti muito na vida. Hoje não foi o caso.'],
    council: ['Não julgo. Mas voto, e voto em {nome}.', 'Que me perdoem se eu errar: {nome}.'],
    mutter: ['Et ne nos inducas... tarde demais.', 'Esta vela não fui eu que acendi.', 'Perdão. Não era com você.'],
  },
  vicente: {
    arrival: ['Você pisca antes de mentir ou depois? Todo mundo tem um lado.', 'Trabalho para um jornal que não paga. Um crime destes, talvez pague.'],
    later: ['Pendurei as fotos para secar. Uma sumiu do varal.', 'Na foto do jantar, alguém olha para fora do quadro. Queria saber para quê.', 'A luz daqui é linda e não ajuda ninguém.', 'O editor vai pedir uma legenda. Eu ainda não tenho a primeira palavra.'],
    again: ['Segunda pose. Sempre sai melhor.', 'Espera, vira um pouco. Isso. Fala.'],
    alone: ['Fiquei {onde}, à espera da luz certa. Não veio luz nem gente.', 'Só eu e a câmera, {onde}. Ela não depõe, mas também não mente.'],
    together: ['Tive {com} no meu quadro a noite toda, {onde}.', 'Fiquei {onde} com {com}. Se eu tivesse batido uma foto, você ia embora agora.'],
    nothing: ['Queimei o filme com um relâmpago. Se havia alguém, virou branco.', 'Olhei pela lente e não vi nada. Sem a lente, menos ainda.'],
    suspect: ['Tenho três fotos de {nome}. Nas três, o mesmo sorriso. Ninguém repete sorriso.', '{nome} sai do quadro toda vez que eu levanto a câmera.', 'Se eu tivesse de escolher a foto da capa: {nome}.', 'Sob a luz certa, {nome} parece outra pessoa. Eu vi essa luz ontem.'],
    closed: ['Tampei a lente. Para você, acabou.', 'Sem comentários. É assim que me respondem, hoje respondo eu.'],
    allyYes: ['Feito. Eu cuido da imagem, você cuida da história.'],
    allyNo: ['Você ainda está fora de foco para mim.', 'Não publico sem duas fontes. De você só tenho uma.'],
    firm: ['A minha versão não tem retoque. Veja a de {outro} contra a luz.', 'Pode ampliar o quanto quiser. Não vai aparecer nada.'],
    council: ['Se eu mandasse na manchete, seria {nome}.', 'Revelei tudo na cabeça mais uma vez. Sobrou {nome}.'],
    mutter: ['Contraluz. Sempre a contraluz.', 'Um segundo antes e eu pegava.', 'Quem mexeu no meu tripé?'],
  },
  zilda: {
    arrival: ['Nome, idade, desde quando não dorme. Brincadeira. Responda só a última.', 'Não estou de plantão. Mas ninguém aqui parece saber disso.'],
    later: ['Mortos não mentem. É o que gosto neles.', 'Distribuí calmantes. Sobraram menos do que eu dei.', 'Olheiras, tremor, sede. Metade da casa. A outra metade me preocupa.', 'Assinei mais um papel hoje. Minha letra piorou.'],
    again: ['Piorou?', 'Retorno no mesmo dia. Mau sinal ou bom paciente.'],
    alone: ['Ninguém comigo. {onde}. Isso não tem remédio.', '{onde}. Dormi sentada. Sem testemunha.'],
    together: ['{com}. {onde}. Pressão normal, conversa fraca.', 'Fiquei {onde} com {com}, em observação. Mútua.'],
    nothing: ['Sem sintomas a relatar.', 'Tomei um comprimido. Não ouvi. Erro meu.'],
    suspect: ['Diagnóstico provisório: {nome}.', '{nome} não transpira. Numa casa destas, isso é sintoma.', 'Eu pediria mais exames de {nome}.', 'As pupilas de {nome} não combinam com a calma da voz.'],
    closed: ['Consulta encerrada.', 'Não atendo você. Procure outra opinião.'],
    allyYes: ['Aceito. Sem drama.'],
    allyNo: ['Prognóstico reservado. Volte amanhã.', 'Não opero sem saber de quem é a mão que me passa o bisturi.'],
    firm: ['{outro} está em estado de choque ou mente. Eu, nem uma coisa nem outra.', 'Já respondi. Repetir não muda o exame.'],
    council: ['Corta-se onde dói. {nome}.', 'Dose única: {nome}.'],
    mutter: ['Falta uma ampola.', 'Hora do óbito... não. Ainda não.', 'Lavar. De novo.'],
  },
  ...TRAIN_VOICES,
};

/** Quando quem desperta a suspeita é o próprio jogador. */
export const SUSPECT_PLAYER = [
  'Quer mesmo saber? Você.', 'Você chegou por último, pergunta demais e responde de menos. É em você que eu penso.',
  'Eu ia dizer outro nome por educação. Mas é o seu.', 'Você. E repare que eu disse isso olhando nos seus olhos.',
];

/** Saudações do dia seguinte a um acontecimento que todos viram. Valem para qualquer voz. */
export const MORNING_AFTER = {
  wrong: ['Ontem a mesa errou. Eu estava nela, e você também.', 'Mandamos embora gente inocente. Ninguém no café falou o nome de {nome}.', 'Fico pensando na última coisa que {nome} disse. A gente devia ter escutado.'],
  right: ['Acertamos com {nome}. Não sinto alívio nenhum, e você?', 'Uma cadeira a menos do lado de lá. Hoje eu dormi três horas seguidas.', 'Eu jantei ao lado de {nome}. Passei o sal. Imagine.'],
  quiet: ['Todos desceram hoje. Contei duas vezes para ter certeza.', 'Ninguém gritou esta manhã. Quase me assustei com o silêncio.', 'Uma noite inteira sem morte. Não vamos nos acostumar.'],
  silent: ['Você não disse uma palavra ontem. Eu reparei. Acho que todos repararam.', 'Pode falar comigo, já que na mesa você preferiu não falar.'],
};

/** Outras formas de contar o mesmo relato. {v} é o traço, já no texto certo. */
export const SIGHTING_MORE = {
  hair: ['Alguém cruzou a janela. Só peguei a silhueta e o cabelo, {v}.', 'Uma pessoa dobrou o corredor. Não vi o rosto. Cabelo {v}, isso eu vi.', 'A vela iluminou uma nuca por um instante. Cabelo {v}.'],
  shoes: ['Acordei com passos embaixo da janela. {V}, sem dúvida.', 'Vi pela fresta da porta, só os pés. Usava {v}.', 'O assoalho denuncia todo mundo. Eram {v} passando devagar.'],
  hand: ['Alguém abriu uma porta com muito cuidado. Usou a mão {v}.', 'Vi um braço puxar a cortina. O {b}. Depois, mais nada.', 'Uma pessoa escrevia de pé, no escuro. Com a mão {v}.'],
  scent: ['O corredor cheirava a {v} de madrugada. Ninguém cozinha nem fuma a essa hora.', 'Passaram por mim no escuro. Não vi nada. Mas era cheiro de {v}.', 'Abri a porta e só encontrei o cheiro. {V}.'],
};
