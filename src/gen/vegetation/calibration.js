// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow); bough: size of the branch cards that stand for the twigs of
// a grown tree far off (model.js).
export const CALIBRATION={
  cypress:{far:[1,1.317,1.276,1.307],impostor:[1.841,0.783,0.789,0.812],grow:0.455,bough:0.797},
  fir:{far:[1,1.042,1.001,1.021],impostor:[1.098,0.819,0.833,0.826],grow:0.373,bough:0.759},
  whitepine:{far:[1,1.275,1.244,1.273],impostor:[0.885,0.734,0.742,0.693],grow:0.495,bough:0.628},
  ponderosa:{far:[1,1.254,1.237,1.23],impostor:[1.018,0.786,0.805,0.81],grow:0.414,bough:0.928},
  tallpine:{far:[1,1.188,1.158,1.149],impostor:[1.151,0.794,0.812,0.805],grow:0.414,bough:0.891},
  mesquite:{far:[1,1.147,1.129,1.14],impostor:[0.752,0.772,0.692,0.83],grow:0.455,bough:0.741},
  eucalyptus:{far:[1,1.235,1.205,1.193],impostor:[1.018,0.892,0.899,0.859],grow:0.455,bough:0.853},
  liveoak:{far:[1,1.08,1.078,1.113],impostor:[1.496,0.974,0.972,0.861],grow:0.455,bough:0.741},
  cottonwood:{far:[1,1.311,1.283,1.332],impostor:[1.124,0.893,0.901,0.85],grow:0.495,bough:0.741},
  birch:{far:[1,1.313,1.288,1.309],impostor:[1.045,0.916,0.919,0.886],grow:0.414,bough:0.853},
  sweetgum:{far:[1,1.266,1.243,1.278],impostor:[2.187,0.908,0.869,0.909],grow:0.536,bough:0.853},
  sycamore:{far:[1,1.103,1.08,1.129],impostor:[1.257,0.852,0.867,0.784],grow:0.455,bough:0.759},
  ornamental:{far:[1,1.183,1.159,1.22],impostor:[1.257,0.858,0.87,0.81],grow:0.577,bough:0.759},
  crepe:{far:[1,1.152,1.134,1.193],impostor:[2.187,0.771,0.847,0.677],grow:0.455,bough:0.666},
  pear:{far:[1,1.202,1.149,1.245],impostor:[0.991,0.887,0.892,0.833],grow:0.495,bough:0.778},
  linden:{far:[1,1.29,1.262,1.329],impostor:[1.045,0.871,0.877,0.832],grow:0.495,bough:0.759},
  ash:{far:[1,1.337,1.32,1.374],impostor:[1.071,0.903,0.907,0.871],grow:0.455,bough:0.872},
  pinoak:{far:[1,1.109,1.089,1.145],impostor:[1.177,0.845,0.845,0.786],grow:0.495,bough:0.684},
  redoak:{far:[1,1.088,1.056,1.118],impostor:[1.071,0.875,0.885,0.815],grow:0.495,bough:0.666},
  silvermaple:{far:[1,1.182,1.163,1.196],impostor:[1.124,0.869,0.881,0.826],grow:0.495,bough:0.816},
  redmaple:{far:[1,1.255,1.222,1.273],impostor:[1.071,0.843,0.867,0.779],grow:0.414,bough:0.816},
  locust:{far:[1,1.229,1.198,1.276],impostor:[1.709,0.703,0.763,0.676],grow:0.495,bough:0.478},
  spruce:{far:[1,1.221,1.199,1.178],impostor:[1.416,1.002,0.979,0.924],grow:0.455,bough:0.647},
  pine:{far:[1,1.018,1.01,1.036],impostor:[0.752,0.946,0.916,0.923],grow:0.455,bough:0.778},
  oak:{far:[1,1.332,1.306,1.342],impostor:[1.098,0.825,0.837,0.78],grow:0.536,bough:0.628},
  elm:{far:[1,1.046,1.043,1.077],impostor:[1.018,0.797,0.806,0.751],grow:0.495,bough:0.797},
  maple:{far:[1,1.069,1.043,1.092],impostor:[1.124,0.912,0.915,0.854],grow:0.495,bough:0.797},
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
