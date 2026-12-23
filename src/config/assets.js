const image = (path) => `${process.env.BASE_URL || "/"}img/${path}.webp`;

export const assets = {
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
