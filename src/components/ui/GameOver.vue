<template>
  <div class="overlay" :class="winner">
    <section
      class="result"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
    >
      <span class="emblem"><component :is="result.icon" :size="48" /></span>
      <h2 id="result-title">{{ result.title }}</h2>
      <p>{{ forfeit ? forfeitMessage : result.message }}</p>
      <div class="actions">
        <button @click="$emit('close')">View arena</button>
        <button class="command" @click="$emit('restart')">New game</button>
      </div>
    </section>
  </div>
</template>
<script setup>
import { computed } from "vue";
import { Crown, Skull, Swords } from "@lucide/vue";

/* === Match result === */
const props = defineProps({
  winner: { type: String, required: true },
  forfeit: Boolean,
});
defineEmits(["close", "restart"]);
const forfeitMessage = computed(() =>
  props.winner === "user"
    ? "Your opponent left the match."
    : "You were away for too long."
);
const result = computed(
  () =>
    ({
      user: {
        title: "Victory",
        message: "The enemy hero has fallen.",
        icon: Crown,
      },
      ai: { title: "Defeat", message: "Your hero has fallen.", icon: Skull },
      draw: {
        title: "Draw",
        message: "Neither hero has monsters left.",
        icon: Swords,
      },
    })[props.winner]
);
</script>
