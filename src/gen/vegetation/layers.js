// Layer order of the vegetation texture arrays (shared by geometry and painters).
/** Leaves of the grown trees and bushes (kinds.js, bushes.js): of each a twig seen close and a whole branch seen from across the street
 *  (sprays.js). Needles last. */
export const LEAVES=['maple','redmaple','silver','oak','redoak','elm','ash','heart','locust','gloss','small','plane','star','birch','narrow','pinnate',
  'box','whorl','broad','sumac','sage','longpine','softpine','spruce','fir','juniper'];
/** What grows from the ground without a twig: a frond, a leaf, a handful of blades; and flowers, four kinds to a layer (FLOWER). */
export const HERBS=['fern','hosta','blades','straps','bloomA','bloomB'];
/** Flower -> [layer, column, row from the foot] of a quarter of it. */
export const FLOWER={ball:['bloomA',0,0],open:['bloomA',1,0],spike:['bloomA',0,1],sprig:['bloomA',1,1],
  umbel:['bloomB',0,0],ray:['bloomB',1,0],lily:['bloomB',0,1],plume:['bloomB',1,1]};
export const LAYERS=['frond','fan','blade','barkRough','barkBirch','barkSmooth','barkPalm','barkPine','barkFurrow','barkRidge','barkPlate','barkPlane','barkSkin','solid',
  'crop_corn','crop_sorghum','crop_soybean','crop_grain','crop_cotton','crop_vegetable','crop_vineyard','crop_hay',
  ...['corn','sorghum','soybean','grain','cotton','vegetable','vineyard','hay'].map(k=>'cropMass_'+k),'cropLeaf',
  ...HERBS.map(k=>'herb_'+k),...LEAVES.map(k=>'twig_'+k),...LEAVES.map(k=>'bough_'+k)];
export const LAYER=Object.fromEntries(LAYERS.map((n,i)=>[n,i]));
export const OPAQUE=new Set([...LAYERS.filter(n=>n.startsWith('bark')),'solid']);
