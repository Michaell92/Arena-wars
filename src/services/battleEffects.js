import { animate } from "motion/mini";

// Preserve the frame and current stats even after a card leaves the board.
function copyFace(face, kind) {
  const copy = face.cloneNode(true);
  copy.removeAttribute("data-piece");
  if (copy.classList.contains("card-back")) return copy;
  const mask = copy.querySelector("clipPath");
  mask.id += "-" + kind.replaceAll(" ", "-");
  copy
    .querySelector("[clip-path]")
    .setAttribute("clip-path", `url(#${mask.id})`);
  return copy;
}

// Motion's native Web Animations path only animates transforms and opacity.
// Every transient element lives outside the interactive card layout.
function effect(layer, at, kind, transforms, duration, delay, options = {}) {
  const node = document.createElement("span");
  node.className = "fx " + kind;
  node.textContent = options.text || "";
  node.style.left = at.x + "px";
  node.style.top = at.y + "px";
  if (options.face) {
    node.appendChild(copyFace(options.face, kind));
    node.style.width = at.width + "px";
    node.style.height = at.height + "px";
  }
  layer.appendChild(node);
  const animation = animate(
    node,
    {
      transform: transforms.map((value) => "translate(-50%, -50%) " + value),
      opacity: options.opacity || [0, 1, 1, 0],
    },
    { duration, delay, ease: "easeOut" }
  );
  return animation.finished.then(() => node.remove());
}

function travel(layer, from, to, kind, delay, face) {
  const x = from.x - to.x;
  const y = from.y - to.y;
  const angle = (Math.atan2(-y, -x) * 180) / Math.PI;
  const tilt = face ? -12 : angle;
  return effect(
    layer,
    to,
    kind,
    [
      `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(.65)`,
      `translate(${x / 2}px, ${y / 2 - 24}px) rotate(${tilt}deg)`,
      `rotate(${face ? 0 : angle}deg) scale(1.1)`,
    ],
    face ? 0.56 : 0.38,
    delay,
    { face, opacity: [1, 1, 0.9, 0] }
  );
}

// Wind up at the attacker's location, then carry the strike across the board.
export function launchAttack(layer, from, to) {
  if (!from || !to) return;
  effect(layer, from, "windup", ["scale(1.3)", "scale(.7)"], 0.32, 0);
  return travel(layer, from, to, "blade", 0.18);
}

function strike(layer, to, hero) {
  effect(
    layer,
    to,
    "slash",
    [
      "rotate(-48deg) scaleX(.1)",
      "rotate(-48deg) scaleX(1.2)",
      "rotate(-48deg) scaleX(.75)",
    ],
    0.42,
    0
  );
  if (hero) {
    effect(layer, to, "shockwave", ["scale(.35)", "scale(2.5)"], 0.68, 0);
    effect(
      layer,
      to,
      "slash",
      ["rotate(48deg) scaleX(0)", "rotate(48deg) scaleX(1.1)"],
      0.36,
      0.07
    );
  }
}

// Announce the card before applying damage, including when the AI casts it.
export async function launchSpell(layer, event, from, to) {
  if (event.heroSpell && from && to) {
    effect(
      layer,
      from,
      "magic " + event.spell,
      ["scale(.2)", "scale(1)"],
      0.38,
      0
    );
    return travel(layer, from, to, "orb " + event.spell, 0.16);
  }
  if (!from?.face) return;
  const lift = from.y < layer.clientHeight / 2 ? 42 : -42;
  await effect(
    layer,
    from,
    "casting " + event.spell,
    [
      "scale(1)",
      `translateY(${lift}px) scale(1.28)`,
      `translateY(${lift}px) scale(.6)`,
    ],
    0.36,
    0,
    { face: from.face, opacity: [1, 1, 0] }
  );
  if (to && ["fireball", "poison"].includes(event.spell)) {
    await travel(layer, from, to, "orb " + event.spell, 0);
  }
}

const spellAnimations = {
  wildfire: [
    "Wildfire",
    "scale(.3) rotate(-90deg)",
    "scale(1.9) rotate(40deg)",
  ],
  overcharge: [
    "Overcharge",
    "rotate(0deg) scale(.6)",
    "rotate(135deg) scale(1.6)",
  ],
  bloodbite: [
    "Blood Bite",
    "scaleY(1.8) translateY(-30px)",
    "scaleY(.5) translateY(12px)",
  ],
  briars: [
    "Emerald Briars",
    "rotate(-180deg) scale(1.7)",
    "rotate(0deg) scale(.6)",
  ],
  fireball: ["Fireball", "scale(.15)", "scale(1.85) rotate(90deg)"],
  poison: [
    "Poison",
    "translateY(24px) scale(.6)",
    "translateY(-42px) scale(1.25)",
  ],
  poisonTick: ["Venom", "scale(1.25)", "scale(.45)"],
  shield: ["Moon Shield", "scaleX(.1) scaleY(.8)", "scale(1.28)"],
  trap: ["Briar Trap", "rotate(-80deg) scale(.4)", "rotate(0deg) scale(1.3)"],
  snare: ["Trapped", "scale(1.7)", "scale(.6) rotate(60deg)"],
  resurrection: [
    "Requiem",
    "translateY(65px) scaleY(.2)",
    "translateY(-45px) scaleY(1.75)",
  ],
  conjure: [
    "Night Summons",
    "scaleY(.25) rotate(-120deg)",
    "scale(1.5) rotate(150deg)",
  ],
  surge: [
    "Storm Surge",
    "translateY(-95px) scale(.65)",
    "translateY(5px) scale(1.2)",
  ],
  heal: ["Rose Balm", "scale(.2) rotate(-50deg)", "scale(1.45) rotate(25deg)"],
  hourglass: [
    "Borrowed Time",
    "rotate(225deg) scale(1.5)",
    "rotate(-90deg) scale(.8)",
  ],
  frost: [
    "Winter Rose",
    "scale(.15) rotate(45deg)",
    "scale(1.6) rotate(-15deg)",
  ],
  firebolt: ["Firebolt", "scale(.2)", "scale(1.5) rotate(60deg)"],
  hunt: ["Night hunt", "scale(1.6) rotate(90deg)", "scale(.8) rotate(0deg)"],
  ward: ["Ward", "scaleX(.1) scaleY(.8)", "scaleX(1.25) scaleY(1.35)"],
  summon: ["Summon", "rotate(0deg) scale(.15)", "rotate(180deg) scale(1.6)"],
  revive: [
    "Revive",
    "translateY(58px) scale(.65)",
    "translateY(-48px) scale(1.3)",
  ],
  sacrifice: [
    "Sacrifice",
    "scale(1.7) rotate(0deg)",
    "scale(.1) rotate(-180deg)",
  ],
  doubleAttack: [
    "Strike again",
    "translateX(-48px) skew(-25deg)",
    "translateX(48px) skew(-25deg)",
  ],
  veil: [
    "Eternal Devotion",
    "translateY(28px) scale(.3)",
    "translateY(-20px) scale(1.25)",
  ],
  drain: [
    "Life drain",
    "translateY(12px) scale(.4)",
    "translateY(-24px) scale(1.35)",
  ],
  harvest: ["Harvest", "rotate(-120deg) scale(.7)", "rotate(60deg) scale(1.5)"],
  fortify: [
    "Fortify",
    "translateY(38px) scaleY(.2)",
    "translateY(-5px) scaleY(1.15)",
  ],
};

function spell(layer, event, from, to, delay) {
  const [name, start, end] = spellAnimations[event.spell];
  // Short, bounded bursts. Every mote animates only transform and opacity.
  if (
    [
      "fireball",
      "wildfire",
      "poison",
      "poisonTick",
      "heal",
      "frost",
      "surge",
    ].includes(event.spell)
  ) {
    const falling = event.spell === "frost";
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const x = Math.cos(angle) * 62;
      const y = Math.sin(angle) * 46;
      const drift = ["fireball", "wildfire"].includes(event.spell)
        ? y * 1.8
        : y + (falling ? 70 : -64);
      effect(
        layer,
        to,
        "mote " + event.spell,
        [
          `translate(${x * 0.25}px, ${y * 0.25}px) scale(.4)`,
          `translate(${x}px, ${drift}px) rotate(${i * 75}deg)`,
        ],
        0.68,
        delay + (i % 3) * 0.07
      );
    }
  }
  const center = event.spell === "sacrifice" ? from : to;
  if (event.spell === "sacrifice") dissolve(layer, from, delay);
  if (["firebolt", "drain", "sacrifice"].includes(event.spell)) {
    travel(layer, from, to, "orb " + event.spell, delay);
  }
  effect(
    layer,
    center,
    "magic " + event.spell,
    [start, end],
    0.8,
    delay + 0.22
  );
  return effect(
    layer,
    center,
    "incantation",
    ["translateY(0)", "translateY(32px)"],
    1.08,
    delay,
    { text: name }
  );
}

function dissolve(layer, at, delay) {
  for (const direction of [-1, 1]) {
    effect(
      layer,
      at,
      direction < 0 ? "shard left" : "shard right",
      [
        "scale(1)",
        `translate(${direction * 30}px, 38px) rotate(${
          direction * 28
        }deg) scale(.68)`,
      ],
      0.78,
      delay,
      { face: at.face, opacity: [1, 1, 0] }
    );
  }
}

export function playEffect(layer, event, source, target, delay) {
  let animation;
  switch (event.type) {
    case "sell":
      if (source) travel(layer, source, target, "orb sale", 0);
      break;
    case "deploy":
    case "draw":
      if (source)
        return travel(layer, source, target, "arrival", delay, target.face);
      break;
    case "attack":
    case "heroHit":
      strike(layer, target, event.type === "heroHit");
      if (event.energy && source)
        effect(
          layer,
          source,
          "number gain",
          ["translateY(0)", "translateY(-52px)"],
          0.88,
          0.12,
          { text: `+${event.energy} ⚡` }
        );
      break;
    case "death":
      dissolve(layer, target, delay);
      break;
    case "spell":
      animation = spell(layer, event, source, target, delay);
      break;
  }
  if (event.amount) {
    const gain = event.amount > 0;
    const energy =
      ["sell", "energy"].includes(event.type) ||
      ["sacrifice", "surge"].includes(event.spell);
    const label =
      (gain ? "+" : "−") + Math.abs(event.amount) + (energy ? " energy" : "");
    return effect(
      layer,
      target,
      gain ? "number gain" : "number",
      [
        "scale(.5)",
        "translateY(-14px) scale(1.18)",
        "translateY(-60px) scale(.9)",
      ],
      1.05,
      delay + (event.type === "spell" ? 0.34 : 0.04),
      { text: label, opacity: [0, 1, 1, 1, 0] }
    );
  }
  return animation;
}
