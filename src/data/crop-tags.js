// The crop names of the kits for the classes and tags of the sources.
const groups={
  corn:[1,12,13],soybean:[5],cotton:[2],sorghum:[4],grain:[21,22,23,24,25,27,28,29,30,39,205],
  hay:[36,37],bare:[61],vegetable:[42,43,46,47,48,49,50,51,52,53,54,57,206,207,208,209,213,214,216,219,221,222,227,229,243,244,245,246],
  orchard:[66,67,68,71,72,74,75,76,77,204,210,211,212,215,217,218,220,223],vineyard:[69],
};
const classes=new Map(Object.entries(groups).flatMap(([name,codes])=>codes.map(c=>[c,name])));
export const cdlCrop=code=>classes.get(code) ?? null;
const NAMED=Object.entries({corn:/maize|corn|zea mays/,soybean:/soy/,grain:/wheat|barley|cereal|grain|oats|rye/,cotton:/cotton/,sorghum:/sorghum|milo/,hay:/hay|alfalfa/,
  vegetable:/vegetable|lettuce|cabbage|carrot|onion|potato|tomato/,vineyard:/grape/,orchard:/almond|walnut|apple|peach|citrus|olive|pecan/,plasticulture:/plasticulture/});
export function cropTag(tags={},raw={}) {
  const crop=String(raw.crop ?? tags.crop ?? raw.produce ?? tags.produce ?? '').toLowerCase();
  for (const [kind,pattern] of NAMED) if (pattern.test(crop)) return kind;
  return [raw.landuse,tags.class,tags.subtype].some(value=>/^(farm|farmland|cropland|agriculture)$/.test(value ?? ''))?'farmland':null;
}
