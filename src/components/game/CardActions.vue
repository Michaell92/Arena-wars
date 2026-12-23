<template>
  <div class="card-actions" role="group" :aria-label="card.name">
    <button
      class="medallion play-card"
      :disabled="!card.available"
      :aria-label="playLabel"
      :title="playLabel"
      @click="$emit('play')"
    >
      <SquareArrowUp />
      <span><Zap :size="12" fill="currentColor" />{{ card.cost }}</span>
    </button>
    <button
      class="medallion sell-card"
      :disabled="!card.canSell"
      :aria-label="saleLabel"
      :title="saleLabel"
      @click="$emit('sell')"
    >
      <img :src="assets.action('sell')" alt="" draggable="false" />
      <span><Zap :size="12" fill="currentColor" />+{{ card.price }}</span>
    </button>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { SquareArrowUp, Zap } from "@lucide/vue";
import { assets } from "../../config/index.js";
const props = defineProps({ card: { type: Object, required: true } });
defineEmits(["play", "sell"]);
const playLabel = computed(() => {
  const { name, cost, status } = props.card;
  return `Deploy ${name} · ${cost} energy${status ? " · " + status : ""}`;
});
const saleLabel = computed(
  () => `Sell ${props.card.name} · Gain ${props.card.price} energy`
);
</script>
