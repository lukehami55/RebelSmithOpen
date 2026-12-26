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
  const {r,base,y,rise,form}=q,[u,v]=place.frame.local(q.x,q.z),F=(s,h,o)=>place.at(u+s,v+o,h);
  const {code,colour}=p.finish.church,light=form==='lantern' || form==='spike';
  const wall=light?trim:colour,clad=light?WALL.lap:code;
  const roof=far?sink.buf('bldgFar','far',false):sink.buf('bldgRoof'),b=far?roof:sink.buf('bldgTrim');
  const finish=far?PLAIN:stone,c=far?far.farRoof(ROOF.shingle,p.style.roof):p.style.roof;
  const shoulder=form==='lantern'?y-Math.min(1.9,r*.8,rise*.24):y;
  const low=shoulder-Math.min(3.6,r*1.7,(shoulder-base)*.35);
  if (far) box(roof,F,-r,r,base,shoulder,-r,r,far.farWall(clad,wall),PLAIN,'du');
  else {
    stack(sink,place,u,v,r,r,base,shoulder,wall,clad,p.seed);
    const split=y+rise*.36;
    for (const [lo,hi,radius] of [[base,split,r],[split,y+rise*.82,r*.46]]) {
      sink.colliders.push({type:'cylinder',x:q.x,z:q.z,r:radius,y0:F(0,lo,0)[1],y1:F(0,hi,0)[1],kind:'building',steeple:true});
    }
    if (form!=='spike' && shoulder-low>.85) {
      box(b,F,-r-.07,r+.07,low-.12,low+.03,-r-.07,r+.07,trim,stone,'');
      for (let i=0;i<4;i++) {
        const dir=i<2?1:-1;
        const face=(s,h,o)=>i%2?F(dir*o,h,-dir*s):F(dir*s,h,dir*o);
        const pair=r>2.3;
        for (const a of pair?[-.43,.43]:[0]) pane(sink,face,a*r,low+.08,r*(pair?.68:1.15),shoulder-low-.43,OPEN.louver,slate,p.seed,.1,r+.025);
      }
    }
  }
  const h=F(0,shoulder,0)[1];
  if (form!=='spike') box(b,F,-r-.11,r+.11,shoulder-.26,shoulder,-r-.11,r+.11,trim,finish,'');
  if (form==='lantern') {
    post(b,q.x,q.z,h,h+y-shoulder,r*.8,r*.69,8,trim,finish,false);
    post(b,q.x,q.z,h+y-shoulder-.14,h+y-shoulder,r*.85,r*.85,8,trim,finish);
  }
  if (form==='cote' || form==='pyramid') {
    const o=r+.16,ring=[[-o,-o],[o,-o],[o,o],[-o,o]];
    for (let i=0;i<4;i++) {
      const [a,b]=ring[i],[d,e]=ring[(i+1)%4];
      polygon(roof,[F(d,y-.1,e),F(a,y-.1,b),F(0,y+rise,0)],c,(_,k)=>[k*o,k===2?rise:0],far?ROOFED:[ROOF.shingle*256+p.seed]);
    }
  } else {
    // Fold each square corner into the octagonal spire at the belfry cornice.
    const broach=form==='broach',radius=broach?r*1.06:form==='spike'?r*1.12:r*.79;
    if (broach) {
      const ring=Array.from({length:8},(_,i)=>F(radius*.84*Math.cos(i*Math.PI/4),y+rise*.16,radius*.84*Math.sin(i*Math.PI/4)));
      const corners=[F(r,y,r),F(-r,y,r),F(-r,y,-r),F(r,y,-r)],apex=F(0,y+rise,0);
      const tile=far?ROOFED:[ROOF.shingle*256+p.seed];
      for (let i=0;i<8;i++) {
        const a=ring[i],b=ring[(i+1)%8],foot=corners[i>>1];
        polygon(roof,[b,a,apex],c,null,tile);
        polygon(roof,[a,b,foot],c,null,tile);
        if (i%2===0) polygon(roof,[foot,corners[((i>>1)+3)%4],a],c,null,tile);
      }
    } else post(roof,q.x,q.z,h+y-shoulder,h+y-shoulder+rise,radius,0,8,c,far?ROOFED:[ROOF.shingle*256+p.seed],false);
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
