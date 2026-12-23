import { computed, ref } from "vue";

import { salePrice } from "../services/gameEngine/gameEngine.js";

export function usePlayer(game, moves, play, selection) {
  const menu = ref(null);
  const draw = computed(() => moves.value.find((move) => move.type === "draw"));
  const pass = computed(() =>
    moves.value.find((move) => move.type === "endTurn")
  );

  function status(card, available) {
    if (!card.ready) return "Next turn";
    if (card.cost > game.value.user.energy) return "Low energy";
    if (card.type !== "spell" || available || !pass.value) return "";
    switch (card.key) {
      case "heal":
        return "Full health";
      case "hourglass":
        return "Attack first";
      case "resurrection":
        return "No fallen allies";
      case "conjure":
        return "No monsters";
      default:
        return "No target";
    }
  }

  const hand = computed(() =>
    game.value.user.hand.map((card) => {
      const options = moves.value.filter((move) => move.cardId === card.id);
      const available = options.some((move) => move.type !== "sell");
      return {
        ...card,
        available,
        status: status(card, available),
        canSell: options.some((move) => move.type === "sell"),
        price: card.type === "monster" ? salePrice(card) : null,
      };
    })
  );

  function openCard(cardId) {
    const card = hand.value.find((item) => item.id === cardId);
    if (!card) return;
    if (card.type === "spell") return playCard(cardId);
    if (!card.canSell) return;
    selection.value = null;
    menu.value = menu.value === cardId ? null : cardId;
  }

  function sellCard(cardId) {
    menu.value = null;
    return play(
      moves.value.find((move) => move.type === "sell" && move.cardId === cardId)
    );
  }

  function playCard(cardId) {
    menu.value = null;
    const move = moves.value.find(
      (move) =>
        (move.type === "deploy" || move.type === "cast") &&
        move.cardId === cardId
    );
    if (move?.targetId) {
      selection.value = selection.value === cardId ? null : cardId;
      return;
    }
    return play(move);
  }

  return {
    hand,
    menu,
    openCard,
    sellCard,
    canDraw: computed(() => Boolean(draw.value)),
    canEnd: computed(() => Boolean(pass.value)),
    drawCard: () => play(draw.value),
    playCard,
    endTurn: () => play(pass.value),
  };
}
