import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { effectScope } from "vue";
import {
  assets,
  heroSpells,
  players,
  rules,
  sword,
} from "../src/config/index.js";
import { soundCues } from "../src/config/soundCues.js";
import { useGame } from "../src/composables/useGame.js";
import {
  evaluateStep,
  legalMoves,
  applyMove,
} from "../src/services/gameEngine/gameEngine.js";
import { place, position, step } from "./fixtures.mjs";

const hero = (state, type, target = "hero") =>
  step(state, type, undefined, target);

test("the sword hits an enemy monster, earns one energy and refreshes next turn", () => {
  const game = position();
  const ally = place(game.user, "mistbeast");
  const foe = place(game.ai, "vexmirage");
  game.user.energy = 2;
  assert.throws(() => hero(game, "heroAttack", ally));
  assert.throws(() => hero(game, "heroSpell"));
  const struck = hero(game, "heroAttack", foe);
  assert.equal(struck.ai.board[0].health, 14);
  assert.equal(struck.user.energy, 3);
  assert.equal(game.user.energy, 2);
  assert.throws(() => hero(struck, "heroAttack"));
  const cast = hero(struck, "heroSpell", foe);
  assert.equal(cast.user.energy, 0);
  assert.equal(cast.ai.board[0].health, 7);
  cast.user.energy = 5;
  assert.throws(() => hero(cast, "heroSpell"));
  assert.equal(step(cast, "attack", ally, "hero").user.energy, 5);
  const next = step(step(step(cast, "endTurn"), "draw"), "endTurn");
  assert.ok(next.user.spellReady && next.user.swordReady);
  assert.throws(() => hero(next, "heroAttack"));
  assert.equal(hero(step(next, "draw"), "heroAttack").ai.health, 97);
});

test("hero damage previews account for shields, monster armor and Lenore", () => {
  const scope = effectScope();
  const view = scope.run(useGame);
  const game = position();
  game.ai.shield = 2;
  place(game.ai, "ladyLenore");
  view.game.value = game;
  view.selectHero("heroAttack");
  assert.equal(view.enemies.value[0].damage, 2);
  assert.equal(view.heroDamage.value, 0);
  assert.ok(view.canTargetHero.value);
  view.attack("hero");
  assert.equal(view.game.value.ai.shield, 0);
  assert.equal(view.game.value.ai.health, 100);
  assert.equal(view.game.value.user.energy, 6);
  view.selectHero("heroSpell");
  assert.equal(view.heroDamage.value, 6);
  assert.equal(view.enemies.value[0].damage, 7);
  view.attack("hero");
  assert.equal(view.game.value.ai.health, 94);
  assert.equal(view.game.value.active, "ai");
  assert.equal(view.game.value.user.energy, 3 + rules.energyPerTurn);
  assert.ok(!view.canStrike.value && !view.canInvoke.value);
  scope.stop();
});

test("each AI power pays its configured cost and resolves its own effect", () => {
  assert.equal(new Set(Object.values(heroSpells).map((s) => s.key)).size, 4);
  for (const opponent of players) {
    const game = position("ai");
    game.ai.power = opponent.power;
    game.user.health = 80;
    const spell = opponent.power;
    const target = place(game.user, "mistbeast");
    const result = hero(game, "heroSpell");
    assert.equal(result.events[0].spell, spell.key);
    assert.equal(result.ai.energy, rules.startingEnergy - spell.cost);
    assert.equal(result.user.health, 80 - spell.damage - (spell.bonus || 0));
    assert.equal(result.ai.shield, spell.shield || 0);
    assert.throws(() => hero(result, "heroSpell"));
    const kill = hero(game, "heroSpell", target);
    assert.equal(kill.user.graveyard.length, 1);
    assert.equal(
      kill.ai.energy,
      rules.startingEnergy - spell.cost + (spell.refund || 0)
    );
  }
});

test("only monsters can be sold, including newly drawn or unaffordable ones", () => {
  const scope = effectScope();
  const view = scope.run(useGame);
  const game = position();
  game.user.energy = 0.3;
  const id = place(game.user, "hellwing", "hand", { ready: false });
  const spell = place(game.user, "fireball", "hand");
  view.game.value = game;
  assert.equal(view.hand.value[0].available, false);
  assert.equal(view.hand.value[0].canSell, true);
  view.openCard(id);
  assert.equal(view.menu.value, id);
  assert.equal(view.game.value.user.energy, 0.3);
  view.openCard(id);
  assert.equal(view.menu.value, null);
  view.openCard(id);
  view.sellCard(id);
  assert.equal(view.menu.value, null);
  assert.equal(view.game.value.user.energy, 2.8);
  assert.equal(view.game.value.user.sold[0].id, id);
  assert.throws(() => step(view.game.value, "sell", id));
  assert.equal(view.game.value.user.graveyard.length, 0);
  assert.equal(view.hand.value[0].canSell, false);
  assert.equal(view.hand.value[0].price, null);
  view.sellCard(spell);
  assert.throws(() => step(view.game.value, "sell", spell));
  assert.equal(view.game.value.user.hand[0].id, spell);
  assert.equal(view.game.value.user.energy, 2.8);
  assert.equal(view.game.value.user.spentSpells.length, 0);
  assert.equal(view.game.value.user.sold.length, 1);
  assert.equal(game.user.hand.length, 2);
  assert.equal(game.user.sold.length, 0);
  scope.stop();
});

test("a spell click casts immediately or waits for a target without opening the sale menu", () => {
  const scope = effectScope();
  const view = scope.run(useGame);
  const game = position();
  const monster = place(game.user, "hellwing", "hand");
  const shield = place(game.user, "shield", "hand");
  const fireball = place(game.user, "fireball", "hand");
  view.game.value = game;
  view.openCard(monster);
  view.openCard(shield);
  assert.equal(view.menu.value, null);
  assert.equal(view.game.value.user.shield, 10);
  assert.equal(view.game.value.user.energy, 3);
  view.openCard(fireball);
  assert.equal(view.menu.value, null);
  assert.equal(view.selection.value, fireball);
  assert.equal(view.phase.value, "Target");
  view.openCard(fireball);
  assert.equal(view.selection.value, null);
  assert.equal(view.game.value.user.energy, 3);
  view.openCard(fireball);
  view.attack("hero");
  assert.equal(view.game.value.ai.health, 91);
  assert.equal(view.game.value.user.energy, 0);
  assert.equal(view.game.value.user.spentSpells.length, 2);
  scope.stop();
});

test("AI draws and sales never identify hidden cards in public events", () => {
  const game = position("ai");
  const monster = place(game.ai, "hellwing", "hand");
  const spell = place(game.ai, "shield", "hand");
  game.needsDraw = true;
  const drawn = step(game, "draw");
  assert.deepEqual(drawn.events, [
    { type: "draw", target: "ai-hand", message: "Drew a card." },
  ]);
  assert.throws(() => step(drawn, "sell", spell));
  const sold = step(drawn, "sell", monster);
  assert.equal(sold.events[0].source, "ai-hand");
  assert.doesNotMatch(JSON.stringify(sold.events), /hellwing/i);
});

test("El Clankero sells to fund an otherwise unaffordable lethal Overcharge", () => {
  const game = position("ai");
  game.ai.energy = 1;
  game.ai.swordReady = false;
  game.ai.power = heroSpells.elClankero;
  game.user.health = 5;
  const id = place(game.ai, "hellwing", "hand");
  const sale = evaluateStep(game, players[0]);
  assert.deepEqual(sale, { type: "sell", side: "ai", cardId: id });
  const paid = applyMove(game, sale);
  const hit = evaluateStep(paid, players[0]);
  assert.equal(hit.type, "heroSpell");
  const final = applyMove(paid, hit);
  assert.equal(final.winner, "ai");
  assert.deepEqual(legalMoves(final), []);
});

test("action icons and non-overlapping sound cues are packaged with the game", () => {
  for (const path of [
    sword.icon,
    assets.action("sell"),
    ...Object.values(heroSpells).map((spell) => assets.action(spell.key)),
  ]) {
    assert.ok(existsSync("public" + path));
  }
  assert.ok(existsSync("public/audio/arena.mp3"));
  let end = 0;
  for (const [start, length] of Object.values(soundCues)) {
    assert.ok(length > 0 && start >= end - 0.001);
    end = start + length;
  }
});
