// The crop names of the kits for the classes and tags of the sources.
// USDA NASS CDL legend. Double crops use the second planting. The
// generic grass/pasture class is ground cover, never proof of planted rows.
const groups={
  corn:[1,12,13,225,226,228,237],soybean:[5,26,241,254],cotton:[2,232,238,239],sorghum:[4,234,235,236],
  grain:[21,22,23,24,25,27,28,29,30,31,32,33,34,35,38,39,205,230,233,240],
  rice:[3],sugarcane:[45],pasture:[176],
  hay:[36,37,58,59,60,224],bare:[61],vegetable:[10,11,14,41,42,43,46,47,48,49,50,51,52,53,54,57,206,207,208,209,213,214,216,219,221,222,227,229,231,243,244,245,246,247,248,249],
  orchard:[66,67,68,71,72,74,75,76,77,204,210,211,212,215,217,218,220,223],vineyard:[69],
};
const classes=new Map(Object.entries(groups).flatMap(([name,codes])=>codes.map(c=>[c,name])));
export const cdlCrop=code=>classes.get(code) ?? null;
const NAMED=Object.entries({rice:/\brice\b|oryza/,sugarcane:/sugar[_ ]?cane|saccharum/,pasture:/pasture/,bare:/fallow|idle cropland/,corn:/maize|corn|zea mays/,soybean:/soy/,grain:/wheat|barley|cereal|grain|oats|rye/,cotton:/cotton/,sorghum:/sorghum|milo/,hay:/hay|alfalfa/,
  vegetable:/vegetable|lettuce|cabbage|carrot|onion|potato|tomato/,vineyard:/grape/,orchard:/almond|walnut|apple|peach|citrus|orange|lemon|olive|pecan|pistachio|avocado|cherry|pear/,plasticulture:/plasticulture/});
export function cropTag(tags={},raw={}) {
  const crop=String(raw.crop ?? tags.crop ?? raw.produce ?? tags.produce ?? '').toLowerCase();
  for (const [kind,pattern] of NAMED) if (pattern.test(crop)) return kind;
  return [raw.landuse,tags.class,tags.subtype].some(value=>/^(farm|farmland|cropland|agriculture)$/.test(value ?? ''))?'farmland':null;
}
