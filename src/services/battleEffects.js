import { animate } from "motion/mini";
import { assets } from "../config/assets.js";

const GLIDE = [0.22, 1, 0.36, 1];
const FALL = [0.6, 0, 0.9, 0.4];
let copies = 0;

// Preserve the frame and current stats even after a card leaves the board.
function copyFace(face) {
  const copy = face.cloneNode(true);
  copy.removeAttribute("data-piece");
  if (copy.classList.contains("card-back")) return copy;
  const mask = copy.querySelector("clipPath");
  mask.id += "-copy" + ++copies;
  copy
    .querySelector("[clip-path]")
    .setAttribute("clip-path", `url(#${mask.id})`);
  return copy;
}

// Transient elements live outside the interactive layout and only animate
// transform and opacity. Both properties share the same keyframe times.
function effect(stage, at, kind, transforms, duration, delay, options = {}) {
  const node = document.createElement("span");
  node.className = "fx " + kind;
  node.style.left = at.x + "px";
  node.style.top = at.y + "px";
  if (options.text) node.textContent = options.text;
  if (options.sized || options.face) {
    node.style.width = at.width + "px";
    node.style.height = at.height + "px";
  }
  if (options.face) node.appendChild(copyFace(options.face));
  if (options.child) node.appendChild(options.child);
  stage.layer.appendChild(node);
  // Delayed effects stay hidden until their cue, unless they stand in for a
  // card that is still on the board.
  if (delay && !options.present)
    node.animate([{ visibility: "hidden" }, { visibility: "hidden" }], {
      duration: delay * 1000,
    });
  const animation = animate(
    node,
    {
      transform: transforms.map((value) => "translate(-50%, -50%) " + value),
      opacity: options.opacity || [0, 1, 1, 0],
    },
    {
      duration,
      delay,
      ease: options.ease || "easeOut",
      ...(options.times && { times: options.times }),
    }
  );
  return animation.finished.then(() => node.remove());
}

// Move a live element without leaving inline styles behind. Additive frames
// keep its hover and selection transforms intact.
function nudge(element, frames, duration, delay = 0, easing = "ease-out") {
  if (!element?.isConnected) return;
  element.animate(
    frames.map((transform) => ({ transform })),
    { duration: duration * 1000, delay: delay * 1000, easing, composite: "add" }
  );
}

// Keep the real card out of sight while its copy travels.
function conceal(stage, element, seconds) {
  if (!element?.isConnected) return () => {};
  const hidden = element.animate([{ opacity: 0 }, { opacity: 0 }], {
    duration: seconds * 1000,
  });
  const show = () => {
    hidden.cancel();
    stage.concealed.delete(show);
  };
  stage.concealed.add(show);
  return show;
}

// Shake the arena's layers rather than the root, which anchors this overlay.
export function shake(stage, force, delay = 0) {
  const pieces = stage.arena.querySelectorAll(
    ":scope > .scenery, :scope > .battlefield, :scope > .base"
  );
  const frames = [0, 1, -0.8, 0.55, -0.35, 0.18, 0].map(
    (k, i) =>
      `translate(${k * force}px, ${k * force * (i % 2 ? 0.55 : -0.7)}px)`
  );
  for (const piece of pieces) nudge(piece, frames, 0.42, delay, "linear");
}

// Slide neighbors into place when a row grows or shrinks.
export function settle(before, after, moving) {
  for (const [id, piece] of after) {
    const old = before.get(id);
    if (!old || moving.has(id) || old.row !== piece.row) continue;
    const shift = old.x - piece.x;
    if (Math.abs(shift) < 2) continue;
    nudge(
      piece.element,
      [`translateX(${shift}px)`, "translateX(0)"],
      0.44,
      0,
      "cubic-bezier(.22,1,.36,1)"
    );
  }
}

// A summoned ally steps out of the rune circle that called it.
export function emerge(piece, delay) {
  piece.element.animate(
    [
      {
        opacity: 0,
        transform: "translateY(34px) scale(.55)",
        filter: "brightness(4)",
      },
      { opacity: 1, transform: "translateY(-6px) scale(1.04)", offset: 0.7 },
      { opacity: 1, transform: "none", filter: "brightness(1)" },
    ],
    {
      duration: 620,
      delay: delay * 1000,
      easing: "cubic-bezier(.22,1,.36,1)",
      fill: "backwards",
    }
  );
}

const ring = (stage, at, color, scale, duration, delay = 0) =>
  effect(
    stage,
    at,
    "shockwave " + color,
    ["scale(.2)", `scale(${scale})`],
    duration,
    delay,
    { opacity: [0.95, 0], ease: GLIDE }
  );

/* === Attacks === */

// Resolves at the moment of impact. The attacker's return trip goes on.
export function launchAttack(stage, from, to) {
  if (!from || !to) return Promise.resolve();
  const x = to.x - from.x;
  const y = to.y - from.y;
  const distance = Math.hypot(x, y) || 1;
  const ux = x / distance;
  const uy = y / distance;
  const angle = (Math.atan2(y, x) * 180) / Math.PI;

  // Heroes raise a sword of light that dives across the arena.
  if (!from.face) {
    effect(
      stage,
      from,
      "windup",
      ["scale(1.7) rotate(-50deg)", "scale(.85) rotate(30deg)"],
      0.34,
      0
    );
    nudge(from.element, ["scale(1)", "scale(1.09)", "scale(1)"], 0.5);
    return effect(
      stage,
      from,
      "saber",
      [
        `rotate(${angle - 70}deg) scale(.3)`,
        `translate(${-ux * 34}px, ${-uy * 34}px) rotate(${angle}deg) scale(1)`,
        `translate(${x}px, ${y}px) rotate(${angle}deg) scale(1.15)`,
      ],
      0.52,
      0,
      { times: [0, 0.52, 1], opacity: [0, 1, 1], ease: [GLIDE, FALL] }
    );
  }

  // Monsters lift off the board, coil back and slam into their target.
  const reach = Math.max(0, distance - Math.min(to.height, from.height) * 0.42);
  const tilt = Math.max(-14, Math.min(14, (x / distance) * 16));
  const show = conceal(stage, from.element, 1.4);
  const duration = 0.92;
  const contact = 0.5;
  effect(
    stage,
    from,
    "lunge",
    [
      "scale(1)",
      `translate(${-ux * 30}px, ${-uy * 30}px) scale(1.14) rotate(${-tilt}deg)`,
      `translate(${ux * reach}px, ${
        uy * reach
      }px) scale(1.05) rotate(${tilt}deg)`,
      `translate(${ux * reach * 0.8}px, ${
        uy * reach * 0.8
      }px) scale(1.1) rotate(${tilt * 0.3}deg)`,
      "scale(1)",
    ],
    duration,
    0,
    {
      face: from.face,
      times: [0, 0.32, contact, 0.62, 1],
      opacity: [1, 1, 1, 1, 1],
      ease: [GLIDE, FALL, "easeOut", GLIDE],
    }
  ).then(show);
  return new Promise((resolve) =>
    setTimeout(resolve, duration * contact * 1000)
  );
}

function strike(stage, event, source, target) {
  const hero = event.type === "heroHit";
  const power = Math.abs(event.amount || 0);
  const x = target.x - (source?.x ?? target.x);
  const y = target.y - (source?.y ?? target.y + 1);
  const distance = Math.hypot(x, y) || 1;
  const push = Math.min(26, 9 + power * 1.6);
  const heading = Math.atan2(y, x);

  effect(
    stage,
    target,
    hero ? "flash round" : "flash",
    ["scale(1)", "scale(1.05)"],
    0.24,
    0,
    { sized: true, opacity: [0.95, 0] }
  );
  effect(
    stage,
    target,
    "crescent",
    [
      "rotate(-62deg) scale(.4)",
      "rotate(18deg) scale(1.15)",
      "rotate(46deg) scale(1.25)",
    ],
    0.38,
    0,
    { opacity: [1, 1, 0], ease: GLIDE }
  );
  if (hero) {
    effect(
      stage,
      target,
      "crescent",
      ["rotate(130deg) scale(.4)", "rotate(226deg) scale(1.3)"],
      0.36,
      0.07,
      { opacity: [1, 0], ease: GLIDE }
    );
    ring(stage, target, "blood", 2.7, 0.62);
    stage.particles.burst("petal", target, 10 + power * 2);
  }
  stage.particles.burst("spark", target, 14 + power * 2, {
    angle: heading,
    fan: 2.4,
  });
  if (power) stage.particles.burst("blood", target, 6 + power);
  nudge(
    target.element,
    [
      "translate(0, 0)",
      `translate(${(x / distance) * push}px, ${
        (y / distance) * push
      }px) rotate(${x < 0 ? -4 : 4}deg)`,
      `translate(${(-x / distance) * push * 0.3}px, ${
        (-y / distance) * push * 0.3
      }px)`,
      "translate(0, 0)",
    ],
    0.44
  );
  if (hero || power >= 5) shake(stage, Math.min(13, 3 + power * 0.9));
}

/* === Cards in flight === */

function travel(stage, from, to, options = {}) {
  const { delay = 0, flip = false, slam = false } = options;
  const duration = slam ? 0.62 : 0.6;
  const x = from.x - to.x;
  const y = from.y - to.y;
  const size = from.height / to.height;
  const lift = slam ? -46 : -64;
  const node = document.createElement("span");
  node.className = "leaf-card";
  const front = document.createElement("span");
  front.className = "side front";
  front.appendChild(copyFace(to.face));
  node.appendChild(front);
  if (flip) {
    const back = document.createElement("span");
    back.className = "side back";
    const cover = document.createElement("img");
    cover.src = assets.deck;
    cover.alt = "";
    back.appendChild(cover);
    node.appendChild(back);
  }
  const show = conceal(stage, to.element, delay + duration + 0.5);
  const turn = flip ? 180 : 0;
  return effect(
    stage,
    to,
    "flight",
    [
      `perspective(1100px) translate(${x}px, ${y}px) scale(${size}) rotateY(${turn}deg) rotate(-5deg)`,
      `perspective(1100px) translate(${x * 0.42}px, ${
        y * 0.42 + lift
      }px) scale(1.24) rotateY(${turn * 0.42}deg) rotate(${x > 0 ? 6 : -6}deg)`,
      `perspective(1100px) translate(0, ${slam ? -34 : 0}px) scale(${
        slam ? 1.2 : 1.02
      }) rotateY(0deg)`,
      "perspective(1100px) translate(0, 0) scale(1) rotateY(0deg)",
    ],
    duration,
    delay,
    {
      child: node,
      sized: true,
      times: slam ? [0, 0.4, 0.74, 1] : [0, 0.45, 0.86, 1],
      opacity: [1, 1, 1, 1],
      ease: ["easeOut", "easeOut", slam ? FALL : "easeOut"],
    }
  ).then(show);
}

function deploy(stage, source, target, delay, side) {
  const landed = delay + 0.6;
  const feet = { x: target.x, y: target.y + target.height * 0.42 };
  stage.particles.burst("dust", feet, 20, { delay: landed, spread: 60 });
  stage.particles.burst("gold", target, 14, { delay: landed, spread: 70 });
  effect(stage, target, "landing", ["scale(1)", "scale(1.28)"], 0.5, landed, {
    sized: true,
    opacity: [0.9, 0],
    ease: GLIDE,
  });
  shake(stage, 4, landed);
  return travel(stage, source, target, {
    delay,
    slam: true,
    flip: side === "ai",
  });
}

const shards = [
  ["0 0, 52% 0, 44% 27%, 0 34%", -58, -46, -34],
  ["52% 0, 100% 0, 100% 30%, 44% 27%", 62, -52, 30],
  ["0 34%, 44% 27%, 56% 55%, 0 66%", -74, 14, -18],
  ["44% 27%, 100% 30%, 100% 62%, 56% 55%", 78, 8, 26],
  ["0 66%, 56% 55%, 42% 100%, 0 100%", -52, 66, -42],
  ["56% 55%, 100% 62%, 100% 100%, 42% 100%", 56, 72, 38],
];

function shatter(stage, at, delay) {
  if (!at.face) return;
  const color = at.enemy ? "blood" : "soul";
  stage.particles.burst("ash", at, 26, { delay });
  stage.particles.burst("petal", at, 16, { delay: delay + 0.05, spread: 50 });
  stage.particles.burst(color, at, 14, { delay });
  effect(stage, at, "flash", ["scale(1)", "scale(1.1)"], 0.3, delay, {
    sized: true,
    opacity: [0.9, 0],
  });
  return Promise.all(
    shards.map(([shape, x, y, angle]) => {
      const piece = document.createElement("span");
      piece.className = "shard";
      piece.style.clipPath = `polygon(${shape})`;
      piece.appendChild(copyFace(at.face));
      return effect(
        stage,
        at,
        "fragment",
        [
          "scale(1)",
          `translate(${x * 0.12}px, ${y * 0.12}px) rotate(${angle * 0.1}deg)`,
          `translate(${x}px, ${y + 58}px) rotate(${angle}deg) scale(.74)`,
        ],
        0.92,
        delay,
        {
          child: piece,
          sized: true,
          present: true,
          times: [0, 0.2, 1],
          opacity: [1, 1, 0],
          ease: ["easeOut", "easeIn"],
        }
      );
    })
  );
}

/* === Spells === */

// Title, particle, how many, and the symbol inside the rune circle.
const spellbook = {
  wildfire: ["Wildfire", "ember", 46, "burst"],
  overcharge: ["Overcharge", "volt", 34, "bolt"],
  bloodbite: ["Blood Bite", "blood", 36, "fangs"],
  briars: ["Emerald Briars", "leaf", 34, "thorns"],
  fireball: ["Fireball", "ember", 44, "burst"],
  poison: ["Poison", "venom", 34, "eye"],
  poisonTick: ["Venom", "venom", 18, null],
  shield: ["Moon Shield", "gold", 18, "moon"],
  trap: ["Briar Trap", "leaf", 20, "thorns"],
  snare: ["Trapped", "leaf", 26, "thorns"],
  resurrection: ["Requiem", "soul", 38, "cross"],
  conjure: ["Night Summons", "violet", 34, "eye"],
  surge: ["Storm Surge", "volt", 32, "bolt"],
  heal: ["Rose Balm", "petal", 26, "cross"],
  hourglass: ["Borrowed Time", "gold", 26, "hourglass"],
  frost: ["Winter Rose", "frost", 38, "flake"],
  firebolt: ["Firebolt", "ember", 26, null],
  hunt: ["Night Hunt", "violet", 24, "fangs"],
  ward: ["Ward", "gold", 18, "moon"],
  summon: ["Summon", "violet", 24, "eye"],
  revive: ["Revive", "soul", 26, "cross"],
  sacrifice: ["Sacrifice", "soul", 28, null],
  doubleAttack: ["Second strike", "spark", 22, "burst"],
  veil: ["Veil of Sorrow", "petal", 24, "moon"],
  drain: ["Life drain", "blood", 14, null],
  harvest: ["Harvest", "soul", 22, "fangs"],
  fortify: ["Fortify", "gold", 20, "moon"],
};

const symbols = {
  burst: "M0-34 7-9 32-10 12 5 20 30 0 15-20 30-12 5-32-10-7-9Z",
  bolt: "M8-36-18 6-3 6-10 36 20-10 4-10Z",
  fangs: "M-28-20Q0-34 28-20L18 26 8-10Q0-14-8-10L-18 26Z",
  thorns: "M0-34Q26-4 0 34Q-26-4 0-34M-30-12Q0-2 30-12M-26 16Q0 6 26 16",
  eye: "M-34 0Q0-30 34 0Q0 30-34 0M0-11A11 11 0 1 0 .1-11",
  moon: "M10-32A33 33 0 1 0 30 14A26 26 0 1 1 10-32Z",
  cross: "M0-34V34M-20-12H20M-9-34H9M-9 34H9",
  hourglass: "M-20-32H20L-20 32H20Z",
  flake: "M0-34V34M-29-17 29 17M29-17-29 17M-8-28 0-20 8-28M-8 28 0 20 8 28",
};

const svg = (name, attributes) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const key in attributes) node.setAttribute(key, attributes[key]);
  return node;
};

// Two counter-rotating rings of runes around the spell's symbol.
function rune(symbol) {
  const root = svg("svg", { viewBox: "-100 -100 200 200" });
  const outer = svg("g", { class: "outer" });
  const inner = svg("g", { class: "inner" });
  outer.append(
    svg("circle", { r: 94 }),
    svg("circle", { r: 78 }),
    svg("circle", { r: 86, class: "marks" })
  );
  inner.append(
    svg("path", { d: "M0-76 66 38H-66ZM0 76 66-38H-66Z" }),
    svg("circle", { r: 48 })
  );
  root.append(outer, inner, svg("path", { d: symbols[symbol], class: "sign" }));
  return root;
}

function sigil(stage, at, event, delay, scale = 1) {
  const symbol = spellbook[event.spell][3];
  if (!symbol) return;
  effect(
    stage,
    at,
    "sigil " + event.spell,
    [
      `scale(${0.25 * scale}) rotate(-40deg)`,
      `scale(${scale}) rotate(0deg)`,
      `scale(${1.05 * scale}) rotate(8deg)`,
      `scale(${1.3 * scale}) rotate(16deg)`,
    ],
    0.95,
    delay,
    { child: rune(symbol), times: [0, 0.32, 0.7, 1], ease: GLIDE }
  );
}

const projectiles = {
  wildfire: ["ember", 34],
  fireball: ["ember", 30],
  firebolt: ["ember", 18],
  poison: ["venom", 20],
  briars: ["leaf", 16],
  bloodbite: ["blood", 14],
  frost: ["frost", 18],
};

// Announce the card before applying damage, including when the AI casts it.
export async function launchSpell(stage, event, from, to) {
  const flies = projectiles[event.spell];
  if (event.heroSpell && from && to) {
    sigil(stage, from, event, 0, 0.8);
    nudge(from.element, ["scale(1)", "scale(1.1)", "scale(1)"], 0.55);
  } else {
    if (!from?.face) return;
    const lift = from.y < stage.layer.clientHeight / 2 ? 64 : -64;
    const raised = { ...from, y: from.y + lift };
    stage.particles.burst(spellbook[event.spell][1], raised, 16, {
      delay: 0.3,
    });
    // The card is spent, so it never settles back into the hand.
    conceal(stage, from.element, 1.6);
    await effect(
      stage,
      from,
      "casting " + event.spell,
      [
        "scale(1)",
        `translateY(${lift}px) scale(1.3)`,
        `translateY(${lift}px) scale(1.34)`,
        `translateY(${lift * 1.3}px) scale(.7)`,
      ],
      0.58,
      0,
      {
        face: from.face,
        times: [0, 0.45, 0.72, 1],
        opacity: [1, 1, 1, 0],
        ease: [GLIDE, "linear", "easeIn"],
      }
    );
    from = raised;
  }
  if (!to) return;
  const flight = 0.46;
  // The coil needs a moment longer to charge than other hero spells.
  const charge = event.spell === "overcharge" ? 0.5 : 0.22;
  const delay = event.heroSpell ? charge : 0;
  if (event.spell === "overcharge") {
    stage.particles.burst("volt", from, 14, { delay });
    stage.particles.lightning(from, to, 0.62, { delay: delay + 0.12 });
    return wait(delay + 0.18);
  }
  if (!flies) return;
  stage.particles.comet(flies[0], from, to, flight, { delay, size: flies[1] });
  return wait(delay + flight);
}

const wait = (seconds) =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));

function spell(stage, event, from, to, delay) {
  const [name, particle, count] = spellbook[event.spell];
  const { particles } = stage;
  const damage = event.amount < 0;
  const center = event.spell === "sacrifice" ? from : to;
  let arrival = delay;

  if (event.spell === "sacrifice") {
    shatter(stage, from, delay);
    particles.comet("soul", from, to, 0.6, { delay: delay + 0.2, size: 18 });
  }
  if (event.spell === "firebolt") {
    arrival += 0.42;
    particles.comet("ember", from, to, 0.42, { delay, size: 18 });
  }
  if (event.spell === "drain") {
    for (const [i, arc] of [0.24, -0.2, 0.06].entries())
      particles.comet("blood", from, to, 0.62, {
        delay: delay + i * 0.09,
        size: 11,
        arc,
        density: 0.6,
      });
  }
  if (event.spell === "surge")
    particles.lightning({ x: to.x + 60, y: 0 }, to, 0.5, {
      delay,
      color: "#ffd76a",
    });

  sigil(stage, center, event, arrival);
  particles.burst(particle, center, count, { delay: arrival + 0.04 });
  if (damage) {
    ring(stage, to, event.spell, 2.6, 0.6, arrival);
    particles.burst("spark", to, 16, { delay: arrival });
    shake(stage, Math.min(12, 3 - event.amount * 0.9), arrival);
    nudge(
      to.element,
      ["scale(1)", "scale(.93) rotate(-2deg)", "scale(1)"],
      0.4,
      arrival
    );
  }
  return effect(
    stage,
    center,
    "incantation",
    [
      "translateY(12px)",
      "translateY(0)",
      "translateY(-5px)",
      "translateY(-18px)",
    ],
    1.15,
    arrival,
    { text: name, times: [0, 0.18, 0.72, 1] }
  );
}

/* === One event === */

export function playEffect(stage, event, source, target, delay, side) {
  let animation;
  switch (event.type) {
    case "sell":
      if (source) {
        stage.particles.burst("gold", source, 14);
        for (const arc of [0.12, -0.14, 0.26])
          stage.particles.comet("gold", source, target, 0.5, {
            size: 10,
            arc,
            density: 0.6,
          });
      }
      break;
    case "deploy":
      if (source && target.face)
        return deploy(stage, source, target, delay, side);
      break;
    case "draw":
      if (source && target.face)
        return travel(stage, source, target, { delay, flip: side === "user" });
      break;
    case "attack":
    case "heroHit":
      strike(stage, event, source, target);
      if (event.energy && source) {
        stage.particles.comet("gold", target, source, 0.5, { size: 12 });
        float(stage, source, `+${event.energy} ⚡`, "gain", 0.42);
      }
      break;
    case "death":
      animation = shatter(stage, target, delay + 0.12);
      break;
    case "spell":
      animation = spell(stage, event, source, target, delay);
      break;
  }
  if (!event.amount) return animation;
  const gain = event.amount > 0;
  const energy =
    ["sell", "energy"].includes(event.type) ||
    ["sacrifice", "surge"].includes(event.spell);
  const label =
    (gain ? "+" : "−") + Math.abs(event.amount) + (energy ? " energy" : "");
  const late = { spell: 0.3, sell: 0.42 }[event.type] || 0.02;
  const heavy = event.amount <= -7 ? " heavy" : "";
  return float(
    stage,
    target,
    label,
    (gain ? "gain" : "") + heavy,
    delay + late
  );
}

function float(stage, at, text, kind, delay) {
  const drift = (Math.random() - 0.5) * 26;
  return effect(
    stage,
    at,
    "number " + kind,
    [
      "scale(.3)",
      `translate(${drift * 0.3}px, -16px) scale(1.42)`,
      `translate(${drift * 0.5}px, -22px) scale(1)`,
      `translate(${drift}px, -76px) scale(.86)`,
    ],
    1.1,
    delay,
    {
      text,
      times: [0, 0.14, 0.3, 1],
      opacity: [0, 1, 1, 0],
      ease: [GLIDE, "easeOut", "easeIn"],
    }
  );
}

// The last blow breaks over the fallen hero before the result appears.
export function finale(stage, winner, fallen) {
  if (fallen) {
    ring(stage, fallen, "blood", 5, 1.1, 0.1);
    ring(stage, fallen, "blood", 3.2, 0.9, 0.28);
    stage.particles.burst("petal", fallen, 60, { delay: 0.1, power: 2 });
    stage.particles.burst("ember", fallen, 40, { delay: 0.1, power: 1.8 });
    shake(stage, 16, 0.08);
  }
  stage.particles.shower(winner === "ai" ? "ash" : "petal", 5);
}
