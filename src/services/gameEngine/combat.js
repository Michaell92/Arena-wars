export function attackPower(game, card) {
  const count = game.user.board.length + game.ai.board.length;
  return card.attack + (card.spell === "hunt" ? count * card.magic.attack : 0);
}

export function defensePower(player, card) {
  const guardian = player.board.find((ally) => ally.id !== card.id && ally.spell === "ward");
  const fortified = card.spell === "fortify" && card.health < card.magic.threshold;
  return card.defense + (guardian ? guardian.magic.defense : 0) + (fortified ? card.magic.defense : 0);
}

export function calculateDamage(power, defense, rules) {
  return Math.max(rules.minimumDamage, Math.ceil(power - defense / rules.defenseDivisor));
}

function enemySide(game) {
  return game.active === "user" ? "ai" : "user";
}

function damageHero(game, damage) {
  const enemy = game[enemySide(game)];
  enemy.health = Math.max(0, enemy.health - damage);
  if (!enemy.health) game.winner = game.active;
}

function bury(player, card) {
  player.board.splice(player.board.indexOf(card), 1);
  player.graveyard.push({ ...card, health: 0, ready: false });
}

function cast(game, caster, message, target = caster.id, amount = 0) {
  game.events.push({ type: "spell", spell: caster.spell, source: caster.id, target, message, amount });
}

export function sacrifice(game, cardId) {
  const player = game[game.active];
  const card = player.board.find((unit) => unit.id === cardId);
  bury(player, card);
  player.energy += card.magic.energy;
  cast(game, card, `Sacrificed ${card.name} for ${card.magic.energy} energy.`, game.active, card.magic.energy);
}

function callAlly(game, card, random) {
  const player = game[game.active];
  const revive = card.spell === "revive";
  const source = revive ? player.graveyard : player.deck;
  if (!source.length) {
    cast(game, card, `${card.name} found no allies in the ${revive ? "graveyard" : "deck"}.`);
    return;
  }
  const [ally] = source.splice(Math.floor(random() * source.length), 1);
  cast(game, card, `${card.name} ${revive ? "revived" : "summoned"} ${ally.name}.`, ally.id);
  enterBoard(game, ally, random);
}

// All arrivals trigger entry effects, including chained summons and revivals.
export function enterBoard(game, card, random) {
  const player = game[game.active];
  player.board.push({ ...card, health: card.maxHealth, ready: false, attacks: 0 });
  switch (card.spell) {
    case "firebolt":
      damageHero(game, card.magic.damage);
      cast(game, card, `Firebolt hit the opposing hero for ${card.magic.damage}.`, enemySide(game), -card.magic.damage);
      break;
    case "revive":
    case "summon":
      callAlly(game, card, random);
      break;
    case "ward":
      cast(game, card, `${card.name} grants other allies +${card.magic.defense} defense while alive.`);
      break;
    case "hunt":
      cast(game, card, `${card.name} draws strength from every monster. Attack is now ${attackPower(game, card)}.`);
      break;
  }
}

function hitMonster(game, attacker, target, damage) {
  const before = target.health;
  target.health -= damage;
  if (target.health <= 0) {
    bury(game[enemySide(game)], target);
    game.events.push({ type: "death", target: target.id, message: `${target.name} fell in battle.` });
    if (attacker.spell === "harvest") {
      attacker.attack += attacker.magic.attack;
      cast(game, attacker, `${attacker.name} gains ${attacker.magic.attack} attack from the kill.`);
    }
  } else if (target.spell === "fortify" && before >= target.magic.threshold && target.health < target.magic.threshold) {
    cast(game, target, `${target.name} gains ${target.magic.defense} defense at low health.`);
  }
}

function afterAttack(game, attacker, rules, random) {
  attacker.attacks++;
  attacker.ready = false;
  if (attacker.spell === "drain") {
    const player = game[game.active];
    const amount = Math.min(attacker.magic.healing, rules.startingHealth - player.health);
    if (amount > 0) {
      player.health += amount;
      cast(game, attacker, `${attacker.name} restored ${amount} HP to its hero.`, game.active, amount);
    }
  }
  if (!game.winner && attacker.spell === "doubleAttack" && attacker.attacks === 1 && random() < attacker.magic.chance) {
    attacker.ready = true;
    cast(game, attacker, `${attacker.name} earned a second attack!`);
  }
}

export function attack(game, move, rules, random) {
  const enemy = game[enemySide(game)];
  const attacker = game[game.active].board.find((card) => card.id === move.cardId);
  const target = enemy.board.find((card) => card.id === move.targetId);
  const power = attackPower(game, attacker);
  const damage = target ? calculateDamage(power, defensePower(enemy, target), rules) : power;
  const victim = target ? target.name : "the opposing hero";
  game.events.push({
    type: target ? "attack" : "heroHit",
    source: attacker.id, target: target ? target.id : enemySide(game),
    amount: -damage, message: `${attacker.name} hit ${victim} for ${damage}.`,
  });
  if (target) hitMonster(game, attacker, target, damage);
  else damageHero(game, damage);
  afterAttack(game, attacker, rules, random);
}
