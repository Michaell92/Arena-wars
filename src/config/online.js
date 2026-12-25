// Set VITE_ONLINE_URL when building for a real server, e.g. wss://example.com
export const online = {
  url: import.meta.env?.VITE_ONLINE_URL ?? "ws://localhost:8080",
  // The server pings every 10 seconds. Longer silence means a dead connection.
  silenceMs: 25000,
  retryMs: 2000,
  // Matches the time the server waits before a missing player forfeits.
  giveUpMs: 60000,
};
