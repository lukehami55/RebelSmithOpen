// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow); bough: size of the branch cards that stand for the twigs of
// a grown tree far off (model.js).
export const CALIBRATION={
  cypress:{far:[1,1.335,1.316,1.339],impostor:[2.187,0.703,0.685,0.701],grow:0.13,bough:1.003},
  fir:{far:[1,1.107,1.054,1.066],impostor:[0.779,0.774,0.78,0.811],grow:0.333,bough:0.703},
  whitepine:{far:[1,1.298,1.267,1.276],impostor:[0.885,0.766,0.713,0.664],grow:0.455,bough:0.609},
  ponderosa:{far:[1,1.338,1.314,1.288],impostor:[0.965,0.776,0.764,0.815],grow:0.455,bough:0.834},
  tallpine:{far:[1,1.231,1.176,1.156],impostor:[1.045,0.794,0.792,0.801],grow:0.455,bough:0.797},
  mesquite:{far:[1,1.216,1.18,1.18],impostor:[1.071,0.885,0.884,0.866],grow:0.455,bough:0.741},
  eucalyptus:{far:[1,1.276,1.24,1.231],impostor:[1.098,0.85,0.859,0.842],grow:0.455,bough:0.853},
  liveoak:{far:[1,1.052,1.04,1.07],impostor:[1.496,0.95,0.945,0.875],grow:0.455,bough:0.722},
  cottonwood:{far:[1,1.509,1.472,1.505],impostor:[0.726,0.752,0.777,0.75],grow:0.495,bough:0.778},
  birch:{far:[1,1.09,1.063,1.087],impostor:[2.187,0.89,0.913,0.87],grow:0.455,bough:0.684},
  sweetgum:{far:[1,1.34,1.308,1.344],impostor:[1.071,0.889,0.885,0.872],grow:0.455,bough:0.872},
  sycamore:{far:[1,1.083,1.049,1.091],impostor:[1.257,0.826,0.839,0.789],grow:0.495,bough:0.778},
  ornamental:{far:[1,1.143,1.123,1.14],impostor:[0.912,0.749,0.73,0.748],grow:0.577,bough:0.759},
  crepe:{far:[1,1.424,1.383,1.41],impostor:[1.257,0.82,0.832,0.792],grow:0.455,bough:0.797},
  pear:{far:[1,1.259,1.181,1.265],impostor:[1.018,0.89,0.887,0.854],grow:0.495,bough:0.797},
  linden:{far:[1,1.151,1.126,1.147],impostor:[2.187,0.901,0.894,0.878],grow:0.495,bough:0.628},
  ash:{far:[1,1.374,1.348,1.39],impostor:[1.257,0.877,0.88,0.861],grow:0.495,bough:0.872},
  pinoak:{far:[1,1.126,1.073,1.142],impostor:[1.018,0.869,0.868,0.833],grow:0.495,bough:0.759},
  redoak:{far:[1,1.266,1.203,1.248],impostor:[0.991,0.836,0.855,0.834],grow:0.495,bough:0.778},
  silvermaple:{far:[1,1.148,1.126,1.147],impostor:[0.912,0.776,0.795,0.749],grow:0.495,bough:0.797},
  redmaple:{far:[1,1.338,1.295,1.344],impostor:[1.098,0.799,0.82,0.766],grow:0.414,bough:0.778},
  locust:{far:[1,1.393,1.329,1.44],impostor:[1.177,0.885,0.904,0.846],grow:0.536,bough:0.516},
  spruce:{far:[1,1.23,1.165,1.143],impostor:[0.965,0.87,0.865,0.86],grow:0.414,bough:0.609},
  pine:{far:[1,0.996,0.951,0.98],impostor:[0.752,1.004,1.072,1.035],grow:0.455,bough:0.703},
  oak:{far:[1,1.258,1.229,1.263],impostor:[1.177,0.989,0.98,0.944],grow:0.495,bough:0.534},
  elm:{far:[1,1.246,1.217,1.258],impostor:[0.991,0.725,0.738,0.709],grow:0.455,bough:0.722},
  maple:{far:[1,1.048,1.012,1.06],impostor:[1.098,0.892,0.893,0.856],grow:0.495,bough:0.778},
  fanpalm:{far:[1,1.059,1.079,1.078],impostor:[1.443,1.256,1.362,1.336]},
  featherpalm:{far:[1,1.048,1.068,1.029],impostor:[1.257,1.223,1.334,1.15]},
  saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.895,1.26,1.115,1.517]},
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
  skyduster:{far:[1,1.239,1.239,1.236],impostor:[1.31,1.207,1.324,1.283]},
  royalpalm:{far:[1,0.956,0.993,0.931],impostor:[1.177,1.06,1.149,1.006]},
  coconutpalm:{far:[1,0.984,1.007,0.957],impostor:[1.23,1.243,1.347,1.18]},
  datepalm:{far:[1,0.981,1.059,1.03],impostor:[1.204,1.27,1.454,1.398]},
};
export const scaleOf=(form,tier)=>CALIBRATION[form]?.[tier]?.[0] ?? 1;
/** How much the cards that stay grow as the rest leave: size goes as keep^-grow. */
export const growOf=form=>CALIBRATION[form]?.grow ?? (/palm|skyduster|saguaro/.test(form)?0:.2);
export const boughOf=form=>CALIBRATION[form]?.bough ?? .8;
export const coverOf=form=>CALIBRATION[form]?.impostor?.[0] ?? 1;
export const gainOf=(form,tier)=>CALIBRATION[form]?.[tier]?.slice(1) ?? [1,1,1];
