<template>
  <section class="base opponent" aria-label="Opponent">
    <div class="line">
      <button
        class="hero"
        :disabled="!targetable"
        :class="{ targetable }"
        @click="$emit('attack')"
      >
        <img :src="assets.opponent" alt="" width="36" height="36" />
        {{ targetable ? "Attack " : "" }}{{ opponent.name }}
      </button>
      <span class="specialty">{{ opponent.specialty }}</span>
      <PlayerStats :player="player" />
    </div>
    <div class="cards">
      <BaseCard v-for="card in player.hand" :key="card.id" :card="card" />
    </div>
  </section>
</template>

<script setup>
import { assets } from "../../config/index.js";
import BaseCard from "../ui/BaseCard.vue";
import PlayerStats from "./PlayerStats.vue";

/* === Enemy hero and public hand === */
defineProps({
  opponent: { type: Object, required: true },
  player: { type: Object, required: true },
  targetable: Boolean,
});
defineEmits(["attack"]);
</script>
