// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow).
export const CALIBRATION={
  maple:{far:[1,1.127,1.089,1.228],impostor:[1.487,1.072,1.026,1.129],grow:0.384},
  oak:{far:[1,1.054,1.001,1.018],impostor:[1.252,0.957,0.917,0.916],grow:0.559},
  elm:{far:[1,1.216,1.142,1.264],impostor:[1.127,1.087,1.023,1.094],grow:0.508},
  linden:{far:[1,0.908,0.905,0.889],impostor:[1.468,0.81,0.8,0.769],grow:0.484},
  birch:{far:[1,1.11,1.072,1.151],impostor:[1.485,0.958,0.923,0.968],grow:0.45},
  cottonwood:{far:[1,0.911,0.917,0.923],impostor:[1.279,0.849,0.855,0.83],grow:0.437},
  ornamental:{far:[1,1.016,1.007,1.045],impostor:[1.455,0.884,0.858,0.863],grow:0.509},
  liveoak:{far:[1,1.122,1.072,1.208],impostor:[1.6,0.989,0.937,1.023],grow:0.495},
  eucalyptus:{far:[1,1.036,1.033,1.048],impostor:[1.26,1.016,1.009,0.961],grow:0.406},
  mesquite:{far:[1,1.167,1.172,1.212],impostor:[1.6,1.043,1.047,1.072],grow:0.355},
  spruce:{far:[1,1.004,1.009,1.005],impostor:[1.144,0.935,0.954,0.967],grow:0.121},
  pine:{far:[1,1.028,1.141,1.121],impostor:[1.586,0.92,0.964,0.929],grow:0.509},
  tallpine:{far:[1,1.078,1.1,1.077],impostor:[1.6,0.805,0.931,0.903],grow:0.421},
  fir:{far:[1,1.08,1.094,1.084],impostor:[1.096,1.054,1.068,1.083],grow:0},
  cypress:{far:[1,1.128,1.16,1.154],impostor:[1.132,0.98,1.008,1.014],grow:0.177},
  fanpalm:{far:[1,1.059,1.079,1.078],impostor:[1.56,1.049,1.09,1.07]},
  featherpalm:{far:[1,1.048,1.068,1.029],impostor:[1.454,0.903,0.968,0.793]},
  saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.119,0.5,0.5,0.5]},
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
  skyduster:{far:[1,1.239,1.239,1.236],impostor:[1.498,0.732,0.889,0.831]},
  royalpalm:{far:[1,0.956,0.993,0.931],impostor:[1.285,0.92,0.964,0.863]},
  coconutpalm:{far:[1,0.984,1.007,0.957],impostor:[1.6,0.924,0.961,0.844]},
  datepalm:{far:[1,0.981,1.059,1.03],impostor:[1.6,1.068,1.119,1.089]},
};
export const scaleOf=(form,tier)=>CALIBRATION[form]?.[tier]?.[0] ?? 1;
/** How much the cards that stay grow as the rest leave: size goes as keep^-grow. */
export const growOf=form=>CALIBRATION[form]?.grow ?? (/palm|skyduster|saguaro/.test(form)?0:/spruce|fir|cypress/.test(form)?.25:.42);
export const coverOf=form=>CALIBRATION[form]?.impostor?.[0] ?? 1;
export const gainOf=(form,tier)=>CALIBRATION[form]?.[tier]?.slice(1) ?? [1,1,1];
