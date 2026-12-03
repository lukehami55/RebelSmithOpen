// Outdoor rinks. Boards of regulation plan with rounded corners round the sheet, goals on their lines, a gate, players' boxes, lights.
// A pond-side or flooded-lawn rink (skating only) is open ground with a pair of goals at most; a rink under a roof is its building's.
import {hashString,rng} from '../../core/rng.js';
import {areaOf,insideShape,rectFrame,yawZ} from './geometry.js';
import {runFence} from './fence.js';

const LONG=60.96,WIDE=25.91,CORNER=8.53;

/** Boards in a frame: straight sides and quarter rounds. */
export function boards(f,r=Math.min(CORNER,f.hv*.66)) {
  const out=[],{hu,hv}=f;
  for (const [u,v,a] of [[hu-r,hv-r,0],[-hu+r,hv-r,90],[-hu+r,-hv+r,180],[hu-r,-hv+r,270]]) for (let k=0;k<=8;k++) {const t=(a+k*11.25)*Math.PI/180;out.push(f.at(u+Math.cos(t)*r,v+Math.sin(t)*r));}
  return out;
}
/** Does a roof stand over it? */
export const roofed=(p,buildings)=>{const f=rectFrame(p.outer);return p.covered || buildings.some(b=>(b.minHeight ?? 0)<2 && insideShape(f.x,f.z,{outer:b.outer,holes:[]}));};

/** p: mapped pitch {id,outer,sport,lit}; tone: look of the sheet, or null. */
export function planRink(p,tone=null) {
  const whole=rectFrame(p.outer),sport=String(p.sport ?? ''),hockey=/hockey/.test(sport) || !/skat/.test(sport) && sport!=='curling',id=String(p.id),random=rng(hashString(`rink ${id}`));
  const fill=areaOf({outer:p.outer,holes:[]})/(whole.hu*whole.hv*4),shaped=hockey && whole.hu>13 && whole.hv>7 && whole.hu<52 && whole.hu<whole.hv*3.4;
  // A frame near regulation is regulation; smaller ones keep their own size.
  const f=shaped?whole.shift(0,0,Math.min(LONG/2+1,whole.hu),Math.min(WIDE/2+1.5,whole.hv)):whole,ring=shaped?boards(f):p.outer,soft=tone && (tone.ndvi>.14 || tone.ndvi>.07 && /tan|brown|green|yellow/.test(tone.cls));
  const r={kind:'rink',id,sport:'rink',level:true,regions:[],paint:[],pieces:[],fences:[],soft:Boolean(soft)};
  // In summer a flooded lawn is a lawn inside boards.
  if (!soft) r.regions.push({kind:'court',outer:ring,holes:[],finish:tone && tone.l<96?'asphalt':'rink'});
  if (!shaped) {
    if (fill>.6 && hockey) r.fences.push(runFence({points:[...ring,ring[0]],style:'vinyl',height:1.07,colour:'white',gate:{at:.12,width:2.4}}));
    r.fences=r.fences.filter(Boolean);
    return r;
  }
  const gate=.125;
  r.fences.push(runFence({points:[...ring,ring[0]],style:'vinyl',height:1.07,colour:'white',gate:{at:gate,width:2.4}}));
  const L=f.hu,W=f.hv,k=L/(LONG/2),goal=L-3.4*k,facing=s=>yawZ(-s*f.ux,-s*f.uz);
  for (const s of [-1,1]) {
    const [x,z]=f.at(s*goal,0);
    r.pieces.push({kind:'sport.hockeyGoal',x,z,yaw:facing(s),box:[.95,.5],h:1.2,id:`goal${s}`,open:true,frame:true,hu:.92},{kind:'sport.hockeyNet',x,z,yaw:facing(s),variant:2,follows:true});
  }
  if (!soft) {
    const R=Math.min(CORNER,W*.66),inside=u=>{const d=Math.max(0,Math.abs(u)-(L-R));return W-R+Math.sqrt(Math.max(0,R*R-d*d))-.25;},across=(u,w,color)=>r.paint.push({points:[f.at(u,-inside(u)),f.at(u,inside(u))],width:w,color,wear:.2}),ringAt=(u,v,q)=>r.paint.push({points:Array.from({length:25},(_,i)=>{const a=i/24*Math.PI*2;return f.at(u+Math.cos(a)*q,v+Math.sin(a)*q);}),width:.05,color:'red',wear:.25});
    across(0,.3,'red');
    for (const s of [-1,1]) {across(s*Math.min(L*.3,7.6+3),.3,'blue');across(s*goal,.06,'red');for (const v of [-1,1]) ringAt(s*(goal-6.1*k),v*6.7*Math.min(1,W/12.9),4.57*Math.min(1,W/12.9));}
    ringAt(0,0,4.57*Math.min(1,W/12.9));
  }
  // Benches along one side, lamps at the corners of a lit rink.
  const side=random()<.5?1:-1;
  for (const u of [-.28,.28]) {const [x,z]=f.at(u*L,side*(W+1.3));r.pieces.push({kind:'sport.teamBench',x,z,yaw:yawZ(f.uz*side,-f.ux*side),box:[2.3,.4],h:.9,loose:true});}
  if (p.lit || L>24) for (const s of [-1,1]) for (const u of [-.52,.52]) {const [x,z]=f.at(u*L,s*(W+2.6));r.pieces.push({kind:'sport.courtLight',x,z,yaw:yawZ(f.uz*s,-f.ux*s),box:[.15,.15],h:7,loose:true});}
  return r;
}
