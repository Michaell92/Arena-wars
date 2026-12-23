export const spells = {
  doubleAttack: {
    chance: 0.5,
    get description() {
      return `${this.chance * 100}% chance of a second attack each turn.`;
    },
  },
  revive: {
    description: "On entry, revive a random ally at full health.",
  },
  hunt: {
    attack: 1,
    get description() {
      return `+${this.attack} attack per monster on either side, including self.`;
    },
  },
  firebolt: {
    damage: 3,
    get description() {
      return `On entry, deal ${this.damage} damage to the enemy hero.`;
    },
  },
  ward: {
    defense: 3,
    get description() {
      return `Other allies gain ${this.defense} defense while this lives.`;
    },
  },
  harvest: {
    attack: 1,
    get description() {
      return `Gain ${this.attack} attack for each monster slain.`;
    },
  },
  summon: {
    description: "On entry, summon a random monster from your deck.",
  },
  fortify: {
    threshold: 7,
    defense: 10,
    get description() {
      return `+${this.defense} defense while below ${this.threshold} health.`;
    },
  },
  sacrifice: {
    energy: 2,
    get description() {
      return `Instead of attacking, sacrifice this for ${this.energy} energy.`;
    },
  },
  drain: {
    healing: 2,
    get description() {
      return `Heal your hero for up to ${this.healing} HP per attack.`;
    },
  },
};
