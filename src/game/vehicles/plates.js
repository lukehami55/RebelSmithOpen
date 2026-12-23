// Number plates: which state a place lies in, whether cars there carry one in front, the colours of its plates, and
// the letters, drawn once into a small sheet that the skin shader reads. The colours are general ones (a ground, an ink,
// a band); no state's drawing, slogan or seal is copied.
import * as THREE from 'three';

// The lower 48 on a grid of a fifth of a degree from 125 W, 49.6 N, row by row: a letter for the state, then how many cells.
// Worked out from the Census Bureau's state outlines (public domain).
const NAMES='ALARAZCACOCTDCDEFLGAIAIDILINKSKYLAMAMDMEMIMNMOMSMTNCNDNENHNJNMNVNYOHOKORPARISCSDTNTXUTVAVTWAWIWVWY',GRID='V893t29L5Y60a34V164t31L5Y60a34V164t31L5Y60a34V156t39L5Y60a34V156t39L5Y60a34V41U115t39L5Y60a35V39U117t38L6Y59a35V157t37L6Y59a36V42U95T19t37L7Y58a36V41U95T21t36L9Y56a36V30u9U96T22t36L10Y55a36V27u9U98T23t36L12Y53a36V23u10U101T23t36L13Y52a36V23u10U100T24t36L13Y52a37V22u11U98T26j5t30L13Y52a37V22u16U93T26j6t16j14L12Y52n37V20u22U89T26j6t6jt3j21L10Y53n36V20u25U86T27j37L11YL2Y49n36V20u25U4uU80T28j37L14Y49n38V18u25U3u9U69c3T29j36L16Y48n38V18u26Uu6U73c3T28j37L17Y12w35n38V18u33U54g10s9c3T28j36L20Y10w35n38V18u32U54g11s9c3T28j35L21Y3L6Yw35n38V21u29U53g12s9c3T28j35L31w35n38V22u28U51g14s7c5T28j36L30w35n38V24u25U51g15s7c5T28j36L30w35n38V25u24U51g15s6c6T28j36L30w35n38V26u23U52g14s6c6T27j37L30w35n37K12V8K7u23U50g17s4c7T27j37L30w35n37K27u24U36g30s4c7T26j38L30w35n38K26u24U36g30s4c8T25j38L30w35b28n9K27u25U36g29s3c34j38L30w35b36nK28u24U35g30R9cR27j38L30w35b38K29M6u15U35g30R39j37L30w35b38K30M20U32kg32R39j37L30w35b39K30M18U31k3g32R40D21f30q15w35b39K30M17U28h3k27g9F8l2R30D21f30q15w35b40K28M16N12Uh20k28g7F9l3R29D21f30q15w35b40K27M15N14h21k28g7F9l3R29D21f30q15w35b40K25M17N14h21k29dg5F9l5R27D21f30q15w35b41K24M17N14h21k28d4g3F5g5l31D21f30q25E35b31K24M17N14h21k28d5g42D22f30q25E35b31K23M18N14h21k27d6g42D22f30q25E35b32W20KM19N14h21k28d5g42D22f30q25E35b32W21M19N14h21k29d46D22f30q25E35b33W19M20N14h20vk29d48D20f30q25E35O34W19M19N14h20vk27d50D20f30q25E35O35W19M18N14h20v7S18H2d52D19f30q25E35O35W20M17N14h19v8S2v6S10Hd53D19f30q25E35O36W20M16N14h16v16r2vrS9H2d52D19f30q25E35O37W19M16N14Ph14v17r5S8H4d50D20f29q25E35O37W22M13N14P3h10v17r9S6H4d51D20f28q25E35O37W22M13N11P8h8v16r10S6H56D21f26q25E35O37W22M13N11P14hv16r10S8H56D21f25q25E35O37W21M13N10P16v14r14S64D21f24q25E35O37W22M11N8PNP17v13r17S63D22f22q25E35O37W24M9N2PN2PNP21v11r20S2r60D22f21q25E35O37W25M7P30v10r82D24f19q25E35O37W26M6P31v8r84D24f18q25E35O37W26M5P30r3v4r87D25f17q25E35O37W26MP33r96D26f15C25e30i42W27P31r99D26f14C25e30i42W27P29r101D27f13C25e30p5i37W26o5Po33Z92D29f11C25e30p15i27B23W2o39Z94D29f7CfC26e30p15i27B22W3o36Z98D29f6C28e30p15i27B24o35Z101D29f5C28e30p15i28B23o33Z104D30f3C28e30p15i28B22o31Z108D30f2C28e30p15i28B22o30Z110D30fC28e30p15i28B21o29Z8m9Z95D31C28e30p15i28B20X11A13J12m12Z95D31C27e30p15i28B19X12A13J11m19Z89D31C27e30p16i27B19X12A13J13m18Z93D27C26e30p19i24B18X13A14J13m19Z86D31C27e30p22ipi19B18X13A14J14m19Z86D29C28e30p27i3pi5pi2pi3B17X14A14J15m19Z95D19C28e30p42iB17X14A14J16m112D20C28e30p45B14X15A14J17m106D24C29e30p45B14X14A16J17m116D14C28e30p45B14X14A16J18m109D21C27e30p45Q14X14A16J19m114D13C29e30p45Q15X13A16J19m115D12C29e30p45Q15X13A17J19m128C27e30p45Q15X13A17J19m131C24e30p45Q15X13A17J20m133C21e12p63Q14X14A16J157C18e12p64Q12X15A16J161C14e13p63Q11X16A17J163C11e15p62Q10X16A17J190p61Q10X16A17J191p60Q19X7A4I13J193p58Q19X7A5I14J13I179p56Q20X7A5I26JI180p55Q21X6A5I207p55Q40I199p55Q41I199p54Q42I199p59Q46I190p64Q41I191p64Q39I206p90I205p89I206p88I206p88I207p86I209p85I210p85I210p84I210p85I209p85I210p85I210p84I210p85I210p85I212p83I215p79I2136';
const CODE='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',WIDE=294,TALL=126;
let cells=null;
function grid() {
  if (cells) return cells;
  cells=new Uint8Array(WIDE*TALL);
  let at=0;
  for (const [,c,n] of GRID.matchAll(/([A-Za-z])(\d*)/g)) {const k=n?+n:1;cells.fill(CODE.indexOf(c),at,at+k);at+=k;}
  return cells;
}
/** The state a place lies in, by its two letters; a coarse answer near a border. */
export function stateAt(lat,lon) {
  if (lat>51 && lon<-129) return 'AK';
  if (lat<23 && lon<-154) return 'HI';
  const i=Math.floor((lon+125)*5),j=Math.floor((49.6-lat)*5);
  if (!(i>=0 && j>=0 && i<WIDE && j<TALL)) return '';
  const k=grid()[j*WIDE+i];
  return NAMES.slice(k*2,k*2+2);
}
// Where only the rear carries one.
const REAR=new Set('AK AL AR AZ DE FL GA IN KS KY LA MI MS NC NM OH OK PA SC TN UT WV'.split(' '));
// Ground, ink and band in linear colour; where the band lies: 1 the top, 2 the foot, 3 both, 0 none.
const WHITE=[.72,.74,.75],SCHEMES=[
  [WHITE,[.012,.03,.16],[.03,.09,.36],0],      // white, dark blue
  [WHITE,[.012,.03,.16],[.045,.17,.42],1],     // a blue head
  [WHITE,[.012,.05,.03],[.02,.12,.06],2],      // green
  [WHITE,[.02,.02,.022],[.32,.03,.03],1],      // black, a red head
  [[.5,.62,.72],[.01,.03,.12],[.62,.68,.7],2], // pale blue
  [[.74,.5,.09],[.01,.018,.05],[.012,.03,.12],1], // gold
  [[.7,.66,.46],[.02,.02,.022],[.6,.28,.06],2],  // cream and sand
  [WHITE,[.02,.02,.022],[.04,.2,.12],3],
];
const SCHEME={AZ:6,NM:5,NY:0,NJ:6,MN:4,CO:2,VT:2,NH:2,WA:4,OR:4,UT:6,NV:4,CA:0,TX:7,FL:2,GA:0,OH:1,IN:1,MI:1,IL:4,WI:3,IA:4,MO:1,PA:1,VA:0,MD:3,NC:3,SC:4,TN:4,KY:4,AL:6,MS:6,LA:0,AR:1,OK:4,KS:4,NE:0,SD:4,ND:4,MT:4,ID:3,WY:6,DE:5,CT:4,RI:4,MA:3,ME:4,WV:1,DC:1,AK:5,HI:4};
export const schemeOf=state=>SCHEMES[SCHEME[state] ?? 0];
export const frontPlate=state=>!REAR.has(state);

/** Shared by every vehicle material: the letters, and the colours of here. */
export const plateUniforms={uLetters:{value:null},uPlateGround:{value:new THREE.Vector4(...WHITE,1)},uPlateInk:{value:new THREE.Vector4(.012,.03,.16,0)},uPlateBand:{value:new THREE.Vector3(.03,.09,.36)}};
let here='';
/** Plates of the place at hand (render/environment.js place). */
export function platesOf(lat,lon) {
  const s=stateAt(lat,lon);
  if (s===here) return;
  here=s;
  const [ground,ink,band,where]=schemeOf(s);
  plateUniforms.uPlateGround.value.set(...ground,frontPlate(s)?1:0);
  plateUniforms.uPlateInk.value.set(...ink,where);
  plateUniforms.uPlateBand.value.set(...band);
}
/** Ten digits and twenty-two letters, eight to a row, white on black. One pixel of grey where there is no canvas (tests). */
export function letters() {
  if (plateUniforms.uLetters.value) return plateUniforms.uLetters.value;
  let t;
  if (typeof document==='undefined') t=new THREE.DataTexture(new Uint8Array([90,90,90,255]),1,1);
  else {
    const c=document.createElement('canvas'),g=c.getContext('2d'),w=32,h=64;
    c.width=w*8;c.height=h*4;
    g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);
    g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='700 58px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,sans-serif';
    [...'0123456789ABCDEFGHJKLMNPRSTVWXYZ'].forEach((q,i)=>{
      g.save();g.translate((i%8+.5)*w,(Math.floor(i/8)+.53)*h);
      g.scale(Math.min(1,(w-6)/g.measureText(q).width),1);g.fillText(q,0,0);g.restore();
    });
    t=new THREE.CanvasTexture(c);
    t.anisotropy=4;
  }
  t.needsUpdate=true;
  return plateUniforms.uLetters.value=t;
}
/** GLSL: the plate's own face. p: 0..1 across (left to right as read) and up; seed: this car's; px: a pixel in plate widths. */
export const PLATE_PARS=/* glsl */`
uniform sampler2D uLetters;uniform vec4 uPlateGround,uPlateInk;uniform vec3 uPlateBand;
flat varying float vPlateSeed;
vec3 plateFace(vec2 p,float seed,float px) {
  // One car in nine is from somewhere else.
  float far=step(.89,fract(seed*7.31));
  vec3 ground=mix(uPlateGround.rgb,mix(vec3(.72,.74,.75),vec3(.55,.64,.7),step(.5,fract(seed*3.7))),far),ink=mix(uPlateInk.rgb,vec3(.02,.03,.09),far),band=mix(uPlateBand,vec3(.03,.16,.1),far);
  float where=mix(uPlateInk.w,1.,far),top=step(.5,where)*step(.5,abs(where-2.)),foot=step(1.5,where);
  float e=max(px*2.,.004);
  vec3 c=mix(ground,band,.8*top*smoothstep(.8-e,.8+e,p.y));
  c=mix(c,band,.7*foot*(1.-smoothstep(.17-e,.17+e,p.y)));
  // The state's name and a line of small print, too small to be read: marks of the right size.
  float name_=step(abs(p.x-.5),.19)*step(abs(p.y-.895),.035)*step(.3,fract(p.x*23.)),print_=step(abs(p.x-.5),.15)*step(abs(p.y-.09),.022)*step(.36,fract(p.x*37.));
  c=mix(c,mix(ink,vec3(.72),top*.9),name_*.8);c=mix(c,mix(ink,vec3(.72),foot*.8),print_*.7);
  // Month and year stickers in the upper corners.
  vec2 s=vec2(abs(p.x-.5)-.4,p.y-.87);
  c=mix(c,mix(vec3(.6,.05,.03),vec3(.05,.2,.5),step(.5,fract(seed*13.1))),step(abs(s.x),.045)*step(abs(s.y),.07)*step(.45,fract(seed*5.7)));
  // Seven characters: three letters and four figures, or the other way about.
  float x=(p.x-.07)/.86*7.,k=floor(x),y=(p.y-.23)/.5;
  if (x>0. && x<7. && y>0. && y<1.) {
    bool lead=fract(seed*2.17)<.6;
    float h=fract(sin(seed*91.7+k*37.3)*4375.85),n=(lead?k<3.:k>3.5)?10.+floor(h*21.99):floor(h*9.99);
    vec2 uv=(vec2(mod(n,8.),3.-floor(n/8.))+vec2(clamp((fract(x)-.5)*.94+.5,.02,.98),clamp(y*.92+.04,.02,.98)))/vec2(8.,4.);
    float lod=log2(max(1.,px*7./.86*32.));
    c=mix(c,ink,textureLod(uLetters,uv,lod).r);
  }
  // Four bolts, a pressed edge.
  vec2 b=vec2(abs(p.x-.5)-.41,abs(p.y-.5)-.36);
  c=mix(c,vec3(.3),1.-smoothstep(.016,.02+e,length(b*vec2(2.,1.))));
  return c;
}
`;
