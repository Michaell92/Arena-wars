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

function takeFromDeck(deck, card) {
  deck.splice(deck.indexOf(card), 1);
  return card;
}

// One cheap monster and one cheap spell, so both can be used right away.
function dealOpeningHand(deck, rules) {
  const isCheap = (card) => card.cost <= rules.startingEnergy;

  const monster = deck.find((card) => card.type === "monster" && isCheap(card));
  const spell = deck.find((card) => card.type === "spell" && isCheap(card));

  return [takeFromDeck(deck, monster), takeFromDeck(deck, spell)];
}

export function createPlayer(side, cards, rules, random, power) {
  const deck = createDeck(side, cards);
  shuffle(deck, random);

  const hand = dealOpeningHand(deck, rules);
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
