// What a wall of a building drawn as parts carries: windows sized to its floors, orders, cornices, buttresses.
import {pane,casing,OPEN} from './openings.js';
import {box} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,WALL,mix,scale} from './style.js';
import {around,column,grid,panel,STONE,trim} from './parts-emit.js';

/** Height of the cornice band on a wall that is `h` high. */
const entablature=h=>h<4?.35:Math.max(.7,Math.min(2,h*.075));

export function storeys(h,each) {return Math.max(1,Math.round(h/each));}

// End the stone base at the outer jambs of an entrance group. The portal
// covers the cut ends, so two runs still cost less than one closed box.
function plinth(sink,v,h,depth,colour) {
  const {e,s0,s1,y0,doors}=v;
  let left=s1,right=s0;
  for (const d of doors ?? []) {
    if (d.y>=y0+h || d.y+d.h<y0 || d.s+d.w/2<=s0 || d.s-d.w/2>=s1) continue;
    left=Math.min(left,d.s-d.w/2-.2);right=Math.max(right,d.s+d.w/2+.2);
  }
  if (left>=right) trim(sink,e,s0-.02,s1+.02,y0-.4,y0+h,0,depth,colour);
  else {
    if (left>s0) trim(sink,e,s0-.02,left,y0-.4,y0+h,0,depth,colour,{skip:'bdlr'});
    if (right<s1) trim(sink,e,right,s1+.02,y0-.4,y0+h,0,depth,colour,{skip:'bdlr'});
  }
}

/**
 * Classical wall of one span. v: {e,s0,s1,y0,y1,ground,crown (its top carries a cornice),floor,wall,fin,seed,doors:[{s,w,y}],budget}
 */
export function classicalWall(sink,v) {
  const {e,s0,s1,y0,y1,wall,fin,seed}=v,len=s1-s0,H=y1-y0,ent=v.crown?entablature(H):0,n0=storeys(H-ent-.5,v.formal?6.4:H>17?5.4:4.8),fh=(H-ent)/n0;
  const stone=fin.brick?fin.trim:mix(wall.colour,[.74,.72,.67],.25),rough=scale(wall.colour,.9);
  if (v.ground && n0>1) {
    panel(sink,e,s0,s1,y0,y0,y0+fh,y0+fh,fin.brick?{colour:fin.trim,code:STONE}:{...wall,colour:rough},{floor:v.floor,seed});
    panel(sink,e,s0,s1,y0+fh,y0+fh,y1,y1,wall,{floor:v.floor,seed});
    if (len>.7) trim(sink,e,s0,s1,y0+fh-.18,y0+fh+.2,0,v.formal?.42:.16,stone);
  } else panel(sink,e,s0,s1,y0,y0,y1,y1,wall,{floor:v.floor,seed});
  if (v.ground && len>.7) plinth(sink,v,.75,.2,scale(stone,.94));
  if (v.crown && H>2.2) cornice(sink,e,s0,s1,y1,ent,stone,v.balustrade);
  if (len<1.9 || H<2.8) return;
  const bay=v.formal?4.6:H>14?4.1:3.6,n=Math.max(1,Math.round(len/bay)),w=len/n,ww=Math.min(1.7,w*.46),order=v.budget.columns>0 && len>9 && H>9 && n0>1 && w>2.6;
  const first=v.ground && n0>1?1:0;
  for (let k=0;k<n0;k++) {
    const yf=y0+k*fh,tall=k===first && n0>1,hh=Math.min(v.formal?(tall?4.7:k===0?1.95:3.35):tall?3.7:2.9,fh-(k===0 && v.ground?2:1.5));
    if (hh<.7) continue;
    for (let i=0;i<n;i++) {
      const s=s0+w*(i+.5),y=yf+(k===0 && v.ground?1.35:.95),door=v.doors?.find(q=>Math.abs(q.s-s)<q.w/2+ww/2+.2 && y<q.y+q.h && y+hh>q.y);
      if (door) continue;
      if (v.ground && v.grade && v.grade(s)>y-.25) continue;
      if (v.budget.panes--<0) return;
      pane(sink,e.F,s,y,ww,hh,OPEN.punched,fin.frame,(seed+i*13+k*41)&255,.22);
      casing(sink,e.F,s,y,ww,hh,{kind:'sill',colour:stone});
      const near=sink.near('bldgTrim',FADE.trim),x=[FINISH.concrete,FADE.trim];
      box(near,e.F,s-ww/2-.26,s+ww/2+.26,y+hh,y+hh+(tall?.42:.24),0,tall?.24:.1,stone,x,'b');
    }
  }
  if (v.temple && len>6 && H>7) {temple(sink,v,{y0:y0+(v.ground?fh*first:0),y1:y1-ent,ent,stone,n,w});return;}
  if (!order) return;
  const a=y0+fh*first+(first?.2:.75),b=y1-ent;
  for (let i=0;i<=n;i++) {
    if (v.budget.columns--<=0) break;
    const s=Math.max(s0+.36,Math.min(s1-.36,s0+w*i));
    if (v.doors?.some(q=>Math.abs(q.s-s)<q.w/2+.46 && q.y<b && q.y+q.h>a)) continue;
    trim(sink,e,s-.36,s+.36,a,b,0,.24,stone,{skip:'bd'});
    trim(sink,e,s-.46,s+.46,b-.7,b,0,.34,stone,{skip:'b'});
    trim(sink,e,s-.44,s+.44,a,a+.4,0,.32,stone,{skip:'bd'});
  }
}
/** A giant order standing out from the wall: under a pediment, or behind a flight of steps. */
function temple(sink,v,{y0,y1,ent,stone,n,w}) {
  const {e,s0,s1}=v,r=Math.max(.34,Math.min(.75,(y1-y0)/19,w*.17)),out=r+.55,a=v.ground && y0-v.y0>1.5?y0:v.y0;
  if (a>v.y0+.5) trim(sink,e,s0+.1,s1-.1,v.y0-.4,a,0,out+r+.2,scale(stone,.96),{shadow:true});
  for (let i=0;i<=n;i++) {
    const s=Math.max(s0+r*1.4,Math.min(s1-r*1.4,s0+w*i)),[x,z]=e.at(s,out);
    column(sink,x,z,a,y1,r,stone,14);
  }
  v.sign?.({backing:stone,y:y1-.05,o:out+r+.14,s:(s0+s1)/2,w:(s1-s0)*.8,h:ent*.42});
  trim(sink,e,s0-.1,s1+.1,y1,y1+ent*.45,0,out+r+.1,stone,{shadow:true});
  trim(sink,e,s0-.4,s1+.4,y1+ent*.45,y1+ent+.05,0,out+r+.5,scale(stone,.98),{shadow:true});
}
export function cornice(sink,e,s0,s1,y,ent,stone,balustrade=false) {
  trim(sink,e,s0-.08,s1+.08,y-ent,y-ent*.62,0,.12,stone);
  trim(sink,e,s0-.35,s1+.35,y-ent*.42,y-ent*.16,0,Math.min(.4,ent*.35),scale(stone,.96));
  trim(sink,e,s0-.5,s1+.5,y-ent*.2,y+.04,0,Math.min(.62,ent*.55),stone,{shadow:true});
  void balustrade;
  if (s1-s0<1.5) return;
  // Brackets under the shelf.
  const near=sink.near('bldgTrim',FADE.fine),n=Math.max(1,Math.round((s1-s0)/1.05)),d=Math.min(.5,ent*.45);
  if (n<90) for (let i=0;i<n;i++) {const s=s0+(s1-s0)*(i+.5)/n;box(near,e.F,s-.13,s+.13,y-ent*.42,y-ent*.2,0,d,stone,[FINISH.concrete,FADE.fine],'bu');}
}

/** Ring of columns and windows around a drum. v: {c (circle), y0,y1, floor, wall, fin, seed} */
export function drum(sink,v) {
  const {c,fin,seed}=v,H=v.y1-v.y0,stone=fin.brick?fin.trim:mix(v.wall.colour,[.74,.72,.67],.25);
  const big=c.r>3.6 && !v.bare,spacing=c.r>11?3.3:c.r>6?2.7:2.1,N=Math.max(6,Math.round(Math.PI*2*c.r/spacing)),ped=H>12?H*.3:Math.min(1.4,H*.16),ent=Math.max(.5,Math.min(1.8,H*.12)),a=v.y0+ped,b=v.y1-ent,span=Math.PI*2*c.r/N;
  const rc=Math.min(.5,span*.15,(b-a)/13),tall=Math.min((b-a)*.66,6.5);
  for (let i=0;i<N;i++) {
    const t=(i+.5)/N*Math.PI*2,F=around(c,t,c.r*Math.cos(Math.PI/v.sides)+.02);
    if (v.hidden?.(c.x+Math.cos(t)*(c.r+.3),c.z+Math.sin(t)*(c.r+.3),a)) continue;
    const ww=Math.min(1.4,span*.46);
    if (tall>1.1) pane(sink,F,0,a+(b-a-tall)*.35,ww,tall,OPEN.punched,fin.frame,(seed+i*17)&255,.25,.03);
    if (H>12) pane(sink,F,0,v.y0+ped*.28,ww*.9,Math.min(2,ped*.5),OPEN.punched,fin.frame,(seed+i*7)&255,.2,.03);
    if (!big) continue;
    const q=i/N*Math.PI*2,r=c.r+rc+.28;
    if (b-a>2.6) column(sink,c.x+Math.cos(q)*r,c.z+Math.sin(q)*r,a,b,rc,stone,8);
  }
  const reach=big?rc*2+.5:.25;
  for (const e of v.edges) {
    const g=.06+Math.tan(Math.PI/v.sides)*reach;
    trim(sink,e,-g,e.len+g,v.y0,a,0,reach,scale(stone,.97),{shadow:true});
    trim(sink,e,-g,e.len+g,b,v.y1-ent*.25,0,reach,stone,{shadow:true});
    trim(sink,e,-g*1.3,e.len+g*1.3,v.y1-ent*.25,v.y1+.05,0,reach+.35,stone,{shadow:true});
  }
}

/** Nave and tower walls. v as classicalWall; tower: a wall of something much taller than wide. */
export function churchWall(sink,v) {
  const {e,s0,s1,y0,y1,wall,fin,seed}=v,len=s1-s0,H=y1-y0,stone=fin.brick?fin.trim:mix(wall.colour,[.74,.72,.67],.3);
  panel(sink,e,s0,s1,y0,y0,v.t0 ?? y1,v.t1 ?? y1,wall,{floor:v.floor,seed});
  if (v.ground && len>.7) plinth(sink,v,.8,.16,scale(stone,.92));
  if (v.crown && H>2) trim(sink,e,s0-.15,s1+.15,y1-.4,y1+.03,0,.24,stone);
  if (len<2.2 || H<2.6) return;
  const gable=v.gable || 0;
  if (v.tower) {
    const n=len>7?2:1,w=len/n,belfry=Math.min(6,H*.3),levels=Math.max(1,Math.floor((H-belfry)/7.5));
    for (let i=0;i<n;i++) {
      const s=s0+w*(i+.5),ww=Math.min(1.7,w*.4);
      if (v.budget.panes--<0) return;
      pane(sink,e.F,s,y1-belfry-.9,ww,belfry,OPEN.louver,scale(wall.colour,.35),(seed+i)&255,.4);
      for (let k=0;k<levels;k++) {
        const y=y0+1.8+k*7.5,hh=Math.min(3.2,(H-belfry)/levels-2.6);
        if (hh>1 && !v.doors?.some(q=>Math.abs(q.s-s)<q.w/2+ww && y<q.y+q.h)) pane(sink,e.F,s,y,Math.min(1,ww),hh,OPEN.casement+32,[.1,.09,.08],(seed+k*9+i)&255,.35);
      }
    }
    if (len>e.len*.8) for (let k=1;k<=levels;k++) trim(sink,e,s0,s1,y0+k*7.5-.4,y0+k*7.5-.1,0,.14,stone);
  } else {
    const n=Math.max(1,Math.round(len/4.6)),w=len/n,hh=Math.min(7.5,Math.max(1.2,(H-2.2)*.72)),ww=Math.min(1.5,w*.36);
    if (gable>2 && len>5.5) {
      // One great window in the gable end.
      const W=Math.min(4.6,len*.34),top=Math.min(y1+gable*.45,y0+3.4+H*.75);
      pane(sink,e.F,(s0+s1)/2,v.doors?.length?y0+4.4:y0+2.4,W,Math.max(1.6,top-(v.doors?.length?y0+4.4:y0+2.4)),OPEN.casement+32,[.1,.09,.08],seed,.4);
      for (const s of [s0+len*.14,s1-len*.14]) if (hh>1.4) pane(sink,e.F,s,y0+2,.9,Math.min(hh,4.5),OPEN.casement+32,[.1,.09,.08],(seed+3)&255,.35);
    } else for (let i=0;i<n;i++) {
      const s=s0+w*(i+.5),y=y0+(v.ground?1.9:.8);
      if (v.doors?.some(q=>Math.abs(q.s-s)<q.w/2+ww) || v.ground && v.grade && v.grade(s)>y-.3) continue;
      if (v.budget.panes--<0) return;
      pane(sink,e.F,s,y,ww,hh,OPEN.casement+32,[.1,.09,.08],(seed+i*7)&255,.35);
      casing(sink,e.F,s,y,ww,hh,{kind:'sill',colour:stone});
      // Aisle below, clerestory above.
      if (H>17) {const yc=y0+Math.max(y-y0+hh+2.6,H*.56),hc=Math.min(8,y1-1.4-yc);if (hc>2) pane(sink,e.F,s,yc,ww*1.15,hc,OPEN.casement+32,[.1,.09,.08],(seed+i*5)&255,.35);}
    }
    if (v.ground && H>5.5 && len>6) for (let i=0;i<=n;i++) {
      const s=Math.max(s0+.4,Math.min(s1-.4,s0+w*i)),k=H*.62;
      if (v.doors?.some(q=>Math.abs(q.s-s)<q.w/2+.45 && q.y<y0+k)) continue;
      trim(sink,e,s-.4,s+.4,y0-.4,y0+k*.55,0,.9,wall.colour,{skip:'bd',shadow:true});
      trim(sink,e,s-.35,s+.35,y0+k*.55,y0+k,0,.5,wall.colour,{skip:'bd',shadow:true});
    }
  }
}

/** Office or flats. f: tower finish {floorH,bay,style,clad,colour}. v adds u0,u1 for curved walls, bare (no windows). */
export function facadeWall(sink,v) {
  const {e,s0,s1,y0,y1,seed,f}=v,len=s1-s0,H=y1-y0,fs=f.style+f.clad*16,cap=Math.min(v.crown?H>14?1:.7:0,H*.3),body=y1-cap;
  const solid={colour:f.style===3?scale(f.colour,.6):f.colour,code:f.style===3?WALL.panel:[WALL.eifs,WALL.brick,WALL.panel,WALL.concrete][f.clad]};
  if (v.bare || H-cap<2.1 || len<.9 && v.u1===undefined) {panel(sink,e,s0,s1,y0,y0,y1,y1,solid,{floor:v.floor,seed});return;}
  const levels=Math.max(1,Math.round((body-y0)/f.floorH)),fh=(body-y0)/levels;
  if (len<f.bay*.55 && v.u1===undefined) panel(sink,e,s0,s1,y0,y0,body,body,solid,{floor:v.floor,seed});
  else grid(sink,e,s0,s1,y0,body,{floorH:fh,bay:f.bay,style:fs,colour:f.colour,seed,u0:v.u0,u1:v.u1 ?? null});
  if (cap>.02) {
    panel(sink,e,s0,s1,body,body,y1,y1,solid,{floor:v.floor,seed});
    trim(sink,e,s0-.03,s1+.03,y1-.26,y1+.02,0,.06,scale(f.colour,.6),{skip:'bd'});
  }
}
