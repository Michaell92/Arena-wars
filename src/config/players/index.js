import { heroSpells } from "../heroActions.js";
import { assets } from "../assets.js";
import { elClankero } from "./elClankero.js";
import { razorBelle } from "./razorBelle.js";
import { mossMarshal } from "./mossMarshal.js";
import { scarletMasque } from "./scarletMasque.js";

// Everyone here can be chosen as a hero or met as an opponent.
export const players = [
  {
    ...elClankero,
    key: "elClankero",
    power: heroSpells.elClankero,
    portrait: assets.portraits.elClankero,
    title: "The Tactician",
    specialty:
      "Resource efficiency, calculated sacrifices and devastating combinations.",
  },
  {
    ...razorBelle,
    key: "razorBelle",
    power: heroSpells.razorBelle,
    portrait: assets.portraits.razorBelle,
    title: "The Duelist",
    specialty: "Fast deployments and relentless attacks on your hero.",
  },
  {
    ...mossMarshal,
    key: "mossMarshal",
    power: heroSpells.mossMarshal,
    portrait: assets.portraits.mossMarshal,
    title: "The Warden",
    specialty: "Protecting allies and eliminating dangerous monsters.",
  },
  {
    ...scarletMasque,
    key: "scarletMasque",
    power: heroSpells.scarletMasque,
    portrait: assets.portraits.scarletMasque,
    title: "The Firebrand",
    specialty: "Burning down enemies with the strongest opening strike.",
  },
];

export const defaultHero = "scarletMasque";
