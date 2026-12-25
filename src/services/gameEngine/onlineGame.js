import { players } from "../../config/index.js";
import { applyMove, createGame } from "./gameEngine.js";

// Online matches reuse the engine's two seats, "user" and "ai". Here both
// seats belong to people. Nothing in the single-player game imports this file.
const otherSeat = { user: "ai", ai: "user" };
const swapSeat = (value) => otherSeat[value] ?? value;

function findOnlineHero(heroKey) {
  const hero = players.find((player) => player.key === heroKey);
  if (!hero) throw new Error("Unknown hero");
  return hero;
}

function swapOnlineEvent(event) {
  const swapped = { ...event };

  if (event.source) swapped.source = swapSeat(event.source);
  if (event.target) swapped.target = swapSeat(event.target);

  return swapped;
}

// The same match seen from the other chair. This hides nothing.
export function swapOnlineSeats(game) {
  return {
    ...game,
    user: game.ai,
    ai: game.user,
    hero: game.opponent,
    opponent: game.hero,
    active: swapSeat(game.active),
    winner: swapSeat(game.winner),
    events: game.events.map(swapOnlineEvent),
  };
}

// Both players pick a hero, and may pick the same one.
export function createOnlineGame(userHeroKey, aiHeroKey, random = Math.random) {
  const hero = findOnlineHero(userHeroKey);
  const opponent = findOnlineHero(aiHeroKey);
  const game = createGame(random, hero.key);
  return { ...game, opponent, ai: { ...game.ai, power: opponent.power } };
}

// The engine writes full messages for "user" and anonymous ones for "ai".
// Resolving every move from the "user" seat gives both people full messages.
// These events contain private cards. Send them through onlineEventsFor.
export function applyOnlineMove(game, move, random = Math.random) {
  if (game.active === "user") return applyMove(game, move, random);
  const next = applyMove(
    swapOnlineSeats(game),
    { ...move, side: swapSeat(move.side) },
    random
  );
  return swapOnlineSeats(next);
}

function hideOnlineEvent(event) {
  if (event.type === "draw")
    return { type: "draw", target: "ai-hand", message: "Drew a card." };
  if (event.type === "sell")
    return {
      type: "sell",
      source: "ai-hand",
      target: "ai",
      amount: event.amount,
      message: `Sold a monster for ${event.amount} energy.`,
    };
  return event;
}

// Prepares a move's events for one of the two players. moverSeat made the
// move and viewerSeat will receive the result.
export function onlineEventsFor(events, moverSeat, viewerSeat) {
  let result = events;

  // Each player sees themselves as "user". For the "ai" seat, swap the names.
  if (viewerSeat === "ai") result = result.map(swapOnlineEvent);

  // The opponent must not learn which card was drawn or sold.
  if (viewerSeat !== moverSeat) result = result.map(hideOnlineEvent);

  return result;
}

// Facts the viewer may know about a deck: its size and how many monsters are
// left. Sorting removes the order, so the next draw stays a surprise.
const hideOnlineDeck = (deck) =>
  deck
    .map(({ type }) => ({ type }))
    .sort((a, b) => a.type.localeCompare(b.type));

// Everything one viewer may see, and nothing more. The viewer is "user" and
// the opponent is "ai". Send this instead of the full game. Events are left
// out because they travel separately, through onlineEventsFor.
export function onlineViewFor(game, viewer) {
  const seen = viewer === "user" ? game : swapOnlineSeats(game);
  const { user, ai } = seen;
  return {
    ...seen,
    user: { ...user, deck: hideOnlineDeck(user.deck) },
    ai: {
      ...ai,
      deck: ai.deck.map(() => ({})),
      hand: ai.hand.map(() => ({})),
      sold: ai.sold.map(() => ({})),
    },
    events: [],
  };
}
