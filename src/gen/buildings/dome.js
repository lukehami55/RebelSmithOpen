// A dome over a building under sloped roofs (campus-build.js, civic.js). Among blocks it is one of the parts (capparts.js).
import {ringEdges} from './flat.js';
import {WALL} from './style.js';
import {heightAt,within} from './roof.js';
import {setCap} from './capparts.js';
import {raise} from './parts-walls.js';
import {loft,panel,STONE} from './parts-emit.js';
import {drum} from './parts-dress.js';
import {roofFinish} from './parts-style.js';
import {capTop} from './parts.js';

/** A dome the survey met over the sloped roofs of a hall: its drum from the roof up, as over halls of several blocks, and the dome. */
export function domeOver(sink,p,floor,pitch) {
  const lift=p.obs.ground-floor,cap={...p.dome,eave:p.dome.eave+lift},[q]=setCap([],cap,p.reg.ring) ?? [];
  if (!q?.round) return;
  const [s]=raise([q]),roofs=pitch.solids.filter(o=>o.walls && !o.decor),at=(x,z)=>{const [u,v]=p.reg.frame.local(x,z);return Math.max(pitch.eave,...roofs.filter(o=>within(o,u,v)).map(o=>heightAt(o,u,v)));};
  const wall=p.finish,edges=ringEdges(s.ring),foot=Math.max(...s.ring.map(c=>at(...c))),eave=s.top.eave;
  s.roofF=roofFinish(s,wall,p.dome.tone);
  for (const e of edges) panel(sink,e,0,e.len,floor+Math.min(at(...e.a),at(...e.b))-.4,floor+Math.min(at(...e.a),at(...e.b))-.4,floor+eave,floor+eave,{code:STONE,colour:wall.colour},{floor,seed:p.seed});
  if (eave-foot>2.2) drum(sink,{c:s.round,y0:floor+foot,y1:floor+eave,floor,wall:{colour:wall.colour,code:STONE},fin:{...wall,trim:p.campus?.stone ?? wall.trim,frame:p.style.trim,brick:wall.code===WALL.brick,seed:p.seed},seed:p.seed,sides:s.ring.length,edges,bare:(p.campus?.age ?? p.era)!=='old'});
  loft(sink,s,s.top,floor,{...s.roofF,smoothStone:!s.roofF.metal},p.seed);
  capTop(sink,s,floor,[]);
  sink.colliders.push({type:'cylinder',x:cap.x,z:cap.z,r:s.round.r,y0:floor,y1:floor+eave+s.rh*.6,kind:'building'});
}
