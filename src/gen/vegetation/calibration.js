// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow); bough: size of the branch cards that stand for the twigs of
// a grown tree far off (model.js).
export const CALIBRATION={
  cypress:{far:[1,1.419,1.399,1.426],impostor:[2.187,0.704,0.7,0.716],grow:0.17,bough:0.909},
  fir:{far:[1,1.073,1.046,1.037],impostor:[0.779,0.808,0.797,0.854],grow:0.373,bough:0.891},
  whitepine:{far:[1,1.323,1.308,1.324],impostor:[1.177,0.798,0.781,0.724],grow:0.373,bough:0.647},
  ponderosa:{far:[1,1.415,1.367,1.342],impostor:[1.257,0.829,0.857,0.846],grow:0.455,bough:0.928},
  tallpine:{far:[1,1.522,1.496,1.446],impostor:[1.549,0.871,0.895,0.875],grow:0.333,bough:1.022},
  mesquite:{far:[1,1.197,1.16,1.159],impostor:[1.23,0.865,0.873,0.837],grow:0.455,bough:0.778},
  eucalyptus:{far:[1,1.365,1.331,1.338],impostor:[1.151,0.876,0.886,0.861],grow:0.455,bough:0.909},
  liveoak:{far:[1,1.127,1.107,1.135],impostor:[2.187,0.867,0.864,0.812],grow:0.414,bough:0.872},
  cottonwood:{far:[1,1.442,1.394,1.419],impostor:[0.726,0.811,0.824,0.806],grow:0.414,bough:0.816},
  birch:{far:[1,1.04,1.029,1.042],impostor:[2.187,0.939,0.957,0.914],grow:0.414,bough:0.759},
  sweetgum:{far:[1,1.429,1.399,1.43],impostor:[1.284,0.908,0.901,0.897],grow:0.455,bough:0.909},
  sycamore:{far:[1,1.218,1.179,1.242],impostor:[1.523,0.888,0.893,0.851],grow:0.495,bough:0.778},
  ornamental:{far:[1,1.137,1.13,1.138],impostor:[0.779,0.939,0.885,0.935],grow:0.495,bough:0.928},
  crepe:{far:[1,1.468,1.42,1.451],impostor:[1.841,0.827,0.851,0.785],grow:0.455,bough:0.834},
  pear:{far:[1,1.148,1.097,1.146],impostor:[2.187,0.914,0.912,0.89],grow:0.414,bough:0.984},
  linden:{far:[1,1.131,1.135,1.136],impostor:[2.187,0.947,0.926,0.93],grow:0.414,bough:0.741},
  ash:{far:[1,1.395,1.35,1.404],impostor:[1.815,0.92,0.921,0.905],grow:0.414,bough:0.966},
  pinoak:{far:[1,1.278,1.23,1.275],impostor:[1.177,0.918,0.914,0.895],grow:0.455,bough:0.853},
  redoak:{far:[1,1.382,1.337,1.349],impostor:[0.965,0.871,0.87,0.868],grow:0.495,bough:0.797},
  silvermaple:{far:[1,1.218,1.2,1.213],impostor:[0.885,0.833,0.847,0.798],grow:0.455,bough:0.853},
  redmaple:{far:[1,1.236,1.201,1.215],impostor:[1.363,0.849,0.869,0.819],grow:0.495,bough:0.797},
  locust:{far:[1,1.379,1.328,1.405],impostor:[1.151,0.892,0.897,0.856],grow:0.495,bough:0.609},
  spruce:{far:[1,1.144,1.111,1.099],impostor:[1.363,0.849,0.855,0.858],grow:0.333,bough:0.797},
  pine:{far:[1,1.129,1.106,1.148],impostor:[0.752,1.037,1.061,0.977],grow:0.373,bough:0.853},
  oak:{far:[1,1.322,1.299,1.336],impostor:[1.23,0.992,0.972,0.948],grow:0.495,bough:0.647},
  elm:{far:[1,1.27,1.237,1.267],impostor:[0.991,0.804,0.808,0.784],grow:0.455,bough:0.797},
  maple:{far:[1,1.197,1.159,1.199],impostor:[1.39,0.939,0.934,0.912],grow:0.414,bough:0.853},
  fanpalm:{far:[1,1.059,1.079,1.078],impostor:[1.47,1.365,1.341,1.383]},
  featherpalm:{far:[1,1.048,1.068,1.029],impostor:[1.257,1.305,1.302,1.208]},
  saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.948,1.339,1.049,1.574]},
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
  skyduster:{far:[1,1.239,1.239,1.236],impostor:[1.257,1.321,1.322,1.367]},
  royalpalm:{far:[1,0.956,0.993,0.931],impostor:[1.151,1.124,1.143,1.054]},
  coconutpalm:{far:[1,0.984,1.007,0.957],impostor:[1.204,1.357,1.333,1.267]},
  datepalm:{far:[1,0.981,1.059,1.03],impostor:[1.151,1.363,1.401,1.436]},
};
export const scaleOf=(form,tier)=>CALIBRATION[form]?.[tier]?.[0] ?? 1;
/** How much the cards that stay grow as the rest leave: size goes as keep^-grow. */
export const growOf=form=>CALIBRATION[form]?.grow ?? (/palm|skyduster|saguaro/.test(form)?0:.2);
export const boughOf=form=>CALIBRATION[form]?.bough ?? .8;
export const coverOf=form=>CALIBRATION[form]?.impostor?.[0] ?? 1;
export const gainOf=(form,tier)=>CALIBRATION[form]?.[tier]?.slice(1) ?? [1,1,1];
