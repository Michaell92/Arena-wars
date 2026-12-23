import { assets } from "../assets.js";
import { elClankero } from "./elClankero.js";
import { razorBelle } from "./razorBelle.js";
import { mossMarshal } from "./mossMarshal.js";

export const players = [
  {
    ...elClankero,
    portrait: assets.portraits.elClankero,
    title: "The Tactician",
    specialty:
      "Resource efficiency, calculated sacrifices and devastating combinations.",
  },
  {
    ...razorBelle,
    portrait: assets.portraits.razorBelle,
    title: "The Duelist",
    specialty: "Fast deployments and relentless attacks on your hero.",
  },
  {
    ...mossMarshal,
    portrait: assets.portraits.mossMarshal,
    title: "The Warden",
    specialty: "Protecting allies and eliminating dangerous monsters.",
  },
];
