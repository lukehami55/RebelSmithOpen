// Warehouses, schools, civic buildings, churches, barns, canopies, outbuildings, tanks.
import {ringEdges,wallQuad,facadeQuad,courtyards,flatRoof,copingEdge,rooftopUnits,roofBox,cap} from './flat.js';
import {pane,casing,OPEN} from './openings.js';
import {emitShell,placement,FADE} from './shell.js';
import {solid,ridgeOf} from './roof.js';
import {decompose} from './wings.js';
import {gradeAlong} from './site.js';
import {box,polygon,post} from './mesh.js';
import {WALL,ROOF,FINISH,rgb,scale,mix,luminance} from './style.js';
import {groundAtFront,mainFront,docks,plinth} from './retail.js';
import {lettering,ownName} from './signs.js';
import {coverFrame,CLEAR} from './covers.js';
import {area,centroid} from './poly.js';
import {stack} from './houseparts.js';
import {storageDoors} from './special.js';
import {emitPitch,tintedPitch,measuredPitch,pitchedSolids,raisedDecks,wallTop} from './massroof.js';

export function buildWarehouse(sink,p,tile) {
  const {reg,random,seed,b}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=Math.max(groundAtFront(tile,edges,g)+.08,g.hi-.8);
  const A=Math.abs(area(ring)),top=wallTop(p,floor),h=top-floor,{code,colour,metal,pal,roof}=p.finish;
  const W=reg.box[2]-reg.box[0],D=reg.box[3]-reg.box[1];
  const measured=measuredPitch(p,floor,{over:.15,least:3}),pitchedRoof=measured || metal && !p.obs?.good && reg.orthogonal && reg.local.length<=8 && Math.min(W,D)<38;
  const accent=scale(colour,.5);
  if (pitchedRoof) {
    const place=placement(reg.frame,floor),dec=decompose(reg.local);
    const rise=.083,solids=measured?.solids ?? dec.wings.map(w=>{
      const r=w.rect,u=r[2]-r[0],v=r[3]-r[1];
      return solid({rect:r.slice(),eave:h-.4,slope:rise,axis:u>=v?'u':'v',type:'gable',over:[.12,.12,.12,.12],storeys:1});
    });
    emitShell(sink,{place,solids,seed,base:g.lo-floor-.5,style:{...p.style,roof:p.finish.seam,roofCode:ROOF.seam,trim:accent,metalGutter:accent},fascia:.22,
      bandsFor:()=>[{to:.0,code:WALL.concrete,colour:rgb('#8a867f')},{to:p.finish.band?1.1:undefined,code,colour:scale(colour,.8)},{code,colour}].filter((v,i,a)=>!(i===1 && v.to===undefined))});
  } else {
    flatRoof(sink,{ring,holes:b.holes ?? [],y:top-.6,parapet:.6,code:roof.code,colour:roof.colour,coping:scale(colour,.6),seed,frame:reg.frame,inner:scale(colour,.8)});
    courtyards(sink,b.holes,{y0:g.lo-.4,top:top-.6,code,colour,seed});
    rooftopUnits(sink,p,ring,top-.6,random,{per:700,max:24,avoid:raisedDecks(sink,p,{y0:top-.6,code,colour,roof})});
    for (const e of edges) {
      plinth(sink,e,tile,g.lo-.6,floor,code,code===WALL.metal?colour:scale(colour,.78),seed,top);
      const band=floor+Math.min(2.4,h*.3);
      wallQuad(sink,e,0,e.len,floor,band,code,code===WALL.metal?colour:scale(colour,.78),seed,{top,floor});
      wallQuad(sink,e,0,e.len,band,top,code,colour,seed,{top,floor});
      copingEdge(sink,e,top,accent);
    }
  }
  const front=mainFront(edges),long=edges.filter(e=>e.len>10).sort((m,n)=>(p.lots?.[n.side] ?? 0)-(p.lots?.[m.side] ?? 0));
  for (const e of edges) {
    const grade=s=>{const [x,z]=e.at(s,.5);return tile.height(x,z);};
    if (p.storage) storageDoors(sink,p,e,{floor,top,grade,seed});
    else if (e===front && e.len>6) officeCorner(sink,e,{floor,top,random,seed,pal,p,grade});
    else if (e.role==='rear' && e.len>12 || e.role==='side' && e.len>30 && e===long[0]) docks(sink,p,e,{floor,top,pal,random,seed,grade,share:A>3000?.6:.3});
    else if (e.len>7 && metal) {
      const s=e.len*(.3+random()*.4),y=Math.max(grade(s)+.02,floor-.1);
      if (h>4.2) pane(sink,e.F,s,y,3.6,Math.min(3.6,h-1),OPEN.dock,scale(colour,1.1).map(v=>Math.min(.8,v)),seed,.08);
    }
  }
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
}
function officeCorner(sink,e,{floor,top,random,seed,pal,p}) {
  const w=Math.min(e.len-1,10),left=random()<.5,s0=left?.5:e.len-w-.5,n=Math.max(2,Math.round(w/2.4)),rows=top-floor>7?2:1;
  for (let k=0;k<rows;k++) for (let i=0;i<n;i++) {
    const s=s0+w*(i+.5)/n;
    if (!k && i===0) pane(sink,e.F,s,floor+.02,1.9,2.4,OPEN.entrance,pal.frame,seed,.12);
    else pane(sink,e.F,s,floor+.95+k*3.4,1.7,1.5,OPEN.punched,pal.frame,seed+i&255,.12);
  }
  box(sink.buf('bldgTrim'),e.F,s0+w/n*.5-1.5,s0+w/n*.5+1.5,floor+2.65,floor+2.85,0,1.2,scale(pal.wall,.4),[FINISH.metal,0],'b');
  const ink=luminance(p.finish.colour)>.2?[.06,.07,.08]:[.8,.79,.75];
  if (top-floor>4.6) lettering(sink,e.F,e.len/2,top-1.5,.7,ownName(p),ink,e.len*.45,.06);
  if (p.number) lettering(sink,e.F,left?Math.min(e.len-1,s0+w+1):Math.max(1,s0-1),floor+2.4,.3,p.number,ink,1.8,.06);
}

export function schoolGym(p,random) {
  const dec=p.reg.orthogonal?decompose(p.reg.local):null,r=dec?.wings[0]?.rect;
  if (!r || Math.min(r[2]-r[0],r[3]-r[1])<=16) return null;
  return {w:Math.min(30,(r[2]-r[0])*.45),d:Math.min(24,(r[3]-r[1])*.7),u:r[0]+(r[2]-r[0])*(random()<.5?.27:.73),v:(r[1]+r[3])/2};
}

/** Schools and civic blocks: brick, ribbon or punched windows, a taller gym or hall, marked entry. */
export function buildCivic(sink,p,tile,ctx) {
  const {reg,random,seed,b}=p,ring=reg.ring,g=gradeAlong(tile,ring),edges=ringEdges(ring,p),floor=Math.max(groundAtFront(tile,edges,g)+.12,g.hi-.8);
  const full=wallTop(p,floor),pitch=measuredPitch(p,floor) ?? tintedPitch(p,full-floor),top=pitch?floor+pitch.eave:full,h=top-floor,A=Math.abs(area(ring)),{code,colour,trim,painted}=p.finish,roof=painted?{colour:painted,code:p.obs?.good && p.obs.flat?ROOF.membrane:ROOF.seam}:p.finish.roof;
  const floors=Math.max(1,Math.min(p.massing.storeys,Math.round(h/3.2))),fh=(h-(pitch?.3:1))/floors;
  if (pitch) emitPitch(sink,p,floor,pitch,{style:painted?{...p.style,roof:painted,roofCode:ROOF.seam}:p.style,code,colour,seed});
  else flatRoof(sink,{ring,holes:b.holes ?? [],y:top-.7,parapet:.7,code:roof.code,colour:roof.colour,coping:scale(trim,.75),seed,frame:reg.frame,inner:scale(colour,.8)});
  if (!pitch || pitch.partial) courtyards(sink,b.holes,{y0:g.lo-.4,floor,top:top-.7,code,colour,seed,facade:{floorH:fh,bay:2.8,style:7+(code===WALL.brick?16:0)}});
  const avoid=pitch?[]:raisedDecks(sink,p,{y0:top-.7,code,colour:scale(colour,.97),roof});
  if (A>1800 && p.kind==='school' && !p.obs?.good && !pitch) {
    // The gym rises out of the block.
    const gym=schoolGym(p,random);
    if (gym) {
      const {u,v,w,d}=gym;
      roofBox(sink,p,u,v,w,d,top-.7,top+3.4,code,scale(colour,.95),roof.colour,roof.code,seed);
      avoid.push([u,v,Math.hypot(w,d)/2+1]);
    }
  }
  if (!pitch) rooftopUnits(sink,p,ring,top-.7,random,{per:240,max:20,avoid});
  const front=mainFront(edges),ribbon=random()<.55;
  for (const e of edges) {
    plinth(sink,e,tile,g.lo-.6,floor,code,colour,seed,top);
    wallQuad(sink,e,0,e.len,floor,top,code,colour,seed,{top,floor});
    if (!pitch) copingEdge(sink,e,top,scale(trim,.8),{h:.3,o:.05});
    if (e.len>1) box(sink.buf('bldgTrim','all',false),e.F,0,e.len,floor+.62,floor+.78,0,.04,trim,[FINISH.concrete,0],'bd');
    if (e.len<5) continue;
    const n=Math.max(1,Math.round(e.len/(ribbon?4.2:3.2))),w=e.len/n,mid=Math.floor(n/2);
    for (let k=0;k<floors;k++) for (let i=0;i<n;i++) {
      const s=w*(i+.5);
      if (e===front && i===mid && n>2 && k===0) {
        pane(sink,e.F,s,floor+.02,Math.min(w*.9,3.8),Math.min(2.9,fh-.5),OPEN.entrance,[.06,.06,.06],seed,.2);
        const hw=Math.min(w*.95,4.2),bt=sink.buf('bldgTrim');
        box(bt,e.F,s-hw,s+hw,floor+3.05,floor+3.5,0,3,trim,[FINISH.concrete,0],'b');
        for (const q of [-1,1]) box(bt,e.F,s+q*(hw-.4)-.22,s+q*(hw-.4)+.22,floor-.6,floor+3.06,2.3,2.75,colour,[FINISH.concrete,0],'ud');
        const name=ownName(p);
        if (name && h>4.6) lettering(sink,e.F,s,floor+3.75,.55,name,[.75,.73,.68],Math.min(e.len*.7,16),.07);
        continue;
      }
      if ((p.kind==='school' && i%5===4) || random()<.04) continue;
      const ww=ribbon?w*.78:Math.min(1.7,w*.6),y=floor+k*fh+.95,hh=Math.min(1.75,fh-1.4);
      if (hh<.6) continue;
      const [x,z]=e.at(s,.4);
      if (tile.height(x,z)>y-.2) continue;
      pane(sink,e.F,s,y,ww,hh,OPEN.punched,[.1,.1,.1],(seed+i*13+k*41)&255,.15);
      casing(sink,e.F,s,y,ww,hh,{kind:'sill',colour:trim});
    }
    if (e.role==='rear' && e.len>9) pane(sink,e.F,e.len*.12+.7,floor+.02,1.9,2.2,OPEN.service,[.1,.1,.11],seed,.06);
  }
  sink.colliders.push({type:'prism',ring:ring.map(q=>q.slice()),y0:g.lo-1,y1:top,kind:'building'});
}

export function buildChurch(sink,p,tile,ctx) {
  const {reg,random,seed}=p;
  const dec=reg.orthogonal?decompose(reg.local):null;
  if (!dec || dec.coverage<.9 || p.f.area>2200) return buildCivic(sink,p,tile,ctx);
  const g=gradeAlong(tile,reg.ring),floor=Math.max(g.mean+.3,g.hi-.5),place=placement(reg.frame,floor);
  const {code,colour}=p.finish.church;
  const style={...p.style,wall:colour,code,trim:rgb('#e6e2d8')};
  const eave=Math.max(4.2,Math.min(8,p.massing.height*.62));
  const seen=measuredPitch(p,floor,{over:.4,least:3}),solids=seen?.solids.slice() ?? [];
  if (!seen) dec.wings.forEach((w,i)=>{
    const r=w.rect,u=r[2]-r[0],v=r[3]-r[1],short=Math.min(u,v),main=i===0;
    const slope=Math.min(.95,(main?7:4.2)/(short/2));
    solids.push(solid({rect:r.slice(),eave:main?eave:Math.max(3,eave*.66),slope,axis:u>=v?'u':'v',type:'gable',over:[.35,.45,.35,.45],storeys:main?2:1}));
  });
  const {faces}=emitShell(sink,{place,solids,seed,base:g.lo-floor-.5,style,fascia:.24,bandsFor:()=>[{to:-.1,code:WALL.concrete,colour:style.foundation},{code,colour}]});
  for (const f of faces) {
    const F=place.face(f.line),s=solids[f.solid];
    for (const q of f.spans) {
      if (!q.ground || q.s1-q.s0<3) continue;
      const n=Math.max(1,Math.round((q.s1-q.s0)/3.6)),gable=Math.abs(q.t0-q.t1)>1;
      for (let i=0;i<n;i++) {
        const c=q.s0+(q.s1-q.s0)*(i+.5)/n,h=Math.min(s.eave-1.9,3.4);
        if (gable && f.side===p.front) continue;
        if (h>.8) {pane(sink,F,c,1.1,.95,h,OPEN.casement+32,[.12,.1,.09],(seed+i*7)&255,.18);casing(sink,F,c,1.1,.95,h,{kind:'sill',colour:[.5,.48,.43]});}
      }
      if (f.side===p.front && f.solid===0) {
        const c=(f.spans[0].s0+f.spans.at(-1).s1)/2;
        if (c>=q.s0 && c<=q.s1+.1) {
          pane(sink,F,c,.02,2.1,2.7,OPEN.entrance,rgb('#4a2d20'),seed,.25);
          pane(sink,F,c,3.3,1.5,2.4,OPEN.casement+32,[.12,.1,.09],seed+3&255,.2);
        }
      }
    }
  }
  steeple(sink,{p,place,solids,random,seed,colour,code,style,base:g.lo-floor-.5});
  sink.colliders.push({type:'prism',ring:reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+eave,kind:'building'});
}
function steeple(sink,{p,place,solids,random,seed,colour,code,style}) {
  const m=solids[0],[u0,v0,u1,v1]=m.rect,along=m.axis==='u',endHi=p.front===0 || p.front===1,t=1.5;
  const u=along?(endHi?u1-2.2:u0+2.2):(u0+u1)/2,v=along?(v0+v1)/2:(endHi?v1-2.2:v0+2.2),ridge=ridgeOf(m),y1=ridge+3.2;
  stack(sink,place,u,v,t,t,m.eave-.5,y1,[WALL.stone,WALL.stucco].includes(code) || p.f.area>900?colour:code===WALL.lap?colour:style.trim,[WALL.stone,WALL.stucco].includes(code) || p.f.area>900?code:WALL.lap,seed);
  const r=sink.buf('bldgRoof'),tip=[u,v,y1+6+random()*3],o=t+.18,x=[ROOF.shingle*256+seed],P=(a,b,y)=>place.at(a,b,y);
  const ring=[[u-o,v-o],[u+o,v-o],[u+o,v+o],[u-o,v+o]];
  for (let i=0;i<4;i++) {
    const a=ring[i],b=ring[(i+1)%4];
    polygon(r,[P(b[0],b[1],y1-.1),P(a[0],a[1],y1-.1),P(tip[0],tip[1],tip[2])],style.roof,(_,k)=>[k*1.5,k===2?7:0],x);
  }
  const bT=sink.buf('bldgTrim'),F=(s,y,o2)=>place.at(u+s,v+o2,y),c=rgb('#d8d4c8');
  box(bT,F,-.05,.05,tip[2]-.3,tip[2]+1.7,-.05,.05,c,[FINISH.metal,0],'d');
  box(bT,F,-.5,.5,tip[2]+.9,tip[2]+1,-.05,.05,c,[FINISH.metal,0],'');
}

export function buildBarn(sink,p,tile) {
  const {reg,random,seed}=p;
  const dec=reg.orthogonal?decompose(reg.local):null;
  if (!dec || dec.coverage<.9) return buildWarehouse(sink,p,tile);
  const g=gradeAlong(tile,reg.ring),floor=g.hi+.05,place=placement(reg.frame,floor);
  const {code,colour,seam:roof}=p.finish;
  const h=Math.max(3.6,p.massing.height*.68);
  const solids=dec.wings.map((w,i)=>{
    const r=w.rect,u=r[2]-r[0],v=r[3]-r[1],short=Math.min(u,v);
    return solid({rect:r.slice(),eave:i?h*.8:h,slope:Math.min(.5,5/(short/2)),axis:u>=v?'u':'v',type:'gable',over:[.3,.35,.3,.35],storeys:1});
  });
  const {faces}=emitShell(sink,{place,solids,seed,base:g.lo-floor-.5,style:{...p.style,roof,roofCode:ROOF.seam,trim:rgb('#e0dccf')},fascia:.18,
    bandsFor:()=>[{to:.1,code:WALL.concrete,colour:rgb('#8a867f')},{code,colour}]});
  for (const f of faces) {
    const q=f.spans.find(v=>v.ground),F=place.face(f.line);
    if (!q || f.solid) continue;
    const len=f.spans.filter(v=>v.ground).reduce((s,v)=>s+v.s1-v.s0,0),mid=q.s0+len/2;
    if (f.side===p.front && len>5) pane(sink,F,mid,.02,Math.min(4.2,len*.5),Math.min(3.4,h-.4),OPEN.dock,rgb('#d9d5c9'),seed,.06);
    else if (len>7) for (const k of [.25,.75]) pane(sink,F,q.s0+len*k,1.2,1,1,OPEN.slider,rgb('#e0dccf'),seed,.05);
  }
  sink.colliders.push({type:'prism',ring:reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+h+1,kind:'building'});
}

/** Open roofs: fuel canopies, carports, shelters. Posts and islands come from covers.js, as the ground knows them. */
export function buildCanopy(sink,p,tile) {
  const {reg}=p,ring=reg.ring,g=gradeAlong(tile,ring),A=Math.abs(area(ring)),fuel=p.fuel,look=p.finish.fuel,kind=fuel?'fuel':A>60?'shelter':'carport';
  const h=p.massing.height,clear=fuel?Math.min(5,Math.max(4.5,h-.9)):CLEAR[kind],y0=g.hi+clear,y1=y0+(fuel?.95:.32);
  const plain=rgb('#8a8378'),colour=fuel?look?.fascia ?? rgb('#e4e2dc'):plain,band=fuel?look?.stripe ?? p.finish.band:plain;
  const b=sink.buf('bldgTrim'),x=[FINISH.metal,0],thin=sink.buf('bldgTrim','all',false),edges=ringEdges(ring);
  cap(sink.buf('bldgRoof'),ring,[],fuel?y1-.14:y1,p.finish.roof.colour,[p.finish.roof.code*256+p.seed],true,reg.frame);
  // The soffit is lit by its own lamps.
  cap(b,ring,[],y0,fuel?[.5,.5,.48]:[.72,.72,.7],fuel?[FINISH.sign,0]:x,false);
  for (const e of edges) {
    polygon(b,[e.F(0,y0,0),e.F(e.len,y0,0),e.F(e.len,y1,0),e.F(0,y1,0)],colour,null,fuel?[FINISH.sign,0]:x);
    if (!fuel) continue;
    polygon(b,[e.F(e.len,y1-.14,-.02),e.F(0,y1-.14,-.02),e.F(0,y1,-.02),e.F(e.len,y1,-.02)],scale(colour,.7),null,x);
    box(thin,e.F,0,e.len,y0+.04,y0+.34,0,.025,band,[FINISH.sign,0],'b');
    if (look?.second) box(thin,e.F,0,e.len,y0+.36,y0+.48,0,.025,look.second,[FINISH.sign,0],'b');
  }
  const {f,posts,islands}=coverFrame(p),t=fuel?.22:.07;
  for (const [px,pz] of posts) {
    const [u,v]=f.local(px,pz),gy=tile.height(px,pz),F=(s,y,q)=>{const [X,Z]=f.world(u+s,v+q);return [X,y,Z];};
    box(b,F,-t,t,gy-.3,y0,-t,t,fuel?rgb('#d5d3cc'):plain,x,'ud');
    if (fuel) box(b,F,-t-.03,t+.03,gy-.1,gy+1.05,-t-.03,t+.03,scale(band,.8),x,'d');
    sink.colliders.push({type:'cylinder',x:px,z:pz,r:t*1.4,y0:gy-.3,y1:y0,kind:'post'});
  }
  if (!fuel) return;
  // Lamps in the soffit, and the name on the long sides.
  const o=coverFrame(p).o,nu=Math.max(2,Math.round(o.w/4.6)),nv=Math.max(2,Math.round(o.d/4.6));
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {
    const u=o.w*((i+.5)/nu-.5),v=o.d*((j+.5)/nv-.5),P=(s,q)=>{const [X,Z]=f.world(u+s,v+q);return [X,y0-.02,Z];};
    polygon(thin,[P(-.3,-.3),P(.3,-.3),P(.3,.3),P(-.3,.3)],[.95,.93,.86],null,[FINISH.lamp,0]);
  }
  if (look?.text) for (const e of edges.filter(q=>q.len>6)) lettering(sink,e.F,e.len/2,y0+.46,.36,look.text,contrastOn(look.fascia,look),e.len*.4,.04);
  // Pumps stand between the posts, each a thing of its own.
  islands.forEach((i,k)=>pumps(sink,i,tile,band,`b:${p.id}:p${k}`));
  sink.own('');
}
const contrastOn=(fascia,look)=>Math.abs(Math.sqrt(luminance(fascia))-Math.sqrt(luminance(look.ink)))>.2?look.ink:look.panel ?? look.stripe;
function pumps(sink,i,tile,band,id) {
  const c=Math.cos(i.angle),s=Math.sin(i.angle),gy=tile.height(i.x,i.z),b=sink.buf('bldgTrim'),F=(u,y,v)=>[i.x+c*u-s*v,y,i.z+s*u+c*v];
  box(b,F,-i.length/2,i.length/2,gy-.2,gy+.16,-i.width/2,i.width/2,rgb('#a7a39b'),[FINISH.concrete,0],'d');
  const n=Math.max(1,Math.floor(i.length/3));
  for (let k=0;k<n;k++) {
    sink.own(`${id}${k}`,'metal');
    const u=n===1?0:i.length*((k+.5)/n-.5)*.72;
    box(b,F,u-.4,u+.4,gy+.16,gy+1.95,-.28,.28,rgb('#e6e4de'),[FINISH.paint,0],'d');
    for (const q of [-1,1]) {
      box(b,F,u-.36,u+.36,gy+1.12,gy+1.58,q>0?.28:-.3,q>0?.3:-.28,[.03,.03,.035],[FINISH.glass,0],q>0?'b':'f');
      box(b,F,u-.4,u+.4,gy+1.65,gy+1.93,q>0?.28:-.31,q>0?.31:-.28,band,[FINISH.sign,0],q>0?'b':'f');
      box(b,F,u-.05,u+.05,gy+.5,gy+1.05,q>0?.28:-.36,q>0?.36:-.28,[.02,.02,.02],[FINISH.dark,0],q>0?'b':'f');
    }
    const [x,,z]=F(u,0,0);
    sink.colliders.push({type:'cylinder',x,z,r:.5,y0:gy,y1:gy+2,kind:'pump'});
  }
}

export function buildTank(sink,p,tile) {
  const g=gradeAlong(tile,p.reg.ring),[x,z]=centroid(p.reg.ring),r=Math.sqrt(p.f.area/Math.PI),top=p.f.height || (p.f.area<90?r*4.2:r*1.3),b=sink.buf('bldgTrim'),silo=top>r*2.6,h=Math.max(2.5,Math.min(30,top)-(silo?r*.7:r*.18));
  const c=silo?(p.seed%3?rgb('#b9b6ad'):rgb('#44577a')):rgb('#c3c1b8'),x2=[silo && p.seed%3?FINISH.concrete:FINISH.metal,0];
  post(b,x,z,g.lo-.4,g.lo+h,r,r,28,c,x2,false);
  if (silo) {
    // Domed cap and the hoops that hold the staves.
    for (let k=0;k<4;k++) {const a0=k/4*1.5708,a1=(k+1)/4*1.5708;post(b,x,z,g.lo+h+Math.sin(a0)*r*.7,g.lo+h+Math.sin(a1)*r*.7,r*Math.cos(a0),Math.max(.05,r*Math.cos(a1)),28,rgb('#a7a9a6'),[FINISH.metal,0],k===3);}
    const n=sink.near('bldgTrim',FADE.fine);
    for (let y=1;y<h;y+=.9) post(n,x,z,g.lo+y,g.lo+y+.05,r+.02,r+.02,28,scale(c,.6),[FINISH.metal,FADE.fine],false);
  } else {
    post(b,x,z,g.lo+h,g.lo+h+r*.18,r,r*.05,28,scale(c,.95),[FINISH.metal,0]);
    const n=sink.near('bldgTrim',FADE.trim),stairs=Math.round(h/.25);
    for (let k=0;k<stairs;k++) {const a=k*.25*1.1/Math.max(4,r)+p.seed,cs=Math.cos(a),sn=Math.sin(a),F=(s,y,o)=>[x+cs*(r+o)-sn*s,y,z+sn*(r+o)+cs*s];box(n,F,-.15,.15,g.lo+k*.25,g.lo+k*.25+.05,.02,.75,scale(c,.6),[FINISH.metal,FADE.trim],'b');}
  }
  sink.colliders.push({type:'cylinder',x,z,r,y0:g.lo-1,y1:g.lo+h,kind:'building'});
}

/** Detached garages, sheds, long garage rows. */
export function buildOutbuilding(sink,p,tile) {
  const {reg,random,seed,style,kind}=p;
  const dec=reg.orthogonal?decompose(reg.local):null,g=gradeAlong(tile,reg.ring),A=p.f.area;
  if (!dec) return false;
  const floor=g.hi+.04,place=placement(reg.frame,floor),shed=kind==='shed',h=shed?(A<14?1.95:2.25):2.6;
  const r=dec.wings[0].rect,W=r[2]-r[0],D=r[3]-r[1],short=Math.min(W,D),row=kind==='strip-garage';
  const front=p.front,frontU=front%2===1,axis=row?(W>=D?'u':'v'):random()<.75?(frontU?'v':'u'):(W>=D?'u':'v');
  const type=p.district.hip>.6?'hip':'gable',over=shed?.15:.3;
  const solids=dec.wings.map((w,i)=>solid({rect:w.rect.slice(),eave:i?h-.2:h,slope:Math.min(shed?.5:p.district.pitch,2.4/(short/2)),axis,type:W===D && type==='gable'?'gable':type,over:[over,over,over,over],storeys:1}));
  const code=style.code===WALL.brick && shed?WALL.lap:style.code;
  const {faces}=emitShell(sink,{place,solids,style,seed,base:g.lo-floor-.4,fascia:shed?.1:.15,gutters:!shed,
    bandsFor:()=>[{to:.02,code:WALL.concrete,colour:style.foundation},{code,colour:style.wall}]});
  for (const f of faces) {
    const q=f.spans.filter(v=>v.ground),F=place.face(f.line);
    if (!q.length || f.solid) continue;
    const s0=q[0].s0,s1=q.at(-1).s1,len=s1-s0,mid=(s0+s1)/2,at=s=>{const l=f.line,[x,z]=reg.frame.world(l.u+l.ru*s+l.nu*.3,l.v+l.rv*s+l.nv*.3);return tile.height(x,z)-floor;};
    if (shed) {
      if (f.side===front && len>1.3) pane(sink,F,mid,.03,Math.min(1.5,len-.4),1.75,len>2?OPEN.service:OPEN.service,scale(style.trim,.9),seed,.03);
      continue;
    }
    if (f.side===front) {
      const y=Math.max(at(mid),-.5)+.02;
      if (row) {const n=Math.max(1,Math.floor(len/3.1));for (let i=0;i<n;i++) pane(sink,F,s0+len*(i+.5)/n,y,2.45,2.1,OPEN.garage,style.garage,seed,.1);}
      else if (p.garage) {
        pane(sink,F,mid,y,p.garage.width,2.14,random()<.3?OPEN.garageLite:OPEN.garage,style.garage,seed,.12);
        casing(sink,F,mid,y,p.garage.width,2.14,{kind:'board',colour:style.trim,door:true,width:.12});
      }
    } else if (f.side===(front+1)%4 && len>3) {
      pane(sink,F,mid-len*.2,.03,.9,2.03,OPEN.door,style.door,seed,.07);casing(sink,F,mid-len*.2,.03,.9,2.03,{kind:'board',colour:style.trim,door:true});
      if (len>4.5) {pane(sink,F,mid+len*.2,1.05,.85,.95,OPEN.hung,style.frame,seed,.05);casing(sink,F,mid+len*.2,1.05,.85,.95,{kind:'board',colour:style.trim});}
    } else if (len>4) {pane(sink,F,mid,1.05,.85,.95,OPEN.hung,style.frame,seed,.05);casing(sink,F,mid,1.05,.85,.95,{kind:'board',colour:style.trim});}
  }
  sink.colliders.push({type:'prism',ring:reg.ring.map(q=>q.slice()),y0:g.lo-1,y1:floor+h+.5,kind:'building'});
  return true;
}
export {facadeQuad};
