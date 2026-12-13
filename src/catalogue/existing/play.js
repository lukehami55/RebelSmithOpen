import {choice,piece,scheme,words} from './descriptor.js';
import {HANGERS,structurePieces} from '../../gen/recreation/plan-structure.js';
import {makeFrame} from '../../gen/recreation/geometry.js';
import {PLAY_SCHEMES} from '../../gen/recreation/palette.js';

const rows=[
  ['play.posts','1.36 × 1.05 × 1.35','gen/recreation/pieces-play.js:32','gen/recreation/plan-structure.js:100','126'],
  ['play.deck','1.36 × 0.14 × 1.36','gen/recreation/pieces-play.js:38','gen/recreation/plan-structure.js:100','02'],
  ['play.rail','1.36 × 0.95 × 0.16','gen/recreation/pieces-play.js:51','gen/recreation/plan-structure.js:84','016'],
  ['play.panel','1.36 × 0.95 × 0.28','gen/recreation/pieces-play.js:56','gen/recreation/plan-structure.js:84','0356'],
  ['play.beadPanel','1.36 × 0.95 × 0.16','gen/recreation/pieces-play.js:66','gen/recreation/plan-structure.js:84','01356'],
  ['play.panelTicTacToe','1.36 × 0.95 × 0.2','gen/recreation/pieces-play.js:72','gen/recreation/plan-structure.js:84','01356'],
  ['play.arch','1.12 × 1.25 × 0.06','gen/recreation/pieces-play.js:99','gen/recreation/plan-structure.js:108','6'],
  ['play.roofPeak','1.87 × 0.98 × 1.87','gen/recreation/pieces-play.js:105','gen/recreation/plan-structure.js:101','146'],
  ['play.roofBarrel','1.82 × 0.66 × 1.77','gen/recreation/pieces-play.js:122','gen/recreation/plan-structure.js:101','1456'],
  ['play.roofLeaf','1.83 × 0.49 × 2.05','gen/recreation/pieces-play.js:131','gen/recreation/plan-structure.js:101','14'],
  ['play.slideStraight','0.92 × 2.22 × 2.47','gen/recreation/pieces-play.js:138','gen/recreation/plan-structure.js:107','1356'],
  ['play.slideDouble','1.44 × 2.22 × 2.47','gen/recreation/pieces-play.js:139','gen/recreation/plan-structure.js:107','1356'],
  ['play.slideWave','0.92 × 2.22 × 2.47','gen/recreation/pieces-play.js:141','gen/recreation/plan-structure.js:107','1356'],
  ['play.slideSpiral','2.37 × 2.22 × 2.33','gen/recreation/pieces-play.js:142','gen/recreation/plan-structure.js:107','01356'],
  ['play.slideTube','1.11 × 2.24 × 2.64','gen/recreation/pieces-play.js:157','gen/recreation/plan-structure.js:107','01356'],
  ['play.stairs','1.06 × 2.12 × 1.54','gen/recreation/pieces-play.js:174','gen/recreation/plan-structure.js:107','0126'],
  ['play.climbWall','1.11 × 1.64 × 0.61','gen/recreation/pieces-play.js:184','gen/recreation/plan-structure.js:107','3456'],
  ['play.climbNet','1.09 × 1.93 × 1.1','gen/recreation/pieces-play.js:192','gen/recreation/plan-structure.js:107','01'],
  ['play.climbArch','0.89 × 1.93 × 1.29','gen/recreation/pieces-play.js:199','gen/recreation/plan-structure.js:107','6'],
  ['play.podSteps','1.1 × 2 × 1.76','gen/recreation/pieces-play.js:205','gen/recreation/plan-structure.js:107','16'],
  ['play.firePole','0.56 × 2.33 × 0.89','gen/recreation/pieces-play.js:209','gen/recreation/plan-structure.js:107','06'],
  ['play.bridge','1.06 × 1.14 × 1.21','gen/recreation/pieces-play.js:218','gen/recreation/plan-structure.js:103','12'],
  ['play.tunnel','0.94 × 0.98 × 1.22','gen/recreation/pieces-play.js:228','gen/recreation/plan-structure.js:103','0236'],
  ['play.monkeyBars','1.14 × 2.35 × 3.13','gen/recreation/pieces-play.js:235','gen/recreation/plan-playground.js:140','016'],
  ['play.swingBay','3.66 × 2.57 × 2.37','gen/recreation/pieces-play.js:242','gen/recreation/plan-playground.js:131','016'],
  ['play.swingToddler','3.66 × 2.57 × 2.37','gen/recreation/pieces-play.js:243','gen/recreation/plan-playground.js:131','016'],
  ['play.basketSwing','3.51 × 2.58 × 2.1','gen/recreation/pieces-play.js:245','gen/recreation/plan-playground.js:140','01'],
  ['play.dome','3.54 × 1.63 × 3.55','gen/recreation/pieces-play.js:252','gen/recreation/plan-playground.js:140','16'],
  ['play.netTower','4.15 × 4.17 × 3.61','gen/recreation/pieces-play.js:264','gen/recreation/plan-playground.js:140','016'],
  ['play.spinner','2.2 × 1.11 × 2.2','gen/recreation/pieces-play.js:276','gen/recreation/plan-playground.js:140','0136'],
  ['play.springRider','0.56 × 1.02 × 1.21','gen/recreation/pieces-play.js:286','gen/recreation/plan-playground.js:140','0356'],
  ['play.seesaw','0.61 × 1.2 × 3.24','gen/recreation/pieces-play.js:299','gen/recreation/plan-playground.js:140','0136'],
  ['play.balanceBeam','0.49 × 0.41 × 2.66','gen/recreation/pieces-play.js:310','gen/recreation/plan-playground.js:140','16'],
  ['play.boulder','2.11 × 1.32 × 1.73','gen/recreation/pieces-play.js:315','gen/recreation/plan-playground.js:140','06'],
  ['play.sandbox','1.1 × 0.33 × 1.1','gen/recreation/pieces-play.js:323','gen/recreation/plan-playground.js:140','0'],
  ['play.playHouse','2.08 × 2.13 × 1.8','gen/recreation/pieces-play.js:328','gen/recreation/plan-playground.js:140','1456'],
  ['play.music','1.35 × 1.35 × 0.11','gen/recreation/pieces-play.js:339','gen/recreation/plan-playground.js:140','1346'],
  ['play.shadeSail','6.76 × 3.81 × 6.76','gen/recreation/pieces-play.js:345','gen/recreation/plan-playground.js:179','014'],
  ['play.ruleSign','1.06 × 1.87 × 0.13','gen/recreation/pieces-play.js:359','gen/recreation/plan-park.js:64','0156'],
  ['play.ramp','1.59 × 0.19 × 1.8','gen/recreation/pieces-play.js:367','gen/recreation/plan-playground.js:212','0'],
  ['play.sprayArch','2.36 × 2.32 × 0.2','gen/recreation/pieces-play.js:372','gen/recreation/plan-minor.js:138','06'],
  ['play.sprayPost','2.01 × 1.75 × 1.74','gen/recreation/pieces-play.js:378','gen/recreation/plan-minor.js:138','06'],
  ['play.sprayFlower','1.18 × 2.48 × 1.1','gen/recreation/pieces-play.js:379','gen/recreation/plan-minor.js:138','036'],
  ['play.sprayBucket','1.89 × 3.83 × 1.07','gen/recreation/pieces-play.js:385','gen/recreation/plan-minor.js:138','0136'],
];
const slides=['slideStraight','slideDouble','slideWave','slideSpiral','slideTube'];
const towers=['posts','deck','rail','panel','beadPanel','panelTicTacToe','arch','bridge','tunnel','roofPeak','roofBarrel','roofLeaf',...Object.keys(HANGERS)];
export const play=rows.map(([id,size,model,plan,slots])=>{
  const key=id.slice(5),tower=towers.includes(key),hanger=HANGERS[key],slide=slides.includes(key),options=[],fixed=[];
  if (slots==='0') fixed.push('The surface has fixed colours. A colour scheme in the placement has no effect.');
  else options.push(scheme(slots,key.startsWith('spray')?[2]:PLAY_SCHEMES,'observed',slide?'Slide colours':'Playset colours'));
  if (tower) options.push(choice('height','Deck height',[.6,.9,1.2,1.5,1.8].filter(h=>(!slide || ['slideStraight','slideDouble'].includes(key) || h>=1.2) && h>=(hanger?.low ?? (/bridge|tunnel/.test(key)?1.2:0))).map(value=>({value,label:value+' m'})),'seeded',1.2));
  if (slide) fixed.push('Regular decks are 1.2, 1.5 or 1.8 m high. Toddlers use 0.6 or 0.9 m with straight or double slides. At 1.2 to 1.8 m this slide reaches '+hanger.reach+' to '+Number((hanger.reach*1.5).toFixed(2))+' m.');
  if (slide) options.push(choice('form','Slide shape',slides.map(k=>({value:'play.'+k,label:words(k.slice(5))})),'seeded',id));
  if (key==='swingBay'||key==='swingToddler') options.push(choice('bays','Swing bays',key==='swingBay'?[1,2,3]:[2,3],'observed'));
  if (key==='posts') options.push(choice('roof','Roof',['none','roofPeak','roofBarrel','roofLeaf'],'seeded'));
  if (hanger) fixed.push('Deck height scales '+(hanger.down||key==='stairs'?'height and reach together':'height')+'. The planner keeps the width fixed. Base reach '+hanger.reach+' m at a 1.2 m deck.');
  fixed.push('Unscaled model measures '+size+' m (width × height × depth).','The extra placement value is unused.');
  return piece({id,family:'Play equipment',name:slide?words(key.slice(5))+' slide':words(key),what:tower?'Part of a play structure on a 1.2 m deck grid.':'Equipment placed within the available play or splash area.',
    source:['src/'+model,'src/'+plan,'src/gen/recreation/plan-structure.js:95','src/gen/recreation/materials.js:49','src/gen/recreation/palette.js:4'],
    evidence:['Mapped play equipment, pad outline, coloured patches and clear space.'],options,fixed,
    build:o=>{
      const k=(o.form ?? id).slice(5),h=slide&&o.height<1.2&&!['slideStraight','slideDouble'].includes(k)?1.2:o.height,variant=o.variant ?? 0;
      if(o.bays)return Array.from({length:o.bays},(_,i)=>({kind:o.bays>1 && i===o.bays-1?'play.swingToddler':'play.swingBay',x:(i-(o.bays-1)/2)*3.4,variant}));
      if (!tower) return [{kind:id,variant,sx:k==='sandbox'?3.2:1,sz:k==='sandbox'?3.2:1}];
      const crossing=k==='bridge'||k==='tunnel',roof=k.startsWith('roof')?k:o.roof!=='none'?o.roof:null;
      const decks=[{i:0,j:0,h,roof}],edges=[],bridges=[];
      if(crossing){decks.push({i:0,j:2,h});bridges.push({i:0,j:1,h,dir:0,tunnel:k==='tunnel'});}
      else if(k==='arch') edges.push({i:0,j:0,dir:0,h,piece:'climbNet'});
      else if(!['posts','deck'].includes(k)&&!k.startsWith('roof')) edges.push({i:0,j:0,dir:0,h,piece:k});
      return structurePieces({decks,edges,bridges},makeFrame(0,crossing?-1.2:0,1,0),variant);
    }});
});
