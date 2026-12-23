// What each moment sounds like. `cues` are [recording, rate, gain, delay] from
// soundCues.js. `tones` are [instrument, note, gain, options] tuned to the
// D minor score, so magic always rings in key. `duck` dips the music.
export const soundscape = {
  draw: { cues: [["draw", 1, 0.67]], tones: [["harp", 74, 0.035]] },
  deploy: {
    cues: [["deploy", 1, 0.87]],
    tones: [["drum", 38, 0.34]],
    duck: 0.35,
  },
  sell: {
    cues: [["coins", 1, 0.75]],
    tones: [
      ["harp", 77, 0.05, { delay: 0.12 }],
      ["harp", 81, 0.05, { delay: 0.2 }],
    ],
  },
  attack: { cues: [["hit", 0.94, 0.7]], tones: [["drum", 41, 0.24]] },
  heroHit: {
    cues: [["heavy", 0.83, 0.82]],
    tones: [
      ["drum", 33, 0.42],
      ["strings", 38, 0.07, { length: 0.9, attack: 0.03 }],
    ],
    duck: 0.5,
  },
  death: {
    cues: [["death", 0.82, 0.58]],
    tones: [
      ["bell", 50, 0.1, { length: 3.4, delay: 0.08 }],
      ["wind", 0, 0.12, { sweep: [900, 260], length: 1.3 }],
    ],
    duck: 0.4,
  },
  energy: { tones: [["harp", 81, 0.06]], cues: [["select", 1.25, 0.4]] },

  // Spells cast from the hand
  fireball: {
    cues: [["fire", 0.94, 0.86]],
    tones: [
      ["drum", 34, 0.36],
      ["organ", 38, 0.06, { length: 0.7 }],
    ],
    duck: 0.5,
  },
  poison: {
    cues: [["poison", 0.92, 0.6]],
    tones: [
      ["strings", 63, 0.03, { length: 1.5 }],
      ["strings", 62, 0.03, { length: 1.5 }],
    ],
  },
  poisonTick: {
    cues: [["poison", 1.4, 0.34]],
    tones: [["strings", 63, 0.022, { length: 0.7 }]],
  },
  shield: {
    cues: [["glass", 0.72, 0.42]],
    tones: [
      ["bell", 69, 0.05, { length: 2.6 }],
      ["choir", 62, 0.05, { length: 1.7, attack: 0.3 }],
    ],
  },
  trap: {
    cues: [["trap", 0.82, 0.58]],
    tones: [["strings", 39, 0.05, { length: 1.1, attack: 0.05 }]],
  },
  snare: { cues: [["trap", 1.18, 0.78]], tones: [["drum", 45, 0.26]] },
  resurrection: {
    cues: [["portal", 1.05, 0.46]],
    tones: [
      ["organ", 50, 0.07, { length: 2 }],
      ["organ", 57, 0.05, { length: 1.8, delay: 0.16 }],
      ["choir", 65, 0.09, { length: 2.2, vowel: "a", attack: 0.5 }],
      ["bell", 62, 0.05, { delay: 0.5 }],
    ],
    duck: 0.55,
  },
  conjure: {
    cues: [["portal", 0.86, 0.56]],
    tones: [
      ["choir", 50, 0.08, { length: 1.9, attack: 0.4 }],
      ["choir", 56, 0.06, { length: 1.7, attack: 0.6 }],
    ],
    duck: 0.35,
  },
  surge: {
    cues: [
      ["shimmer", 1.2, 0.42],
      ["heavy", 0.7, 0.4],
    ],
    tones: [["wind", 0, 0.2, { sweep: [220, 1500], length: 0.7 }]],
    duck: 0.35,
  },
  heal: {
    cues: [["heal", 0.94, 0.4]],
    tones: [
      ["harp", 65, 0.055],
      ["harp", 69, 0.055, { delay: 0.1 }],
      ["harp", 74, 0.055, { delay: 0.2 }],
      ["choir", 65, 0.045, { length: 1.4, attack: 0.3 }],
    ],
  },
  hourglass: {
    cues: [["ring", 0.67, 0.36]],
    tones: [
      ["bell", 74, 0.04, { length: 1.2 }],
      ["bell", 69, 0.04, { length: 1.2, delay: 0.24 }],
      ["bell", 65, 0.045, { length: 2, delay: 0.48 }],
    ],
  },
  frost: {
    cues: [["ice", 1.05, 0.66]],
    tones: [
      ["bell", 86, 0.028, { length: 1.8 }],
      ["bell", 81, 0.028, { length: 2, delay: 0.09 }],
      ["wind", 0, 0.09, { sweep: [1700, 3200], length: 1.1 }],
    ],
  },

  // Monster abilities
  firebolt: { cues: [["fire", 1.35, 0.6]], tones: [["drum", 43, 0.2]] },
  hunt: {
    cues: [["steel", 0.76, 0.38]],
    tones: [["strings", 38, 0.07, { length: 1.3, attack: 0.15 }]],
  },
  ward: {
    cues: [["glass", 1.16, 0.34]],
    tones: [
      ["bell", 74, 0.035, { length: 2 }],
      ["choir", 69, 0.045, { length: 1.4, attack: 0.3 }],
    ],
  },
  summon: {
    cues: [["portal", 1.26, 0.42]],
    tones: [["choir", 57, 0.07, { length: 1.4, attack: 0.3 }]],
  },
  revive: {
    cues: [["heal", 0.7, 0.42]],
    tones: [
      ["organ", 57, 0.05, { length: 1.3 }],
      ["bell", 62, 0.05, { delay: 0.2 }],
    ],
  },
  sacrifice: {
    cues: [["death", 1.24, 0.48]],
    tones: [
      ["choir", 63, 0.07, { length: 1.1, vowel: "a", attack: 0.08 }],
      ["wind", 0, 0.12, { sweep: [400, 1300], length: 0.9 }],
    ],
  },
  doubleAttack: { cues: [["swing", 1.3, 0.55]], tones: [["drum", 45, 0.2]] },
  veil: {
    cues: [["shimmer", 0.75, 0.32]],
    tones: [["choir", 62, 0.07, { length: 1.6, attack: 0.3 }]],
  },
  drain: {
    cues: [["poison", 0.76, 0.36]],
    tones: [["wind", 0, 0.14, { sweep: [240, 900], length: 0.9 }]],
  },
  harvest: {
    cues: [["thud", 0.8, 0.58]],
    tones: [["choir", 50, 0.08, { length: 1, vowel: "a", attack: 0.12 }]],
  },
  fortify: {
    cues: [["heavy", 1.15, 0.52]],
    tones: [["organ", 45, 0.06, { length: 0.8 }]],
  },

  // Hero spells
  // The fireball from the spell card, with a heavier blow on landing.
  wildfire: {
    cues: [
      ["fire", 0.94, 0.9],
      ["heavy", 0.8, 0.62],
    ],
    tones: [["drum", 33, 0.42]],
    duck: 0.55,
  },
  overcharge: {
    tones: [
      ["arc", 50, 0.4, { length: 1.05 }],
      ["drum", 31, 0.46, { length: 1.5 }],
    ],
    duck: 0.6,
    hold: 0.6,
  },
  bloodbite: {
    cues: [
      ["thud", 1.12, 0.74],
      ["steel", 1.3, 0.28],
    ],
    tones: [["strings", 63, 0.07, { length: 0.6, attack: 0.02 }]],
    duck: 0.4,
  },
  briars: {
    cues: [
      ["trap", 0.7, 0.55],
      ["portal", 1.4, 0.4],
    ],
    tones: [["strings", 50, 0.07, { length: 0.8, attack: 0.04 }]],
    duck: 0.4,
  },

  // Entrances and turns
  // Same note as the deploy drum. Two low pitches together beat and rasp.
  beast: { tones: [["drum", 38, 0.26, { length: 1.7 }]] },
  spirit: {
    tones: [
      ["choir", 62, 0.07, { length: 1.8, attack: 0.25, delay: 0.05 }],
      ["wind", 0, 0.08, { sweep: [500, 1200], length: 1.5 }],
    ],
  },
  charge: {
    cues: [["charge", 0.9, 0.2]],
    tones: [["wind", 0, 0.1, { sweep: [260, 1400], length: 0.6 }]],
  },
  // Replaces the usual charge before Overcharge.
  capacitor: {
    tones: [["coil", 38, 0.13, { length: 0.66 }]],
  },
  lunge: { cues: [["swing", 1.05, 0.62]] },
  yourTurn: {
    tones: [
      ["bell", 69, 0.05, { length: 2.4 }],
      ["harp", 74, 0.05, { delay: 0.1 }],
    ],
  },
  enemyTurn: {
    tones: [
      ["bell", 45, 0.09, { length: 3 }],
      ["drum", 33, 0.22],
    ],
  },
  choose: {
    cues: [["draw", 0.8, 0.4]],
    tones: [
      ["harp", 62, 0.06],
      ["harp", 69, 0.05, { delay: 0.07 }],
    ],
  },
  clash: {
    cues: [
      ["swing", 0.8, 0.5],
      ["steel", 0.86, 0.6, 0.5],
    ],
    tones: [
      ["drum", 33, 0.45, { delay: 0.5 }],
      ["organ", 38, 0.09, { length: 1.8, delay: 0.5 }],
      ["organ", 50, 0.06, { length: 1.8, delay: 0.5 }],
      ["choir", 62, 0.1, { length: 2, vowel: "a", attack: 0.1, delay: 0.5 }],
      ["bell", 38, 0.13, { length: 4.5, delay: 0.5 }],
    ],
    duck: 0.6,
  },
  // D major at last: the only bright chord in the game.
  victory: {
    cues: [["win", 0.9, 0.34, 0.2]],
    tones: [
      ["organ", 38, 0.09, { length: 3.6 }],
      ["organ", 57, 0.06, { length: 3.6 }],
      ["organ", 62, 0.06, { length: 3.6 }],
      ["choir", 66, 0.11, { length: 3.8, vowel: "a", attack: 0.6 }],
      ["choir", 69, 0.09, { length: 3.8, vowel: "a", attack: 0.6 }],
      ["bell", 62, 0.1, { delay: 0.1 }],
      ["bell", 69, 0.09, { delay: 0.75 }],
      ["bell", 74, 0.09, { delay: 1.4 }],
    ],
    duck: 0.95,
    hold: 5,
  },
  defeat: {
    cues: [["loss", 0.8, 0.3]],
    tones: [
      ["bell", 38, 0.15, { length: 5 }],
      ["bell", 38, 0.13, { length: 5, delay: 1.7 }],
      ["bell", 38, 0.11, { length: 6, delay: 3.4 }],
      ["choir", 57, 0.08, { length: 4, attack: 0.9 }],
      ["choir", 53, 0.08, { length: 4, attack: 0.9 }],
      ["strings", 38, 0.07, { length: 4.4 }],
    ],
    duck: 0.95,
    hold: 5.5,
  },
};
