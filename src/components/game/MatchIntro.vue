<template>
  <div
    class="match-intro"
    @click="$emit('done')"
    @animationend.self="$emit('done')"
  >
    <figure v-for="side in sides" :key="side.key" :class="side.place">
      <img :src="side.portrait" alt="" />
      <figcaption>
        <small>{{ side.title }}</small>
        {{ side.name }}
      </figcaption>
    </figure>
    <span class="clash"><Swords :size="54" /></span>
  </div>
</template>
<script setup>
import { computed } from "vue";
import { Swords } from "@lucide/vue";

/* === The heroes meet before the first draw === */
const props = defineProps({
  hero: { type: Object, required: true },
  opponent: { type: Object, required: true },
});
defineEmits(["done"]);
const sides = computed(() => [
  { ...props.hero, place: "challenger" },
  { ...props.opponent, place: "rival" },
]);
</script>
