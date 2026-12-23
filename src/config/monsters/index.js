import { assets } from "../assets.js";
import { spells } from "../spells.js";
import { beasts } from "./beasts.js";
import { spirits } from "./spirits.js";

function withRace(cards, race) {
  return cards.map((card) => ({
    ...card,
    race,
    type: "monster",
    image: assets.monster(card.key),
    magic: spells[card.spell],
    description: spells[card.spell].description,
  }));
}

export const monsters = [
  ...withRace(spirits, "spirit"),
  ...withRace(beasts, "beast"),
];
