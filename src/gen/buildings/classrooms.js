import {spaceOf} from '../../world/clearance.js';
import {pane,OPEN} from './openings.js';
import {box} from './mesh.js';
import {FINISH,rgb,WALL} from './style.js';

// Libraries and civic halls can share this kit. Only a mapped school
// gets classrooms. Keep the taller gym and its clerestory separate.
export const isSchool=p=>p.kind==='school' && (p.b.kind==='school' ||
  /\b(elementary|middle|high|grade|primary|secondary) school\b/i.test(p.b.name || p.biz?.anchor?.place?.name || ''));

// A high wing along the street or occupying much of the school can be
// a complete classroom block. Reserve clerestories for a smaller hall.
export function schoolHall(p,s,body,role,len) {
  if (!(s.y1>body+2.2 && s.area>240 && s.area<3600 && s.span>13)) return false;
  return !isSchool(p) || !(s.area>p.b.area*.33 || role==='front' && len>11);
}

// Compute the count on this wall's own height. A low connector and a
// classroom wing can share a footprint and have different roof levels.
export function schoolRows(h) {
  return Math.max(1,Math.round((h-.45)/3.85));
}

const sash=rgb('#c2c1b7'),stone=rgb('#d5cdbb'),trim=[FINISH.concrete,0];

// A short central bay between long brick wings is often faced in
// precast panels. Use the whole elevation, not the centre of each wing.
export function classroomBay(p,e,a,b,levels,year) {
  if (levels!==2 || p.finish.code!==WALL.brick || year && year<1980 || p.f.area<2200 || b-a<6) return '';
  const {frame,box}=p.reg,[u,v]=frame.local(...e.at((a+b)/2,0));
  const k=Math.abs(e.nx*frame.c+e.nz*frame.s)>.9?1:0,j=1-k;
  if (box[k+2]-box[k]<42 || Math.min(box[j+2]-[u,v][j],[u,v][j]-box[j])>6) return '';
  const offset=Math.abs([u,v][k]-(box[k+2]+box[k])/2);
  return b-a<=18 && offset<(b-a)*.45?'centre':b-a>=16?'wing':'';
}

export function classrooms(sink,e,a,b,floor,levels,fh,p) {
  // The age of surrounding homes dates the district, not a rebuilt wing.
  const bay=classroomBay(p,e,a,b,levels,p.f.year),centre=bay==='centre';
  const year=p.f.year || p.built?.year,early=!bay && year && year<1948;
  const band=!bay && !early && b-a>=12 && fh<=4.6;
  const n=Math.max(1,Math.round((b-a)/(bay?3.85:band?4.1:4.8))),step=(b-a)/n;
  const width=Math.min(step-(band?.32:1),bay?1.98:band?4.5:3.8),T=sink.buf('bldgTrim');
  const h=Math.min(fh-1.27,bay?1.94:band?1.93:2.55);
  if (centre) {
    const top=floor+levels*fh;
    box(T,e.F,a+.04,b-.04,floor+.1,top,0,.115,stone,trim,'bd');
    box(T,e.F,a,b,top-.17,top+.03,0,.23,sash,trim,'bd');
  }
  for (let k=0;k<levels;k++) {
    const y=floor+k*fh+Math.min(1.1,fh*.28);
    for (let i=0;i<n;i++) {
      const s=a+(i+.5)*step,l=s-width/2,r=s+width/2;
      pane(sink,e.F,s,y,width,h,bay?OPEN.pair:OPEN.triple,sash,(p.seed+i*13+k*41)&255,.13,centre?.132:.014);
      if (bay) box(T,e.F,l-.07,r+.07,y-.1,y+.01,0,centre?.21:.1,stone,trim,'bdlr');
      else if (!band) box(T,e.F,l-.08,r+.08,y-.12,y+.01,0,.12,stone,trim,'bdlr');
      if (early) box(T,e.F,l-.08,r+.08,y+h,y+h+.14,0,.075,stone,trim,'bulr');
    }
    if (band) box(T,e.F,a+.08,b-.08,y-.12,y+.01,0,.12,stone,trim,'bdlr');
  }
}

// Two or three paired doors, all inside the same sheltered lobby. Keep
// enough width between the frames to return the mullions on each side.
export function schoolDoors(sink,e,s,y,w,h,seed) {
  const n=w>=5.7?3:2,step=w/n;
  for (let i=0;i<n;i++) pane(sink,e.F,s+step*(i-(n-1)/2),y,step-.075,h,OPEN.entrance,sash,(seed+i)&255,.21);
}

// The mapped bicycle-parking fixtures have priority. A second bank of
// hoops belongs only on a clear, paved apron beyond a school canopy.
export function schoolRack(sink,p,e,entry,tile) {
  if (!tile.padded || !tile.surfaceAt || entry.depth<2.8 || !tile.vectors) return;
  const space=spaceOf(tile),metal=[FINISH.metal,0],ink=rgb('#485965');
  for (const sign of [1,-1]) {
    const s=entry.s+sign*(entry.hw+3),d=1.56;
    if (s<1.6 || s>e.len-1.6) continue;
    const [x,z]=e.at(s,d),g=tile.height(x,z);
    if (tile.vectors.landmarks?.some(t=>t.kind==='bicycle_parking' && t.point && Math.hypot(t.point[0]-x,t.point[1]-z)<20)) return;
    if ([-1.36,0,1.36].some(k=>[-.5,.5].some(o=>{
      const q=e.at(s+k,d+o);
      return tile.surfaceAt(...q)!=='hard' || Math.abs(tile.height(...q)-g)>.09;
    }))) continue;
    const shape={x,z,ux:e.rx,uz:e.rz,hu:1.42,hv:.5};
    if (!space.known(x,z) || space.blocker('stand',shape,{road:1,y1:.9})) continue;
    space.claim('stand',shape,{id:'b:'+p.id,owner:'b:'+p.id,y1:.9});
    const T=sink.buf('bldgTrim');
    for (const k of [-1.2,-.4,.4,1.2]) {
      for (const o of [-.36,.36]) box(T,e.F,s+k-.025,s+k+.025,g-.1,g+.78,d+o-.025,d+o+.025,ink,metal,'du');
      box(T,e.F,s+k-.025,s+k+.025,g+.78,g+.835,d-.385,d+.385,ink,metal,'d');
    }
    return true;
  }
}
