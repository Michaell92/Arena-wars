// Every voice takes { at, note, gain, length, pan } and schedules itself on
// `out`. They run on any BaseAudioContext, including an offline render.
export const frequency = (note) => 440 * 2 ** ((note - 69) / 12);

const noises = new WeakMap();
function noise(context) {
  if (!noises.has(context)) {
    const buffer = context.createBuffer(
      1,
      context.sampleRate * 2,
      context.sampleRate
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(context, buffer);
  }
  const source = context.createBufferSource();
  source.buffer = noises.get(context);
  source.loop = true;
  return source;
}

function envelope(context, out, { at, gain, pan = 0 }, attack, decay) {
  const level = context.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.linearRampToValueAtTime(gain, at + attack);
  level.gain.setTargetAtTime(0.0001, at + attack, decay / 4);
  if (pan && context.createStereoPanner) {
    const panner = context.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    level.connect(panner).connect(out);
  } else level.connect(out);
  return level;
}

// A long tone that swells in and leaves without a click.
function swell(context, out, { at, gain, length, pan }, attack, release) {
  const level = envelope(context, out, { at, gain: 0.0001, pan }, 0.001, 1);
  level.gain.cancelScheduledValues(at);
  level.gain.setValueAtTime(0.0001, at);
  level.gain.linearRampToValueAtTime(gain, at + attack);
  level.gain.setValueAtTime(gain, Math.max(at + attack, at + length - release));
  level.gain.linearRampToValueAtTime(0.0001, at + length + release * 0.4);
  return level;
}

function tone(context, out, type, pitch, at, end, detune = 0) {
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = pitch;
  oscillator.detune.value = detune;
  oscillator.connect(out);
  oscillator.start(at);
  oscillator.stop(end);
  return oscillator;
}

function filter(context, out, type, pitch, q = 0.7) {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = pitch;
  node.Q.value = q;
  node.connect(out);
  return node;
}

// Partials of a cast church bell: hum, prime, minor third, fifth, nominal.
const bellPartials = [
  [0.5, 0.55, 1],
  [1, 0.62, 0.8],
  [1.19, 0.5, 0.62],
  [1.5, 0.22, 0.46],
  [2, 0.42, 0.4],
  [2.52, 0.16, 0.24],
  [3.01, 0.13, 0.18],
  [4.17, 0.08, 0.1],
];

function bell(context, out, play) {
  const length = play.length || 4;
  const pitch = frequency(play.note);
  for (const [ratio, gain, decay] of bellPartials) {
    if (pitch * ratio > 9000) continue;
    const at = { ...play, gain: play.gain * gain };
    const level = envelope(context, out, at, 0.004, length * decay);
    tone(
      context,
      level,
      "sine",
      pitch * ratio,
      play.at,
      play.at + length * decay * 1.6
    );
  }
}

// Detuned voices through vowel formants. "u" sounds distant, "a" sounds near.
const vowels = {
  u: [
    [330, 5, 1],
    [830, 8, 0.22],
    [2400, 10, 0.03],
  ],
  a: [
    [640, 5, 1],
    [1090, 8, 0.5],
    [2500, 10, 0.1],
  ],
};

function choir(context, out, play) {
  const length = play.length || 3;
  const end = play.at + length + 1;
  const attack = Math.min(play.attack || 1.1, length * 0.45);
  const level = swell(context, out, play, attack, Math.min(1.4, length * 0.4));
  const mouth = context.createGain();
  for (const [pitch, q, gain] of vowels[play.vowel || "u"]) {
    const formant = context.createGain();
    formant.gain.value = gain * 2;
    formant.connect(level);
    mouth.connect(filter(context, formant, "bandpass", pitch, q));
  }
  const vibrato = context.createOscillator();
  const depth = context.createGain();
  vibrato.frequency.value = 4.7;
  depth.gain.value = 9;
  vibrato.connect(depth);
  vibrato.start(play.at);
  vibrato.stop(end);
  for (const detune of [-11, 2, 12]) {
    const voice = tone(
      context,
      mouth,
      "sawtooth",
      frequency(play.note),
      play.at,
      end,
      detune
    );
    depth.connect(voice.detune);
  }
}

function strings(context, out, play) {
  const length = play.length || 2;
  const end = play.at + length + 0.8;
  const attack = play.attack || Math.min(0.7, length * 0.3);
  const level = swell(context, out, play, attack, Math.min(1, length * 0.35));
  const body = filter(
    context,
    level,
    "lowpass",
    Math.min(2100, 420 + frequency(play.note) * 2.2)
  );
  for (const detune of [-7, 6])
    tone(context, body, "sawtooth", frequency(play.note), play.at, end, detune);
}

// Flute pipes at 16', 8', 4' and 2 2/3'.
function organ(context, out, play) {
  const length = play.length || 3;
  const level = swell(context, out, play, 0.09, 0.35);
  for (const [ratio, gain] of [
    [0.5, 0.42],
    [1, 0.5],
    [2, 0.24],
    [3, 0.1],
    [4, 0.07],
  ]) {
    const pipe = context.createGain();
    pipe.gain.value = gain;
    pipe.connect(level);
    tone(
      context,
      pipe,
      "sine",
      frequency(play.note) * ratio,
      play.at,
      play.at + length + 0.6
    );
  }
}

function harp(context, out, play) {
  const length = play.length || 1.7;
  const pitch = frequency(play.note);
  const end = play.at + length * 1.4;
  const string = envelope(context, out, play, 0.004, length);
  tone(context, string, "triangle", pitch, play.at, end);
  const pluck = { ...play, gain: play.gain * 0.35 };
  tone(
    context,
    envelope(context, out, pluck, 0.002, length * 0.25),
    "sine",
    pitch * 3,
    play.at,
    end
  );
}

function drum(context, out, play) {
  const pitch = frequency(play.note);
  const length = play.length || 1.1;
  const skin = envelope(context, out, play, 0.004, length);
  const body = tone(context, skin, "sine", pitch, play.at, play.at + length);
  body.frequency.setValueAtTime(pitch * 1.9, play.at);
  body.frequency.exponentialRampToValueAtTime(pitch, play.at + 0.09);
  const mallet = envelope(
    context,
    out,
    { ...play, gain: play.gain * 0.45 },
    0.002,
    0.12
  );
  const beater = noise(context);
  beater.connect(filter(context, mallet, "lowpass", 520));
  beater.start(play.at);
  beater.stop(play.at + 0.3);
}

// Breath, cloth and storm: filtered noise that sweeps between two pitches.
function wind(context, out, play) {
  const length = play.length || 2;
  const [from, to] = play.sweep || [300, 720];
  const level = swell(context, out, play, length * 0.4, length * 0.45);
  const gust = filter(context, level, "bandpass", from, play.q || 1.6);
  gust.frequency.setValueAtTime(from, play.at);
  gust.frequency.exponentialRampToValueAtTime(to, play.at + length * 0.5);
  gust.frequency.exponentialRampToValueAtTime(from, play.at + length);
  const air = noise(context);
  air.connect(gust);
  air.start(play.at, Math.random());
  air.stop(play.at + length * 1.3);
}

// A Tesla coil waking up: a smooth hum climbs as its filter opens, under a
// thin whine. It cuts off just as the arc strikes.
function coil(context, out, play) {
  const length = play.length || 0.65;
  const end = play.at + length;
  const pitch = frequency(play.note);
  const rise = (parameter, from, to) => {
    parameter.setValueAtTime(from, play.at);
    parameter.exponentialRampToValueAtTime(to, end);
  };
  const level = context.createGain();
  rise(level.gain, play.gain * 0.06, play.gain);
  level.gain.setTargetAtTime(0, end, 0.012);
  level.connect(out);
  const core = filter(context, level, "lowpass", 300, 3);
  rise(core.frequency, 260, 3600);
  for (const detune of [-9, 0, 8]) {
    const winding = tone(
      context,
      core,
      "sawtooth",
      pitch,
      play.at,
      end + 0.1,
      detune
    );
    rise(winding.frequency, pitch, pitch * 4);
  }
  const thin = context.createGain();
  thin.gain.value = 0.22;
  thin.connect(level);
  const whine = tone(context, thin, "sine", pitch * 6, play.at, end + 0.1);
  rise(whine.frequency, pitch * 6, pitch * 24);
}

// The discharge: a crack, a singing arc at a steady spark rate, and thunder.
function arc(context, out, play) {
  const length = play.length || 1;
  const end = play.at + length;
  const pitch = frequency(play.note);

  const crack = noise(context);
  crack.connect(
    envelope(context, out, { ...play, gain: play.gain * 1.7 }, 0.001, 0.16)
  );
  crack.start(play.at, Math.random());
  crack.stop(play.at + 0.4);

  // Noise and tone pulse together at the spark rate, so the arc holds a note
  // instead of sputtering. The low end is left to the thunder.
  const body = envelope(context, out, play, 0.004, length);
  const edge = filter(context, body, "highpass", 750);
  const pulse = context.createGain();
  pulse.gain.value = 0.5;
  pulse.connect(edge);
  const rate = context.createGain();
  rate.gain.value = 0.5;
  rate.connect(pulse.gain);
  const spark = tone(context, rate, "sawtooth", pitch, play.at, end);
  const plasma = noise(context);
  plasma.connect(filter(context, pulse, "bandpass", 3400, 0.6));
  plasma.start(play.at, Math.random());
  plasma.stop(end);
  const song = context.createGain();
  song.gain.value = 0.34;
  song.connect(edge);
  const voices = [-10, 9].map((detune) =>
    tone(context, song, "sawtooth", pitch * 2, play.at, end, detune)
  );
  for (const [voice, base] of [
    [spark, pitch],
    [voices[0], pitch * 2],
    [voices[1], pitch * 2],
  ]) {
    voice.frequency.setValueAtTime(base * 1.5, play.at);
    voice.frequency.exponentialRampToValueAtTime(base, play.at + 0.12);
  }

  const roll = length * 1.7;
  const thunder = noise(context);
  const cloud = filter(
    context,
    envelope(context, out, { ...play, gain: play.gain * 1.5 }, 0.01, roll),
    "lowpass",
    1800
  );
  cloud.frequency.setValueAtTime(1800, play.at);
  cloud.frequency.exponentialRampToValueAtTime(90, play.at + roll * 0.7);
  thunder.connect(cloud);
  thunder.start(play.at, Math.random());
  thunder.stop(play.at + roll * 1.2);
}

export const instruments = {
  coil,
  arc,
  bell,
  choir,
  strings,
  organ,
  harp,
  drum,
  wind,
};
