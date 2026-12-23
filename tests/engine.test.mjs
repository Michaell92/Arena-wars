import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import {
  assets,
  monsters,
  players,
  rules,
  spells,
  spellCards,
} from "../src/config/index.js";
import {
  applyMove,
  attackPower,
  createGame,
  damageAfterDefense,
  defensePower,
  legalMoves,
} from "../src/services/gameEngine/gameEngine.js";
import { place, position, step } from "./fixtures.mjs";

test("each monster has a unique key, visible artwork and a spell", () => {
  assert.equal(new Set(monsters.map((card) => card.key)).size, monsters.length);
  for (const card of monsters) {
    assert.ok(card.description && spells[card.spell]);
    assert.ok(existsSync("public" + card.image));
    assert.ok(existsSync("public" + assets.frames[card.race]));
    assert.ok(card.magic.title);
  }
  for (const image of [
    assets.battlefield,
    assets.rose,
    assets.feathers,
    ...Object.values(assets.portraits),
    assets.deck,
  ])
    assert.ok(existsSync("public" + image));
});

test("each reset starts fresh, rolls an opponent and isolates the decks", () => {
  const first = createGame(() => 0);
  first.user.deck[0].health = 0;
  first.ai.graveyard.push(first.ai.deck.pop());
  const second = createGame(() => 0);
  assert.equal(second.user.health, rules.startingHealth);
  assert.equal(second.ai.energy, rules.startingEnergy);
  assert.equal(second.ai.graveyard.length, 0);
  assert.ok(second.user.deck[0].health > 0 && first.ai.deck[0].health > 0);
  for (const hero of players) {
    const rivals = players.filter((player) => player !== hero);
    for (const [i, rival] of rivals.entries()) {
      const game = createGame(() => (i + 0.5) / rivals.length, hero.key);
      assert.equal(game.hero, hero);
      assert.equal(game.user.power, hero.power);
      assert.equal(game.opponent, rival);
      assert.equal(game.ai.power, rival.power);
    }
  }
  assert.throws(() => createGame(() => 0, "nobody"), /Unknown hero/);
});

test("both sides draw once, wait a turn to deploy and wait another to attack", () => {
  let game = { ...position(), needsDraw: true };
  assert.deepEqual(legalMoves(game), [{ side: "user", type: "draw" }]);
  assert.throws(() => applyMove(game, { side: "ai", type: "draw" }), /Illegal/);
  assert.throws(() => step(game, "endTurn"), /Illegal/);
  const id = game.user.deck[0].id;
  const cost = game.user.deck[0].cost;
  game = step(game, "draw");
  assert.throws(() => step(game, "draw"), /Illegal/);
  assert.throws(() => step(game, "deploy", id), /Illegal/);
  game = step(game, "endTurn");
  assert.equal(game.user.energy, rules.startingEnergy + rules.energyPerTurn);
  game = step(game, "draw");
  assert.ok(!legalMoves(game).some((move) => move.type === "deploy"));
  assert.ok(legalMoves(game).some((move) => move.type === "heroAttack"));
  game = step(step(game, "endTurn"), "draw");
  const before = game;
  game = step(game, "deploy", id);
  assert.equal(
    game.user.energy,
    Number((before.user.energy - cost).toFixed(1))
  );
  assert.equal(game.user.hand.length, 1);
  assert.equal(before.user.board.length, 0);
  assert.throws(() => step(game, "attack", id, "hero"), /Illegal/);
  for (let i = 0; i < 2; i++) game = step(step(game, "endTurn"), "draw");
  assert.throws(() => step(game, "attack", id, "bad-target"), /Illegal/);
  game = step(game, "attack", id, "hero");
  assert.throws(() => step(game, "attack", id, "hero"), /Illegal/);
});

test("rejects overspending, invalid sacrifices, and targeting allies", () => {
  const game = position();
  const costly = place(game.user, "nightHunter", "hand");
  const ally = place(game.user, "rotghoul");
  assert.throws(() => step(game, "deploy", costly), /Illegal/);
  assert.throws(() => step(game, "sacrifice", ally), /Illegal/);
  assert.throws(() => step(game, "attack", ally, ally), /Illegal/);
});

test("Rotghoul rolls once, never attacks a third time", () => {
  const game = position();
  const id = place(game.user, "rotghoul");
  const failed = step(game, "attack", id, "hero", 0.5);
  assert.equal(failed.user.board[0].ready, false);
  const success = step(game, "attack", id, "hero", 0.49);
  const twice = step(success, "attack", id, "hero");
  assert.equal(twice.ai.health, rules.startingHealth - 10);
  assert.throws(() => step(twice, "attack", id, "hero"), /Illegal/);
});

test("deaths are immediate, Herder gains attack and NightHunter tracks both boards", () => {
  const game = position();
  const herder = place(game.user, "lonelyHerder");
  const hunter = place(game.user, "nightHunter");
  const victim = place(game.ai, "mistbeast");
  assert.equal(attackPower(game, game.user.board[1]), 13);
  const next = step(game, "attack", herder, victim);
  assert.equal(next.ai.board.length, 0);
  assert.equal(next.ai.graveyard[0].id, victim);
  assert.equal(next.user.board[0].attack, 13);
  assert.equal(attackPower(next, next.user.board[1]), 12);
  assert.throws(() => step(next, "attack", hunter, victim), /Illegal/);
  assert.equal(game.ai.board[0].health, 3);
});

test("Vexmirage and Buffalo defenses update without stacking across reads", () => {
  const game = position();
  const id = place(game.user, "emberfang");
  const target = place(game.ai, "netherBuffalo", "board", { health: 7 });
  place(game.ai, "vexmirage");
  assert.equal(defensePower(game.ai, game.ai.board[0]), 13);
  assert.equal(defensePower(game.ai, game.ai.board[1]), 15);
  const { ai } = step(game, "attack", id, target);
  assert.equal(ai.board[0].health, 4);
  assert.equal(defensePower(ai, ai.board[0]), 23);
  ai.board.pop();
  assert.equal(defensePower(ai, ai.board[0]), 20);
  assert.equal(damageAfterDefense(2, 20), 1);
});

test("Mistbeast funds AncientKeeper, which revives it exhausted at full health", () => {
  const game = position();
  game.user.energy = 3;
  const id = place(game.user, "mistbeast", "board", { health: 1 });
  const keeper = place(game.user, "ancientKeeper", "hand");
  const paid = step(game, "sacrifice", id);
  assert.equal(paid.user.energy, 5);
  const result = step(paid, "deploy", keeper);
  assert.equal(result.user.graveyard.length, 0);
  assert.equal(result.user.energy, 0);
  assert.equal(result.user.board[1].id, id);
  assert.equal(result.user.board[1].health, 3);
  assert.equal(result.user.board[1].ready, false);
});

test("Dreambrood removes its summon from the deck and triggers lethal Firebolt", () => {
  const game = position();
  const id = place(game.user, "dreambrood", "hand");
  game.user.deck = game.user.deck.filter((card) => card.key === "emberfang");
  game.ai.health = 2;
  const result = step(game, "deploy", id);
  assert.equal(result.user.deck.length, 0);
  assert.equal(result.user.board.length, 2);
  assert.equal(result.ai.health, 0);
  assert.equal(result.winner, "user");
  assert.deepEqual(legalMoves(result), []);
  assert.throws(() => step(result, "endTurn"), /Illegal/);
});

test("empty sources are safe, and exhausted decks still allow combat", () => {
  let game = position();
  const id = place(game.user, "dreambrood", "hand");
  const keeper = place(game.ai, "ancientKeeper", "hand");
  game.user.deck = [];
  game.ai.deck = [];
  game = step(step(game, "deploy", id), "endTurn");
  assert.equal(game.needsDraw, false);
  game = step(step(game, "deploy", keeper), "endTurn");
  assert.equal(game.ai.board.length, 1);
  assert.equal(
    step(game, "attack", id, "hero").ai.health,
    rules.startingHealth - 2
  );
});

test("Hellwing heals up to the cap and direct lethal freezes play", () => {
  const game = position("ai");
  const id = place(game.ai, "hellwing");
  place(game.user, "vexmirage");
  game.ai.health -= 1;
  game.user.health = 5;
  const result = step(game, "attack", id, "hero");
  assert.equal(result.ai.health, rules.startingHealth);
  assert.equal(result.winner, "ai");
  assert.equal(legalMoves(result).length, 0);
});

test("after the last sacrifice, heroes can still finish the match", () => {
  const game = position();
  const id = place(game.user, "mistbeast");
  game.user.deck = [];
  game.ai.deck = [];
  const result = step(game, "sacrifice", id);
  assert.equal(result.winner, null);
  assert.equal(step(result, "heroAttack", undefined, "hero").ai.health, 97);
});

test("each opening hand has an affordable option after drawing", () => {
  for (let seed = 1; seed <= 60; seed++) {
    let value = seed;
    const game = createGame(
      () => (value = (value * 16807) % 2147483647) / 2147483647
    );
    for (const player of [game.user, game.ai]) {
      assert.equal(player.hand.length, rules.openingHand);
      assert.equal(
        player.hand.length + player.deck.length,
        monsters.length + spellCards.length
      );
      assert.ok(
        player.hand.some((card) => card.cost <= player.energy && card.ready)
      );
    }
    assert.ok(
      legalMoves(step(game, "draw")).some((move) => move.type === "deploy")
    );
  }
});

test("spell events identify caster, target and actual outcome for the UI", () => {
  const game = position();
  const summoner = place(game.user, "dreambrood", "hand");
  game.user.deck = game.user.deck.filter((card) => card.key === "emberfang");
  const summoned = game.user.deck[0].id;
  const result = step(game, "deploy", summoner);
  const [, summon, bolt] = result.events;
  assert.equal(summon.source, summoner);
  assert.equal(summon.target, summoned);
  assert.equal(bolt.spell, "firebolt");
  assert.equal(bolt.source, summoned);
  assert.equal(bolt.target, "ai");
  assert.equal(bolt.amount, -spells.firebolt.damage);
  assert.equal(game.events.length, 0);
});

test("Buffalo casts Fortify once on crossing its health threshold", () => {
  const game = position();
  const first = place(game.user, "emberfang");
  const second = place(game.user, "mistbeast");
  const target = place(game.ai, "netherBuffalo", "board", { health: 8 });
  const hit = step(game, "attack", first, target);
  assert.equal(hit.events[1].spell, "fortify");
  assert.equal(hit.events[1].target, target);
  assert.equal(step(hit, "attack", second, target).events.length, 1);
});

test("Lady Lenore protects her hero from strikes and spells, then heals on death", () => {
  let game = position();
  const lenore = place(game.ai, "ladyLenore");
  const bolt = place(game.user, "emberfang", "hand");
  const striker = place(game.user, "hellwing");
  const finisher = place(game.user, "netherBuffalo");
  game = step(game, "deploy", bolt);
  assert.equal(game.ai.health, rules.startingHealth - 2);
  assert.equal(game.events.at(-1).amount, -2);
  game = step(game, "attack", striker, "hero");
  assert.equal(game.ai.health, rules.startingHealth - 6);
  assert.equal(game.events[0].amount, -4);
  game = step(game, "attack", finisher, lenore);
  assert.equal(game.ai.health, rules.startingHealth - 3);
  assert.equal(game.events.at(-1).amount, 3);
  assert.equal(game.ai.board.length, 0);
  const ally = place(game.user, "velvetMoth");
  game = step(game, "attack", ally, "hero");
  assert.equal(game.ai.health, rules.startingHealth - 5);
});
