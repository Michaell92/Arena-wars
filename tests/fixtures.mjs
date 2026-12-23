import {
  createGame,
  applyMove,
} from "../src/services/gameEngine/gameEngine.js";

export function position(active = "user") {
  const game = createGame(() => 0);
  for (const player of [game.ai, game.user]) {
    player.deck.unshift(
      ...player.hand.splice(0).map((card) => ({ ...card, ready: false }))
    );
  }
  return { ...game, active, needsDraw: false };
}

export function place(player, key, zone = "board", overrides = {}) {
  const index = player.deck.findIndex((card) => card.key === key);
  if (index < 0) throw Error(`Missing card: ${key}`);
  const [card] = player.deck.splice(index, 1);
  Object.assign(card, { ready: true }, overrides);
  player[zone].push(card);
  return card.id;
}

export function step(state, type, cardId, targetId, roll = 0) {
  return applyMove(
    state,
    { side: state.active, type, cardId, targetId },
    () => roll
  );
}
