// Layer order of the vegetation texture arrays (shared by geometry and painters).
/** Leaves of the grown trees (kinds.js): of each a twig seen close and a whole branch seen from across the street (sprays.js). */
export const LEAVES=['maple','redmaple','silver','oak','redoak','elm','ash','heart','locust','gloss','small','plane','star','birch','narrow','pinnate',
  'longpine','softpine','spruce','fir','juniper'];
export const LAYERS=['twigFine','twigCedar','twigPinnate','clumpFine','clumpOval','clumpPinnate','frond','fan',
  'shrub','grass','flower','blade','barkRough','barkBirch','barkSmooth','barkPalm','barkPine','barkFurrow','barkRidge','barkPlate','barkPlane','barkSkin','solid',
  'crop_corn','crop_sorghum','crop_soybean','crop_grain','crop_cotton','crop_vegetable','crop_vineyard','crop_hay',
  ...['corn','sorghum','soybean','grain','cotton','vegetable','vineyard','hay'].map(k=>'cropMass_'+k),'cropLeaf',
  ...LEAVES.map(k=>'twig_'+k),...LEAVES.map(k=>'bough_'+k)];
export const LAYER=Object.fromEntries(LAYERS.map((n,i)=>[n,i]));
export const OPAQUE=new Set([...LAYERS.filter(n=>n.startsWith('bark')),'solid']);
