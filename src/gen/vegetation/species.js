import {cropForms} from './crop-forms.js';
const cropBeds=cropForms();
// What grows where. Every species is one prototype form plus a leaf tint and an
// allometry (height from crown radius). Forms are built in forms.js.
import {coniferChance,UNSURE} from './kind.js';
import {withWoods} from './woods.js';
import {localRegion} from '../../core/region.js';
import {hashPoint,weighted} from '../../core/rng.js';

// Nominal size of each prototype: total height and crown radius in metres.
export const BASE_FORM_SIZE={
  maple:[13,5],oak:[14,6.2],elm:[15,6],linden:[12,3.9],birch:[11,3],cottonwood:[19,6],ornamental:[6,2.8],liveoak:[11,8],
  eucalyptus:[18,5],mesquite:[6,3.8],
  spruce:[14,2.9],pine:[17,3.8],fir:[26,3.8],cypress:[9,1.3],
  fanpalm:[10,1.9],featherpalm:[11,3.3],skyduster:[19,1.7],royalpalm:[17,3.7],coconutpalm:[14,4.4],datepalm:[11,3.6],saguaro:[6,1.1],
  boxwood:[1,.6],shrub:[1.7,1],juniper:[.6,1.1],hedge:[1.2,.62],bunchgrass:[1,.55],flowers:[.45,.4],fern:[.7,.6],sapling:[3.4,1.1],
  agave:[.8,.8],mulch:[.1,1],creosote:[1.5,1],barrel:[.6,.3],rock:[.6,.7],yucca:[1.6,.7],
};
/** Bushes, garden plants and weeds with a form of their own (bushes.js). */
export const BUSH_SIZE={arborvitae:[2.2,.5],yew:[1,.68],holly:[1,.62],privet:[1.3,.8],hydrangea:[1.1,.72],azalea:[.9,.66],rhododendron:[1.6,1],lilac:[2.4,1.15],forsythia:[1.8,1.25],burningbush:[1.7,1.05],barberry:[.8,.6],
  spirea:[.8,.64],rose:[.95,.55],reedgrass:[1.4,.55],seedgrass:[.95,.42],liriope:[.38,.32],daylily:[.75,.45],hosta:[.45,.48],palmetto:[1.4,1.15],daisies:[.7,.34],salvia:[.55,.34],lace:[1,.36],
  chicory:[.85,.32],goldenrod:[1.15,.4],sumac:[2.9,1.5],greenbrier:[1.5,1.3],sagebrush:[.95,.68],mantle:[5.4,2.7],redshoots:[6.2,2.2],vine:[4.4,2.7],youngpine:[4.2,1.5],youngfir:[3.9,1.35],cane:[3.4,1.5]};
export const FORM_SIZE={...BASE_FORM_SIZE,tallpine:[24,3.5],redoak:[17,6],pinoak:[15,4.6],ash:[14,4.8],locust:[13,5],pear:[9,3.3],crepe:[5.5,2.3],sycamore:[20,6.5],
  redmaple:[14,4.6],silvermaple:[17,6.6],whitepine:[20,4.6],ponderosa:[21,3.3],sweetgum:[16,4.2],joshua:[4.6,1.7],thicket:[2.5,1.6],deadfall:[.8,2.6],whips:[3.6,1.1],bramble:[1.35,1.7],thornbrush:[2.3,1.7],...BUSH_SIZE,...Object.fromEntries(Object.entries(cropBeds).map(([k,v])=>[k,v.size]))};
// Order is part of the far-tree packet format: append only.
export const TREES=['maple','oak','elm','linden','birch','cottonwood','ornamental','liveoak','eucalyptus','mesquite','spruce','pine','fir',
  'cypress','fanpalm','featherpalm','saguaro','tallpine','skyduster','royalpalm','coconutpalm','datepalm','redoak','pinoak','ash','locust','pear','crepe','sycamore','redmaple','silvermaple','whitepine','ponderosa','sweetgum'];
export const SHRUBS=['boxwood','shrub','juniper','hedge','bunchgrass','flowers','fern','sapling','agave','creosote','barrel','rock','yucca','mulch','joshua','thicket','deadfall','whips','bramble','thornbrush',...Object.keys(BUSH_SIZE),...Object.keys(cropBeds)];
export const PALMS=new Set(['fanpalm','featherpalm','skyduster','royalpalm','coconutpalm','datepalm']);
export const CONIFERS=new Set(['spruce','pine','fir','cypress','tallpine','whitepine','ponderosa']);
/** Conifers of an open, rounded or tiered head: a wall takes branches off one side of them as it does off a broadleaf. */
export const PINES=new Set(['pine','whitepine','ponderosa']);

// name: [form, tint (linear multiplier on the form's own leaf colour), height = a + b*radius, min, max]
export const BASE_SPECIES={
  maple:['maple',[1,1,1],[3.6,1.9],4,23],
  redmaple:['maple',[1.02,.94,.82],[3.6,1.95],4,21],
  crimson:['maple',[.82,.27,1.05],[3.2,1.8],4,15],
  ash:['linden',[.95,1.02,.9],[3.8,2.2],4,21],
  linden:['linden',[.92,1,.82],[3.6,2.1],4,20],
  pear:['linden',[.98,1.06,.8],[3,2],3.5,12],
  sweetgum:['linden',[1,1.03,.85],[4,2.4],5,24],
  tulip:['cottonwood',[1.02,1.05,.82],[6,2.5],7,29],
  oak:['oak',[.94,.95,.85],[4,1.75],5,24],
  redoak:['oak',[.9,.92,.8],[4.6,1.85],5,25],
  hickory:['oak',[1.05,1.04,.8],[5,2.1],6,25],
  elm:['elm',[.98,1,.9],[4,2],5,23],
  locust:['elm',[1.12,1.12,.82],[3.6,1.9],4.5,18],
  hackberry:['elm',[1.04,1.05,.86],[4,2],5,20],
  birch:['birch',[1.04,1.07,.86],[3.4,2.6],4,17],
  aspen:['birch',[1.08,1.12,.88],[4.2,3.2],5,19],
  alder:['linden',[.86,.94,.8],[4.5,3],5,22],
  cottonwood:['cottonwood',[1.03,1.05,.92],[6,2.2],7,28],
  sycamore:['cottonwood',[1.06,1.06,.85],[5.5,2.1],7,27],
  bigleaf:['maple',[.96,1.02,.78],[6,2.2],7,25],
  crabapple:['ornamental',[.95,.97,.9],[1.6,1.5],2.2,7],
  cherry:['ornamental',[1.02,.96,.86],[1.8,1.7],2.5,9],
  crepe:['ornamental',[1.05,1,.82],[1.8,1.7],2.5,8],
  olive:['ornamental',[1.05,1.05,1.3],[1.6,1.5],2.5,8],
  citrus:['ornamental',[.82,.9,.62],[1.4,1.3],2,5.5],
  liveoak:['liveoak',[.86,.88,.8],[3.6,.95],5,16],
  coastoak:['liveoak',[.82,.86,.84],[3.2,1],4.5,14],
  gumbo:['liveoak',[1.06,1.1,.8],[4,1.05],5,15],
  magnolia:['linden',[.7,.8,.66],[3.6,2.3],5,20],
  ficus:['maple',[.82,.92,.72],[3.4,1.5],5,17],
  mango:['maple',[.72,.82,.62],[3.4,1.5],4,15],
  jacaranda:['elm',[1.1,1,1.12],[3.2,1.6],5,14],
  pepper:['elm',[1.04,1.06,.86],[2.8,1.4],4,12],
  carob:['ornamental',[.82,.88,.76],[2.2,1.6],3,10],
  eucalyptus:['eucalyptus',[1,1,1.05],[6,2.6],8,38],
  mesquite:['mesquite',[1,1,1],[2,1.05],2.6,9],
  paloverde:['mesquite',[1.1,1.1,.78],[2.1,1.1],2.6,9],
  ironwood:['mesquite',[.86,.9,1.02],[2,1.1],2.6,9],
  sissoo:['elm',[.98,1.05,.78],[3.4,1.9],4,15],
  spruce:['spruce',[1,1,1],[2.4,3.8],3,28],
  bluespruce:['spruce',[1.08,1.16,1.5],[2.2,3.6],3,22],
  balsam:['spruce',[.9,1,.92],[2.4,4.2],3,24],
  hemlock:['fir',[1.28,1.3,1.12],[4,4.6],5,38],
  whitepine:['pine',[1.02,1.06,1.06],[4,3.3],5,30],
  redpine:['pine',[.96,.98,.86],[4.5,3.3],5,26],
  ponderosa:['pine',[1.02,1.02,.86],[5,3.5],6,32],
  loblolly:['pine',[.94,.96,.78],[7,3.6],7,31],
  slash:['pine',[1.06,1.06,.9],[7,3.4],7,27],
  aleppo:['pine',[1.02,1.04,.88],[3.4,2.4],4.5,17],
  pinyon:['ornamental',[.7,.78,.72],[1.6,1.7],2,8],
  douglas:['fir',[1.3,1.3,1.24],[6,5],7,48],
  redwood:['fir',[1.04,.98,.86],[7,5.4],8,52],
  redcedar:['fir',[1.34,1.36,1.02],[4,4.4],5,38],
  // Red cedar and the junipers: a ragged cone down to the ground, not the clipped column of a cypress.
  juniperus:['spruce',[1.02,.96,.74],[1.8,3.3],2,12],
  arborvitae:['cypress',[1.02,1.06,.8],[1.2,3.6],2,9],
  italian:['cypress',[.82,.9,.82],[2.5,6.5],4,14],
  // Palms: height is what the scan says or anything grown ones reach; the crown is the kind's own, the first figure widening crown and stem.
  fan:['skyduster',[1,1,1],[1,0],10,25],
  sabal:['fanpalm',[.98,1.02,.95],[1,0],5,14],
  queen:['featherpalm',[1,1,1],[1,0],7,14],
  royal:['royalpalm',[.94,1,.9],[1,0],11,21],
  date:['datepalm',[.96,1,1.15],[1,0],6,15],
  coconut:['coconutpalm',[1.08,1.05,.8],[1,0],8,18],
  saguaro:['saguaro',[1,1,1],[4,0],2.5,9],
};
// Keep the historic catalogue fixed as regional variants are added.
// Kinds that have a form of their own since: the form, and a tint measured against its own leaves.
const OWN_FORM={redmaple:['redmaple',[1.02,.97,.9]],ash:['ash',[1,1,.95]],sweetgum:['sweetgum',[1,1.02,.9]],hickory:['redoak',[1.06,1.05,.86]],redoak:['redoak',[.95,.96,.9]],
  locust:['locust',[1.04,1.04,.88]],jacaranda:['locust',[1.02,.94,1.1]],pepper:['locust',[.94,.96,.9]],sissoo:['locust',[.9,.96,.8]],sycamore:['sycamore',[1.02,1.02,.92]],crepe:['crepe',[1.04,1,.86]],
  pear:['pear',[1,1.03,.86]],magnolia:['pear',[.74,.82,.7]],whitepine:['whitepine',[1,1.02,1.03]],ponderosa:['ponderosa',[1,1,.9]],redpine:['whitepine',[.94,.96,.84]]};
export const SPECIES={...BASE_SPECIES,
  ...Object.fromEntries(Object.entries(OWN_FORM).map(([k,[form,tint]])=>[k,[form,tint,...BASE_SPECIES[k].slice(2)]])),
  pinoak:['pinoak',[.95,.97,.88],[4.4,2.3],5,23],
  silvermaple:['silvermaple',[.98,1,.98],[4.6,1.85],5,26],
  engelmann:['spruce',[.9,1.04,1.16],[1.8,3.2],2,27],
  subalpineFir:['fir',[.86,1,.96],[2.2,3.8],2,28],
  limber:['whitepine',[.98,1.03,.91],[1.6,2.3],2,19],
  krummholz:['spruce',[.86,.96,.84],[.55,.74],.8,3.8],
  // California fan palm: shorter and half as stout again as the Mexican one.
  desertfan:['skyduster',[1,1.02,1.06],[1.6,0],8,17],
  // The woods of the map of species (woods.js).
  longleaf:['pine',[1,1.02,.82],[7,3.5],7,29],
  shortleaf:['pine',[.92,.95,.8],[6,3.5],6,28],
  scrubpine:['whitepine',[.94,.98,.84],[3.4,2.6],3,15],
  lodgepole:['tallpine',[.94,.98,.8],[7,5],6,25],
  beech:['linden',[1.02,1.06,.84],[5,2.4],5,26],
  tupelo:['linden',[.88,.96,.8],[4.6,2.8],5,24],
  blackcherry:['linden',[.92,.98,.82],[4.4,2.7],5,23],
  baldcypress:['fir',[1.12,1.16,.86],[6,4.8],6,30],
  larch:['fir',[1.12,1.18,.84],[5,5.2],5,38],
  // Pines that grew close together: a bare pole, and a thin crown at the top of it.
  loblollyPole:['tallpine',[.98,1,.8],[12,3.6],11,33],
  slashPole:['tallpine',[1.08,1.08,.9],[11,3.4],10,28],
  redpinePole:['tallpine',[.96,.98,.86],[9,3.6],9,27],
};
// In a wood these stand as poles; at its edge, where there is light from the side, some of them.
const POLES={loblolly:'loblollyPole',shortleaf:'loblollyPole',slash:'slashPole',longleaf:'slashPole',redpine:'redpinePole'};
/** The same kind as it grows in a close stand. height: null where nobody measured it. */
export const inStand=(species,height,edge,chance)=>POLES[species] && !(height<9) && chance>(edge?.45:.06)?POLES[species]:species;

// How each turns in autumn (glsl.js SEASON): 0 evergreen; 1 sugar maple, orange to red; 2 red maple, scarlet; 3 gold (ash, birch, poplar, linden, elm,
// locust); 4 oak, russet and late, some held all winter; 5 deep red to purple (pear, dogwood-like: they flower white in spring; so sweetgum goes with the red maples); 6 small ornamentals, early orange; 7 desert
// leaflets, yellow-olive, half kept. Packed into the instance seed's whole part: seed = code + random*.999.
export const FALL={maple:1,bigleaf:3,redmaple:2,crimson:5,ash:3,linden:3,pear:5,sweetgum:2,tulip:3,oak:4,redoak:4,hickory:3,elm:3,locust:3,hackberry:3,birch:3,
  aspen:3,alder:3,cottonwood:3,sycamore:3,crabapple:6,cherry:6,crepe:6,jacaranda:3,pepper:0,sissoo:3,mesquite:7,paloverde:7,ironwood:0,gumbo:3,mango:0,
  pinoak:4,silvermaple:3,beech:4,tupelo:2,blackcherry:3};
// These turn and drop before the rest.
const SOONER={ash:.6,blackcherry:.65,birch:.85,cottonwood:.85};
/** Broad leaves all year: live oaks, eucalyptus, magnolias. */
export const evergreenLeaf=species=>!FALL[species] && !CONIFERS.has(SPECIES[species][0]) && !PALMS.has(SPECIES[species][0]);
/** Instance seed with its autumn class: shaders read floor() as the class and fract() as the random seed. */
export const seasonSeed=(species,seed)=>(FALL[species] ?? 0)+Math.min(.999,Math.max(0,seed)*(SOONER[species] ?? 1));
// 8: grasses, straw all winter.
// 9: the brush along woods and roads, duller than any crown.
const SHRUB_FALL={shrub:3,sapling:9,thicket:9,fern:3,flowers:3,creosote:0,whips:9,bramble:9,thornbrush:0,hydrangea:3,lilac:3,forsythia:3,burningbush:2,barberry:2,spirea:1,rose:3,bunchgrass:8,reedgrass:8,
  seedgrass:8,daylily:3,hosta:3,daisies:3,salvia:3,lace:3,chicory:3,goldenrod:3,sumac:9,greenbrier:9,mantle:9,redshoots:9,vine:9};
// What grows in the light at the edge of a wood turns first, weeks before the crowns over it: creeper scarlet, wild grape yellow.
const EARLY={vine:.45,redshoots:.6,mantle:.75,sumac:.4,greenbrier:.7,whips:.75};
export function shrubSeed(piece,seed) {
  let kind=SHRUB_FALL[piece] ?? 0,s=Math.max(0,seed);
  // One vine in eight is creeper, the one bright red there is.
  if (piece==='vine') {if (s<.12) {kind=2;s/=.12;} else s=(s-.12)/.88;}
  return kind+Math.min(.999,s*(EARLY[piece] ?? 1));
}

// Only inferred trees thin out in the last 140 vertical metres.
export function treeHabitat(tile,x,z,y,source) {
  const r=localRegion(tile,x,z,y);
  if (source==='mapped' || source==='lidar') return r;
  if (r.epa!=null && r.treeline-r.elevation<=140*hashPoint(r.lon*10000,r.lat*10000,219)/4294967296) return null;
  return r;
}

export function alpineSpecies(region,height,random) {
  if (region.band!=='alpine' && region.band!=='subalpine') return null;
  if (height>0?height<=3.8:region.band==='alpine') return 'krummholz';
  const p=random();
  if (region.lon>-100) return p<.6?'balsam':'spruce';
  return p<.45?'engelmann':p<.8?'subalpineFir':'limber';
}

export function allowedTree(species,r) {
  if (!species || r.epa==null) return true;
  if (species==='saguaro') return r.epa===81 && r.elevation<1250;
  if (PALMS.has(SPECIES[species]?.[0])) return r.palms && (!['coconut','royal'].includes(species) || r.epa===76);
  return true;
}

const W=(...list)=>list;
// broad / conifer / small: yard & street mixes; woods: forest mixes; palm: share of small round crowns that are palms.
// leafy: of the evergreen woods, the share that keeps broad leaves (the land cover calls a hill of live oaks evergreen forest too).
const north={broad:W(['maple',18],['redmaple',9],['silvermaple',9],['ash',14],['linden',12],['oak',10],['pinoak',5],['pear',3],['elm',9],['locust',12],['birch',3],['hackberry',6],['cottonwood',3]),
  conifer:W(['spruce',38],['bluespruce',22],['whitepine',16],['arborvitae',10],['juniperus',8],['balsam',6]),
  small:W(['crabapple',6],['birch',2],['pear',3],['arborvitae',2],['cherry',1]),
  woods:W(['maple',22],['oak',22],['ash',10],['elm',12],['linden',14],['birch',5],['cottonwood',8],['aspen',5],['redoak',12]),
  wild:W(['juniperus',58],['whitepine',30],['spruce',12]),conifers:.16,palm:0};
const PALETTE={
  midwest:north,
  northeast:{...north,broad:W(['maple',19],['redmaple',13],['silvermaple',5],['oak',12],['pinoak',8],['redoak',8],['ash',8],['linden',8],['elm',8],['locust',8],['birch',3],['sycamore',5],['pear',4]),
    woods:W(['redmaple',20],['oak',18],['redoak',14],['maple',16],['birch',7],['hickory',9],['ash',6],['tulip',6]),
    wild:W(['whitepine',40],['hemlock',28],['spruce',18],['balsam',14]),
    conifer:W(['whitepine',30],['spruce',24],['hemlock',16],['bluespruce',10],['juniperus',8],['arborvitae',8],['balsam',4]),conifers:.2},
  plains:{...north,broad:W(['cottonwood',12],['elm',18],['hackberry',16],['ash',18],['locust',14],['maple',10],['oak',8],['pear',6]),
    woods:W(['cottonwood',26],['elm',20],['hackberry',20],['ash',18],['oak',16]),wild:W(['juniperus',56],['ponderosa',44]),
    conifer:W(['juniperus',30],['ponderosa',28],['spruce',22],['bluespruce',20]),conifers:.14},
  south:{...north,broad:W(['oak',16],['redoak',10],['pinoak',5],['maple',8],['silvermaple',4],['redmaple',8],['sweetgum',10],['hickory',8],['elm',8],['pear',10],['tulip',6],['magnolia',4],['sycamore',6]),
    woods:W(['oak',24],['hickory',18],['redoak',16],['tulip',12],['sweetgum',12],['redmaple',10],['elm',8]),wild:W(['loblolly',34],['juniperus',30],['whitepine',36]),
    conifer:W(['loblolly',34],['juniperus',26],['whitepine',22],['spruce',10],['arborvitae',8]),small:W(['crepe',5],['crabapple',3],['cherry',3],['juniperus',2]),conifers:.14},
  southeast:{...north,broad:W(['oak',16],['redoak',10],['liveoak',12],['redmaple',10],['sweetgum',10],['tulip',8],['magnolia',8],['pear',8],['elm',8],['hickory',6],['sycamore',4]),
    woods:W(['oak',20],['tulip',16],['hickory',16],['sweetgum',14],['redmaple',14],['redoak',18],['liveoak',8],['magnolia',4]),wild:W(['loblolly',74],['whitepine',14],['juniperus',12]),
    conifer:W(['loblolly',56],['whitepine',20],['juniperus',14],['hemlock',6],['arborvitae',4]),small:W(['crepe',7],['cherry',3],['crabapple',1],['juniperus',1]),conifers:.24},
  florida:{...north,broad:W(['liveoak',34],['gumbo',16],['ficus',14],['mango',10],['magnolia',6],['sycamore',4],['sweetgum',4]),
    woods:W(['liveoak',40],['gumbo',20],['sweetgum',10],['redmaple',10],['ficus',20]),wild:W(['slash',88],['juniperus',12]),
    conifer:W(['slash',78],['italian',8],['juniperus',14]),small:W(['crepe',4],['citrus',3],['gumbo',3]),
    palms:W(['sabal',30],['queen',26],['royal',18],['coconut',18],['date',8]),conifers:.1,palm:.52},
  texas:{...north,broad:W(['liveoak',34],['elm',18],['oak',12],['redoak',8],['pear',5],['hackberry',8],['crepe',6],['mesquite',6]),
    woods:W(['liveoak',34],['elm',18],['hackberry',16],['oak',18],['mesquite',14]),wild:W(['juniperus',66],['loblolly',34]),conifer:W(['juniperus',54],['loblolly',28],['italian',10],['aleppo',8]),
    small:W(['crepe',8],['citrus',1],['mesquite',3]),palms:W(['sabal',6],['fan',4]),conifers:.12,leafy:.4,palm:.04},
  desert:{...north,broad:W(['mesquite',22],['paloverde',18],['sissoo',8],['ironwood',8],['elm',6],['ficus',8],['olive',14],['pepper',8],['eucalyptus',4],['ash',6]),
    woods:W(['mesquite',44],['paloverde',28],['ironwood',18],['cottonwood',10]),wild:W(['juniperus',100]),conifer:W(['aleppo',60],['italian',30],['juniperus',10]),
    small:W(['citrus',5],['olive',4],['paloverde',4],['mesquite',3]),palms:W(['fan',36],['desertfan',28],['date',22],['queen',14]),conifers:.05,palm:.4},
  highdesert:{...north,broad:W(['elm',22],['cottonwood',20],['locust',14],['ash',14],['mesquite',10],['pear',8]),
    woods:W(['pinyon',44],['juniperus',34],['cottonwood',12],['ponderosa',10]),wild:W(['pinyon',46],['juniperus',34],['ponderosa',20]),conifer:W(['pinyon',34],['juniperus',26],['ponderosa',22],['bluespruce',10],['italian',8]),
    small:W(['pinyon',4],['juniperus',2],['crabapple',2]),conifers:.3,palm:0},
  california:{...north,broad:W(['coastoak',20],['eucalyptus',12],['jacaranda',10],['sycamore',12],['ficus',10],['pepper',10],['carob',6],['sweetgum',10],['magnolia',5],['elm',5]),
    woods:W(['coastoak',50],['eucalyptus',22],['sycamore',12],['bigleaf',10],['pepper',6]),wild:W(['ponderosa',40],['redwood',30],['douglas',30]),conifer:W(['redwood',26],['aleppo',30],['italian',26],['ponderosa',10],['juniperus',8]),
    small:W(['olive',5],['citrus',4],['crepe',4],['carob',2]),palms:W(['fan',44],['desertfan',10],['queen',32],['date',14]),conifers:.16,leafy:.8,palm:.22},
  northwest:{...north,broad:W(['bigleaf',24],['maple',14],['redmaple',8],['alder',14],['birch',8],['cherry',10],['oak',8],['linden',6],['pear',5]),
    woods:W(['bigleaf',42],['alder',40],['cottonwood',18]),wild:W(['douglas',60],['redcedar',22],['hemlock',18]),conifer:W(['douglas',56],['redcedar',20],['hemlock',12],['spruce',6],['arborvitae',6]),
    small:W(['cherry',5],['crabapple',3],['arborvitae',3]),conifers:.5,palm:0},
  mountain:{...north,broad:W(['cottonwood',18],['aspen',20],['ash',16],['elm',12],['locust',14],['maple',10],['linden',6]),
    woods:W(['aspen',54],['cottonwood',24],['birch',12],['alder',10]),wild:W(['ponderosa',34],['spruce',30],['douglas',26],['juniperus',10]),conifer:W(['ponderosa',34],['bluespruce',22],['spruce',20],['douglas',14],['juniperus',10]),
    small:W(['crabapple',5],['aspen',3],['juniperus',2]),conifers:.42,palm:0},
  alaska:{...north,broad:W(['birch',50],['aspen',30],['cottonwood',20]),woods:W(['birch',50],['aspen',30],['cottonwood',20]),conifer:W(['spruce',80],['hemlock',20]),
    small:W(['birch',1]),conifers:.6,palm:0},
  hawaii:{...north,broad:W(['ficus',30],['mango',30],['gumbo',24],['jacaranda',16]),woods:W(['ficus',40],['gumbo',30],['eucalyptus',30]),
    conifer:W(['aleppo',40],['italian',10],['slash',50]),small:W(['citrus',3],['crepe',2]),palms:W(['coconut',50],['royal',20],['queen',30]),conifers:.06,palm:.5},
};
const GULF={...PALETTE.texas,leafy:0,broad:W(['liveoak',38],['oak',16],['elm',12],['sweetgum',8],['redmaple',6],['magnolia',6],['pear',4],['hackberry',6],['crepe',4]),
  woods:W(['liveoak',26],['oak',22],['sweetgum',16],['elm',12],['hackberry',10],['redmaple',8],['magnolia',6]),wild:W(['loblolly',80],['juniperus',20]),
  conifer:W(['loblolly',62],['slash',26],['juniperus',12]),small:W(['crepe',8],['pear',3],['citrus',1]),palms:W(['sabal',60],['fan',40]),conifers:.1,palm:.05};
/**
 * 0..1: how mild the winters are for palms where the biome alone does not say so: the Gulf coast plain and the Atlantic coast
 * of the Deep South grade from none (USDA zone 8a) to plenty (9b), south Texas likewise. Florida, the low desert, California and
 * Hawaii carry their own palm shares.
 */
export function palmClimate({biome,lat,lon}) {
  if (!['texas','southeast','south'].includes(biome) || lat==null) return 0;
  const ramp=(from,to)=>Math.max(0,Math.min(1,(from-lat)/(from-to)));
  if (lon<-98) return biome==='texas'?ramp(28.8,26.6):0;
  return lon>-82?ramp(33.4,30.4):ramp(31,29.4);
}
const MOJAVE={...PALETTE.highdesert,woods:W(['mesquite',48],['cottonwood',32],['juniperus',20]),
  wild:W(['juniperus',70],['pinyon',30]),small:W(['mesquite',6],['olive',4],['juniperus',3]),
  palms:W(['fan',48],['desertfan',32],['date',20]),palm:.16,conifers:.08};
const BLUE_RIDGE={...PALETTE.northeast,woods:W(['oak',24],['redoak',18],['hickory',14],['tulip',18],['redmaple',16],['birch',10]),
  wild:W(['hemlock',34],['whitepine',50],['spruce',16]),conifers:.26};
const NORTH_WOODS={...north,wild:W(['whitepine',34],['spruce',26],['redpine',20],['balsam',20]),woods:W(['aspen',40],['birch',30],['maple',20],['alder',10]),conifers:.55};
// Eastern Cascades slopes and foothills retain dry pine stands on
// developed ground as well as in the woods. Leaf tags still take priority.
const DRY_PINE={...PALETTE.mountain,conifers:.69,
  wild:W(['ponderosa',72],['douglas',18],['juniperus',10]),
  conifer:W(['ponderosa',62],['douglas',18],['spruce',10],['juniperus',10])};
// The mountains of Arizona and New Mexico: ponderosa above, pinyon, juniper and scrub oak below; spruce only as a planted tree.
const SOUTHWEST_PINE={...PALETTE.mountain,conifers:.5,woods:W(['oak',44],['aspen',18],['cottonwood',18],['juniperus',20]),
  wild:W(['ponderosa',56],['juniperus',20],['pinyon',16],['douglas',8]),
  conifer:W(['ponderosa',46],['juniperus',22],['pinyon',20],['bluespruce',12])};
// Their foothills, below the tall pines: junipers and scrub oak spread over bare slopes, mesquite and cottonwoods along the washes.
const JUNIPER_HILLS={...PALETTE.highdesert,palm:0,palms:null,woods:W(['juniperus',40],['liveoak',26],['mesquite',22],['cottonwood',12]),
  wild:W(['juniperus',74],['pinyon',26]),conifers:.45};
// The hills along the Mexican border: evergreen oaks among juniper and pinyon, mesquite in the draws.
const MADREAN={...PALETTE.highdesert,leafy:.5,palm:0,palms:null,woods:W(['liveoak',44],['mesquite',26],['juniperus',20],['cottonwood',10]),
  wild:W(['juniperus',60],['pinyon',40])};
const SUBALPINE={...PALETTE.mountain,broad:W(['aspen',7],['birch',3]),woods:W(['aspen',7],['birch',3]),
  small:W(['spruce',8],['aspen',2]),wild:W(['spruce',60],['balsam',40]),conifer:W(['spruce',60],['balsam',40]),conifers:.92};
// The great valley of California is planted with trees that shade in summer and are bare in winter; the oaks and gums of the coast are few.
const VALLEY={...PALETTE.california,leafy:.3,broad:W(['sycamore',20],['elm',14],['ash',16],['oak',14],['crepe',8],['redmaple',8],['coastoak',8],['pear',6],['magnolia',3],['eucalyptus',3]),
  woods:W(['cottonwood',34],['oak',30],['sycamore',14],['ash',12],['coastoak',10]),palm:.12};
// The brush country of south Texas: a low thorn wood of mesquite and its kin, live oak only in mottes, and no conifers.
const THORN={...PALETTE.texas,leafy:0,woods:W(['mesquite',66],['paloverde',10],['liveoak',12],['hackberry',12]),
  broad:W(['mesquite',30],['liveoak',30],['elm',14],['hackberry',12],['ash',8],['crepe',6]),wild:W(['mesquite',100]),
  conifer:W(['liveoak',97],['italian',3]),conifers:.03,palm:.1};
/**
 * Oaks, laurels and magnolias that keep their leaves are few inland and north, and most of the broad crowns by the Gulf and down the
 * peninsula: their share of a list by how mild the winters are.
 */
const mild=(list,k)=>list.map(([s,w])=>[s,w*(evergreenLeaf(s)?1+4*k:1-.75*k)]);
const COAST_PALMS=W(['sabal',50],['fan',32],['date',18]);
export function paletteFor(region) {
  const p=withWoods(paletteOf(region),region),mild=palmClimate(region);
  if (region.epa!=null && !region.palms) return {...p,palms:null,palm:0,streetPalms:false,excludePalms:true};
  // Streets are lined with palms where they are the street tree: the mild Gulf and Atlantic coasts, Florida, the low desert, Hawaii.
  const streetPalms=mild>0 || ['florida','desert','hawaii'].includes(region.biome);
  // The cool-summer coast of northern California plants few (lat beyond 35.5: San Francisco, the Bay).
  const cool=region.biome==='california' && region.lat>35.5;
  return {...p,...(mild>0?{palms:p.palms ?? COAST_PALMS,palm:Math.max(p.palm,.05+.18*mild)}:{}),...(cool?{palm:Math.min(p.palm,.05)}:{}),streetPalms};
}
function paletteOf(region) {
  const code=region.paletteCode ?? region.epa;
  if (region.band==='subalpine' || region.band==='alpine') return SUBALPINE;
  if (code===9) return DRY_PINE;
  if (region.band==='montane') {
    if (region.lon>-100) return region.lat>41?NORTH_WOODS:BLUE_RIDGE;
    return region.biome==='northwest'?PALETTE.northwest:PALETTE.mountain;
  }
  if (code===14) return MOJAVE;
  if (code===23) return region.elevation<1700?JUNIPER_HILLS:SOUTHWEST_PINE;
  if (code===79) return MADREAN;
  if (code===24) return {...MOJAVE,palm:0,palms:null};
  if (code===49 || code===50 || code===82) return NORTH_WOODS;
  if ([62,66,67,68,69].includes(code)) return BLUE_RIDGE;
  if (code===7) return VALLEY;
  if (code===31 || code===34 && region.lat<28.3 || code!==34 && region.biome==='texas' && region.lat<29) return THORN;
  if (code===34) return GULF;
  const p=PALETTE[region.biome] ?? PALETTE.midwest;
  // The humid Gulf plain is not the dry hill country: live oaks and water oaks under pines, no cedar brakes or cypress columns.
  if (region.biome==='texas' && region.lon>-97.6 && region.lat<31.4) return GULF;
  if (region.biome==='southeast' && region.lat<33.6) {
    const k=Math.max(0,Math.min(1,(32.4-region.lat)/3.9));
    return k?{...p,broad:mild(p.broad,k),woods:mild(p.woods,k)}:p;
  }
  // Live oaks stop well short of the upland South.
  if (region.biome!=='southeast') return p;
  const hardy=list=>list.filter(([s])=>s!=='liveoak' && s!=='magnolia');
  return {...p,broad:hardy(p.broad),woods:hardy(p.woods)};
}

/** One of a region's palms; where the scan gives a height, one that grows that tall (a 20 m crown is no cabbage palm). */
export function palmOf(palms,height,random) {
  if (!(height>0)) return weighted(random,palms);
  return weighted(random,palms.map(([s,w])=>{const [,,,lo,hi]=SPECIES[s];return [s,height>=lo*.75 && height<=hi*1.12?w:w*.03];}));
}

/** What stands in the wild there; no cedar grows as tall as a pine. */
function wildOf(palette,height,random) {
  const species=weighted(random,palette.wild);
  return species==='juniperus' && height>15?palette.wild.find(([s])=>/pine|loblolly|shortleaf|douglas|ponderosa/.test(s))?.[0] ?? species:species;
}
const CONES=new Set(['spruce','fir']),COLUMNS=new Set(['cypress']);
/** A list of conifers weighed by what the survey says of the crown: its form (cone: kind.js coneOf) and a height that not all of them reach. */
function shaped(list,cone,height,radius) {
  if (!cone && !(height>0)) return list;
  return list.map(([s,w])=>{
    const [form,,,,most]=SPECIES[s],tilt=PINES.has(form)?-1:CONES.has(form)?1:0;
    return [s,w*Math.exp(cone*tilt)*(height>most*.85?.06:1)*(COLUMNS.has(form) && radius>1.9?.15:1)];
  });
}
/** Species for a crown. context: {cone: odds of a cone over a round head among conifers (kind.js), needles: the crown's own evidence as log odds (kind.js), else conifer 0..1 likelihood, stand: known share of conifers in this wood, wooded, radius, slim (measured height over radius), height (measured, or null), street (planted by a street), noPalm (the map names it otherwise), town (houses about: a grove in it is planted as much as grown), grown (nobody planted it, though it stands in the open: a fencerow, a road bank), random} */
export function chooseSpecies(palette,{cone=0,conifer=null,needles=null,stand=null,wooded=false,wet=false,radius=3,slim=0,height=null,street=false,noPalm=false,town=false,grown=false,leafType,random}) {
  // A recorded leaf class outranks spectral colour. A dark broadleaf
  // street tree should not become a conifer in the shade of an office.
  if (leafType==='palm' && !palette.excludePalms) return palette.palms?.length?palmOf(palette.palms,height,random):speciesOfTaxon('palm',palette);
  if (leafType==='needleleaved') return (wooded || grown) && palette.wild?wildOf(palette,height,random):weighted(random,shaped(palette.conifer,cone,height,radius));
  if (leafType==='broadleaved') {
    if (!wooded && !grown && radius<2.2) {
      const small=weighted(random,palette.small);
      if (!CONIFERS.has(SPECIES[small][0]) && small!=='pinyon') return small;
    }
    const species=weighted(random,(wooded || grown) && palette.woods || palette.broad);
    return CONIFERS.has(SPECIES[species][0]) || species==='pinyon'?weighted(random,palette.broad):species;
  }
  if (wet && !street && palette.stand?.swamp>.04 && random()<Math.min(.6,palette.stand.swamp*2.5)) return 'baldcypress';
  if (wet && !street && random()<.64) {
    const riparian=palette.woods.filter(([s])=>/^(cottonwood|alder|ash|redmaple|sycamore|elm|birch|tupelo)$/.test(s));
    if (riparian.length) return weighted(random,riparian);
  }
  // Where palms grow, a tall crown on a thin column is one; and streets, verges and medians are where they are planted most (a street
  // palm's fronds spread 6 to 9 m: its crown reads up to 4.6 m in radius).
  const palm=palette.palm*(street && palette.streetPalms?2.1:1);
  if (palette.palm && !noPalm && !wooded && radius<(street && palette.streetPalms?4.6:3.1) && random()<(slim>4.5?Math.min(.9,palette.palm*2.2+(street && palette.streetPalms?.2:0)):Math.min(.75,palm*(radius<2.4?1:.55)))) return palmOf(palette.palms,height,random);
  // Where the land cover says what the wood is made of, the picture of one crown only moves the odds, most in a mixed wood.
  if (stand!=null) {
    const evergreen=random()<(needles!=null?coniferChance(stand,needles):stand+(conifer==null?0:(conifer-.5)*3*stand*(1-stand)));
    // A wood the map calls needleleaved (stand 1) has no oaks among its evergreens.
    if (evergreen && palette.leafy && stand<1 && random()<palette.leafy) return weighted(random,palette.woods.filter(([s])=>evergreenLeaf(s)));
    return evergreen && wooded && palette.wild?wildOf(palette,height,random):weighted(random,evergreen?shaped(palette.conifer,cone,height,radius):wooded?palette.woods:palette.broad);
  }
  // Imagery decides between leaf types, with the region's usual share as prior.
  const prior=wooded && !town?palette.natural ?? palette.conifers:palette.conifers;
  // A crown must read clearly coniferous: shade and wet leaves darken broadleaf crowns too.
  const lean=conifer==null?0:conifer>.64?conifer-.64:Math.min(0,conifer-.5);
  const p=needles!=null?coniferChance(prior,needles-(wooded || cone>0?0:UNSURE)):conifer==null?prior:Math.max(0,Math.min(.97,prior+lean*1.8*Math.sqrt(prior*4+.06)-(radius>4.6 && lean<=.1?.35:0)));
  // What people plant (blue spruce, arborvitae) stays out of the woods.
  // A broad crown is seldom a conifer, unless the evidence says so plainly (old pines are broad).
  if ((needles!=null || radius<4.9 || lean>.1) && random()<p) return (wooded || grown) && palette.wild?wildOf(palette,height,random):weighted(random,shaped(palette.conifer,cone,height,radius));
  if (wooded || grown) return weighted(random,palette.woods);
  if (radius<2.2 && random()<.75) return weighted(random,palette.small);
  const species=weighted(random,palette.broad);
  // Wide low crowns are not narrow species.
  if (radius<2.6 && SPECIES[species][0]==='liveoak') return weighted(random,palette.small);
  return species;
}

/**
 * How far the twigs of a grown broadleaf reach on the mean side, against the radius its form is grown in: limbs stop where they stop. The
 * survey and the photo measure the crown itself, so a tree drawn to a measured radius is drawn that much wider.
 */
export const REACH=.88;
export const reachOf=form=>CONIFERS.has(form) || PALMS.has(form) || form==='saguaro'?1:REACH;

/** Full instance sizing from species and measured radius/height. */
export function sizeOf(species,radius,height,random,{ratio=1,limit=Infinity,span=null}={}) {
  const [form,,[a,b],lo,hi]=SPECIES[species],[H,R]=FORM_SIZE[form];
  let r=radius,h=height;
  if (PALMS.has(form)) {
    // A palm's height says nothing about its crown, nor its crown about its height: a street's narrow strip carries tall ones too.
    h=h ?? Math.max(lo*.8,Math.min(limit*1.8,lo+(hi-lo)*random()**1.3));
    r=R*a*(.88+.24*random());
    // The scan's own crown moves it a little; the stem widens with it.
    if (span>0) r=Math.max(R*a*.78,Math.min(R*a*1.2,span));
  } else if (form==='saguaro') {
    h=h ?? lo+(hi-lo)*random()**1.6;
    r=R*(.8+.4*random());
  } else {
    // Conifers are narrow: a wide crown means a tall tree only up to a point.
    if (CONIFERS.has(form)) r=Math.min(r,form==='cypress'?1.8:form==='pine'?5.2:form==='whitepine'?5.4:form==='tallpine' || form==='ponderosa'?4.4:4.6);
    h=h ?? Math.max(Math.min(lo,limit),Math.min(hi,limit,(a+b*r)*ratio*(.88+.24*random())));
    // Keep proportions near the modelled form so branches never look stretched.
    const shape=(r/R)/(h/H);
    if (species==='krummholz') {
      // A wind-pruned skirt spreads sideways, even on short measured stems.
      r=Math.min(radius,h*1.12);
    } else if (shape>1.5) {
      if (!height) h=Math.min(hi,limit,r/R*H/1.5);
      r=Math.min(r,h/H*R*1.5);
    }
    // A measured crown is not widened past what the picture shows by much.
    if (shape<.62) r=Math.min(h/H*R*.62,radius*1.35);
  }
  return {form,height:h,radius:r,scaleY:h/H,scaleXZ:r/R/reachOf(form)};
}

// Genera the map names, to the nearest form here; a palm only for palms.
const GENERA=[
  [/quercus\s+agrifolia|coast live oak/i,'coastoak'],[/quercus\s+(palustris|phellos)|pin oak|willow oak/i,'pinoak'],[/quercus\s+(rubra|coccinea|velutina|falcata|shumardii)|red oak/i,'redoak'],[/acer\s+saccharinum|silver maple/i,'silvermaple'],[/acer\s+macrophyllum|bigleaf maple/i,'bigleaf'],
  [/alnus|\balder\b/i,'alder'],[/populus\s+tremuloides|\baspen\b/i,'aspen'],[/liriodendron|tulip tree/i,'tulip'],[/carya|hickory/i,'hickory'],
  [/pinus\s+ponderosa|ponderosa pine/i,'ponderosa'],[/pinus\s+resinosa|red pine/i,'redpine'],[/pinus\s+taeda|loblolly pine/i,'loblolly'],
  [/pinus\s+elliottii|slash pine/i,'slash'],[/pinus\s+halepensis|aleppo pine/i,'aleppo'],[/picea\s+pungens|blue spruce/i,'bluespruce'],
  [/thuja\s+plicata|western red ?cedar/i,'redcedar'],[/thuja|arborvitae/i,'arborvitae'],[/tsuga|hemlock/i,'hemlock'],
  [/abies\s+balsamea|balsam fir/i,'balsam'],[/juniperus|juniper/i,'juniperus'],
  [/quercus\s+virginiana|live\s*oak/i,'liveoak'],[/quercus|\boak/i,'oak'],[/platanus|sycamore|plane\s*tree/i,'sycamore'],[/\bacer\s+rubrum|red\s*maple/i,'redmaple'],[/\bacer\b|maple/i,'maple'],
  [/ulmus|zelkova|\belm/i,'elm'],[/tilia|linden|basswood/i,'linden'],[/fraxinus|\bash\b/i,'ash'],[/gleditsia|robinia|locust/i,'locust'],[/pyrus|\bpear/i,'pear'],[/magnolia/i,'magnolia'],
  [/ficus/i,'ficus'],[/lagerstroemia|crape|crepe/i,'crepe'],[/liquidambar|sweetgum/i,'sweetgum'],[/betula|birch/i,'birch'],[/populus|cottonwood|poplar/i,'cottonwood'],
  [/prunus|cherry|plum/i,'cherry'],[/malus|crab/i,'crabapple'],[/celtis|hackberry/i,'hackberry'],[/eucalyptus/i,'eucalyptus'],[/olea|olive/i,'olive'],[/jacaranda/i,'jacaranda'],
  [/pinus|\bpine/i,'whitepine'],[/picea|spruce/i,'spruce'],[/cupressus|cypress/i,'italian'],[/sequoia|redwood/i,'redwood'],[/pseudotsuga|douglas/i,'douglas']];
const TAXA=[[/sabal|palmetto/i,'sabal'],[/washingtonia|fan palm/i,'fan'],[/phoenix|date palm/i,'date'],[/roystonea|royal palm/i,'royal'],[/cocos|coconut/i,'coconut'],
  [/syagrus|queen palm/i,'queen'],[/arecaceae|palmae|(^|[^a-z])palm/i,null]];
/** Closest available species from the tree's mapped taxon, or null. */
export function speciesOfTaxon(taxon,palette) {
  if (!taxon) return null;
  for (const [re,species] of TAXA) if (re.test(taxon)) return palette.excludePalms?null:species ?? (palette.palms?.[0]?.[0] ?? 'sabal');
  for (const [re,species] of GENERA) if (re.test(taxon)) return species;
  return null;
}
