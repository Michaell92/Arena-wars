import assert from "node:assert/strict";
import test from "node:test";
import { heroSpells, spellCards, spells, rules } from "../src/config/index.js";
import { moodFor, moods, perilHealth, tempo } from "../src/config/score.js";
import { soundCues } from "../src/config/soundCues.js";
import { soundscape } from "../src/config/soundscape.js";
import { writeBar } from "../src/services/audio/conductor.js";
import { instruments } from "../src/services/audio/instruments.js";
import { position } from "./fixtures.mjs";

test("every spell has a sound built from packaged cues and instruments", () => {
  const magic = [...Object.values(heroSpells), ...spellCards];
  const keys = [...Object.keys(spells), ...magic.map((spell) => spell.key)];
  for (const key of [...keys, "poisonTick", "snare", "victory", "defeat"])
    assert.ok(soundscape[key], key);
  for (const [name, { cues = [], tones = [] }] of Object.entries(soundscape)) {
    assert.ok(cues.length + tones.length, name);
    for (const [cue] of cues) assert.ok(soundCues[cue], `${name}: ${cue}`);
    for (const [voice, , gain] of tones) {
      assert.ok(instruments[voice], `${name}: ${voice}`);
      assert.ok(gain > 0 && gain < 0.5);
    }
  }
});

test("each mood writes complete bars that loop", () => {
  for (const [mood, { chords }] of Object.entries(moods)) {
    for (let bar = 0; bar < chords.length * 2; bar++) {
      const notes = writeBar(mood, bar);
      assert.ok(notes.length > 3);
      for (const note of notes) {
        assert.ok(instruments[note.voice]);
        assert.ok(Number.isFinite(note.note) && note.gain > 0);
        assert.ok(note.at >= 0 && note.at < tempo.beat * tempo.beats);
      }
    }
  }
});

test("the score follows the turn and darkens near death", () => {
  assert.equal(moodFor(position("user")), "vigil");
  assert.equal(moodFor(position("ai")), "menace");
  const game = position("user");
  game.ai.health = perilHealth;
  assert.ok(perilHealth < rules.startingHealth);
  assert.equal(moodFor(game), "peril");
});
