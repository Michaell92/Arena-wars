// No targets means the card cannot be spent. Automatic spells have one
// untargeted move, even when there are several random summon candidates.
export function castOptions(card, player, enemy, rules) {
  switch (card.key) {
    case "fireball":
      return ["hero", ...enemy.board.map((unit) => unit.id)];
    case "frost":
      return enemy.board.filter((unit) => !unit.frozen).map((unit) => unit.id);
    case "hourglass":
      return player.board
        .filter((unit) => unit.attacks > 0 && !unit.ready && !unit.frozen)
        .map((unit) => unit.id);
    case "resurrection":
      if (!player.graveyard.length) return [];
      break;
    case "conjure":
      if (!player.deck.some((unit) => unit.type === "monster")) return [];
      break;
    case "heal":
      if (player.health >= rules.startingHealth) return [];
      break;
    case "poison":
    case "shield":
    case "surge":
    case "trap":
      break;
    default:
      return [];
  }
  return [undefined];
}

export function castSpell(game, card, targetId, random, combat) {
  const side = game.active;
  const other = side === "user" ? "ai" : "user";
  const player = game[side];
  const enemy = game[other];
  const target = enemy.board.find((unit) => unit.id === targetId);
  const announce = (recipient, message, amount = 0) =>
    combat.cast(game, card, `${card.name} · ${message}`, recipient, amount);

  switch (card.key) {
    case "fireball": {
      const damage = target
        ? card.damage
        : combat.damageHero(game, card.damage);
      announce(
        target?.id || other,
        `Hit ${target?.name || "the enemy hero"} for ${damage}.`,
        -damage
      );
      if (target) combat.hitMonster(game, card, target, damage, combat.rules);
      break;
    }
    case "poison":
      enemy.poison = { damage: card.damage, turns: card.turns };
      announce(
        other,
        `The enemy hero takes ${card.damage} damage for ${card.turns} turns.`
      );
      break;
    case "shield":
      player.shield += card.protection;
      announce(side, `Gained ${card.protection} shield.`);
      break;
    case "trap":
      player.trap = true;
      announce(side, "Armed against the next strike on this hero.");
      break;
    case "resurrection":
    case "conjure":
      combat.callAlly(game, card, random);
      break;
    case "surge":
      player.energy += card.energy;
      announce(side, `Gained ${card.energy} energy.`, card.energy);
      break;
    case "heal":
      combat.healHero(game, side, card, combat.rules);
      break;
    case "hourglass": {
      const ally = player.board.find((unit) => unit.id === targetId);
      ally.ready = true;
      announce(ally.id, `${ally.name} may attack again.`);
      break;
    }
    case "frost":
      target.frozen = true;
      target.ready = false;
      announce(target.id, `${target.name} will miss its next turn.`);
      break;
  }
}
