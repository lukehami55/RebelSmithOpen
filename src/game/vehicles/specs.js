// Sizes and lines of every kind of vehicle. Pure data.
// Frame: +z front, +y up, +x left, origin on the ground midway between the axles.
//   top    the silhouette over the middle, rear to front: deck, rear glass, roof, windscreen, hood
//   belt   the shoulder the windows stand on
//   screen windscreen foot and head (z); back: rear glass head and foot (z), or null
//   end    rearmost point, boxes and frames included; tall: its highest
//   panes  side windows [z rear, z front]; their shape follows the belt and the roof
//   flank  the side below the shoulder: [share of the way up from the sill, metres in from the widest]
//   prow, stern  how far the nose and the tail stand back at each height [y, metres]: bumpers forward, grille and hatch behind them
//   lamp   head lamps: x inner end (share of the half width), y [low, high] there, Y at the corner, z how far round the side, S there;
//          style reflector | slim | square | round | split; day: where the day lamp lies (top, foot, hook, ring) or none
//   tails  tail lamps the same way; bar: joined across the lid
//   mouth  grille [half width at foot, at head (shares), y0, y1]; intake: the lower one; gap: pockets at the bumper's corners
//   place  number plates [y front, y rear]; skid: a silver lower lip; trim: bright or black line about the side windows
const FLANK=[[0,.052],[.07,.02],[.17,.006],[.34,.011],[.52,.019],[.66,.012],[.755,0],[.83,.008],[.93,.024]];
const SLAB=[[0,.045],[.08,.016],[.2,.003],[.4,.002],[.6,.004],[.74,0],[.82,.008],[.93,.026]];
const PLAIN=[[0,.038],[.1,.012],[.25,0],[.45,.0],[.62,.003],[.76,.007],[.86,.014],[.94,.024]];
const D=spec=>({edge:.075,bow:.16,crown:.035,clear:.19,tumble:.7,beltIn:.955,roofIn:.09,cladding:0,roofRails:false,taper:[.15,.75,.12,.7],sill:.1,plates:true,seats:2,grille:'bars',livery:null,doors:2,old:false,
  flank:PLAIN,flare:.018,dome:.012,prow:[[.2,.05],[.4,.0],[.7,.02],[.9,.05]],stern:[[.25,.05],[.45,0],[.68,.0],[.76,.03],[1.2,.05]],trim:'black',wheels:null,...spec,end:spec.end ?? spec.cargo?.[0] ?? spec.rear,tall:spec.cargo?Math.max(spec.cargo[3],spec.height):spec.height});

export const SPECS={
  // The family sedan of about 2006: upright cabin, level deck, big clear lamps, a bright-framed grille.
  sedan:D({length:4.77,width:1.81,height:1.47,front:2.28,rear:-2.49,axles:[1.36,-1.36],radius:.322,track:1.56,mass:1480,wheel:'cap',wheels:['cap','six','cap','steel'],old:true,tumble:.72,trim:'bright',flare:.012,
    top:[[-2.49,.8],[-2.46,.955],[-2.4,1.0],[-2.2,1.02],[-1.72,1.035],[-.98,1.375],[-.72,1.44],[-.2,1.47],[.12,1.46],[.38,1.405],[1.17,.995],[1.27,.965],[1.68,.915],[1.98,.85],[2.16,.775],[2.24,.7],[2.28,.6]],
    belt:[[-2.49,.8],[-2.1,.955],[-1.2,.945],[0,.92],[1.15,.9],[1.9,.8],[2.28,.6]],
    screen:[1.14,.42],back:[-.98,-1.7],panes:[[-1.27,-.2],[-.1,.96]],rearCut:.12,light:[.6,.75],tail:[.76,.93],glass:[1.14,.42,-.95,-1.7],
    prow:[[.2,.05],[.38,0],[.52,.0],[.6,.025],[.75,.05]],stern:[[.25,.04],[.42,0],[.62,0],[.68,.035],[1.0,.05]],
    lamp:{style:'reflector',x:.5,y:[.62,.72],Y:[.6,.77],z:.42,S:[.68,.76]},tails:{x:.56,y:[.77,.9],Y:[.76,.93],z:.3,S:[.79,.92]},
    grille:'chrome',mouth:[.34,.4,.6,.715],intake:[.4,.46,.3,.4],place:[.47,.78]}),
  // A two-box hatchback of today: short tail, roof falling to a raked hatch under a small wing, thick rear pillar.
  hatch:D({length:4.15,width:1.79,height:1.46,front:2.1,rear:-2.05,axles:[1.3,-1.32],radius:.33,track:1.55,mass:1310,wheel:'multi',wheels:['multi','split','five'],grille:'mesh',wing:.09,flank:FLANK,flare:.026,
    top:[[-2.05,.86],[-2.035,.99],[-1.97,1.055],[-1.65,1.32],[-1.54,1.38],[-1.25,1.42],[-.55,1.46],[-.08,1.45],[.18,1.395],[.94,1.005],[1.04,.985],[1.52,.955],[1.82,.91],[2.0,.83],[2.07,.73],[2.1,.6]],
    belt:[[-2.05,.88],[-1.8,1.07],[-1.2,1.05],[-.5,1.005],[.2,.97],[.94,.935],[1.75,.85],[2.1,.6]],
    screen:[.91,.21],back:[-1.56,-1.95],panes:[[-1.24,-.24],[-.14,.75]],rearCut:.26,light:[.62,.74],tail:[.84,1.0],glass:[.91,.21,-1.48,-1.95],
    prow:[[.2,.07],[.34,.0],[.5,.0],[.62,.02],[.75,.06]],stern:[[.25,.08],[.42,.0],[.66,.0],[.74,.045],[1.1,.06]],
    lamp:{style:'slim',day:'foot',x:.47,y:[.645,.7],Y:[.655,.775],z:.42,S:[.73,.785]},tails:{x:.52,y:[.88,.955],Y:[.83,.985],z:.3,S:[.93,.985]},
    mouth:[.38,.47,.6,.665],intake:[.72,.5,.26,.53],gap:[.72,.92,.28,.46],place:[.4,.8]}),
  // The first soft-roaders and small SUVs, about 2005: square, upright, plain sides, much glass.
  suv:D({length:4.5,width:1.8,height:1.74,front:2.15,rear:-2.35,axles:[1.31,-1.31],radius:.352,track:1.55,mass:1600,wheel:'six',wheels:['six','five','steel'],clear:.23,cladding:.05,roofRails:true,sill:.12,old:true,tumble:.83,edge:.085,bow:.12,taper:[.12,.6,.06,.4],flare:.014,trim:'black',
    top:[[-2.35,.95],[-2.335,1.16],[-2.3,1.26],[-2.19,1.56],[-2.11,1.665],[-1.7,1.715],[-.6,1.74],[.1,1.73],[.38,1.675],[1.04,1.15],[1.14,1.115],[1.54,1.07],[1.82,1.01],[2.01,.93],[2.1,.84],[2.15,.7]],
    belt:[[-2.35,.94],[-2.1,1.09],[-.8,1.065],[.2,1.05],[1.05,1.035],[1.75,.95],[2.15,.7]],
    screen:[1.01,.42],back:[-2.13,-2.28],panes:[[-2.0,-1.26],[-1.15,-.2],[-.1,.84]],rearCut:.06,light:[.74,.9],tail:[.92,1.3],glass:[1.01,.42,-2.08,-2.28],
    prow:[[.22,.04],[.36,0],[.58,0],[.66,.035],[.9,.05]],stern:[[.25,.04],[.38,0],[.62,0],[.67,.06],[1.2,.06]],
    lamp:{style:'reflector',x:.56,y:[.735,.88],Y:[.73,.9],z:.3,S:[.8,.89]},tails:{x:.8,y:[.86,1.3],Y:[.86,1.3],z:.13,S:[.88,1.28]},
    grille:'chrome',mouth:[.42,.48,.735,.86],intake:[.5,.52,.36,.5],place:[.6,.78],belly:.32}),
  pickup:D({length:5.88,width:2.0,height:1.92,front:2.78,rear:-3.1,axles:[1.83,-1.83],radius:.395,track:1.7,mass:2250,wheel:'six',wheels:['six','steel','five'],clear:.33,bed:[-3.02,-1.14],tumble:.79,beltIn:.965,taper:[.1,.6,.02,.25],bow:.14,grille:'chrome',sill:.06,cladding:.0,old:true,flare:.024,trim:'black',
    top:[[-3.1,1.1],[-3.085,1.27],[-3.0,1.29],[-1.15,1.29],[-1.135,1.3],[-1.02,1.81],[-.9,1.88],[-.5,1.915],[.1,1.92],[.55,1.895],[.78,1.84],[1.46,1.32],[1.56,1.28],[2.1,1.24],[2.48,1.18],[2.66,1.09],[2.74,.99],[2.78,.82]],
    belt:[[-3.1,1.1],[-2.9,1.25],[-1.1,1.25],[.5,1.225],[1.5,1.2],[2.3,1.12],[2.78,.82]],
    screen:[1.42,.82],back:[-1.03,-1.13],panes:[[-.93,-.02],[.08,1.16]],rearCut:.03,light:[.85,1.06],tail:[.9,1.24],glass:[1.42,.82,-.9,-1.13],
    prow:[[.3,.03],[.44,-.04],[.68,-.04],[.74,.02],[1.05,.05]],stern:[[.3,0],[1.2,0]],
    lamp:{style:'reflector',x:.62,y:[.84,1.05],Y:[.84,1.05],z:.26,S:[.88,1.04]},tails:{x:.8,y:[.9,1.25],Y:[.9,1.25],z:.12,S:[.9,1.25]},
    mouth:[.56,.58,.82,1.05],intake:[.5,.52,.5,.6],bumper:[.46,.7],place:[.58,.6]}),
  van:D({length:5.55,width:2.02,height:2.12,front:2.62,rear:-2.93,axles:[1.68,-1.62],radius:.35,track:1.73,mass:2150,wheel:'steel',clear:.21,panel:true,cladding:.03,flank:SLAB,flare:.012,prow:[[.2,.05],[.34,0],[.6,0],[.68,.03],[1.0,.04]],stern:[[.2,0],[.5,-.02],[.56,0]],lamp:{style:'square',x:.6,y:[.78,.92],Y:[.8,1.02],z:.34,S:[.93,1.04]},tails:{x:.86,y:[.95,1.42],Y:[.95,1.42],z:.12,S:[.95,1.42]},mouth:[.5,.56,.73,.93],intake:[.52,.55,.38,.52],place:[.62,.66],lowBumper:.66,tumble:.87,beltIn:.975,taper:[.16,.7,.02,.3],crown:.045,edge:.11,grille:'mesh',doors:1,
    top:[[-2.93,1.96],[-2.915,2.05],[-2.85,2.1],[-2.4,2.12],[.3,2.12],[.8,2.1],[1.08,2.03],[2.05,1.21],[2.16,1.16],[2.38,1.06],[2.52,.97],[2.59,.87],[2.62,.72]],
    belt:[[-2.93,1.18],[-.8,1.19],[.6,1.18],[1.6,1.13],[2.3,1.0],[2.62,.72]],
    screen:[2.01,1.12],back:null,panes:[[.42,1.72]],rearCut:0,light:[.8,1.0],tail:[.95,1.42],glass:[2.02,1.1,-2.78,-2.88]}),
  truck:D({length:7.5,width:2.1,height:2.32,front:3.02,rear:-.1,axles:[2.2,-2.3],radius:.41,track:1.78,mass:4600,wheel:'steel',clear:.36,cargo:[-4.45,.5,2.42,3.28],tumble:.88,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:'bars',doors:1,flare:.01,prow:[[.3,.04],[.42,-.03],[.62,-.03],[.7,.02],[1.1,.04]],lamp:{style:'square',x:.64,y:[.86,1.06],Y:[.86,1.06],z:.22,S:[.9,1.05]},mouth:[.56,.58,.8,1.08],intake:[.4,.42,.5,.58],place:[.55,0],bumper:[.42,.7],
    top:[[-.1,2.2],[-.07,2.27],[.1,2.31],[.8,2.32],[1.2,2.29],[1.42,2.2],[2.2,1.42],[2.3,1.38],[2.62,1.32],[2.86,1.2],[2.97,1.07],[3.02,.9]],
    belt:[[-.1,1.36],[.8,1.36],[1.7,1.32],[2.4,1.22],[3.02,.9]],
    screen:[2.16,1.46],back:null,panes:[[.72,1.92]],rearCut:0,light:[.88,1.06],tail:[.6,.8],glass:[2.18,1.5,.2,.1]}),
  minivan:D({length:5.15,width:1.98,height:1.76,front:2.47,rear:-2.68,axles:[1.53,-1.53],radius:.35,track:1.7,mass:2030,wheel:'multi',wheels:['multi','split','cap'],clear:.18,tumble:.77,taper:[.17,.85,.08,.5],grille:'mesh',seats:3,wing:.07,flank:SLAB,trim:'bright',slide:true,
    top:[[-2.68,.95],[-2.665,1.13],[-2.62,1.24],[-2.46,1.57],[-2.38,1.67],[-1.7,1.735],[-.5,1.76],[.2,1.74],[.5,1.685],[1.52,1.1],[1.63,1.065],[1.95,1.01],[2.2,.955],[2.36,.885],[2.44,.79],[2.47,.63]],
    belt:[[-2.68,.94],[-2.4,1.12],[-.8,1.07],[.6,1.03],[1.45,1.0],[2.1,.87],[2.47,.6]],
    screen:[1.47,.54],back:[-2.4,-2.6],panes:[[-2.28,-1.3],[-1.2,-.14],[-.04,1.14]],rearCut:.1,light:[.68,.82],tail:[.92,1.12],glass:[1.47,.54,-2.35,-2.6],
    prow:[[.18,.07],[.32,0],[.5,0],[.62,.02],[.8,.06]],stern:[[.22,.07],[.36,0],[.64,0],[.72,.045],[1.2,.05]],
    lamp:{style:'slim',day:'top',x:.52,y:[.69,.755],Y:[.7,.845],z:.5,S:[.81,.86]},tails:{x:.5,y:[.96,1.04],Y:[.9,1.13],z:.24,S:[1.03,1.13]},
    mouth:[.46,.5,.6,.73],intake:[.66,.56,.26,.5],gap:[.72,.9,.3,.42],place:[.46,.8]}),
  coupe:D({length:4.76,width:1.91,height:1.375,front:2.27,rear:-2.49,axles:[1.36,-1.36],radius:.35,track:1.63,mass:1660,wheel:'split',wheels:['split','five','multi'],clear:.15,tumble:.67,doors:1,grille:'mesh',taper:[.13,.6,.09,.6],flank:FLANK,flare:.034,dome:.022,
    top:[[-2.49,.84],[-2.465,1.03],[-2.4,1.085],[-2.2,1.085],[-1.95,1.08],[-1.0,1.285],[-.62,1.345],[-.25,1.375],[0,1.36],[.22,1.31],[.98,1.0],[1.08,.985],[1.6,.955],[1.98,.905],[2.16,.835],[2.24,.74],[2.27,.62]],
    belt:[[-2.49,.84],[-1.95,1.025],[-1.3,1.01],[-.6,.965],[.2,.94],[1.0,.925],[1.9,.84],[2.27,.62]],
    screen:[.95,.24],back:[-.96,-1.92],panes:[[-1.0,-.6],[-.52,.75]],rearCut:.22,light:[.66,.78],tail:[.8,.97],glass:[.95,.24,-.9,-1.92],
    prow:[[.15,.08],[.28,0],[.46,.01],[.7,.0],[.8,.03]],stern:[[.2,.08],[.36,0],[.62,0],[.72,.05],[1.0,.03]],
    lamp:{style:'slim',day:'hook',x:.56,y:[.68,.755],Y:[.67,.785],z:.34,S:[.72,.78]},tails:{x:.5,y:[.81,.95],Y:[.81,.95],z:.1,S:[.84,.93],bars:3},
    mouth:[.5,.54,.56,.75],intake:[.6,.56,.24,.4],gap:[.7,.88,.26,.42],place:[.46,.66]}),
  police:D({length:5.05,width:2.0,height:1.78,front:2.47,rear:-2.58,axles:[1.51,-1.51],radius:.375,track:1.7,mass:2150,wheel:'steel',clear:.22,sill:.12,livery:'police',lightbar:true,tumble:.79,flank:FLANK,flare:.022,grille:'mesh',wing:.07,
    top:[[-2.58,1.0],[-2.565,1.2],[-2.52,1.28],[-2.33,1.6],[-2.24,1.69],[-1.6,1.755],[-.5,1.78],[.02,1.77],[.32,1.71],[1.18,1.18],[1.28,1.155],[1.85,1.135],[2.17,1.105],[2.36,1.05],[2.44,.95],[2.47,.8]],
    belt:[[-2.58,1.0],[-2.32,1.21],[-.8,1.15],[.2,1.12],[1.14,1.08],[2.0,1.02],[2.47,.8]],
    screen:[1.15,.36],back:[-2.27,-2.49],panes:[[-2.14,-1.42],[-1.32,-.3],[-.19,.9]],rearCut:.14,light:[.83,.96],tail:[.98,1.12],glass:[1.15,.36,-2.2,-2.49],
    prow:[[.22,.07],[.36,0],[.6,0],[.75,.015],[.98,.05]],stern:[[.25,.07],[.42,0],[.72,0],[.79,.045],[1.25,.06]],
    lamp:{style:'slim',day:'top',x:.56,y:[.86,.93],Y:[.84,.975],z:.4,S:[.92,.98]},tails:{x:.5,y:[1.0,1.08],Y:[.98,1.12],z:.28,S:[1.03,1.12]},
    mouth:[.5,.54,.7,.93],intake:[.6,.6,.36,.54],gap:[.7,.9,.38,.6],place:[.62,.86],belly:.36}),
  ambulance:D({length:6.9,width:2.1,height:2.2,front:2.95,rear:-.2,axles:[2.1,-2.1],radius:.39,track:1.76,mass:5200,wheel:'steel',clear:.3,cargo:[-3.95,.5,2.36,2.78],tumble:.87,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:'bars',doors:1,flare:.01,prow:[[.3,.04],[.42,-.03],[.62,-.03],[.7,.02],[1.1,.04]],lamp:{style:'square',x:.64,y:[.81,1.0],Y:[.81,1.0],z:.22,S:[.85,.99]},mouth:[.56,.58,.76,1.02],intake:[.4,.42,.48,.56],place:[.55,0],bumper:[.4,.66],livery:'ambulance',lightbar:true,box:'ambulance',fixedPaint:[.8,.8,.79],
    top:[[-.2,2.08],[-.17,2.15],[0,2.19],[.7,2.2],[1.1,2.17],[1.32,2.09],[2.1,1.35],[2.2,1.31],[2.52,1.25],[2.78,1.13],[2.9,1.0],[2.95,.84]],
    belt:[[-.2,1.3],[.8,1.3],[1.7,1.25],[2.3,1.15],[2.95,.84]],
    screen:[2.06,1.36],back:null,panes:[[.62,1.82]],rearCut:0,light:[.83,1.0],tail:[.6,.8],glass:[2.08,1.4,.1,0]}),
  bus:D({length:11.6,width:2.55,height:3.05,front:5.75,rear:-5.85,axles:[2.95,-2.95],radius:.48,track:2.1,mass:12500,wheel:'freight',clear:.34,tumble:.965,beltIn:.995,taper:[.06,.35,.05,.35],bow:.14,edge:.14,crown:.05,grille:'none',doors:0,livery:'bus',fixedPaint:[.72,.73,.74],bus:true,
    top:[[-5.85,2.7],[-5.82,2.88],[-5.7,3.0],[-5.3,3.05],[5.2,3.05],[5.5,3.02],[5.62,2.94],[5.72,1.45],[5.75,.8]],
    belt:[[-5.85,1.35],[5.7,1.35],[5.75,.8]],
    screen:[5.72,5.6],back:null,panes:[[-5.3,-4.02],[-3.92,-2.64],[-2.54,-1.26],[-1.16,-.66],[.3,1.5],[1.6,2.88],[4.95,5.5]],rearDoor:[-.56,.2],rearCut:0,light:[.72,.9],tail:[1.0,1.5],glass:[5.7,5.4,-5.4,-5.6]}),
  // A modern aero tractor: sloped hood with the fenders in it, raked glass, a roof fairing over the sleeper.
  semi:D({length:7.0,width:2.5,height:3.78,front:3.85,rear:-.15,axles:[2.55,-2.2],radius:.51,track:2.05,mass:8600,wheel:'freight',clear:.42,tractor:true,sleeper:[-.05,.75],tumble:.9,beltIn:.985,taper:[.15,1.9,0,.08],edge:.16,crown:.07,bow:.22,grille:'chrome',doors:1,hitch:-2.0,
    top:[[-.15,3.55],[-.12,3.66],[0,3.73],[.45,3.78],[.95,3.62],[1.2,3.3],[1.4,3.1],[1.58,3.04],[1.68,2.98],[2.12,2.16],[2.24,2.1],[2.9,2.0],[3.4,1.88],[3.66,1.68],[3.8,1.4],[3.85,1.05]],
    belt:[[-.15,2.02],[1.3,2.02],[2.1,2.0],[2.9,1.88],[3.5,1.6],[3.85,1.05]],
    screen:[2.1,1.72],back:null,panes:[[1.34,2.02]],rearCut:0,light:[1.12,1.36],tail:[.7,.9],glass:[2.1,1.72,.2,.1],end:-3.5,cabFoot:[[-.15,1.13],[1.88,1.13],[1.98,.62],[3.85,.62]]}),
  trailer:D({length:13.6,width:2.58,height:4.1,front:8.1,rear:-5.5,axles:[.65,-.65],radius:.5,track:2.05,mass:11000,wheel:'freight',clear:1.1,trailer:true,kingpin:7.0,fixedPaint:[.78,.79,.8],light:[1,1.1],tail:[.95,1.15],
    top:[[-5.5,4.1],[8.1,4.1]],belt:[[-5.5,1.2],[8.1,1.2]],screen:[0,0],back:null,panes:[],glass:[0,0,0,0]}),
  // A classic long-hood conventional: square hood between separate fenders, upright glass, a raised flat-top sleeper.
  rig:D({length:7.4,width:2.45,height:3.5,front:4.05,rear:-.15,axles:[2.7,-2.2],radius:.51,track:2.05,mass:8900,wheel:'freight',clear:.45,tractor:true,classic:true,sleeper:[-.05,.6],hood:[1.86,.66],tumble:.975,beltIn:.99,taper:[.02,.3,0,.05],edge:.08,crown:.025,bow:.03,grille:'chrome',doors:1,hitch:-2.0,
    top:[[-.15,3.42],[-.12,3.49],[0,3.5],[.62,3.5],[.7,3.42],[.76,3.12],[.84,3.07],[1.5,3.07],[1.58,3.04],[1.7,2.32],[1.8,2.24],[3.86,2.16],[3.98,2.1],[4.03,2.0],[4.05,1.86]],
    belt:[[-.15,2.12],[1.6,2.12],[1.8,2.06],[3.9,2.02],[4.05,1.84]],
    screen:[1.72,1.6],back:null,panes:[[.92,1.62]],rearCut:0,light:[1.2,1.42],tail:[.7,.9],glass:[1.72,1.6,.2,.1],end:-3.5,cabFoot:[[-.15,1.16],[1.82,1.16],[1.9,.66],[4.05,.66]]}),
  // ---- the fleet of today (appended: parked packets count by the first fourteen) ----
  // Small crossover: a tall hatchback on black arches, slim day lamps over the main ones.
  cuvs:D({length:4.4,width:1.82,height:1.62,front:2.2,rear:-2.2,axles:[1.32,-1.32],radius:.348,track:1.57,mass:1440,wheel:'split',wheels:['split','multi','five'],clear:.21,cladding:.062,roofRails:true,sill:.17,grille:'mesh',wing:.08,flank:FLANK,flare:.024,tumble:.77,
    top:[[-2.2,.95],[-2.185,1.13],[-2.13,1.2],[-1.94,1.47],[-1.86,1.545],[-1.45,1.59],[-.55,1.62],[-.1,1.608],[.16,1.55],[.93,1.095],[1.03,1.075],[1.6,1.055],[1.92,1.025],[2.09,.975],[2.17,.88],[2.2,.75]],
    belt:[[-2.2,.95],[-1.95,1.2],[-1.2,1.145],[0,1.09],[.94,1.045],[1.8,.98],[2.2,.75]],
    screen:[.9,.2],back:[-1.88,-2.12],panes:[[-1.62,-1.29],[-1.17,-.29],[-.18,.72]],rearCut:.18,light:[.74,.88],tail:[.94,1.1],glass:[.9,.2,-1.8,-2.12],
    prow:[[.22,.08],[.36,0],[.55,0],[.7,.015],[.88,.06]],stern:[[.25,.08],[.4,0],[.66,0],[.74,.05],[1.2,.06]],
    lamp:{style:'split',day:'top',x:.5,y:[.855,.885],Y:[.845,.9],z:.34,S:[.875,.905],low:[.7,.92,.56,.72]},tails:{x:.5,y:[.98,1.05],Y:[.95,1.1],z:.28,S:[1.02,1.1]},
    mouth:[.56,.46,.62,.8],intake:[.6,.56,.3,.48],place:[.5,.84],belly:.44,skid:true}),
  // The compact crossover, the commonest car there is: upright nose, level shoulder, a hatch under a wing.
  cuvm:D({length:4.65,width:1.87,height:1.69,front:2.27,rear:-2.38,axles:[1.35,-1.35],radius:.363,track:1.61,mass:1630,wheel:'five',wheels:['five','split','multi'],clear:.2,cladding:.05,roofRails:true,sill:.15,grille:'mesh',wing:.09,flank:FLANK,flare:.022,tumble:.78,trim:'bright',
    top:[[-2.38,.95],[-2.365,1.16],[-2.31,1.235],[-2.13,1.52],[-2.05,1.605],[-1.55,1.66],[-.6,1.69],[-.16,1.68],[.13,1.62],[.94,1.15],[1.04,1.13],[1.64,1.11],[2.0,1.075],[2.16,1.03],[2.24,.945],[2.27,.8]],
    belt:[[-2.38,.95],[-2.13,1.2],[-1.2,1.19],[0,1.14],[.95,1.095],[1.9,1.02],[2.27,.8]],
    screen:[.91,.17],back:[-2.07,-2.3],panes:[[-1.86,-1.36],[-1.24,-.3],[-.19,.74]],rearCut:.14,light:[.8,.92],tail:[.96,1.14],glass:[.91,.17,-2.0,-2.3],
    prow:[[.2,.08],[.34,0],[.55,0],[.72,.012],[.92,.055]],stern:[[.24,.08],[.38,0],[.66,0],[.74,.05],[1.2,.06]],
    lamp:{style:'slim',day:'top',x:.55,y:[.82,.895],Y:[.81,.935],z:.42,S:[.89,.94]},tails:{x:.52,y:[1.0,1.075],Y:[.97,1.13],z:.33,S:[1.05,1.13]},
    mouth:[.46,.55,.62,.895],intake:[.62,.56,.28,.46],gap:[.7,.88,.4,.6],place:[.5,.86],belly:.42}),
  // Three rows: long, tall, squared off, a wide grille and upright tail lamps.
  cuvl:D({length:5.0,width:1.96,height:1.77,front:2.4,rear:-2.6,axles:[1.44,-1.44],radius:.385,track:1.68,mass:2010,wheel:'split',wheels:['split','six','multi'],clear:.21,cladding:.045,roofRails:true,sill:.14,seats:3,grille:'mesh',wing:.07,flank:SLAB,flare:.024,tumble:.8,taper:[.13,.6,.07,.45],trim:'bright',
    top:[[-2.6,1.0],[-2.585,1.22],[-2.54,1.3],[-2.39,1.6],[-2.31,1.69],[-1.75,1.745],[-.6,1.77],[-.1,1.76],[.19,1.7],[1.03,1.21],[1.13,1.19],[1.75,1.17],[2.12,1.14],[2.29,1.09],[2.37,.99],[2.4,.84]],
    belt:[[-2.6,1.0],[-2.35,1.23],[-1.2,1.225],[0,1.19],[1.04,1.15],[2.0,1.085],[2.4,.84]],
    screen:[1.0,.23],back:[-2.33,-2.53],panes:[[-2.16,-1.44],[-1.32,-.31],[-.2,.82]],rearCut:.08,light:[.82,1.02],tail:[.92,1.3],glass:[1.0,.23,-2.26,-2.53],
    prow:[[.22,.07],[.36,0],[.58,0],[.76,.01],[1.02,.045]],stern:[[.25,.07],[.4,0],[.7,0],[.77,.05],[1.3,.055]],
    lamp:{style:'square',day:'hook',x:.6,y:[.83,1.0],Y:[.83,1.02],z:.3,S:[.93,1.02]},tails:{x:.8,y:[.9,1.32],Y:[.9,1.32],z:.15,S:[.94,1.3]},
    mouth:[.54,.57,.72,1.0],intake:[.62,.6,.32,.5],gap:[.72,.9,.36,.6],place:[.56,.88],belly:.4,skid:true}),
  // The square off-roader: flat panels, upright glass, round lamps at the ends of a plain dark band, a spare on the tailgate.
  boxy:D({length:4.6,width:1.9,height:1.85,front:2.18,rear:-2.28,axles:[1.4,-1.4],radius:.405,track:1.62,mass:2020,wheel:'six',wheels:['six','steel','five'],clear:.28,cladding:.085,sill:.06,grille:'mesh',flank:[[0,.03],[.08,.006],[.3,0],[.6,0],[.76,.0],[.86,.004],[.95,.012]],flare:.03,tumble:.93,beltIn:.97,edge:.07,crown:.02,bow:.05,taper:[.05,.35,.02,.2],spare:true,dome:.0,
    top:[[-2.28,1.2],[-2.27,1.66],[-2.24,1.8],[-2.16,1.835],[-1.4,1.85],[0,1.85],[.5,1.84],[.66,1.8],[1.02,1.27],[1.1,1.235],[1.6,1.215],[1.98,1.19],[2.1,1.15],[2.155,1.08],[2.18,.94]],
    belt:[[-2.28,1.18],[-2.1,1.2],[0,1.19],[1.05,1.17],[1.9,1.1],[2.18,.94]],
    screen:[.99,.68],back:[-2.255,-2.275],panes:[[-2.1,-1.2],[-1.08,-.24],[-.12,.8]],rearCut:0,light:[.92,1.1],tail:[.95,1.16],glass:[.99,.68,-2.2,-2.27],
    prow:[[.3,-.06],[.62,-.06],[.66,.03],[1.1,.03]],stern:[[.3,-.05],[.6,-.05],[.64,0],[1.8,0]],
    lamp:{style:'round',day:'ring',x:.66,y:[.92,1.1],Y:[.92,1.1],z:0,S:[.92,1.1]},tails:{x:.84,y:[.95,1.17],Y:[.95,1.17],z:.1,S:[.95,1.17]},
    mouth:[.6,.6,.88,1.09],bumper:[.4,.62],place:[.52,.76],rearPane:[.72,1.27,.7,1.68]}),
  // Today's sedan: long hood, low nose, a roof that runs on into the deck.
  sedann:D({length:4.86,width:1.86,height:1.445,front:2.37,rear:-2.49,axles:[1.415,-1.415],radius:.338,track:1.61,mass:1540,wheel:'multi',wheels:['multi','split','five'],grille:'mesh',flank:FLANK,flare:.026,tumble:.69,trim:'bright',taper:[.15,.75,.12,.75],
    top:[[-2.49,.86],[-2.47,1.045],[-2.41,1.1],[-2.24,1.115],[-1.96,1.12],[-1.05,1.36],[-.7,1.415],[-.22,1.445],[.08,1.435],[.34,1.385],[1.28,.985],[1.38,.965],[1.78,.925],[2.08,.865],[2.25,.785],[2.33,.7],[2.37,.59]],
    belt:[[-2.49,.86],[-2.2,1.05],[-1.3,1.0],[0,.955],[1.25,.925],[1.95,.84],[2.37,.59]],
    screen:[1.24,.34],back:[-1.02,-1.93],panes:[[-1.52,-1.16],[-1.05,-.16],[-.06,1.02]],rearCut:.26,light:[.62,.74],tail:[.86,1.0],glass:[1.24,.34,-.96,-1.93],
    prow:[[.17,.08],[.3,0],[.46,0],[.6,.015],[.74,.05]],stern:[[.22,.08],[.38,0],[.66,0],[.74,.04],[1.1,.02]],
    lamp:{style:'slim',day:'hook',x:.46,y:[.645,.695],Y:[.64,.765],z:.48,S:[.725,.775]},tails:{x:.4,y:[.9,.955],Y:[.86,1.0],z:.34,S:[.95,1.01]},
    mouth:[.34,.45,.585,.665],intake:[.74,.52,.24,.52],gap:[.76,.92,.26,.42],place:[.4,.72]}),
  // The full-size crew cab of today: a wall of a nose, stacked lamps, a high shoulder.
  pickupn:D({length:5.88,width:2.03,height:1.96,front:2.78,rear:-3.1,axles:[1.845,-1.845],radius:.42,track:1.73,mass:2350,wheel:'six',wheels:['six','split','five'],clear:.31,bed:[-3.02,-1.27],tumble:.8,beltIn:.965,taper:[.08,.5,.02,.25],bow:.12,grille:'mesh',sill:.05,cladding:.03,flank:SLAB,flare:.03,dome:.03,trim:'black',step:true,
    top:[[-3.1,1.2],[-3.085,1.38],[-3.0,1.4],[-1.28,1.4],[-1.265,1.41],[-1.15,1.85],[-1.03,1.92],[-.5,1.955],[.1,1.96],[.52,1.93],[.74,1.875],[1.44,1.42],[1.54,1.385],[2.1,1.36],[2.48,1.315],[2.66,1.24],[2.74,1.13],[2.78,.98]],
    belt:[[-3.1,1.2],[-2.9,1.35],[-1.2,1.33],[.5,1.295],[1.45,1.275],[2.3,1.22],[2.78,.98]],
    screen:[1.4,.78],back:[-1.16,-1.265],panes:[[-1.06,-.17],[-.07,1.12]],rearCut:.03,light:[.86,1.14],tail:[.98,1.36],glass:[1.4,.78,-1.03,-1.26],
    prow:[[.3,.02],[.46,-.05],[.72,-.05],[.79,.0],[1.2,.035]],stern:[[.3,0],[1.4,0]],
    lamp:{style:'square',day:'hook',x:.64,y:[.86,1.14],Y:[.86,1.14],z:.22,S:[.94,1.13]},tails:{x:.8,y:[.98,1.37],Y:[.98,1.37],z:.13,S:[.98,1.37]},
    mouth:[.58,.6,.8,1.17],intake:[.42,.44,.5,.6],bumper:[.44,.73],place:[.58,.64]}),
};
/** What one calls them. */
export const NAMES={suv:'SUV',cuvs:'small crossover',cuvm:'crossover',cuvl:'large crossover',boxy:'off-roader',sedann:'sedan',pickupn:'pickup',hatch:'hatchback',police:'police car',semi:'tractor',rig:'tractor'};
/** Order is what parked packets count by: append only. */
export const TYPES=Object.keys(SPECS);
// Which body of its family a car has, as shares: Experian's registrations by segment, a third of all in the shapes of the
// 2000s. A parked packet knows five families only; every member keeps within the length its stall was measured for.
const FAMILY={
  sedan:[['sedann',.47],['sedan',.53]],
  suv:[['cuvm',.33],['cuvs',.17],['cuvl',.19],['suv',.23],['boxy',.08]],
  pickup:[['pickupn',.53],['pickup',.47]],
};
/** One of a family by u in 0..1. */
export function memberOf(family,u) {
  const list=FAMILY[family];
  if (!list) return family;
  for (const [type,share] of list) if ((u-=share)<0) return type;
  return list[0][0];
}
/** The body of a parked car of a family, by its place's own number. */
export function parkedBody(family,u) {
  if (family==='sedan') return u<.1?'coupe':u<.34?'cuvs':memberOf(family,(u-.34)/.66);
  if (family==='suv') return u<.16?'minivan':memberOf(family,(u-.16)/.84);
  return memberOf(family,u);
}
/** Those one can drive. */
export const DRIVEN=TYPES.filter(t=>!SPECS[t].trailer);

/** Piecewise-linear lookup in [[x,y]...] sorted by ascending x, a little smoothed at the knots. */
export function line(points,x,soft=.5) {
  if (x<=points[0][0]) return points[0][1];
  for (let i=1;i<points.length;i++) if (x<=points[i][0]) {
    const [x0,y0]=points[i-1],[x1,y1]=points[i];
    const t=(x-x0)/(x1-x0),m0=i>1?(y1-points[i-2][1])/(x1-points[i-2][0])*(x1-x0):y1-y0,m1=i<points.length-1?(points[i+1][1]-y0)/(points[i+1][0]-x0)*(x1-x0):y1-y0;
    const a=m0*soft+(y1-y0)*(1-soft),b=m1*soft+(y1-y0)*(1-soft),t2=t*t,t3=t2*t;
    return y0*(2*t3-3*t2+1)+a*(t3-2*t2+t)+y1*(-2*t3+3*t2)+b*(t3-t2);
  }
  return points.at(-1)[1];
}

/** Straight lines between knots. */
function knots(list,x) {
  if (x<=list[0][0]) return list[0][1];
  for (let i=1;i<list.length;i++) if (x<=list[i][0]) {const [a,p]=list[i-1],[b,q]=list[i];return p+(q-p)*(x-a)/(b-a);}
  return list.at(-1)[1];
}

/** The surface every part is measured from: heights and half widths at a station. */
export function formOf(spec) {
  const half=spec.width/2,{front,rear,clear}=spec,[kf,rf,kr,rr]=spec.taper;
  const ends=z=>{
    const df=front-z,dr=z-rear,e=(d,r,k)=>d<r?k*Math.pow(1-Math.max(0,d)/r,2.5):0,round=d=>d<.07?.05*(1-Math.sqrt(Math.max(0,1-(1-Math.max(0,d)/.07)**2))):0;
    let w=half*(1-e(df,rf,kf)-e(dr,rr,kr))-round(df)-round(dr);
    // A hood narrower than the cab, stepped in at the cowl (its fenders are parts).
    if (spec.hood && z>spec.hood[0]) {const t=Math.min(1,(z-spec.hood[0])/.18);w=Math.min(w,w+(spec.hood[1]-w)*t*t*(3-2*t));}
    return {w,lift:round(df)+round(dr)+e(df,.55,.1)+e(dr,.5,.09)};
  };
  const top=z=>line(spec.top,z),belt=z=>Math.min(line(spec.belt,z),top(z)-.055),H=spec.height;
  /** Half width at a height above the belt. */
  const wide=(z,y)=>{
    const {w}=ends(z),b=line(spec.belt,z),f=Math.max(0,(y-b)/Math.max(.3,H-b));
    return w*(spec.beltIn-(spec.beltIn-spec.tumble)*Math.pow(f,1.2));
  };
  const plain=spec.bus || spec.trailer || spec.tractor,arch=spec.radius+.062;
  /** How far in from the widest the side stands at a height below the belt: tucked at the sill, a crease under the shoulder, full over the wheels. */
  const flank=(z,y)=>{
    if (plain) return 0;
    const b=belt(z),f=(y-clear)/Math.max(.1,b-clear);
    let u=0;
    for (const a of spec.axles) if (a>rear) u=Math.max(u,1-(Math.abs(z-a)/(arch+.24))**2);
    const swell=u*Math.max(0,1-Math.max(0,f-.62)/.3);
    return knots(spec.flank,f)*(1-.75*swell)-spec.flare*swell;
  };
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  /** Where a point of the shell at station z stands along the car: the nose and tail are bowed in plan and stepped in height. */
  const along=(x,y,z)=>{
    let q=z-spec.bow*(x/half)**2*Math.max(0,1-(front-z)/1.5)+spec.bow*.7*(x/half)**2*Math.max(0,1-(z-rear)/.8);
    if (!plain) q+=knots(spec.stern,y)*(1-ease((z-rear)/.5))-knots(spec.prow,y)*(1-ease((front-z)/.55));
    return q;
  };
  /** Height of the skin over the middle at a point across: roofs and lids fall away to the sides, a hood stands up in a dome between two creases. */
  const over=(x,z)=>{
    const T=top(z),e=Math.max(.1,wide(z,T-spec.edge)-spec.edge),u=Math.min(1.1,Math.abs(x)/e),d=plain || spec.hood?0:spec.dome*ease((z-spec.screen[0])/.35)*ease((front-z)/.3);
    return T-spec.crown*u*u-d*ease((u-.5)/.42);
  };
  return {half,ends,top,belt,wide,flank,along,over,nose:(x,y)=>along(x,y,front),tail:(x,y)=>along(x,y,rear),edge:spec.edge};
}
