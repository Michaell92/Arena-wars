import { onScopeDispose } from "vue";
import { rules } from "../config/index.js";
import { evaluateStep } from "../services/gameEngine/gameEngine.js";

export function useOpponent(game, play) {
  let timer;
  let paused = false;

  function cancelTurn() {
    clearTimeout(timer);
  }

  function scheduleStep() {
    cancelTurn();
    const position = game.value;
    if (paused || position.active !== "ai" || position.winner) return;
    timer = setTimeout(() => {
      if (game.value === position) play(evaluateStep(position));
    }, rules.aiStepDelayMs);
  }

  // Hold the enemy while the player is choosing a hero.
  function pause(value) {
    paused = value;
    scheduleStep();
  }

  onScopeDispose(cancelTurn);
  return { scheduleStep, cancelTurn, pause };
}
