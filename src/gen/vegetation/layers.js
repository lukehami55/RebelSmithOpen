// Layer order of the vegetation texture arrays (shared by geometry and painters).
export const LAYERS=['twigMaple','twigOak','twigOval','twigFine','twigBirch','twigNarrow','twigSpruce','twigPine','twigCedar','frond','fan','twigPinnate',
  'clumpMaple','clumpOak','clumpOval','clumpFine','clumpBirch','clumpNarrow','clumpSpruce','clumpPine','clumpCedar','clumpPinnate',
  'shrub','grass','flower','blade','barkRough','barkBirch','barkSmooth','barkPalm','barkPine','solid'];
export const LAYER=Object.fromEntries(LAYERS.map((n,i)=>[n,i]));
export const OPAQUE=new Set(['barkRough','barkBirch','barkSmooth','barkPalm','barkPine','solid']);
