# Entre Fiéis e Traidores

Jogo 2D single-player de dedução social. Você chega à Mansão Velhart com **8 hóspedes — 2 são Traidores, sorteados a cada partida**. Cada noite acontece de verdade: todos estavam em algum cômodo, os culpados mentem sobre isso, e as mentiras colidem com a memória de quem estava lá.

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
| 1 a 5 | perguntas do interrogatório |
| J / C | Livro (quadro de álibis / pistas) |
| Tab | ir ao Conselho |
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

### Campanha

**As Meias-Noites de Velhart**: seis capítulos em que a mesma noite se repete com regras diferentes (casa às escuras, um capítulo como Traidor, dois inocentes com segredos). Perder não encerra a história: a casa toma um hóspede, que passa a responder sem dizer nada nos capítulos seguintes. Vencer dá uma lembrança (vantagem permanente) ou traz alguém de volta. Há três finais. O progresso fica salvo separado das partidas avulsas.

O texto e as regras de cada capítulo estão em `src/data/campaign.ts`; as opções disponíveis, em `src/systems/rules.ts`.

### Laços

Três pares de hóspedes têm história: uma rixa, uma amizade e um romance, sorteados por caso e sem relação com o papel. Rivais se acusam por rancor, quem ama defende sem explicar por quê, e isso pesa nos votos. Você descobre os laços perguntando, flagrando conversas e ouvindo o Conselho.

### Confissões

Quando um Traidor cai, ele conta por quê. Cada hóspede tem um motivo próprio (`src/data/motives.ts`) e a fala cita o crime, o álibi falso e quem podia desmenti-lo naquela partida (`src/systems/confession.ts`), sem nunca apontar o cúmplice. Se os Traidores vencem o investigador, um deles se explica antes do fim.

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
             Weather (chuva), nav (desvio de móveis e paredes)
  design/    paleta, efeitos, Lighting (mapa de luz por cômodo)
  cinematics/ paint (pintura em pixel), shots (planos), memories (lembranças),
             confession (cena falada), films (quais planos tocam quando),
             backdrops e narration (páginas narradas da campanha)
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
| ao acaso | 10,0% | 12,0% |
| segue boatos | 12,6% | 26,3% |
| deduz / cuida do álibi | 72,9% | 71,7% |

Os números que controlam isso estão em `CaseFile.ts`, `CouncilSystem.ts` e `NightSystem.ts`. Mudou algum, rode `npm test`.

## Créditos

Fontes IM Fell English SC e Alegreya Sans (OFL). Personagens, retratos, mobília, cenas ilustradas, pisos, música e efeitos são gerados por código.

Quem ativa "reduzir movimento" no sistema joga sem tremores de câmera nem clarões de tela.
