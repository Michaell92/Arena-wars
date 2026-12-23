<template>
  <main class="arena">
    <GameControls
      :game="game"
      :helpers="helpers"
      @toggle="helpers = !helpers"
      @restart="startNewGame"
    />
    <OpponentArea
      :opponent="game.opponent"
      :player="game.ai"
      :targetable="canAttackHero"
      @attack="attack('hero')"
    />
    <Battlefield
      :enemies="enemies"
      :allies="allies"
      :selection="selection"
      :last-action="lastAction"
      :can-sacrifice="canSacrifice"
      @select="selectAttacker"
      @attack="attack"
      @sacrifice="sacrifice"
    />
    <PlayerArea
      :player="game.user"
      :hand="hand"
      :selection="selection"
      :can-draw="canDraw"
      :can-end="canEnd"
      :instruction="instruction"
      @draw="drawCard"
      @deploy="deployCard"
      @end="endTurn"
    />
    <GameOver
      v-if="game.winner && showResult"
      :winner="game.winner"
      @close="showResult = false"
      @restart="startNewGame"
    />
  </main>
</template>

<script setup>
import GameControls from "../components/game/GameControls.vue";
import OpponentArea from "../components/game/OpponentArea.vue";
import Battlefield from "../components/game/Battlefield.vue";
import PlayerArea from "../components/game/PlayerArea.vue";
import GameOver from "../components/ui/GameOver.vue";
import { useGame } from "../composables/useGame.js";

/* === Match controls, hand and combat === */
const {
  game,
  selection,
  helpers,
  instruction,
  lastAction,
  showResult,
  startNewGame,
  hand,
  canDraw,
  canEnd,
  drawCard,
  deployCard,
  endTurn,
  enemies,
  allies,
  selectAttacker,
  attack,
  canAttackHero,
  canSacrifice,
  sacrifice,
} = useGame();
</script>
