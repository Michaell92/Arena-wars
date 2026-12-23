<template>
  <main
    class="arena"
    @keydown.esc="cancel"
    @click="menu = null"
    @pointerdown.capture="sound.unlock"
    @keydown.capture="sound.unlock"
    @click.capture="feedback"
  >
    <div
      class="scenery"
      aria-hidden="true"
      :style="{ '--landscape': 'url(' + assets.battlefield + ')' }"
    ></div>
    <GameControls
      :game="game"
      :helpers="helpers"
      :log-open="logOpen"
      :muted="muted"
      @sound="sound.toggle"
      @toggle="helpers = !helpers"
      @log="logOpen = !logOpen"
      @restart="restart"
    />
    <OpponentArea
      :opponent="game.opponent"
      :player="game.ai"
      :hero-damage="heroDamage"
      :can-target-hero="canTargetHero"
      @attack="attack('hero')"
    />
    <Battlefield
      :enemies="enemies"
      :allies="allies"
      :selection="selection"
      :helpers="helpers"
      :can-sacrifice="canSacrifice"
      @select="selectAttacker"
      @attack="attack"
      @sacrifice="sacrifice"
    />
    <PlayerArea
      :player="game.user"
      :hand="hand"
      :phase="phase"
      :menu="menu"
      :can-strike="canStrike"
      :can-invoke="canInvoke"
      @open="openCard"
      @sell="sellCard"
      @hero="selectHero"
      :selection="selection"
      :helpers="helpers"
      :can-draw="canDraw"
      :can-end="canEnd"
      @draw="drawCard"
      @play="playCard"
      @end="endTurn"
    />
    <CombatLog
      v-if="logOpen"
      :history="history"
      :opponent="game.opponent.name"
      @close="logOpen = false"
    />
    <GameOver
      v-if="game.winner && !resolving && showResult"
      :winner="game.winner"
      @close="showResult = false"
      @restart="restart"
    />
    <div ref="effectsLayer" class="effects" aria-hidden="true"></div>
  </main>
</template>

<script setup>
import { ref } from "vue";
import GameControls from "../components/game/GameControls.vue";
import OpponentArea from "../components/game/OpponentArea.vue";
import Battlefield from "../components/game/Battlefield.vue";
import PlayerArea from "../components/game/PlayerArea.vue";
import CombatLog from "../components/game/CombatLog.vue";
import GameOver from "../components/ui/GameOver.vue";
import { useGame } from "../composables/useGame.js";
import { useGameAudio } from "../composables/useGameAudio.js";
import { useCombatEffects } from "../composables/useCombatEffects.js";
import { assets } from "../config/index.js";

/* === Presentation === */
const logOpen = ref(window.matchMedia("(min-width: 1100px)").matches);
const sound = useGameAudio();
const { muted } = sound;
const effectsLayer = ref(null);
const { showEffects, clearEffects } = useCombatEffects(effectsLayer, sound);

/* === Match actions === */
const {
  game,
  history,
  selection,
  helpers,
  resolving,
  showResult,
  startNewGame,
  hand,
  canDraw,
  canEnd,
  drawCard,
  playCard,
  openCard,
  menu,
  sellCard,
  canStrike,
  canInvoke,
  selectHero,
  phase,
  canTargetHero,
  endTurn,
  enemies,
  allies,
  selectAttacker,
  attack,
  heroDamage,
  canSacrifice,
  sacrifice,
} = useGame(showEffects, sound.transition);

function feedback(event) {
  const button = event.target.closest("button");
  if (!button || button.getAttribute("aria-disabled") === "true") return;
  sound.unlock();
  if (button.matches(".heroAttack")) sound.cue("steel", 1.18);
  else if (button.matches(".heroSpell")) sound.cue("shimmer", 1.36, 0.36);
  else if (button.matches(".game-card")) sound.cue("select", 1.1, 0.36);
  else sound.cue("tap", 1, 0.4);
}

function cancel() {
  selection.value = null;
  menu.value = null;
}

function restart() {
  sound.stop();
  sound.cue("ring");
  clearEffects();
  startNewGame();
}
</script>
