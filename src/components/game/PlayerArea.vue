<template>
  <section class="base player" aria-label="Your hand">
    <div class="hero-panel">
      <HeroActions
        :player="player"
        :can-strike="canStrike"
        :can-invoke="canInvoke"
        :selection="selection"
        @select="$emit('hero', $event)"
      />
      <PlayerStats :hero="hero" :player="player" :phase="phase" />
    </div>
    <div class="cards hand">
      <div v-for="card in hand" :key="card.id" class="hand-card" @click.stop>
        <BaseCard
          :card="card"
          :hints="helpers"
          :selected="selection === card.id"
          :menu-open="menu === card.id"
          @select="$emit('open', card.id)"
        />
        <CardActions
          v-if="card.canSell && menu === card.id"
          :card="card"
          @play="$emit('play', card.id)"
          @sell="$emit('sell', card.id)"
        />
      </div>
    </div>
    <div class="actions">
      <button
        class="deck"
        :class="{ draw: canDraw }"
        data-piece="user-deck"
        :disabled="!canDraw"
        aria-label="Draw card"
        @click="$emit('draw')"
      >
        <img :src="assets.deck" alt="" />
        <span>{{ player.deck.length }}</span>
      </button>
      <button
        v-if="canDraw"
        class="command draw-command"
        @click="$emit('draw')"
      >
        <Layers /> {{ helpers ? "Draw a card" : "Draw" }}
      </button>
      <button
        v-else
        class="command end"
        :disabled="!canEnd"
        @click="$emit('end')"
      >
        End turn <ChevronsRight />
      </button>
    </div>
  </section>
</template>

<script setup>
import { Layers, ChevronsRight } from "@lucide/vue";
import { assets } from "../../config/index.js";
import HeroActions from "./HeroActions.vue";
import CardActions from "./CardActions.vue";
import BaseCard from "../ui/BaseCard.vue";
import PlayerStats from "./PlayerStats.vue";

/* === Hand and turn controls === */
defineProps({
  hero: { type: Object, required: true },
  player: { type: Object, required: true },
  hand: { type: Array, required: true },
  helpers: Boolean,
  phase: String,
  menu: String,
  canStrike: Boolean,
  canInvoke: Boolean,
  selection: String,
  canDraw: Boolean,
  canEnd: Boolean,
});
defineEmits(["draw", "play", "end", "open", "sell", "hero"]);
</script>
