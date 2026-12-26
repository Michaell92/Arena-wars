# <img src="public/soulhand.svg" width="36" alt=""> Soulhand

A Vue 3 monster card duel. Choose one of four heroes and face a randomly selected rival. Built with Vite and Node 26.

```sh
nvm use
npm ci
npm run dev
```

Run `npm test` for the engine, AI and composables, `npm run lint` for linting and `npm run build` for a production build in `dist/`. `npm run preview` serves that build locally.

## Playing a match

- Choose your hero before each match. The opponent is one of the other three. **New game** reopens the roster and pauses the enemy. Press Escape or the cross to return to the current match.
- Both heroes start with 100 HP, 5 energy and a separately shuffled copy of the roster. Your opponent’s hand stays face down. Their draws and sales stay anonymous in the combat log. Each 26-card deck includes one copy of each monster and spell. Each opening hand contains an affordable monster and a spell. Each side earns 1.5 energy at the end of its turn and keeps any unspent energy.
- Draw once before acting while your deck has cards. The phase beside your hero shows what you can do. Gold highlights the deck, available attackers and deployable monsters. Violet marks spells you can cast. A drawn monster can deploy on your next turn. New, summoned and revived monsters must wait until your next turn to attack.
- Tap a monster in your hand to reveal two icons. The arrow deploys it. The coins sell it for half its cost, even if you just drew it or cannot afford it. Only monsters can be sold. Sold cards leave play permanently. A 5-energy card returns 2.5 energy.
- Choose the sword or your hero's spell above your portrait, then select any enemy monster or the opposing hero. Each is available once per turn. The sword has 3 attack and grants 1 energy even when blocked. Only the hero's sword earns energy. Hero spells cost 3 energy, bypass monster defense and respect hero protection.
- Select a ready monster, then an enemy monster or the opposing portrait. Tap the same attacker to cancel. Red marks legal targets and the preview shows damage after defense. Both sides can attack a hero directly. Monsters take at least 1 damage, calculated as attack minus one third of defense, rounded up. Lady Lenore reduces each hit to her hero by 1 and restores up to 3 HP on death.
- Cast spells directly from your hand, even on the turn you draw them. Fireball, Winter Rose and Borrowed Time require a highlighted target. Tap the card again or press Escape to cancel before spending energy. Other spells resolve as soon as you tap the card. Cast spells go to a separate discard pile. Summons and revivals always choose monsters.
- Entry effects and passive spells resolve automatically. Select a ready Mistbeast and use its Sacrifice button for energy instead of attacking. A revived monster returns at full health with its earned attack bonuses.
- Deploy, cast and attack in any order. End the turn to save energy. If ending the turn is your only move, the interface passes automatically. Empty decks skip the draw. A hero at zero HP loses. Heroes can still fight after both decks run out.

## Hero spells

| Hero | Spell | Effect |
| --- | --- | --- |
| Scarlet Masque | Wildfire | Deal 7 damage. |
| El Clankero | Overcharge | Deal 5 damage and refund 2 energy on a monster kill. |
| Razor Belle | Blood Bite | Deal 5 damage, plus 3 if the target is wounded. |
| Moss Marshal | Emerald Briars | Deal 4 damage and gain 3 shield. |

The sound button cycles through music and effects, effects only and silence. The game remembers the setting when local storage is available.

## Reading a card

[Standard card layout](docs/card-layout.jpg) · [View all 16 monster cards](docs/monster-cards.jpg) · [View all 10 spell cards](docs/spell-cards.jpg)

Hover, focus with the keyboard or hold a card on a touchscreen to inspect it. The lightning bolt at the upper right shows the energy cost. The heart at the upper left shows remaining health. The sword on the lower left gives attack and the shield on the lower right gives defense. These values reflect current buffs and damage. Silver wings mark Spirits and a wolf marks Beasts. Spell cards have a violet star in place of health and name their target below the painting. The standard view uses short ability summaries. Inspect the card for its complete rules.

## Where to make changes

| Area | Files |
| --- | --- |
| Card stats and artwork | `src/config/monsters/` groups definitions by race. Match each key to `public/img/monsters/<key>.webp`. The common layout lives in `src/components/ui/CardFace.vue`, with one frame per race in `public/img/frames/`. The asset catalog in `src/config/assets.js` also maps portraits, battlefield and interface art. Original SVGs are preserved in `public/img/classic/`. |
| Spell values and rules | `src/config/spells.js` defines monster abilities. `src/config/spellCards.js` defines castable spells, with illustrations in `public/img/spells/` and targeting and resolution in `src/services/gameEngine/spellCards.js`. `src/config/rules.js` sets health, energy, damage and AI pacing. The public catalog is `src/config/index.js`. |
| Hero actions and sales | `src/config/heroActions.js` defines the sword and each hero's spell. `src/services/gameEngine/hero.js` resolves them. Set `saleFraction` in `src/config/rules.js`. |
| Sound | `public/audio/arena.mp3` contains 24 edited cues. `src/config/soundCues.js` lists their offsets and durations. `src/config/soundscape.js` layers those cues with tuned instruments for each action. |
| Music | `src/config/score.js` holds the chords and patterns for each mood. The score is synthesized live in `src/services/audio/`: `instruments.js` defines the voices, `conductor.js` writes and schedules the bars and `mixer.js` adds the hall reverb, limiter and ducking. |
| New effects | Add the effect in `src/services/gameEngine/combat.js`. For an activated ability also register its legal choices in `moves.js`, handle it in `gameEngine.js` and expose a battlefield control. |
| Heroes | Every hero is both playable and a possible opponent. Create a profile in `src/config/players/` with six ratings from 0 to 100. Register it with a key, title, portrait, spell and specialty in that folder's `index.js`. |
| Vue integration | `src/pages/LandingPage.vue` connects the three areas in `src/components/game/`. `useGame` owns the match and selection. `usePlayer`, `useBattlefield` and `useOpponent` handle the hand, targeting and cancellable AI turns. |

## Engine and AI

The service runs without Vue or timers. Import from `src/services/gameEngine/gameEngine.js`. This entry point alone imports helpers and connects them with the rules and roster. The helpers accept their inputs as arguments and can be tested independently.

Each move returns structured events. `useGame` adds the turn and actor to the live history, including automatic passes. The scroll icon opens the combat log. `useCombatEffects` measures pieces before and after the Vue update, so effects can still hit a card removed by lethal damage. `src/services/battleEffects.js` uses Motion Mini for cards in flight, strikes and rune circles, and native Web Animations to move live cards. `src/services/particles.js` draws sparks, petals and projectiles on one canvas and stops its frame loop when nothing is moving. Spell colors are in `src/scss/_effects.scss`. Attack damage and the log update at impact. New moves wait for the effects to finish. Enable reduced motion in the OS to skip the animations and their delays.

### Online play

Online matches need a WebSocket game server, which is not part of the project yet. The client looks for it at `ws://localhost:8080` unless `VITE_ONLINE_URL` is set at build time. `src/config/online.js` holds the address and timings.

`src/services/gameEngine/onlineGame.js` wraps the engine for two people. The server keeps the full game, resolves moves with `applyOnlineMove` and sends each player only `onlineViewFor` and `onlineEventsFor`. `useOnlineGame` replaces the AI while an online match is on the board. Messages are JSON:

| From | Message | Meaning |
| --- | --- | --- |
| Client | `{ type: "join", heroKey }` | Find a match. |
| Client | `{ type: "rejoin", token }` | Return to a match. |
| Client | `{ type: "move", move: { type, cardId, targetId } }` | Try a move. The server adds the side. |
| Client | `{ type: "leave" }` | Forfeit. |
| Server | `{ type: "waiting" }` | No opponent yet. |
| Server | `{ type: "start", token, view }` | A match begins. |
| Server | `{ type: "resume", token, view, history, rivalAway, forfeit }` | Replace the board after `rejoin` or a rejected move. |
| Server | `{ type: "update", actor, events, view, forfeit }` | A move happened. `actor` is `user` or `ai` as this player sees it. |
| Server | `{ type: "rival", away }` | The opponent dropped or returned. |
| Server | `{ type: "expired" }` | The token has no match. |
| Server | `{ type: "ping" }` | Sent every 10 seconds, also while waiting. |

### Local play

`createGame(random, heroKey)` starts a match, `legalMoves(game)` lists choices and `applyMove(game, move, random)` validates a move and returns the next state. Treat snapshots as immutable. Tests can inject a deterministic random function returning a number in [0, 1).

`evaluateStep(game, profile)` scores legal moves using the same transitions as live play. It returns a move for the active side or null after game over. Opponent selection, deck shuffling and spell effects use live randomness. Search uses the public board, graveyard, spent spells and card counts to model two possible opposing hands. It sorts its own remaining deck for simulation. This lets it consider opposing replies without inspecting hidden cards or the next draw.

| Rating | Influence |
| --- | --- |
| Aggressiveness | Weighs hero damage against eliminating monsters. |
| Strategy | Increases the number of opponent replies and branches examined. |
| Adaptability | Increases the penalty for incoming damage as health falls. |
| Combination play | Values spell interactions and extends same-turn plans. |
| Risk tolerance | Balances expected value against poor outcomes and damage to the hero. |
| Patience | Values saved energy and the strongest upcoming affordable deployment. |

Razor Belle favors immediate pressure. Scarlet Masque pushes damage and same-turn combinations. Moss Marshal prioritizes board control. El Clankero considers up to three actions of his own and three opposing actions using minimax with alpha-beta pruning. Forced draws do not consume that budget. Search ranks all initial moves and expands a limited set of promising branches, keeping sacrifices and passes available. This is a bounded estimate and can miss longer combinations. The AI replans after each actual spell or attack.
