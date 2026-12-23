<template>
  <header class="masthead">
    <a
      class="brand"
      href="https://github.com/michaell92/Arena-wars"
      target="_blank"
      rel="noopener"
      title="Arena Wars on GitHub"
    >
      <Swords :size="32" /> Arena Wars
    </a>
    <div class="turn" :class="{ hostile: game.active === 'ai' }" role="status">
      <span>Turn {{ game.turn }}</span>
      <strong>{{
        game.winner
          ? "Game over"
          : game.active === "user"
          ? "Your turn"
          : "Enemy turn"
      }}</strong>
    </div>
    <nav aria-label="Match controls">
      <button
        :title="muted ? 'Enable sound' : 'Mute sound'"
        :aria-label="muted ? 'Enable sound' : 'Mute sound'"
        @click="$emit('sound')"
      >
        <VolumeX v-if="muted" /><Volume2 v-else />
      </button>
      <button
        title="Toggle hints"
        aria-label="Toggle hints"
        :aria-pressed="helpers"
        @click="$emit('toggle')"
      >
        <Lightbulb />
      </button>
      <button
        title="Combat log"
        aria-label="Combat log"
        :aria-expanded="logOpen"
        @click="$emit('log')"
      >
        <ScrollText />
      </button>
      <button title="New game" aria-label="New game" @click="$emit('restart')">
        <RotateCcw /><span>New game</span>
      </button>
    </nav>
  </header>
</template>
<script setup>
import {
  VolumeX,
  Volume2,
  Swords,
  ScrollText,
  RotateCcw,
  Lightbulb,
} from "@lucide/vue";

/* === Header controls === */
defineProps({
  game: { type: Object, required: true },
  helpers: Boolean,
  logOpen: Boolean,
  muted: Boolean,
});
defineEmits(["toggle", "restart", "log"]);
</script>
