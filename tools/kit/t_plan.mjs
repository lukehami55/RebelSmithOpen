import {loadPlace} from './load.mjs';
import {buildPlan,describePlan} from '../../src/gen/roads/kit/plan.js';
const t0=Date.now();
const {ev,osm}=loadPlace(process.argv[2]);
const plan=buildPlan(ev,osm,{});
console.log(describePlan(plan));
console.log(plan.log.join('\n'));
console.log('ms',Date.now()-t0);
