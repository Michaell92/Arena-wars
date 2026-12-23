<template>
  <div class="hero" :class="{ foe: opponent }">
    <button
      class="portrait"
      :disabled="!canTargetHero"
      :data-piece="opponent ? 'ai' : 'user'"
      :class="{ targetable: canTargetHero }"
      :aria-label="
        canTargetHero ? `Attack ${name} for ${heroDamage} damage` : name
      "
      @click="$emit('attack')"
    >
      <img :src="hero.portrait" alt="" />
      <span
        v-if="opponent && !canTargetHero"
        class="enemy-power"
        :title="powerLabel"
      >
        <img :src="assets.action(player.power.key)" :alt="powerLabel" />
      </span>
      <Crosshair v-if="canTargetHero" />
      <span v-if="canTargetHero" class="hero-hit">{{
        !heroDamage
          ? "Blocked"
          : heroDamage >= player.health
            ? "Lethal"
            : "−" + heroDamage + " HP"
      }}</span>
    </button>
    <div class="vitals">
      <small v-if="opponent">{{ hero.title }}</small>
      <div v-else class="hero-heading">
        <small>Your hero</small>
        <strong :key="phase" class="phase" :data-phase="phase" role="status">{{
          phase
        }}</strong>
      </div>
      <h2>{{ name }}</h2>
      <div
        class="health"
        :class="{ dying: player.health <= perilHealth }"
        title="Health"
      >
        <i
          v-for="layer in ['wound', 'blood']"
          :key="layer"
          :class="layer"
          :style="{
            transform: 'scaleX(' + player.health / rules.startingHealth + ')',
          }"
        ></i>
        <Heart :size="15" fill="currentColor" /><b :key="player.health">{{
          player.health
        }}</b>
        / {{ rules.startingHealth }}
      </div>
      <div class="resources">
        <span
          class="energy"
          :title="'Gain ' + rules.energyPerTurn + ' energy per turn'"
        >
          <Zap :size="18" fill="currentColor" />
          <b :key="player.energy">{{ player.energy }}</b> <em>Energy</em>
        </span>
        <span title="Graveyard"
          ><Skull :size="16" /> {{ player.graveyard.length }}</span
        >
      </div>
    </div>
    <div
      v-if="player.shield || player.poison || player.trap"
      class="conditions"
    >
      <span
        v-if="player.shield"
        class="shield-count"
        title="Damage remaining before shield breaks"
        ><Shield :size="14" />{{ player.shield }}</span
      >
      <span
        v-if="player.poison"
        class="poison-count"
        title="Poison damage × turns left"
        ><FlaskConical :size="14" />{{ player.poison.damage }}×{{
          player.poison.turns
        }}</span
      >
      <span
        v-if="player.trap"
        title="Stops the next monster strike on this hero"
        ><Scan :size="14" /> Trap</span
      >
    </div>
    <p v-else-if="opponent" class="specialty">{{ hero.specialty }}</p>
  </div>
</template>
<script setup>
import { computed } from "vue";
import {
  Crosshair,
  Heart,
  Skull,
  Zap,
  Shield,
  FlaskConical,
  Scan,
} from "@lucide/vue";
import { assets, rules } from "../../config/index.js";
import { perilHealth } from "../../config/score.js";

/* === Hero identity and resources === */
const props = defineProps({
  player: { type: Object, required: true },
  hero: { type: Object, required: true },
  opponent: Boolean,
  heroDamage: Number,
  phase: String,
  canTargetHero: Boolean,
});
defineEmits(["attack"]);
const powerLabel = computed(() => {
  const power = props.player.power;
  return `${power.name} · ${power.cost} energy · ${power.damage} damage. ${power.description}`;
});
const name = computed(() => props.hero.name);
</script>
