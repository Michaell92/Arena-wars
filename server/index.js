import { WebSocketServer } from "ws";
import { randomUUID } from "node:crypto";
import {
  createOnlineGame,
  onlineViewFor,
  applyOnlineMove,
  onlineEventsFor,
} from "../src/services/gameEngine/onlineGame.js";

let waitingPlayer = null; // { socket, heroKey } or null
const seats = new Map();

function send(socket, message) {
  socket.send(JSON.stringify(message));
}

const server = new WebSocketServer({ port: 8080 });

console.log("Server running on port 8080");

server.on("connection", (socket) => {
  console.log("A player connected");
  console.log("A player connected. Open lines:", server.clients.size);
  socket.on("message", (data) => {
    const parsedData = JSON.parse(data);

    if (parsedData?.type === "join") {
      if (!waitingPlayer) {
        waitingPlayer = { socket, heroKey: parsedData.heroKey };
        send(socket, { type: "waiting" });
      } else {
        const first = waitingPlayer;
        waitingPlayer = null;

        const game = createOnlineGame(first.heroKey, parsedData.heroKey);
        const match = {
          id: randomUUID(),
          game,
          sockets: { user: first.socket, ai: socket },
        };
        seats.set(first.socket, { match, seat: "user" });
        seats.set(socket, { match, seat: "ai" });

        send(first.socket, {
          type: "start",
          token: randomUUID(),
          view: onlineViewFor(game, "user"),
        });

        send(socket, {
          type: "start",
          token: randomUUID(),
          view: onlineViewFor(game, "ai"),
        });
      }
    } else if (parsedData?.type === "move") {
      const entry = seats.get(socket);

      if (!entry) return;

      const move = { ...parsedData.move, side: entry.seat };
      const next = applyOnlineMove(entry.match.game, move);

      for (const viewer of ["user", "ai"]) {
        send(entry.match.sockets[viewer], {
          type: "update",
          actor: viewer === entry.seat ? "user" : "ai",
          events: onlineEventsFor(next.events, entry.seat, viewer),
          view: onlineViewFor(next, viewer),
        });
      }
      entry.match.game = next;
    }
  });

  socket.on("close", () => {
    if (waitingPlayer?.socket === socket) {
      waitingPlayer = null;
    }
  });
});
