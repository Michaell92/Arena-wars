<template>
  <button
    class="monster"
    :class="{ selected }"
    :disabled="!card.available"
    :aria-pressed="selected"
    @click="$emit('select')"
  >
    <span class="card-heading">
      <span>HP {{ card.health }}</span>
      <span>{{ card.race }}</span>
    </span>
    <img :src="card.image" width="42" height="42" alt="" />
    <strong>{{ card.name }}</strong>
    <span class="spell">{{ card.description }}</span>
    <span class="card-stats">
      <span>Atk {{ card.attack }}</span>
      <b title="Energy cost">{{ card.cost }}</b>
      <span>Def {{ card.defense }}</span>
    </span>
    <span v-if="card.status" class="card-status">{{ card.status }}</span>
  </button>
</template>

<script setup>
/* === Card presentation === */
defineProps({ card: { type: Object, required: true }, selected: Boolean });
defineEmits(["select"]);
</script>
