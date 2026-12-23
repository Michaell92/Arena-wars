import { assets } from "./assets.js";

// One copy of each per deck. Card text and combat use the same values.
const definitions = [
  {
    key: "fireball",
    get summary() {
      return [`Deal ${this.damage} damage`, "Ignore defense"];
    },
    name: "Fireball",
    cost: 3,
    target: "Enemy hero or monster",
    damage: 9,
    get description() {
      return `Deal ${this.damage} damage. Ignores monster defense.`;
    },
  },
  {
    key: "poison",
    get summary() {
      return [`${this.damage} damage each`, `turn for ${this.turns} turns`];
    },
    name: "Poison",
    cost: 2,
    target: "Enemy hero",
    damage: 3,
    turns: 3,
    get description() {
      return `Deal ${this.damage} damage at the start of each of their next ${this.turns} turns.`;
    },
  },
  {
    key: "shield",
    get summary() {
      return ["Absorb the next", `${this.protection} damage`];
    },
    name: "Moon Shield",
    cost: 2,
    target: "Your hero",
    protection: 10,
    get description() {
      return `Absorb the next ${this.protection} damage dealt to your hero.`;
    },
  },
  {
    key: "resurrection",
    summary: ["Revive a random", "ally at full HP"],
    name: "Requiem",
    cost: 4,
    target: "Your graveyard",
    description:
      "Revive a random fallen monster at full health. Its entry effect triggers.",
  },
  {
    key: "trap",
    summary: ["Cancel the next", "monster strike"],
    name: "Briar Trap",
    cost: 2,
    target: "Your hero",
    description:
      "Cancel the next monster strike against your hero, including its attack effects.",
  },
  {
    key: "conjure",
    summary: ["Summon a random", "monster from deck"],
    name: "Night Summons",
    cost: 4,
    target: "Your deck",
    description:
      "Summon a random monster from your deck. Its entry effect triggers.",
  },
  {
    key: "surge",
    get summary() {
      return [`Gain ${this.energy} energy`, "immediately"];
    },
    name: "Storm Surge",
    cost: 1,
    target: "Your energy",
    energy: 4,
    get description() {
      return `Gain ${this.energy} energy immediately. Keep any unspent energy.`;
    },
  },
  {
    key: "heal",
    get summary() {
      return ["Restore up to", `${this.healing} health`];
    },
    name: "Rose Balm",
    cost: 2,
    target: "Your hero",
    healing: 12,
    get description() {
      return `Restore up to ${this.healing} health to your hero.`;
    },
  },
  {
    key: "hourglass",
    summary: ["Ready an ally", "to strike again"],
    name: "Borrowed Time",
    cost: 2,
    target: "Spent ally",
    description:
      "Ready a monster that already attacked this turn. It may attack again.",
  },
  {
    key: "frost",
    summary: ["Freeze target", "for one turn"],
    name: "Winter Rose",
    cost: 2,
    target: "Enemy monster",
    description: "Freeze a monster. It cannot act on its next turn.",
  },
];

export const spellCards = definitions.map((card) => ({
  ...card,
  type: "spell",
  image: assets.spellCard(card.key),
}));
