// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow); bough: size of the branch cards that stand for the twigs of
// a grown tree far off (model.js).
export const CALIBRATION={
  cypress:{far:[1,1.314,1.268,1.298],impostor:[1.523,0.779,0.782,0.805],grow:0.455,bough:0.778},
  fir:{far:[1,1.058,1.018,1.035],impostor:[1.018,0.822,0.832,0.829],grow:0.373,bough:0.741},
  whitepine:{far:[1,1.314,1.291,1.319],impostor:[0.859,0.73,0.735,0.691],grow:0.495,bough:0.609},
  ponderosa:{far:[1,1.205,1.173,1.173],impostor:[0.965,0.776,0.787,0.789],grow:0.414,bough:0.928},
  tallpine:{far:[1,1.265,1.236,1.236],impostor:[1.071,0.79,0.808,0.8],grow:0.455,bough:0.872},
  mesquite:{far:[1,1.154,1.133,1.153],impostor:[0.726,0.77,0.692,0.821],grow:0.455,bough:0.703},
  eucalyptus:{far:[1,1.274,1.25,1.248],impostor:[0.912,0.876,0.88,0.842],grow:0.455,bough:0.816},
  liveoak:{far:[1,1.071,1.069,1.097],impostor:[1.124,0.955,0.951,0.844],grow:0.414,bough:0.647},
  cottonwood:{far:[1,1.316,1.292,1.331],impostor:[1.018,0.892,0.9,0.848],grow:0.455,bough:0.759},
  birch:{far:[1,1.306,1.28,1.293],impostor:[0.885,0.938,0.935,0.902],grow:0.455,bough:0.816},
  sweetgum:{far:[1,1.232,1.225,1.266],impostor:[2.187,0.928,0.883,0.925],grow:0.455,bough:0.816},
  sycamore:{far:[1,1.137,1.105,1.167],impostor:[1.098,0.856,0.867,0.791],grow:0.495,bough:0.741},
  ornamental:{far:[1,1.243,1.218,1.298],impostor:[1.071,0.866,0.875,0.817],grow:0.536,bough:0.741},
  crepe:{far:[1,1.142,1.134,1.168],impostor:[2.187,0.772,0.842,0.682],grow:0.455,bough:0.534},
  pear:{far:[1,1.211,1.151,1.257],impostor:[0.938,0.89,0.892,0.836],grow:0.495,bough:0.759},
  linden:{far:[1,1.346,1.315,1.4],impostor:[0.991,0.88,0.883,0.839],grow:0.495,bough:0.741},
  ash:{far:[1,1.371,1.345,1.402],impostor:[0.965,0.896,0.901,0.864],grow:0.414,bough:0.816},
  pinoak:{far:[1,1.072,1.042,1.1],impostor:[1.018,0.857,0.848,0.799],grow:0.455,bough:0.759},
  redoak:{far:[1,1.148,1.113,1.195],impostor:[0.991,0.87,0.874,0.812],grow:0.495,bough:0.666},
  silvermaple:{far:[1,1.098,1.081,1.114],impostor:[1.071,0.852,0.862,0.81],grow:0.495,bough:0.797},
  redmaple:{far:[1,1.148,1.118,1.16],impostor:[0.991,0.839,0.863,0.772],grow:0.414,bough:0.778},
  locust:{far:[1,1.201,1.165,1.241],impostor:[1.496,0.696,0.756,0.671],grow:0.536,bough:0.497},
  spruce:{far:[1,1.19,1.164,1.145],impostor:[1.23,1.014,0.989,0.931],grow:0.455,bough:0.628},
  pine:{far:[1,1.058,1.042,1.063],impostor:[0.726,0.937,0.907,0.914],grow:0.455,bough:0.759},
  oak:{far:[1,1.373,1.347,1.385],impostor:[1.018,0.824,0.836,0.779],grow:0.495,bough:0.609},
  elm:{far:[1,1.106,1.095,1.125],impostor:[0.965,0.796,0.801,0.757],grow:0.495,bough:0.666},
  maple:{far:[1,1.101,1.076,1.127],impostor:[1.045,0.904,0.905,0.848],grow:0.495,bough:0.797},
  fanpalm:{far:[1,1.059,1.079,1.078],impostor:[1.39,0.648,0.67,0.901]},
  featherpalm:{far:[1,1.048,1.068,1.029],impostor:[1.204,0.629,0.663,0.798]},
  saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.735,0.578,0.477,0.982]},
  boxwood:{far:[1,1.239,1.243,1.253],grow:0.16},
  shrub:{far:[1,1.308,1.301,1.341],grow:0.318},
  juniper:{far:[1,1.537,1.541,1.557],grow:0.16},
  hedge:{far:[1,1.218,1.205,1.211],grow:0.244},
  bunchgrass:{far:[1,1.203,1.185,1.175],grow:0.089},
  flowers:{far:[1,1.189,1.175,1.246],grow:0.257},
  fern:{far:[1,1.142,1.14,1.105],grow:0.23},
  sapling:{far:[1,1.173,1.206,1.202],grow:0.397},
  thicket:{far:[1,1.035,1.031,1.038],grow:0.341},
  whips:{far:[1,0.964,0.972,0.975],grow:0.512},
  bramble:{far:[1,1.128,1.124,1.123],grow:0.212},
  thornbrush:{far:[1,1.122,1.116,1.126],grow:0.453},
  agave:{far:[1,1.337,1.343,1.317],grow:0.159},
  creosote:{far:[1,1.183,1.215,1.235],grow:0.352},
  barrel:{far:[1.187,0.979,0.976,0.971]},
  rock:{far:[1.123,0.81,0.811,0.765]},
  yucca:{far:[1,1.539,1.743,1.711],grow:0.366},
  mulch:{far:[1.047,1.053,1.036,1.013]},
  skyduster:{far:[1,1.239,1.239,1.236],impostor:[1.177,0.642,0.666,0.842]},
  royalpalm:{far:[1,0.956,0.993,0.931],impostor:[1.124,0.571,0.6,0.688]},
  coconutpalm:{far:[1,0.984,1.007,0.957],impostor:[1.23,0.636,0.665,0.818]},
  datepalm:{far:[1,0.981,1.059,1.03],impostor:[1.177,0.664,0.72,0.978]},
};
export const scaleOf=(form,tier)=>CALIBRATION[form]?.[tier]?.[0] ?? 1;
/** How much the cards that stay grow as the rest leave: size goes as keep^-grow. */
export const growOf=form=>CALIBRATION[form]?.grow ?? (/palm|skyduster|saguaro/.test(form)?0:.2);
export const boughOf=form=>CALIBRATION[form]?.bough ?? .8;
export const coverOf=form=>CALIBRATION[form]?.impostor?.[0] ?? 1;
export const gainOf=(form,tier)=>CALIBRATION[form]?.[tier]?.slice(1) ?? [1,1,1];
