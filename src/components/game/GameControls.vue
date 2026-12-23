<template>
  <div class="controls">
    <strong role="status">Turn {{ game.turn }} · {{ status }}</strong>
    <label
      ><input type="checkbox" :checked="helpers" @change="$emit('toggle')" />
      Helper</label
    >
    <button @click="$emit('restart')">New Game</button>
  </div>
</template>

<script setup>
import { computed } from "vue";

/* === Match status === */
const props = defineProps({
  game: { type: Object, required: true },
  helpers: Boolean,
});
defineEmits(["toggle", "restart"]);
const status = computed(() => {
  if (props.game.winner) return "Game over";
  return props.game.active === "user"
    ? "Your turn"
    : `${props.game.opponent.name}’s turn`;
});
</script>
