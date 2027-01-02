// A dome over a building under sloped roofs (campus-build.js, civic.js). Among blocks it is one of the parts (capparts.js).
import {ringEdges} from './flat.js';
import {FINISH,roofSample,scale} from './style.js';
import {fromRing,intersect,polygonRegion,toPolygons} from '../ground/clip.js';
import {cleanRing,inside} from './poly.js';
import {bestShift,zoneReader} from './photozone.js';
import {levelTop} from './deckroof.js';
import {WALL} from './style.js';
import {heightAt,within} from './roof.js';
import {setCap} from './capparts.js';
import {raise} from './parts-walls.js';
import {loft,panel,STONE} from './parts-emit.js';
import {drum} from './parts-dress.js';
import {roofFinish} from './parts-style.js';
import {capTop} from './parts.js';

/**
 * What the photograph shows of a dome and about its foot: {tone (of the dome), seatTone (of the level block it stands on), red (whether the ledge about it is as red
 * as brick)}. Read where the picture has the dome.
 */
export function capTones(tile,{x,z,r},reg,seat=null) {
  const im=tile.imagery;
  if (!im) return {tone:null,seatTone:null,red:false};
  const at=[],step=Math.max(.8,r/7);
  for (let a=-r*1.6;a<=r*1.6;a+=step) for (let b=-r*1.6;b<=r*1.6;b+=step) {const d=Math.hypot(a,b);if (d<r*1.6 && inside(x+a,z+b,reg.ring)) at.push([x+a,z+b,d/r]);}
  const q=at.length>20?bestShift(zoneReader(im,at),[[p=>p[2]<.9?0:p[2]>1.1?1:-1,[6,6]]],4):null,dx=q?.dx ?? 0,dz=q?.dz ?? 0,R=r*1.6,box=[x+dx-R,z+dz-R,x+dx+R,z+dz+R];
  const seen=f=>roofSample(tile,reg.ring,(a,b)=>f(Math.hypot(a-x-dx,b-z-dz)/r,a-dx,b-dz),box),rim=seen((d,a,b)=>d>.97 && d<1.3 && inside(a,b,reg.ring));
  const on=seat && ((a,b)=>{const [u,v]=reg.frame.local(a,b);return u>seat.box[0] && u<seat.box[2] && v>seat.box[1] && v<seat.box[3];});
  return {tone:seen(d=>d<.9),seatTone:on?seen((d,a,b)=>d>1.1 && on(a,b)):null,red:Boolean(rim) && rim[0]>rim[1]*1.35 && rim[0]>rim[2]*1.6};
}

/** The level block under a dome, from the slopes about it up. -> the height of its top over the floor. */
function emitSeat(sink,p,floor,lift,at,stone) {
  const {box,y}=p.dome.seat,f=p.reg.frame,[u0,v0,u1,v1]=box,rect=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>f.world(u,v)),[q]=toPolygons(intersect(polygonRegion([{outer:rect,holes:[]}]),polygonRegion([{outer:p.reg.ring,holes:[]}])));
  if (!q) return null;
  let high=0;
  for (let u=u0+.5;u<u1;u+=1) for (let v=v0+.5;v<v1;v+=1) {const c=f.world(u,v);if (inside(...c,p.reg.ring)) high=Math.max(high,at(...c));}
  const top=Math.max(y+lift,high+.15);
  // Slopes that reach far over it have no such block.
  if (top>y+lift+1.2) return null;
  const ring=cleanRing(fromRing(q.outer),.1);
  for (const e of ringEdges(ring)) {
    // A little before the wall of the hall where it stands on that.
    const F=(s,h,o=0)=>e.F(s,h,o+.05),foot=floor+Math.min(...[.05,.3,.5,.7,.95].map(k=>at(...e.at(e.len*k,.4))))-.3;
    panel(sink,{...e,F},-.05,e.len+.05,foot,foot,floor+top,floor+top,{code:STONE,colour:stone},{floor,seed:p.seed});
  }
  levelTop(sink,p,ring,[],floor+top-.12,p.dome.seatTone ?? [.6,.59,.56],scale(stone,1.02),FINISH.concrete);
  return top;
}

/** A dome the survey met over the sloped roofs of a hall: its drum from the roof up, as over halls of several blocks, and the dome. */
export function domeOver(sink,p,floor,pitch) {
  const lift=p.obs.ground-floor,cap={...p.dome,eave:p.dome.eave+lift},[q]=setCap([],cap,p.reg.ring) ?? [];
  if (!q?.round) return;
  const [s]=raise([q]),roofs=pitch.solids.filter(o=>o.walls && !o.decor),at=(x,z)=>{const [u,v]=p.reg.frame.local(x,z);return Math.max(pitch.eave,...roofs.filter(o=>within(o,u,v)).map(o=>heightAt(o,u,v)));};
  const wall=p.finish,brick=wall.code===WALL.brick,stone=p.campus?.stone ?? wall.trim ?? wall.colour,skin=brick && !p.dome.red?stone:wall.colour,seat=p.dome.seat && emitSeat(sink,p,floor,lift,at,skin),edges=ringEdges(s.ring),foot=Math.max(seat || 0,...s.ring.map(c=>at(...c))),eave=s.top.eave;
  s.roofF=roofFinish(s,wall,p.dome.tone);
  const low=e=>floor+Math.max((seat || 0)-.1,Math.min(at(...e.a),at(...e.b))-.4);
  for (const e of edges) panel(sink,e,0,e.len,low(e),low(e),floor+eave,floor+eave,{code:STONE,colour:skin},{floor,seed:p.seed});
  if (eave-foot>2.2) drum(sink,{c:s.round,y0:floor+foot,y1:floor+eave,floor,wall:{colour:skin,code:STONE},fin:{...wall,trim:stone,frame:p.style.trim,brick,seed:p.seed},seed:p.seed,sides:s.ring.length,edges,bare:(p.campus?.age ?? p.era)!=='old'});
  loft(sink,s,s.top,floor,{...s.roofF,smoothStone:!s.roofF.metal},p.seed);
  capTop(sink,s,floor,[]);
  if (p.dome.twin) domeOver(sink,{...p,dome:{...p.dome,...p.dome.twin,twin:null,seat:null}},floor,pitch);
  sink.colliders.push({type:'cylinder',x:cap.x,z:cap.z,r:s.round.r,y0:floor,y1:floor+eave+s.rh*.6,kind:'building'});
}
