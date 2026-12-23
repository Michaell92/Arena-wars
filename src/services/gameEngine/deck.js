function shuffle(deck, random) {
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
}

export function createDeck(side, cards) {
  return cards.map((card) => ({
    ...card,
    id: `${side}-${card.key}`,
    ...(card.type === "monster" && { maxHealth: card.health, attacks: 0 }),
    ready: false,
  }));
}

export function createPlayer(side, cards, rules, random, power) {
  const deck = createDeck(side, cards);
  shuffle(deck, random);

  // Draw from the shuffled deck without duplicating any cards.
  const hand = [];
  for (const type of ["monster", "spell"]) {
    if (hand.length === rules.openingHand) break;
    const index = deck.findIndex(
      (card) => card.type === type && card.cost <= rules.startingEnergy
    );
    if (index >= 0) hand.push(...deck.splice(index, 1));
  }
  hand.push(...deck.splice(0, rules.openingHand - hand.length));
  for (const card of hand) card.ready = true;

  return {
    health: rules.startingHealth,
    energy: rules.startingEnergy,
    deck,
    hand,
    board: [],
    graveyard: [],
    spentSpells: [],
    sold: [],
    power,
    swordReady: true,
    spellReady: true,
    shield: 0,
    trap: false,
    poison: null,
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
    spentSpells: player.spentSpells.slice(),
    sold: player.sold.slice(),
    poison: player.poison && { ...player.poison },
  };
}
