// Read: fields nobody mapped. Open grass of parks and schools is searched for painted rectangles whatever way they run.
// The search is a lattice fixed in the world and every answer depends only on the picture round its own lattice point, so
// the tiles that share a field agree about it.
import {contains} from '../../data/geography.js';
import {areaOf,boxIndex,boxesOverlap,insideShape,makeFrame} from './geometry.js';
import {patch,ridge} from './evidence.js';
import {layoutEvidence,paintedRectangles} from './field-lines.js';
import {lightness} from './palette.js';
import {makeField,soccerFormat} from './read-field.js';
import {oncePerPicture,pixelReader} from '../ground/pixels.js';

const STEP=32,REACH=66,ANGLES=90,LOOK=44,FINE=.64;
const GRASS=/^(park|recreation_ground|village_green|school|college|university|schoolyard|stadium|sports_centre)$/;

/** True where a field could lie: grounds people play on, clear of everything mapped. */
function openGround(tile) {
  const v=tile.vectors,grounds=(v.grounds ?? []).filter(p=>GRASS.test(p.kind) && areaOf(p)>3500),solid=[...v.nearBuildings,...v.parking,...v.water,...v.playgrounds,...v.pitches,...v.pools,...v.woods];
  if (!grounds.length) return null;
  const hit=(list,x,z)=>list.some(p=>x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3] && insideShape(x,z,p)),solidNear=boxIndex(solid);
  // Only shapes whose box holds the point can hold it: the same answer from those near it.
  return (x,z)=>hit(grounds,x,z) && !hit(solidNear(x,z),x,z);
}

/** Thin bright marks on grass, read once per world-fixed cell: windows overlap many times. */
function brightMarks(tile) {
  const n=Math.round(STEP/FINE),c=[0,0,0],px=pixelReader(tile.imagery),cells=new Map();
  const read=(ci,cj)=>{
    const o=3,side=n+2*o,lum=new Float32Array(side*side),out=[];
    for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
      if (!px.colour(ci*STEP+(i-o+.5)*FINE,cj*STEP+(j-o+.5)*FINE)) {lum[j*side+i]=NaN;continue;}
      c[0]=px.r;c[1]=px.g;c[2]=px.b;
      lum[j*side+i]=lightness(c);
    }
    let rough=0,sum=0;
    for (let j=o;j<n+o;j++) for (let i=o;i<n+o;i+=3) {const k=j*side+i;rough+=Math.abs(lum[k]-lum[k+2]);sum+=lum[k];}
    // Crowns and meadow are all texture: marks there mean nothing.
    out.mown=rough<sum*.075;
    if (out.mown) for (let j=o;j<n+o;j++) for (let i=o;i<n+o;i++) {
      const k=j*side+i,m=lum[k],h=m-(lum[k-2]+lum[k+2])/2,v=m-(lum[k-2*side]+lum[k+2*side])/2,d=m-(lum[k-2*side-2]+lum[k+2*side+2])/2,e=m-(lum[k-2*side+2]+lum[k+2*side-2])/2,r=Math.max(h,v,d,e);
      if (r>2.2) out.push(ci*STEP+(i-o+.5)*FINE,cj*STEP+(j-o+.5)*FINE,Math.min(7,r));
    }
    return out;
  };
  return (ci,cj)=>{
    const key=`${ci},${cj}`;
    if (!cells.has(key)) cells.set(key,oncePerPicture(tile.imagery,`marks ${key}`,[ci*STEP-3,cj*STEP-3,ci*STEP+STEP+3,cj*STEP+STEP+3],()=>read(ci,cj)));
    return cells.get(key);
  };
}

/** Directions in which thin lines run: [{angle, score}], strongest first. marks: [x,z,strength, ...] about (0,0). */
export function lineDirections(marks,reach) {
  const count=marks.length/3;
  if (count<60) return [];
  const half=Math.ceil(reach*1.5),n=half*2,table=new Float32Array(n),energy=new Float32Array(ANGLES);
  for (let a=0;a<ANGLES;a++) {
    const t=a/ANGLES*Math.PI,c=Math.cos(t),s=Math.sin(t),peaks=[];
    table.fill(0);
    // Distance of each mark from the line through the middle that runs along angle t.
    for (let k=0;k<marks.length;k+=3) table[(marks[k+1]*c-marks[k]*s+half)|0]+=marks[k+2];
    for (let q=2;q<n-2;q++) {const over=table[q]-(table[q-2]+table[q+2])*.5;if (over>0 && table[q]>=table[q-1] && table[q]>=table[q+1]) peaks.push(over);}
    peaks.sort((x,y)=>y-x);
    energy[a]=(peaks[0] ?? 0)+(peaks[1] ?? 0);
  }
  // A field shows lines both ways.
  const both=Float32Array.from({length:ANGLES/2},(_,a)=>Math.min(energy[a],energy[a+ANGLES/2])*2+energy[a]+energy[a+ANGLES/2]);
  const mean=both.reduce((x,y)=>x+y,0)/both.length,out=[];
  for (let a=0;a<both.length;a++) if (both[a]>=both[(a+1)%both.length] && both[a]>=both[(a+both.length-1)%both.length]) out.push({angle:a/ANGLES*Math.PI,score:both[a]/(mean+1)});
  return out.sort((x,y)=>y.score-x.score).slice(0,1);
}

/** -> fields [{...makeField, found:true}] */
export function findFields(tile,reach=REACH) {
  const open=tile.imagery && openGround(tile);
  if (!open) return [];
  const [w,n,e,s]=tile.bounds.map((v,i)=>i<2?v-reach:v+reach),out=[],marksAt=brightMarks(tile);
  const probes=[[0,0],[14,0],[-14,0],[0,14],[0,-14],[20,20],[-20,20],[20,-20],[-20,-20],[27,0],[-27,0],[0,27],[0,-27]];
  for (let j=Math.ceil(n/STEP);j*STEP<s;j++) for (let i=Math.ceil(w/STEP);i*STEP<e;i++) {
    const x=i*STEP,z=j*STEP;
    let grass=0;
    for (const [a,b] of probes) if (open(x+a,z+b) && grassy(tile,x+a,z+b)) grass++;
    if (grass<9) continue;
    if (![[-1,-1],[0,-1],[-1,0],[0,0]].every(([a,b])=>marksAt(i+a,j+b).mown)) continue;
    const ways=oncePerPicture(tile.imagery,`ways ${i},${j}`,[x-68,z-68,x+68,z+68],()=>{
      const marks=[];
      for (let b=-2;b<2;b++) for (let a=-2;a<2;a++) {
        const list=marksAt(i+a,j+b);
        for (let k=0;k<list.length;k+=3) if (Math.abs(list[k]-x)<LOOK && Math.abs(list[k+1]-z)<LOOK) marks.push(list[k]-x,list[k+1]-z,list[k+2]);
      }
      return lineDirections(marks,LOOK);
    });
    for (const {angle,score} of ways) {
      if (score<1.9) continue;
      const f=makeFrame(x,z,Math.cos(angle),Math.sin(angle),REACH,REACH);
      const good=[];
      // Full fields first; where none stands out, a patchwork of small ones.
      for (const small of [false,true]) if (!good.length) for (const q of paintedRectangles(tile,small?f.shift(0,0,34,34):f,{pad:0,across:true,floor:2,overlapping:true,...(small?{least:[21,15],largest:39,bar:7,size:900,keep:9,most:14}:{least:[34,20],bar:6,size:7000,keep:7,most:9})})) {
        const c=f.at((q.u0+q.u1)/2,(q.v0+q.v1)/2);
        // The lattice cell that holds the middle of a field speaks for it.
        if (!contains([x-STEP/2,z-STEP/2,x+STEP/2,z+STEP/2],...c)) continue;
        let g=makeFrame(c[0],c[1],f.ux,f.uz,(q.u1-q.u0)/2,(q.v1-q.v0)/2);
        if (g.hv>g.hu) g=g.turn(1);
        const score=confirm(tile,g,open);
        if (score) good.push({g,c,score});
      }
      good.sort((a,b)=>b.score-a.score);
      for (const {g,c,score:strength} of good.filter((q,k)=>!good.slice(0,k).some(o=>boxesOverlap(q.g,o.g,-3)))) {
        out.push(makeField(tile,{id:`seen ${Math.round(c[0])},${Math.round(c[1])}`,outer:g.rect(-g.hu-2,-g.hv-2,g.hu+2,g.hv+2),surface:''},'soccer',g,true,{found:true,strength}));
      }
    }
  }
  return out.filter((f,i)=>!out.some((g,k)=>(g.strength>f.strength || g.strength===f.strength && k<i) && boxesOverlap(f.frame,g.frame,-3)));
}

/** Parched lawn reflects little infrared but stays yellow-green; pavement is grey. */
function grassy(tile,x,z,c=[0,0,0]) {
  const v=tile.imagery.ndvi(x,z);
  return v!=null && (v>.12 || v>-.12 && Boolean(tile.imagery.color(x,z,c)) && (c[1]-c[2])/Math.max(40,c[0],c[1])>.1);
}

/** Grass throughout, no pavement or crowns, and a layout that matches: half-way line or centre circle. */
function confirm(tile,f,open) {
  const p=patch(tile,f,f.hu,f.hv,2);
  if (!p) return null;
  let grass=0,inside=0,rough=0;
  const {n,cols,lum}=p,needGrass=n*.92,needInside=n*.93,{x:fx,z:fz,ux,uz,hu,hv}=f;
  for (let o=0;o<n;o++) {
    const i=o%cols;
    if (i) rough+=Math.abs(lum[o]-lum[o-1]);
    // (f.at(p.u(i),p.v(j)), without a pair a cell)
    const u=-hu+(i+.5)*2,v=-hv+(Math.floor(o/cols)+.5)*2,x=fx+ux*u-uz*v,z=fz+uz*u+ux*v;
    if (grassy(tile,x,z)) grass++;
    if (open(x,z)) inside++;
    // Too few cells left to reach either share: turned down whatever the rest hold.
    if (grass+n-1-o<needGrass || inside+n-1-o<needInside) return null;
  }
  // Crowns and shade are far darker than the rest; a mown field is even.
  const ls=[...lum].sort((a,b)=>a-b),q=k=>ls[Math.floor((ls.length-1)*k)];
  if (rough/n>q(.5)*.085 || grass<needGrass || inside<needInside || q(.04)<q(.5)*.62) return null;
  const e=layoutEvidence(tile,f,soccerFormat(f.hu*2).circle);
  // The smaller the outline, the plainer it has to be.
  const small=f.hu<27;
  if (e.weak<(small?3.2:2) || e.border<(small?6:2.8) || small && e.mid<3) return null;
  // A painted side is unbroken, with turf hard against both edges of it. Kerbs, paths and fence lines are not.
  for (const [a,b] of [[[-1,-1],[1,-1]],[[-1,1],[1,1]],[[-1,-1],[-1,1]],[[1,-1],[1,1]]]) {
    let line=0,turf=0,total=0;
    for (let k=1;k<20;k++) {
      const t=k/20,u=(a[0]+(b[0]-a[0])*t)*f.hu,v=(a[1]+(b[1]-a[1])*t)*f.hv,along=a[0]!==b[0],at=d=>along?f.at(u,v+d):f.at(u+d,v);
      total++;
      if (ridge(tile,along?f.at(u-1.2,v):f.at(u,v-1.2),along?f.at(u+1.2,v):f.at(u,v+1.2),{})>1) line++;
      if (grassy(tile,...at(1.7)) && grassy(tile,...at(-1.7)) && open(...at(1.7)) && open(...at(-1.7))) turf++;
    }
    if (line<total*(small?.68:.5) || turf<total*(small?.92:.8)) return null;
  }
  return e.mid>1.6 || e.circle>1.8?Math.min(6,Math.max(0,e.mid))+Math.min(5,e.circle)*1.5+Math.min(8,e.border)*.5+Math.sqrt(f.hu*f.hv)*.05:null;
}
