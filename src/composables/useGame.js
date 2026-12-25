import { computed, onScopeDispose, ref, shallowRef } from "vue";
import {
  applyMove,
  createGame,
  legalMoves,
} from "../services/gameEngine/gameEngine.js";
import { useBattlefield } from "./useBattlefield.js";
import { useOnlineGame } from "./useOnlineGame.js";
import { useOpponent } from "./useOpponent.js";
import { usePlayer } from "./usePlayer.js";

export function useGame(presentMove, onTransition, onOnlineMatch) {
  const game = shallowRef(createGame());
  const history = shallowRef([]);
  const selection = ref(null);
  const showResult = ref(true);
  const helpers = ref(true);
  const pendingAction = ref(null);
  const resolving = computed(() => Boolean(pendingAction.value));
  const playerMoves = computed(() =>
    game.value.active === "user" && !resolving.value
      ? legalMoves(game.value)
      : []
  );

  const opponent = useOpponent(game, play);
  const player = usePlayer(game, playerMoves, play, selection);
  const battlefield = useBattlefield(game, playerMoves, selection, play);
  const online = useOnlineGame({
    game,
    history,
    pendingAction,
    presentMove,
    onTransition,
    onSeated: seatOnlineMatch,
    onUpdated: passOnlineTurn,
  });

  // This is a cue for the current action. Deploying and attacking stay independent.
  const phase = computed(() => {
    if (game.value.winner) return "Over";
    if (game.value.active !== "user") return "Defend";
    if (pendingAction.value === "sell") return "Sell";
    if (pendingAction.value === "heroSpell") return "Cast";
    if (pendingAction.value === "heroAttack") return "Attack";
    if (pendingAction.value === "cast") return "Cast";
    if (pendingAction.value === "attack") return "Attack";
    if (pendingAction.value === "deploy") return "Deploy";
    if (pendingAction.value === "draw" || game.value.needsDraw) return "Draw";
    if (selection.value === "heroSpell") return "Target";
    if (selection.value) {
      return game.value.user.hand.some((card) => card.id === selection.value)
        ? "Target"
        : "Attack";
    }
    const actions = playerMoves.value;
    if (actions.some((move) => move.type === "attack")) return "Attack";
    if (actions.some((move) => move.type === "deploy")) return "Deploy";
    if (actions.some((move) => move.type === "cast")) return "Cast";
    if (battlefield.canStrike.value) return "Attack";
    if (battlefield.canInvoke.value) return "Cast";
    return "Pass";
  });

  // A restart or unmount invalidates both the impact and the end of a move.
  let match = 0;
  onScopeDispose(() => {
    match++;
  });

  function commit(next) {
    const { turn, active } = game.value;
    const entries = next.events.map((event) => ({
      ...event,
      turn,
      side: active,
    }));
    history.value = history.value.concat(entries);
    game.value = next;
    onTransition?.(next);
  }

  async function play(move) {
    if (!move || resolving.value) return;
    if (online.onlineSeated.value) {
      selection.value = null;
      player.menu.value = null;
      online.sendOnlineMove(move);
      return;
    }
    const currentMatch = match;
    const before = game.value;
    const next = applyMove(before, move);
    pendingAction.value = move.type;
    selection.value = null;
    player.menu.value = null;

    // Only show the result once the strike lands. Reduced motion and
    // headless play can commit the same snapshot immediately.
    function reveal() {
      if (game.value === before && currentMatch === match) commit(next);
    }

    try {
      if (presentMove && next.events[0]?.type !== "endTurn") {
        await presentMove(next.events, move.side, reveal);
      }
    } finally {
      if (currentMatch === match) {
        reveal();
        pendingAction.value = null;
        const moves = playerMoves.value;
        if (moves.length === 1 && moves[0].type === "endTurn") {
          await play(moves[0]);
        } else {
          opponent.scheduleStep();
        }
      }
    }
  }

  function startNewGame(heroKey = game.value.hero.key) {
    match++;
    online.leaveOnlineMatch();
    opponent.cancelTurn();
    selection.value = null;
    player.menu.value = null;
    history.value = [];
    pendingAction.value = null;
    showResult.value = true;
    game.value = createGame(Math.random, heroKey);
    opponent.pause(false);
  }

  /* === Online matches. The AI stays paused while another person plays. === */
  function seatOnlineMatch(details) {
    match++;
    opponent.pause(true);
    selection.value = null;
    player.menu.value = null;
    showResult.value = true;
    onOnlineMatch?.(details);
  }

  // Pass automatically when nothing else is possible, as in a local match.
  function passOnlineTurn() {
    const moves = playerMoves.value;
    if (moves.length === 1 && moves[0].type === "endTurn") play(moves[0]);
  }

  // The AI cannot continue from an online board, so leave a fresh match behind.
  function leaveOnlineMatch() {
    if (online.onlineSeated.value) startNewGame();
    else online.leaveOnlineMatch();
    opponent.pause(true);
  }

  function findOnlineMatch(heroKey) {
    leaveOnlineMatch();
    online.findOnlineMatch(heroKey);
  }

  function pause(value) {
    opponent.pause(value || online.onlineSeated.value);
  }

  return {
    game,
    history,
    phase,
    selection,
    helpers,
    showResult,
    resolving,
    startNewGame,
    pause,
    ...player,
    ...battlefield,
    onlineStatus: online.onlineStatus,
    onlineError: online.onlineError,
    onlineSeated: online.onlineSeated,
    onlineRivalAway: online.onlineRivalAway,
    onlineForfeit: online.onlineForfeit,
    onlineBusy: online.onlineBusy,
    resumeOnlineMatch: online.resumeOnlineMatch,
    findOnlineMatch,
    leaveOnlineMatch,
  };
}
