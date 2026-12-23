import assert from "node:assert/strict";
import test from "node:test";
import { players, monsters, spellCards } from "../src/config/index.js";
import { elClankero } from "../src/config/players/elClankero.js";
import { razorBelle } from "../src/config/players/razorBelle.js";
import { mossMarshal } from "../src/config/players/mossMarshal.js";
import {
  applyMove,
  createGame,
  evaluateStep,
  isLegalMove,
} from "../src/services/gameEngine/gameEngine.js";
import { place, position } from "./fixtures.mjs";

test("personalities choose different targets from the same public position", () => {
  const game = position("ai");
  // Isolate monster planning once the hero has taken both actions.
  game.ai.swordReady = game.ai.spellReady = false;
  place(game.ai, "lonelyHerder");
  const victim = place(game.user, "emberfang");
  const before = global.structuredClone(game);
  assert.equal(evaluateStep(game, razorBelle).targetId, "hero");
  assert.equal(evaluateStep(game, mossMarshal).targetId, victim);
  assert.equal(evaluateStep(game, elClankero).targetId, victim);
  assert.deepEqual(game, before);
  game.user.deck.reverse();
  game.ai.deck.reverse();
  assert.equal(evaluateStep(game, elClankero).targetId, victim);
});

test("searching the opponent reply prevents lethal even with identical scoring weights", () => {
  const game = position("ai");
  // Isolate monster planning once the hero has taken both actions.
  game.ai.swordReady = game.ai.spellReady = false;
  // Mistbeast plus the sword is lethal. The sword alone is not.
  game.ai.health = 6;
  game.user.energy = 0;
  place(game.ai, "lonelyHerder");
  const threat = place(game.user, "mistbeast", "board", { ready: false });
  game.user.deck = []; // No draw to sell for a Wildfire finisher.
  const shortSighted = { ...elClankero, strategy: 0 };
  assert.equal(evaluateStep(game, shortSighted).targetId, "hero");
  assert.equal(evaluateStep(game, elClankero).targetId, threat);
});

test("El Clankero plans a sacrifice into an otherwise unaffordable NightHunter", () => {
  const game = position("ai");
  // Isolate monster planning once the hero has taken both actions.
  game.ai.swordReady = game.ai.spellReady = false;
  game.ai.energy = 8;
  const mist = place(game.ai, "mistbeast");
  const hunter = place(game.ai, "nightHunter", "hand");
  const first = evaluateStep(game, elClankero);
  assert.deepEqual(first, { side: "ai", type: "sacrifice", cardId: mist });
  const paid = applyMove(game, first);
  const second = evaluateStep(paid, elClankero);
  assert.deepEqual(second, { side: "ai", type: "deploy", cardId: hunter });
  assert.equal(applyMove(paid, second).ai.energy, 0);
  assert.equal(evaluateStep(game, razorBelle).type, "attack");
});

test("all players take a winning hit and stop after victory", () => {
  const game = position("ai");
  game.user.health = 3;
  place(game.ai, "hellwing");
  place(game.user, "mistbeast");
  for (const profile of players) {
    const hit = evaluateStep(game, profile);
    assert.equal(hit.targetId, "hero");
    assert.equal(evaluateStep(applyMove(game, hit), profile), null);
  }
});

test("seeded matches finish with legal moves and conserved cards", () => {
  for (const [index, profile] of players.entries()) {
    let seed = index + 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let game = createGame(random);
    game.ai.power = profile.power;
    for (let step = 0; step < 250 && !game.winner; step++) {
      const move = evaluateStep(game, profile);
      assert.ok(isLegalMove(game, move));
      game = applyMove(game, move, random);
      for (const player of [game.user, game.ai]) {
        const cards = [
          ...player.deck,
          ...player.hand,
          ...player.board,
          ...player.graveyard,
          ...player.spentSpells,
          ...player.sold,
        ];
        assert.equal(cards.length, monsters.length + spellCards.length);
        assert.equal(
          new Set(cards.map((card) => card.id)).size,
          monsters.length + spellCards.length
        );
        assert.ok(player.energy >= 0);
        assert.ok(player.board.every((card) => card.health > 0));
      }
    }
    assert.ok(game.winner, profile.name);
  }
});

test("planning an opponent response only reads the size of private zones", () => {
  const game = position("ai");
  place(game.user, "fireball", "hand");
  place(game.user, "nightHunter", "hand");
  place(game.ai, "mistbeast");
  const choice = evaluateStep(game, elClankero);
  for (const zone of ["hand", "deck", "sold"]) {
    game.user[zone] = new Proxy(game.user[zone], {
      get(cards, property) {
        assert.equal(property, "length", "planner read a hidden card");
        return cards.length;
      },
    });
  }
  assert.deepEqual(evaluateStep(game, elClankero), choice);
});
