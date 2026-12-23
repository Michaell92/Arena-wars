function shuffle(deck, random) {
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
}

export function createPlayer(side, monsters, rules, random) {
  const deck = monsters.map((monster) => ({
    ...monster,
    id: `${side}-${monster.key}`,
    maxHealth: monster.health,
    ready: false,
    attacks: 0,
  }));
  shuffle(deck, random);

  // Guarantee a playable opening without adding cards to the deck.
  const hand = deck.splice(0, rules.openingHand);
  const affordable = (card) => card.cost <= rules.startingEnergy;
  if (hand.length && !hand.some(affordable)) {
    const index = deck.findIndex(affordable);
    if (index >= 0) [hand[0], deck[index]] = [deck[index], hand[0]];
  }
  for (const card of hand) card.ready = true;

  return {
    health: rules.startingHealth,
    energy: rules.startingEnergy,
    deck,
    hand,
    board: [],
    graveyard: [],
  };
}

// Only cards on the board take damage or buffs. The other zones move
// immutable cards between arrays or replace them when readiness changes.
export function copyPlayer(player) {
  return {
    ...player,
    deck: player.deck.slice(),
    hand: player.hand.slice(),
    board: player.board.map((card) => ({ ...card })),
    graveyard: player.graveyard.slice(),
  };
}
