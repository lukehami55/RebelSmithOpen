import {distance,linked,USE_RANGE} from './operation.js';

export const PRICE=500, TUNE_TIME=1.8;
export const FEEDBACK=1, NIGHT_NURSE=2, IRONCLAD=4;
export const STATIONS=[
  {bit:FEEDBACK,name:'Feedback',effect:'Every third hit deals double damage',color:'#ffaf61',icon:'ϟ'},
  {bit:NIGHT_NURSE,name:'Night Nurse',effect:'Regeneration starts after 2 seconds',color:'#8ae4bf',icon:'✚'},
  {bit:IRONCLAD,name:'Ironclad',effect:'+25 armor now and each round',color:'#80cef9',icon:'⬟'},
];
export const ALL=FEEDBACK|NIGHT_NURSE|IRONCLAD;
export const nearRadio=(op,pose)=>op && linked(op) && !pose.air &&
  Math.abs(pose.y-op.sites[0].y)<2.5 && distance(pose,op.sites[0])<=USE_RANGE;

export function validRadio(p) {
  return Number.isInteger(p.perks) && p.perks>=0 && p.perks<=ALL &&
    Number.isInteger(p.charge) && p.charge>=0 && p.charge<3 &&
    typeof p.latched==='boolean' && Number.isFinite(p.tuning) && p.tuning>=0 && p.tuning<TUNE_TIME;
}

export function addPlate(p) {
  p.armor=Math.min(75,p.armor+25);
}

// The relay and revival share an input. A player must start a fresh hold at
// the powered cabinet. Neither an old input nor a packet gap can buy twice.
export function tuneRadio(state,poses,dt,visible,random,wasLinked) {
  const {operation:op,players}=state;
  players.forEach((p,i)=>{
    const pose=poses[i];
    if (!pose.help) p.latched=false;
    else if (!wasLinked || !p.hp || players[1-i]?.revive || p.points<PRICE ||
      p.perks===ALL || !nearRadio(op,pose) || !visible(pose,op.sites[0])) p.latched=true;
    if (!pose.help || p.latched) {p.tuning=0;return;}
    p.tuning+=dt;
    if (p.tuning<TUNE_TIME) return;
    const pool=STATIONS.filter(s=>!(s.bit&p.perks));
    const station=pool[Math.floor(random()*pool.length)];
    p.perks|=station.bit;
    if (station.bit===IRONCLAD) addPlate(p);
    p.points-=PRICE;
    p.latched=true;
    p.tuning=0;
  });
}
