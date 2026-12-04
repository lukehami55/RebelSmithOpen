// Read: fields that show by their goals. Practice turf is often unmapped and unpainted, but a goal is a pale box seven metres long
// standing alone on mown grass, and two that face one another have a game between them. A lone pale thing is never a field.
import {overlaps} from '../../data/geography.js';
import {evidenceOf} from '../../world/feature-evidence.js';
import {areaOf,boxesOverlap,insideShape,lineDistance,makeFrame} from './geometry.js';
import {components,patch} from './evidence.js';
import {makeField,yardLines} from './read-field.js';
import {oncePerPicture} from '../ground/pixels.js';

const CELL=64,STEP=.6,EDGE=8;
const GROUND=/^(park|recreation_ground|village_green|school|college|university|schoolyard|stadium|sports_centre)$/;

/** Where a ball could roll: grounds people play on, clear of what the map knows. */
export function playGround(tile) {
  const v=tile.vectors,grounds=(v.grounds ?? []).filter(p=>GROUND.test(p.kind) && areaOf(p)>6000);
  if (!grounds.length) return null;
  const solid=[...(v.built ?? v.nearBuildings),...v.parking,...v.water,...v.playgrounds,...v.pitches.filter(p=>p.kind!=='track'),...v.pools,...v.woods],ways=[...v.roads,...v.paths].filter(w=>!w.bridge);
  const hit=(list,x,z)=>list.some(p=>x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3] && insideShape(x,z,{outer:p.outer,holes:p.holes ?? []}));
  const near=(x,z,m)=>ways.some(w=>x>w.box[0]-m && x<w.box[2]+m && z>w.box[1]-m && z<w.box[3]+m && lineDistance(x,z,w.points)<m);
  return {grounds,in:(x,z)=>hit(grounds,x,z),clear:(x,z,m=2.5)=>hit(grounds,x,z) && !hit(solid,x,z) && !near(x,z,m)};
}
const grassy=(tile,x,z,c=[0,0,0])=>{
  const v=tile.imagery.ndvi(x,z);
  return v!=null && (v>.12 || v>-.12 && Boolean(tile.imagery.color(x,z,c)) && (c[1]-c[2])/Math.max(40,c[0],c[1])>.1);
};

function boxMean(v,cols,rows,R) {
  const sum=new Float64Array((cols+1)*(rows+1)),out=new Float32Array(cols*rows);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) sum[(j+1)*(cols+1)+i+1]=sum[j*(cols+1)+i+1]+sum[(j+1)*(cols+1)+i]-sum[j*(cols+1)+i]+(Number.isNaN(v[j*cols+i])?0:v[j*cols+i]);
  for (let j=R;j<rows-R;j++) for (let i=R;i<cols-R;i++) out[j*cols+i]=(sum[(j+R+1)*(cols+1)+i+R+1]-sum[(j-R)*(cols+1)+i+R+1]-sum[(j+R+1)*(cols+1)+i-R]+sum[(j-R)*(cols+1)+i-R])/((2*R+1)**2);
  return out;
}
/** Mown turf is even; crowns, meadow and brush are all texture and shade. */
export function mown(tile,f,hu,hv,use=()=>true,rough0=.075) {
  const p=patch(tile,f,hu,hv,1.2);
  if (!p) return false;
  const list=[];
  let rough=0,count=0;
  for (let o=0;o<p.n;o++) {
    const u=p.u(o%p.cols),v=p.v(Math.floor(o/p.cols));
    if (!use(u,v)) continue;
    list.push(p.lum[o]);
    if (o%p.cols>1 && use(p.u(o%p.cols-2),v)) {rough+=Math.abs(p.lum[o]-p.lum[o-2]);count++;}
  }
  list.sort((a,b)=>a-b);
  const mid=list[list.length>>1];
  // Woods are far darker than the open ground round them.
  const usual=evidenceOf(tile).tone(f.x,f.z)?.turfLight ?? 0;
  return mid>usual*.74 && rough/Math.max(1,count)<mid*rough0 && list[Math.floor(list.length*.04)]>mid*.66;
}
/** Pale boxes of the size of goals in one world cell, whatever lies round them: components of the picture. */
function boxesIn(tile,ci,cj) {
  const f=makeFrame((ci+.5)*CELL,(cj+.5)*CELL,1,0),p=patch(tile,f,CELL/2+EDGE,CELL/2+EDGE,STEP);
  if (!p) return [];
  const {cols,rows,lum,rgb,n}=p,R=8,mask=new Uint8Array(n),grey=new Float32Array(n);
  for (let o=0;o<n;o++) {const r=rgb[o*3],g=rgb[o*3+1],b=rgb[o*3+2];grey[o]=Math.min(r,b)/Math.max(40,r,g,b);}
  const light=boxMean(lum,cols,rows,R),usual=boxMean(grey,cols,rows,R);
  // Netting is a veil: the turf shows through it, only paler and less green.
  for (let j=R;j<rows-R;j++) for (let i=R;i<cols-R;i++) {
    const o=j*cols+i;
    if (rgb[o*3+2]>=rgb[o*3]-7 && lum[o]>light[o]+5 && grey[o]>usual[o]+.034 && grey[o]>.7 && lum[o]>70) mask[o]=1;
  }
  const out=[];
  // Frames are thin: pixels one apart belong together.
  const wide=mask.slice();
  for (let j=1;j<rows-1;j++) for (let i=1;i<cols-1;i++) {const o=j*cols+i;if (!mask[o] && (mask[o-1] && mask[o+1] || mask[o-cols] && mask[o+cols])) wide[o]=1;}
  for (const c of components(wide,cols,rows,STEP,{min:6,origin:[-p.hu,-p.hv]})) {
    if (c.long<5.2 || c.long>9.9 || c.short<1.4 || c.short>4.6 || c.long<c.short*1.5 || c.fill<.33 || c.area<9) continue;
    const [x,z]=f.at(c.u,c.v);
    if (Math.floor(x/CELL)!==ci || Math.floor(z/CELL)!==cj) continue;
    // A path, a drain or a line of chalk runs on past its ends.
    const on=d=>{const q=[c.u+c.ux*d,c.v+c.uz*d],k=p.cell(...q);return k>=0 && wide[k]?1:0;};
    if (c.short<2.4) if ([1.4,2.2,3,3.8].filter(d=>on(c.long/2+d)).length>2 || [1.4,2.2,3,3.8].filter(d=>on(-c.long/2-d)).length>2) continue;
    out.push({x,z,ux:c.ux,uz:c.uz,long:c.long,short:c.short});
  }
  return out;
}
/** Pale boxes alone on grass whose middle lies in one world cell: [{x,z,ux,uz (long side),long}]. */
export function goalsIn(tile,ci,cj,ground) {
  const cx=(ci+.5)*CELL,cz=(cj+.5)*CELL,reach=CELL/2+EDGE+1,out=[];
  let some=0;
  for (const [a,b] of [[-20,-20],[20,-20],[-20,20],[20,20],[0,0]]) if (ground.in(cx+a,cz+b)) some++;
  if (!some) return [];
  for (const c of oncePerPicture(tile.imagery,`goals ${ci},${cj}`,[cx-reach,cz-reach,cx+reach,cz+reach],()=>boxesIn(tile,ci,cj))) {
    const {x,z}=c;
    if (!ground.clear(x,z,3.5)) continue;
    // Alone: turf all round.
    let turf=0,all=0;
    for (let k=0;k<28;k++) for (const d of [2.6,4.4]) {
      const a=k/28*Math.PI*2,q=makeFrame(x,z,c.ux,c.uz).at(Math.cos(a)*(c.long/2+d),Math.sin(a)*(c.short/2+d));
      all++;if (grassy(tile,...q)) turf++;
    }
    if (turf>all*.86 && mown(tile,makeFrame(x,z,c.ux,c.uz),c.long/2+5.5,c.short/2+5.5,(u,v)=>Math.abs(u)>c.long/2+2 || Math.abs(v)>c.short/2+2,.12)) out.push({x,z,ux:c.ux,uz:c.uz,long:c.long,short:c.short});
  }
  return out;
}

/** Pairs that face one another across turf: [{a,b,gap,miss}], truest first. Each goal serves one field. */
export function facingPairs(goals) {
  const all=[];
  for (let i=0;i<goals.length;i++) for (let k=i+1;k<goals.length;k++) {
    const a=goals[i],b=goals[k],dx=b.x-a.x,dz=b.z-a.z,gap=Math.hypot(dx,dz);
    if (gap<26 || gap>122 || Math.abs(a.long-b.long)>3.2) continue;
    const ux=dx/gap,uz=dz/gap,ma=Math.abs(a.ux*ux+a.uz*uz),mb=Math.abs(b.ux*ux+b.uz*uz);
    // Their mouths are square to the line between them. A smaller goal has a shorter game.
    if (ma>.34 || mb>.34 || ma+mb>.5 || a.long<5.2 && gap>70) continue;
    all.push({a,b,gap,ux,uz,miss:ma+mb+Math.abs(a.long-b.long)*.08});
  }
  const used=new Set(),out=[];
  for (const p of all.sort((p,q)=>p.miss-q.miss || p.a.x-q.a.x)) if (!used.has(p.a) && !used.has(p.b)) {used.add(p.a);used.add(p.b);out.push(p);}
  return out;
}

/** Grows a rectangle of open turf about a frame: half sizes out to [hu,hv]. */
function roomy(tile,ground,f,hu,hv) {
  const ok=(u,v)=>{const q=f.at(u,v);return ground.clear(...q,1.5) && grassy(tile,...q);},side=(u0,v0,u1,v1)=>{let n=0,all=0;for (let t=0;t<=1.001;t+=1/Math.max(6,Math.round(Math.hypot(u1-u0,v1-v0)/3))) {all++;if (ok(u0+(u1-u0)*t,v0+(v1-v0)*t)) n++;}return n>=all*.9;};
  const b=[-8,-8,8,8],grow=[true,true,true,true],most=[-hu,-hv,hu,hv];
  for (let step=0;step<70 && grow.some(Boolean);step++) for (let k=0;k<4;k++) {
    if (!grow[k]) continue;
    const next=b.slice();
    next[k]+=k<2?-2:2;
    const line=k===0?[next[0],b[1],next[0],b[3]]:k===1?[b[0],next[1],b[2],next[1]]:k===2?[next[2],b[1],next[2],b[3]]:[b[0],next[3],b[2],next[3]];
    if (Math.abs(next[k])>Math.abs(most[k]) || !side(...line)) grow[k]=false;else b[k]=next[k];
  }
  return f.shift((b[0]+b[2])/2,(b[1]+b[3])/2,(b[2]-b[0])/2,(b[3]-b[1])/2);
}

/** Goals that stand round a tile and the pairs among them that could be a field touching it. */
export function goalPairs(tile) {
  const ground=tile.imagery && playGround(tile);
  if (!ground) return [];
  const [w,n,e,s]=tile.bounds.map((v,i)=>i<2?v-140:v+140),goals=[];
  for (let j=Math.floor(n/CELL);j*CELL<s;j++) for (let i=Math.floor(w/CELL);i*CELL<e;i++) if (ground.grounds.some(p=>overlaps(p.box,[i*CELL,j*CELL,(i+1)*CELL,(j+1)*CELL]))) goals.push(...goalsIn(tile,i,j,ground));
  return Object.assign(goals.length>1?facingPairs(goals):[],{goals,ground});
}

/** Fields told by goals, none over another or over `known` frames. */
export function findByGoals(tile,pairs,known=[]) {
  const {goals,ground}=pairs,out=[];
  const take=(g,strength,why)=>{
    // Drains, wear and stripes are allowed a field; a wood is twice as rough.
    if (!mown(tile,g,g.hu,g.hv,undefined,.13)) return;
    if (known.some(k=>boxesOverlap(k,g,-4)) || out.some(o=>boxesOverlap(o.frame,g,-2))) return;
    // Goals at both ends of a field striped every five yards stand on a gridiron used for soccer too.
    const gridiron=g.hu*2>80 && g.hu*2<130 && yardLines(tile,g);
    out.push(makeField(tile,{id:`goals ${Math.round(g.x)},${Math.round(g.z)}`,outer:g.rect(-g.hu-2,-g.hv-2,g.hu+2,g.hv+2),surface:''},gridiron?'football':'soccer',gridiron?g.shift(0,0,54.86,24.38):g,false,{found:true,strength,why,goals:goals.length,second:gridiron?'soccer':undefined}));
  };
  for (const p of pairs) {
    const f=makeFrame((p.a.x+p.b.x)/2,(p.a.z+p.b.z)/2,p.ux,p.uz),room=roomy(tile,ground,f,p.gap/2+4,p.gap*.36);
    if (room.hu*2<p.gap*.86 || room.hv<p.gap*.2) continue;
    // Several goals about one broad lawn: they stand where practice left them, and the field is the lawn.
    const kin=goals.filter(q=>Math.hypot(q.x-f.x,q.z-f.z)<75 && Math.abs(q.long-(p.a.long+p.b.long)/2)<2.6),c=[kin.reduce((t,q)=>t+q.x,0)/kin.length,kin.reduce((t,q)=>t+q.z,0)/kin.length];
    if (kin.length>2) {
      let wide=roomy(tile,ground,makeFrame(c[0],c[1],p.ux,p.uz),62,62);
      if (wide.hv>wide.hu) wide=wide.turn(1);
      if (wide.hu>42 && wide.hv>26) {take(wide.shift(0,0,Math.min(53,wide.hu-3),Math.min(34,wide.hv-3,(wide.hu-3)*.7)),3,'lawn');continue;}
    }
    take(f.shift(0,0,p.gap/2,Math.min(room.hv,p.gap*.33)),2,'pair');
  }
  return out;
}
