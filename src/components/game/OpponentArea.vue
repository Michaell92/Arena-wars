<template>
  <section class="base opponent" aria-label="Opponent">
    <PlayerStats
      opponent
      :hero="opponent"
      :player="player"
      :hero-damage="heroDamage"
      :can-target-hero="canTargetHero"
      @attack="$emit('attack')"
    />
    <div
      class="cards enemy-hand"
      :aria-label="`Opponent hand, ${player.hand.length} cards`"
    >
      <img
        v-for="index in player.hand.length"
        :key="index"
        class="card-back"
        :data-piece="index === player.hand.length ? 'ai-hand' : undefined"
        :src="assets.deck"
        alt=""
        draggable="false"
      />
    </div>
    <span class="enemy-deck" data-piece="ai-deck"
      ><Layers :size="18" /> {{ player.deck.length }} in deck</span
    >
  </section>
</template>
<script setup>
import { Layers } from "@lucide/vue";
import { assets } from "../../config/index.js";
import PlayerStats from "./PlayerStats.vue";

/* === Enemy hero and hidden hand === */
defineProps({
  opponent: { type: Object, required: true },
  player: { type: Object, required: true },
  heroDamage: Number,
  canTargetHero: Boolean,
});
defineEmits(["attack"]);
</script>
