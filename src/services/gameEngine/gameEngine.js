import { monsters, players, rules } from "../../config/index.js";
import { createPlayer, copyPlayer } from "./deck.js";
import { legalMoves, isLegalMove } from "./moves.js";
import { attackPower, defensePower, calculateDamage, attack, enterBoard, sacrifice } from "./combat.js";
import { scorePosition } from "./evaluation.js";
import { chooseMove } from "./ai.js";

export { legalMoves, isLegalMove, attackPower, defensePower };

export function createGame(random = Math.random) {
  const user = createPlayer("user", monsters, rules, random);
  return {
    user,
    ai: createPlayer("ai", monsters, rules, random),
    opponent: players[Math.floor(random() * players.length)],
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

function endTurn(game) {
  const player = game[game.active];
  player.energy += rules.energyPerTurn;
  game.events.push({ type: "endTurn", message: `Turn ended. +${rules.energyPerTurn} energy (${player.energy} total).` });

  game.active = game.active === "user" ? "ai" : "user";
  game.turn++;
  const next = game[game.active];
  game.needsDraw = next.deck.length > 0;
  next.hand = next.hand.map((card) => ({ ...card, ready: true }));
  for (const card of next.board) {
    card.ready = true;
    card.attacks = 0;
  }
}

function drawCard(game, player) {
  const card = player.deck.shift();
  player.hand.push(card);
  game.needsDraw = false;
  game.events.push({ type: "draw", target: card.id, message: `Drew ${card.name}. Ready next turn.` });
}

function deployCard(game, player, cardId, random) {
  const index = player.hand.findIndex((card) => card.id === cardId);
  const [card] = player.hand.splice(index, 1);
  player.energy -= card.cost;
  game.events.push({ type: "deploy", target: card.id, message: `Deployed ${card.name} for ${card.cost} energy.` });
  enterBoard(game, card, random);
}

function outOfCards(player) {
  return !player.deck.length && !player.hand.length && !player.board.length;
}

// Both live play and the planner resolve moves on a new snapshot.
function simulateMove(state, move, random) {
  const game = { ...state, user: copyPlayer(state.user), ai: copyPlayer(state.ai), events: [] };
  const player = game[game.active];
  switch (move.type) {
    case "draw":
      drawCard(game, player);
      break;
    case "deploy":
      deployCard(game, player, move.cardId, random);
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
  if (!game.winner && outOfCards(game.user) && outOfCards(game.ai)) {
    game.winner = "draw";
  }
  return game;
}

export function applyMove(game, move, random = Math.random) {
  if (!isLegalMove(game, move)) throw new Error("Illegal move");
  return simulateMove(game, move, random);
}

function score(game, side, style) {
  return scorePosition(game, side, style, { rules, attackPower, defensePower });
}

export function evaluateStep(game, style = game.opponent) {
  return chooseMove(game, style, { legalMoves, simulateMove, score });
}
