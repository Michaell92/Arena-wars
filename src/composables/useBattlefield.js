import { computed } from "vue";
import { attackPower, defensePower } from "../services/gameEngine/gameEngine.js";

export function useBattlefield(game, moves, selection, play) {
  const attacks = computed(() =>
    moves.value.filter((move) => move.type === "attack")
  );
  const targets = computed(() =>
    attacks.value.filter((move) => move.cardId === selection.value)
  );
  const sacrificeMove = computed(() =>
    moves.value.find(
      (move) => move.type === "sacrifice" && move.cardId === selection.value
    )
  );

  function board(side) {
    return computed(() =>
      game.value[side].board.map((card) => ({
        ...card,
        attack: attackPower(game.value, card),
        defense: defensePower(game.value[side], card),
        available:
          side === "user"
            ? attacks.value.some((move) => move.cardId === card.id)
            : targets.value.some((move) => move.targetId === card.id),
      }))
    );
  }

  function selectAttacker(cardId) {
    if (attacks.value.some((move) => move.cardId === cardId)) {
      selection.value = selection.value === cardId ? null : cardId;
    }
  }

  return {
    allies: board("user"),
    enemies: board("ai"),
    selectAttacker,
    attack: (targetId) =>
      play(targets.value.find((move) => move.targetId === targetId)),
    canAttackHero: computed(() =>
      targets.value.some((move) => move.targetId === "hero")
    ),
    canSacrifice: computed(() => Boolean(sacrificeMove.value)),
    sacrifice: () => play(sacrificeMove.value),
  };
}
