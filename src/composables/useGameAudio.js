import { ref, onScopeDispose } from "vue";
import { monsters } from "../config/index.js";
import { moodFor } from "../config/score.js";
import { soundCues } from "../config/soundCues.js";
import { soundscape } from "../config/soundscape.js";
import { createConductor } from "../services/audio/conductor.js";
import { instruments } from "../services/audio/instruments.js";
import { createMixer } from "../services/audio/mixer.js";

// The score stays well beneath the effects.
const MUSIC_LEVEL = 0.45;

export const soundModes = ["full", "effects", "off"];
const races = new Map(monsters.map((card) => [card.key, card.race]));

function savedMode() {
  try {
    const mode = localStorage.getItem("arena-sound");
    if (soundModes.includes(mode)) return mode;
    // Respect the setting from before the score was added.
    if (localStorage.getItem("arena-muted") === "yes") return "off";
  } catch {
    /* Private browsing */
  }
  return "full";
}

export function useGameAudio() {
  const mode = ref(savedMode());
  const voices = new Set();
  let context, mixer, conductor, recording;
  let mood = "threshold";
  let generation = 0;

  function syncMusic() {
    if (!context) return;
    if (mode.value === "full") {
      conductor.start();
      mixer.fadeMusic(MUSIC_LEVEL, 2.4);
    } else {
      conductor.stop();
      mixer.fadeMusic(0, 0.5);
    }
  }

  function onVisibility() {
    if (!context) return;
    if (document.hidden) context.suspend().catch(() => {});
    else if (mode.value !== "off") context.resume().catch(() => {});
  }

  // Create the audio context on the first gesture. Decode once per session.
  function unlock() {
    if (mode.value === "off" || !window.AudioContext) return;
    if (!context) {
      context = new window.AudioContext();
      mixer = createMixer(context);
      conductor = createConductor(context, mixer.music);
      conductor.setMood(mood);
      recording = fetch((process.env.BASE_URL || "/") + "audio/arena.mp3")
        .then((res) => res.arrayBuffer())
        .then((bytes) => context.decodeAudioData(bytes))
        .catch(() => null);
      document.addEventListener("visibilitychange", onVisibility);
      syncMusic();
    }
    if (context.state === "suspended" && !document.hidden)
      context.resume().catch(() => {});
  }

  async function cue(name, rate = 1, gain = 0.5, delay = 0, pan = 0) {
    if (mode.value === "off" || !context || !soundCues[name]) return;
    const version = generation;
    const due = context.currentTime + delay;
    const buffer = await recording;
    if (!buffer || version !== generation || voices.size >= 14) return;
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    // A slight drift keeps repeated strikes from sounding mechanical.
    source.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
    level.gain.value = gain;
    source.connect(level);
    let output = level;
    if (pan && context.createStereoPanner) {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      output = level.connect(panner);
    }
    output.connect(mixer.effects);
    const [offset, duration] = soundCues[name];
    voices.add(source);
    source.onended = () => voices.delete(source);
    source.start(Math.max(due, context.currentTime), offset, duration);
  }

  // Play the recordings, tuned layers and music dip for one moment.
  // `position` runs from -1 at the left edge of the arena to 1 at the right.
  function scene(name, delay = 0, position = 0) {
    const moment = soundscape[name];
    if (!moment || mode.value === "off" || !context) return;
    const pan = position * 0.55;
    for (const [recorded, rate, gain, wait = 0] of moment.cues || [])
      cue(recorded, rate, gain, delay + wait, pan);
    for (const [voice, note, gain, options = {}] of moment.tones || [])
      instruments[voice](context, mixer.effects, {
        ...options,
        note,
        gain,
        pan,
        at: context.currentTime + 0.01 + delay + (options.delay || 0),
      });
    if (moment.duck) mixer.duck(moment.duck, delay, moment.hold);
  }

  function impact(event, delay = 0, position = 0) {
    scene(event.spell || event.type, delay, position);
    // Beasts land heavily and spirits sing as they enter.
    if (event.type === "deploy")
      scene(races.get(event.target.split("-")[1]), delay, position);
    if (event.energy) scene("energy", delay + 0.2, position);
  }

  function setMood(value) {
    mood = value;
    conductor?.setMood(value);
  }

  function transition(game) {
    if (game.winner) {
      setMood("threshold");
      scene(game.winner === "user" ? "victory" : "defeat", 0.7);
      return;
    }
    setMood(moodFor(game));
    if (game.events.some((event) => event.type === "endTurn"))
      scene(game.active === "user" ? "yourTurn" : "enemyTurn", 0.08);
  }

  function stop() {
    generation++;
    voices.clear();
    mixer?.flush();
  }

  // One button steps through score and effects, effects alone, then silence.
  function toggle() {
    const index = soundModes.indexOf(mode.value);
    mode.value = soundModes[(index + 1) % soundModes.length];
    try {
      localStorage.setItem("arena-sound", mode.value);
    } catch {
      /* Session only */
    }
    if (mode.value === "off") stop();
    else unlock();
    syncMusic();
    scene("energy");
  }

  onScopeDispose(() => {
    generation++;
    conductor?.stop();
    document.removeEventListener("visibilitychange", onVisibility);
    context?.close();
  });
  return {
    mode,
    unlock,
    cue,
    scene,
    impact,
    transition,
    setMood,
    stop,
    toggle,
  };
}
