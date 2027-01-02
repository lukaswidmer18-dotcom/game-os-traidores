# Entre Fiéis e Traidores

Jogo 2D single-player de dedução social. Você chega à Mansão Velhart com **8 hóspedes, sorteados entre 12; 2 são Traidores**. Cada noite acontece de verdade: todos estavam em algum cômodo, os culpados mentem sobre isso, e as mentiras colidem com a memória de quem estava lá.

## Stack

- [Phaser 3](https://phaser.io/) — engine do jogo
- TypeScript
- Vite

## Como rodar

```bash
npm install
npm run dev      # servidor local (http://localhost:5173)
npm run build    # checagem de tipos (tsc) + build de produção em dist/
npm run preview  # serve o build de produção
npm test         # regras do caso e balanceamento
```

Sem variáveis de ambiente — o jogo roda 100% no navegador, sem backend.

## Como jogar

| Tecla | Ação |
|---|---|
| Setas / WASD, Shift | andar, correr |
| E ou Espaço | falar, examinar, continuar |
| 1 a 7 | perguntas do interrogatório |
| J / C | Livro (álibis, pistas, laços e motivos, votos) |
| Tab | ir ao Conselho |
| Q | mapa e viagem rápida |
| M | silenciar (o botão **Som** separa música, efeitos e ambiente) |

No celular: arraste no lado esquerdo para andar e use o botão **Agir**.

### Investigador

1. **Pergunte** onde cada um estava. O Livro monta o quadro e pinta de vermelho as versões que não cabem no mesmo cômodo.
2. **Confronte** quem está em contradição. Quem mentiu costuma mudar a história.
3. **Verifique** o cômodo da nova versão. Um Fiel esconde um segredo inofensivo e também mente: só o local separa vergonha de crime.
4. **Cruze pistas com traços.** Pistas nunca dizem nomes, só cabelo, calçado, mão ou cheiro. Algumas são plantadas, e o texto delas entrega isso a quem lê com atenção.
5. **Convença a mesa.** Acusar pesa conforme as provas do Livro. Acusar sem base custa confiança.
6. **À noite**, tranque a porta, vigie ou proteja alguém. Cada vida salva vale um Conselho a mais.

### Traidor

Descubra que cômodo ficou vazio, recolha seus rastros e minta no Conselho. Se um Fiel estava onde você diz ter estado, ele se levanta. A mesa pode votar em você.

### Casos

Cada partida tem um número. O mesmo número gera o mesmo mistério: abra `?caso=1234` para desafiar alguém, ou jogue o **Caso do Dia**. A partida é salva no início de cada dia.

### Elenco

São doze convidados possíveis e oito cadeiras. Cada caso avulso sorteia quem vem; a campanha usa sempre os oito da história. Hóspede novo: ficha em `data/npcs.ts`, cabelo em `traits.ts`, falas em `dialogues.ts`, dois motivos em `motives.ts`, rosto em `assets/portraits.ts`. Os testes acusam o que faltar.

### A propriedade

São 25 cômodos em quatro alas: casa principal, ala leste, terrenos e área de serviço (Porão e Cripta começam fechados). O mapa (**Q**, ou toque no minimapa) mostra onde está cada hóspede e leva a qualquer cômodo já conhecido. Viajar não gasta ação.

### O Noturno de Velhart

Em **Caso avulso**, dá para escolher o lugar. O trem tem dezessete vagões em linha, oito passageiros próprios e três crimes próprios: o envelope que sumiu do Vagão-Correio, o foguista trancado para fora e o freio serrado.

- **A linha.** Depois do jantar, todos saem do restaurante, e só há um caminho. Quem parou no meio do trem conta, junto do álibi, quantas pessoas passaram dali para a frente ou para a cauda. Um Fiel que diz a verdade sobre onde estava conta certo; quem mente repete a conta que os álibis dariam. Se o número não bate, alguém mentiu sobre o lado para onde foi. Se ninguém passou, todo mundo que diz ter ido mais longe mente, e dá para confrontar. O mapa (**Q**) mostra a linha: rostos onde cada um diz ter ficado, e setas com a contagem.
- **As paradas.** Uma por dia. Uma prova que você ainda não achou pode sair pela porta da frente ou pela da cauda, e só dá para vigiar uma. O telégrafo responde sobre o passado de alguém, mas a prova vai embora.

Regras em `systems/Line.ts` e `systems/Station.ts`; gente, mapa e textos em `data/train/`. Um lugar novo entra em `data/venue.ts`: cômodos, camas, segredos e portas. As falas gerais trocam "mansão" por "trem" em `data/local.ts`.

### Crimes

Cinco aberturas possíveis (`src/data/crimes.ts`): cofre arrombado, veneno, incêndio, chantagem e sequestro. Cada uma tem cena, filme e uma pista própria: no incêndio um rastro some no segundo dia, no sequestro o caseiro escondido lembra do culpado. Casos novos se revezam entre elas; o número do caso sempre decide a mesma.

### Arquivo Velhart

A história de fundo dos casos avulsos (`src/data/archive.ts`). Cada caso esconde um documento em algum cômodo desconhecido, e o mapa diz em que ala. São doze, lidos de novo pelo menu. O último leva à Campanha.

### Tela larga

Tudo é composto em 800x560, ao centro. Numa janela mais larga, o que sobra vira margem: o cenário continua por ela, e a barra, o minimapa e os bilhetes vão para as bordas. `F` alterna a tela cheia. Vale até 21:9. Ver `src/design/screen.ts`.

### Na TV, com o celular de controle

O endereço `/tv` abre o jogo na TV com um código QR. Lido pela câmera, ele abre `/cel` no celular: direcional, botão de agir e, sempre que há algo aberto, os mesmos textos e escolhas da tela em letras grandes. Em `/`, a opção fica em Opções, Usar celular.

- **Conexão.** Os dois se acham por dois correios públicos (MQTT da EMQX e da HiveMQ), que levam só textos da tela e comandos, sem conta nem nome. Em seguida falam direto pela rede da casa; se ela não deixar, o correio continua servindo. Sem notícia do celular por 9 s, o convite volta à TV.
- **Som.** O navegador da TV só libera som depois de um OK no controle dela.
- **Imagem.** Na TV o canvas nasce menor. O celular mostra os quadros por segundo e troca entre Leve, Média e Nítida.
- **Na rede de casa.** `npm run dev -- --host` e, na TV, o endereço "Network" que aparece, com `/tv` no fim.
- **Na internet.** `.github/workflows/pages.yml` coloca a `main` no GitHub Pages, depois de ligado em Settings, Pages, Source: GitHub Actions.

### Bilhetes

O tutorial vive dentro do primeiro capítulo da campanha. São bilhetes na mesma letra da carta sem assinatura: um por vez, com uma seta até a pessoa ou o rastro citado. Ensinam a andar, perguntar, comparar, confrontar, verificar, ler o Livro, examinar rastros, votar e passar a noite. O que você já fez sozinho não é ensinado. Dá para dispensar na hora e religar nas opções do capítulo.

A ordem e os textos estão em `src/systems/Guide.ts`.

### Quem procura você

Uma ou duas vezes por dia, alguém atravessa a casa para falar com você: teve votos no Conselho, soube de uma contradição, viu você achar uma pista. Ouvir não gasta ação. A pessoa pode se defender, contar quem viu e onde, relatar um traço, confessar um motivo. Pode ser verdade, mentira ou medo.

Apertar faz a pessoa contar de novo. Quem mente costuma trocar um detalhe, mas o jogo não avisa: cabe a você notar e apontar. Apontar errado custa confiança, e um inocente nervoso também tropeça. Com você de Traidor, as visitas são de quem desconfia de você.

As regras estão em `src/systems/Visits.ts`, e as falas, em `src/data/visits.ts`.

### A vida da casa

Cada hóspede tem manhã, tarde e fim do dia: Rosa prova a sopa, Davi aponta o telescópio, Otto escova um cavalo que não é dele. O que aconteceu muda isso: quem perdeu alguém vai ao Cemitério, os curiosos vão à cena do crime, e quem quase saiu no Conselho evita os outros. Nada disso depende do papel.

À tarde, dois hóspedes podem se juntar para falar baixo. Ouça de longe, sem correr: chegando perto demais, eles se calam e confiam menos em você. Dá para descobrir um laço, um álibi, em quem alguém pensa em votar, ou quem pediu segredo sobre a própria noite. Não gasta ação.

Rotinas e falas em `src/data/routines.ts`, regras em `src/systems/Household.ts`, encenação em `src/world/HouseLife.ts`.

### O Conselho

- **Opiniões à vista.** Ao lado de cada cadeira, um retrato pequeno mostra em quem a pessoa pensa em votar agora. Muda na hora em que uma fala pesa.
- **Réplicas.** Quem é citado nega, devolve ou dá o próprio álibi diante de todos.
- **Interrupções.** Duas por Conselho: exigir a prova, concordar ou defender. Quando o alvo é você, dá para desviar ou manter a calma.
- **Provas uma a uma.** Até três por acusação. O acusado responde a cada uma, pode ceder e mudar a história ali mesmo, e quem tem laço com ele toma partido.
- **Última palavra e voto trocado.** O nome mais citado fala antes das cédulas. Quem dizia um nome e votou em outro fica anotado no Livro. É indício, não prova.

Regras em `src/systems/VoteSystem.ts` (`Table`) e `src/systems/CouncilSystem.ts`, falas em `src/data/council.ts`.

**Empate.** Se o primeiro lugar empatar, a mesa vota de novo, só entre os empatados, que não votam. Você também escolhe, e o Livro continua aberto para consulta. Se empatar outra vez, sai quem levanta mais suspeita. As duas votações ficam no Diário. Regra em `Table.runoff` (`systems/VoteSystem.ts`).

### A noite

Trancar a porta, sair pela casa ou começar a noite ao lado de alguém. Quem sai anda no escuro até o galo cantar: ouve de que lado vêm os passos, acende a lanterna (`L`) e aponta o feixe andando ou com o mouse (vê mais e é visto), se esconde atrás dos móveis (`E`) e observa o vulto para guardar um ou dois traços. Quem for reconhecido fora da cama vai para o Livro com o cômodo verdadeiro, e no dia seguinte a versão da pessoa pode não bater. O feixe no vulto, ao lado da vítima, impede o ataque, e atrasar o vulto até o galo também. Ser alcançado pode matar, menos na primeira noite. Com você de Traidor, é preciso chegar à vítima sem que ninguém o reconheça. Tudo pode ser resolvido sem jogar.

A lanterna (`L`) também serve de dia. Da cena do crime saem **pegadas que só aparecem dentro do feixe**: seguidas pela casa, levam até o que o culpado largou no caminho. Duram um dia. Em alguns cômodos que as pessoas citam, a poeira vista de lado conta quantas estiveram lá naquela noite, e pode derrubar um álibi.

Quem faz aliança com você aceita uma tarefa por dia, sem gastar ação: **seguir alguém à noite**, **perguntar por você** onde uma pessoa esteve ou **estudar uma pista**. O aliado Fiel conta a verdade, com um engano de vez em quando. O Traidor aceita do mesmo jeito, e mente. Dá para conferir com o giz, a farinha, os próprios olhos ou perguntando à pessoa; se o recado cair, você pode cobrar e desfazer a aliança. Quem morre antes de contar deixa um bilhete na mala.

O vulto apaga as velas por onde passa, então o escuro mostra o caminho dele. Quando a sua luz se aproxima, pode se meter atrás de um móvel e esperar: só o feixe em cima, de perto, o tira de lá. O jeito de andar depende do plano dos Traidores, e o que você vir vai para o Livro.

Antes de decidir a noite, dá para armar uma armadilha: **giz nas solas** de alguém (de manhã, as marcas levam até onde a pessoa esteve de verdade), **farinha ao pé da cama** (guarda a pegada e a mão de quem for atacar aquela pessoa) ou **sino na porta** (toca se forem até ela e salva em pouco mais da metade das vezes). É uma por noite, e a mesma não serve duas noites seguidas. De porta trancada, você vê sombras pelo vidro: a que para diante da sua porta é a do culpado, e o Livro guarda o contorno de que você se lembrar.

Regras em `src/systems/NightSystem.ts` (`planNight`, `finishNight`), cena em `src/scenes/NightWalkScene.ts`.

### Hóspedes que se lembram

Quem você salvou ou defendeu fica devendo, e volta com uma informação. Quem você acusou, encurralou ou ajudou a condenar guarda mágoa: não acompanha o seu voto, desfaz a aliança e fala contra você no Conselho, até ouvir "Errei com você." Está tudo em `src/systems/Memory.ts` e aparece na aba de laços do Livro.

### Calar também é jogar

No Conselho dá para ficar em silêncio: sem palavra e sem voto, a mesa decide sozinha. Sem provas no Livro, quase não custa. Com provas, o jogo avisa antes, e a mesa confia menos em você. Repetir pega mal. Em troca, você chama menos atenção à noite, e às vezes alguém não aguenta o silêncio e conta onde estava. Também dá para falar e depois não votar. Toque em "Você" na mesa para voltar às opções.

### Salvar e continuar

A partida se salva sozinha a cada poucos segundos e ao fechar a aba. **Continuar**, no menu, volta ao lugar exato: posição, ações, com quem já se falou, a mesa do Conselho com as opiniões de cada um, um voto já dado, a noite. Esc abre a pausa, com **Salvar e sair**. Caso avulso, Meias-Noites e Teatro têm cada um a própria gaveta. Só o passeio noturno recomeça do quarto. Tudo fica neste navegador (`src/systems/SaveSystem.ts`, `Bookmark.ts`).

### Vozes

Cada hóspede tem cerca de trinta falas próprias em `src/data/voices.ts`, e o jogo prefere as que você ainda não ouviu, mesmo entre partidas (`src/systems/Lines.ts`).

### O plano dos Traidores

Cada caso de investigador tem um plano, e o jogo não avisa qual: percebe-se pelos efeitos. Eles apagam pistas, constroem um culpado, fingem amizade ou calam testemunhas, e cada plano deixa uma brecha para quem repara. Na campanha, capítulos seguidos têm planos diferentes. Regras em `src/systems/Plans.ts`.

### A solução em cena

No fim, um filme conta o caso sobre a planta da casa: onde cada um de fato estava, o caminho do culpado, qual era o plano e o que ficou para trás. Dá para rever em **Ver em cena**, na tela final. O roteiro sai de `src/systems/Solution.ts`, que só usa fatos da partida.

### Acontecimentos

Uma vez por dia, depois da terceira ação, alguma coisa interrompe a rotina e pede uma decisão: as velas se apagam, dois hóspedes brigam, alguém cai, uma carta passa por baixo da porta, a água ameaça levar um de dois rastros. São doze, nenhum se repete na mesma partida, e toda escolha tem um preço ou uma perda. Textos em `src/data/happenings.ts`, regras em `src/systems/Happenings.ts`.

### Pistas

Cada noite mistura tipos que se resolvem de jeitos diferentes:

- **Rastro:** um traço de quem passou (cabelo, calçado, mão, cheiro).
- **Quem não foi:** um traço que o culpado não tem.
- **O que o cômodo conta:** quantas pessoas estiveram ali, para comparar com os álibis. Um cômodo vazio desmente quem jura ter estado nele.
- **Objeto perdido:** uma coisa que caiu do bolso de alguém. Quem conversou com os hóspedes reconhece o dono; o palpite é seu, pode estar errado e pode ser mudado no Livro.

O caso decide o que a pista diz; as palavras são escolhidas na leitura, entre as que você ainda não leu. As plantadas têm oito defeitos possíveis. Textos em `src/data/traces.ts`, regras em `src/data/clues.ts`.

### Escutar às escondidas

Quando duas pessoas se afastam para conversar, dá para ouvir as vozes do lado de onde elas vêm. De longe chegam palavras soltas; dentro do círculo dourado, as frases inteiras, mesmo através da parede; no vermelho, notam você. Com você por perto a conversa espera. No fim, o jogo mostra o que você descobriu e guarda tudo no Livro.

### Investigação de perto

- **A cena do crime, em primeira pessoa.** A lanterna segue o mouse (ou setas / `A` `D`). Três coisas contam a noite: cada uma traz de volta um momento, encenado em sombras, e olhar é de graça. Vistos os três, a noite passa inteira e vai para o Livro. Os rastros em laranja pedem a lupa: gasta uma ação, serve uma vez por dia, dá um traço de quem agiu e mostra quem da casa combina.
- **Malas.** Cada hóspede tem uma cama e uma mala, no Corredor ou na Ala dos Criados. Abrir gasta uma ação e magoa o dono se houver alguém olhando. Quem mentiu às vezes esconde algo, por culpa ou por vergonha. A mala da última vítima guarda o que ela não teve tempo de contar. Como Traidor, você planta uma prova na mala de outra pessoa.

Regras em `src/systems/Search.ts`, textos em `src/data/evidence.ts`, desenhos em `src/assets/findArt.ts`. A cena: `src/scenes/CrimeViewScene.ts`, com cômodos pintados em `src/assets/sceneArt.ts` e momentos em `src/data/scenes.ts`.

### Dificuldade

Fácil, Normal e Difícil mudam a margem de erro, nunca o mistério: ações por dia, peso das provas no Conselho, risco à noite e firmeza de quem mente. No Difícil, o Livro não pinta as contradições. O Caso do Dia é sempre Normal.

### A trilha

São 25 peças em `src/audio/pieces.ts`: melodia e cifra em texto, com compasso, tom e andamento próprios. Cada cena tem a sua lista, a mansão e o trem têm listas diferentes, e cada campanha tem um tema. Uma peça toca inteira, a casa fica em silêncio por alguns segundos, e entra outra que ainda não tocou. O painel de som mostra o nome da trilha e deixa trocar. Efeitos têm de três a sete gravações cada, nunca a mesma em seguida, e as vinhetas entram no tom da música.

### Três campanhas

- **O Noturno de Velhart.** Quatro paradas, no trem: a viagem que levou você à mansão pela primeira vez, antes da primeira meia-noite. O envelope roubado era seu.
- **As Meias-Noites.** Seis noites, os oito primeiros hóspedes, e alguém com quem você já foi casado.
- **O Teatro de Velhart.** Cinco atos, um crime diferente em cada um, com Amália, Inácio, Vicente e Zilda no elenco. Você é o ponto, a voz embaixo do palco, e uma das oito pessoas é da sua família sem saber.

O menu segue a ordem dos acontecimentos, e cada história muda com a anterior (`src/data/legacy.ts`):

- Do Noturno vem um livro, uma lanterna ou a falta dos dois, conforme o que você disse a quem lhe abriu a porta.
- Das Meias-Noites, quem a casa guardou chega ao Teatro já tomado; quem ouviu a sua confissão confia mais; quem mandou na casa já conhece o mapa.

Dentro de uma campanha, quem você ajudou a expulsar inocente chega ao capítulo seguinte com mágoa, quem você ajudou chega com dívida, e a verdade ou a mentira pesa na confiança. No Teatro as pessoas se lembram; nas outras duas, só sobra a sensação. Tudo aparece em **O que mudou**, na tela do capítulo.

O primeiro capítulo do Noturno ou das Meias-Noites ensina a jogar, o que vier antes. Com as três terminadas, abre-se o **Epílogo** (`src/data/epilogue.ts`), que revela quem escreveu a primeira carta e muda conforme os seus finais. Quem foi casado com você não pode ser também da sua família.

Cada uma guarda o próprio progresso. Uma campanha é só dados: `src/data/sagas.ts` junta elenco, lugar, capítulos, conversas e desfechos; o Teatro está em `src/data/theater.ts`, e o Noturno, em `src/data/train/saga.ts`.

### Campanha

**As Meias-Noites de Velhart**: seis capítulos em que a mesma noite se repete com regras diferentes. Antes de começar, você escolhe qual dos oito já foi casado com você, e essa pessoa atravessa a história inteira.

- Laços e motivos são os mesmos do primeiro ao último capítulo. O que você descobre continua no Livro: só você se lembra.
- Perder não encerra a história: a casa toma um hóspede. Vencer dá uma lembrança ou traz alguém de volta.
- A narração cita quem de fato era culpado, quem foi tomado e quem sobreviveu. Os três finais também.
- Uma vez por capítulo, o ex faz uma pergunta. Dizer a verdade aumenta o risco à noite; mentir não custa nada hoje; calar não gasta ação. A resposta muda a saudação do capítulo seguinte e, somadas, elas mudam os finais. Há um desfecho escondido.

O texto está em `src/data/campaign.ts`, e as conversas com o ex, em `src/data/confidences.ts`. Nenhuma página pode supor algo que o jogo possa desmentir; os testes conferem o número de Traidores e a continuidade.

### Laços

Os oito formam quatro pares por caso: uma rixa, uma amizade e dois entre romance, casamento e separação. Um hóspede tem ainda uma história com você (casamento secreto, separação ou romance antigo). Nada disso depende do papel. Rivais e ex-casais se acusam por rancor, quem ama defende, e isso pesa nos votos.

### Motivos e confissões

Cada hóspede tem duas histórias possíveis contra Velhart (`src/data/motives.ts`), uma por caso. Todos têm motivo, Fiéis inclusive: pergunte, e o Livro anota. Motivo só vale na mesa somado a uma contradição. Quando um Traidor cai, ele conta a história inteira, citando o crime, o álibi falso e quem podia desmenti-lo (`src/systems/confession.ts`), sem nunca apontar o cúmplice.

## Arquitetura

```
src/
  core/      rng: gerador com semente
  audio/     som sintetizado: dsp (filtros, cordas, sinos), samples (receitas dos
             instrumentos, passos e ruídos), score (música que muda com a cena)
  data/      campanha, elenco, falas, traços, segredos, pistas, motivos, laços,
             mapa (world) e planta da mobília (layout)
  systems/   regras puras, sem Phaser
             CaseFile (simula a noite, álibis, contradições), Notebook (o que o jogador sabe),
             InterrogationSystem, CouncilSystem, VoteSystem, NightSystem, RunState, SaveSystem,
             rules (o que um capítulo pode mudar), Campaign (progresso e desfechos)
             e os que usam o navegador: AudioSystem, CutscenePlayer
  world/     MansionMap (pisos, paredes, mobília, luz), DoorLeaves (portas),
             Relief (sombras projetadas e lustres), shadows (as contas, sem Phaser),
             Weather (chuva), nav (desvio de móveis e paredes)
  design/    paleta, efeitos, Lighting (mapa de luz por cômodo)
  cinematics/ paint (pintura em pixel), shots (planos), memories (lembranças),
             confession (cena falada), films (quais planos tocam quando),
             narration (páginas da campanha), stages (cenários e atos animados),
             stagecraft (câmera, camadas, chuva) e backdrops (as pinturas, em peças)
  ui/        kit (texto, painel, botão), HUD, Livro, interrogatório, toque,
             LivePortrait (pisca, fala, muda de humor), clash (tela da contradição), SoundPanel
  scenes/    Boot, Campaign, Exploration, Council, Night, GameOver, Cinematic (toca filmes por cima),
             Transition (íris entre cenas)
tests/       regras do caso + robôs que jogam milhares de partidas
```

Duas regras que os testes protegem:

- **Nada na interface revela o papel.** Falas, alianças e eventos usam o mesmo texto para Fiéis e Traidores.
- **Deduzir tem de valer mais que chutar.** Taxa de vitória dos robôs em 4 mil partidas:

| Robô | Investigador | Traidor |
|---|---|---|
| ao acaso | 10,3% | 14,3% |
| segue boatos | 12,6% | 27,8% |
| deduz / cuida do álibi | 73,3% | 75,1% |

O robô que deduz vence 82% no Fácil e 66% no Difícil.

Os números que controlam isso estão em `CaseFile.ts`, `CouncilSystem.ts` e `NightSystem.ts`. Mudou algum, rode `npm test`.

## Créditos

Fontes IM Fell English SC e Alegreya Sans (OFL). Personagens, retratos, mobília, cenas ilustradas, pisos, música e efeitos são gerados por código.

Quem ativa "reduzir movimento" no sistema joga sem tremores de câmera nem clarões de tela.
