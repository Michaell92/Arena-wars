import {
  sword,
  monsters,
  spellCards,
  players,
  defaultHero,
  rules,
} from "../../config/index.js";
import { createPlayer, copyPlayer, createDeck } from "./deck.js";
import { legalMoves as listMoves, isLegalMove as validate } from "./moves.js";
import { castOptions, castSpell } from "./spellCards.js";
import {
  attackPower,
  defensePower,
  calculateDamage,
  damageHero,
  healHero,
  hitMonster,
  cast,
  tickPoison,
  callAlly,
  heroDamageAfterProtection,
  attack,
  enterBoard,
  sacrifice,
} from "./combat.js";
import { useHero, heroPower } from "./hero.js";
import { scorePosition } from "./evaluation.js";
import { chooseMove } from "./ai.js";

const cards = [...monsters, ...spellCards];
const combat = {
  rules,
  defensePower,
  calculateDamage,
  damageHero,
  healHero,
  hitMonster,
  cast,
  callAlly,
};

export function legalMoves(game) {
  return listMoves(game, castOptions, rules);
}

export function isLegalMove(game, move) {
  return validate(game, move, castOptions, rules);
}

export { attackPower, defensePower, heroDamageAfterProtection };

// The opponent is always one of the heroes the player left behind.
export function createGame(random = Math.random, heroKey = defaultHero) {
  const hero = players.find((player) => player.key === heroKey);
  if (!hero) throw new Error("Unknown hero");
  const rivals = players.filter((player) => player !== hero);
  const user = createPlayer("user", cards, rules, random, hero.power);
  const opponent = rivals[Math.floor(random() * rivals.length)];
  return {
    user,
    ai: createPlayer("ai", cards, rules, random, opponent.power),
    hero,
    opponent,
    active: "user",
    turn: 1,
    needsDraw: user.deck.length > 0,
    winner: null,
    events: [],
  };
}

export function damageAfterDefense(power, defense) {
  return calculateDamage(power, defense, rules);
}

export function salePrice(card) {
  return card.cost * rules.saleFraction;
}

export function heroActionPower(move, player, victim) {
  return heroPower(move, player, victim, rules, sword);
}

function sellCard(game, player, cardId) {
  const index = player.hand.findIndex((card) => card.id === cardId);
  const [card] = player.hand.splice(index, 1);
  const amount = salePrice(card);
  player.energy += amount;
  player.sold.push(card);
  game.events.push({
    type: "sell",
    source: game.active === "ai" ? "ai-hand" : cardId,
    target: game.active,
    amount,
    message: `Sold ${
      game.active === "ai" ? "a monster" : card.name
    } for ${amount} energy.`,
  });
}

function endTurn(game) {
  const player = game[game.active];
  player.energy = Math.round((player.energy + rules.energyPerTurn) * 10) / 10;
  for (const card of player.board) card.frozen = false;
  tickPoison(game);
  if (game.winner) return;
  game.events.push({
    type: "endTurn",
    message: `Turn ended. +${rules.energyPerTurn} energy (${player.energy} total).`,
  });

  game.active = game.active === "user" ? "ai" : "user";
  game.turn++;
  const next = game[game.active];
  game.needsDraw = next.deck.length > 0;
  next.swordReady = true;
  next.spellReady = true;
  next.hand = next.hand.map((card) => ({ ...card, ready: true }));
  for (const card of next.board) {
    card.ready = !card.frozen;
    card.attacks = 0;
  }
}

function drawCard(game, player) {
  const card = player.deck.shift();
  const instant = card.type === "spell";
  player.hand.push({ ...card, ready: instant });
  game.needsDraw = false;
  if (game.active === "ai") {
    game.events.push({
      type: "draw",
      target: "ai-hand",
      message: "Drew a card.",
    });
    return;
  }
  game.events.push({
    type: "draw",
    target: card.id,
    message: `Drew ${card.name}. ${
      instant ? "Cast this turn." : "Ready next turn."
    }`,
  });
}

function playCard(game, player, move, random) {
  const index = player.hand.findIndex((card) => card.id === move.cardId);
  const [card] = player.hand.splice(index, 1);
  player.energy -= card.cost;
  if (move.type === "cast") {
    player.spentSpells.push(card);
    castSpell(game, card, move.targetId, random, combat);
    return;
  }
  game.events.push({
    type: "deploy",
    target: card.id,
    message: `Deployed ${card.name} for ${card.cost} energy.`,
  });
  enterBoard(game, card, random);
}

// Both live play and the planner resolve moves on a new snapshot.
function simulateMove(state, move, random) {
  const game = {
    ...state,
    user: copyPlayer(state.user),
    ai: copyPlayer(state.ai),
    events: [],
  };
  const player = game[game.active];
  switch (move.type) {
    case "draw":
      drawCard(game, player);
      break;
    case "deploy":
    case "cast":
      playCard(game, player, move, random);
      break;
    case "heroAttack":
    case "heroSpell":
      useHero(game, move, combat, sword);
      break;
    case "sell":
      sellCard(game, player, move.cardId);
      break;
    case "attack":
      attack(game, move, rules, random);
      break;
    case "sacrifice":
      sacrifice(game, move.cardId);
      break;
    case "endTurn":
      endTurn(game);
      break;
  }
  // Keep fractional income exact after costs, sacrifices and energy spells.
  player.energy = Math.round(player.energy * 10) / 10;
  return game;
}

export function applyMove(game, move, random = Math.random) {
  if (!isLegalMove(game, move)) throw new Error("Illegal move");
  return simulateMove(game, move, random);
}

function score(game, side, style) {
  return scorePosition(game, side, style, {
    rules,
    attackPower,
    defensePower,
    heroDamageAfterProtection,
  });
}

export function evaluateStep(game, style = game.opponent) {
  return chooseMove(game, style, {
    legalMoves,
    simulateMove,
    score,
    deckFor: (side) => createDeck(side, cards),
  });
}
