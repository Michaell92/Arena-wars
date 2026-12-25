<template>
  <aside class="combat-log" aria-label="Combat log">
    <h2>
      <ScrollText /> Combat log
      <button aria-label="Close log" @click="$emit('close')"><X /></button>
    </h2>
    <ol role="log" aria-live="polite">
      <li v-for="(turn, index) in turns" :key="turn.number">
        <h3 :class="turn.side">
          Turn {{ turn.number }} · {{ turn.side === "user" ? "You" : opponent }}
        </h3>
        <p v-if="index === turns.length - 1" class="opening">
          <Swords />Both heroes start with {{ rules.openingHand }} cards in
          hand.
        </p>
        <p v-for="(event, i) in turn.events" :key="i" :class="event.type">
          <component :is="icons[event.type]" />{{ event.message
          }}<span v-if="event.cost"> (−{{ event.cost }} energy)</span>
        </p>
      </li>
    </ol>
  </aside>
</template>
<script setup>
import { rules } from "../../config/index.js";
import { computed } from "vue";
import {
  Coins,
  ScrollText,
  X,
  Swords,
  Sparkles,
  Skull,
  Sword,
  Layers,
  Zap,
  ShieldPlus,
  Crosshair,
} from "@lucide/vue";

/* === Newest turn first, chronological within a turn === */
const props = defineProps({
  history: { type: Array, required: true },
  opponent: String,
  // The side that took turn 1. Online, that can be the opponent.
  opener: { type: String, default: "user" },
});
defineEmits(["close"]);
const icons = {
  draw: Layers,
  sell: Coins,
  energy: Zap,
  attack: Sword,
  heroHit: Crosshair,
  spell: Sparkles,
  deploy: ShieldPlus,
  endTurn: Zap,
  death: Skull,
};
const turns = computed(() => {
  const groups = [{ number: 1, side: props.opener, events: [] }];
  for (const event of props.history) {
    let turn = groups[groups.length - 1];
    if (event.turn !== turn.number) {
      turn = { number: event.turn, side: event.side, events: [] };
      groups.push(turn);
    }
    turn.events.push(event);
  }
  return groups.reverse();
});
</script>
