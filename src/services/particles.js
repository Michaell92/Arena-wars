// A single canvas carries every spark, petal and projectile. The frame loop
// only runs while something is alive.
const TAU = Math.PI * 2;
const MAX_PARTICLES = 700;

// speed and size are ranges in pixels, life in seconds. `rise` is vertical
// acceleration, `drag` the velocity kept each second, `spread` the start radius.
const presets = {
  spark: {
    colors: ["#fff6d8", "#ffc45e", "#ff7a30"],
    shape: "streak",
    speed: [160, 520],
    size: [1.2, 2.6],
    life: [0.25, 0.6],
    rise: 520,
    drag: 0.12,
  },
  ember: {
    colors: ["#ffe9a8", "#ff9a2e", "#ff5a1c", "#d92e0f"],
    shape: "glow",
    speed: [30, 230],
    size: [4, 13],
    life: [0.4, 1.1],
    rise: -150,
    drag: 0.18,
    spread: 16,
  },
  petal: {
    colors: ["#a3142f", "#d02a45", "#6d0b20", "#e2566a"],
    shape: "petal",
    speed: [40, 210],
    size: [5, 10],
    life: [0.9, 1.9],
    rise: 95,
    drag: 0.25,
    spread: 24,
  },
  ash: {
    colors: ["#8c8490", "#4b4550", "#c9b7a6"],
    shape: "petal",
    speed: [15, 130],
    size: [2, 6],
    life: [0.7, 1.7],
    rise: -45,
    drag: 0.3,
    spread: 50,
  },
  dust: {
    colors: ["#b79f83", "#6e6a73"],
    shape: "glow",
    speed: [60, 230],
    size: [8, 24],
    life: [0.35, 0.8],
    rise: -20,
    drag: 0.08,
    flat: 0.28,
    alpha: 0.3,
  },
  venom: {
    colors: ["#d9ff8f", "#8fdc34", "#3f8f1b"],
    shape: "glow",
    speed: [15, 110],
    size: [4, 13],
    life: [0.6, 1.4],
    rise: -85,
    drag: 0.3,
    spread: 34,
  },
  frost: {
    colors: ["#ffffff", "#bfeeff", "#74c8ff"],
    shape: "shard",
    speed: [50, 260],
    size: [3, 8],
    life: [0.5, 1.2],
    rise: 60,
    drag: 0.14,
    spread: 12,
  },
  soul: {
    colors: ["#eafffb", "#8ff5e6", "#59b9d8"],
    shape: "glow",
    speed: [15, 100],
    size: [4, 14],
    life: [0.7, 1.6],
    rise: -110,
    drag: 0.35,
    spread: 40,
  },
  gold: {
    colors: ["#fffbe0", "#ffdf8a", "#f0a93c"],
    shape: "glow",
    speed: [30, 200],
    size: [3, 9],
    life: [0.5, 1.2],
    rise: -70,
    drag: 0.2,
    spread: 14,
  },
  violet: {
    colors: ["#f6e2ff", "#c98cff", "#7a3fd1"],
    shape: "glow",
    speed: [30, 210],
    size: [4, 13],
    life: [0.5, 1.2],
    rise: -40,
    drag: 0.2,
    spread: 26,
  },
  blood: {
    colors: ["#ff4460", "#c70f2f", "#7c0719"],
    shape: "streak",
    speed: [80, 380],
    size: [1.8, 4],
    life: [0.3, 0.8],
    rise: 620,
    drag: 0.2,
  },
  leaf: {
    colors: ["#b8ffb0", "#4fc865", "#1f7a3d"],
    shape: "petal",
    speed: [50, 260],
    size: [4, 9],
    life: [0.6, 1.4],
    rise: 70,
    drag: 0.18,
    spread: 14,
  },
  volt: {
    colors: ["#ffffff", "#a9ecff", "#4fb4ff"],
    shape: "streak",
    speed: [180, 560],
    size: [1, 2.4],
    life: [0.15, 0.45],
    rise: 0,
    drag: 0.05,
  },
};

const between = ([low, high]) => low + Math.random() * (high - low);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const sprites = new Map();
function glow(color) {
  if (!sprites.has(color)) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const brush = sprite.getContext("2d");
    const light = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, "#fff");
    light.addColorStop(0.18, color);
    light.addColorStop(1, color + "00");
    brush.fillStyle = light;
    brush.fillRect(0, 0, 64, 64);
    sprites.set(color, sprite);
  }
  return sprites.get(color);
}

export function createParticles(canvas) {
  const brush = canvas.getContext("2d");
  let particles = [];
  let actors = [];
  let frame = 0;
  let last = 0;

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    brush.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function wake() {
    if (frame) return;
    resize();
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }

  function spawn(kind, x, y, options = {}) {
    if (particles.length >= MAX_PARTICLES) return;
    const preset = presets[kind];
    const angle = options.angle ?? Math.random() * TAU;
    const heading = angle + (Math.random() - 0.5) * (options.fan ?? 0);
    const speed = between(preset.speed) * (options.power || 1);
    const spread = Math.random() * (options.spread ?? (preset.spread || 0));
    const place = Math.random() * TAU;
    particles.push({
      preset,
      color: pick(preset.colors),
      x: x + Math.cos(place) * spread,
      y: y + Math.sin(place) * spread,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed * (preset.flat || 1),
      size: between(preset.size) * (options.scale || 1),
      life: between(preset.life),
      age: 0,
      turn: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 9,
    });
  }

  function paint(particle) {
    const { preset, color, x, y, vx, vy, size, turn } = particle;
    const age = particle.age / particle.life;
    const fade = Math.min(1, age * 12) * (1 - age ** 2);
    brush.globalAlpha = fade * (preset.alpha || 1);
    if (preset.shape === "glow") {
      const radius = size * (1 - age * 0.55) * 2;
      brush.globalCompositeOperation = "lighter";
      brush.drawImage(
        glow(color),
        x - radius,
        y - radius,
        radius * 2,
        radius * 2
      );
      return;
    }
    if (preset.shape === "streak") {
      brush.globalCompositeOperation = "lighter";
      brush.strokeStyle = color;
      brush.lineWidth = size * (1 - age * 0.6);
      brush.lineCap = "round";
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x - vx * 0.045, y - vy * 0.045);
      brush.stroke();
      return;
    }
    // Petals flutter by narrowing as they turn. Frost shards stay rigid.
    brush.globalCompositeOperation = "source-over";
    brush.save();
    brush.translate(x, y);
    brush.rotate(turn);
    brush.fillStyle = color;
    brush.beginPath();
    if (preset.shape === "petal") {
      brush.scale(1, 0.25 + Math.abs(Math.cos(turn * 1.7)) * 0.75);
      brush.moveTo(-size, 0);
      brush.quadraticCurveTo(-size * 0.2, -size, size, 0);
      brush.quadraticCurveTo(-size * 0.2, size, -size, 0);
    } else {
      brush.moveTo(0, -size * 1.6);
      brush.lineTo(size * 0.5, 0);
      brush.lineTo(0, size * 1.6);
      brush.lineTo(-size * 0.5, 0);
    }
    brush.fill();
    brush.restore();
  }

  function draw(now) {
    const delta = Math.min(0.04, (now - last) / 1000);
    last = now;
    brush.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    actors = actors.filter((actor) => {
      actor.wait -= delta;
      return actor.wait > 0 || actor.step(delta);
    });
    particles = particles.filter((particle) => {
      particle.age += delta;
      if (particle.age >= particle.life) return false;
      const { rise, drag } = particle.preset;
      const slow = drag ** delta;
      particle.vx *= slow;
      particle.vy = particle.vy * slow + rise * delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.turn += particle.spin * delta;
      paint(particle);
      return true;
    });
    brush.globalAlpha = 1;
    brush.globalCompositeOperation = "source-over";
    if (particles.length || actors.length) frame = requestAnimationFrame(draw);
    else frame = 0;
  }

  function act(delay, step) {
    actors.push({ wait: delay, step });
    wake();
  }

  function burst(kind, at, count, options = {}) {
    act(options.delay || 0, () => {
      for (let i = 0; i < count; i++) spawn(kind, at.x, at.y, options);
      return false;
    });
  }

  // A curved projectile that accelerates into the target and sheds particles.
  function comet(kind, from, to, duration, options = {}) {
    const { delay = 0, size = 26, arc = 0.16, density = 1 } = options;
    const color = presets[kind].colors[1];
    const middle = {
      x: (from.x + to.x) / 2 - (to.y - from.y) * arc,
      y: (from.y + to.y) / 2 + (to.x - from.x) * arc,
    };
    let time = 0;
    let owed = 0;
    act(delay, (delta) => {
      time += delta;
      const linear = Math.min(1, time / duration);
      const t = linear ** 1.7;
      const back = 1 - t;
      const along = (axis) =>
        back * back * from[axis] +
        2 * back * t * middle[axis] +
        t * t * to[axis];
      const x = along("x");
      const y = along("y");
      owed += delta * 110 * density;
      for (; owed >= 1; owed--)
        spawn(kind, x, y, { power: 0.28, spread: size * 0.3 });
      brush.globalCompositeOperation = "lighter";
      brush.globalAlpha = 1;
      const radius = size * (1 + Math.sin(time * 46) * 0.09);
      const halo = radius * 2.1;
      brush.drawImage(glow(color), x - halo, y - halo, halo * 2, halo * 2);
      brush.drawImage(
        glow("#ffffff"),
        x - radius * 0.7,
        y - radius * 0.7,
        radius * 1.4,
        radius * 1.4
      );
      return linear < 1;
    });
  }

  // Forked lightning redraws its jagged path every few frames.
  function lightning(from, to, duration, options = {}) {
    const { delay = 0, color = "#7fd4ff" } = options;
    const segments = 13;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    let time = 0;
    let redraw = 0;
    let bolts = [];
    const normal = {
      x: -(to.y - from.y) / (length || 1),
      y: (to.x - from.x) / (length || 1),
    };
    const jag = () =>
      Array.from({ length: segments + 1 }, (_, i) => {
        const t = i / segments;
        const sway =
          (Math.random() - 0.5) * length * 0.13 * Math.sin(t * Math.PI);
        return [
          from.x + (to.x - from.x) * t + normal.x * sway,
          from.y + (to.y - from.y) * t + normal.y * sway,
        ];
      });
    act(delay, (delta) => {
      time += delta;
      redraw -= delta;
      if (redraw <= 0) {
        bolts = [jag(), jag()];
        redraw = 0.045;
      }
      const fade = Math.max(0, 1 - time / duration);
      brush.globalCompositeOperation = "lighter";
      brush.lineJoin = "round";
      bolts.forEach((bolt, i) => {
        for (const [width, stroke, alpha] of [
          [11, color, 0.22],
          [4, color, 0.6],
          [1.5, "#ffffff", 1],
        ]) {
          brush.globalAlpha = fade * alpha * (i ? 0.45 : 1);
          brush.strokeStyle = stroke;
          brush.lineWidth = width;
          brush.beginPath();
          bolt.forEach(([x, y], j) =>
            j ? brush.lineTo(x, y) : brush.moveTo(x, y)
          );
          brush.stroke();
        }
      });
      return time < duration;
    });
  }

  // Petals or ash falling across the whole arena after the final blow.
  function shower(kind, duration) {
    let time = 0;
    let owed = 0;
    act(0, (delta) => {
      time += delta;
      owed += delta * 42;
      for (; owed >= 1; owed--)
        spawn(kind, Math.random() * canvas.clientWidth, -12, {
          angle: Math.PI / 2,
          fan: 1.2,
          power: 1.6,
          scale: 1.3,
        });
      return time < duration;
    });
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    particles = [];
    actors = [];
    brush.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  }

  return { burst, comet, lightning, shower, clear };
}
