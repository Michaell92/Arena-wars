import { instruments } from "./instruments.js";
import { moods, tempo } from "../../config/score.js";

const LOOKAHEAD = 1.2;
const step = tempo.beat / 2;
const bar = tempo.beat * tempo.beats;

// List the notes in one bar without touching Web Audio.
export function writeBar(mood, index) {
  const part = moods[mood];
  const [root, ...chord] = part.chords[index % part.chords.length];
  const notes = [];
  const add = (voice, at, note, gain, options) =>
    notes.push({ voice, at, note, gain, ...options });

  add("strings", 0, root, part.drone, { length: bar, attack: 0.9 });
  add("strings", 0, root + 12, part.drone * 0.4, { length: bar, pan: 0.3 });
  chord.forEach((note, i) =>
    add("choir", 0, note, part.choir[1], {
      vowel: part.choir[0],
      length: bar,
      pan: (i - 1) * 0.5,
    })
  );
  if (index % 2 === 0) {
    const pan = index % 4 ? 0.6 : -0.6;
    add("wind", 0, 0, part.wind, { length: bar * 1.8, pan, q: 2.4 });
  }
  if (part.harp) {
    const [gain, pattern] = part.harp;
    const scale = [...chord, chord[0] + 12];
    pattern.forEach((degree, i) => {
      if (degree === null) return;
      // Lean on the beat and loosen the timing like a player would.
      const accent = i % 4 ? 0.72 : 1;
      const sway = (((index * 7 + i * 5) % 6) - 2.5) * 0.004;
      add(
        "harp",
        Math.max(0, i * step + sway),
        scale[degree] + 12,
        gain * accent,
        { pan: -0.35 + i * 0.1 }
      );
    });
  }
  if (part.drum) {
    const [gain, pattern] = part.drum;
    pattern.forEach((accent, i) => {
      if (accent) add("drum", i * step, 33, gain * accent, { length: 0.9 });
    });
  }
  const [note, gain, every] = part.bell;
  if (index % every === 0) add("bell", 0, note, gain, { length: 5, pan: -0.2 });
  return notes;
}

// Bars are queued just ahead of the clock. A new mood enters on the next bar.
export function createConductor(context, out) {
  let mood = "threshold";
  let index = 0;
  let next = null;
  let timer = null;

  function schedule(until) {
    // After a suspended tab, continue from now instead of catching up.
    if (next === null || next < context.currentTime)
      next = context.currentTime + 0.08;
    while (next < until) {
      for (const { voice, at, ...note } of writeBar(mood, index))
        instruments[voice](context, out, { ...note, at: next + at });
      next += bar;
      index++;
    }
  }

  return {
    schedule,
    setMood(value) {
      if (value === mood) return;
      mood = value;
      index = 0;
    },
    start() {
      if (timer) return;
      const tick = () => schedule(context.currentTime + LOOKAHEAD);
      tick();
      timer = setInterval(tick, 300);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
  };
}
