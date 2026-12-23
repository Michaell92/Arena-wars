import { nextTick, onScopeDispose } from "vue";
import {
  emerge,
  finale,
  launchAttack,
  launchSpell,
  playEffect,
  settle,
} from "../services/battleEffects.js";
import { createParticles } from "../services/particles.js";

// Capture both sides of a Vue update. A slain fighter only exists before
// impact, whereas a summoned ally will only exist afterwards.
function measure(root) {
  const pieces = new Map();
  for (const element of root.querySelectorAll("[data-piece]")) {
    const rect = element.getBoundingClientRect();
    pieces.set(element.dataset.piece, {
      element,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
      row: element.closest(".cards"),
      enemy: element.matches(".enemy"),
      face: element.matches(".card-back")
        ? element
        : element.querySelector(".card-face"),
    });
  }
  return pieces;
}

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useCombatEffects(layer, canvas, sound) {
  let generation = 0;
  let stage;

  function prepare() {
    if (!stage && layer.value?.animate && canvas.value)
      stage = {
        layer: layer.value,
        arena: layer.value.closest(".arena"),
        particles: createParticles(canvas.value),
        concealed: new Set(),
      };
    return stage;
  }

  function clearEffects() {
    generation++;
    if (!stage) return;
    const animations = stage.layer.getAnimations?.({ subtree: true }) || [];
    for (const animation of animations) animation.cancel();
    for (const show of [...stage.concealed]) show();
    stage.layer.replaceChildren();
    stage.particles.clear();
  }

  // Where a piece stands across the arena, for stereo sound.
  const position = (piece) =>
    piece ? (piece.x / window.innerWidth) * 2 - 1 : 0;

  async function showEffects(events, side, reveal) {
    if (still() || !prepare()) {
      reveal();
      events.forEach((event, i) => sound.impact(event, i * 0.1));
      return;
    }

    const version = generation;
    const deck = side + "-deck";
    const before = measure(stage.arena);
    const hiddenHand = side === "ai" ? before.get("ai-hand") : undefined;
    const first = events[0];
    const isAttack = first.type === "attack" || first.type === "heroHit";
    // A sprung trap still deserves the charge that set it off.
    const isSnared = first.spell === "snare";
    if (first.type === "spell" && first.cost) {
      sound.scene(
        first.spell === "overcharge" ? "capacitor" : "charge",
        0,
        position(before.get(first.source))
      );
      await launchSpell(
        stage,
        first,
        before.get(first.source) || hiddenHand,
        before.get(first.target)
      );
      if (generation !== version) return;
    }
    if (isAttack || isSnared) {
      const from = before.get(isSnared ? first.target : first.source);
      const to = before.get(isSnared ? first.source : first.target);
      sound.scene("lunge", 0.24, position(from));
      await launchAttack(stage, from, to);
      if (generation !== version) return;
    }

    reveal();
    await nextTick();
    if (generation !== version) return;
    const after = measure(stage.arena);
    settle(before, after, new Set(events.map((event) => event.target)));
    const animations = [];
    const entering = new Set(
      events.filter(({ type }) => type === "deploy").map(({ target }) => target)
    );
    let spellDelay = isAttack ? 0.65 : entering.size ? 0.8 : 0.5;
    for (const event of events) {
      const target = after.get(event.target) || before.get(event.target);
      if (!target) continue;
      const sourceId = event.type === "draw" ? deck : event.source;
      // Entry effects fire from where the monster landed.
      const arrived = entering.has(sourceId) && after.get(sourceId);
      const source =
        arrived ||
        before.get(sourceId) ||
        after.get(sourceId) ||
        before.get(event.target) ||
        hiddenHand;
      const delay = event.type === "spell" && event !== first ? spellDelay : 0;
      if (
        event.type === "spell" &&
        target.face &&
        after.has(event.target) &&
        !before.has(event.target) &&
        !entering.has(event.target)
      ) {
        entering.add(event.target);
        emerge(target, delay + 0.25);
      }
      // The body slams down at the end of its flight.
      const landing = event.type === "deploy" ? 0.55 : 0;
      sound.impact(event, delay + landing, position(target));
      animations.push(playEffect(stage, event, source, target, delay, side));
      if (event.type === "spell") spellDelay += 0.75;
    }
    await Promise.all(animations);
  }

  function showFinale(winner) {
    if (still() || !prepare()) return;
    const loser = winner === "user" ? "ai" : "user";
    finale(stage, winner, measure(stage.arena).get(loser));
  }

  onScopeDispose(clearEffects);
  return { showEffects, showFinale, clearEffects };
}
