import { computed, onScopeDispose, ref } from "vue";
import { online } from "../config/online.js";
import { createOnlineConnection } from "../services/onlineConnection.js";

const TOKEN_KEY = "arena-online-token";

// Session storage survives a refresh but is separate in every tab, so two
// tabs on one computer can play each other.
function savedToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* Private browsing. Reconnecting still works until a refresh. */
  }
}

// The online counterpart of useOpponent. The server owns the match. This only
// sends what the player wants to do and shows what the server answers.
export function useOnlineGame({
  game,
  history,
  pendingAction,
  presentMove,
  onTransition,
  onSeated,
  onUpdated,
}) {
  // idle, connecting, searching, playing, reconnecting or failed
  const onlineStatus = ref("idle");
  const onlineError = ref("");
  // True while the board shows an online match, including a finished one.
  const onlineSeated = ref(false);
  const onlineRivalAway = ref(false);
  const onlineForfeit = ref(false);
  const onlineBusy = computed(
    () => !["idle", "playing"].includes(onlineStatus.value)
  );

  let connection, retryTimer, token, lostAt;
  let session = 0;
  let queue = Promise.resolve();

  function disconnectOnline() {
    clearTimeout(retryTimer);
    connection?.close();
    connection = undefined;
    lostAt = undefined;
  }

  function forgetOnlineMatch() {
    disconnectOnline();
    token = undefined;
    saveToken(null);
    onlineRivalAway.value = false;
  }

  function failOnline(message) {
    forgetOnlineMatch();
    onlineError.value = message;
    onlineStatus.value = "failed";
  }

  function connectOnline(greeting) {
    connection = createOnlineConnection({
      onOpen: () => connection.send(greeting),
      onMessage: receiveOnline,
      onLost: loseOnline,
    });
  }

  function loseOnline() {
    if (!token) {
      failOnline("The game server cannot be reached. Try again in a moment.");
      return;
    }
    lostAt ??= Date.now();
    if (Date.now() - lostAt >= online.giveUpMs) {
      failOnline("The connection to your match was lost.");
      return;
    }
    onlineStatus.value = "reconnecting";
    retryTimer = setTimeout(
      () => connectOnline({ type: "rejoin", token }),
      online.retryMs
    );
  }

  // "start" opens a new match. "resume" replaces the whole board after a
  // reconnect, or when the server rejects a move made on an outdated board.
  function takeOnlineSeat(message) {
    session++;
    queue = Promise.resolve();
    lostAt = undefined;
    token = message.token;
    saveToken(token);
    game.value = message.view;
    history.value = message.history ?? [];
    pendingAction.value = null;
    onlineSeated.value = true;
    onlineRivalAway.value = Boolean(message.rivalAway);
    onlineForfeit.value = Boolean(message.forfeit);
    onlineStatus.value = "playing";
    onSeated?.({ resumed: message.type === "resume" });
    if (message.view.winner) finishOnlineMatch();
  }

  function finishOnlineMatch() {
    forgetOnlineMatch();
    onlineStatus.value = "idle";
  }

  // Like a local move, the result appears once the strike lands.
  async function showOnlineUpdate({ actor, events, view, forfeit }) {
    const current = session;
    const { turn } = game.value;
    let revealed = false;
    pendingAction.value ??= "rival";

    function reveal() {
      if (revealed || current !== session) return;
      revealed = true;
      history.value = history.value.concat(
        events.map((event) => ({ ...event, turn, side: actor }))
      );
      onlineForfeit.value = Boolean(forfeit);
      game.value = view;
      onTransition?.({ ...view, events });
    }

    try {
      if (presentMove && events.length && events[0].type !== "endTurn")
        await presentMove(events, actor, reveal);
    } finally {
      if (current === session) {
        reveal();
        pendingAction.value = null;
        if (view.winner) finishOnlineMatch();
        else onUpdated?.();
      }
    }
  }

  function receiveOnline(message) {
    switch (message.type) {
      case "waiting":
        onlineStatus.value = "searching";
        break;
      case "start":
      case "resume":
        takeOnlineSeat(message);
        break;
      case "update": {
        // Moves can arrive faster than their animations play.
        const current = session;
        queue = queue
          .then(() => current === session && showOnlineUpdate(message))
          .catch((error) => console.error(error));
        break;
      }
      case "rival":
        onlineRivalAway.value = message.away;
        break;
      case "expired":
        failOnline("That match has already ended.");
        break;
    }
  }

  function findOnlineMatch(heroKey) {
    leaveOnlineMatch();
    onlineStatus.value = "connecting";
    connectOnline({ type: "join", heroKey });
  }

  // After a refresh, return to the match this tab was playing.
  function resumeOnlineMatch() {
    token = savedToken();
    if (!token) return;
    onlineStatus.value = "reconnecting";
    connectOnline({ type: "rejoin", token });
  }

  // The seat is left out on purpose. The server knows who is asking.
  function sendOnlineMove({ type, cardId, targetId }) {
    if (onlineStatus.value !== "playing") return;
    pendingAction.value = type;
    connection.send({ type: "move", move: { type, cardId, targetId } });
  }

  // Leaving a running match forfeits it.
  function leaveOnlineMatch() {
    connection?.send({ type: "leave" });
    session++;
    forgetOnlineMatch();
    onlineStatus.value = "idle";
    onlineSeated.value = false;
    onlineForfeit.value = false;
  }

  onScopeDispose(() => {
    session++;
    disconnectOnline();
  });

  return {
    onlineStatus,
    onlineError,
    onlineSeated,
    onlineRivalAway,
    onlineForfeit,
    onlineBusy,
    findOnlineMatch,
    resumeOnlineMatch,
    sendOnlineMove,
    leaveOnlineMatch,
  };
}
