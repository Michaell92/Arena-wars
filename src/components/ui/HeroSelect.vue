<template>
  <form
    ref="dialog"
    class="hero-select"
    role="dialog"
    aria-modal="true"
    aria-labelledby="hero-title"
    @submit.prevent="$emit('choose', chosen)"
    @keydown.esc="cancelable && $emit('close')"
  >
    <button
      v-if="cancelable"
      type="button"
      class="close"
      aria-label="Back to the match"
      title="Back to the match"
      @click="$emit('close')"
    >
      <X />
    </button>
    <h1 id="hero-title">Choose your hero</h1>
    <div class="roster" role="radiogroup" aria-labelledby="hero-title">
      <label
        v-for="(hero, index) in players"
        :key="hero.key"
        class="candidate"
        :class="{ chosen: chosen === hero.key }"
        :style="{ '--index': index }"
      >
        <input
          v-model="chosen"
          type="radio"
          name="hero"
          :value="hero.key"
          @change="$emit('preview')"
        />
        <span class="painting">
          <img :src="hero.portrait" alt="" draggable="false" />
        </span>
        <span class="biography">
          <small>{{ hero.title }}</small>
          <strong>{{ hero.name }}</strong>
          <span class="talent">{{ hero.specialty }}</span>
          <span class="signature">
            <img :src="assets.action(hero.power.key)" alt="" />
            <span>
              <b>
                {{ hero.power.name }}
                <i :aria-label="hero.power.cost + ' energy'"
                  ><Zap :size="13" fill="currentColor" />{{
                    hero.power.cost
                  }}</i
                >
              </b>
              {{ hero.power.damage }} damage. {{ hero.power.description }}
            </span>
          </span>
        </span>
      </label>
    </div>
    <p v-if="onlineMatch" class="forfeit-warning">
      Starting another match forfeits your online match.
    </p>
    <div class="entrances">
      <button class="command enter"><Swords /> Enter the arena</button>
      <button
        type="button"
        class="command enter online"
        @click="$emit('online', chosen)"
      >
        <Globe /> Play online
      </button>
    </div>
  </form>
</template>
<script setup>
import { onMounted, ref } from "vue";
import { Globe, Swords, X, Zap } from "@lucide/vue";
import { assets, players } from "../../config/index.js";

/* === Roster === */
const props = defineProps({
  current: { type: String, required: true },
  cancelable: Boolean,
  onlineMatch: Boolean,
});
defineEmits(["choose", "online", "close", "preview"]);
const chosen = ref(props.current);

// The arrow keys browse the roster and Enter starts the match.
const dialog = ref(null);
onMounted(() =>
  dialog.value.querySelector("input:checked")?.focus({ preventScroll: true })
);
</script>
