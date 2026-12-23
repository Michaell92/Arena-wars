import { computed } from "vue";

export function usePlayer(game, moves, selection, play) {
  const draw = computed(() => moves.value.find((move) => move.type === "draw"));
  const pass = computed(() =>
    moves.value.find((move) => move.type === "endTurn")
  );
  const hand = computed(() =>
    game.value.user.hand.map((card) => ({
      ...card,
      available: moves.value.some((move) => move.cardId === card.id),
      status: !card.ready
        ? "Next turn"
        : card.cost > game.value.user.energy
        ? "Low energy"
        : "",
    }))
  );

  function deployCard(cardId) {
    const move = moves.value.find(
      (move) => move.type === "deploy" && move.cardId === cardId
    );
    if (!move) return;
    if (selection.value === cardId) play(move);
    else selection.value = cardId;
  }

  return {
    hand,
    canDraw: computed(() => Boolean(draw.value)),
    canEnd: computed(() => Boolean(pass.value)),
    drawCard: () => play(draw.value),
    endTurn: () => play(pass.value),
    deployCard,
  };
}
