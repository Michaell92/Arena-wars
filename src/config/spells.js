export const spells = {
  doubleAttack: {
    get summary() {
      return [`${this.chance * 100}% chance to`, "strike twice"];
    },
    title: "Second Strike",
    chance: 0.5,
    get description() {
      return `${this.chance * 100}% chance of a second attack each turn.`;
    },
  },
  revive: {
    summary: ["Revive a random", "fallen ally"],
    title: "Requiem",
    description: "On entry, revive a random ally at full health.",
  },
  hunt: {
    get summary() {
      return [`+${this.attack} attack per`, "monster in play"];
    },
    title: "Night Hunt",
    attack: 1,
    get description() {
      return `+${this.attack} attack per monster on either side, including self.`;
    },
  },
  firebolt: {
    get summary() {
      return [`Deal ${this.damage} damage to`, "the enemy hero"];
    },
    title: "Firebolt",
    damage: 3,
    get description() {
      return `On entry, deal ${this.damage} damage to the enemy hero.`;
    },
  },
  veil: {
    get summary() {
      return [`Hero takes −${this.protection}`, `Death heals ${this.healing}`];
    },
    title: "Veil of Sorrow",
    protection: 1,
    healing: 3,
    get description() {
      return `Your hero takes ${this.protection} less damage from all sources.`;
    },
    get onDeath() {
      return {
        title: "Eternal Devotion",
        description: `When Lady Lenore dies, restore ${this.healing} Health to your hero.`,
      };
    },
  },
  ward: {
    get summary() {
      return ["Other allies get", `+${this.defense} defense`];
    },
    title: "Mirror Ward",
    defense: 3,
    get description() {
      return `Other allies gain ${this.defense} defense while this lives.`;
    },
  },
  harvest: {
    get summary() {
      return [`+${this.attack} attack per`, "monster slain"];
    },
    title: "Soul Harvest",
    attack: 1,
    get description() {
      return `Gain ${this.attack} attack for each monster slain.`;
    },
  },
  summon: {
    summary: ["Summon a random", "ally from deck"],
    title: "Dream Call",
    description: "On entry, summon a random monster from your deck.",
  },
  fortify: {
    get summary() {
      return [`+${this.defense} defense`, `below ${this.threshold} HP`];
    },
    title: "Last Stand",
    threshold: 7,
    defense: 10,
    get description() {
      return `+${this.defense} defense while below ${this.threshold} health.`;
    },
  },
  sacrifice: {
    get summary() {
      return ["Sacrifice for", `+${this.energy} energy`];
    },
    title: "Blood Offering",
    energy: 2,
    get description() {
      return `Instead of attacking, sacrifice this for ${this.energy} energy.`;
    },
  },
  drain: {
    get summary() {
      return ["Heal hero up to", `${this.healing} HP per hit`];
    },
    title: "Life Drain",
    healing: 2,
    get description() {
      return `Heal your hero for up to ${this.healing} HP per attack.`;
    },
  },
};
