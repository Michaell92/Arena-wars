<template>
  <button
    class="game-card"
    :class="[
      variant,
      card.race,
      card.type === 'spell' ? 'spell-card' : 'monster',
      { frozen: card.frozen },
      { selected, enemy, available: card.available },
    ]"
    :data-piece="card.id"
    :aria-disabled="!card.available && !card.canSell"
    :aria-expanded="card.canSell ? menuOpen : undefined"
    :aria-pressed="
      (variant === 'unit' && !enemy) ||
      (variant === 'full' && card.type === 'spell')
        ? selected
        : undefined
    "
    :aria-label="label"
    @click="choose"
    @pointerenter="inspect"
    @pointerdown="startPress"
    @pointerup="endPress"
    @pointercancel="dismiss"
    @pointerleave="dismiss"
    @focus="inspect"
    @contextmenu.prevent
    @blur="dismiss"
    @keydown.esc="dismiss"
  >
    <CardFace :card="card" />
    <span v-if="badge" class="badge">{{ badge }}</span>
    <Teleport to="body">
      <div v-if="preview" class="preview" :style="preview" role="tooltip">
        <CardFace :card="card" enlarged />
        <p v-if="card.type === 'spell'">
          {{ card.cost }} energy · Cast once · {{ card.target }}
        </p>
        <p v-else>
          {{ card.cost }} energy · {{ card.attack }} attack ·
          {{ card.defense }} defense · {{ card.health }} HP
        </p>
      </div>
    </Teleport>
  </button>
</template>
<script setup>
import { computed, inject, ref, watch, onBeforeUnmount } from "vue";
import CardFace from "./CardFace.vue";

/* === Card availability === */
const props = defineProps({
  card: { type: Object, required: true },
  hints: Boolean,
  selected: Boolean,
  menuOpen: Boolean,
  enemy: Boolean,
  variant: { type: String, default: "full" },
});
const emit = defineEmits(["select"]);
const badge = computed(() => {
  if (props.menuOpen) return "";
  if (props.enemy) {
    if (!props.card.available) return props.card.frozen ? "Frozen" : "";
    if (props.card.action) return props.card.action;
    return props.card.damage >= props.card.health
      ? "Lethal"
      : `−${props.card.damage} HP`;
  }
  if (props.selected)
    return props.card.type === "spell" ? "Choose target" : "Aiming";
  if (!props.card.available) return props.card.status;
  if (!props.hints) return "";
  if (props.card.type === "spell") return "Cast";
  return props.card.action || "Deploy";
});
const label = computed(() => {
  const card = props.card;
  if (card.type === "spell")
    return `${card.name}, spell, ${badge.value}, cost ${card.cost}. ${card.target}. ${card.description}`;
  return `${card.name}, ${badge.value}, cost ${card.cost}, attack ${
    card.attack
  }, defense ${card.defense}, health ${card.health}. ${card.description} ${
    card.magic.onDeath?.description || ""
  }`;
});

// Keep the enlarged card beside the pointer, out of the way of targeting.
const preview = ref(null);
let holdTimer;
let held = false;

function dismiss() {
  clearTimeout(holdTimer);
  preview.value = null;
}
onBeforeUnmount(dismiss);

// Keep the arena clear while a move plays out.
const resolving = inject("resolving", ref(false));
watch(resolving, dismiss);

function startPress(event) {
  held = false;
  if (event.pointerType !== "touch") return;
  const button = event.currentTarget;
  holdTimer = setTimeout(() => {
    held = true;
    showPreview(button);
  }, 350);
}

function endPress(event) {
  if (event.pointerType === "touch") dismiss();
}

function inspect(event) {
  if (
    resolving.value ||
    props.menuOpen ||
    props.selected ||
    (props.enemy && props.card.available) ||
    props.card.action === "Ready"
  )
    return;
  if (event.type === "pointerenter" && event.pointerType === "touch") return;
  if (event.type === "focus" && !event.currentTarget.matches(":focus-visible"))
    return;
  showPreview(event.currentTarget);
}

function showPreview(button) {
  const rect = button.getBoundingClientRect();
  const width = Math.min(
    460,
    window.innerWidth - 24,
    (window.innerHeight - 56) / 1.5
  );
  const left =
    rect.left > window.innerWidth - rect.right
      ? rect.left - width - 16
      : rect.right + 16;
  const top = rect.top + (rect.height - width * 1.5) / 2;
  preview.value = {
    width: width + "px",
    left: Math.max(12, Math.min(left, window.innerWidth - width - 12)) + "px",
    top:
      Math.max(12, Math.min(top, window.innerHeight - width * 1.5 - 42)) + "px",
  };
}
function choose() {
  dismiss();
  if (held) {
    held = false;
    return;
  }
  if (props.card.available || props.card.canSell) emit("select");
}
</script>
