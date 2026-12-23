<template>
  <section class="battlefield" aria-label="Battleground">
    <div class="cards" aria-label="Enemy monsters">
      <BaseCard
        v-for="card in enemies"
        :key="card.id"
        :card="card"
        :class="{ targetable: card.available }"
        @select="$emit('attack', card.id)"
      />
    </div>
    <div class="battle-log">
      <h2>Battleground</h2>
      <span role="status">{{ lastAction }}</span>
      <button v-if="canSacrifice" @click="$emit('sacrifice')">
        Sacrifice for {{ spells.sacrifice.energy }} energy
      </button>
    </div>
    <div class="cards" aria-label="Your monsters">
      <BaseCard
        v-for="card in allies"
        :key="card.id"
        :card="card"
        :selected="selection === card.id"
        @select="$emit('select', card.id)"
      />
    </div>
  </section>
</template>

<script setup>
import BaseCard from "../ui/BaseCard.vue";
import { spells } from "../../config/index.js";

/* === Combat rows and targets === */
defineProps({
  allies: { type: Array, required: true },
  enemies: { type: Array, required: true },
  selection: String,
  lastAction: String,
  canSacrifice: Boolean,
});
defineEmits(["select", "attack", "sacrifice"]);
</script>
