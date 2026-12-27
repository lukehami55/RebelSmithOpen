// Sizes and lines of every kind of vehicle. Pure data.
// Frame: +z front, +y up, +x left, origin on the ground midway between the axles.
//   top    the silhouette over the middle, rear to front: deck, rear glass, roof, windscreen, hood
//   belt   the shoulder the windows stand on
//   screen windscreen foot and head (z); back: rear glass head and foot (z), or null
//   end    rearmost point, boxes and frames included; tall: its highest
//   panes  side windows [z rear, z front]; their shape follows the belt and the roof
//   glow   where a long way off its lamps shine: head [metres out, up], tail [out, up]; without it, at .36 of the width
//   arm    a school bus's stop arm: the line it swings about [x, z]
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
  sedan:D({length:4.958,width:1.87,height:1.45,front:2.347,rear:-2.611,axles:[1.35,-1.35],radius:.34,track:1.55,mass:1620,wheel:'cap',wheels:['cap','six','cap','steel'],old:true,tumble:.66,trim:'black',flare:.012,
    top:[[-2.611,.6],[-2.57,.8],[-2.43,.95],[-2.26,1.02],[-1.75,1.05],[-1.58,1.15],[-1.24,1.39],[-1.07,1.43],[-.56,1.45],[-.04,1.43],[.3,1.35],[.81,1.05],[.98,.99],[1.49,.93],[2,.83],[2.17,.76],[2.31,.6],[2.347,.48]],
    belt:[[-2.611,.6],[-2.4,.9],[-1.6,.96],[0,.94],[.9,.93],[1.8,.8],[2.347,.48]],
    screen:[.93,.24],back:[-1.24,-1.7],panes:[[-1.16,-.39],[-.3,.62]],rearCut:.12,light:[.58,.73],tail:[.72,.87],glass:[.93,.24,-1.24,-1.7],
    prow:[[.2,.05],[.35,.01],[.45,0],[.57,.03],[.75,.14]],stern:[[.25,.05],[.42,0],[.56,0],[.68,.05],[.95,.15]],
    lamp:{style:'reflector',x:.5,y:[.6,.7],Y:[.6,.73],z:.42,S:[.64,.73]},tails:{x:.5,y:[.74,.86],Y:[.72,.87],z:.22,S:[.74,.87]},
    grille:'chrome',mouth:[.34,.4,.58,.71],intake:[.4,.46,.33,.41],place:[.45,.7]}),
  // A two-box hatchback of today: short tail, roof falling to a raked hatch under a small wing, thick rear pillar.
  hatch:D({length:4.322,width:1.77,height:1.474,front:2.17,rear:-2.152,axles:[1.32,-1.32],radius:.322,track:1.566,mass:1310,wheel:'multi',wheels:['multi','split','five'],grille:'mesh',flank:FLANK,flare:.026,
    top:[[-2.152,.963],[-2.14,1.118],[-2.086,1.176],[-2.08,1.298],[-1.32,1.412],[-.96,1.452],[-.45,1.474],[-.08,1.464],[.16,1.438],[.38,1.392],[.56,1.338],[1.35,.92],[1.688,.862],[2.084,.814],[2.146,.764],[2.17,.679]],
    belt:[[-2.152,.963],[-1.852,1.097],[-1.002,1.04],[0,.996],[1.18,.953],[1.75,.795],[2.17,.679]],
    screen:[1.18,.47],back:[-1.932,-2.065],panes:[[-1.44,-1.125],[-1.075,-.145],[-.065,.91]],rearCut:.26,light:[.592,.752],tail:[.872,1.022],glass:[1.18,.47,-1.932,-2.065],
    prow:[[.22,.077],[.36,.004],[.55,.013],[.72,.092],[.92,.249]],stern:[[.24,.118],[.42,.008],[.66,.043],[.76,.062],[1.2,.159]],
    lamp:{style:'slim',day:'foot',x:.531,y:[.592,.68],Y:[.592,.728],z:.45,S:[.715,.752]},tails:{x:.52,y:[.905,1],Y:[.872,1.022],z:.268,S:[.872,1.012]},
    mouth:[.531,.531,.6,.672],intake:[.655,.588,.265,.515],gap:[.72,.92,.28,.46],place:[.55,.8],clear:.175,tumble:.642,bow:.335,crown:.03}),
  // The family's big wagon of about 2007: square, upright, plain sides, much glass.
  suv:D({length:4.888,width:1.92,height:1.85,front:2.372,rear:-2.516,axles:[1.444,-1.444],radius:.38,track:1.62,mass:1980,wheel:'six',wheels:['six','five','steel'],clear:.25,roofRails:true,sill:.1,old:true,tumble:.76,edge:.085,bow:.12,taper:[.12,.6,.06,.4],flare:.014,trim:'black',
    top:[[-2.516,.7],[-2.46,1.2],[-2.34,1.48],[-2.17,1.7],[-2,1.79],[-1.5,1.83],[-.8,1.85],[-.15,1.82],[.35,1.74],[.69,1.57],[1.02,1.35],[1.19,1.28],[1.69,1.24],[2.03,1.2],[2.2,1.12],[2.31,.95],[2.372,.75]],
    belt:[[-2.516,.7],[-2.35,1.17],[-.8,1.2],[.2,1.19],[1.1,1.18],[1.9,1.08],[2.372,.75]],
    screen:[1.05,.38],back:[-2.13,-2.44],panes:[[-2.3,-1.15],[-1.12,-.35],[-.21,.62]],rearCut:.06,light:[.85,1.05],tail:[.84,1.17],glass:[1.05,.38,-2.13,-2.44],
    prow:[[.3,.05],[.42,0],[.68,0],[.78,.04],[1.05,.1]],stern:[[.35,.05],[.48,.05],[.68,0],[.78,.09],[1.2,.1]],
    lamp:{style:'reflector',x:.62,y:[.85,1.05],Y:[.85,1.05],z:.25,S:[.88,1.04]},tails:{x:.8,y:[.84,1.17],Y:[.84,1.17],z:.13,S:[.86,1.16]},
    grille:'bars',mouth:[.48,.56,.78,1.06],intake:[.5,.52,.4,.5],place:[.62,.95],belly:.36}),
  pickup:D({length:5.887,width:2.024,height:1.916,front:2.79,rear:-3.096,axles:[1.83,-1.83],radius:.398,track:1.776,mass:2250,wheel:'six',wheels:['six','steel','five'],clear:.34,bed:[-3.02,-1.14],tumble:.661,beltIn:.965,taper:[.1,.6,.02,.25],bow:.215,grille:'chrome',sill:.06,cladding:.0,old:true,flare:.024,trim:'black',
    top:[[-3.096,1.155],[-3.078,1.314],[-1.314,1.338],[-1.214,1.302],[-1.114,1.83],[-1.074,1.874],[-.634,1.91],[-.164,1.916],[.386,1.884],[.806,1.784],[.946,1.712],[1.466,1.308],[2.52,1.234],[2.628,1.194],[2.718,1.12],[2.79,1.115]],
    belt:[[-3.096,1.155],[-2.796,.758],[-1.946,.758],[0,1.288],[1.42,1.285],[2.37,1.192],[2.79,1.115]],
    screen:[1.42,.725],back:[-1.205,-1.195],panes:[[-.935,.07],[.17,1.21]],rearCut:.03,light:[.83,1.085],tail:[.893,1.278],glass:[1.42,.725,-1.205,-1.195],
    prow:[[.22,.451],[.36,.19],[.55,.006],[.72,.018],[.92,.065]],stern:[[.24,.113],[.42,.082],[.66,.043],[.76,.033],[1.2,.014]],
    lamp:{style:'reflector',x:.627,y:[.83,1.085],Y:[.835,1.07],z:.163,S:[.835,1.07]},tails:{x:.852,y:[.893,1.278],Y:[.893,1.278],z:.12,S:[.893,1.278]},
    mouth:[.583,.583,.8,1.086],intake:[.494,.534,.405,.49],bumper:[.46,.7],place:[.61,.655],crown:.03}),
  van:D({length:5.553,width:2,height:2.448,front:2.62,rear:-2.933,axles:[1.68,-1.62],radius:.355,track:1.771,mass:2150,wheel:'steel',clear:.25,panel:true,cladding:.03,flank:SLAB,flare:.012,prow:[[.22,.17],[.36,.015],[.55,0],[.72,.018],[.92,.071]],stern:[[.24,.175],[.42,.019],[.66,.048],[.76,.09],[1.2,.023]],lamp:{style:'square',x:.575,y:[.772,.93],Y:[.772,1.025],z:.43,S:[.86,1.055]},tails:{x:.895,y:[.97,1.478],Y:[.97,1.478],z:.12,S:[.97,1.478]},mouth:[.48,.52,.7,.915],intake:[.55,.54,.33,.532],place:[.6,.885],lowBumper:.66,tumble:.823,beltIn:.975,taper:[.16,.7,.02,.3],crown:.03,edge:.11,grille:'mesh',doors:1,
    top:[[-2.933,1.099],[-2.923,1.392],[-2.883,1.8],[-2.863,2.392],[-1.821,2.448],[.159,2.428],[.379,2.412],[.559,2.38],[.689,2.342],[.899,2.248],[1.149,2.046],[2.049,1.188],[2.431,1.06],[2.547,.994],[2.62,.925]],
    belt:[[-2.933,1.099],[-2.633,1.227],[-1.783,1.231],[0,1.231],[1.995,1.183],[2.2,1.079],[2.62,.925]],
    screen:[1.995,.615],back:null,panes:[[.585,1.77]],rearCut:0,light:[.772,1.055],tail:[.97,1.478],glass:[1.995,.615,-2.833,-2.833],bow:.265}),
  truck:D({glow:[.78,.95,1.05,.91],length:7.573,width:2.1,height:2.32,front:3.143,rear:-.1,axles:[2.25,-2.25],radius:.41,track:1.9,mass:4600,wheel:'steel',clear:.36,cargo:[-4.4,.47,2.43,3.27],tumble:.88,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:'bars',doors:1,flare:.01,prow:[[.3,.04],[.42,-.03],[.62,-.03],[.7,.02],[1.1,.04]],lamp:{style:'square',x:.64,y:[.86,1.06],Y:[.86,1.06],z:.22,S:[.9,1.05]},mouth:[.56,.58,.8,1.08],intake:[.4,.42,.5,.58],place:[.62,.92],bumper:[.42,.7],
    top:[[-.1,2.2],[-.07,2.27],[.1,2.31],[.8,2.32],[1.2,2.29],[1.42,2.2],[2.2,1.42],[2.3,1.38],[2.62,1.32],[2.86,1.2],[3.08,1.07],[3.143,.9]],
    belt:[[-.1,1.36],[.8,1.36],[1.7,1.32],[2.4,1.22],[3.143,.9]],
    screen:[2.16,1.46],back:null,panes:[[.72,1.92]],rearCut:0,light:[.88,1.06],tail:[.6,.8],glass:[2.18,1.5,.2,.1]}),
  minivan:D({length:5.16,width:1.956,height:1.756,front:2.45,rear:-2.71,axles:[1.51,-1.51],radius:.36,track:1.724,mass:2030,wheel:'multi',wheels:['multi','split','cap'],clear:.19,tumble:.621,taper:[.17,.85,.08,.5],grille:'mesh',seats:3,flank:SLAB,trim:'bright',slide:true,
    top:[[-2.71,1.006],[-2.696,1.212],[-2.53,1.568],[-2.518,1.67],[-2.108,1.714],[-1.488,1.75],[-.558,1.756],[.002,1.74],[.402,1.7],[.662,1.636],[.892,1.51],[1.732,.98],[1.924,.938],[2.348,.884],[2.438,.826],[2.45,.738]],
    belt:[[-2.71,1.006],[-2.41,1.163],[-1.56,1.133],[0,1.07],[1.625,.993],[2.03,.863],[2.45,.738]],
    screen:[1.625,.59],back:[-2.48,-2.652],panes:[[-2.28,-1.205],[-1.125,-.007],[.078,1.29]],rearCut:.1,light:[.672,.87],tail:[.918,1.165],glass:[1.625,.59,-2.48,-2.652],
    prow:[[.22,.104],[.36,.006],[.55,.006],[.72,.05],[.92,.212]],stern:[[.24,.152],[.42,.012],[.66,.04],[.76,.067],[1.2,.059]],
    lamp:{style:'slim',day:'top',x:.552,y:[.672,.778],Y:[.672,.828],z:.45,S:[.83,.87]},tails:{x:.45,y:[1.018,1.092],Y:[.918,1.165],z:.196,S:[.918,1.165]},
    mouth:[.429,.511,.6,.732],intake:[.634,.593,.28,.512],gap:[.72,.9,.3,.42],place:[.55,.87],bow:.335,crown:.03}),
  coupe:D({length:4.759,width:1.862,height:1.378,front:2.3,rear:-2.459,axles:[1.38,-1.38],radius:.35,track:1.644,mass:1660,wheel:'split',wheels:['split','five','multi'],clear:.165,tumble:.601,doors:1,grille:'mesh',taper:[.13,.6,.09,.6],flank:FLANK,flare:.034,dome:.022,
    top:[[-2.459,.88],[-2.451,1.034],[-2.431,1.042],[-2.167,1.05],[-1.877,1.036],[-1.297,1.234],[-.977,1.322],[-.587,1.374],[-.277,1.378],[.023,1.348],[.343,1.274],[.503,1.206],[1.003,.938],[1.483,.894],[2.189,.806],[2.273,.758],[2.3,.686]],
    belt:[[-2.459,.88],[-2.159,.988],[-1.309,.979],[0,.925],[.945,.914],[1.88,.785],[2.3,.686]],
    screen:[.945,.3],back:[-2.409,-1.89],panes:[[-1.18,-.55],[-.48,.67]],rearCut:.22,light:[.602,.738],tail:[.792,.915],glass:[.945,.3,-2.409,-1.89],
    prow:[[.22,.088],[.36,.009],[.55,.004],[.72,.049],[.92,.209]],stern:[[.24,.12],[.42,.008],[.66,.034],[.76,.049],[1.2,.057]],
    lamp:{style:'slim',day:'hook',x:.607,y:[.602,.7],Y:[.602,.722],z:.387,S:[.7,.738]},tails:{x:.365,y:[.8,.905],Y:[.792,.915],z:.302,S:[.8,.915],bars:3},
    mouth:[.569,.548,.545,.69],intake:[.73,.644,.235,.415],gap:[.7,.88,.26,.42],place:[.47,.532],bow:.295,crown:.03}),
  police:null, // the large crossover in service dress, below
  ambulance:D({glow:[.78,.95,1.05,.52],length:6.896,width:2.1,height:2.2,front:2.893,rear:-.2,axles:[2,-2],radius:.39,track:1.9,mass:5200,wheel:'steel',clear:.3,cargo:[-3.72,.5,2.4,2.633],tumble:.87,beltIn:.97,taper:[.12,.6,0,.1],edge:.1,grille:'bars',doors:1,flare:.01,prow:[[.3,.04],[.42,-.03],[.62,-.03],[.7,.02],[1.1,.04]],lamp:{style:'square',x:.64,y:[.81,1.0],Y:[.81,1.0],z:.22,S:[.85,.99]},mouth:[.56,.58,.76,1.02],intake:[.4,.42,.48,.56],place:[.57,.74],bumper:[.4,.66],livery:'ambulance',lightbar:true,box:'ambulance',fixedPaint:[.8,.8,.79],
    top:[[-.2,2.08],[-.17,2.15],[0,2.19],[.7,2.2],[1.1,2.17],[1.32,2.09],[2.1,1.35],[2.2,1.31],[2.52,1.25],[2.78,1.13],[2.86,1.0],[2.893,.84]],
    belt:[[-.2,1.3],[.8,1.3],[1.7,1.25],[2.3,1.15],[2.893,.84]],
    screen:[2.06,1.36],back:null,panes:[[.62,1.82]],rearCut:0,light:[.83,1.0],tail:[.6,.8],glass:[2.08,1.4,.1,0]}),
  bus:D({glow:[.9,1.09,1.055,1.18],length:11.642,width:2.55,height:3,front:5.78,rear:-5.862,axles:[3.533,-3.533],radius:.5,track:2.12,place:[.6,.95],mass:12500,wheel:'freight',clear:.34,tumble:.965,beltIn:.995,taper:[.06,.35,.05,.35],bow:.14,edge:.14,crown:.05,grille:'none',doors:0,livery:'bus',fixedPaint:[.72,.73,.74],bus:true,
    top:[[-5.862,2.66],[-5.83,2.84],[-5.7,2.95],[-5.3,3],[5.2,3],[5.5,2.97],[5.62,2.94],[5.75,1.45],[5.78,.8]],
    belt:[[-5.862,1.35],[5.7,1.35],[5.78,.8]],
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
  cuvs:D({length:4.349,width:1.802,height:1.628,front:2.142,rear:-2.208,axles:[1.32,-1.32],radius:.35,track:1.58,mass:1440,wheel:'split',wheels:['split','multi','five'],clear:.215,cladding:.075,roofRails:true,sill:.17,grille:'mesh',flank:FLANK,flare:.024,tumble:.628,
    top:[[-2.208,.98],[-2.196,1.198],[-2.022,1.432],[-2.006,1.49],[-1.096,1.61],[-.786,1.628],[-.416,1.626],[-.026,1.6],[.284,1.536],[.454,1.456],[1.004,1.086],[1.264,1.066],[1.998,.964],[2.118,.908],[2.142,.842]],
    belt:[[-2.208,.98],[-1.908,1.15],[-1.058,1.112],[0,1.086],[.98,1.046],[1.722,.95],[2.142,.842]],
    screen:[.98,.27],back:[-1.943,-2.138],panes:[[-1.64,-1.228],[-1.172,-.168],[-.082,.81]],rearCut:.18,light:[.893,.982],tail:[.865,1.13],glass:[.98,.27,-1.943,-2.138],
    prow:[[.22,.124],[.36,.026],[.55,.003],[.72,.021],[.92,.077]],stern:[[.24,.15],[.42,.015],[.66,.046],[.76,.068],[1.2,.11]],
    lamp:{style:'split',day:'top',x:.555,y:[.898,.936],Y:[.893,.942],z:.433,S:[.95,.982],low:[.7,.92,.56,.72]},tails:{x:.555,y:[.955,1.03],Y:[.865,1.13],z:.198,S:[.865,1.13]},
    mouth:[.544,.599,.555,.85],intake:[.511,.577,.325,.43],place:[.5,.818],belly:.44,skid:true,bow:.26,crown:.03}),
  // The compact crossover, the commonest car there is: upright nose, level shoulder, a hatch under a wing.
  cuvm:D({length:4.581,width:1.877,height:1.688,front:2.243,rear:-2.338,axles:[1.35,-1.35],radius:.372,track:1.641,mass:1630,wheel:'five',wheels:['five','split','multi'],clear:.215,cladding:.07,roofRails:true,sill:.15,grille:'mesh',flank:FLANK,flare:.022,tumble:.619,trim:'bright',
    top:[[-2.338,1.001],[-2.32,1.206],[-2.096,1.418],[-2.08,1.524],[-1.446,1.63],[-1.116,1.668],[-.786,1.688],[-.356,1.682],[.054,1.644],[.234,1.592],[1.054,1.092],[1.414,1.052],[2.114,.936],[2.162,.922],[2.224,.88],[2.243,.809]],
    belt:[[-2.338,1.001],[-2.038,1.174],[-1.188,1.142],[0,1.103],[1.035,1.049],[1.823,.931],[2.243,.809]],
    screen:[1.035,.15],back:[-2.028,-2.265],panes:[[-1.825,-1.358],[-1.302,-.158],[-.073,.85]],rearCut:.14,light:[.752,.892],tail:[.885,1.17],glass:[1.035,.15,-2.028,-2.265],
    prow:[[.22,.129],[.36,.019],[.55,.014],[.72,.029],[.92,.093]],stern:[[.24,.15],[.42,.017],[.66,.065],[.76,.077],[1.2,.115]],
    lamp:{style:'slim',day:'top',x:.581,y:[.752,.858],Y:[.752,.88],z:.45,S:[.855,.892]},tails:{x:.49,y:[.965,1.045],Y:[.885,1.17],z:.419,S:[.925,1.04]},
    mouth:[.384,.549,.575,.862],intake:[.607,.575,.3,.445],gap:[.7,.88,.4,.6],place:[.5,.807],belly:.42,bow:.285,crown:.03}),
  // Three rows: long, tall, squared off, a wide grille and upright tail lamps.
  cuvl:D({length:4.983,width:1.957,height:1.762,front:2.42,rear:-2.563,axles:[1.44,-1.44],radius:.39,track:1.71,mass:2010,wheel:'split',wheels:['split','six','multi'],clear:.22,cladding:.062,roofRails:true,sill:.14,seats:3,grille:'mesh',flank:SLAB,flare:.024,tumble:.653,taper:[.13,.6,.07,.45],trim:'bright',
    top:[[-2.563,1.042],[-2.547,1.26],[-2.413,1.56],[-2.401,1.658],[-2.041,1.706],[-1.531,1.748],[-.581,1.762],[.029,1.73],[.329,1.668],[.479,1.622],[.609,1.562],[1.169,1.172],[2.133,1.08],[2.293,1.042],[2.42,.959]],
    belt:[[-2.563,1.042],[-2.263,1.211],[-1.413,1.197],[0,1.17],[1.14,1.136],[2,1.041],[2.42,.959]],
    screen:[1.14,.345],back:[-2.353,-2.495],panes:[[-2.15,-1.26],[-1.16,-.16],[-.07,.94]],rearCut:.08,light:[.772,.985],tail:[.795,1.33],glass:[1.14,.345,-2.353,-2.495],
    prow:[[.22,.15],[.36,.014],[.55,0],[.72,.006],[.92,.028]],stern:[[.24,.163],[.42,.014],[.66,.044],[.76,.073],[1.2,.067]],
    lamp:{style:'square',day:'hook',x:.654,y:[.772,.968],Y:[.772,.968],z:.296,S:[.8,.985]},tails:{x:.769,y:[.795,1.33],Y:[.795,1.33],z:.12,S:[.795,1.33]},
    mouth:[.511,.598,.6,.962],intake:[.562,.613,.33,.47],gap:[.72,.9,.36,.6],place:[.5,.893],belly:.4,skid:true,bow:.205,crown:.03}),
  // The square off-roader: flat panels, upright glass, round lamps at the ends of a plain dark band, a spare on the tailgate.
  boxy:D({length:4.412,width:1.805,height:1.846,front:2.164,rear:-2.248,axles:[1.42,-1.42],radius:.405,track:1.565,mass:2020,wheel:'six',wheels:['six','steel','five'],clear:.36,cladding:.085,sill:.06,grille:'mesh',flank:[[0,.03],[.08,.006],[.3,0],[.6,0],[.76,.0],[.86,.004],[.95,.012]],flare:.03,tumble:.817,beltIn:.97,edge:.07,crown:.03,bow:.062,taper:[.05,.35,.02,.2],spare:true,dome:.0,
    top:[[-2.248,1.143],[-2.232,1.194],[-2.21,1.206],[-2.188,1.706],[-2.166,1.816],[-2.154,1.82],[-1.496,1.844],[-.116,1.846],[.264,1.826],[.644,1.762],[.674,1.736],[.764,1.602],[1.004,1.22],[2.04,1.164],[2.096,1.142],[2.164,1.074]],
    belt:[[-2.248,1.143],[-1.948,1.214],[-1.098,1.212],[0,1.208],[.975,1.207],[1.744,1.131],[2.164,1.074]],
    screen:[.975,.615],back:[-2.113,-2.135],panes:[[-1.98,-1.123],[-.998,-.152],[-.048,.705]],rearCut:0,light:[.835,1.01],tail:[.9,1.15],glass:[.975,.615,-2.113,-2.135],
    prow:[[.22,.41],[.36,.156],[.55,.003],[.72,.097],[.92,.075]],stern:[[.24,.237],[.42,.048],[.66,.079],[.76,.146],[1.2,.064]],
    lamp:{style:'round',day:'ring',x:.615,y:[.835,1.01],Y:[.835,1.01],z:.12,S:[.835,1.01]},tails:{x:.814,y:[.9,1.15],Y:[.9,1.15],z:.12,S:[.9,1.15]},
    mouth:[.554,.554,.8,1.005],bumper:[.4,.62],place:[.555,.527],rearPane:[.72,1.27,.7,1.68],intake:[.576,.576,.47,.585]}),
  // Today's sedan: long hood, low nose, a roof that runs on into the deck.
  sedann:D({length:4.859,width:1.824,height:1.446,front:2.36,rear:-2.498,axles:[1.415,-1.415],radius:.336,track:1.61,mass:1540,wheel:'multi',wheels:['multi','split','five'],grille:'mesh',flank:FLANK,flare:.026,tumble:.614,trim:'bright',taper:[.15,.75,.12,.75],
    top:[[-2.498,.925],[-2.48,1.082],[-1.946,1.12],[-1.406,1.308],[-1.096,1.39],[-.926,1.42],[-.626,1.446],[-.026,1.44],[.274,1.408],[.594,1.33],[1.454,.906],[2.274,.788],[2.33,.746],[2.354,.706],[2.36,.654]],
    belt:[[-2.498,.925],[-2.198,1.039],[-1.348,1.011],[0,.96],[1.28,.933],[1.94,.772],[2.36,.654]],
    screen:[1.28,.52],back:[-1.413,-1.98],panes:[[-1.5,-1.185],[-1.135,-.125],[-.045,.99]],rearCut:.26,light:[.585,.735],tail:[.835,.985],glass:[1.28,.52,-1.413,-1.98],
    prow:[[.22,.077],[.36,.004],[.55,.013],[.72,.097],[.92,.254]],stern:[[.24,.114],[.42,.005],[.66,.03],[.76,.048],[1.2,.057]],
    lamp:{style:'slim',day:'hook',x:.548,y:[.585,.668],Y:[.585,.712],z:.45,S:[.7,.735]},tails:{x:.482,y:[.862,.96],Y:[.835,.985],z:.338,S:[.835,.985]},
    mouth:[.548,.548,.592,.664],intake:[.68,.702,.265,.47],gap:[.76,.92,.26,.42],place:[.53,.754],clear:.175,bow:.335,crown:.03}),
  // The full-size crew cab of today: a wall of a nose, stacked lamps, a high shoulder.
  pickupn:D({length:5.882,width:2.024,height:1.956,front:2.786,rear:-3.096,axles:[1.845,-1.845],radius:.42,track:1.762,mass:2350,wheel:'six',wheels:['six','split','five'],clear:.36,bed:[-3.02,-1.27],tumble:.669,beltIn:.965,taper:[.08,.5,.02,.25],bow:.15,grille:'mesh',sill:.05,cladding:.03,flank:SLAB,flare:.03,dome:.03,trim:'black',step:true,
    top:[[-3.096,1.215],[-3.078,1.398],[-1.304,1.422],[-1.204,1.386],[-1.134,1.878],[-1.104,1.91],[-.634,1.95],[-.164,1.956],[.386,1.924],[.826,1.818],[.966,1.75],[1.446,1.376],[2.562,1.302],[2.64,1.28],[2.736,1.204],[2.786,1.191]],
    belt:[[-3.096,1.215],[-2.796,.808],[-1.946,.808],[0,1.343],[1.42,1.339],[2.366,1.267],[2.786,1.191]],
    screen:[1.42,.725],back:[-1.205,-1.195],panes:[[-.935,.07],[.17,1.21]],rearCut:.03,light:[.8,1.172],tail:[.958,1.368],glass:[1.42,.725,-1.205,-1.195],
    prow:[[.22,.407],[.36,.166],[.55,.001],[.72,.016],[.92,.04]],stern:[[.24,.113],[.42,.082],[.66,.043],[.76,.033],[1.2,.014]],
    lamp:{style:'square',day:'hook',x:.692,y:[.8,1.172],Y:[.8,1.172],z:.132,S:[.8,1.165]},tails:{x:.852,y:[.958,1.368],Y:[.958,1.368],z:.12,S:[.958,1.368]},
    mouth:[.664,.664,.8,1.18],intake:[.514,.553,.405,.5],bumper:[.44,.73],place:[.61,.655],crown:.03}),
  // The school bus, a bonnet before a ribbed box. In yellow the shader draws its rails; near by it is a whole body of its own (forged.js).
  schoolbus:D({glow:[.76,.95,.78,1.33],length:11.04,width:2.5,height:3.02,front:4.344,rear:-6.696,axles:[3.304,-3.304],radius:.497,track:2.087,mass:11200,wheel:'freight',clear:.42,tumble:.965,beltIn:.995,taper:[.12,1.3,.05,.35],bow:.14,edge:.2,crown:.07,grille:'none',doors:0,livery:'bus',fixedPaint:[.83,.4,.006],bus:true,school:true,
    top:[[-6.696,2.6],[-6.66,2.86],[-6.5,2.98],[-6.1,3.02],[2.45,3.02],[2.68,2.97],[2.8,2.8],[2.92,2.4],[3,1.76],[3.35,1.73],[3.84,1.6],[4.12,1.5],[4.26,1.36],[4.344,.95]],
    belt:[[-6.696,1.6],[2.9,1.6],[3.5,1.42],[4.1,1.28],[4.344,.8]],
    screen:[2.96,2.74],back:null,panes:[[-6.2,-4.86],[-4.76,-3.41],[-3.31,-1.96],[-1.9,-.52],[-.45,.94],[1.0,2.3]],rearCut:0,light:[.88,1.02],tail:[1.09,1.4],glass:[2.96,2.7,-6.5,-6.6],place:[.66,.68],arm:[1.263,1.73]}),
  // The garbage truck, loaded from behind: a low cab before its front axle, a ribbed body, a hopper; three axles.
  garbage:D({glow:[.88,.94,1.17,1.67],length:9.482,width:2.4,height:2.95,front:3.985,rear:1.74,axles:[2.45,-2.45],tandem:true,radius:.52,track:2.08,mass:14500,wheel:'freight',clear:.5,cargo:[-5.497,1.52,2.48,3.4],tumble:.94,beltIn:.99,taper:[.03,.2,0,.05],edge:.1,bow:.05,grille:'bars',doors:1,flare:.01,
    top:[[1.74,2.7],[1.8,2.83],[2.0,2.93],[3.25,2.95],[3.45,2.89],[3.6,2.8],[3.72,2.62],[3.92,1.55],[3.95,1.1],[3.985,.7]],
    belt:[[1.74,1.5],[3.7,1.5],[3.92,1.3],[3.985,.7]],
    screen:[3.9,3.72],back:null,panes:[[2.02,2.42],[2.65,3.52]],rearCut:0,light:[.83,1.05],tail:[1.28,1.74],glass:[3.9,3.72,1.8,1.76],place:[.57,.73]}),
};
SPECS.police={...SPECS.cuvl,mass:2250,wheel:'steel',wheels:undefined,trim:undefined,roofRails:false,livery:'police',lightbar:true};
/** What one calls them. */
export const NAMES={schoolbus:'school bus',garbage:'garbage truck',suv:'SUV',cuvs:'small crossover',cuvm:'crossover',cuvl:'large crossover',boxy:'off-roader',sedann:'sedan',pickupn:'pickup',hatch:'hatchback',police:'police car',semi:'tractor',rig:'tractor'};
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
/** The body of a parked car of a family, by its place's own number; pickups: their share here against the nation's (traffic/shares.js). Where they are fewer
 *  another car stands in the stall; where they are more it stays as it is, since a car's stall may be too short for one. */
export function parkedBody(family,u,pickups=1) {
  if (family==='pickup' && u*41.3%1>=pickups) return parkedBody(u*17.9%1<.55?'suv':'sedan',u);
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
