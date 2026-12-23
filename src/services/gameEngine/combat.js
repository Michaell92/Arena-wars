export function attackPower(game, card) {
  const count = game.user.board.length + game.ai.board.length;
  return card.attack + (card.spell === "hunt" ? count * card.magic.attack : 0);
}

export function defensePower(player, card) {
  const guardian = player.board.find(
    (ally) => ally.id !== card.id && ally.spell === "ward"
  );
  const fortified =
    card.spell === "fortify" && card.health < card.magic.threshold;
  return (
    card.defense +
    (guardian ? guardian.magic.defense : 0) +
    (fortified ? card.magic.defense : 0)
  );
}

export function calculateDamage(power, defense, rules) {
  return Math.max(
    rules.minimumDamage,
    Math.ceil(power - defense / rules.defenseDivisor)
  );
}

function enemySide(game) {
  return game.active === "user" ? "ai" : "user";
}

function afterVeil(player, power) {
  const guardian = player.board.find((card) => card.spell === "veil");
  return Math.max(0, power - (guardian ? guardian.magic.protection : 0));
}

export function heroDamageAfterProtection(player, power) {
  return Math.max(0, afterVeil(player, power) - player.shield);
}

export function damageHero(game, power) {
  const enemy = game[enemySide(game)];
  const incoming = afterVeil(enemy, power);
  const absorbed = Math.min(enemy.shield, incoming);
  enemy.shield -= absorbed;
  const damage = incoming - absorbed;
  enemy.health = Math.max(0, enemy.health - damage);
  if (!enemy.health) game.winner = game.active;
  return damage;
}

// Resolve poison just before passing control to the affected hero.
export function tickPoison(game) {
  const enemy = game[enemySide(game)];
  if (!enemy.poison) return;
  const damage = damageHero(game, enemy.poison.damage);
  if (--enemy.poison.turns === 0) enemy.poison = null;
  game.events.push({
    type: "spell",
    spell: "poisonTick",
    target: enemySide(game),
    amount: -damage,
    message: `Poison dealt ${damage} damage to the enemy hero.`,
  });
}

function bury(player, card) {
  player.board.splice(player.board.indexOf(card), 1);
  player.graveyard.push({ ...card, health: 0, ready: false });
}

export function cast(game, caster, message, target = caster.id, amount = 0) {
  game.events.push({
    type: "spell",
    spell: caster.spell || caster.key,
    ...(caster.type === "spell" && { cost: caster.cost }),
    source: caster.id,
    target,
    message,
    amount,
  });
}

export function sacrifice(game, cardId) {
  const player = game[game.active];
  const card = player.board.find((unit) => unit.id === cardId);
  bury(player, card);
  player.energy += card.magic.energy;
  cast(
    game,
    card,
    `Sacrificed ${card.name} for ${card.magic.energy} energy.`,
    game.active,
    card.magic.energy
  );
}

export function callAlly(game, card, random) {
  const player = game[game.active];
  const revive = card.spell === "revive" || card.key === "resurrection";
  const source = revive ? player.graveyard : player.deck;
  const monsters = source.filter((unit) => unit.type === "monster");
  if (!monsters.length) {
    cast(
      game,
      card,
      `${card.name} found no allies in the ${revive ? "graveyard" : "deck"}.`
    );
    return;
  }
  const ally = monsters[Math.floor(random() * monsters.length)];
  source.splice(source.indexOf(ally), 1);
  cast(
    game,
    card,
    `${card.name} ${revive ? "revived" : "summoned"} ${ally.name}.`,
    ally.id
  );
  enterBoard(game, ally, random);
}

// All arrivals trigger entry effects, including chained summons and revivals.
export function enterBoard(game, card, random) {
  const player = game[game.active];
  player.board.push({
    ...card,
    health: card.maxHealth,
    frozen: false,
    ready: false,
    attacks: 0,
  });
  switch (card.spell) {
    case "firebolt": {
      const damage = damageHero(game, card.magic.damage);
      cast(
        game,
        card,
        `Firebolt hit the opposing hero for ${damage}.`,
        enemySide(game),
        -damage
      );
      break;
    }
    case "revive":
    case "summon":
      callAlly(game, card, random);
      break;
    case "ward":
      cast(
        game,
        card,
        `${card.name} grants other allies +${card.magic.defense} defense while alive.`
      );
      break;
    case "hunt":
      cast(
        game,
        card,
        `${
          card.name
        } draws strength from every monster. Attack is now ${attackPower(
          game,
          card
        )}.`
      );
      break;
  }
}

export function healHero(game, side, card, rules) {
  const player = game[side];
  const amount = Math.min(
    card.healing ?? card.magic.healing,
    rules.startingHealth - player.health
  );
  if (amount <= 0) return;
  player.health += amount;
  cast(
    game,
    card,
    `${card.name} restored ${amount} HP to its hero.`,
    side,
    amount
  );
}

export function hitMonster(game, attacker, target, damage, rules) {
  const before = target.health;
  target.health -= damage;
  if (target.health <= 0) {
    bury(game[enemySide(game)], target);
    game.events.push({
      type: "death",
      target: target.id,
      message: `${target.name} fell in battle.`,
    });
    if (target.spell === "veil") healHero(game, enemySide(game), target, rules);
    if (attacker.spell === "harvest") {
      attacker.attack += attacker.magic.attack;
      cast(
        game,
        attacker,
        `${attacker.name} gains ${attacker.magic.attack} attack from the kill.`
      );
    }
  } else if (
    target.spell === "fortify" &&
    before >= target.magic.threshold &&
    target.health < target.magic.threshold
  ) {
    cast(
      game,
      target,
      `${target.name} gains ${target.magic.defense} defense at low health.`
    );
  }
}

function afterAttack(game, attacker, rules, random) {
  attacker.attacks++;
  attacker.ready = false;
  if (attacker.spell === "drain") healHero(game, game.active, attacker, rules);
  if (
    !game.winner &&
    attacker.spell === "doubleAttack" &&
    attacker.attacks === 1 &&
    random() < attacker.magic.chance
  ) {
    attacker.ready = true;
    cast(game, attacker, `${attacker.name} earned a second attack!`);
  }
}

export function attack(game, move, rules, random) {
  const enemy = game[enemySide(game)];
  const attacker = game[game.active].board.find(
    (card) => card.id === move.cardId
  );
  const target = enemy.board.find((card) => card.id === move.targetId);
  if (!target && enemy.trap) {
    enemy.trap = false;
    attacker.attacks++;
    attacker.ready = false;
    game.events.push({
      type: "spell",
      spell: "snare",
      source: enemySide(game),
      target: attacker.id,
      message: `Briar Trap stopped ${attacker.name}'s strike.`,
    });
    return;
  }
  const power = attackPower(game, attacker);
  const damage = target
    ? calculateDamage(power, defensePower(enemy, target), rules)
    : damageHero(game, power);
  const victim = target ? target.name : "the opposing hero";
  game.events.push({
    type: target ? "attack" : "heroHit",
    source: attacker.id,
    target: target ? target.id : enemySide(game),
    amount: -damage,
    message: `${attacker.name} hit ${victim} for ${damage}.`,
  });
  if (target) hitMonster(game, attacker, target, damage, rules);
  afterAttack(game, attacker, rules, random);
}
