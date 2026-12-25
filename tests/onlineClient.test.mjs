import assert from "node:assert/strict";
import test from "node:test";
import { effectScope } from "vue";
import { useGame } from "../src/composables/useGame.js";
import { online } from "../src/config/online.js";
import { rules } from "../src/config/index.js";
import {
  applyOnlineMove,
  createOnlineGame,
  onlineEventsFor,
  onlineViewFor,
} from "../src/services/gameEngine/onlineGame.js";

// Stands in for the browser's WebSocket and records what the client sends.
class FakeSocket extends EventTarget {
  static all = [];
  readyState = 0;
  sent = [];
  constructor() {
    super();
    FakeSocket.all.push(this);
  }
  open() {
    this.readyState = 1;
    this.dispatchEvent(new Event("open"));
  }
  send(text) {
    this.sent.push(JSON.parse(text));
  }
  receive(message) {
    const event = new Event("message");
    event.data = JSON.stringify(message);
    this.dispatchEvent(event);
  }
  close() {
    this.readyState = 3;
    this.dispatchEvent(new Event("close"));
  }
}

function setup(context, present) {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  FakeSocket.all = [];
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  for (const [name, value] of Object.entries({
    WebSocket: FakeSocket,
    sessionStorage: storage,
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {
      value,
      configurable: true,
      writable: true,
    });
    context.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  const seated = [];
  const scope = effectScope();
  const view = scope.run(() =>
    useGame(present, undefined, (details) => seated.push(details))
  );
  context.after(() => scope.stop());
  return { view, seated, values, socket: () => FakeSocket.all.at(-1) };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

function start(table, seat = "user") {
  const game = createOnlineGame("razorBelle", "mossMarshal", () => 0);
  table.view.findOnlineMatch("razorBelle");
  table.socket().open();
  table.socket().receive({
    type: "start",
    token: "secret",
    view: onlineViewFor(game, seat),
  });
  return game;
}

function update(table, game, side, type, viewer = "user") {
  const next = applyOnlineMove(game, { side, type }, () => 0);
  table.socket().receive({
    type: "update",
    actor: side === viewer ? "user" : "ai",
    events: onlineEventsFor(next.events, side, viewer),
    view: onlineViewFor(next, viewer),
  });
  return next;
}

test("searching online can be canceled and leaves the AI match alone", (context) => {
  const table = setup(context);
  const { view } = table;
  const before = view.game.value;
  view.findOnlineMatch("razorBelle");
  assert.equal(view.onlineStatus.value, "connecting");
  table.socket().open();
  assert.deepEqual(table.socket().sent, [
    { type: "join", heroKey: "razorBelle" },
  ]);
  table.socket().receive({ type: "waiting" });
  assert.equal(view.onlineStatus.value, "searching");
  view.leaveOnlineMatch();
  assert.equal(view.onlineStatus.value, "idle");
  assert.equal(table.socket().readyState, 3);
  assert.equal(view.game.value, before);
});

test("an unreachable server is reported instead of retried forever", (context) => {
  const table = setup(context);
  table.view.findOnlineMatch("razorBelle");
  table.socket().close();
  assert.equal(table.view.onlineStatus.value, "failed");
  assert.match(table.view.onlineError.value, /cannot be reached/);
  context.mock.timers.tick(online.giveUpMs);
  assert.equal(FakeSocket.all.length, 1);
});

test("online moves wait for the server and the AI never plays", async (context) => {
  const table = setup(context);
  const { view } = table;
  let game = start(table);
  assert.deepEqual(table.seated, [{ resumed: false }]);
  const before = view.game.value;
  view.drawCard();
  view.drawCard();
  assert.deepEqual(table.socket().sent.slice(1), [
    { type: "move", move: { type: "draw" } },
  ]);
  assert.equal(view.game.value, before);
  assert.equal(view.resolving.value, true);

  game = update(table, game, "user", "draw");
  await settle();
  assert.equal(view.resolving.value, false);
  assert.equal(view.game.value.user.hand.length, rules.openingHand + 1);
  view.endTurn();
  game = update(table, game, "user", "endTurn");
  await settle();
  const waiting = view.game.value;
  assert.equal(waiting.active, "ai");
  view.pause(false);
  context.mock.timers.tick(rules.aiStepDelayMs * 3);
  assert.equal(view.game.value, waiting);
  assert.equal(view.canEnd.value, false);

  update(table, game, "ai", "draw");
  await settle();
  assert.equal(view.game.value.ai.hand.length, rules.openingHand + 1);
  const last = view.history.value.at(-1);
  assert.deepEqual(
    [last.message, last.side, last.turn],
    ["Drew a card.", "ai", 2]
  );
});

test("the second online player sees their own side as the user", async (context) => {
  const table = setup(context);
  const game = start(table, "ai");
  const { view } = table;
  assert.equal(view.game.value.hero.key, "mossMarshal");
  assert.equal(view.game.value.opponent.key, "razorBelle");
  assert.equal(view.canDraw.value, false);
  let next = update(table, game, "user", "draw", "ai");
  next = update(table, next, "user", "endTurn", "ai");
  await settle();
  assert.equal(next.active, "ai");
  assert.equal(view.canDraw.value, true);
});

test("online updates play one after another", async (context) => {
  const shown = [];
  const table = setup(context, (events, side, reveal) => {
    return new Promise((resolve) => {
      shown.push(() => (reveal(), resolve()));
    });
  });
  const game = start(table, "ai");
  const next = update(table, game, "user", "draw", "ai");
  update(table, next, "user", "endTurn", "ai");
  await settle();
  assert.equal(shown.length, 1);
  assert.equal(table.view.game.value.active, "ai");
  shown[0]();
  await settle();
  assert.equal(table.view.game.value.active, "user");
});

test("a lost online match reconnects with its token and takes the new board", (context) => {
  const table = setup(context);
  const { view } = table;
  const game = start(table);
  view.drawCard();
  table.socket().close();
  assert.equal(view.onlineStatus.value, "reconnecting");
  context.mock.timers.tick(online.retryMs);
  table.socket().open();
  assert.deepEqual(table.socket().sent, [{ type: "rejoin", token: "secret" }]);
  const next = applyOnlineMove(game, { side: "user", type: "draw" });
  table.socket().receive({
    type: "resume",
    token: "secret",
    view: onlineViewFor(next, "user"),
    history: [{ type: "draw", message: "Drew.", turn: 1, side: "user" }],
  });
  assert.equal(view.onlineStatus.value, "playing");
  assert.equal(view.resolving.value, false);
  assert.equal(view.history.value.length, 1);
  assert.equal(view.canEnd.value, true);
  assert.deepEqual(table.seated.at(-1), { resumed: true });
});

test("a silent connection counts as lost and retries end eventually", (context) => {
  const table = setup(context);
  start(table);
  context.mock.timers.tick(online.silenceMs);
  assert.equal(table.view.onlineStatus.value, "reconnecting");
  for (let i = 0; i < online.giveUpMs / online.retryMs; i++) {
    context.mock.timers.tick(online.retryMs);
    table.socket().close();
  }
  assert.equal(table.view.onlineStatus.value, "failed");
  assert.equal(table.values.size, 0);
});

test("a refreshed page returns to its online match", (context) => {
  const table = setup(context);
  table.view.resumeOnlineMatch();
  assert.equal(FakeSocket.all.length, 0);
  table.values.set("arena-online-token", "saved");
  table.view.resumeOnlineMatch();
  table.socket().open();
  assert.deepEqual(table.socket().sent, [{ type: "rejoin", token: "saved" }]);
  table.socket().receive({ type: "expired" });
  assert.equal(table.view.onlineStatus.value, "failed");
  assert.equal(table.values.size, 0);
});

test("a forfeit ends the online match and the next one is against the AI", async (context) => {
  const table = setup(context);
  const { view } = table;
  const game = start(table);
  table.socket().receive({ type: "rival", away: true });
  assert.equal(view.onlineRivalAway.value, true);
  table.socket().receive({
    type: "update",
    actor: "ai",
    events: [],
    forfeit: true,
    view: { ...onlineViewFor(game, "user"), winner: "user" },
  });
  await settle();
  assert.equal(view.game.value.winner, "user");
  assert.equal(view.onlineForfeit.value, true);
  assert.equal(view.onlineStatus.value, "idle");
  assert.equal(table.values.size, 0);

  view.startNewGame();
  assert.equal(view.onlineSeated.value, false);
  view.drawCard();
  view.endTurn();
  assert.equal(view.game.value.active, "ai");
  context.mock.timers.tick(rules.aiStepDelayMs);
  assert.equal(view.game.value.ai.hand.length, rules.openingHand + 1);
});

test("starting an AI match tells the server the online one was left", (context) => {
  const table = setup(context);
  start(table);
  table.view.startNewGame();
  assert.deepEqual(table.socket().sent.at(-1), { type: "leave" });
  assert.equal(table.view.onlineSeated.value, false);
  assert.ok(table.view.game.value.ai.hand[0].id);
});
