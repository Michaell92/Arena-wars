import { ref, onScopeDispose } from "vue";
import { soundCues } from "../config/soundCues.js";

// Cue, playback rate and gain. Related spells share a material sound,
// with a different pitch and accent for each effect.
const sounds = {
  draw: ["draw", 1, 0.67],
  deploy: ["deploy", 1, 0.87],
  sell: ["coins", 1, 0.88],
  attack: ["hit", 1, 0.65],
  heroHit: ["heavy", 0.83, 0.78],
  death: ["death", 0.87, 0.6],
  energy: ["select", 1.25, 0.55],
  fireball: ["fire", 1, 0.84],
  poison: ["poison", 1, 0.6],
  poisonTick: ["poison", 1.45, 0.36],
  shield: ["glass", 0.72, 0.5],
  trap: ["trap", 0.82, 0.6],
  snare: ["trap", 1.24, 0.78],
  resurrection: ["portal", 1.16, 0.6],
  conjure: ["portal", 0.91, 0.6],
  surge: ["shimmer", 1.32, 0.5],
  heal: ["heal", 1, 0.5],
  hourglass: ["ring", 0.67, 0.46],
  frost: ["ice", 1.12, 0.7],
  firebolt: ["fire", 1.4, 0.6],
  hunt: ["steel", 0.76, 0.5],
  ward: ["glass", 1.23, 0.42],
  summon: ["portal", 1.33, 0.46],
  revive: ["heal", 0.74, 0.52],
  sacrifice: ["death", 1.31, 0.54],
  doubleAttack: ["swing", 1.38, 0.55],
  veil: ["shimmer", 0.75, 0.45],
  drain: ["poison", 0.79, 0.42],
  harvest: ["thud", 0.85, 0.64],
  fortify: ["heavy", 1.25, 0.57],
  wildfire: ["fire", 0.82, 0.9],
  overcharge: ["glass", 0.85, 0.72],
  bloodbite: ["thud", 1.23, 0.74],
  briars: ["portal", 1.55, 0.62],
};

export function useGameAudio() {
  const muted = ref(false);
  try {
    muted.value = localStorage.getItem("arena-muted") === "yes";
  } catch {
    /* Private browsing */
  }
  const voices = new Set();
  let context, recording;
  let generation = 0;

  // Create the audio context on the first gesture. Decode once per match session.
  function unlock() {
    if (muted.value || !window.AudioContext) return;
    if (!context) {
      context = new window.AudioContext();
      recording = fetch((process.env.BASE_URL || "/") + "audio/arena.mp3")
        .then((res) => res.arrayBuffer())
        .then((bytes) => context.decodeAudioData(bytes))
        .catch(() => null);
    }
    if (context.state === "suspended") context.resume().catch(() => {});
  }

  async function cue(name, rate = 1, gain = 0.5, delay = 0) {
    if (muted.value || !context || !soundCues[name]) return;
    const version = generation;
    const buffer = await recording;
    if (!buffer || version !== generation || voices.size >= 12) return;
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    level.gain.value = gain;
    source.connect(level).connect(context.destination);
    const [offset, duration] = soundCues[name];
    voices.add(source);
    source.onended = () => voices.delete(source);
    source.start(context.currentTime + delay, offset, duration);
  }

  function impact(event, delay = 0) {
    const sound = sounds[event.spell || event.type];
    if (sound) cue(...sound, delay);
    if (event.energy || event.type === "sell")
      cue("select", 1.35, 0.42, delay + 0.22);
    if (event.heroSpell) cue("hit", 1.22, 0.45, delay + 0.04);
  }

  function transition(game) {
    if (game.winner)
      cue(game.winner === "user" ? "win" : "loss", 1, 0.65, 0.64);
    else if (game.events.some((event) => event.type === "endTurn"))
      cue("turn", game.active === "user" ? 1.35 : 0.88, 0.23, 0.08);
  }

  function stop() {
    generation++;
    for (const voice of voices) voice.stop();
    voices.clear();
  }
  function toggle() {
    muted.value = !muted.value;
    try {
      localStorage.setItem("arena-muted", muted.value ? "yes" : "no");
    } catch {
      /* Session only */
    }
    if (muted.value) stop();
    else {
      unlock();
      cue("select");
    }
  }

  onScopeDispose(() => {
    stop();
    context?.close();
  });
  return { muted, unlock, cue, impact, transition, stop, toggle };
}
