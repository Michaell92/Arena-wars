import test from "node:test";
import assert from "node:assert/strict";
import { effectScope } from "vue";
import { useGame } from "../src/composables/useGame.js";
import { rules } from "../src/config/index.js";
import { place, position } from "./fixtures.mjs";

test("AI steps run once, reject player input, and cancel on restart or disposal", (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const scope = effectScope();
  const view = scope.run(useGame);
  view.drawCard();
  view.endTurn();
  const afterDraw = view.game.value;
  assert.equal(afterDraw.active, "ai");
  view.endTurn();
  view.drawCard();
  assert.equal(view.game.value, afterDraw);
  context.mock.timers.tick(rules.aiStepDelayMs);
  assert.equal(view.game.value.ai.hand.length, rules.openingHand + 1);
  view.startNewGame();
  const reset = view.game.value;
  context.mock.timers.tick(rules.aiStepDelayMs);
  assert.equal(view.game.value, reset);
  assert.equal(view.canDraw.value, true);
  view.drawCard();
  view.endTurn();
  const pending = view.game.value;
  scope.stop();
  context.mock.timers.tick(rules.aiStepDelayMs);
  assert.equal(view.game.value, pending);
});

test("opening a hand menu costs nothing and choosing deploy clears a selected attacker", () => {
  const scope = effectScope();
  const view = scope.run(useGame);
  const state = position();
  const mist = place(state.user, "mistbeast");
  const ember = place(state.user, "emberfang", "hand");
  view.game.value = state;
  view.selectAttacker(mist);
  assert.equal(view.heroDamage.value, 3);
  assert.ok(view.canSacrifice.value);
  view.openCard(ember);
  assert.equal(view.menu.value, ember);
  assert.equal(view.game.value.user.energy, rules.startingEnergy);
  assert.equal(view.game.value.user.hand.length, 1);
  view.playCard(ember);
  assert.equal(view.menu.value, null);
  assert.equal(view.heroDamage.value, 0);
  view.attack("hero");
  assert.equal(view.game.value.ai.health, rules.startingHealth - 3);
  assert.equal(view.game.value.user.energy, rules.startingEnergy - 3);
  assert.equal(view.game.value.user.board.length, 2);
  assert.equal(view.selection.value, null);
  view.selectAttacker(mist);
  view.sacrifice();
  assert.equal(view.game.value.user.graveyard[0].id, mist);
  assert.ok(view.canStrike.value);
  view.endTurn();
  assert.equal(view.game.value.active, "ai");
  scope.stop();
});

for (const first of ["attack", "deploy"]) {
  test(`can ${first} first while the other action is available`, () => {
    const scope = effectScope();
    const view = scope.run(useGame);
    const game = position();
    const attacker = place(game.user, "hellwing");
    const reserve = place(game.user, "vexmirage", "hand");
    const target = place(game.ai, "mistbeast");
    view.game.value = game;

    assert.equal(view.hand.value[0].available, true);
    assert.equal(view.allies.value[0].available, true);
    const attack = () => {
      view.selectAttacker(attacker);
      assert.equal(view.heroDamage.value, 5);
      assert.equal(view.enemies.value[0].damage, 4);
      view.attack(target);
    };
    const deploy = () => view.playCard(reserve);
    if (first === "attack") {
      attack();
      assert.equal(view.hand.value[0].available, true);
      deploy();
    } else {
      deploy();
      assert.equal(view.allies.value[0].available, true);
      attack();
    }
    assert.equal(view.game.value.ai.graveyard.length, 1);
    assert.equal(view.game.value.user.board.length, 2);
    assert.ok(view.canStrike.value);
    view.endTurn();
    assert.equal(view.game.value.active, "ai");
    assert.ok(
      view.history.value.every(
        (entry) => entry.turn === 1 && entry.side === "user"
      )
    );
    const events = view.history.value.map((entry) => entry.type);
    assert.deepEqual(
      events,
      first === "attack"
        ? ["attack", "death", "deploy", "spell", "endTurn"]
        : ["deploy", "spell", "attack", "death", "endTurn"]
    );
    view.startNewGame();
    assert.equal(view.history.value.length, 0);
    scope.stop();
  });
}

test("a hit reveals damage at impact and holds the turn until motion ends", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const scope = effectScope();
  let impact, finish;
  const view = scope.run(() =>
    useGame((events, side, reveal) => {
      assert.equal(side, "user");
      assert.equal(events[0].type, "attack");
      impact = reveal;
      return new Promise((resolve) => {
        finish = resolve;
      });
    })
  );
  const game = position();
  const attacker = place(game.user, "hellwing");
  const target = place(game.ai, "mistbeast");
  view.game.value = game;
  view.selectAttacker(attacker);
  const action = view.attack(target);
  assert.equal(view.resolving.value, true);
  assert.equal(view.game.value.ai.board.length, 1);
  assert.equal(view.history.value.length, 0);
  view.endTurn();
  view.selectAttacker(attacker);
  assert.equal(view.selection.value, null);

  impact();
  assert.equal(view.game.value.ai.graveyard.length, 1);
  assert.equal(view.history.value[0].type, "attack");
  context.mock.timers.tick(5000);
  assert.equal(view.game.value.active, "user");
  finish();
  await action;
  assert.equal(view.resolving.value, false);
  assert.equal(view.canStrike.value, true);
  view.endTurn();
  assert.equal(view.game.value.active, "ai");
  scope.stop();
});

test("a pending animation cannot change a restarted match", async () => {
  const scope = effectScope();
  let impact, finish;
  const view = scope.run(() =>
    useGame((events, side, reveal) => {
      impact = reveal;
      return new Promise((resolve) => {
        finish = resolve;
      });
    })
  );
  const action = view.drawCard();
  view.startNewGame();
  const reset = view.game.value;
  impact();
  finish();
  await action;
  assert.equal(view.game.value, reset);
  assert.equal(view.history.value.length, 0);
  assert.equal(view.canDraw.value, true);
  assert.equal(view.resolving.value, false);
  scope.stop();
});

test("a second tap during deployment cannot spend energy on a neighboring card", async () => {
  const scope = effectScope();
  let finish;
  const view = scope.run(() =>
    useGame((events, side, reveal) => {
      reveal();
      return new Promise((resolve) => {
        finish = resolve;
      });
    })
  );
  const game = position();
  const first = place(game.user, "mistbeast", "hand");
  const second = place(game.user, "emberfang", "hand");
  view.game.value = game;
  const move = view.playCard(first);
  view.playCard(second);
  assert.equal(view.game.value.user.board.length, 1);
  assert.equal(view.game.value.user.energy, 3);
  assert.equal(view.hand.value[0].available, false);
  finish();
  await move;
  assert.equal(view.hand.value[0].available, true);
  scope.stop();
});

test("Lenore reduces the hero preview without changing monster targets", () => {
  const scope = effectScope();
  const view = scope.run(useGame);
  const game = position();
  const attacker = place(game.user, "hellwing");
  place(game.ai, "ladyLenore");
  view.game.value = game;
  view.selectAttacker(attacker);
  assert.equal(view.heroDamage.value, 4);
  assert.equal(view.enemies.value[0].damage, 4);
  view.attack("hero");
  assert.equal(view.game.value.ai.health, rules.startingHealth - 4);
  scope.stop();
});

test("choosing a hero pauses the enemy and carries into a rematch", (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  const scope = effectScope();
  const view = scope.run(useGame);
  view.startNewGame("mossMarshal");
  assert.equal(view.game.value.hero.name, "Moss Marshal");
  assert.notEqual(view.game.value.opponent.key, "mossMarshal");
  view.drawCard();
  view.endTurn();
  const waiting = view.game.value;
  assert.equal(waiting.active, "ai");
  assert.equal(waiting.user.energy, rules.startingEnergy + 1.5);
  view.pause(true);
  context.mock.timers.tick(rules.aiStepDelayMs * 3);
  assert.equal(view.game.value, waiting);
  view.pause(false);
  context.mock.timers.tick(rules.aiStepDelayMs);
  assert.notEqual(view.game.value, waiting);
  view.pause(true);
  view.startNewGame();
  assert.equal(view.game.value.hero.key, "mossMarshal");
  scope.stop();
});
