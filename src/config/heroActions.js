import { assets } from "./assets.js";

export const sword = {
  name: "Sword Strike",
  icon: assets.action("sword"),
  damage: 3,
  energy: 1,
  get description() {
    return `Strike for ${this.damage} damage and gain ${this.energy} energy.`;
  },
};

export const heroSpells = {
  scarletMasque: {
    key: "wildfire",
    name: "Wildfire",
    cost: 3,
    damage: 7,
    description: "Hurl a blazing fireball at one enemy.",
  },
  elClankero: {
    key: "overcharge",
    name: "Overcharge",
    cost: 3,
    damage: 5,
    refund: 2,
    description: "Recover 2 energy on a killing blow.",
  },
  razorBelle: {
    key: "bloodbite",
    name: "Blood Bite",
    cost: 3,
    damage: 5,
    bonus: 3,
    description: "Deal 3 extra damage to a wounded enemy.",
  },
  mossMarshal: {
    key: "briars",
    name: "Emerald Briars",
    cost: 3,
    damage: 4,
    shield: 3,
    description: "Gain 3 shield after the strike.",
  },
};
