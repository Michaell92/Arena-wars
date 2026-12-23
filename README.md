# ArenaWars

A Vue 3 monster card duel against a randomly selected opponent. Use Node 24 for the built-in test runner. The legacy Vue CLI plugins need npm's legacy peer resolution.

```sh
nvm use
npm ci --legacy-peer-deps
npm run serve
```

Run `npm test` for the engine, AI and composables, `npm run lint -- --no-fix` for linting and `npm run build` for a production build in `dist/`.

## Playing a match

- Both heroes start with 100 HP, 5 energy and a separately shuffled copy of the roster. Hands are visible. Each side earns 1 energy at the end of its turn and keeps any unspent energy.
- Draw once before acting while your deck has cards. A drawn monster can deploy on your next turn. Tap an affordable card twice to deploy it. New, summoned and revived monsters must wait until your next turn to attack.
- Select a ready monster, then an enemy monster or the opposing hero. Both sides can attack a hero directly. Monsters take at least 1 damage, calculated as attack minus one third of defense, rounded up. Heroes take full damage.
- Entry effects and passive spells resolve automatically. Select a ready Mistbeast to sacrifice it for energy instead of attacking. A revived monster returns at full health with its earned attack bonuses.
- Deploy and attack in any order. End the turn to save energy. If ending the turn is your only move, the interface passes automatically. Empty decks skip the draw. A hero at zero HP loses. If both sides run out of cards in deck, hand and play, the match is a draw.

## Where to make changes

| Area | Files |
| --- | --- |
| Card stats and artwork | `src/config/monsters/` groups definitions by race. Use one unique key per card and map it to a file in `src/config/assets.js`. Artwork lives in `public/img/`. |
| Spell values and rules | `src/config/spells.js` supplies the card text and effect values. `src/config/rules.js` sets health, energy, damage and AI pacing. The public catalog is `src/config/index.js`. |
| New effects | Add the effect in `src/services/gameEngine/combat.js`. For an activated ability also register its legal choices in `moves.js`, handle it in `engine.js` and expose a battlefield control. |
| Opponents | Create a profile in `src/config/players/` with six ratings from 0 to 100. Register it with a specialty in that folder's `index.js`. |
| Vue integration | `src/pages/LandingPage.vue` connects the three areas in `src/components/game/`. `useGame` owns the match and selection. `usePlayer`, `useBattlefield` and `useOpponent` handle the hand, targeting and cancellable AI turns. |

## Engine and AI

The service in `src/services/gameEngine/` runs without Vue or timers. `createGame(random)` starts a match, `legalMoves(game)` lists choices and `applyMove(game, move, random)` validates a move and returns the next state. Treat snapshots as immutable. Tests can inject a deterministic random function returning a number in [0, 1).

`evaluateStep(game, profile)` scores legal moves using the same transitions as live play. It returns a move for the active side or null after game over. Opponent selection, deck shuffling and spell effects use live randomness. Search replaces the hidden deck order with a stable ordering and samples two fixed luck scenarios. This estimates spell outcomes without reading the next draw.

| Rating | Influence |
| --- | --- |
| Aggressiveness | Weighs hero damage against eliminating monsters. |
| Strategy | Increases the number of opponent replies and branches examined. |
| Adaptability | Increases the penalty for incoming damage as health falls. |
| Combination play | Values spell interactions and extends same-turn plans. |
| Risk tolerance | Balances expected value against poor outcomes and damage to the hero. |
| Patience | Values saved energy and the strongest upcoming affordable deployment. |

Razor Belle favors immediate pressure. Moss Marshal prioritizes board control. El Clankero considers up to three actions of his own and three opposing actions using minimax with alpha-beta pruning. Forced draws do not consume that budget. Search ranks all initial moves and expands a limited set of promising branches, keeping sacrifices and passes available. This is a bounded estimate and can miss longer combinations. The AI replans after each actual spell or attack.
