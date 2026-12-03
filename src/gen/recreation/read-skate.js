import {areaOf,boundsOf,centroid,depthInside,insideShape,lineDistance} from './geometry.js';
import {lengthOf,pointAt} from '../../core/line.js';
import {shadowBowls} from './read-transition.js';
import {lightness,colourClass} from './palette.js';
import {median} from './evidence.js';

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function bowlOutline(x,z,ux,uz,width,length,form='kidney',n=32) {
  return Array.from({length:n},(_,i)=>{
    const a=i*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a);
    const r=form==='clover'?1+.15*Math.cos(3*a):form==='peanut'?1-.25*(1-c*c):form==='snake'?1-.19*Math.cos(4*a):1;
    const u=c*length*.5*r,v=s*width*.5*r+(form==='kidney' || form==='snake'?width*.16*Math.cos((form==='snake'?3:2)*a):0);
    return [x+ux*u-uz*v,z+uz*u+ux*v];
  });
}

// Find a continuous coping / wall transition. A single deep shadow on a slab cannot close the loop.
export function readBowls(tile,p) {
  if (!tile.imagery || areaOf(p)>16000) return [];
  const b=boundsOf(p.outer),step=Math.max(.65,Math.max(b[2]-b[0],b[3]-b[1])/145),nx=Math.ceil((b[2]-b[0])/step)+1,nz=Math.ceil((b[3]-b[1])/step)+1;
  const lum=new Float32Array(nx*nz).fill(NaN),hist=new Uint32Array(256),c=[],rings=[p.outer,...(p.holes ?? [])];
  let valid=0;
  for (let j=0;j<nz;j++) {
    const z=b[1]+j*step,cuts=[];
    for (const ring of rings) for (let k=0;k<ring.length;k++) {
      const a=ring[k],q=ring[(k+1)%ring.length];
      if ((a[1]>z)!==(q[1]>z)) cuts.push(a[0]+(q[0]-a[0])*(z-a[1])/(q[1]-a[1]));
    }
    cuts.sort((a,b)=>a-b);
    for (let k=1;k<cuts.length;k+=2) for (let i=Math.max(0,Math.ceil((cuts[k-1]-b[0])/step));i<nx && b[0]+i*step<cuts[k];i++) {
      const x=b[0]+i*step;
      if (!tile.imagery.color(x,z,c)) continue;
      const l=lightness(c);
      if (l>32 && (tile.imagery.ndvi(x,z) ?? 1)<.15) {lum[j*nx+i]=l;hist[Math.round(l)]++;valid++;}
    }
  }
  if (valid<40) return [];
  let level=0,nSeen=0;
  while (level<255 && (nSeen+=hist[level])<valid/2) level++;
  const at=(x,z)=>{const i=Math.round((x-b[0])/step),j=Math.round((z-b[1])/step);return i>=0 && i<nx && j>=0 && j<nz?lum[j*nx+i]:NaN;};
  const found=shadowBowls({lum,nx,nz,b,step,at,level},p,tile),n=20,dirs=Array.from({length:n},(_,i)=>[Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)]);
  const search=Math.max(3.2,Math.sqrt(areaOf(p))/18);
  const shadowFound=found.length>0;
  for (let z=b[1]+3;!shadowFound && z<b[3]-3;z+=search) for (let x=b[0]+3;x<b[2]-3;x+=search) {
    if (!Number.isFinite(at(x,z)) || depthInside(x,z,p)<3) continue;
    const hits=dirs.map(([dx,dz])=>{
      let best=null;
      for (let r=2.6;r<=13;r+=step) {
        const read=d=>at(x+dx*d,z+dz*d),mid=read(r),before=read(r-1.3),after=read(r+1.3);
        const edge=Math.max(Math.abs(mid-(before+after)/2),Math.abs(after-before)*.6);
        if (edge>13 && (!best || edge>best.score*1.3)) best={r,score:edge};
      }
      return best;
    });
    if (hits.filter(Boolean).length<n*.85) continue;
    const rr=hits.map((q,i)=>q?.r ?? hits[(i+1)%n]?.r ?? hits[(i+n-1)%n]?.r ?? 4);
    const coherent=rr.filter((r,i)=>Math.abs(r-(rr[(i+n-1)%n]+rr[(i+1)%n])/2)<1.65).length/n;
    if (coherent<.76 || Math.max(...rr)>Math.min(...rr)*3.5) continue;
    const outer=dirs.map(([dx,dz],i)=>{const r=(2*rr[i]+rr[(i+n-1)%n]+rr[(i+1)%n])/4;return [x+dx*r,z+dz*r];});
    if (outer.some(q=>depthInside(...q,p)<.35)) continue;
    const rim=tile.rawHeight?median(outer.map(q=>tile.rawHeight(...q))):0,fall=rim-(tile.rawHeight?.(x,z) ?? rim),radius=median(rr);
    const confidence=coherent*hits.filter(Boolean).length/n;
    found.push({outer,holes:[],x,z,depth:clamp(fall>.65?fall:radius*.27,.85,3.3),transition:clamp(radius*.45,1,3.6),coping:true,fill:'concrete',confidence,score:confidence*median(hits.filter(Boolean).map(q=>q.score))});
  }
  const bowls=[];
  for (const q of found.sort((a,b)=>b.score-a.score)) {
    const probes=q.outer.flatMap(p=>[p,[(p[0]+q.x)/2,(p[1]+q.z)/2]]);
    if (probes.filter(p=>(tile.imagery.ndvi(...p) ?? 1)>.15).length>probes.length*.15) continue;
    if (bowls.length<8 && !bowls.some(s=>s.outer.some(p=>depthInside(...p,q)>-.8) || q.outer.some(p=>depthInside(...p,s)>-.8))) bowls.push(q);
  }
  return bowls;
}

function measuredRollers(tile,points,width) {
  if (!tile.rawHeight) return null;
  const total=lengthOf(points),count=Math.min(360,Math.floor(total/.65));
  if (count<16) return null;
  const heights=Array.from({length:count},(_,i)=>{
    const p=pointAt(points,total*i/count);
    return median([-.21,0,.21].map(v=>tile.rawHeight(p.x-p.dz*v*width,p.z+p.dx*v*width)));
  });
  const crests=[];
  for (let i=3;i<count-3;i++) {
    const v=heights[i],rise=v-Math.max(heights[i-3],heights[i+3]);
    if (rise>.12 && rise<1.4 && heights[i-1]<=v && heights[i+1]<v) crests.push({i,rise});
  }
  const gaps=crests.slice(1).map((p,i)=>(p.i-crests[i].i)*total/count),pitch=median(gaps);
  if (gaps.length<3 || pitch<3 || pitch>8.5 || gaps.filter(g=>Math.abs(g-pitch)<pitch*.25).length<gaps.length*.75) return null;
  return {height:clamp(median(crests.map(q=>q.rise)),.19,1.15),pitch};
}
export function readPump(tile,p,tags) {
  if (!tags.some(s=>/^(pump_track|bmx|cycling|mtb)$/.test(s))) return null;
  const loops=(tile.vectors.paths ?? []).filter(w=>!w.bridge && ['cycleway','path','track'].includes(w.cls) && w.points.length>6 &&
    Math.hypot(w.points[0][0]-w.points.at(-1)[0],w.points[0][1]-w.points.at(-1)[1])<3 && w.points.every(q=>insideShape(...q,p)));
  const loop=loops.sort((a,b)=>b.points.length-a.points.length)[0];
  let points=loop?.points;
  if (!points && p.holes?.length===1) {
    const inner=p.holes[0],c=centroid(inner);
    points=inner.map(([x,z])=>{const d=Math.max(.01,Math.hypot(x-c[0],z-c[1])),gap=Math.min(2,lineDistance(x,z,[...p.outer,p.outer[0]])/2);return [x+(x-c[0])*gap/d,z+(z-c[1])*gap/d];});
  }
  if (!points) return null;
  const colours=points.map(q=>tile.imagery?.color(...q)).filter(Boolean),dirt=colours.length?colours.filter(c=>/tan|orange|brown|red/.test(colourClass(c))).length>colours.length*.45:/dirt|earth|ground/.test(loop?.surface ?? '');
  const line=[...points,points[0]].filter((q,i,a)=>!i || Math.hypot(q[0]-a[i-1][0],q[1]-a[i-1][1])>.1);
  const width=clamp(Number(loop?.width) || (loop?2.4:median(p.holes[0].map(q=>lineDistance(...q,[...p.outer,p.outer[0]])))),1.6,4.5);
  const relief=measuredRollers(tile,line,width) ?? {height:dirt?.55:.42,pitch:dirt?5.6:4.6};
  return {points:line,width,...relief,fill:dirt?'infield-brown':'asphalt',confidence:1};
}
