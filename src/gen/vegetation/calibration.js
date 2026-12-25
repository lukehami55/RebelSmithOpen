// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow); bough: size of the branch cards that stand for the twigs of
// a grown tree far off (model.js).
export const CALIBRATION={
  cypress:{far:[1,1.304,1.263,1.292],impostor:[1.523,0.765,0.77,0.791],grow:0.455,bough:0.778},
  fir:{far:[1,1.149,1.101,1.136],impostor:[1.098,0.806,0.823,0.812],grow:0.455,bough:0.684},
  whitepine:{far:[1,1.353,1.332,1.368],impostor:[0.859,0.719,0.723,0.682],grow:0.495,bough:0.628},
  ponderosa:{far:[1,1.195,1.162,1.161],impostor:[0.965,0.775,0.785,0.787],grow:0.414,bough:0.928},
  tallpine:{far:[1,1.259,1.228,1.227],impostor:[1.045,0.789,0.806,0.798],grow:0.455,bough:0.853},
  mesquite:{far:[1,1.155,1.133,1.153],impostor:[0.726,0.77,0.692,0.821],grow:0.455,bough:0.703},
  eucalyptus:{far:[1,1.274,1.25,1.248],impostor:[0.912,0.876,0.88,0.842],grow:0.455,bough:0.816},
  liveoak:{far:[1,1.071,1.069,1.097],impostor:[1.124,0.955,0.95,0.843],grow:0.414,bough:0.647},
  cottonwood:{far:[1,1.315,1.292,1.331],impostor:[1.018,0.892,0.9,0.848],grow:0.455,bough:0.759},
  birch:{far:[1,1.306,1.28,1.293],impostor:[0.885,0.938,0.935,0.902],grow:0.455,bough:0.816},
  sweetgum:{far:[1,1.231,1.225,1.265],impostor:[1.735,0.912,0.862,0.914],grow:0.455,bough:0.741},
  sycamore:{far:[1,1.147,1.109,1.184],impostor:[1.018,0.834,0.847,0.763],grow:0.495,bough:0.666},
  ornamental:{far:[1,1.243,1.218,1.298],impostor:[1.071,0.866,0.875,0.817],grow:0.536,bough:0.741},
  crepe:{far:[1,1.142,1.134,1.168],impostor:[2.187,0.772,0.841,0.682],grow:0.455,bough:0.534},
  pear:{far:[1,1.211,1.151,1.257],impostor:[0.938,0.89,0.892,0.836],grow:0.495,bough:0.759},
  linden:{far:[1,1.368,1.335,1.425],impostor:[0.965,0.875,0.88,0.834],grow:0.495,bough:0.703},
  ash:{far:[1,1.379,1.347,1.402],impostor:[0.938,0.901,0.905,0.86],grow:0.455,bough:0.741},
  pinoak:{far:[1,1.055,1.022,1.09],impostor:[1.045,0.856,0.844,0.79],grow:0.495,bough:0.684},
  redoak:{far:[1,1.12,1.079,1.17],impostor:[1.018,0.867,0.872,0.8],grow:0.495,bough:0.609},
  silvermaple:{far:[1,1.132,1.109,1.139],impostor:[0.991,0.857,0.864,0.817],grow:0.495,bough:0.778},
  redmaple:{far:[1,1.155,1.119,1.163],impostor:[1.018,0.871,0.901,0.787],grow:0.414,bough:0.722},
  locust:{far:[1,1.201,1.165,1.24],impostor:[1.443,0.706,0.765,0.679],grow:0.536,bough:0.497},
  spruce:{far:[1,1.218,1.2,1.182],impostor:[1.496,0.932,0.92,0.875],grow:0.455,bough:0.591},
  pine:{far:[1,1.05,1.032,1.053],impostor:[0.726,0.945,0.913,0.919],grow:0.455,bough:0.759},
  oak:{far:[1,1.295,1.264,1.313],impostor:[0.991,0.82,0.826,0.771],grow:0.495,bough:0.572},
  elm:{far:[1,1.1,1.089,1.12],impostor:[0.885,0.783,0.784,0.748],grow:0.455,bough:0.666},
  maple:{far:[1,1.134,1.109,1.165],impostor:[0.991,0.899,0.899,0.843],grow:0.495,bough:0.759},
  fanpalm:{far:[1,1.012,1.049,1.026],impostor:[1.284,0.624,0.658,0.88]},
  featherpalm:{far:[1,1.067,1.079,1.077],impostor:[1.496,0.711,0.752,1.056]},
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
};
export const scaleOf=(form,tier)=>CALIBRATION[form]?.[tier]?.[0] ?? 1;
/** How much the cards that stay grow as the rest leave: size goes as keep^-grow. */
export const growOf=form=>CALIBRATION[form]?.grow ?? (/fanpalm|featherpalm|saguaro/.test(form)?0:.2);
export const boughOf=form=>CALIBRATION[form]?.bough ?? .8;
export const coverOf=form=>CALIBRATION[form]?.impostor?.[0] ?? 1;
export const gainOf=(form,tier)=>CALIBRATION[form]?.[tier]?.slice(1) ?? [1,1,1];
