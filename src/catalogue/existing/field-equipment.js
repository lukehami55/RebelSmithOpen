import {piece,choice,range,scheme,words} from './descriptor.js';
import {COURTS,equip} from '../../gen/recreation/plan-court.js';
import {SOCCER} from '../../gen/recreation/read-field.js';
import {makeFrame} from '../../gen/recreation/geometry.js';
import {FINISHES} from '../../gen/recreation/palette.js';

const rows=[
  ['sport.netPost','0.09 × 1.12 × 0.13','gen/recreation/pieces-sport.js:10','gen/recreation/plan-court.js:89','0'],
  ['sport.netPostTall','0.17 × 2.55 × 0.18','gen/recreation/pieces-sport.js:11','gen/recreation/plan-court.js:89','01'],
  ['sport.netBand','1 × 0.06 × 0.01','gen/recreation/pieces-sport.js:13','gen/recreation/plan-court.js:109','0'],
  ['sport.flatBand','1 × 0.06 × 0.01','gen/recreation/pieces-sport.js:17','gen/recreation/plan-court.js:112','0'],
  ['sport.centreStrap','0.05 × 0.9 × 0.01','gen/recreation/pieces-sport.js:14','gen/recreation/plan-court.js:97','0'],
  ['sport.hoop','1.83 × 3.96 × 1.96','gen/recreation/pieces-sport.js:15','gen/recreation/plan-court.js:108','01'],
  ['sport.soccerGoal','7.44 × 2.5 × 2.09','gen/recreation/pieces-sport.js:30','gen/recreation/plan-field.js:41','0'],
  ['sport.footballGoal','7.2 × 9.1 × 2.23','gen/recreation/pieces-sport.js:35','gen/recreation/plan-field.js:54','0'],
  ['sport.lacrosseGoal','1.88 × 1.85 × 2.13','gen/recreation/pieces-sport.js:42','gen/recreation/plan-field.js:81','0'],
  ['sport.hockeyGoal','1.89 × 1.25 × 1.15','gen/recreation/pieces-sport.js:48','gen/recreation/rink.js:1','0'],
  ['sport.teamBench','4.5 × 0.91 × 0.39','gen/recreation/pieces-sport.js:47','gen/recreation/plan-field.js:61','0'],
  ['sport.dugout','7.5 × 2.79 × 2.75','gen/recreation/pieces-sport.js:52','gen/recreation/plan-diamond.js:77','014'],
  ['sport.bleacher','4.54 × 2.56 × 2.97','gen/recreation/pieces-sport.js:65','gen/recreation/plan-diamond.js:84','0'],
  ['sport.base','0.38 × 0.07 × 0.38','gen/recreation/pieces-sport.js:78','gen/recreation/plan-diamond.js:61','0'],
  ['sport.mound','5.44 × 0.33 × 5.5','gen/recreation/pieces-sport.js:79','gen/recreation/plan-diamond.js:63','0'],
  ['sport.foulPole','0.53 × 6.1 × 0.12','gen/recreation/pieces-sport.js:80','gen/recreation/plan-diamond.js:92','0'],
  ['sport.scoreboard','5.6 × 5.05 × 0.35','gen/recreation/pieces-sport.js:81','gen/recreation/plan-diamond.js:97','014'],
  ['sport.umpireChair','0.85 × 2.42 × 1.06','gen/recreation/pieces-sport.js:89','','0'],
  ['sport.gate','1.16 × 1.84 × 0.06','gen/recreation/pieces-sport.js:94','gen/recreation/assemble.js:66','01'],
  ['sport.flag','0.56 × 2.15 × 0.11','gen/recreation/pieces-sport.js:100','gen/golf/plan.js:58','06'],
  ['sport.cornerFlag','0.37 × 1.5 × 0.07','gen/recreation/pieces-sport.js:107','gen/recreation/plan-field.js:37','03'],
  ['sport.pylon','0.1 × 0.46 × 0.1','gen/recreation/pieces-sport.js:113','gen/recreation/plan-field.js:55','0'],
  ['sport.rugbyGoal','6 × 7.5 × 0.4','gen/recreation/pieces-sport.js:114','gen/recreation/plan-field.js:106','0'],
  ['sport.wicket','0.24 × 0.73 × 0.03','gen/recreation/pieces-sport.js:118','gen/recreation/plan-field.js:127','0'],
  ['sport.pitchScreen','2.05 × 2.13 × 1','gen/recreation/pieces-sport.js:120','gen/recreation/plan-minor.js:22','0'],
  ['sport.stake','1.1 × 0.38 × 0.64','gen/recreation/pieces-sport.js:121','gen/recreation/plan-minor.js:47','0'],
  ['sport.archeryTarget','1.3 × 1.79 × 0.91','gen/recreation/pieces-sport.js:122','gen/recreation/plan-minor.js:54','0'],
  ['sport.tableTennis','2.74 × 0.91 × 1.6','gen/recreation/pieces-sport.js:129','gen/recreation/plan-minor.js:70','0'],
  ['sport.lightPole','3.4 × 18.33 × 0.9','gen/recreation/pieces-sport.js:135','gen/recreation/plan-diamond.js:101','0'],
  ['sport.courtLight','0.62 × 7.19 × 1.72','gen/recreation/pieces-sport.js:143','gen/recreation/plan-court.js:144','0'],
  ['sport.skateQuarter','3.65 × 2.25 × 2.75','gen/recreation/pieces-sport.js:147','gen/recreation/plan-ground.js:44','0'],
  ['sport.skateBox','3.2 × 0.44 × 1.16','gen/recreation/pieces-sport.js:157','gen/recreation/plan-ground.js:47','0'],
  ['sport.skateRail','3.2 × 0.45 × 0.2','gen/recreation/pieces-sport.js:158','gen/recreation/plan-ground.js:48','0'],
  ['sport.net','1 × 1 × 0','gen/recreation/pieces-sport.js:214','gen/recreation/plan-court.js:109','net'],
  ['sport.flatNet','1 × 1 × 0','gen/recreation/pieces-sport.js:237','gen/recreation/plan-court.js:111','net'],
  ['sport.soccerNet','7.32 × 2.44 × 2','gen/recreation/pieces-sport.js:214','gen/recreation/plan-field.js:41','net'],
  ['sport.lacrosseNet','1.83 × 1.83 × 2.1','gen/recreation/pieces-sport.js:214','gen/recreation/plan-field.js:81','net'],
  ['sport.hockeyNet','1.83 × 1.2 × 1.08','gen/recreation/pieces-sport.js:181','gen/recreation/rink.js:1','net'],
  ['sport.dugoutNet','7 × 2.45 × 2.1','gen/recreation/pieces-sport.js:214','gen/recreation/plan-diamond.js:77','net'],
  ['sport.gateNet','1.08 × 1.8 × 0','gen/recreation/pieces-sport.js:214','gen/recreation/assemble.js:66','net'],
  ['site.bench','1.8 × 0.97 × 0.57','gen/recreation/pieces-site.js:8','gen/golf/plan.js:109','01'],
  ['site.picnicTable','1.85 × 0.77 × 1.72','gen/recreation/pieces-site.js:14','gen/recreation/plan-park.js:62','01'],
  ['site.grill','0.63 × 1.04 × 0.47','gen/recreation/pieces-site.js:20','gen/recreation/plan-park.js:63','0'],
  ['site.bin','0.62 × 0.99 × 0.62','gen/recreation/pieces-site.js:26','gen/golf/plan.js:110','01'],
  ['site.shelter','9 × 4.42 × 7','gen/recreation/pieces-site.js:33','gen/recreation/plan-park.js:62','04'],
  ['site.parkSign','3 × 1.42 × 0.5','gen/recreation/pieces-site.js:42','gen/recreation/plan-park.js:54','01'],
  ['site.bikeRack','2.86 × 0.86 × 0.09','gen/recreation/pieces-site.js:49','gen/recreation/plan-park.js:65','1'],
  ['site.fountain','0.44 × 1 × 0.44','gen/recreation/pieces-site.js:50','','01'],
  ['site.lounger','0.59 × 0.87 × 1.91','gen/recreation/pieces-site.js:51','gen/recreation/plan-pool.js:87','15'],
  ['site.umbrella','2.91 × 2.71 × 2.91','gen/recreation/pieces-site.js:57','gen/recreation/plan-pool.js:85','046'],
  ['site.table','2.15 × 0.87 × 2.15','gen/recreation/pieces-site.js:68','gen/recreation/plan-pool.js:86','15'],
  ['site.poolLadder','0.52 × 1.33 × 0.75','gen/recreation/pieces-site.js:71','gen/recreation/plan-pool.js:61','0'],
  ['site.handRail','0.04 × 1.18 × 1.34','gen/recreation/pieces-site.js:75','gen/recreation/plan-pool.js:65','0'],
  ['site.diveBoard','0.6 × 1.44 × 3.2','gen/recreation/pieces-site.js:76','gen/recreation/plan-pool.js:71','0'],
  ['site.poolSlide','0.84 × 2.32 × 3.13','gen/recreation/pieces-site.js:77','gen/recreation/plan-pool.js:72','0'],
  ['site.guardChair','1.23 × 2.53 × 1.27','gen/recreation/pieces-site.js:83','gen/recreation/plan-pool.js:89','0'],
  ['site.pile','0.26 × 1 × 0.25','gen/recreation/pieces-site.js:88','','0'],
  ['site.dockBox','0.96 × 0.55 × 0.56','gen/recreation/pieces-site.js:89','','0'],
  ['golf.teeMarker','0.2 × 0.23 × 0.2','gen/golf/pieces.js:20','gen/golf/plan.js:102','06'],
  ['golf.teeSign','0.86 × 1.34 × 0.09','gen/golf/pieces.js:21','gen/golf/plan.js:107','0'],
  ['golf.ballWasher','0.17 × 1.11 × 0.23','gen/golf/pieces.js:30','gen/golf/plan.js:108','0'],
  ['golf.yardPost','0.09 × 1.2 × 0.09','gen/golf/pieces.js:31','gen/golf/plan.js:66','06'],
  ['golf.rake','1.74 × 0.07 × 0.55','gen/golf/pieces.js:32','gen/golf/plan.js:46','0'],
  ['golf.puttFlag','0.17 × 0.62 × 0.02','gen/golf/pieces.js:33','gen/golf/plan.js:58','06'],
  ['golf.bagStand','0.93 × 0.87 × 0.48','gen/golf/pieces.js:34','gen/golf/plan.js:127','0'],
  ['golf.cart','1.2 × 1.88 × 2.37','gen/golf/pieces.js:35','gen/golf/plan.js:111','0'],
  ['golf.discBasket','0.68 × 1.68 × 0.68','gen/golf/pieces.js:51','gen/golf/disc.js:49','0'],
  ['golf.discTee','1.5 × 0.12 × 3.6','gen/golf/pieces.js:67','gen/golf/disc.js:49','0'],
  ['golf.discSign','0.5 × 1.6 × 0.13','gen/golf/pieces.js:68','gen/golf/disc.js:50','06'],
  ['golf.yardBoard50','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['golf.yardBoard75','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['golf.yardBoard100','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['golf.yardBoard125','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['golf.yardBoard150','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['golf.yardBoard175','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['golf.yardBoard200','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['golf.yardBoard250','1.3 × 1.41 × 0.08','gen/golf/pieces.js:70','gen/golf/plan.js:142','0'],
  ['range.netPole','1.8 × 40.3 × 1.1','gen/ranges/pieces.js:1','gen/ranges/plan.js:46','0'],
  ['range.flood','1.8 × 0.7 × 1.2','gen/ranges/pieces.js:1','gen/ranges/plan.js:50','0'],
  ['range.target','2 × 0.2 × 2','gen/ranges/pieces.js:1','gen/ranges/plan.js:33','0'],
  ['range.balls','6.4 × 0.04 × 6.4','gen/ranges/pieces.js:1','gen/ranges/plan.js:139','0'],
  ['range.picker','2.3 × 1.95 × 3.6','gen/ranges/pieces.js:1','gen/ranges/plan.js:142','0'],
  ['range.bay','3.6 × 1.4 × 3.6','gen/ranges/pieces.js:1','gen/ranges/plan.js:95','0'],
  ['range.stall','3.1 × 1.1 × 1.5','gen/ranges/pieces.js:1','gen/ranges/plan.js:114','0'],
  ['range.yard50','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard75','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard100','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard125','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard150','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard175','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard200','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard250','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['range.yard300','2.8 × 2.7 × 0.12','gen/ranges/pieces.js:1','gen/ranges/plan.js:122','0'],
  ['mini.windmill','1.2 × 2 × 1.2','gen/ranges/pieces.js:1','gen/ranges/minigolf.js:62','0'],
  ['mini.bridge','1.2 × 2 × 1.2','gen/ranges/pieces.js:1','gen/ranges/minigolf.js:62','0'],
  ['mini.rocks','1.2 × 2 × 1.2','gen/ranges/pieces.js:1','gen/ranges/minigolf.js:62','0'],
  ['mini.lighthouse','1.2 × 2 × 1.2','gen/ranges/pieces.js:1','gen/ranges/minigolf.js:62','0'],
  ['site.canopy','4.6 × 4.1 × 4.6','gen/recreation/pieces-site.js:1','gen/recreation/plan-park.js:1','0'],
  ['yard.shed','2.72 × 2.79 × 3.32','gen/yards/pieces.js:12','gen/yards/plan.js:95','015'],
  ['yard.trampoline','4.06 × 2.63 × 4.06','gen/yards/pieces.js:24','gen/yards/plan.js:89','03'],
  ['yard.roundPool','2.08 × 1.31 × 2.08','gen/yards/pieces.js:35','gen/yards/plan.js:47','05'],
  ['yard.poolSteps','0.6 × 2.01 × 0.89','gen/yards/pieces.js:41','gen/yards/plan.js:49','0'],
  ['yard.playset','5.61 × 3.15 × 4.1','gen/yards/pieces.js:46','gen/yards/plan.js:103','0346'],
  ['yard.gardenBed','1.02 × 0.51 × 1.02','gen/yards/pieces.js:62','gen/yards/plan.js:107','0'],
  ['yard.firePit','1.17 × 0.38 × 1.2','gen/yards/pieces.js:67','gen/yards/plan.js:113','0'],
  ['yard.lawnChair','0.77 × 1.01 × 0.8','gen/yards/pieces.js:72','gen/yards/plan.js:114','5'],
  ['yard.acUnit','1 × 0.9 × 1.3','gen/yards/pieces.js:77','gen/yards/plan.js:149','0'],
  ['yard.cart','0.62 × 1.04 × 0.79','gen/yards/pieces.js:85','gen/yards/plan.js:162','01'],
  ['yard.driveHoop','1.31 × 3.8 × 1.13','gen/yards/pieces.js:95','gen/yards/plan.js:167','03'],
  ['yard.grill','1.2 × 1.36 × 0.55','gen/yards/pieces.js:102','gen/yards/plan.js:77','0'],
  ['yard.patioSet','1.5 × 0.95 × 2.06','gen/yards/pieces.js:108','gen/yards/plan.js:76','15'],
  ['home.flag','0.14 × 2.18 × 1.26','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','0'],
  ['home.rocker','0.63 × 1.16 × 0.95','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','35'],
  ['home.swing','1.38 × 2.02 × 0.61','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','35'],
  ['home.pot','0.57 × 0.73 × 0.52','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','16'],
  ['home.basket','0.59 × 0.7 × 0.56','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','6'],
  ['home.letters','0.38 × 0.29 × 0.14','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','1'],
  ['home.aircon','0.84 × 0.7 × 0.77','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','0'],
  ['home.dish','0.56 × 0.78 × 0.86','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','0'],
  ['home.hose','0.41 × 0.97 × 0.25','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','4'],
  ['home.bike','1.62 × 0.98 × 0.57','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','4'],
  ['home.trike','0.56 × 0.55 × 0.96','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','345'],
  ['home.lamp','0.26 × 2.44 × 0.3','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','0'],
  ['home.gas','0.49 × 0.72 × 0.26','gen/homefront/pieces.js:1','gen/buildings/walkpast.js:1','0'],
  ['home.wreath','0.5 × 0.5 × 0.15','gen/homefront/pieces.js:1','gen/homefront/dress.js:1','4'],
  ['yard.trampolineNet','3.58 × 1.68 × 3.58','gen/yards/pieces.js:141','gen/yards/plan.js:89','net'],
];
const palettes={netPost:[8,9],netPostTall:[8,9,10],hoop:[11],dugout:[0,4,5,6],scoreboard:[0,4,5,6],gate:[8,11],flag:[0,5,3],cornerFlag:[0,4,5,6],
  bench:[8,9,10],picnicTable:[8,9,10],bin:[8,9],shelter:[0,1,4,9],parkSign:[9,10,4],bikeRack:[11],umbrella:[0,2,6,7],lounger:[0,2,6,7],table:[0,2,6,7],
  teeMarker:[0,3,5],yardPost:[5,3,0],puttFlag:[0,5,3],discSign:[0,3,5],shed:[7,3,5,1],trampoline:[0,2,6],roundPool:[11,0,6],
  playset:[0,4,6],lawnChair:[1,4,6,7],driveHoop:[0],patioSet:[8,10,11,7]};
const netPatterns=['Galvanised chain link','Fine sports net','Wide goal net','Fine screen','Black chain link','Windscreen','Iron pickets'];
const netDefault={net:1,flatNet:1,soccerNet:2,lacrosseNet:2,hockeyNet:2,dugoutNet:0,gateNet:4,trampolineNet:3};
const pairs=[['soccerGoal','soccerNet'],['lacrosseGoal','lacrosseNet'],['hockeyGoal','hockeyNet'],['dugout','dugoutNet'],['gate','gateNet'],['trampoline','trampolineNet']];
const netSports={net:['tennis'],netBand:['tennis'],flatNet:['pickleball','volleyball','beachvolleyball','badminton'],flatBand:['pickleball','volleyball','beachvolleyball','badminton'],
  centreStrap:['tennis','pickleball','badminton'],netPost:['tennis','pickleball','badminton'],netPostTall:['volleyball','beachvolleyball']};
const soil=['infield-tan','infield-pale','infield-red','infield-brown'];
const shed={7:[1,1,1],3:[.75,.75,.78],5:[.62,.6,.56],1:[.8,.75,.65]};
const names={net:'Tennis net',flatNet:'Court net',netBand:'Tennis net tape',flatBand:'Net top tape',centreStrap:'Net centre strap',netPostTall:'Volleyball net post',netPost:'Low net post',pile:'Dock pile',base:'Base bag',mound:'Pitching mound',stake:'Horseshoe stake',flag:'Golf flag',yardPost:'Golf distance post',cart:'Golf cart',acUnit:'Air conditioner'};
const HOME={flag:['House flag',[]],rocker:['Rocking chair',[18,8,1,20,9]],swing:['Porch swing',[18,20,1]],pot:['Flower pot',[7,1,12,8,14,5,0]],basket:['Hanging basket',[5,3,0,14]],letters:['Wall letter box',[8,18,11,10]],
  aircon:['Window air conditioner',[]],dish:['Satellite dish',[]],hose:['Hose reel',[9,4,8]],bike:['Bicycle',[0,5,6,8,2,3,9]],trike:['Tricycle',[0,6,2,3,13]],lamp:['Yard lamp',[]]};
export const equipment=rows.map(([id,size,model,plan,slots])=>{
  const [prefix,k]=id.split('.'),home=prefix==='home'?HOME[k]:null,net=slots==='net',options=[],fixed=['Unscaled model measures '+size+' m (width × height × depth).','The material ignores the extra placement value.'];
  const schemes=home?home[1]:prefix==='yard'&&k==='cart'?[8,9,0,11]:palettes[k] ?? [];
  if(net) {
    options.push(choice('variant','Mesh pattern',netPatterns.map((label,value)=>({value,label})),k==='gateNet'?'context':'manual',netDefault[k],k==='gateNet'?'Fence colour selects galvanised (0) or black (4).':'Game uses '+netPatterns[netDefault[k]]+'.'));
    fixed.push('Fabric uses its own thread colour and ignores instance tint.');
  } else if(slots!=='0') options.push(scheme(slots,schemes));
  else fixed.push('The model uses fixed vertex colours. Palette numbers have no effect.');
  if(netSports[k]) options.push(choice('sport','Court',netSports[k],'map'));
  if(k==='soccerGoal'||k==='soccerNet') options.push(choice('format','Goal size',[...SOCCER.map(f=>({value:f.name,label:f.name+' · '+f.goal.join(' × ')+' m'})),{value:'hockey',label:'Field hockey · 3.66 × 2.14 m'}],'context','11v11'));
  if(k==='roundPool'||k==='poolSteps') options.push(range('radius','Pool radius',1.8,4.2,.1,3,'m','observed'));
  if(k==='mound') options.push(choice('soil','Infield soil',soil,'observed'));
  if(!plan) fixed.push('Registered model with no placement found in the baseline planner.');
  if(k==='netPost')fixed.push('The court sends black (8) or park green (9). The low posts have no palette slots.');
  if(k==='bleacher')fixed.push('Fields and diamonds send galvanised (11). The stand uses only fixed vertex colours.');
  if(k==='teeSign')fixed.push('The tee planner sends park green (9). No vertex reads the scheme.');
  if(id==='yard.grill')fixed.push('The yard planner sends black (8). Its cast body has no palette slots.');
  if(k==='yardPost') fixed.push('100 yards uses scheme 5, 150 uses 3, and 200 uses 0.');
  const family={sport:'Sports equipment',site:'Park furniture',golf:'Golf equipment',yard:'Yard equipment',range:'Golf equipment',mini:'Golf equipment',home:'House fronts'}[prefix];
  const name=home?home[0]:id==='yard.cart'?'Kerbside cart':names[k] ?? words(k);
  return piece({id,name,family,what:k.startsWith('yardBoard')?'A fixed distance board marked '+k.slice(9)+' yards.':name+' used in '+family.toLowerCase()+'.',
    source:['src/'+model,...(plan?['src/'+plan]:[]),'src/gen/recreation/assemble.js:10','src/gen/recreation/materials.js:'+(net?87:49),'src/gen/recreation/palette.js:4'],
    evidence:[{sport:'Mapped sport, playing dimensions, paint and site boundaries.',site:'Paths, park or pool outlines and room around other equipment.',yard:'House frontage, yard depth, infrared and aerial shapes.',golf:'Mapped course features and measured mowing outlines.',range:'Mapped ranges, golf venues by place, the outfield read from the picture.',mini:'A mini golf place and its artificial turf in the picture.',home:'Years of building and region of the home, its porch, windows and door.'}[prefix]],
    options,fixed,colour:!net,yawSet:plan?'context':'manual',
    axes:['sport.net','sport.flatNet','sport.netBand','sport.centreStrap','sport.gateNet'].includes(id)&&size.endsWith(' × 0')?'xy':'xyz',
    build:o=>{
      if(id==='site.shelter')return [{kind:id,variant:o.variant},...[-1.9,1.9].map(x=>({kind:'site.picnicTable',x,y:.07,yaw:Math.PI/2,variant:9}))];
      if(o.sport) {
        const spec=COURTS[o.sport],parts=[];
        equip(parts,o.sport,makeFrame(0,0,1,0,spec.long/2,spec.wide/2),{scheme:8});
        return parts.map(p=>p.kind===id&&o.variant!==undefined && !(k==='netPostTall' && o.sport==='beachvolleyball' && o.variant===8)?{...p,variant:o.variant}:p);
      }
      if(o.radius) return [{kind:'yard.roundPool',sx:o.radius,sz:o.radius,variant:o.variant ?? 11},{kind:'yard.poolSteps',z:o.radius+.02,yaw:Math.PI}];
      const pair=pairs.find(keys=>keys.includes(k)),sub=pair ?? [k];
      let sx=1,sy=1,sz=1;
      if(o.format) {
        const [w,h]=SOCCER.find(f=>f.name===o.format)?.goal ?? [3.66,2.14];
        sx=w/7.32;sy=h/2.44;sz=o.format==='hockey'?.6:Math.max(.55,sx);
      }
      if(k==='gardenBed'){sx=2.4;sz=1.3;}
      return sub.map(key=>({kind:prefix+'.'+key,sx,sy,sz,variant:key===k?o.variant ?? 0:key==='gateNet'?o.variant===8?4:0:key==='gate'?o.variant===4?8:11:netDefault[key] ?? palettes[key]?.[0] ?? 0,
        ...(key==='trampolineNet'?{dy:.0}:{}),tint:o.soil?FINISHES[o.soil].rgb.map((v,i)=>v/FINISHES[soil[0]].rgb[i]):k==='shed'?shed[o.variant] ?? [1,1,1]:undefined}));
    }});
});
