import {cropForms} from './crop-forms.js';
// Every plant form and its geometry tiers (pure). FORM_SIZE in species.js holds
// the nominal sizes; instances scale from them.
import {FORM_SIZE} from './species.js';
import {scaleOf} from './calibration.js';
import {smooth} from './shape.js';
import {broadleafNear,growBroadleaf} from './broadleaf.js';
import {columnar,coniferNear,growConifer} from './conifer.js';
import {brush,bush,fallen,fanPalm,featherPalm,lump,rosette,joshua,saguaro,tuft} from './palms.js';

// Crown envelopes: radius fraction at height fraction t of the crown.
const round=t=>Math.sin(Math.PI*(.08+.84*t**.9))**.55;
const egg=t=>Math.sin(Math.PI*(.12+.82*t**.72))**.6;
const vase=t=>(.34+.66*smooth(0,.62,t))*(1-.42*smooth(.78,1,t));
const spread=t=>Math.sin(Math.PI*(.12+.72*t**.8))**.42;
const tall=t=>Math.sin(Math.PI*(.1+.82*t))**.5*(.82+.18*smooth(0,.4,t));
const slim=t=>Math.sin(Math.PI*(.1+.86*t**.8))**.65;
const tuftTop=t=>(.42+.58*smooth(0,.4,t))*(1-.55*smooth(.62,1,t));
const ragged=t=>(1-.72*t)*(.62+.38*smooth(0,.22,t));

const BROAD={
  maple:{base:.2,profile:round,clumps:34,clumpSize:.32,trunkRadius:.23,bark:'barkRough',twig:'twigMaple',clump:'clumpMaple',leaves:1180,twigSize:1.15,massEvery:4,seed:11},
  oak:{base:.2,profile:spread,clumps:36,clumpSize:.3,trunkRadius:.3,bark:'barkRough',twig:'twigOak',clump:'clumpOak',leaves:1140,twigSize:1.25,massEvery:4,seed:23,fork:.5,lean:.03},
  elm:{base:.24,profile:vase,clumps:34,clumpSize:.28,trunkRadius:.25,bark:'barkRough',twig:'twigFine',clump:'clumpFine',leaves:1150,twigSize:1.25,massEvery:3,droop:-.3,seed:31,fork:.38,flat:.72},
  linden:{base:.16,profile:egg,clumps:32,clumpSize:.36,trunkRadius:.19,bark:'barkSmooth',twig:'twigOval',clump:'clumpOval',leaves:1150,twigSize:1.02,massEvery:3,seed:43,fork:.78},
  birch:{base:.24,profile:slim,clumps:28,clumpSize:.36,trunkRadius:.12,bark:'barkBirch',twig:'twigBirch',clump:'clumpBirch',leaves:1050,twigSize:.88,massEvery:4,droop:-.35,seed:53,fork:.86,barkTile:.7},
  cottonwood:{base:.24,profile:tall,clumps:38,clumpSize:.3,trunkRadius:.38,bark:'barkRough',twig:'twigBirch',clump:'clumpBirch',leaves:1120,twigSize:1.35,massEvery:3,seed:61,fork:.6,barkTile:1.5},
  ornamental:{base:.18,profile:round,clumps:24,clumpSize:.36,trunkRadius:.1,bark:'barkSmooth',twig:'twigOval',clump:'clumpOval',leaves:950,twigSize:.72,massEvery:3,seed:71,fork:.45,barkTile:.6},
  liveoak:{base:.2,profile:spread,clumps:42,clumpSize:.25,trunkRadius:.38,bark:'barkRough',twig:'twigOval',clump:'clumpOval',leaves:1137,twigSize:1.42,massEvery:3,seed:83,fork:.3,flat:.7,lean:.04},
  eucalyptus:{base:.3,profile:tall,clumps:30,clumpSize:.27,trunkRadius:.27,bark:'barkSmooth',twig:'twigNarrow',clump:'clumpNarrow',leaves:1250,twigSize:1.35,massEvery:3,droop:-.5,seed:97,fork:.6,flat:.85,lean:.035},
  mesquite:{base:.2,profile:spread,clumps:28,clumpSize:.3,trunkRadius:.13,bark:'barkRough',twig:'twigPinnate',clump:'clumpPinnate',leaves:1000,twigSize:.95,massEvery:2,droop:-.15,seed:101,fork:.22,flat:.62,lean:.08,barkTile:.7},
  tallpine:{base:.62,profile:tuftTop,clumps:27,clumpSize:.33,trunkRadius:.2,bark:'barkPine',twig:'twigPine',clump:'clumpPine',leaves:820,twigSize:1.12,massEvery:3,droop:.05,seed:127,fork:.95,flat:.6,lean:.012},
  pine:{base:.3,profile:ragged,clumps:36,clumpSize:.31,trunkRadius:.23,bark:'barkPine',twig:'twigPine',clump:'clumpPine',leaves:1150,twigSize:1.08,massEvery:3,droop:.12,seed:113,fork:.96,flat:.56,lean:.012,tier:9},
};
const CONIFER={
  spruce:{base:.04,whorls:27,perWhorl:8,taper:.86,slope:-.36,tipLift:.36,boughWide:.78,trunkRadius:.17,bark:'barkRough',twig:'twigSpruce',clump:'clumpSpruce',seed:131,midStep:1},
  fir:{base:.14,whorls:36,perWhorl:8,taper:.74,slope:-.5,tipLift:.24,boughWide:1,trunkRadius:.42,bark:'barkPine',twig:'twigCedar',clump:'clumpCedar',seed:149,midSkirt:4,barkTile:1.6},
};

function broad(name) {
  const [H,R]=FORM_SIZE[name];
  return {near:broadleafNear(growBroadleaf({...BROAD[name],H,R}))};
}
function conifer(name) {
  const [H,R]=FORM_SIZE[name];
  return {near:coniferNear(growConifer({...CONIFER[name],H,R}))};
}
// One model whose cards thin out with distance (glsl.js vegGrown); only solid lumps keep a second, coarser model.
const two=near=>({near});
const lumps=(near,far)=>({near,far});

const BUILD={
  ...Object.fromEntries(Object.entries(cropForms()).map(([k,v])=>[k,v.build])),
  cypress(H,R) {
    const s={H,R,seed:163,bark:'barkRough'};
    return {near:columnar(s,150,.19,'twigCedar')};
  },
  featherpalm(H,R) {
    return {near:featherPalm({H,R,crownY:H*.8,trunk:.2,fronds:30,seed:173,fill:[]},2)};
  },
  fanpalm(H,R) {
    return {near:fanPalm({H,R,crownY:H*.88,trunk:.19,fronds:54,seed:181,fill:[]},2)};
  },
  joshua:(H,R)=>lumps(joshua(H,R,8,28),joshua(H,R,4,10)),
  saguaro(H,R) {
    return {near:saguaro({H,R,seed:191,fill:[]},2)};
  },
  boxwood:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.5,seed:3,layer:'shrub',size:.62},90)),
  shrub:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.54,seed:5,layer:'shrub',size:.8,stems:5,lumpy:.34},110)),
  juniper:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.42,seed:7,layer:'twigCedar',size:.8},80)),
  hedge:(H,R)=>two(bush({rx:R,ry:H*.5,rz:.42,y:H*.5,seed:9,layer:'shrub',size:.6,box:1},96)),
  sapling:(H,R)=>two(bush({rx:R,ry:H*.44,rz:R,y:H*.55,seed:13,layer:'twigFine',size:1.1,stems:4,lumpy:.5},88)),
  // Brush, brambles and young growth closing the foot of a wood: one wide piece to about two metres of its edge.
  thicket:(H,R)=>two(brush({H,R,seed:33,layer:'clumpFine',size:1.12,stems:9,cards:54,arch:.3,low:.12,deep:.85})),
  // Young stems standing up through it, and bramble canes that bow over beside it.
  whips:(H,R)=>two(brush({H,R,seed:41,layer:'twigFine',size:.86,stems:8,cards:46,arch:.08,low:.3,wood:.014})),
  bramble:(H,R)=>two(brush({H,R,seed:43,layer:'clumpOval',size:.8,stems:12,cards:56,arch:.95,low:.15,wood:.009})),
  // The thorn brush of dry warm country: many crooked stems and a thin crown of leaflets, down to the ground.
  thornbrush:(H,R)=>two(brush({H,R,seed:47,layer:'clumpPinnate',size:1.08,stems:10,cards:58,arch:.42,low:.1,wood:.024})),
  deadfall:(H,R)=>two(fallen({H,R,seed:37})),
  creosote:(H,R)=>two(bush({rx:R,ry:H*.5,rz:R,y:H*.52,seed:15,layer:'clumpPinnate',size:.95,stems:6},58)),
  bunchgrass:(H,R)=>two(tuft({r:R,h:H,seed:17,layer:'grass',cards:16})),
  flowers:(H,R)=>two(tuft({r:R,h:H,seed:19,layer:'flower',cards:9,lean:.5,wide:.75})),
  fern:(H,R)=>two(tuft({r:R,h:H,seed:21,layer:'twigPinnate',cards:13,lean:.8,wide:.85})),
  agave:(H,R)=>two(rosette({r:R,h:H,seed:23,blades:30,width:.2})),
  yucca:(H,R)=>two(rosette({r:R,h:R,seed:25,blades:44,width:.07,up:-.3,stem:H*.5})),
  barrel:(H,R)=>lumps(lump({r:R,h:H*.9,seed:27,rough:.03,ribs:10,leaf:1},7,30),lump({r:R*scaleOf('barrel','far'),h:H*.9,seed:27,rough:.03,leaf:1},4,9)),
  mulch:(H,R)=>lumps(lump({r:R,h:H,seed:31,rough:.2,leaf:1},4,14),lump({r:R*scaleOf('mulch','far'),h:H,seed:31,rough:.2,leaf:1},3,9)),
  rock:(H,R)=>lumps(lump({r:R,h:H*.8,seed:29,rough:.42},6,12),lump({r:R*scaleOf('rock','far'),h:H*.8,seed:29,rough:.42},3,7)),
};
/** Linear multipliers for forms drawn with the neutral texture. */
export const FORM_TINT={saguaro:[.3,.42,.2],barrel:[.34,.44,.2],rock:[.7,.66,.62],mulch:[.15,.088,.05],flowers:[.62,.62,.62],bunchgrass:[.72,.74,.66]};

/** {near, far?} vertex arrays for one form: far only for solid lumps and crops. */
export function buildForm(name) {
  if (BROAD[name]) return broad(name);
  if (CONIFER[name]) return conifer(name);
  return BUILD[name](...FORM_SIZE[name]);
}
