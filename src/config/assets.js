const image = (path) => `${process.env.BASE_URL || "/"}img/${path}.webp`;

export const assets = {
  battlefield: image("battlefields/moonfall"),
  deck: image("interface/deck"),
  portraits: {
    user: image("portraits/knight"),
    elClankero: image("portraits/elClankero"),
    razorBelle: image("portraits/razorBelle"),
    mossMarshal: image("portraits/mossMarshal"),
  },
  monster: (key) => image(`monsters/${key}`),
};
