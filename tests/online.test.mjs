import assert from "node:assert/strict";
import test from "node:test";
import { players } from "../src/config/index.js";
import {
  applyMove,
  legalMoves,
} from "../src/services/gameEngine/gameEngine.js";
import {
  applyOnlineMove,
  createOnlineGame,
  onlineEventsFor,
  onlineViewFor,
  swapOnlineSeats,
} from "../src/services/gameEngine/onlineGame.js";
import { place, position } from "./fixtures.mjs";

// A repeatable stand-in for Math.random, so failures can be replayed.
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

test("online players choose both heroes, including the same one", () => {
  for (const first of players) {
    for (const second of players) {
      const game = createOnlineGame(first.key, second.key, () => 0);
      assert.equal(game.hero, first);
      assert.equal(game.user.power, first.power);
      assert.equal(game.opponent, second);
      assert.equal(game.ai.power, second.power);
    }
  }
  const hero = players[0].key;
  assert.throws(() => createOnlineGame("nobody", hero), /Unknown hero/);
  assert.throws(() => createOnlineGame(hero, "nobody"), /Unknown hero/);
  assert.throws(() => createOnlineGame(hero), /Unknown hero/);
});

for (const actor of ["user", "ai"]) {
  const rival = actor === "user" ? "ai" : "user";

  test(`online draws by ${actor} are only named to that player`, () => {
    const game = { ...position(actor), needsDraw: true };
    const card = game[actor].deck[0];
    const move = { side: actor, type: "draw" };
    const { events } = applyOnlineMove(game, move);
    const [own] = onlineEventsFor(events, actor, actor);
    assert.equal(own.target, card.id);
    assert.ok(own.message.includes(card.name));
    assert.deepEqual(onlineEventsFor(events, actor, rival), [
      { type: "draw", target: "ai-hand", message: "Drew a card." },
    ]);
  });

  test(`online sales by ${actor} are only named to that player`, () => {
    const game = position(actor);
    const { key, name } = game[actor].deck.find((c) => c.type === "monster");
    const cardId = place(game[actor], key, "hand");
    const move = { side: actor, type: "sell", cardId };
    const { events } = applyOnlineMove(game, move);
    const [own] = onlineEventsFor(events, actor, actor);
    assert.equal(own.source, cardId);
    assert.equal(own.target, "user");
    assert.ok(own.message.includes(name));
    const [hidden] = onlineEventsFor(events, actor, rival);
    assert.equal(hidden.source, "ai-hand");
    assert.equal(hidden.target, "ai");
    assert.equal(hidden.amount, own.amount);
    assert.ok(!JSON.stringify(hidden).includes(name));
    assert.ok(!JSON.stringify(hidden).includes(cardId));
  });

  test(`online hits by ${actor} point at the right hero for each player`, () => {
    const game = position(actor);
    const move = { side: actor, type: "heroAttack", targetId: "hero" };
    const { events } = applyOnlineMove(game, move);
    const [own] = onlineEventsFor(events, actor, actor);
    const [seen] = onlineEventsFor(events, actor, rival);
    assert.deepEqual([own.source, own.target], ["user", "ai"]);
    assert.deepEqual([seen.source, seen.target], ["ai", "user"]);
  });

  test(`online moves out of turn are rejected while ${actor} plays`, () => {
    const game = position(actor);
    const move = { side: rival, type: "endTurn" };
    assert.throws(() => applyOnlineMove(game, move), /Illegal/);
  });
}

test("online matches follow exactly the same rules as the engine", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const pick = seeded(seed);
    let game = createOnlineGame("razorBelle", "mossMarshal", seeded(seed));
    for (let step = 0; step < 400 && !game.winner; step++) {
      const moves = legalMoves(game);
      const move = moves[Math.floor(pick() * moves.length)];
      const online = applyOnlineMove(game, move, seeded(seed + step));
      const engine = applyMove(game, move, seeded(seed + step));
      assert.deepEqual({ ...online, events: [] }, { ...engine, events: [] });
      assert.deepEqual(swapOnlineSeats(swapOnlineSeats(online)), online);
      game = online;
    }
  }
});

test("online views never reveal hidden cards and keep every legal move", () => {
  const cardIds = (cards) => cards.map((card) => card.id);
  for (let seed = 1; seed <= 15; seed++) {
    const random = seeded(seed);
    let game = createOnlineGame("elClankero", "scarletMasque", random);
    for (let step = 0; step < 300 && !game.winner; step++) {
      for (const viewer of ["user", "ai"]) {
        const rival = viewer === "user" ? "ai" : "user";
        // What arrives after travelling as JSON.
        const text = JSON.stringify(onlineViewFor(game, viewer));
        const view = JSON.parse(text);
        for (const id of cardIds([
          ...game[viewer].deck,
          ...game[rival].deck,
          ...game[rival].hand,
          ...game[rival].sold,
        ]))
          assert.ok(!text.includes(`"${id}"`), `${viewer} can see ${id}`);
        assert.deepEqual(cardIds(view.user.hand), cardIds(game[viewer].hand));
        assert.equal(view.user.deck.length, game[viewer].deck.length);
        assert.equal(view.ai.deck.length, game[rival].deck.length);
        assert.equal(view.ai.hand.length, game[rival].hand.length);
        const types = view.user.deck.map((card) => card.type);
        assert.deepEqual(types, types.toSorted());
        if (game.active === viewer)
          assert.deepEqual(
            legalMoves(view),
            legalMoves(game).map((move) => ({ ...move, side: "user" }))
          );
      }
      const moves = legalMoves(game);
      const move = moves[Math.floor(random() * moves.length)];
      game = applyOnlineMove(game, move, random);
    }
  }
});
