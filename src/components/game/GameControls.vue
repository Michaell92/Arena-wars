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
        :title="soundLabel"
        :aria-label="soundLabel"
        @click="$emit('sound')"
      >
        <component :is="soundIcon" />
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
      <button
        class="restart"
        title="New game"
        aria-label="New game"
        @click="$emit('restart')"
      >
        <RotateCcw /><span>New game</span>
      </button>
      <a
        class="github"
        href="https://github.com/michaell92/Arena-wars"
        target="_blank"
        rel="noopener"
        title="Arena Wars on GitHub"
        aria-label="Arena Wars on GitHub"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.7 5.39-5.26 5.68.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"
          />
        </svg>
        <span>GitHub</span>
      </a>
    </nav>
  </header>
</template>
<script setup>
import { computed } from "vue";
import {
  VolumeX,
  Music,
  Volume2,
  Swords,
  ScrollText,
  RotateCcw,
  Lightbulb,
} from "@lucide/vue";

/* === Header controls === */
const props = defineProps({
  game: { type: Object, required: true },
  helpers: Boolean,
  logOpen: Boolean,
  soundMode: { type: String, required: true },
});
defineEmits(["toggle", "restart", "log", "sound"]);

const soundIcon = computed(
  () => ({ full: Music, effects: Volume2, off: VolumeX })[props.soundMode]
);
const soundLabel = computed(
  () =>
    ({
      full: "Music and effects on. Turn music off",
      effects: "Effects only. Mute sound",
      off: "Sound off. Turn music and effects on",
    })[props.soundMode]
);
</script>
