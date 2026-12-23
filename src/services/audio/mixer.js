// The hall impulse is generated, so the reverb needs no extra download.
function hallImpulse(context, seconds = 3.4) {
  const length = Math.floor(context.sampleRate * seconds);
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const age = i / length;
      // Stone swallows high frequencies first, so the tail darkens with age.
      const damping = 0.55 - 0.47 * Math.min(1, age * 2.2);
      smooth += damping * (Math.random() * 2 - 1 - smooth);
      data[i] = smooth * (1 - age) ** 3.2 * Math.min(1, i / 420);
    }
  }
  return impulse;
}

// Effects and music share one hall and one limiter. Music ducks for impacts.
export function createMixer(context) {
  const master = context.createGain();
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -11;
  limiter.knee.value = 9;
  limiter.ratio.value = 9;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.22;
  master.gain.value = 0.9;
  master.connect(limiter).connect(context.destination);

  const hall = context.createConvolver();
  hall.buffer = hallImpulse(context);
  hall.connect(master);

  function createBus(level, wet) {
    const bus = context.createGain();
    const send = context.createGain();
    bus.gain.value = level;
    send.gain.value = wet;
    bus.connect(master);
    bus.connect(send).connect(hall);
    return bus;
  }

  const music = createBus(0, 0.6);
  const ducker = context.createGain();
  ducker.connect(music);
  let effects = createBus(1, 0.26);

  return {
    context,
    music: ducker,
    get effects() {
      return effects;
    },
    fadeMusic(level, seconds) {
      music.gain.cancelScheduledValues(context.currentTime);
      music.gain.setTargetAtTime(level, context.currentTime, seconds / 3);
    },
    duck(depth, delay = 0, hold = 0.25) {
      const at = context.currentTime + delay;
      ducker.gain.setTargetAtTime(1 - depth, at, 0.03);
      ducker.gain.setTargetAtTime(1, at + hold, 0.5);
    },
    // Fade out everything already scheduled and hand new cues a clean bus.
    flush() {
      const old = effects;
      old.gain.setTargetAtTime(0, context.currentTime, 0.04);
      setTimeout(() => old.disconnect(), 400);
      effects = createBus(1, 0.26);
    },
  };
}
