import { computed, ref, shallowRef } from "vue";
import {
  applyMove,
  createGame,
  legalMoves,
} from "../services/gameEngine/gameEngine.js";
import { useBattlefield } from "./useBattlefield.js";
import { useOpponent } from "./useOpponent.js";
import { usePlayer } from "./usePlayer.js";

export function useGame() {
  const game = shallowRef(createGame());
  const selection = ref(null);
  const lastAction = ref("");
  const showResult = ref(true);
  const helpers = ref(true);
  const playerMoves = computed(() =>
    game.value.active === "user" ? legalMoves(game.value) : []
  );

  const opponent = useOpponent(game, play);
  const player = usePlayer(game, playerMoves, selection, play);
  const battlefield = useBattlefield(game, playerMoves, selection, play);

  function play(move) {
    if (!move) return;
    selection.value = null;
    const next = applyMove(game.value, move);
    if (next.events.length) {
      const name = move.side === "user" ? "You" : next.opponent.name;
      lastAction.value = [name, next.events.join(" ")].join(" · ");
    }
    game.value = next;
    // Pass automatically when the player's last action leaves no choices.
    if (
      playerMoves.value.length === 1 &&
      playerMoves.value[0].type === "endTurn"
    ) {
      game.value = applyMove(next, playerMoves.value[0]);
    }
    opponent.scheduleStep();
  }

  function startNewGame() {
    opponent.cancelTurn();
    selection.value = null;
    lastAction.value = "";
    showResult.value = true;
    game.value = createGame();
  }

  const instruction = computed(() => {
    if (game.value.winner || game.value.active !== "user" || !helpers.value)
      return "";
    if (player.canDraw.value) return "Draw a card. It can deploy next turn.";
    if (battlefield.canAttackHero.value)
      return "Choose an enemy monster or the opposing hero.";
    if (selection.value) return "Tap the selected card again to deploy.";
    const canDeploy = player.hand.value.some((card) => card.available);
    const canAttack = battlefield.allies.value.some((card) => card.available);
    if (canDeploy && canAttack)
      return "Tap a card twice to deploy or select an attacker.";
    if (canAttack) return "Select a monster on the battlefield to attack.";
    return "Tap a card twice to deploy or end your turn to save energy.";
  });

  return {
    game,
    selection,
    helpers,
    instruction,
    lastAction,
    showResult,
    startNewGame,
    ...player,
    ...battlefield,
  };
}
