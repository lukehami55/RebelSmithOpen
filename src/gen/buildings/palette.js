// Every colour a wall or roof can have. Observations only choose an entry. No wall but glass is darker than a tenth: in its own
// shade it would read as a hole.
export const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
export const rgb=hex=>[1,3,5].map(i=>linear(parseInt(hex.slice(i,i+2),16)/255));
const list=text=>text.trim().split(/\s+/).map(rgb);

export const WALLS={
  // Lap, shake, batten and panel siding: whites and creams, greys, taupes, greens, blues, deep tones.
  siding:list('#e3e0d8 #d9d4c7 #d6cdb8 #cfcabd #c8bfa9 #bfb39a #b9b4a6 #b8bdb9 #a9a89f #a69a86 #9aa39b #93a0a3 #8f9290 #8a8478 #7f8b8f #6f7678'),
  // Deep and saturated: slate, olive, brown, taupe, blue-grey, sage, tan-brown, then the period greens, blues, reds, charcoal,
  // rust brown, ochre, mid blue and dark brown. All of them weathered: paint in the open is paler and duller than on its chart, and the
  // sky adds blue to the blues.
  sidingDeep:list('#646f74 #636b5c #75594e #776c5d #5b656c #7c8a80 #8c7a63 #586959 #64727f #7f5148 #5d6063 #7c6249 #bfae84 #788490 #705c4d'),
  // Stained cedar and redwood, weathered grey, dark brown and barn red: the 'wood' walls of the survey.
  wood:list('#8a6a4f #7a5c45 #6b5444 #5e4a3c #9a7b5c #7d6a58 #7d7a72 #8c8778 #6f4a3a #74604e'),
  stucco:list('#e6dccd #e2d6c1 #dfd3c3 #d9c8ab #d8c7b5 #d1bfa6 #cdb994 #c9b8a0 #c4ae8f #bda98d'),
  adobe:list('#c9a27a #bd9468 #d0ad88 #b98a63 #c4a283 #a97f5c #cdb08f #b59a78'),
  stuccoLight:list('#efe6d6 #e9dfcb #e6d9c6 #e4d3b0 #e3cdb3 #dccdb5 #d8cbb6 #cfd0c4'),
  brick:list('#7f5446 #855848 #7d5144 #8f6552 #7b5b4e #805546 #94705e #785a50'),
  brickTan:list('#927c66 #8a7562 #9a8570 #7f7162'),
  // Dressed stone of churches and old institutions: limestone, sandstone, pale granite.
  ashlar:list('#c6b9a0 #cfc4ae #b9ad98 #bfb29a #c9bda9 #b3a48b'),
  stone:list('#8f877a #9a8d7b #7d776d #a3998a #85807a'),
  commercial:list('#c9c0ae #b9ad98 #d6cfc1 #a89c88 #bdb6a8 #9f9a92 #d9d2c4 #b3a48b'),
  metal:list('#b9b6ab #9fa5a4 #c8c2b2 #7f8b91 #a8a08f #8d4a3c #6f7c73 #c9c4b6'),
  barn:list('#7a3a30 #8b8478 #d9d4c7'),
  panel:list('#8e9294 #666a6e #b4b5b1 #5a5f64 #9c978c'),
  // Grey (2), teal (2), navy (2), bronze, near black, silver: what tinted and coated panes look like with little sky in them.
  glass:list('#4f5a5e #5b5f62 #2f5350 #40646a #2c3852 #3d4c60 #4b3e33 #282b2f #7f898d'),
  // Polished and flamed granite of office towers: pink, rose brown, brown, warm and cool grey.
  granite:list('#a98d80 #94766a #7b665c #8d857d #6f6c6a #b5a092'),
  concrete:list('#b3ada2 #a7a39b #b8b2a6'),
  foundation:list('#8d8a84 #9a968e #7f7d79'),
};
/** Walls of shop fronts by family: red brick, brown, buff and yellow, white, grey, dark, painted. */
export const FRONTS=['#8c4536 #9c5a3f #a8705a #93503d #7f4538 #a5614a','#6b5243 #5f4a3c #7a6150 #70563f','#c2a27a #b8966b #cbb18c #a98d68 #c9a873 #b59f80 #d1bd98','#e6e2d8 #dedad0 #ece7db #d8d6cf','#9a9b98 #85888a #a9a8a3 #73777a','#4a4d50 #545250 #43474c #5a5652',
  '#8a9a80 #6f8a9c #5f8583 #6b7f5c #7d93a8 #a9b59a'].map(list);
export const ROOFS={
  shingle:list('#3a393a #454140 #4a4744 #4d4640 #54504c #575049 #5e564d #66594c #6a6158 #54585c #5f5a58 #4f4238 #746d64 #7f7870 #6d5f50 #424b54 #3f4a43 #633f37 '+
    // Light shingles: greys, tans, then the near white of hot places.
    '#89857e #949089 #a19d96 #b0aca5 #c0bcb5 #887a67 #978873 #a89a85 #b8ab97 '+
    // Steps between the commonest weathered greys and browns: whole subdivisions lie within a few shades of each other.
    '#6f675e #797269 #7c7872 #847d75 #7c7061 '+
    // Blue and green greys.
    '#5c6369 #6a7177 #6b716d #7a8187 #7c827e #8a9299 #9ba3ab '+
    // Greys of no colour, and the browns and tans between the darkest and the palest.
    '#4b4b4b #545352 #5c5b5a #646361 #6b6a68 #737270 #7b7a78 #838280 #8b8a87 #9b9a97 #ababa7 #5a473b #6f5a49 #7a6452 #85715e #8f7f6c'),
  tile:list('#a2674a #9a6b50 #8c5a44 #ab7a5c #95705a #8f8274 #9b8069 #8a7a6c #a58a70 #7e776f #c9a994 #c2a08a #d0b8a4 #b99a86 #b3a394 #5f4638 #6f5140 #cbc3b7 #dad3c8 #b0a59a #a68b7c #bfae9c #84705f '+
    // The blends of red, peach and orange that most of the tracts of the south-west were given.
    '#c08a72 #b87a60 #cc9a80 #c79a88 #b5806a #a87a68 #c9875f #d2a68c #a98376 #9c766a #ba9688 #c4a498 #b69a8e'),
  // Painted metal: greys first, then the reds, greens and blues that stand out from above.
  seam:list('#8f9391 #6c7072 #4a4f50 #a5a59d #7a3f34 #3f5a4c #55626b #b5b2a6 #34599c #8c3a34 #4a6f9c #2f6b4a #6d4a38 #b0a48a #c7c8c4 #d8d9d5'),
  // Metal of homes: also charcoal, black and bronze. No blue: blue paint that is sure is matched elsewhere, the rest is grey.
  seamHome:list('#8f9391 #6c7072 #4a4f50 #a5a59d #7a3f34 #3f5a4c #5f6263 #b5b2a6 #8c3a34 #6d4a38 #b0a48a #c7c8c4 #d8d9d5 #2f3133 #3a3937 #45403b #57493d #6b6257 #7c7a75'),
  membrane:list('#d8d6d0 #c9c7c1 #b5b2ab #a9a7a0 #94918a'),
  gravel:list('#8f8a82 #7f7d79 #6b6963 #a39a8b #56544f'),
};
export const TRIM=list('#f0eee8 #ebe8e0 #e6e2d8 #f3f2ee');
export const TRIM_DARK=list('#4b4640 #5a4f45 #3c3f42 #6a5f50');
// Aluminium and vinyl edges of 1960 to 1990 in bronze and brown, those since in sand and clay, and the painted edges of old boards.
export const TRIM_BRONZE=list('#4a3a2e #5a4636 #41352c #6a5642'),TRIM_SAND=list('#d8cbb2 #cbbca2 #ddd3bf #b9ab95'),TRIM_PAINTED=list('#3f4f42 #6a3430 #e6d9b6 #48545e #54433a #5c6a58 #2f3d4d');
export const DOORS=list('#5e2a27 #2c3a4a #3b463c #3a322b #553a2a #1f2326 #6a4030 #3b5057 #4a2d2a #d9d5cb');
export const SHUTTERS=list('#26302f #2d3a48 #4a2b28 #3a3f3a #2a2a2c');
export const ACCENT=list('#7a2e26 #2e4a62 #3d5a44 #8a5a2b #3a3d42 #6a4a5a #a0702e #2f5f66');

const perceived=c=>c.map(v=>Math.sqrt(Math.max(0,v)));
/** Index of the entry nearest to an observed linear colour. Lightness counts, tint counts more. */
export function nearestIndex(entries,seen,allowed=null) {
  const s=perceived(seen),sl=(s[0]+s[1]+s[2])/3;
  let best=-1,least=Infinity;
  entries.forEach((e,i)=>{
    if (allowed && !allowed.includes(i)) return;
    const p=perceived(e),l=(p[0]+p[1]+p[2])/3;
    let d=.8*(l-sl)**2;
    for (let k=0;k<3;k++) d+=((p[k]-l)-(s[k]-sl))**2*1.4;
    if (d<least) {least=d;best=i;}
  });
  return best;
}
export const nearest=(entries,seen,allowed=null)=>entries[nearestIndex(entries,seen,allowed)];
