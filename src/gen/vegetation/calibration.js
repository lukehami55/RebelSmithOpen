// Measured by the bench so a plant keeps its area and light at every distance (`node bench/vegetation-tools.mjs calibrate` rewrites it after a
// change of form, texture or light term). far: [card scale (two-model lumps), gain r,g,b where the model is thinnest]; impostor: [cover, gain r,g,b];
// grow: how much the cards that stay grow as the rest leave (size as keep^-grow).
export const CALIBRATION={
  maple:{far:[1,1.114,1.075,1.269],impostor:[1.357,1.125,1.069,1.217],grow:0.395},
  oak:{far:[1,1.033,0.984,1.008],impostor:[1.184,1.028,0.984,0.912],grow:0.536},
  elm:{far:[1,1.179,1.134,1.251],impostor:[0.973,1.091,1.06,1.099],grow:0.513},
  linden:{far:[1,0.902,0.893,0.887],impostor:[1.31,0.897,0.88,0.826],grow:0.477},
  birch:{far:[1,1.1,1.06,1.178],impostor:[1.394,0.958,0.92,0.983],grow:0.457},
  cottonwood:{far:[1,0.907,0.919,0.899],impostor:[1.096,0.934,0.963,0.891],grow:0.455},
  ornamental:{far:[1,1.017,0.998,1.032],impostor:[1.255,0.951,0.926,0.907],grow:0.504},
  liveoak:{far:[1,1.062,1.027,1.195],impostor:[1.6,1.035,0.983,1.075],grow:0.563},
  eucalyptus:{far:[1,1.036,1.033,1.048],impostor:[1.26,1.016,1.009,0.961],grow:0.406},
  mesquite:{far:[1,1.155,1.161,1.248],impostor:[1.387,1.105,1.102,1.128],grow:0.375},
  spruce:{far:[1,1.004,1.009,1.005],impostor:[1.144,0.935,0.954,0.967],grow:0.121},
  pine:{far:[1,1.028,1.141,1.121],impostor:[1.586,0.92,0.964,0.929],grow:0.509},
  tallpine:{far:[1,1.028,1.141,1.121],impostor:[1.586,.92,.964,.929],grow:.509},
  fir:{far:[1,1.08,1.094,1.084],impostor:[1.096,1.054,1.068,1.083],grow:0},
  cypress:{far:[1,1.128,1.16,1.154],impostor:[1.132,0.98,1.008,1.014],grow:0.177},
  fanpalm:{far:[1,1.012,1.049,1.026],impostor:[1.042,0.922,1.015,0.969]},
  featherpalm:{far:[1,1.067,1.079,1.077],impostor:[1.133,1.149,1.201,1.143]},
  saguaro:{far:[1,1.026,1.025,1.026],impostor:[1.119,0.5,0.5,0.5]},
  boxwood:{far:[1,1.239,1.243,1.253],grow:0.16},
  shrub:{far:[1,1.308,1.301,1.341],grow:0.318},
  juniper:{far:[1,1.537,1.541,1.557],grow:0.16},
  hedge:{far:[1,1.218,1.205,1.211],grow:0.244},
  bunchgrass:{far:[1,1.203,1.185,1.175],grow:0.089},
  flowers:{far:[1,1.189,1.175,1.246],grow:0.257},
  fern:{far:[1,1.142,1.14,1.105],grow:0.23},
  sapling:{far:[1,1.173,1.206,1.202],grow:0.397},
  thicket:{far:[1,1.2,1.2,1.2],grow:.42},
  whips:{far:[1,1.15,1.15,1.15],grow:.4},
  bramble:{far:[1,1.2,1.2,1.2],grow:.35},
  thornbrush:{far:[1,1.18,1.2,1.22],grow:.4},
  agave:{far:[1,1.337,1.343,1.317],grow:0.159},
  creosote:{far:[1,1.183,1.215,1.235],grow:0.352},
  barrel:{far:[1.187,0.979,0.976,0.971]},
  rock:{far:[1.123,0.81,0.811,0.765]},
  yucca:{far:[1,1.539,1.743,1.711],grow:0.366},
  mulch:{far:[1.047,1.053,1.036,1.013]},
};
export const scaleOf=(form,tier)=>CALIBRATION[form]?.[tier]?.[0] ?? 1;
/** How much the cards that stay grow as the rest leave: size goes as keep^-grow. */
export const growOf=form=>CALIBRATION[form]?.grow ?? (/fanpalm|featherpalm|saguaro/.test(form)?0:/spruce|fir|cypress/.test(form)?.25:.42);
export const coverOf=form=>CALIBRATION[form]?.impostor?.[0] ?? 1;
export const gainOf=(form,tier)=>CALIBRATION[form]?.[tier]?.slice(1) ?? [1,1,1];
