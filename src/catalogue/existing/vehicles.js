import {choice,entry} from './descriptor.js';
import {buildBody,SPECS} from '../../game/vehicles/bodies.js';
import {buildWheel} from '../../game/vehicles/wheel.js';
import {bakeSkin} from '../../game/vehicles/paint.js';
import {Build} from '../../gen/recreation/builder.js';
import {paletteHex} from './buildings.js';

// Linear paint swatches and their weights from the fleet. Keep the renderer out of the worker.
const paints=[[[.74,.75,.76],24],[[.012,.012,.014],18],[[.09,.095,.1],17],[[.34,.35,.36],13],[[.02,.045,.14],8],[[.24,.012,.014],8],[[.035,.1,.17],3],[[.03,.07,.05],2.5],[[.14,.1,.07],2],[[.42,.36,.26],2],[[.3,.06,.015],1.5],[[.06,.02,.03],1.5]];
const names=['White','Black','Charcoal','Silver','Navy','Red','Blue','Green','Brown','Beige','Orange','Maroon'];
const swatches=paints.map(([c,weight],i)=>({value:paletteHex(c),label:names[i]+' ('+weight+' parts)',hex:paletteHex(c)}));
export const vehicles=Object.entries(SPECS).map(([type,s])=>entry({id:'vehicle.'+type,family:'Vehicles',name:({cuvs:'Small crossover',cuvm:'Crossover',cuvl:'Large crossover',boxy:'Off-roader',sedann:'Sedan, new',pickupn:'Pickup, new',rig:'Tractor (long hood)',sedan:'Sedan',hatch:'Hatchback',suv:'SUV',pickup:'Pickup',van:'Panel van',truck:'Box truck',minivan:'Minivan',coupe:'Coupe',police:'Police SUV',ambulance:'Ambulance',bus:'Transit bus',semi:'Tractor (semi)',trailer:'Semi-trailer'})[type] ?? type,
  what:'Body shell, windows, lights and four wheels.',evidence:['Traffic mix and seeded parking occupancy.'],source:['src/game/vehicles/bodies.js:9','src/game/vehicles/fleet.js:22','src/game/vehicles/wheel.js:8'],
  fixed:['Length '+s.length+' m, width '+s.width+' m, height '+s.height+' m. Tyre radius '+s.radius+' m, track '+s.track+' m.','Glass, tyres, trim, lamps and cargo boxes keep their own colours. Preview uses the body mesh at rest.'],
  options:[{...choice('paint','Body colour',swatches,'seeded'),type:'color'},choice('detail','Viewing distance',['near','mid','low'],'context','near','Near to middle fades at 36 to 46 m, middle to far at 110 to 135 m.')],
  draw:o=>{
    const shell=bakeSkin(buildBody(type,o.detail),type),build=new Build(),c=paints[swatches.findIndex(p=>p.value===o.paint)][0];
    if(o.detail==='near') for(const axle of s.axles) for(const side of [-1,1])shell.append(buildWheel(s),[side*s.track/2,s.radius,axle],side<0);
    for(let i=0;i<shell.count;i++) {
      const j=i*4,mask=shell.c[j+3],col=c.map((v,k)=>shell.c[j+k]*(1-mask+mask*v));
      build.vertex(shell.p.slice(i*3,i*3+3),shell.n.slice(i*3,i*3+3),col,0,0,0);
    }
    build.i=shell.i;return {meshes:[build.packet()],instances:[]};
  }}));
