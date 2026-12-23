<template>
  <div class="hero-actions" role="group" aria-label="Hero actions">
    <button
      v-for="action in actions"
      :key="action.type"
      class="medallion"
      :class="action.type"
      :disabled="!action.available"
      :aria-pressed="selection === action.type"
      :aria-label="action.label"
      :title="action.label"
      @click="$emit('select', action.type)"
    >
      <img :src="action.icon" alt="" draggable="false" />
      <span><Zap :size="12" fill="currentColor" />{{ action.price }}</span>
    </button>
  </div>
</template>
<script setup>
import { computed } from "vue";
import { Zap } from "@lucide/vue";
import { sword, assets } from "../../config/index.js";
const props = defineProps({
  player: { type: Object, required: true },
  selection: String,
  canStrike: Boolean,
  canInvoke: Boolean,
});
defineEmits(["select"]);

/* === Once per turn actions === */
const actions = computed(() => {
  const { power, spellReady, swordReady } = props.player;
  return [
    {
      type: "heroAttack",
      icon: sword.icon,
      available: props.canStrike,
      price: "+" + sword.energy,
      label: `${sword.name} · ${sword.description}${
        swordReady ? "" : " Used this turn."
      }`,
    },
    {
      type: "heroSpell",
      icon: assets.action(power.key),
      available: props.canInvoke,
      price: power.cost,
      label: `${power.name} · ${power.cost} energy · ${power.damage} damage. ${
        power.description
      }${spellReady ? "" : " Used this turn."}`,
    },
  ];
});
</script>
