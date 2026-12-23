import { computed } from "vue";
import {
  heroActionPower,
  attackPower,
  defensePower,
  damageAfterDefense,
  heroDamageAfterProtection,
} from "../services/gameEngine/gameEngine.js";

export function useBattlefield(game, moves, selection, play) {
  const targets = computed(() =>
    moves.value.filter(
      (move) => (move.cardId || move.type) === selection.value && move.targetId
    )
  );
  const heroAction = computed(() => targets.value.find((move) => !move.cardId));
  const canUse = (type) => moves.value.some((move) => move.type === type);
  function selectHero(type) {
    if (canUse(type)) selection.value = selection.value === type ? null : type;
  }

  const spell = computed(() =>
    game.value.user.hand.find((card) => card.id === selection.value)
  );
  const sacrificeMove = computed(() =>
    moves.value.find(
      (move) => move.type === "sacrifice" && move.cardId === selection.value
    )
  );
  const target = (id) => targets.value.find((move) => move.targetId === id);
  const canAttack = (id) =>
    moves.value.some((move) => move.type === "attack" && move.cardId === id);

  function fighter(card, player) {
    return {
      ...card,
      attack: attackPower(game.value, card),
      defense: defensePower(player, card),
    };
  }

  const allies = computed(() =>
    game.value.user.board.map((card) => ({
      ...fighter(card, game.value.user),
      available:
        spell.value || heroAction.value
          ? Boolean(target(card.id))
          : canAttack(card.id),
      action: spell.value ? "Ready" : "Attack",
      status: card.frozen
        ? "Frozen"
        : card.ready
          ? ""
          : card.attacks
            ? "Spent"
            : "Resting",
    }))
  );
  const power = computed(() => {
    if (spell.value) return spell.value.damage || 0;
    return (
      allies.value.find((card) => card.id === selection.value)?.attack || 0
    );
  });
  const heroDamage = computed(() => {
    if (!target("hero")) return 0;
    if (heroAction.value) {
      const { user, ai } = game.value;
      return heroDamageAfterProtection(
        ai,
        heroActionPower(heroAction.value, user, ai)
      );
    }
    if (!spell.value && game.value.ai.trap) return 0;
    return heroDamageAfterProtection(game.value.ai, power.value);
  });

  const enemies = computed(() =>
    game.value.ai.board.map((card) => {
      const enemy = fighter(card, game.value.ai);
      const available = Boolean(target(card.id));
      const strength = heroAction.value
        ? heroActionPower(heroAction.value, game.value.user, enemy)
        : power.value;
      const magic = spell.value || heroAction.value?.type === "heroSpell";
      const damage = magic
        ? strength
        : damageAfterDefense(strength, enemy.defense);
      return {
        ...enemy,
        available,
        damage: available ? damage : 0,
        action: spell.value?.key === "frost" ? "Freeze" : "",
      };
    })
  );

  function selectAttacker(cardId) {
    if (spell.value) return play(target(cardId));
    if (canAttack(cardId)) {
      selection.value = selection.value === cardId ? null : cardId;
    }
  }

  return {
    allies,
    enemies,
    selectAttacker,
    selectHero,
    canStrike: computed(() => canUse("heroAttack")),
    canInvoke: computed(() => canUse("heroSpell")),
    heroDamage,
    canTargetHero: computed(() => Boolean(target("hero"))),
    attack: (targetId) => play(target(targetId)),
    canSacrifice: computed(() => Boolean(sacrificeMove.value)),
    sacrifice: () => play(sacrificeMove.value),
  };
}
