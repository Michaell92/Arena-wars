// The same set drives UI availability, input validation and AI search.
export function legalMoves(state) {
  if (state.winner) return [];
  const side = state.active;
  const player = state[side];
  const enemy = side === "user" ? state.ai : state.user;
  if (state.needsDraw) return [{ side, type: "draw" }];

  const moves = [];
  for (const card of player.hand) {
    if (card.ready && card.cost <= player.energy) {
      moves.push({ side, type: "deploy", cardId: card.id });
    }
  }
  for (const card of player.board) {
    if (!card.ready) continue;
    const attack = { side, type: "attack", cardId: card.id };
    moves.push({ ...attack, targetId: "hero" });
    for (const target of enemy.board) {
      moves.push({ ...attack, targetId: target.id });
    }
    if (card.spell === "sacrifice") {
      moves.push({ side, type: "sacrifice", cardId: card.id });
    }
  }
  moves.push({ side, type: "endTurn" });
  return moves;
}

export function isLegalMove(state, move) {
  return legalMoves(state).some(
    (legal) =>
      legal.side === move.side &&
      legal.type === move.type &&
      legal.cardId === move.cardId &&
      legal.targetId === move.targetId
  );
}
