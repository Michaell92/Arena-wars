// Vite fills in the base path. The Node tests have no import.meta.env.
const base = import.meta.env?.BASE_URL ?? "/";
const image = (path) => `${base}img/${path}.webp`;

export const assets = {
  recording: `${base}audio/arena.mp3`,
  action: (key) => image(`actions/${key}`),
  battlefield: image("battlefields/moonfall"),
  deck: image("interface/deck"),
  portraits: {
    scarletMasque: image("portraits/masque"),
    elClankero: image("portraits/elClankero"),
    razorBelle: image("portraits/razorBelle"),
    mossMarshal: image("portraits/mossMarshal"),
  },
  frames: {
    spirit: image("frames/spirit"),
    beast: image("frames/beast"),
    spell: image("frames/spell"),
  },
  feathers: image("frames/feathers"),
  rose: image("frames/rose"),
  monster: (key) => image(`monsters/${key}`),
  spellCard: (key) => image(`spells/${key}`),
};
