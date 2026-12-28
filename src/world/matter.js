// What things are made of and how they give way. One table for every kit, also kits that do not exist yet:
// a kind's name, its collider's material and its own proportions decide; nothing here knows a site. Pure.

// tough: hit points per metre of size. reach: how far (m) it can stand out sideways from what holds it.
// burn: how readily it lights, fuel: seconds a metre of it burns.
export const MATTER={
  wood:{tough:34,reach:2.6,burn:.85,fuel:34,heavy:.55,sound:'wood',chip:[.42,.31,.19],dust:'wood'},
  steel:{tough:64,reach:4.2,burn:0,fuel:0,heavy:1.1,sound:'pole',chip:[.3,.31,.33],dust:'concrete'},
  sheet:{tough:30,reach:2.4,burn:0,fuel:0,heavy:.4,sound:'pole',chip:[.45,.46,.47],dust:'concrete'},
  plastic:{tough:26,reach:2,burn:.45,fuel:26,heavy:.35,sound:'body',chip:[.5,.5,.52],dust:'plaster'},
  concrete:{tough:130,reach:1.2,burn:0,fuel:0,heavy:2.4,sound:'wall',chip:[.4,.39,.37],dust:'concrete'},
  brick:{tough:95,reach:.9,burn:0,fuel:0,heavy:1.9,sound:'wall',chip:[.3,.14,.1],dust:'brick'},
  stone:{tough:190,reach:.8,burn:0,fuel:0,heavy:2.6,sound:'wall',chip:[.38,.37,.35],dust:'concrete'},
  glass:{tough:9,reach:1.5,burn:0,fuel:0,heavy:.5,sound:'glass',chip:[.6,.7,.75],dust:'plaster'},
  net:{tough:14,reach:3.2,burn:.25,fuel:8,heavy:.08,sound:'fence',chip:[.4,.4,.4],dust:'ground'},
  cloth:{tough:10,reach:3,burn:.9,fuel:10,heavy:.06,sound:'body',chip:[.4,.4,.4],dust:'ground'},
  rubber:{tough:30,reach:1.5,burn:.5,fuel:40,heavy:.6,sound:'body',chip:[.05,.05,.05],dust:'ground'},
  leaf:{tough:16,reach:1,burn:.75,fuel:14,heavy:.1,sound:'wood',chip:[.14,.24,.06],dust:'ground'},
};

const NAMED=[
  // About a front door (gen/homefront).
  [/^home\.(rocker|swing)/,'wood'],[/^home\.pot/,'stone'],[/^home\.(basket|wreath)/,'leaf'],[/^home\.(letters|aircon|dish|gas)/,'sheet'],[/^home\.hose/,'rubber'],[/^home\.trike/,'plastic'],
  // Boats: fibreglass hulls, sealed pontoons and foam seats float when they break up.
  [/^boat\./,'plastic'],
  // Pieces whose names say less, or something else, than they are. What people ride in burns: seats, tyres, trim.
  [/^industry\.(schoolBus|transitBus|rv|cargoVan|boat|dryVan|reefer(?!Unit)|siteTrailer|excavator|loader|dumpTruck|locomotive)|^rural\.(airliner|businessJet|twin|highWing|lowWing|tractor|planter|motorhome|trailer)/,'plastic'],
  [/^roof\.table|^roof\.(ridgeLight|flatLight|dome|gable|gothic|tunnel|endDoor)/,'glass'],
  [/^shade\.(post|pavilion)$|^industry\.(portal|platform\w*Sign|stationSign)/,'steel'],[/^shade\.(timberPost|gazebo|pergola|bandshell)|^industry\.(lumber|bench)|^rural\.(vine|windmill|launchSign)|^roof\.terrace/,'wood'],
  [/^industry\.(bin|basinDeck|platform|island|ramp|clarifier|aeration|digester)|^rural\.(columbarium|mausoleum|cap|bollard)|^roof\.(curb|pool|helipad)/,'concrete'],
  [/^industry\.(pile|windrow)|^rural\.(rubble|armour|obelisk|cross|slant|marker)/,'stone'],[/^industry\.(toilet|siltFence)|^rural\.wrapped/,'plastic'],
  [/^rural\.(roundBale|squareStack|bare|plasticulture)|^roof\.planting/,'leaf'],
  [/slide|play\.(panel|beadPanel|roof|climbWall|playHouse|tunnel|spring|podSteps|balanceBeam|music|basket)|\.bin$|\bbin|cart|trash|cone|flexPost|kayak|paddleboard|jetski|lounger|lawnChair|poolSlide|separator|chevron|delineat|barrel|portable|porta|newspaper|buoy/i,'plastic'],
  [/(?<!cabi)net(?!Post|Pole)|Net(?!Post|Pole)|chain|fabric|Band|Strap|backstop/,'net'],
  [/flag|umbrella|shadeSail|shade\.|awning|banner|canvas|tarp|trampolineNet|windsock|tent/i,'cloth'],
  [/glass|glaz|skylight|panel\.solar|solar|pvPanel|greenhouse/i,'glass'],
  [/boulder|rock|\bstone|grave|tablet|veteran|jetty|headstone|family/i,'stone'],
  [/bollard|planter|curb|lot\.stop|lot\.island|fountain|firePit|skate|tableTennis|boxTransformer|silo|digester|barrier|jersey|monument|pile$/i,'concrete'],
  [/pole\.utility|picnic|bench|shed|playset|gardenBed|arbor|trellis|pergola|crate|pallet|dock|raft|pile\b|duneFence|parkSign|sandbox|patioSet|table|house|noticeboard|stairs|deckChair|guardChair|rail\.ties|canoe|rowboat/i,'wood'],
  [/tire|tyre|\bmat/i,'rubber'],
  [/shrub|hedge|^veg:|flower/i,'leaf'],
  [/boxVent|pipe|meter|condenser|wallPack|acUnit|unit|duct|hvac|grill|cabinet|transformer|mailbox|sign|scoreboard|locker|vending|pump|menu|clearance|speaker|container|van|truck|boat|panel/i,'sheet'],
];
const GIVEN={wood:'wood',metal:'steel',steel:'steel',brick:'brick',concrete:'concrete',glass:'glass',stone:'stone',plastic:'plastic',timber:'wood',rubber:'rubber',cloth:'cloth',net:'net'};

/** Name of the matter of a thing: its kind's name speaks first, then the material its kit gave it. */
export function matterOf(kind='',material=null) {
  const k=String(kind);
  for (const [re,m] of NAMED) if (re.test(k)) return m;
  return GIVEN[material] ?? (/^(rec)?Fabric/i.test(k)?'net':/^waterDock|^yard|Timber|Wood/i.test(k)?'wood':/stone|block|brick/i.test(k)?'brick':'steel');
}
/** What a loose mesh is made of, from its packet's name, its collider and the pattern its vertices carry. */
export function meshMatter(material,given=null,pattern=-1) {
  if (material==='recFabric' || /fabric|net/i.test(material)) return 'net';
  if (material==='recBuild') return pattern===2 || pattern===5 || pattern===9?'brick':pattern===1 || pattern===3 || pattern===6 || pattern===8?'wood':pattern===4?'sheet':GIVEN[given] ?? 'steel';
  if (/Dock|timber|wood/i.test(material)) return 'wood';
  if (/Sign/.test(material)) return 'sheet';
  if (/concrete|deck|stone/i.test(material)) return 'concrete';
  return GIVEN[given] ?? (/bldg/.test(material)?'sheet':'steel');
}

// Things whose behaviour is more than their matter: [kind, what is special].
const SPECIAL=[
  [/^home\.lamp/,{hp:45,car:3.5,act:'hinge',dark:true}],
  [/^sign\.|^yard\.sign|\.sign\b|Sign$/,{hp:30,car:3,act:'fly'}],[/mailbox/,{hp:25,car:2.5,act:'fly'}],[/hydrant/,{hp:70,car:6.5,act:'fly',jet:true}],
  [/^bin|\.bin$|trash|cone|flexPost|separator|chevron/,{hp:20,car:1.6,act:'fly'}],[/(^|\.)pump$|dispenser|propane|gasTank/,{hp:80,car:8,act:'break',fuel:true}],
  [/lamp\.(residential|walk|acorn)/,{hp:80,car:7,act:'hinge',dark:true}],[/^(lamp|light)|lightPole|courtLight|\.lamp/,{hp:150,car:10.5,act:'hinge',dark:true}],
  [/^signal\.mast/,{hp:190,car:12,act:'hinge',dark:true}],[/^signal/,{hp:60,car:12,act:'fly',dark:true}],
  [/^pole/,{hp:170,car:13,act:'hinge',wires:true}],[/^pylon/,{hp:900,car:60,act:'break',wires:true}],[/utility\.transformer|cabinet/,{hp:120,car:9,act:'fly',spark:true}],
  [/goal|hoop|netPost|foulPole|flagPole|windsock|mast/i,{act:'hinge'}],[/boat\./,{hp:130,car:7,act:'break'}],[/^wire(\.(one|low))?$/,{hp:1e9,car:1e9,act:'none'}],
  // What carries fuel goes up when it breaks.
  [/^industry\.(schoolBus|transitBus|rv|cargoVan|tanker|tankCar|locomotive|dumpTruck|excavator|loader)|^rural\.(airliner|businessJet|twin|highWing|lowWing|tractor|motorhome)/,{hp:170,car:11,act:'break',fuel:true}],
  [/^industry\.(dryVan|reefer(?!Unit)|siteTrailer|boat)|^rural\.(wagon|planter|trailer)/,{hp:140,car:10,act:'break'}],
  [/^industry\.dropLine|^roof\.(helipad|pool)|^industry\.(pile|windrow)|^rural\.(bare|plasticulture)/,{hp:1e9,car:1e9,act:'none'}],
  [/utility\.cover|lot\.(accessible|arrow|marking)|\.base$|mound|teeMarker|hatch|rumble/,{hp:1e9,car:1e9,act:'none'}],
];

/**
 * How one piece answers. size {w,d,h}: its box in metres.
 * -> {matter, hp, car (m/s a 1.5 t car needs), act 'fly'|'hinge'|'break'|'crumble'|'none', parts, heavy, dark, jet, wires, fuel, spark}
 */
export function pieceRule(kind,material,size) {
  const matter=matterOf(kind,material),m=MATTER[matter],w=Math.max(.05,Math.min(size.w,size.d)),l=Math.max(size.w,size.d),h=Math.max(.05,size.h),span=Math.cbrt(w*l*h),long=Math.max(l,h);
  const slim=h>2.4*l && h>1.4,small=long<1.15,soft=matter==='net' || matter==='cloth' || matter==='leaf';
  let act=soft?'fly':matter==='concrete' || matter==='stone' || matter==='brick'?(small && span<.4?'fly':'crumble'):slim && (matter==='steel' || matter==='wood')?'hinge':small?'fly':'break';
  if (matter==='glass') act='crumble';
  // A bale goes whole, a tent or a climbing net with its masts does not.
  if (soft && long>(matter==='net'?2.5:1.6)) act='break';
  const rule={matter,hp:Math.max(8,m.tough*(.35+span*1.1)),car:Math.min(24,Math.max(1.6,1.6+m.tough*.045*Math.sqrt(span)*(act==='hinge'?1.5:1)+m.heavy*span*2.2)),act,parts:act==='fly' || act==='hinge'?1:Math.max(2,Math.min(6,Math.round(1.2+long*1.1))),heavy:m.heavy*span*span*span*900};
  // Frames of pipe or lattice: their box is mostly air, so they are far weaker than its bulk.
  if (/play\.(dome|arch|swing|monkey|climb|posts|rail|bridge|spinner)|swingBay|truss|lattice|rack|frame|tower\.leg/i.test(kind)) {rule.hp*=.35;rule.car*=.7;}
  const s=SPECIAL.find(([re]) => re.test(kind))?.[1];
  // Named for what is small or flat of that name: a thing of that name as big as a cart breaks as its matter does, and paint has no height.
  if (s && !(s.act==='fly' && l>1.9 && !s.dark) && !(s.act==='none' && h>1.5 && s.hp>1e8 && slim)) Object.assign(rule,s);
  if (rule.act==='fly' || rule.act==='hinge') rule.parts=1;
  else if (rule.parts<2) rule.parts=2;
  return rule;
}
export const flammable=matter=>MATTER[matter]?.burn ?? 0;

/** Packets whose triangles are land, water, paint or a building's own shell, never loose things. */
const LAND=/^(ground|street|gutter|lot|drive|sidewalk|curb|trail|apron|gravelYard|dirtYard|bed|ballast|paint|wear$|water(Deep|Far)?$|recPaint|recSurface|recPool|poolShell|deck|bridge|railBed|court|crop|field|horizon|rock$)/i;
export const isLand=material=>LAND.test(material);
/** Lettering and trim that only goes with what it is fixed to. */
export const isDecor=material=>/Sign$|Decal|Letter/.test(material);
