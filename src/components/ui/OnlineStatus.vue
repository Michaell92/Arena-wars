<template>
  <div class="overlay online-status">
    <section
      class="result"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="online-title"
      aria-describedby="online-message"
    >
      <span class="emblem"><component :is="content.icon" :size="48" /></span>
      <h2 id="online-title">{{ content.title }}</h2>
      <p id="online-message">{{ content.message }}</p>
      <div class="actions">
        <button ref="button" class="command" @click="$emit('leave')">
          {{ content.action }}
        </button>
      </div>
    </section>
  </div>
</template>
<script setup>
import { computed, onMounted, ref } from "vue";
import { Globe, WifiOff } from "@lucide/vue";

/* === Finding, regaining or losing an online match === */
const props = defineProps({
  status: { type: String, required: true },
  error: { type: String, default: "" },
});
defineEmits(["leave"]);
const content = computed(
  () =>
    ({
      connecting: {
        title: "Connecting",
        message: "Reaching the game server…",
        action: "Cancel",
        icon: Globe,
      },
      searching: {
        title: "Searching…",
        message: "Waiting for another player to join.",
        action: "Cancel",
        icon: Globe,
      },
      reconnecting: {
        title: "Reconnecting",
        message: "Returning you to your match…",
        action: "Leave match",
        icon: WifiOff,
      },
      failed: {
        title: "Not connected",
        message: props.error,
        action: "Choose a hero",
        icon: WifiOff,
      },
    })[props.status]
);

const button = ref(null);
onMounted(() => button.value.focus({ preventScroll: true }));
</script>
