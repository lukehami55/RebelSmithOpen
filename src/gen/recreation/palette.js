// Kit palettes and colour classes. Observed colours only ever pick an entry here.

// Playground and equipment schemes: [posts, deck, slide, roof, panel, accent]. A vertex slot of 1..6 reads these.
export const SCHEMES=[
  ['#1f4e8c','#4c5157','#c8281e','#1f4e8c','#f0b323','#c8281e'],   // 0 primary blue / red / yellow
  ['#5b4636','#4a4d4c','#2f6b3c','#2f6b3c','#c9b48a','#8a5a33'],   // 1 natural brown / green / tan
  ['#3d4348','#54585c','#1b87a8','#35a0bd','#8fc442','#e07b24'],   // 2 grey / teal / lime
  ['#e8e6e0','#565b61','#6b3fa0','#6b3fa0','#36a6a0','#f2c230'],   // 3 white / purple / teal
  ['#20573a','#4c5157','#d4a11e','#c2532a','#d4a11e','#20573a'],   // 4 green / yellow / orange
  ['#9a1f2b','#4a4d52','#23478f','#9a1f2b','#e3ded2','#23478f'],   // 5 red / navy / cream
  ['#29568f','#50555a','#3f9ad0','#29568f','#66b245','#f0b323'],   // 6 blue / sky / green
  ['#b4a58c','#5a5750','#a9552f','#7d8f63','#b4a58c','#5f7a86'],   // 7 desert tan / rust / sage
  // Site furniture
  ['#22262a','#22262a','#22262a','#22262a','#22262a','#22262a'],   // 8 black
  ['#1d4a36','#1d4a36','#1d4a36','#1d4a36','#1d4a36','#1d4a36'],   // 9 park green
  ['#5d4a38','#5d4a38','#5d4a38','#5d4a38','#5d4a38','#5d4a38'],   // 10 brown
  ['#8e959a','#9aa0a4','#a7adb0','#b9bec0','#9aa0a4','#8e959a'],   // 11 galvanised
  // More playgrounds
  ['#7a6a55','#50504c','#d8862b','#9c3b28','#d8b26a','#2f6f6a'],   // 12 bronze / orange / brick
  ['#2b2f34','#54585c','#c9d02f','#d7432f','#35a0bd','#f0862a'],   // 13 black / lime / red / sky
  ['#efe9dc','#5a5f63','#2f9e96','#e2b23a','#e2b23a','#d8572f'],   // 14 ivory / teal / gold
  ['#17324f','#4c5157','#e0a526','#1c7a4f','#e0a526','#1c7a4f'],   // 15 navy / gold / green
  ['#31363b','#55595d','#2757a8','#d7342c','#f2c61f','#2757a8'],   // 16 graphite / blue / red
  ['#7c8288','#55595d','#e36f1e','#e36f1e','#6bb5d8','#2b3136'],   // 17 silver / orange / sky
  // Range targets (the rim is the last slot)
  ['#e8e6e0','#565b61','#e8e6e0','#e8e6e0','#e8e6e0','#eae8e2'],   // 18 white
  ['#565b61','#565b61','#6b3fa0','#6b3fa0','#565b61','#6b3fa0'],   // 19 purple
  ['#363635','#52493f','#744c32','#684832','#bca179','#4c6143'],   // 20 timber
  ['#292a28','#4a4846','#313333','#242525','#927d60','#768070'],   // 21 charcoal
  ['#504452','#47484b','#bc6889','#d782a6','#90779a','#ede1dc'],   // 22 rose
  ['#1e4937','#4a4846','#215540','#284b38','#978461','#d0be95'],   // 23 spruce
];
/** Schemes a play set may wear. */
export const PLAY_SCHEMES=[0,1,2,3,4,5,6,7,12,13,14,15,16,17,20,21,22,23];
export const SCHEME={black:8,green:9,brown:10,steel:11};

// Equipment-specific classes: don't change what a dark court, tree or roof means.
export function playColour(rgb) {
  const [r,g,b]=rgb,l=lightness(rgb),chroma=Math.max(r,g,b)-Math.min(r,g,b);
  if (chroma<12) return l<83?'black':null;
  const h=hueOf(r,g,b);
  if (h>=310 && h<354 && r>b && b>g+7 && l>72) return 'pink';
  if (h>=12 && h<50 && l<123 && r-b>=17) return 'brown';
  if (h>=73 && h<166 && g>r+5 && g>b+4) return 'green';
  const cls=colourClass(rgb);
  return /^(red|blue|yellow|orange|purple|teal)$/.test(cls)?cls:null;
}

export const playSlots=SCHEMES.map(s=>s.map(hex=>playColour(hex.slice(1).match(/../g).map(x=>parseInt(x,16)))));

/** Hue class of an sRGB colour (0..255). Survey imagery is hazy, so thresholds sit low. */
export function colourClass([r,g,b]) {
  const max=Math.max(r,g,b),min=Math.min(r,g,b),sat=(max-min)/(max+1),l=r*.21+g*.72+b*.07;
  if (l<42) return 'dark';
  if (sat<.085) return l>185?'white':l<88?'black':'grey';
  const h=hueOf(r,g,b);
  if (h<20 || h>=330) return sat>.14?'red':'brown';
  if (h<48) return sat>.42 && l>120?'orange':'tan';
  if (h<68) return sat>.3?'yellow':'tan';
  if (h<165) return 'green';
  if (h<198) return 'teal';
  if (h<255) return 'blue';
  return 'purple';
}
export function hueOf(r,g,b) {
  const max=Math.max(r,g,b),d=max-Math.min(r,g,b);
  if (!d) return 0;
  const h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;
  return (h*60+360)%360;
}
export function lightness(c) {return c[0]*.21+c[1]*.72+c[2]*.07;}

// --- Ground finishes -------------------------------------------------------
// code picks a pattern in the surface material; rgb is linear reflectance.
const hexOf=c=>c.map(q=>{const v=q/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}),hex=h=>hexOf([1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
export const PATTERN={acrylic:0,asphalt:1,concrete:2,pavers:3,brick:4,flagstone:5,soil:6,chips:7,rubber:8,sand:9,turf:10,mown:11,gravel:12,wood:13,tile:14,fairway:15,putting:16,teebox:17,golfRough:18,pea:19};
// Swatches are picked by eye on a lit screen; ground in full sun reflects rather less, and weather greys it.
const F=(h,p)=>paint(hex(h),p);
function paint(c,p) {
  const l=c[0]*.21+c[1]*.72+c[2]*.07,k=.5+.22*Math.min(1,Math.max(0,(.16-l)/.14)),grey=p==='acrylic' || p==='rubber'?.16:.06;
  return {rgb:c.map(v=>(v+(l-v)*grey)*k),code:PATTERN[p]};
}
export const FINISHES={
  'acrylic-green':F('#4e7a5c','acrylic'),'acrylic-lightgreen':F('#729a7d','acrylic'),'acrylic-darkgreen':F('#33553f','acrylic'),'acrylic-blue':F('#3d62a0','acrylic'),
  'acrylic-lightblue':F('#5f8fb4','acrylic'),'acrylic-red':F('#94463c','acrylic'),'acrylic-purple':F('#5d5387','acrylic'),
  'acrylic-teal':F('#3f7f80','acrylic'),'acrylic-grey':F('#80837f','acrylic'),'acrylic-tan':F('#a58e6b','acrylic'),
  asphalt:F('#56575a','asphalt'),concrete:F('#a9a59b','concrete'),
  // (roads-y3 islands) Street islands and medians poured like the walks beside them (ground-materials.js concrete, tone ~.41).
  'kerb-concrete':F('#e6e2d8','concrete'),cooldeck:F('#c2b59c','concrete'),pavers:F('#9a8570','pavers'),'pavers-grey':F('#b5aea2','pavers'),
  brick:F('#8b5443','brick'),flagstone:F('#9c9080','flagstone'),gravel:F('#9a9080','gravel'),woodDeck:F('#8a6a4a','wood'),
  'clay-green':F('#5c7263','soil'),'clay-red':F('#a2573a','soil'),
  'infield-tan':F('#c3ad88','soil'),'infield-pale':F('#e0d2b6','soil'),'infield-red':F('#a4694a','soil'),'infield-brown':F('#8c6b4f','soil'),
  woodchips:F('#a38163','chips'),'woodchips-aged':F('#a48e7d','chips'),'woodchips-pale':F('#bca99b','chips'),
  'woodchips-blond':F('#cdb49c','chips'),'woodchips-bleached':F('#dcc6ad','chips'),
  playsand:F('#d6ba90','sand'),'playsand-ochre':F('#b79a69','sand'),peagravel:F('#bcb3a6','pea'),
  'peagravel-light':F('#cdbba5','pea'),'peagravel-brown':F('#9d8975','pea'),
  'rubber-sand':F('#e0cfb6','rubber'),'rubber-black':F('#34363a','rubber'),'rubber-blue':F('#527da0','rubber'),'rubber-green':F('#4c7a50','rubber'),
  'rubber-red':F('#8e4338','rubber'),'splash-blue':F('#4f86b0','rubber'),'splash-sand':F('#cdb68a','rubber'),'rubber-tan':F('#a88f6c','rubber'),'rubber-teal':F('#518c91','rubber'),
  'venue-rough':F('#3a7a2e','turf'),'venue-fair':F('#5c9f37','fairway'),'turf-green':F('#3d6a34','turf'),'turf-dark':F('#2f5530','turf'),'turf-light':F('#5b8a3f','turf'),
  'turf-teal':F('#2c8a7e','turf'),'turf-red':F('#a8322a','turf'),'turf-yellow':F('#d6b22a','turf'),'turf-blue':F('#2f5fa8','turf'),'turf-white':F('#e2e2da','turf'),'turf-orange':F('#d4702a','turf'),'turf-purple':F('#6a4a9a','turf'),'turf-black':F('#1e2022','turf'),
  'track-red':F('#97503f','rubber'),'track-black':F('#3a3b3e','rubber'),'track-blue':F('#40618f','rubber'),'track-cinder':F('#8a7158','soil'),
  bunker:F('#d8c9a3','sand'),'beach-court':F('#d3bd92','sand'),
  green:F('#93b066','putting'),collar:F('#819a52','fairway'),fairway:F('#8a9f59','fairway'),semi:F('#788a4a','mown'),'golf-rough':F('#788a4a','golfRough'),'golf-bank':F('#667942','golfRough'),tee:F('#8aa45a','teebox'),cartpath:F('#8f8c84','asphalt'),
  pool:F('#7fc4cf','tile'),bed:F('#4d3c2c','soil'),mulch:F('#5a3f2c','chips'),rink:F('#b3b1a8','tile'),
};

/** Court acrylic from a colour class and lightness. */
export function courtFinish(cls,l,fallback='acrylic-green',rgb=null) {
  // Survey haze pushes court blue toward cyan: a teal that is bluer than it is green is blue paint.
  if (cls==='teal' && rgb && rgb[2]>rgb[1]+4) cls='blue';
  return {green:l<95?'acrylic-darkgreen':l>138?'acrylic-lightgreen':'acrylic-green',blue:l>165?'acrylic-lightblue':'acrylic-blue',teal:'acrylic-teal',purple:'acrylic-purple',red:'acrylic-red',
    brown:'acrylic-red',orange:'acrylic-red',tan:'acrylic-tan',yellow:'acrylic-tan',grey:'acrylic-grey',black:'asphalt',white:'concrete',dark:'asphalt'}[cls] ?? fallback;
}
export const linear=hex;
export const PAINT={white:[.62,.62,.6],chalk:[.56,.57,.53],gold:[.62,.42,.06],soil:[.2,.15,.095],yellow:[.85,.6,.1],blue:[.1,.2,.5],black:[.03,.03,.035],orange:[.75,.25,.05],green:[.1,.3,.15],lime:[.45,.62,.12],
  red:[.5,.07,.05],grey:[.25,.25,.25],hole:[.01,.01,.01]};

/**
 * A finish by its name. 'soil@r@g@b' is ball-field dirt of the colour the picture has there (0..255), kept to what such dirt is:
 * from pale tan to red-brown, never grey, green or white.
 */
export function finishOf(name) {
  if (!String(name).startsWith('soil@')) return FINISHES[name];
  const [r,g,b]=hexOf(String(name).split('@').slice(1).map(Number)),red=clamp(r/g,1.14,2.4),blue=clamp(b/g,.45,.76),l=clamp(r*.21+g*.72+b*.07,.16,.56),k=l/(red*.21+.72+blue*.07);
  return paint([red*k,k,blue*k],'soil');
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
