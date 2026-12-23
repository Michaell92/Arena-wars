<template>
  <!-- The header announces the turn to screen readers. -->
  <div
    :key="turn"
    class="turn-banner"
    :class="{ hostile: side === 'ai' }"
    aria-hidden="true"
  >
    <strong>{{ side === "user" ? "Your turn" : `${opponent} moves` }}</strong>
  </div>
</template>
<script setup>
defineProps({
  turn: { type: Number, required: true },
  side: { type: String, required: true },
  opponent: String,
});
</script>
