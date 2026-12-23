// The score is in D minor. Chords are MIDI notes, one per bar, and the last
// bar of every mood leans on A so that the loop can fall back to D.
export const tempo = { beat: 0.92, beats: 4 };

export const moods = {
  // Choosing a hero: an empty hall, distant voices and a music box.
  threshold: {
    chords: [
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [43, 55, 58, 62],
      [45, 57, 61, 64],
    ],
    choir: ["u", 0.05],
    drone: 0.045,
    harp: [0.034, [0, null, 2, null, 1, null, 3, null]],
    wind: 0.02,
    bell: [50, 0.05, 4],
  },
  // Your turn: moonlight with room to think.
  vigil: {
    chords: [
      [38, 57, 62, 65],
      [46, 58, 62, 65],
      [41, 57, 60, 65],
      [36, 55, 60, 64],
      [38, 57, 62, 65],
      [43, 58, 62, 67],
      [46, 58, 62, 65],
      [45, 57, 61, 64],
    ],
    choir: ["u", 0.044],
    drone: 0.042,
    harp: [0.036, [0, 1, 2, 3, 2, 1, 2, 1]],
    wind: 0.018,
    bell: [62, 0.022, 8],
  },
  // The enemy moves: the flattened second and a slow march.
  menace: {
    chords: [
      [38, 57, 62, 65],
      [39, 58, 63, 67],
      [38, 57, 62, 65],
      [45, 57, 61, 64],
    ],
    choir: ["a", 0.03],
    drone: 0.06,
    drum: [0.15, [1, 0, 0, 0.45, 0.8, 0, 0.35, 0]],
    wind: 0.024,
    bell: [38, 0.045, 4],
  },
  // A hero near death: heartbeat, close voices, diminished harmony.
  peril: {
    chords: [
      [38, 62, 65, 69],
      [37, 61, 64, 70],
      [36, 60, 66, 69],
      [45, 61, 64, 67],
    ],
    choir: ["a", 0.038],
    drone: 0.056,
    harp: [0.032, [3, 2, 1, 2, 3, 2, 1, 0]],
    drum: [0.2, [1, 0.6, 0, 0, 1, 0.6, 0, 0]],
    wind: 0.022,
    bell: [50, 0.04, 2],
  },
};

// Below this health the score turns to peril for either hero.
export const perilHealth = 25;

export function moodFor(game) {
  if (!game) return "threshold";
  if (Math.min(game.user.health, game.ai.health) <= perilHealth) return "peril";
  return game.active === "ai" ? "menace" : "vigil";
}
