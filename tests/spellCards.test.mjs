import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { effectScope } from "vue";
import { assets, players, rules, spellCards } from "../src/config/index.js";
import { useGame } from "../src/composables/useGame.js";
import {
  createGame,
  evaluateStep,
  legalMoves,
} from "../src/services/gameEngine/gameEngine.js";
import { place, position, step } from "./fixtures.mjs";

function pass(game) {
  const next = step(game, "endTurn");
  return !next.winner && next.needsDraw ? step(next, "draw") : next;
}

test("both decks contain all ten illustrated spells and gain exactly 13 energy in ten turns", () => {
  assert.equal(spellCards.length, 10);
  assert.equal(new Set(spellCards.map((card) => card.key)).size, 10);
  assert.ok(existsSync("public" + assets.frames.spell));
  for (const card of spellCards) assert.ok(existsSync("public" + card.image));
  let game = createGame(() => 0);
  for (const player of [game.user, game.ai]) {
    assert.deepEqual(
      player.hand.map((card) => card.type),
      ["monster", "spell"]
    );
    assert.equal(
      [...player.hand, ...player.deck].filter((card) => card.type === "spell")
        .length,
      10
    );
  }
  game = step(game, "draw");
  for (let turn = 0; turn < 20; turn++) game = pass(game);
  assert.equal(game.user.energy, rules.startingEnergy + 13);
  assert.equal(game.ai.energy, rules.startingEnergy + 13);
});

test("a drawn spell can be cast immediately, never deployed, replayed or revived", () => {
  const game = position();
  const bolt = game.user.deck.find((card) => card.key === "fireball");
  game.user.deck = [bolt];
  game.needsDraw = true;
  const drawn = step(game, "draw");
  assert.throws(() => step(drawn, "deploy", bolt.id));
  assert.throws(() => step(drawn, "cast", bolt.id));
  assert.throws(() => step(drawn, "cast", bolt.id, "user"));
  assert.throws(() =>
    step(
      { ...drawn, user: { ...drawn.user, energy: 2.9 } },
      "cast",
      bolt.id,
      "hero"
    )
  );
  const result = step(drawn, "cast", bolt.id, "hero");
  assert.equal(result.ai.health, 91);
  assert.equal(result.user.energy, 2);
  assert.equal(result.user.board.length + result.user.graveyard.length, 0);
  assert.equal(result.user.spentSpells[0].id, bolt.id);
  assert.equal(drawn.user.spentSpells.length, 0);
  assert.throws(() => step(result, "cast", bolt.id, "hero"));
});

test("Fireball bypasses monster defense and resolves death effects", () => {
  const game = position();
  game.ai.health = 82;
  const target = place(game.ai, "ladyLenore", "board", { defense: 90 });
  const id = place(game.user, "fireball", "hand");
  const result = step(game, "cast", id, target);
  assert.deepEqual(
    result.events.map((event) => event.type),
    ["spell", "death", "spell"]
  );
  assert.equal(result.ai.health, 85);
  assert.equal(result.ai.graveyard.length, 1);
});

test("Poison ticks on exactly three opposing turns without mutating snapshots", () => {
  const game = position();
  const id = place(game.user, "poison", "hand");
  const cast = step(game, "cast", id);
  let state = cast;
  for (const expected of [97, 94, 91, 91]) {
    state = pass(state);
    assert.equal(state.ai.health, expected);
    state = pass(state);
  }
  assert.equal(state.ai.poison, null);
  assert.equal(cast.ai.poison.turns, 3);
  cast.ai.health = 3;
  assert.equal(pass(cast).winner, "user");
});

test("Moon Shield is one pool, Briar Trap consumes one strike before Drain", () => {
  const game = position();
  const trap = place(game.user, "trap", "hand");
  const shield = place(game.user, "shield", "hand");
  const bat = place(game.ai, "hellwing");
  const stag = place(game.ai, "whiteStag");
  const buffalo = place(game.ai, "netherBuffalo");
  game.ai.health = 70;
  let state = pass(step(step(game, "cast", shield), "cast", trap));
  state = step(state, "attack", bat, "hero");
  assert.equal(state.ai.health, 70);
  assert.equal(state.user.trap, false);
  assert.equal(state.user.shield, 10);
  state = step(state, "attack", stag, "hero");
  assert.equal(state.user.shield, 6);
  state = step(state, "attack", buffalo, "hero");
  assert.equal(state.user.health, 96);
  assert.equal(state.user.shield, 0);
});

test("Night Summons and Dreambrood skip spells, Requiem only selects fallen allies", () => {
  const game = position();
  const summon = place(game.user, "conjure", "hand");
  const revive = place(game.user, "resurrection", "hand");
  assert.throws(() => step(game, "cast", revive));
  const pick = (key) => game.user.deck.find((card) => card.key === key);
  game.user.deck = [pick("heal"), pick("dreambrood"), pick("emberfang")];
  const called = step(game, "cast", summon);
  assert.deepEqual(
    called.user.board.map((card) => card.key),
    ["dreambrood", "emberfang"]
  );
  assert.equal(called.user.deck[0].key, "heal");
  assert.equal(called.ai.health, 97);
  game.user.deck = [pick("heal")];
  assert.throws(() => step(game, "cast", summon));
  const id = place(game.user, "heal", "hand");
  assert.throws(() => step(game, "cast", id));
  const other = position();
  const ally = place(other.user, "emberfang", "graveyard", { health: 0 });
  const ritual = place(other.user, "resurrection", "hand");
  const revived = step(other, "cast", ritual);
  assert.equal(revived.user.board[0].id, ally);
  assert.equal(revived.user.board[0].health, 7);
  assert.equal(revived.user.board[0].ready, false);
  assert.equal(revived.ai.health, 97);
});

test("Storm Surge pays its own cost and Rose Balm respects maximum health", () => {
  const game = position();
  const surge = place(game.user, "surge", "hand");
  const heal = place(game.user, "heal", "hand");
  game.user.energy = 1.3;
  game.user.health = 95;
  const next = step(game, "cast", surge);
  assert.equal(next.user.energy, 4.3);
  const result = step(next, "cast", heal);
  assert.equal(result.user.energy, 2.3);
  assert.equal(result.user.health, 100);
  assert.equal(result.events[0].amount, 5);
});

test("Winter Rose prevents exactly one turn of actions, including sacrifice", () => {
  const game = position();
  const frost = place(game.user, "frost", "hand");
  const victim = place(game.ai, "mistbeast");
  let state = pass(step(game, "cast", frost, victim));
  assert.ok(!legalMoves(state).some((move) => move.cardId === victim));
  state = pass(pass(state));
  assert.ok(
    legalMoves(state).some(
      (move) => move.cardId === victim && move.type === "attack"
    )
  );
});

test("targeting a spell can be canceled, Borrowed Time highlights only a spent ally", () => {
  const scope = effectScope();
  const view = scope.run(useGame);
  const game = position();
  const spent = place(game.user, "mistbeast");
  place(game.user, "whiteStag", "board", { ready: false });
  const spell = place(game.user, "hourglass", "hand");
  view.game.value = game;
  assert.equal(view.phase.value, "Attack");
  assert.equal(view.hand.value[0].available, false);
  view.selectAttacker(spent);
  view.attack("hero");
  assert.equal(view.phase.value, "Cast");
  view.playCard(spell);
  assert.equal(view.phase.value, "Target");
  assert.deepEqual(
    view.allies.value.map((card) => card.available),
    [true, false]
  );
  view.playCard(spell);
  assert.equal(view.selection.value, null);
  assert.equal(view.game.value.user.energy, 5);
  view.playCard(spell);
  view.selectAttacker(spent);
  assert.equal(view.game.value.user.energy, 3);
  assert.equal(view.allies.value[0].available, true);
  scope.stop();
});

test("the AI uses a lethal spell without requiring a monster", () => {
  const game = position("ai");
  const id = place(game.ai, "fireball", "hand");
  game.user.health = 9;
  for (const profile of players) {
    assert.deepEqual(evaluateStep(game, profile), {
      side: "ai",
      type: "cast",
      cardId: id,
      targetId: "hero",
    });
  }
});
