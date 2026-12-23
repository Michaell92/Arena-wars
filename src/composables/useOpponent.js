import { onScopeDispose } from "vue";
import { rules } from "../config/index.js";
import { evaluateStep } from "../services/gameEngine/gameEngine.js";

export function useOpponent(game, play) {
  let timer;

  function cancelTurn() {
    clearTimeout(timer);
  }

  function scheduleStep() {
    cancelTurn();
    const position = game.value;
    if (position.active !== "ai" || position.winner) return;
    timer = setTimeout(() => {
      if (game.value === position) play(evaluateStep(position));
    }, rules.aiStepDelayMs);
  }

  onScopeDispose(cancelTurn);
  return { scheduleStep, cancelTurn };
}
