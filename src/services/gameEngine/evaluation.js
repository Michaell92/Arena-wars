function boardValue(
  state,
  player,
  style,
  { rules, attackPower, defensePower }
) {
  let value = 0;
  for (const card of player.board) {
    const power = attackPower(state, card);
    const durability =
      card.health + defensePower(player, card) / rules.defenseDivisor;
    value += power * 1.45 + durability * 0.55;

    if (card.frozen) value -= power * 0.9;
    if (card.ready && card.attacks) value += power * 0.5;

    // Value recurring effects and the option to chain another deployment.
    if (card.spell === "doubleAttack") value += power * card.magic.chance;
    if (card.spell === "drain") value += card.magic.healing;
    if (
      card.spell === "sacrifice" &&
      card.ready &&
      player.hand.some(
        (ally) =>
          ally.cost > player.energy &&
          ally.cost <= player.energy + card.magic.energy
      )
    )
      value += style.combinationPlay * 0.025;
  }
  return value;
}

function reserveValue(player, style, rules) {
  // Bank energy for a concrete play. There is no reward for hoarding it
  // after the last card has been played.
  if (!player.hand.length && !player.deck.length) return 0;
  let best = 0;
  let handValue = 0;
  for (const card of player.hand) {
    const delay = Math.ceil(
      Math.max(0, card.cost - player.energy) / rules.energyPerTurn
    );
    const potential =
      card.type === "spell"
        ? card.cost + (card.damage || 0) * 0.4
        : card.attack + card.health * 0.4;
    best = Math.max(best, potential / (1 + delay));
    handValue += potential * 0.18;
  }
  return (
    handValue +
    (style.patience / 100) * (best + Math.min(10, player.energy) * 0.6)
  );
}

function combinationValue(player) {
  let value = 0;
  for (const card of player.hand) {
    if (card.spell === "revive" && player.graveyard.length) value += 5;
    if (card.spell === "summon" && player.deck.length) value += 6;
    if (card.spell === "ward" || card.spell === "hunt")
      value += player.board.length;
  }
  return value;
}

export function scorePosition(state, side, style, calculations) {
  const { rules, attackPower, heroDamageAfterProtection } = calculations;
  if (state.winner === "draw") return 0;
  if (state.winner) return state.winner === side ? 10000 : -10000;

  const own = state[side];
  const enemy = side === "user" ? state.ai : state.user;
  const aggression = style.aggressiveness / 100;
  const caution = 1 - style.riskTolerance / 100;
  // A shield is one pool across all strikes, and a trap stops one hit.
  const unshielded = { ...own, shield: 0 };
  const hits = enemy.board
    .filter((unit) => !unit.frozen)
    .map((unit) =>
      heroDamageAfterProtection(unshielded, attackPower(state, unit))
    );
  const prevented = own.trap && hits.length ? Math.min(...hits) : 0;
  const incoming = Math.max(
    0,
    hits.reduce((sum, hit) => sum + hit, 0) - prevented - own.shield
  );
  const danger =
    (Math.min(1, incoming / own.health) * style.adaptability) / 100;
  const inflicted = rules.startingHealth - enemy.health;
  const sustained = rules.startingHealth - own.health;
  const pressure = inflicted * (0.55 + aggression * 1.8);
  const exposure = sustained * (0.6 + caution) + danger * incoming * 2;
  const control =
    boardValue(state, own, style, calculations) -
    boardValue(state, enemy, style, calculations) *
      (1.45 - aggression + caution * 0.45);
  const protection = (player) => player.shield + (player.trap ? 6 : 0);
  const poison = (player) =>
    player.poison ? player.poison.turns * player.poison.damage : 0;
  const effects =
    (protection(own) - protection(enemy)) * (0.35 + caution) +
    (poison(enemy) - poison(own)) * (0.6 + aggression);
  const combos = combinationValue(own) - combinationValue(enemy);
  return (
    effects +
    pressure -
    exposure +
    control +
    reserveValue(own, style, rules) +
    (combos * style.combinationPlay) / 100
  );
}
