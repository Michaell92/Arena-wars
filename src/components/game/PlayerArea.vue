<template>
  <section class="base player" aria-label="Your hand">
    <div class="line">
      <h2>You</h2>
      <PlayerStats :player="player" />
      <div class="actions">
        <button class="draw" :disabled="!canDraw" @click="$emit('draw')">
          <img :src="assets.deck" width="22" height="22" alt="" />
          Draw card
        </button>
        <button :disabled="!canEnd" @click="$emit('end')">End turn</button>
      </div>
    </div>
    <p v-if="instruction" class="instruction">{{ instruction }}</p>
    <div class="cards">
      <BaseCard
        v-for="card in hand"
        :key="card.id"
        :card="card"
        :selected="selection === card.id"
        @select="$emit('deploy', card.id)"
      />
    </div>
  </section>
</template>

<script setup>
import { assets } from "../../config/index.js";
import BaseCard from "../ui/BaseCard.vue";
import PlayerStats from "./PlayerStats.vue";

/* === Hand and turn controls === */
defineProps({
  player: { type: Object, required: true },
  hand: { type: Array, required: true },
  selection: String,
  instruction: String,
  canDraw: Boolean,
  canEnd: Boolean,
});
defineEmits(["draw", "deploy", "end"]);
</script>
