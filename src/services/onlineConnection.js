import { online } from "../config/online.js";

// One WebSocket that speaks JSON. It reports a lost connection exactly once,
// whether the socket closed, failed to open or just went quiet.
export function createOnlineConnection({ onOpen, onMessage, onLost }) {
  const socket = new WebSocket(online.url);
  let finished = false;
  let watchdog;

  function finish() {
    finished = true;
    clearTimeout(watchdog);
    socket.close();
  }

  function lose() {
    if (finished) return;
    finish();
    onLost();
  }

  function listen() {
    clearTimeout(watchdog);
    watchdog = setTimeout(lose, online.silenceMs);
  }

  socket.addEventListener("open", () => {
    if (!finished) onOpen();
  });
  socket.addEventListener("message", ({ data }) => {
    if (finished) return;
    listen();
    onMessage(JSON.parse(data));
  });
  socket.addEventListener("close", lose);
  socket.addEventListener("error", lose);
  listen();

  return {
    send(message) {
      if (!finished && socket.readyState === 1)
        socket.send(JSON.stringify(message));
    },
    close: finish,
  };
}
