// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow); bough: size of the branch cards that stand for the twigs of
// a grown tree far off (model.js).
export const CALIBRATION={
  cypress:{far:[1,1.419,1.399,1.426],impostor:[2.187,0.704,0.7,0.716],grow:0.17,bough:0.909},
  fir:{far:[1,1.073,1.046,1.037],impostor:[0.779,0.808,0.797,0.854],grow:0.373,bough:0.891},
  whitepine:{far:[1,1.418,1.412,1.425],impostor:[0.912,0.797,0.766,0.729],grow:0.373,bough:0.778},
  ponderosa:{far:[1,1.418,1.372,1.343],impostor:[1.257,0.83,0.856,0.847],grow:0.414,bough:0.909},
  tallpine:{far:[1,1.406,1.374,1.345],impostor:[1.47,0.829,0.849,0.83],grow:0.373,bough:0.966},
  mesquite:{far:[1,1.229,1.188,1.195],impostor:[1.337,0.85,0.858,0.823],grow:0.495,bough:0.778},
  eucalyptus:{far:[1,1.371,1.336,1.339],impostor:[1.177,0.862,0.873,0.848],grow:0.495,bough:0.909},
  liveoak:{far:[1,1.128,1.118,1.141],impostor:[2.187,0.875,0.869,0.817],grow:0.373,bough:0.759},
  cottonwood:{far:[1,1.391,1.351,1.366],impostor:[0.726,0.808,0.82,0.804],grow:0.495,bough:0.853},
  birch:{far:[1,1.076,1.057,1.068],impostor:[2.187,0.924,0.942,0.902],grow:0.333,bough:0.666},
  sweetgum:{far:[1,1.54,1.496,1.522],impostor:[1.23,0.911,0.903,0.904],grow:0.414,bough:0.909},
  sycamore:{far:[1,1.177,1.14,1.187],impostor:[1.523,0.873,0.879,0.84],grow:0.495,bough:0.759},
  ornamental:{far:[1,1.171,1.162,1.159],impostor:[0.779,0.917,0.867,0.921],grow:0.414,bough:0.891},
  crepe:{far:[1,1.478,1.435,1.444],impostor:[1.709,0.856,0.877,0.814],grow:0.414,bough:0.816},
  pear:{far:[1,1.177,1.124,1.177],impostor:[2.187,0.916,0.913,0.892],grow:0.455,bough:0.947},
  linden:{far:[1,1.099,1.102,1.1],impostor:[2.187,0.935,0.913,0.919],grow:0.455,bough:0.722},
  ash:{far:[1,1.457,1.405,1.46],impostor:[1.762,0.921,0.92,0.908],grow:0.414,bough:0.966},
  pinoak:{far:[1,1.219,1.181,1.214],impostor:[1.151,0.906,0.904,0.885],grow:0.455,bough:0.834},
  redoak:{far:[1,1.499,1.442,1.469],impostor:[0.965,0.883,0.879,0.877],grow:0.495,bough:0.816},
  silvermaple:{far:[1,1.226,1.203,1.204],impostor:[0.885,0.825,0.838,0.792],grow:0.455,bough:0.816},
  redmaple:{far:[1,1.225,1.189,1.201],impostor:[1.443,0.849,0.868,0.819],grow:0.455,bough:0.816},
  locust:{far:[1,1.393,1.347,1.412],impostor:[1.124,0.873,0.879,0.842],grow:0.495,bough:0.628},
  spruce:{far:[1,1.144,1.111,1.099],impostor:[1.363,0.849,0.855,0.858],grow:0.333,bough:0.797},
  pine:{far:[1,1.014,0.994,1.024],impostor:[0.699,1.061,1.089,1.001],grow:0.373,bough:0.741},
  oak:{far:[1,1.271,1.256,1.284],impostor:[1.257,0.999,0.974,0.954],grow:0.495,bough:0.609},
  elm:{far:[1,1.211,1.185,1.214],impostor:[0.991,0.799,0.8,0.78],grow:0.455,bough:0.759},
  maple:{far:[1,1.217,1.178,1.22],impostor:[1.629,0.935,0.93,0.909],grow:0.455,bough:0.834},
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
