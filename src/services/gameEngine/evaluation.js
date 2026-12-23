function boardValue(state, player, style, {rules, attackPower, defensePower}) {
  let value = 0;
  for (const card of player.board) {
    const power = attackPower(state, card);
    const durability =
      card.health + defensePower(player, card) / rules.defenseDivisor;
    value += power * 1.45 + durability * 0.55;

    // Value recurring effects and the option to chain another deployment.
    if (card.spell === "doubleAttack")
      value += power * card.magic.chance;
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
  for (const card of player.hand) {
    const delay = Math.max(0, card.cost - player.energy) / rules.energyPerTurn;
    const potential = card.attack + card.health * 0.4;
    best = Math.max(best, potential / (1 + delay));
  }
  return (style.patience / 100) * (best + Math.min(10, player.energy) * 0.6);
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
  const {rules, attackPower} = calculations;
  if (state.winner === "draw") return 0;
  if (state.winner) return state.winner === side ? 10000 : -10000;

  const own = state[side];
  const enemy = side === "user" ? state.ai : state.user;
  const aggression = style.aggressiveness / 100;
  const caution = 1 - style.riskTolerance / 100;
  const incoming = enemy.board.reduce(
    (sum, card) => sum + attackPower(state, card),
    0
  );
  const danger =
    (Math.min(1, incoming / own.health) * style.adaptability) / 100;
  const inflicted = rules.startingHealth - enemy.health;
  const sustained = rules.startingHealth - own.health;
  const pressure = inflicted * (0.55 + aggression * 1.8);
  const exposure = sustained * (0.6 + caution) + danger * incoming * 2;
  const control =
    boardValue(state, own, style, calculations) -
    boardValue(state, enemy, style, calculations) * (1.45 - aggression + caution * 0.45);
  const combos = combinationValue(own) - combinationValue(enemy);
  return (
    pressure -
    exposure +
    control +
    reserveValue(own, style, rules) +
    (combos * style.combinationPlay) / 100
  );
}
