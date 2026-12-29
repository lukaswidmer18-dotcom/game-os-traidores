# Assets

Pixel art dos tilesets **Kenney** (kenney.nl), licença **CC0 1.0** (domínio
público — uso livre, inclusive comercial, sem atribuição obrigatória).

| Arquivo | Pack de origem | Uso no jogo |
|---|---|---|
| `roguelike-base.png` | [Roguelike/RPG pack](https://kenney.nl/assets/roguelike-rpg-pack) | Paredes, portas, estantes, lareira, jardim |
| `roguelike-indoor.png` | [Roguelike Indoors](https://kenney.nl/assets/roguelike-indoors) | Mobília: mesas, cadeiras, tapete, piano, cozinha |

Grade dos sheets: tiles 16×16 com 1px de espaçamento (stride 17px).
Mapeamento de frames em `src/assets/tileArt.ts`. Personagens, pisos e
retratos são desenhados por código (`characterArt.ts`, `runtimeTextures.ts`,
`portraits.ts`).
