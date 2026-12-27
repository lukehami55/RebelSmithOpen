// Plan: field games on grass or carpet. Lines at true size for the age group, goals, flags, benches, worn mouths, lights.
import {fixedOf} from '../../core/fixed.js';
import {hashPoint,rng} from '../../core/rng.js';
import {arc,yawX,yawZ} from './geometry.js';
import {soccerFormat} from './read-field.js';

const seg=(f,u0,v0,u1,v1,o)=>({points:[f.at(u0,v0),f.at(u1,v1)],...o});
const rect=(f,u0,v0,u1,v1,o)=>({points:[...f.rect(u0,v0,u1,v1),f.at(u0,v0)],...o});
const sweep=(f,u,v,r,a,b,o)=>{
  const base=Math.atan2(f.uz,f.ux),[x,z]=f.at(u,v);
  return {points:arc(x,z,r,a+base,b+base,Math.max(.14,Math.min(1.1,r*.2))),...o};
};
/** Open box against an end line. */
const box=(f,s,L,deep,half,o)=>({points:[f.at(s*L,-half),f.at(s*(L-deep),-half),f.at(s*(L-deep),half),f.at(s*L,half)],...o});
const quarter=(f,s,q,L,W,r,o)=>sweep(f,s*L,q*W,r,s>0?(q>0?Math.PI:Math.PI/2):(q>0?-Math.PI/2:0),s>0?(q>0?Math.PI*1.5:Math.PI):(q>0?0:Math.PI/2),o);
const facing=(f,s)=>yawZ(-s*f.ux,-s*f.uz);

/** Trodden soil with a soft edge: [{worn}] for the paint builder. */
export function worn(f,u,v,ru,rv,strength) {
  if (strength<.12) return [];
  const [x,z]=f.at(u,v);
  return [{worn:{x,z,ux:f.ux,uz:f.uz,ru,rv,strength:Math.min(.85,strength)}}];
}

function soccer(f,obs,paint,pieces,o,{goals=true}={}) {
  const {hu:L,hv:W}=f,s=soccerFormat(L*2),k=s.name==='11v11'?Math.min(1,L/45):1,fit=h=>Math.min(h/2,W-1.5);
  paint.push(rect(f,-L,-W,L,W,o),seg(f,0,-W,0,W,o),sweep(f,0,0,Math.min(s.circle*k,W*.45),0,Math.PI*2,o));
  if (s.spot) paint.push(sweep(f,0,0,.11,0,Math.PI*2,o));
  if (s.build) for (const e of [-1,1]) paint.push(seg(f,e*s.build*Math.min(1,L/27),-W,e*s.build*Math.min(1,L/27),W,o));
  for (const e of [-1,1]) {
    if (s.pen) {
      const deep=s.pen[0]*k,turn=e>0?Math.PI:0,spot=L-s.spot*k,r=Math.min(9.15*k,s.circle*k),open=Math.acos(Math.min(1,(deep-s.spot*k)/r));
      paint.push(box(f,e,L,deep,fit(s.pen[1]),o),box(f,e,L,s.area[0]*k,Math.min(fit(s.area[1]),fit(s.pen[1])-1),o),sweep(f,e*spot,0,.11,0,Math.PI*2,o));
      if (open>.15 && s.name!=='7v7') paint.push(sweep(f,e*spot,0,r,turn-open,turn+open,o));
    }
    for (const q of [-1,1]) {
      paint.push(quarter(f,e,q,L,W,s.name==='4v4'?.6:1,o));
      if (L>24) {const [x,z]=f.at(e*L,q*W);pieces.push({kind:'sport.cornerFlag',x,z,yaw:yawX(f.ux,f.uz),variant:obs.scheme,r:0});}
    }
    if (!goals) continue;
    const [x,z]=f.at(e*(L+.06),0),sx=s.goal[0]/7.32,sy=s.goal[1]/2.44,sz=Math.max(.55,sx);
    pieces.push({kind:'sport.soccerGoal',x,z,yaw:facing(f,e),sx,sy,sz,box:[s.goal[0]/2,.1],h:s.goal[1],open:true,id:`goal${e}`,frame:true,loose:obs.found,hu:s.goal[0]/2},{kind:'sport.soccerNet',x,z,yaw:facing(f,e),sx,sy,sz,variant:2,follows:true});
  }
  const w=obs.wear ?? {a:0,b:0,mid:0},size=s.goal[0];
  paint.push(...worn(f,-L+size*.28,0,size*.34,size*.52,w.a*.9),...worn(f,L-size*.28,0,size*.34,size*.52,w.b*.9),...worn(f,0,0,2.2,2.2,w.mid*.7));
}
function football(f,obs,paint,pieces,o) {
  const k=f.hu/54.865,yard=.9144*k,W=f.hv;
  paint.push(rect(f,-f.hu,-W,f.hu,W,{...o,width:.14}));
  for (let y=-50;y<=50;y+=5) paint.push(seg(f,y*yard,-W,y*yard,W,{...o,width:.1}));
  // Hash marks a third of the way in, one a yard.
  for (let y=-49;y<=49;y++) if (y%5) for (const v of [-W/3,W/3,-W+.3,W-.3]) paint.push(seg(f,y*yard,v-.3,y*yard,v+.3,{...o,width:.1,fine:true}));
  for (const s of [-1,1]) {
    const [x,z]=f.at(s*(f.hu+.05),0);
    pieces.push({kind:'sport.footballGoal',x,z,yaw:facing(f,s),r:.3,h:3,id:`post${s}`});
    for (const q of [-1,1]) for (const u of [f.hu,f.hu-9.144*k]) {const [a,b]=f.at(s*u,q*W);pieces.push({kind:'sport.pylon',x:a,z:b,yaw:yawX(f.ux,f.uz),r:0});}
  }
  // Numerals every ten yards read as short strokes beside the sideline.
  for (let y=-40;y<=40;y+=10) for (const s of [-1,1]) numeral(f,y*yard,s*(W-8.2),50-Math.abs(y),s,o,paint);
  for (const s of [-1,1]) for (const u of [-9,0,9]) {
    const [x,z]=f.at(u,s*(W+3));
    pieces.push({kind:'sport.teamBench',x,z,yaw:yawZ(f.uz*s,-f.ux*s),box:[2.3,.4],h:.9,loose:true});
  }
  if (obs.second==='soccer') soccer(f.shift(0,0,Math.min(f.hu-5,50),Math.min(f.hv+2,30)),{...obs,wear:null},paint,pieces,{...o,color:'gold'},{goals:false});
}
// Seven-segment strokes, 1.8 m tall, read from the sideline.
const GLYPH={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd'};
function numeral(f,u,v,value,side,o,paint) {
  const digits=String(value).padStart(2,'0').split(''),w=.62,h=.9;
  digits.forEach((d,i)=>{
    const cx=u+(i?1:-1)*.75*side,at=(p,q)=>f.at(cx+p*side,v-q*side);
    const S={a:[[-w/2,h],[w/2,h]],b:[[w/2,h],[w/2,0]],c:[[w/2,0],[w/2,-h]],d:[[-w/2,-h],[w/2,-h]],e:[[-w/2,0],[-w/2,-h]],f:[[-w/2,h],[-w/2,0]],g:[[-w/2,0],[w/2,0]]};
    for (const k of GLYPH[d] ?? '') paint.push({points:S[k].map(([p,q])=>at(p,q)),...o,width:.24,fine:true});
  });
}
function lacrosse(f,obs,paint,pieces,o) {
  const {hu:L,hv:W}=f,k=Math.min(1,L/48),g=L-13.7*k;
  paint.push(rect(f,-L,-W,L,W,o),seg(f,0,-W,0,W,o));
  for (const s of [-1,1]) {
    paint.push(seg(f,s*(L-32*k),-W,s*(L-32*k),W,o),sweep(f,s*g,0,2.75,0,Math.PI*2,o),sweep(f,s*g,0,11*k,0,Math.PI*2,o),seg(f,s*(L-32*k),W-9,s*L,W-9,o),seg(f,s*(L-32*k),-W+9,s*L,-W+9,o));
    const [x,z]=f.at(s*g,0),yaw=facing(f,s);
    pieces.push({kind:'sport.lacrosseGoal',x,z,yaw,box:[.95,.1],h:1.8,open:true,id:`goal${s}`,frame:true,hu:.95},{kind:'sport.lacrosseNet',x,z,yaw,variant:2});
    const w=s<0?obs.wear.a:obs.wear.b;
    paint.push(...worn(f,s*g,0,3,3,.2+w*.6));
  }
  for (const q of [-1,1]) paint.push(seg(f,-9,q*W*.36,9,q*W*.36,o));
}
function hockey(f,obs,paint,pieces,o) {
  const {hu:L,hv:W}=f,k=Math.min(1,L/45.7);
  paint.push(rect(f,-L,-W,L,W,o),seg(f,0,-W,0,W,o));
  for (const s of [-1,1]) {
    const r=14.63*k,turn=s>0?Math.PI:0;
    paint.push(seg(f,s*L/2,-W,s*L/2,W,o),seg(f,s*(L-r),-1.83,s*(L-r),1.83,o));
    for (const q of [-1,1]) paint.push(sweep(f,s*L,q*1.83,r,q>0?(s>0?Math.PI/2:0):(s>0?Math.PI:-Math.PI/2),q>0?(s>0?Math.PI:Math.PI/2):(s>0?Math.PI*1.5:0),o));
    void turn;
    const [x,z]=f.at(s*(L+.06),0),sx=3.66/7.32,sy=2.14/2.44;
    pieces.push({kind:'sport.soccerGoal',x,z,yaw:facing(f,s),sx,sy,sz:.6,box:[1.9,.1],h:2.1,open:true,id:`goal${s}`,frame:true,hu:1.83},{kind:'sport.soccerNet',x,z,yaw:facing(f,s),sx,sy,sz:.6,variant:2});
  }
}
function rugby(f,obs,paint,pieces,o) {
  const {hu:L,hv:W}=f,end=Math.min(10,L*.1),T=L-end;
  paint.push(rect(f,-L,-W,L,W,o));
  for (const u of [-T,0,T,-T+22*T/50,T-22*T/50]) paint.push(seg(f,u,-W,u,W,o));
  for (const u of [-10*T/50,10*T/50]) for (let v=-W;v<W;v+=4) paint.push(seg(f,u,v,u,Math.min(W,v+2),o));
  for (const s of [-1,1]) {
    const [x,z]=f.at(s*T,0);
    pieces.push({kind:'sport.rugbyGoal',x,z,yaw:facing(f,s),box:[2.9,.1],h:3,open:true,id:`post${s}`,frame:true,hu:2.8});
    for (const q of [-1,1]) {const [a,b]=f.at(s*T,q*W);pieces.push({kind:'sport.cornerFlag',x:a,z:b,yaw:yawX(f.ux,f.uz),variant:obs.scheme,r:0});}
  }
}
function ultimate(f,obs,paint,pieces,o) {
  const {hu:L,hv:W}=f,end=L*.36;
  paint.push(rect(f,-L,-W,L,W,o));
  for (const s of [-1,1]) {
    paint.push(seg(f,s*(L-end),-W,s*(L-end),W,o));
    for (const q of [-1,1]) for (const u of [L,L-end]) {const [a,b]=f.at(s*u,q*W);pieces.push({kind:'sport.pylon',x:a,z:b,yaw:0,r:0});}
  }
}
/** An oval with a flat strip in the middle. */
function cricket(f,obs,paint,pieces,regions,o) {
  const g=f,strip=[10.06,1.52],ring=Array.from({length:41},(_,k)=>{const a=k/40*Math.PI*2;return g.at(Math.cos(a)*(g.hu-2),Math.sin(a)*(g.hv-2));});
  regions.push({kind:'field',outer:g.rect(-strip[0]-1.2,-strip[1],strip[0]+1.2,strip[1]),holes:[],finish:'infield-tan'});
  paint.push({points:ring,...o,width:.08});
  for (const s of [-1,1]) {
    paint.push(seg(g,s*10.06,-1.32,s*10.06,1.32,{...o,width:.05}),seg(g,s*8.84,-1.83,s*8.84,1.83,{...o,width:.05}));
    for (const q of [-1.32,1.32]) paint.push(seg(g,s*8.84,q,s*11.3,q,{...o,width:.05}));
    const [x,z]=g.at(s*10.06,0);
    pieces.push({kind:'sport.wicket',x,z,yaw:facing(g,s),r:.12,h:.7});
  }
}

/** obs from read-field. */
export function planField(obs,{inTrack=false}={}) {
  const {frame:f,sport,turf}=obs,paint=[],pieces=[],regions=[],random=rng(hashPoint(...fixedOf(f.x,f.z,obs.origin),21));
  obs={wear:{a:0,b:0,mid:0},...obs,scheme:[0,4,5,6][hashPoint(...fixedOf(f.x,f.z,obs.origin),23)%4]};
  const o={width:.11,color:'chalk',wear:turf?0:obs.over?.42:.3};
  if (sport==='soccer') {
    // Where the picture does not resolve paint on grass, leave traces of chalk.
    if (!turf && !obs.seen) o.wear=obs.found?-.68:-.56;
    if (obs.yards && f.hu>=47 && f.hv>=23) {
      const grid={width:.1,color:'white',wear:.24};
      paint.push(rect(obs.yards,-45.72,-24.385,45.72,24.385,grid));
      for (let k=-9;k<=9;k++) paint.push(seg(obs.yards,k*4.572,-24.385,k*4.572,24.385,grid));
      o.color='gold';
    }
    soccer(f,obs,paint,pieces,o);
  }
  else if (sport==='football') football(f,obs,paint,pieces,o);
  else if (sport==='hockey') hockey(f,obs,paint,pieces,o);
  else if (sport==='rugby') rugby(f,obs,paint,pieces,o);
  else if (sport==='ultimate') ultimate(f,obs,paint,pieces,o);
  else if (sport==='cricket') cricket(f,obs,paint,pieces,regions,o);
  else lacrosse(f,obs,paint,pieces,o);
  if (turf && !inTrack) regions.push({kind:'field',outer:f.rect(-f.hu-3,-f.hv-4,f.hu+3,f.hv+4),holes:[],finish:obs.dark?'turf-dark':'turf-green'});
  const side=random()<.5?-1:1;
  if (sport!=='football' && sport!=='cricket' && f.hu>24) for (const u of [-.22,.22]) {
    const [x,z]=f.at(u*Math.min(f.hu,34),side*(f.hv+2.4));
    pieces.push({kind:'sport.teamBench',x,z,yaw:yawZ(f.uz*side,-f.ux*side),box:[2.3,.4],h:.9,loose:true});
    if (f.hu>40 && u<0) {const [a,b]=f.at(0,side*(f.hv+2.6));pieces.push({kind:'site.bin',x:a,z:b,yaw:0,variant:9,box:[.3,.3],h:.9,loose:true});}
  }
  // Stands face the middle of the bigger fields, on the side away from the team benches.
  if (inTrack || sport==='football' && f.hu>50) for (let k=-2;k<=2;k++) {
    const [x,z]=f.at(k*4.7,-side*(f.hv+(inTrack?21.5:8)));
    pieces.push({kind:'sport.bleacher',x,z,yaw:yawZ(-f.uz*side,f.ux*side),variant:11,box:[2.4,1.7],h:2.4,loose:true});
  }
  if (obs.lit || inTrack && sport==='football') for (const s of [-1,1]) for (const u of [-.55,.55]) {
    const [x,z]=f.at(u*f.hu,s*(f.hv+(inTrack?24:7)));
    pieces.push({kind:'sport.lightPole',x,z,yaw:yawZ(f.uz*s,-f.ux*s),box:[.3,.3],h:18,loose:true});
  }
  return {kind:'field',id:obs.id,sport,homeSide:-side,level:Boolean(sport==='soccer' && turf && obs.seen && !inTrack && !obs.over),scheme:obs.scheme,regions,paint,pieces,fences:[],seen:obs.seen,soft:!turf,outline:{outer:f.rect(-f.hu,-f.hv,f.hu,f.hv),holes:[]}};
}
