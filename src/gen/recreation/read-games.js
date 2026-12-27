// Small playground games. A four-square has six bright runs, at the
// same spacing on both axes. Parking bays and paths lack the middle cross.
import {apron,pavement} from './recess-apron.js';
import {patch} from './evidence.js';
import {boundsOf,makeFrame,rectFrame,areaOf,insideShape,wholeBoxInside,depthInside,lineDistance,boxesOverlap,join} from './geometry.js';

import {gamePaint} from './play-paint.js';
import {oncePerPicture} from '../ground/pixels.js';

const STEP=.5;
function uniform(p,k) {
  // A pale stroke over a uniform apron, not a collection of roof vents,
  // parked cars, furniture or a mixture of grass and shadow.
  let n=0,sum=0,ss=0;
  for (let y=-7;y<=7;y+=2) for (let x=-7;x<=7;x+=2) {
    const i=k+p.cols*y+x,l=p.lum[i];
    if (p.ndvi[i]>.16 || l<70 || Math.abs(p.rgb[i*3]-p.rgb[i*3+2])>35) continue;
    sum+=l;ss+=l*l;n++;
  }
  return n>=57 && ss*n-sum*sum<n*n*165;
}

export function squareMarks(tile,frame,p=patch(tile,frame,frame.hu,frame.hv,STEP),mapped=false) {
  if (!p) return [];
  const {cols,rows,lum,ndvi,n}=p,across=new Float32Array(n),along=new Float32Array(n);
  // Sum ridge contrast parallel to a stroke. Clipping keeps a single
  // glint or a roof edge from supplying a whole stripe.
  for (let j=2;j<rows-2;j++) for (let i=2,k=j*cols+i;i<cols-2;i++,k++) {
    const l=lum[k];
    if (l<70 || ndvi[k]>.17 || !Number.isFinite(l)) continue;
    across[k]=Math.max(-12,Math.min(24,l-.5*(lum[k-2*cols]+lum[k+2*cols])));
    along[k]=Math.max(-12,Math.min(24,l-.5*(lum[k-2]+lum[k+2])));
  }
  const hits=[];
  for (let j=8;j<rows-8;j++) for (let i=8,k=j*cols+i;i<cols-8;i++,k++) {
    // At a sharp intersection both comparisons on the centre pixel
    // land on the other stroke. Check its two arms as well.
    if (!(across[k]>0 && along[k]>0) && !(across[k-1]>3 && along[k+cols]>3)) continue;
    let a=0,b=0;
    for (let t=-3;t<=3;t++) {a+=across[k+t];b+=along[k+t*cols];}
    if (a<18 || b<18) continue;
    for (let d=4;d<=6;d++) {
      let l=0,r=0,u=0,v=0;
      for (let t=-d;t<=d;t++) {
        l+=along[k+t*cols-d];r+=along[k+t*cols+d];u+=across[k+t-d*cols];v+=across[k+t+d*cols];
      }
      const w=2*d+1,low=Math.min(l,r,u,v)/w,mean=(l+r+u+v)/(4*w),score=mean+low*.6+(a+b)/28;
      if (!(low>1 && mean>4 && score>7) || !(mapped && score>16) && !uniform(p,k)) continue;
      const [x,z]=frame.at(p.u(i),p.v(j));
      hits.push({kind:'squares',x,z,d:d*STEP,score,frame:makeFrame(x,z,frame.ux,frame.uz,d*STEP,d*STEP)});
    }
  }
  const distinct=[];
  for (const hit of hits.sort((a,b)=>b.score-a.score)) {
    if (!distinct.some(q=>Math.hypot(q.x-hit.x,q.z-hit.z)<q.d+hit.d)) distinct.push(hit);
  }
  return distinct;
}

// Two aligned outlines of the same size disambiguate faint games on
// otherwise unlabelled pavement.
function row(marks) {
  return marks.filter(q=>marks.some(t=>{
    if (q===t || t.d!==q.d) return false;
    const [a,b]=q.frame.local(t.x,t.z),far=Math.max(Math.abs(a),Math.abs(b));
    const near=Math.min(Math.abs(a),Math.abs(b));
    // A staggered grid often has a circle between diagonal neighbours.
    const diagonal=far-near<.9 && far<q.d*3.6 && q.score+t.score>20;
    return (near<1 || diagonal) && far>q.d*2 && far<13 && q.score+t.score>17;
  }));
}

export function recessPaint(tile,obs,p) {
  const {frame:f,shape,beds,accessZones}=obs;
  const taken=[...beds,...accessZones.map(a=>a.shape)].map(a=>rectFrame(a.outer));
  const free=b=>wholeBoxInside(b,shape,.5) && !taken.some(q=>boxesOverlap(q,b,.65));
  const games=obs.marks?.slice() ?? [];
  taken.push(...games.map(g=>g.frame));
  for (const mark of obs.marks?[]:squareMarks(tile,f,p,true)) {
    if (mark.score<13 || !free(mark.frame)) continue;
    games.push(mark);taken.push(mark.frame);
    if (games.length>=6) break;
  }
  // Search open parts of the yard for bright arcs and stripes. Hold a
  // single small fallback game for a mapped but badly faded school apron.
  let faded=null;
  const best=new Map(),rings=[];
  for (let u=-f.hu+3;u<f.hu-3;u+=2) for (let v=-f.hv+3;v<f.hv-3;v+=2) {
    const b=f.shift(u,v,2.5,2.5);
    if (!free(b)) continue;
    let bright=0,colour=0,seen=0,sum=0,edge=0;
    for (let j=-5;j<=5;j++) for (let i=-5;i<=5;i++) {
      const k=p.cell(u+.5*i,v+.5*j);
      if (k<0 || p.ndvi[k]>.16 || p.lum[k]<65) continue;
      const d=p.rgb[3*k]-p.rgb[3*k+2];
      seen++;sum+=p.lum[k];
      if (Math.abs(d)>48) colour++;
      const diff=p.lum[k]-(p.lum[k-2]+p.lum[k+2]+p.lum[k-2*p.cols]+p.lum[k+2*p.cols])*.25;
      if (diff>(obs.marks?6:11)) {bright++;if (Math.abs(Math.hypot(i,j)-4)<.7) edge++;}
    }
    if (seen<110 || sum/seen>223) continue;
    if (bright>=5 && bright<38 && !faded) faded={kind:'hopscotch',frame:b,wear:.55};
    if (bright<11) continue;
    const kind=colour>25?'map':edge>=9?'tetherball':edge>=6?'circle':'hopscotch';
    if (obs.marks && edge>=6 && bright<36) rings.push({kind,frame:b,score:edge+.12*bright});
    const score=kind==='map'?colour:kind==='hopscotch'?bright:edge;
    if (score>(best.get(kind)?.score ?? 0)) best.set(kind,{kind,frame:b,score});
  }
  // A painted school court often has a row of tetherball rings. Let
  // separate strong outlines survive, keeping only one per footprint.
  let left=6;
  for (const g of rings.sort((a,b)=>b.score-a.score)) {
    if (!free(g.frame)) continue;
    games.push(g);taken.push(g.frame);
    if (!--left) break;
  }
  for (const g of best.values()) {
    if (!free(g.frame)) continue;
    games.push(g);taken.push(g.frame);
  }
  const race=lanes(p,f,free,Boolean(obs.marks));
  if (race) games.push(race);
  if (games.length>=3 && best.size>=2) {
    // A long faded number line on open blacktop with smaller games.
    for (const g of games) {
      const space=g.frame.shift(0,g.frame.hv+2.1,5.7,1.1);
      if (free(space)) {games.push({kind:'numbers',frame:space,wear:.54});break;}
    }
  }
  if (!games.length && faded) games.push(faded);
  return games;
}

function clear(tile,school,q,blocked) {
  const v=tile.vectors,r=q.d+1.4;
  if (depthInside(q.x,q.z,school)<r) return false;
  const close=(p,d)=>p.box[0]<q.x+d && p.box[2]>q.x-d && p.box[1]<q.z+d && p.box[3]>q.z-d;
  if (blocked.some(p=>close(p,r) && depthInside(q.x,q.z,p)>-r)) return false;
  return !(v.roads ?? []).some(p=>!p.bridge && close(p,r+5) && lineDistance(q.x,q.z,p.points)<r+5);
}

export function findBlacktops(tile,grounds,pitches) {
  const v=tile.vectors,out=[];
  if (!tile.imagery) return out;
  const blocked=[...v.nearBuildings,...grounds,...pitches,...(v.water ?? []),...(v.parking ?? []),...(v.pools ?? [])];
  for (const s of v.grounds ?? []) {
    if (!/^(school|schoolyard)$/.test(s.kind)) continue;
    const [x,z,e,b]=s.box;
    if ((e-x)*(b-z)>80000 || e-x<18 || b-z<18 || x>tile.bounds[2]+20 || z>tile.bounds[3]+20 || e<tile.bounds[0]-20 || b<tile.bounds[1]-20) continue;
    // Use the school's axes, including when the painted area itself is
    // unmapped. The centre and orientation are independent of tile bounds.
    let building=null,size=180;
    for (const p of v.nearBuildings) {
      const [l,n,r,t]=p.box;
      if ((r-l)*(t-n)<=size || !insideShape((l+r)*.5,(n+t)*.5,s)) continue;
      const a=areaOf(p);
      if (a>size) {building=p;size=a;}
    }
    if (!building) continue;
    const {ux,uz}=rectFrame(building.outer),cx=(x+e)/2,cz=(z+b)/2;
    let hu=0,hv=0;
    for (const [a,d] of s.outer) {
      hu=Math.max(hu,Math.abs((a-cx)*ux+(d-cz)*uz));
      hv=Math.max(hv,Math.abs((d-cz)*ux-(a-cx)*uz));
    }
    // A campus may straddle several tiles. A full image patch rejects
    // even its visible half if more than ten percent lies off the flight.
    // Read overlapping windows on a fixed school-local grid instead.
    const root=makeFrame(cx,cz,ux,uz),marks=[];
    const {abs}=Math,[w,n,r,t]=tile.bounds;
    const span=40*(abs(ux)+abs(uz));
    for (let u=32-hu;u<hu+32;u+=64) for (let v=32-hv;v<hv+32;v+=64) {
      const f=root.shift(u,v,40,40),{x:a,z:d}=f;
      if (a+span<w-18 || d+span<n-18 || a-span>r+18 || d-span>t+18 ||
          a+span<x || d+span<z || a-span>e || d-span>b) continue;
      const box=[a-span,d-span,a+span,d+span];
      const part=oncePerPicture(tile.imagery,`games ${a},${d},${ux},${uz}`,box,()=>{
        // Skip grass and tree canopies before sampling at half metres.
        const rgb=[];
        let neutral=0;
        for (let j=-32;j<32;j+=4) for (let i=-32;i<32;i+=4) {
          const [x,z]=f.at(i,j);
          if (tile.imagery.color(x,z,rgb) && rgb[1]>70 && Math.abs(rgb[0]-rgb[2])<35 &&
              (tile.imagery.ndvi(x,z) ?? 0)<.17 && ++neutral>=4) return squareMarks(tile,f);
        }
        return [];
      });
      for (const q of part) {
        const [i,j]=f.local(q.x,q.z);
        if (i>=-32 && i<32 && j>=-32 && j<32) marks.push(q);
      }
    }
    const games=row(marks.filter(q=>clear(tile,s,q,blocked)));
    if (!games.length) continue;
    const patches=games.map(q=>{const r=q.d+1.5;return {outer:q.frame.rect(-r,-r,r,r),holes:[]};});
    let regions=apron(tile,s,games,blocked);
    const paint=games.slice();
    if (!regions.length) {
      const finish=pavement(tile,games[0].x,games[0].z,null);
      regions=join(patches).map(p=>({...p,kind:'playground',finish}));
    }
    for (const shape of regions) {
      if (areaOf(shape)<300) continue;
      const marks=games.filter(g=>insideShape(g.x,g.z,shape));
      if (!marks.length) continue;
      const a=marks[0].frame;
      const [x,z,e,b]=boundsOf(shape.outer);
      const [u,v]=a.local((x+e)/2,(z+b)/2);
      const frame=a.shift(Math.round(u),Math.round(v),53,53),look=patch(tile,frame,53,53,STEP);
      if (look) paint.push(...recessPaint(tile,{frame,shape,beds:[],accessZones:[],marks},look).slice(marks.length));
    }
    out.push({kind:'pad',id:'games '+s.id,regions,paint:gamePaint(paint,tile.origin),pieces:[],fences:[]});
  }
  return out;
}

// Parallel strokes a metre apart on a long clear strip. Require at least
// three long responses, so a lone path edge cannot become running lanes.
function lanes(p,f,free,marked) {
  let best=null;
  for (const turn of marked?[0,1]:[0]) {
    const along=turn?p.cols:1,across=turn?1:p.cols;
    const w=turn?6:14,h=turn?14:6;
    for (let j=h;j<p.rows-h;j+=turn?5:2) for (let i=w;i<p.cols-w;i+=turn?2:5) {
      const k=j*p.cols+i;
      let good=0,sum=0;
      for (let a=-4;a<=4;a+=2) {
        const o=k+a*across;
        let line=0;
        for (let t=-12;t<=12;t++) {
          const r=o+t*along;
          line+=Math.min(16,p.lum[r]-.5*(p.lum[r+across]+p.lum[r-across]));
        }
        if (line>(marked?28:52)) good++;
        sum+=line;
      }
      if (good<4 || sum<(marked?176:290) || sum<=(best?.score ?? 0)) continue;
      const frame=f.shift(p.u(i),p.v(j)).turn(turn).shift(0,0,6,2);
      if (free(frame)) best={frame,kind:'lanes',score:sum};
    }
  }
  return best;
}
