<template>
  <section
    class="battlefield"
    aria-label="Battleground"
    :class="{ aiming: selection }"
  >
    <div class="cards ranks enemies" aria-label="Enemy monsters">
      <BaseCard
        v-for="card in enemies"
        :key="card.id"
        :card="card"
        variant="unit"
        enemy
        :hints="helpers"
        @select="$emit('attack', card.id)"
      />
    </div>
    <div class="cards ranks allies" aria-label="Your monsters">
      <div v-for="card in allies" :key="card.id" class="fighter">
        <BaseCard
          :card="card"
          variant="unit"
          :hints="helpers"
          :selected="selection === card.id"
          @select="$emit('select', card.id)"
        />
        <button
          v-if="canSacrifice && selection === card.id"
          class="sacrifice-action"
          @click="$emit('sacrifice')"
        >
          Sacrifice +{{ spells.sacrifice.energy }} <Zap :size="14" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { Zap } from "@lucide/vue";
import BaseCard from "../ui/BaseCard.vue";
import { spells } from "../../config/index.js";

/* === Combat rows and targets === */
defineProps({
  allies: { type: Array, required: true },
  enemies: { type: Array, required: true },
  helpers: Boolean,
  selection: String,
  canSacrifice: Boolean,
});
defineEmits(["select", "attack", "sacrifice"]);
</script>
