<template>
  <div class="stats">
    <span
      >Health <b>{{ player.health }}</b></span
    >
    <span
      >Energy <b>{{ player.energy }}</b></span
    >
    <span
      >Deck <b>{{ player.deck.length }}</b></span
    >
    <span
      >Graveyard <b>{{ player.graveyard.length }}</b></span
    >
  </div>
</template>

<script setup>
/* === Player resources === */
defineProps({ player: { type: Object, required: true } });
</script>
