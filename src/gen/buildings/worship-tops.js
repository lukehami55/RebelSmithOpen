// Assembly uses the house stack, mapped dome profiles and existing building buffers.
import {pane,OPEN} from './openings.js';
import {stack} from './houseparts.js';
import {placement} from './shell.js';
import {box,polygon,post} from './mesh.js';
import {PROFILE} from './parts-roof.js';
import {loft} from './parts-emit.js';
import {FINISH,ROOF,WALL,rgb} from './style.js';

const PLAIN=[0,0,0,0],ROOFED=[0,0,0,2],stone=[FINISH.concrete,0],metal=[FINISH.metal,0];
const trim=rgb('#e6e2d8'),slate=rgb('#555a5f'),copper=rgb('#7aa08c');

export function cross(sink,F,y,far=false) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),extra=far?PLAIN:metal;
  box(b,F,-.05,.05,y-.3,y+1.7,-.05,.05,trim,extra,'d');
  box(b,F,-.5,.5,y+.9,y+1,-.05,.05,trim,extra,'');
}

function steeple(sink,p,place,q,far) {
  const {r,base,y,rise}=q,[u,v]=place.frame.local(q.x,q.z),F=(s,h,o)=>place.at(u+s,v+o,h);
  const {code,colour}=p.finish.church,light=p.f.area<=900 && ![WALL.stone,WALL.stucco,WALL.lap].includes(code);
  const wall=light?trim:colour,clad=light?WALL.lap:code;
  const roof=far?sink.buf('bldgFar','far',false):sink.buf('bldgRoof');
  if (far) box(roof,F,-r,r,base,y,-r,r,far.farWall(clad,wall),PLAIN,'du');
  else {
    stack(sink,place,u,v,r,r,base,y,wall,clad,p.seed);
    // Two diminishing hit volumes follow the taper. The nave still supplies
    // the wall and roof panels for destruction.
    const split=y+rise*.36;
    for (const [lo,hi,radius] of [[base,split,r],[split,y+rise*.82,r*.46]]) {
      sink.colliders.push({type:'cylinder',x:q.x,z:q.z,r:radius,y0:F(0,lo,0)[1],y1:F(0,hi,0)[1],kind:'building',steeple:true});
    }
    const b=sink.buf('bldgTrim'),low=y-Math.min(2.55,r*1.8);
    box(b,F,-r-.11,r+.11,y-.26,y-.08,-r-.11,r+.11,trim,stone,'u');
    if (low>base+.3) {
      box(b,F,-r-.07,r+.07,low-.12,low+.03,-r-.07,r+.07,trim,stone,'');
      for (let i=0;i<4;i++) {
        const dir=i<2?1:-1;
        const face=(s,h,o)=>i%2?F(dir*o,h,-dir*s):F(dir*s,h,dir*o);
        pane(sink,face,0,low+.08,r*1.15,y-low-.43,OPEN.louver,slate,p.seed,.1,r+.025);
      }
    }
  }
  const o=r+.18,ring=[[-o,-o],[o,-o],[o,o],[-o,o]],c=far?far.farRoof(ROOF.shingle,p.style.roof):p.style.roof;
  for (let i=0;i<4;i++) {
    const [a,b]=ring[i],[d,e]=ring[(i+1)%4];
    polygon(roof,[F(d,y-.1,e),F(a,y-.1,b),F(0,y+rise,0)],c,(_,k)=>[k*o,k===2?rise:0],far?ROOFED:[ROOF.shingle*256+p.seed]);
  }
  if (q.kind==='cross') cross(sink,F,y+rise,far);
}

export function worshipTops(sink,p,{floor,pieces},far=null) {
  if (!pieces.length) return;
  const place=placement(p.reg.frame,floor),b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim');
  for (const q of pieces) {
    const {kind,x,z,r,y,rise}=q,h=floor+y;
    if (kind==='spire' || kind==='cross') {steeple(sink,p,place,q,far);continue;}
    const c=kind==='onion'?copper:slate;
    if (kind==='minaret') {
      const n=far?8:12;
      post(b,x,z,floor-.8,h-3,r,r*.83,n,trim,far?PLAIN:stone,false);
      post(b,x,z,h-3,h-2.35,r*.83,r*1.28,n,trim,far?PLAIN:stone);
      post(b,x,z,h-2.35,h,r*.68,r*.68,n,trim,far?PLAIN:stone);
      post(b,x,z,h,h+rise,r*.78,0,n,c,far?ROOFED:metal);
      if (!far) sink.colliders.push({type:'cylinder',x,z,r,y0:floor-.8,y1:h,kind:'building'});
      continue;
    }
    const profile=PROFILE[kind],n=kind==='cone'?12:far?12:20,drum=r*profile[0][0];
    post(b,x,z,floor+q.base,h,drum,drum,n,trim,far?PLAIN:stone,false);
    post(b,x,z,h-.32,h,drum+.14,drum+.14,n,c,far?PLAIN:metal);
    const ring=Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
    loft(sink,{ring,shape:kind,rh:rise,round:kind==='cone'?null:{r}},{centre:[x,z],eave:y,profile},floor,
      {colour:far?far.farRoof(ROOF.seam,c):c,code:ROOF.seam,metal:true},p.seed,far?'far':'all');
  }
}
