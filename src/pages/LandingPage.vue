<template>
  <div
    @pointerdown.capture="sound.unlock"
    @keydown.capture="sound.unlock"
    @click.capture="feedback"
  >
    <main
      class="arena"
      :class="{ perilous: !game.winner && game.user.health <= perilHealth }"
      :inert="choosing || introducing || null"
      @keydown.esc="cancel"
      @click="menu = null"
    >
      <div
        class="scenery"
        aria-hidden="true"
        :style="{ '--landscape': 'url(' + assets.battlefield + ')' }"
      >
        <i v-for="petal in 12" :key="petal" class="petal"></i>
      </div>
      <GameControls
        :game="game"
        :helpers="helpers"
        :log-open="logOpen"
        :sound-mode="mode"
        @sound="sound.toggle"
        @toggle="helpers = !helpers"
        @log="logOpen = !logOpen"
        @restart="openRoster"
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
        :hero="game.hero"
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
        @restart="openRoster"
      />
      <TurnBanner
        v-if="!choosing && !introducing && !game.winner"
        :turn="game.turn"
        :side="game.active"
        :opponent="game.opponent.name"
      />
      <div ref="effectsLayer" class="effects" aria-hidden="true"></div>
      <canvas ref="particles" class="particles" aria-hidden="true"></canvas>
    </main>
    <Transition name="fade">
      <MatchIntro
        v-if="introducing"
        :hero="game.hero"
        :opponent="game.opponent"
        @done="introducing = false"
      />
    </Transition>
    <Transition name="fade">
      <HeroSelect
        v-if="choosing"
        :current="game.hero.key"
        :cancelable="started"
        @preview="sound.scene('choose')"
        @choose="enterArena"
        @close="closeRoster"
      />
    </Transition>
  </div>
</template>

<script setup>
import { provide, ref, watch } from "vue";
import GameControls from "../components/game/GameControls.vue";
import OpponentArea from "../components/game/OpponentArea.vue";
import Battlefield from "../components/game/Battlefield.vue";
import PlayerArea from "../components/game/PlayerArea.vue";
import CombatLog from "../components/game/CombatLog.vue";
import MatchIntro from "../components/game/MatchIntro.vue";
import TurnBanner from "../components/game/TurnBanner.vue";
import GameOver from "../components/ui/GameOver.vue";
import HeroSelect from "../components/ui/HeroSelect.vue";
import { useGame } from "../composables/useGame.js";
import { useGameAudio } from "../composables/useGameAudio.js";
import { useCombatEffects } from "../composables/useCombatEffects.js";
import { assets } from "../config/index.js";
import { moodFor, perilHealth } from "../config/score.js";

/* === Presentation === */
const logOpen = ref(window.matchMedia("(min-width: 1100px)").matches);
const sound = useGameAudio();
const { mode } = sound;
const effectsLayer = ref(null);
const particles = ref(null);
const { showEffects, showFinale, clearEffects } = useCombatEffects(
  effectsLayer,
  particles,
  sound
);

/* === Match actions === */
const {
  game,
  history,
  selection,
  helpers,
  resolving,
  showResult,
  startNewGame,
  pause,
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
provide("resolving", resolving);

function feedback(event) {
  const button = event.target.closest("button");
  if (!button || button.getAttribute("aria-disabled") === "true") return;
  sound.unlock();
  if (button.matches(".heroAttack")) sound.cue("steel", 1.18);
  else if (button.matches(".heroSpell")) sound.cue("select", 1, 0.36);
  else if (button.matches(".game-card")) sound.cue("select", 1.1, 0.36);
  else sound.cue("tap", 1, 0.4);
}

function cancel() {
  selection.value = null;
  menu.value = null;
}

/* === Choosing a hero === */
const choosing = ref(true);
const introducing = ref(false);
const started = ref(false);

function openRoster() {
  cancel();
  pause(true);
  choosing.value = true;
  sound.setMood("threshold");
}

function closeRoster() {
  choosing.value = false;
  if (!game.value.winner) sound.setMood(moodFor(game.value));
  pause(false);
}

function enterArena(heroKey) {
  sound.stop();
  clearEffects();
  startNewGame(heroKey);
  choosing.value = false;
  started.value = true;
  introducing.value = !window.matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
  sound.setMood(moodFor(game.value));
  if (introducing.value) sound.scene("clash");
}

watch(
  () => game.value.winner,
  (winner) => winner && showFinale(winner)
);
</script>
