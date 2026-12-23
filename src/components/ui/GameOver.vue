<template>
  <div class="overlay">
    <section
      class="result"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
    >
      <h2 id="result-title">{{ results[winner] }}</h2>
      <div class="actions">
        <button @click="$emit('close')">Close</button>
        <button @click="$emit('restart')">New Game</button>
      </div>
    </section>
  </div>
</template>

<script setup>
/* === Match result === */
defineProps({ winner: { type: String, required: true } });
defineEmits(["close", "restart"]);
const results = {
  user: "Congratulations, you won!",
  ai: "Tough luck, you lost!",
  draw: "Draw! No monsters left.",
};
</script>
