# Entre Fiéis e Traidores

Jogo 2D pixel art single-player de dedução social, investigação e narrativa.

## Conceito

O jogador participa de uma competição misteriosa em uma mansão. Alguns NPCs são Fiéis e outros são Traidores. O jogador precisa conversar, investigar, coletar pistas e votar corretamente para eliminar os Traidores antes que eles vençam.

## Stack

- Phaser
- TypeScript
- Vite

## Regras do projeto

- O jogo é single-player.
- Não implementar multiplayer nesta fase.
- Usar pixel art ou placeholders pixelados.
- Priorizar mecânicas jogáveis antes de arte final.
- Manter código modular e simples.
- Evitar dependências desnecessárias.
- Rodar `npm run build` e `npm test` após alterações importantes.
- `src/systems` contém regras puras: não importar Phaser ali (exceto AudioSystem e CutscenePlayer).
- Todo sorteio que afeta o caso usa `run.rng`, nunca `Math.random`: casos, salvamento e testes dependem disso.
- Nenhum texto pode variar conforme o papel do NPC: isso entregaria o Traidor.
- Expressões de retrato seguem a mesma regra: dependem do desfecho da conversa, nunca do papel.
- Em `cinematics/`, agende com `after()` (relógio dos tweens), não com `time.delayedCall`: em máquinas lentas os dois divergem.
- Mobília: a planta fica em `data/layout.ts`. Mudou algo, rode `npm test`: ele garante que tudo continua alcançável.
- A narração da campanha usa `Story` e `{acoes}`: nunca escreva quantos Traidores há, quem caiu ou quem está vivo sem consultar o estado.
- As perguntas do ex (`data/confidences.ts`) só dizem o que o jogador já sabe naquele capítulo, e nunca dependem do papel. O que elas somam é `closeness`, lido por `Story`.
- Visitas (`systems/Visits.ts`): Fiéis só contam o que é verdade, as falas são as mesmas para os dois papéis, e o jogo nunca avisa que a segunda versão mudou. Elas têm sorteio próprio, para não alterar o caso.
- O mapa é uma planta baixa desenhada em `ui/floorPlan.ts` a partir de `ROOMS` e `LAYOUT`. Móvel novo: acrescente o símbolo em `symbol`, senão sai um retângulo.
- Os bilhetes (`systems/Guide.ts`) são uma função pura do estado: nunca dizem quem mente, e cada um tem um critério de conclusão. O primeiro caso é sorteado até ter uma contradição que envolva o culpado.
- Pista não pede cultura geral. O texto do achado diz o traço com todas as letras; o raciocínio do jogador é cruzar com as pessoas.
- Cômodo novo onde pode haver crime: pinte-o em `PLACES` (`assets/sceneArt.ts`), senão o teste falha. Os momentos (`data/scenes.ts`) são sempre verdade e nunca apontam uma pessoa; a capa das sombras é igual para todos.
- O caso pode ser na mansão ou no trem (`data/venue.ts`). `ROOMS`, `NIGHT_ROOMS`, `SECRETS` e o tamanho do mundo mudam com `useVenue`: leia na hora, nunca guarde em constante de módulo. Ler uma partida salva muda o lugar. Texto geral novo que cite a casa precisa passar em `tests/train.test.ts`.
- Tela larga: as coordenadas seguem 0..800 ao centro. Fundo de ponta a ponta usa `WIDE` (ou `layer`, que já pinta a sobra); o que mora na borda usa `pin`. Quem entra ou sai de cena parte de fora de `WIDE`. Ponteiro em coordenada de tela precisa descontar `sideMargin()`.
- Rotinas e reações (`data/routines.ts`) nunca leem o papel. Conversa ouvida às escondidas é sempre verdadeira; quem pede segredo mentiu sobre a noite, mas pode ser por vergonha. Hóspede novo precisa de três lugares, o primeiro no `startRoom`.
- Conselho: `Table` sorteia o gosto de cada um uma vez e a opinião vira função da suspeita. Nada mexe em voto diretamente: mude a suspeita e chame `readTheRoom`. Falas de `data/council.ts` servem aos dois papéis.
- Noite jogada: `planNight` simula sem gravar, a cena só preenche `NightDeeds`, e `finishNight` grava. O vulto é igual para todo culpado. `resolveNight` é o mesmo sem jogar, e o que os robôs usam.
- Lanterna (`world/Torch.ts`, contas em `world/beam.ts`): desenho, sombras e regras da noite leem o mesmo feixe. Quadros dos bonecos têm nome em `FRAME` (`assets/characterArt.ts`); não use números soltos. Retomar uma partida do lado de fora acende o feixe já no primeiro quadro, com a câmera ainda sem tamanho: teste esse caso (o jogo já congelou aí).
- O jeito do vulto (`systems/Prowl.ts`) vem do plano dos Traidores. A noite conta só o que se viu, nunca o papel de ninguém.
- Para o pé de uma cama, use `nav.bedside(...)`: o ponto livre mais próximo pode cair do outro lado da parede.
- Marcas da lanterna (`systems/Lamp.ts`, textos em `data/lamp.ts`): pistas com `hidden` ficam fora de `getAvailable` até o feixe revelá-las. Dizem sempre a verdade e têm sorteio próprio.
- Tarefas de aliado (`systems/Errands.ts`, falas em `data/errands.ts`): o recado chega como uma `Visit` e tem sorteio próprio. Fiel também se engana às vezes; todo recado precisa ter um jeito de ser conferido, e a resposta à cobrança é igual para os dois papéis.
- Armadilhas (`systems/Traps.ts`, textos em `data/traps.ts`): só dizem a verdade da noite e têm sorteio próprio, fora do `run.rng`. O contorno visto pelo vidro nunca pode valer por um nome: penteado novo entra em `data/shapes.ts`, e quem ficaria sozinho aparece de pano na cabeça.
- Laços e motivos independem do papel e, na campanha, vêm da semente da história.
- Cada página da campanha aponta uma direção de cena (`'clock.rewind'`): cenário e ato em `cinematics/stages.ts`. O que aparece tem de combinar com o texto (cadeira vazia é vazia).
- Fala nova de hóspede: `data/voices.ts`, escolhida com `fresh(grupo, opções)`, nunca com `run.rng`. Não pode citar fato que o jogo desminta nem mudar com o papel. `{com}` pode ser mais de uma pessoa.
- Estado novo de uma cena entra no `Bookmark` da cena, e as gravações antigas, sem ele, têm de abrir. Só se salva em momento estável (`keep()`).
- Plano dos Traidores: `planOf(run)`, tirado da semente. Efeito novo precisa de uma brecha que o jogador possa ler, nunca de um texto que entregue o papel, e de passar no teste de equilíbrio por plano.
- Acontecimento novo: texto em `data/happenings.ts`, regra em `systems/Happenings.ts`. Precisa de uma escolha sem custo, de sorteio próprio, e de só revelar verdades que o jogo já tem. Nunca depende do papel de quem aparece.
- Pista nova: texto em `data/traces.ts`, regra em `data/clues.ts`, com sorteio próprio (`varyClues`). Toda pista não plantada é verdade sobre a noite, e os testes conferem. O jogo compara o palpite do jogador com o álibi, mas nunca diz se o palpite está certo.
- Herança entre campanhas em `data/legacy.ts` (decidida em `embark`, guardada na campanha) e entre capítulos em `carried` (`systems/Memory.ts`). Toda consequência precisa de uma frase em `consequences`: nada muda escondido, e nada revela papel.
- Texto que cita outra campanha consulta `Past` (`data/epilogue.ts`): cada uma pode ter acabado de um jeito, ou nem ter sido jogada. O fim visto fica guardado mesmo ao recomeçar (`loadPast`).
- Há três campanhas em `data/sagas.ts`. Campanha com `venue` joga noutro lugar. O texto das páginas do Noturno aparece dentro e fora do trem: não use palavras que `local` troca (há teste). Capítulo se lê com `chapterOf(run)`, nunca por `CHAPTERS[...]`; elenco da cena vem de `cast.eight`. Campanha ou partida salva sem `saga` é das Meias-Noites.
- Objeto de tela não usa `setScrollFactor(0)`: a câmera da interface já desloca a margem da tela larga.
- `NPC_DATA` são os oito da primeira campanha; `GUEST_POOL`, os doze possíveis. Em partida, use sempre `run.roster`.
- Cômodo novo: entra em `ROOMS`, `WINGS` e `LAYOUT`, em `rooms.ts` (nome e preposição), no piso e no papel de parede. A porta vai declarada dos dois lados.
- Crime novo troca uma das pistas da véspera por outra de mesmo valor; os testes medem se ficou fácil ou difícil demais.
- Capítulo novo da campanha: só dados em `data/campaign.ts`. Se precisar de regra nova, acrescente em `systems/rules.ts` com padrão neutro, para o jogo avulso não mudar.
- Caixa com texto variável cresce com o texto (`DialogueBox`, `HappeningPanel`): nada de altura fixa com aviso por cima. Nas páginas do menu, Voltar fica em `BACK_Y` e a coluna tem 344 de largura.
- Peça nova: `compose` em `audio/pieces.ts`, com o nome em `programme`. O teste confere compasso, harmonia e volume (`PIECE_TRIM`). Sopro e fole precisam de duração em cada nota. Som de ambiente (`AFAR`) não pode imitar passo, porta nem voz: esses querem dizer algo no jogo.
- Som novo: receita em `audio/samples.ts`, sem arquivos de áudio, e volume em `audio/mix.ts`, em decibéis percebidos. Não ajuste volume no `play`: a gravação é medida e corrigida sozinha. `tests/mix.test.ts` acusa o que sobra ou some.
- O voto do jogador pode ser nulo (silêncio): `vote(null)` não gera cédula dele.
- As cenas desenham em 800x560 lógicos (`VIEW`); o canvas tem o dobro.

### Celular como controle (`src/remote`)

- O celular lê a tela: textos e peças com `pointerdown`. Nada precisa ser registrado, a não ser o que só tem desenho, que diz o próprio nome com `say()` (`names.ts`). Nome vazio tira a peça da lista; `asDecor` cala um enfeite; caixa sem sombra por trás usa `asPanel`.
- Cena em que se anda implementa `remoteWalk()`.
- Comandos entram pela mesma porta do teclado e do toque. Só as teclas de `KEYS` atravessam.
- O código precisa rodar em navegador de TV, mais velho que o do computador. `VIEW.scale` muda lá: nunca escreva 2 no lugar dele.
- `fadeOutTo` sempre entrega dados, nem que vazios: sem isso o Phaser repete os da vez anterior.

## Sistemas principais

- Exploração top-down
- NPCs com papéis secretos
- Sistema de diálogo
- Sistema de pistas
- Sistema de confiança
- Sistema de suspeita
- Sistema de votação
- Ciclo de dias
- Eliminação noturna
- Finais diferentes

## Estrutura desejada

- `src/scenes`: cenas do jogo
- `src/entities`: jogador e NPCs
- `src/systems`: sistemas de gameplay
- `src/data`: dados de personagens, diálogos e pistas
- `src/ui`: interface do jogador

## MVP

A primeira versão jogável deve conter:

- Jogador andando pela mansão
- 6 NPCs
- 2 Traidores
- 3 dias de jogo
- Diálogos simples
- Pistas coletáveis
- Mesa do Conselho
- Votação
- Eliminação noturna
- Vitória e derrota
