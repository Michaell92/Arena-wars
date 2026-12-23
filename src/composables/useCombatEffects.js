import { nextTick, onScopeDispose } from "vue";
import {
  launchAttack,
  launchSpell,
  playEffect,
} from "../services/battleEffects.js";

// Capture both sides of a Vue update. A slain fighter only exists before
// impact, whereas a summoned ally will only exist afterwards.
function measure(root, ids) {
  const pieces = new Map();
  for (const element of root.querySelectorAll("[data-piece]")) {
    const id = element.dataset.piece;
    if (!ids.has(id)) continue;
    const rect = element.getBoundingClientRect();
    pieces.set(id, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
      face: element.matches(".card-back")
        ? element
        : element.querySelector(".card-face"),
    });
  }
  return pieces;
}

export function useCombatEffects(layer, sound) {
  let generation = 0;

  function clearEffects() {
    generation++;
    if (!layer.value) return;
    const animations = layer.value.getAnimations?.({ subtree: true }) || [];
    for (const animation of animations) animation.cancel();
    layer.value.replaceChildren();
  }

  async function showEffects(events, side, reveal) {
    const host = layer.value;
    if (
      !host?.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      reveal();
      events.forEach((event, i) => sound.impact(event, i * 0.1));
      return;
    }

    const version = generation;
    const deck = side + "-deck";
    const ids = new Set(
      events.flatMap((event) => [event.source, event.target])
    );
    ids.add(deck);
    if (side === "ai") ids.add("ai-hand");
    const before = measure(host.parentElement, ids);
    const hiddenHand = before.get("ai-hand");
    const first = events[0];
    const isAttack = first.type === "attack" || first.type === "heroHit";
    if (first.type === "spell" && first.cost) {
      sound.cue("charge", first.heroSpell ? 1.55 : 1.26, 0.27);
      await launchSpell(
        host,
        first,
        before.get(first.source) || hiddenHand,
        before.get(first.target)
      );
      if (generation !== version) return;
    }
    if (isAttack) {
      sound.cue("swing", first.energy ? 0.86 : 1.13, 0.67, 0.2);
      await launchAttack(
        host,
        before.get(first.source),
        before.get(first.target)
      );
      if (generation !== version) return;
    }

    reveal();
    await nextTick();
    if (generation !== version) return;
    const after = measure(host.parentElement, ids);
    const animations = [];
    let spellDelay = isAttack ? 0.65 : 0.48;
    for (const event of events) {
      const target = after.get(event.target) || before.get(event.target);
      if (!target) continue;
      const sourceId = event.type === "draw" ? deck : event.source;
      const source =
        before.get(sourceId) ||
        after.get(sourceId) ||
        before.get(event.target) ||
        hiddenHand;
      const delay = event.type === "spell" && event !== first ? spellDelay : 0;
      sound.impact(event, delay);
      animations.push(playEffect(host, event, source, target, delay));
      if (event.type === "spell") spellDelay += 0.75;
    }
    await Promise.all(animations);
  }

  onScopeDispose(clearEffects);
  return { showEffects, clearEffects };
}
