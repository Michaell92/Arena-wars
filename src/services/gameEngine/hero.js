export function heroPower(move, player, victim, rules, sword) {
  if (move.type === "heroAttack") return sword.damage;
  const spell = player.power;
  const wounded = victim.health < (victim.maxHealth ?? rules.startingHealth);
  return spell.damage + (wounded ? spell.bonus || 0 : 0);
}

// Both heroes use the same damage pipeline as cards. A sword is a physical
// strike. Magic ignores armor, but neither action bypasses a hero's shield.
export function useHero(game, move, combat, sword) {
  const side = game.active;
  const other = side === "user" ? "ai" : "user";
  const player = game[side];
  const enemy = game[other];
  const target = enemy.board.find((card) => card.id === move.targetId);
  const strike = move.type === "heroAttack";
  const action = strike ? sword : player.power;
  const power = heroPower(move, player, target || enemy, combat.rules, sword);
  const damage = target
    ? strike
      ? combat.calculateDamage(
          power,
          combat.defensePower(enemy, target),
          combat.rules
        )
      : power
    : combat.damageHero(game, power);
  const victim = target ? target.name : "the opposing hero";

  if (strike) {
    player.swordReady = false;
    player.energy += sword.energy;
  } else {
    player.spellReady = false;
    player.energy -= action.cost;
  }
  game.events.push({
    type: strike ? (target ? "attack" : "heroHit") : "spell",
    source: side,
    target: target?.id || other,
    amount: -damage,
    ...(strike
      ? { energy: sword.energy }
      : { spell: action.key, cost: action.cost, heroSpell: true }),
    message: `${action.name} hit ${victim} for ${damage}.${
      strike ? ` +${sword.energy} energy.` : ""
    }`,
  });
  if (target) combat.hitMonster(game, action, target, damage, combat.rules);
  if (action.refund && target && target.health <= 0) {
    player.energy += action.refund;
    game.events.push({
      type: "energy",
      target: side,
      amount: action.refund,
      message: `Overcharge refunded ${action.refund} energy.`,
    });
  }
  if (action.shield) {
    player.shield += action.shield;
    game.events.push({
      type: "spell",
      spell: "shield",
      target: side,
      message: `Gained ${action.shield} shield.`,
    });
  }
}
