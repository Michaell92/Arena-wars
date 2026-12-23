// The same set drives UI availability, input validation and AI search.
export function legalMoves(state, castOptions, rules) {
  if (state.winner) return [];
  const side = state.active;
  const player = state[side];
  const enemy = side === "user" ? state.ai : state.user;
  if (state.needsDraw) return [{ side, type: "draw" }];

  const moves = [];
  for (const card of player.hand) {
    if (card.type === "monster")
      moves.push({ side, type: "sell", cardId: card.id });
    if (!card.ready || card.cost > player.energy) continue;
    if (card.type === "spell") {
      for (const targetId of castOptions(card, player, enemy, rules)) {
        const move = { side, type: "cast", cardId: card.id };
        if (targetId) move.targetId = targetId;
        moves.push(move);
      }
    } else {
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
  for (const targetId of ["hero", ...enemy.board.map((card) => card.id)]) {
    if (player.swordReady) moves.push({ side, type: "heroAttack", targetId });
    if (player.spellReady && player.energy >= player.power.cost)
      moves.push({ side, type: "heroSpell", targetId });
  }
  moves.push({ side, type: "endTurn" });
  return moves;
}

export function isLegalMove(state, move, castOptions, rules) {
  return legalMoves(state, castOptions, rules).some(
    (legal) =>
      legal.side === move.side &&
      legal.type === move.type &&
      legal.cardId === move.cardId &&
      legal.targetId === move.targetId
  );
}
