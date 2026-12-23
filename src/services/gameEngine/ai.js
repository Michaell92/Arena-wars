function searchLimits(style) {
  return {
    actions: 1 + Math.floor(style.combinationPlay / 45),
    responses: Math.floor(style.strategy / 30),
    width: 2 + Math.floor(style.strategy / 60),
  };
}

function rankedMoves(state, search) {
  const maximizing = state.active === search.side;
  return search
    .legalMoves(state)
    .map((move) => {
      const next = search.simulateMove(state, move, search.random);
      return {
        move,
        next,
        score: search.score(next, search.side, search.style),
      };
    })
    .sort((left, right) =>
      maximizing ? right.score - left.score : left.score - right.score
    );
}

// Limit branching after ranking all legal actions. Keep resource plays even
// when their immediate board score is low, so a follow-up can justify them.
function candidates(moves, width) {
  return moves.filter(
    ({ move }, index) =>
      index < width || move.type === "endTurn" || move.type === "sacrifice"
  );
}

// Count actions separately for each side. A forced draw never consumes a
// decision, and a long attacking turn cannot crowd out the opponent's reply.
function searchPosition(state, search, remaining, alpha, beta) {
  const maximizing = state.active === search.side;
  if (state.winner || (!maximizing && !remaining)) {
    return search.score(state, search.side, search.style);
  }
  if (!remaining) {
    const passed = search.simulateMove(
      state,
      { type: "endTurn", side: state.active },
      search.random
    );
    return searchPosition(passed, search, search.responses, alpha, beta);
  }
  if (state.needsDraw) {
    const drawn = search.simulateMove(
      state,
      { type: "draw", side: state.active },
      search.random
    );
    return searchPosition(drawn, search, remaining, alpha, beta);
  }

  let best = maximizing ? -Infinity : Infinity;
  const moves = candidates(rankedMoves(state, search), search.width);
  for (const { move, next, score } of moves) {
    const pass = move.type === "endTurn";
    const value =
      pass && !maximizing
        ? score
        : searchPosition(
            next,
            search,
            pass ? search.responses : remaining - 1,
            alpha,
            beta
          );
    if (maximizing) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, best);
    }
    if (alpha >= beta) break;
  }
  return best;
}

// Build a plausible opposing hand from public information alone. Use two
// different deals, held constant across all moves in each search branch.
function planningState(state, deckFor, roll) {
  const side = state.active;
  const other = side === "ai" ? "user" : "ai";
  const own = state[side];
  const rival = state[other];
  const revealed = new Set(
    [...rival.board, ...rival.graveyard, ...rival.spentSpells].map(
      (card) => card.id
    )
  );
  const unseen = deckFor(other).filter((card) => !revealed.has(card.id));
  const offset = Math.floor(roll * unseen.length);
  const pool = unseen.slice(offset).concat(unseen.slice(0, offset));
  const hand = pool.splice(0, rival.hand.length);
  return {
    ...state,
    events: [],
    [side]: {
      ...own,
      deck: own.deck.slice().sort((a, b) => a.id.localeCompare(b.id)),
    },
    [other]: {
      ...rival,
      hand,
      deck: pool.slice(0, rival.deck.length),
      sold: [],
    },
  };
}

function riskAdjustedScore(scores, style) {
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const downside = average - Math.min(...scores);
  return average - downside * (1 - style.riskTolerance / 100);
}

// Rank every legal move before spending the deeper search budget. Even on
// crowded boards keep all deployments, passes and sacrifices for planning.
function openingMoves(moves, branches) {
  const search = branches[0];
  const { side, style, width } = search;
  return moves
    .map((move) => {
      const outcomes = branches.map(({ random, position }) =>
        search.simulateMove(position, move, random)
      );
      const scores = outcomes.map((next) => search.score(next, side, style));
      return { move, outcomes, score: riskAdjustedScore(scores, style) };
    })
    .sort((left, right) => right.score - left.score)
    .filter(({ move }, index) => index < width * 2 || move.type !== "attack");
}

export function chooseMove(state, style, engine) {
  const moves = engine.legalMoves(state);
  if (moves.length < 2) return moves[0] || null;

  const search = {
    ...engine,
    ...searchLimits(style),
    side: state.active,
    style,
  };
  // Use the same luck scenarios for each move. Rotghoul gets both a
  // successful and a failed extra-attack roll, without consuming live RNG.
  const branches = [0.25, 0.75].map((roll) => ({
    ...search,
    position: planningState(state, engine.deckFor, roll),
    random: () => roll,
  }));
  let bestMove;
  let bestScore = -Infinity;
  for (const { move, outcomes } of openingMoves(moves, branches)) {
    const remaining =
      move.type === "endTurn" ? search.responses : search.actions - 1;
    const scores = outcomes.map((next, index) =>
      searchPosition(next, branches[index], remaining, -Infinity, Infinity)
    );
    const score = riskAdjustedScore(scores, style);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}
