import {entry,choice,range,words} from './descriptor.js';
import {BASE_FORM_SIZE,BUSH_SIZE,BASE_SPECIES as SPECIES} from '../../gen/vegetation/species.js';
import {FINISHES,tintOf} from '../../gen/vegetation/finishes.js';

const names={liveoak:'Live oak',fanpalm:'Cabbage palm',skyduster:'Fan palm',featherpalm:'Queen palm',royalpalm:'Royal palm',coconutpalm:'Coconut palm',datepalm:'Date palm',bunchgrass:'Bunchgrass',reedgrass:'Feather reed grass',seedgrass:'Grass in seed',liriope:'Lilyturf',burningbush:'Burning bush',palmetto:'Saw palmetto',lace:'Queen Anne\'s lace',redmaple:'Red maple',bluespruce:'Blue spruce',whitepine:'White pine',redpine:'Red pine',paloverde:'Palo verde'};
const label=k=>names[k] ?? words(k);
export const plants=Object.entries({...BASE_FORM_SIZE,...BUSH_SIZE}).map(([form,[h,r]])=>{
  const species=Object.entries(SPECIES).filter(([,v])=>v[0]===form),tree=species.length>0;
  const options=[],fixed=['Nominal height '+h+' m, crown diameter '+2*r+' m.'];
  if(tree){
    const members=species.map(([value,[,t,[a,b],lo,hi]])=>({value,label:label(value)+' · '+lo+'–'+hi+' m',note:'Height estimate '+a+' + '+b+' × crown radius. Linear tint '+t.join(', ')+'.'}));
    if(members.length>1) options.push(choice('species','Species',members,'region',form==='linden'?'pear':members[0].value));
    fixed.push('Species: '+members.map(s=>s.label+' ('+s.note+')').join(' '));
    fixed.push(form==='saguaro'?'Grass ring, radius 0.3 m.':'Trunk rings are painted into terrain. Arid ground gets dirt, cramped and commercial sites get mulch. Woods get litter or conifer needles. Managed lawns can retain grass.');
    if(['pine','spruce','fir','cypress'].includes(form)) fixed.push('Survey crown radius is capped at '+(form==='cypress'?1.8:form==='pine'?5.2:4.6)+' m before the height estimate.');
    if(form!=='saguaro') fixed.push('Trunk radius estimate 0.12 + 0.014 × height. Dirt rings up to 1.5 m, mulch up to 1.25 m on cramped sites, woodland needle rings up to 2.5 m. Ground cover stores ring radii in 0.05 m steps.');
    if(/palm$|skyduster/.test(form))fixed.push('The crown radius stays at 85 to 115 percent of the nominal radius. Survey height or a species-weighted height varies independently.');
    if(form==='saguaro')fixed.push('The width stays at 80 to 120 percent of nominal.');
    const finishes=Object.keys(FINISHES).filter(f=>f!=='purple'||['maple','ornamental','linden'].includes(form));
    options.push(choice('finish','Foliage condition',finishes,'observed','mid','Purple is restricted to maple, red maple, pear, crabapple and cherry. Crimson keeps its own tint. Blue spruce replaces a blue-finished spruce.'));
  } else fixed.push('Planted directly by form. No species assignment, leaf finish or trunk ring.');
  options.push(range('width',tree?'Crown diameter':'Width',Math.round(r*50)/100,4*r,.01,2*r,'m','observed','Preview interval around the nominal form. The planner fits observed crowns or planting spaces.'),
    range('height','Height',tree?Math.min(...species.map(([,s])=>s[3])):h*.3,tree?Math.max(...species.map(([,s])=>s[4])):h*2,.01,h,'m',tree?'observed':'context'),
    range('light','Individual brightness',tree?.88:.84,tree?1.12:1.14,.01,1,'×','seeded'),range('warm','Individual warmth',tree?-.065:-.07,tree?.065:.07,.001,0,'','seeded'));
  return entry({id:'veg:'+form,kinds:['veg:'+form],family:'Plants',name:label(form),what:tree?'A crown fitted to survey height and aerial width.':'A planting form used in beds, understory or open ground.',
    source:['src/gen/vegetation/plan-trees.js:18','src/gen/vegetation/species.js:6','src/gen/vegetation/forms.js:84','src/gen/vegetation/finishes.js:27','src/gen/vegetation/index.js:49','src/gen/vegetation/ground-marks.js:14'],
    evidence:['Canopy height and width, infrared, regional species mix, planting space and nearby pavement.'],options,fixed,
    draw:o=>{
      let name=o.species ?? species[0]?.[0] ?? form,finish=o.finish;
      if(finish==='purple' && !['maple','redmaple','pear','crabapple','cherry'].includes(name)) finish='drought';
      if(name==='crimson') finish='mid';
      if(form==='spruce' && finish==='blue'){name='bluespruce';finish='mid';}
      const random=[(o.light-.88)/.24,o.warm/.13+.5];
      const tint=tree?tintOf(SPECIES[name],finish,()=>random.shift()):[1,1,1].map((v,i)=>v*o.light*[1+o.warm,1,1-o.warm][i]);
      return {plant:{form,species:tree?name:null,width:o.width,height:o.height,tint}};
    }});
});
