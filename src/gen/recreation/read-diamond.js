// Read: where home plate is, how big the infield is and whether it is skinned.
import {centroid,grow,insideRing,insideShape,rectFrame} from './geometry.js';
import {ridge} from './evidence.js';
import {decide} from '../../world/feature-evidence.js';
import {FOOT_BASES,rubberOf} from './plan-diamond.js';
import {bare,baseOf,fitInfield,soilCells} from './fit-diamond.js';
import {outfieldArc,outfieldLine} from './outfield.js';
import {oncePerPicture} from '../ground/pixels.js';

const unit=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;return [(b[0]-a[0])/l,(b[1]-a[1])/l,l];};

/** Drop vertices that hardly bend, so long foul lines are single edges. */
function simplify(ring,tolerance=.09) {
  let out=ring.slice();
  for (let pass=0;pass<4;pass++) {
    const next=out.filter((p,i)=>{
      const a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length],u=unit(a,p),v=unit(p,b);
      return Math.abs(u[0]*v[1]-u[1]*v[0])>tolerance || u[0]*v[0]+u[1]*v[1]<0;
    });
    if (next.length<3 || next.length===out.length) break;
    out=next;
  }
  return out;
}

/** Square corners between two long edges: {x,z, bx,bz (bisector into the field), square, reach}. */
export function homeCorners(outer) {
  const ring=simplify(outer),n=ring.length,out=[];
  const centre=ring.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);
  for (let i=0;i<n;i++) for (let gap=0;gap<=2;gap++) {
    const tail=(i+gap)%n,before=ring[(i+n-1)%n],after=ring[(tail+1)%n],p=ring[i],q=ring[tail];
    let chamfer=0;
    for (let k=0;k<gap;k++) chamfer+=unit(ring[(i+k)%n],ring[(i+k+1)%n])[2];
    if (gap && (chamfer>24 || n<gap+3)) continue;
    const u=unit(p,before),v=unit(q,after);
    if (Math.min(u[2],v[2])<16) continue;
    const dot=u[0]*v[0]+u[1]*v[1];
    if (Math.abs(dot)>.3) continue;
    // Where the two edges, carried on, would meet.
    const cross=u[0]*v[1]-u[1]*v[0],t=((q[0]-p[0])*v[1]-(q[1]-p[1])*v[0])/cross,x=p[0]+u[0]*t,z=p[1]+u[1]*t;
    if (Math.hypot(x-p[0],z-p[1])>20) continue;
    let bx=u[0]+v[0],bz=u[1]+v[1];
    const l=Math.hypot(bx,bz);
    bx/=l;bz/=l;
    if (!insideRing(x+bx*18,z+bz*18,outer) && !insideRing(x+bx*30,z+bz*30,outer)) continue;
    out.push({x,z,bx,bz,square:1-Math.abs(dot),reach:Math.min(u[2],v[2]),far:Math.hypot(centre[0]-x,centre[1]-z)});
  }
  if (!out.length) {
    const f=rectFrame(outer);
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const [x,z]=f.at(a*f.hu,b*f.hv),dx=-(f.ux*a-f.uz*b)/Math.SQRT2,dz=-(f.uz*a+f.ux*b)/Math.SQRT2;
      out.push({x,z,bx:dx,bz:dz,square:.5,reach:f.hv*2,far:0});
    }
  }
  // The sharpest square corner, and the one farthest from the middle of the outfield arc.
  return out.sort((a,b)=>(b.square*30+b.reach*.3+b.far*.2)-(a.square*30+a.reach*.3+a.far*.2)).slice(0,2);
}

/** -> {home:[x,z], bx,bz, base, arc, foul, grass, score, sure} */
export function readDiamond(tile,pitch) {
  const {outer}=pitch,xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]),box=[Math.min(...xs)-150,Math.min(...zs)-150,Math.max(...xs)+150,Math.max(...zs)+150];
  // The same outline over the same picture is the same diamond, whichever tile looks.
  const read=tile.imagery?oncePerPicture(tile.imagery,`diamond ${pitch.id} ${pitch.sport} ${outer.length} ${outer[0]} ${outer[outer.length>>1]} ${outer.at(-1)}`,box,()=>diamondIn(tile,pitch)):diamondIn(tile,pitch);
  if (!read) return null;
  decide(tile,'diamond',pitch.id ?? 'x',[read.home[0].toFixed(2),read.home[1].toFixed(2),read.base,read.arc.toFixed(2),read.grass].join());
  return {...read};
}
function grassCorner({patch:p,off}) {
  let seen=0,green=0;
  for (let o=0;o<p.n;o++) {
    const u=p.u(o%p.cols)+off,v=Math.abs(p.v(Math.floor(o/p.cols)));
    if (u<6 || u>34 || v>Math.min(u-1,13) || !Number.isFinite(p.lum[o])) continue;
    seen++;
    if (p.ndvi[o]>.18) green++;
  }
  return seen>400 && green>seen*.91;
}
function diamondIn(tile,pitch) {
  const centre=centroid(pitch.outer),shared=tile.vectors?.grounds?.some(g=>/^(school|schoolyard|park|recreation_ground)$/.test(g.kind) && insideShape(...centre,g));
  const corners=homeCorners(pitch.outer),softball=/softball/.test(pitch.sport ?? '') && !/baseball/.test(pitch.sport),wide=grow({outer:pitch.outer,holes:[]},9);
  let best=null,green=0;
  if (tile.imagery) for (const corner of corners) {
    const field=soilCells(tile,wide,corner);
    if (!field) continue;
    if (shared && grassCorner(field)) {green++;continue;}
    // Big skinned infields do not exist on small fields.
    const fit=fitInfield(field.cells,{most:softball?22.5:corner.reach<64?24:32});
    if (!fit) continue;
    const total=fit.q+corner.square*.3+Math.min(.6,corner.reach*.007);
    if (!best || total>best.total) best={...fit,total,corner,field};
  }
  // A school can map a whole shared lawn as baseball. Without a disc
  // or base paths, keep its actual turf, including the worn patches.
  if (shared && green===corners.length) return null;
  // A turf centre can leave only a narrow ring of clay. Require warm
  // exposed soil somewhere near the bases before falling back to the
  // mapped dimensions. Grey paving is not an infield either.
  if (shared && best && best.q<=.85) {
    const {patch:p,off}=best.field;
    let clay=0;
    for (let k=0;k<p.n;k++) {
      const a=p.u(k%p.cols)+off,b=Math.abs(p.v(Math.floor(k/p.cols)));
      if (a>4 && a<46 && b<Math.min(a+3,22) && p.ndvi[k]<.19 && p.rgb[3*k]-p.rgb[3*k+1]>15) clay++;
    }
    if (clay<65) return null;
  }
  const corner=best?.corner ?? corners[0];
  if (!corner) return null;
  const sure=Boolean(best && best.q>.85);
  const reach=corner.reach,base=sure?best.grass?snapBase(best.grass):baseOf(best.arc):reach>82?27.43:reach>66?21.34:18.29;
  const guess={arc:base>26?28.96:base>20?21.3:18.3,disc:rubberOf(base),foul:1.6,grass:base>26?1:0,d:6,e:0,turn:0};
  const t=sure?best:guess,px=-corner.bz,pz=corner.bx,c=Math.cos(t.turn),q=Math.sin(t.turn),bx=corner.bx*c+px*q,bz=corner.bz*c+pz*q;
  const home=[corner.x+corner.bx*t.d+px*t.e,corner.z+corner.bz*t.d+pz*t.e];
  let tone=null;
  if (sure) {
    const {patch:p,off}=best.field;
    tone=p.tone((u,v)=>{const a=u+off-t.d,b=v-t.e,x=a*c+b*q,y=b*c-a*q;return x>4 && bare(x,y,t)===1;});
  }
  // Relative contrast alone can fit a mown stripe. Keep the worn
  // spots in the turf only where the bases themselves are exposed.
  if (shared && tone && (tone.ndvi>.21 || tone.rgb[1]>tone.rgb[0]+5)) {
    const worn=[];
    const half=base/Math.SQRT2;
    for (const [u,v] of [[0,0],[half,-half],[half,half],[2*half,0],[t.disc,0]]) {
      const x=home[0]+bx*u-bz*v,z=home[1]+bz*u+bx*v;
      let count=0;
      for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) if ((tile.imagery.ndvi(x+i,z+j) ?? 1)<.15) count++;
      if (count>=5) worn.push({x,z,ux:bx,uz:bz,ru:1.65,rv:1.7,strength:.52});
    }
    return worn.length>=3?{home,bx,bz,base,arc:t.arc,grass:true,worn}:null;
  }
  return {shared,home,bx,bz,base,arc:t.arc,disc:t.disc,foul:t.foul,grass:Boolean(t.grass),score:best?.q ?? 0,sure,tone,reach,outfield:readOutfield(tile,pitch,home,{bx,bz},Math.max(base*2.55,t.disc+t.arc+9)),
    lanes:[-1,1].map(s=>readLane(tile,home,bx,bz,s,base,shared))};
}

/** How far out from a foul line its fence runs: a thin line parallel to it between the plate and first or third base, or null. */
function readLane(tile,home,bx,bz,s,base,shared) {
  if (!tile.imagery) return null;
  const dx=(bx-bz*s)/Math.SQRT2,dz=(bz+bx*s)/Math.SQRT2,nx=-dz*s,nz=dx*s;
  let best=null;
  for (let d=3;d<=15;d+=.5) {
    const a=[home[0]+dx*base*.35+nx*d,home[1]+dz*base*.35+nz*d],b=[home[0]+dx*(base+2)+nx*d,home[1]+dz*(base+2)+nz*d];
    const v=Math.abs(ridge(tile,a,b,{side:.8,step:.6}));
    if (v<=2.6 || best && v<=best.v) continue;
    // A path crossing the foul side can give one strong response.
    // A line of mesh should keep the same sign all along the lane.
    if (shared) {
      const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      const thirds=[0,1,2].map(k=>ridge(tile,at(k/3),at((k+1)/3),{side:.8,step:.6}));
      if (!thirds.every(q=>q>1.6) && !thirds.every(q=>q< -1.6)) continue;
    }
    best={d,v};
  }
  return best && best.v>2.6?best.d:null;
}
const snapBase=side=>FOOT_BASES.reduce((a,b)=>Math.abs(b-side)<Math.abs(a-side)?b:a);

/** A fence shows as one thin line at a steady distance: along the mapped edge, or on an arc about home. */
function readOutfield(tile,pitch,home,{bx,bz},nearest) {
  if (!tile.imagery) return null;
  const base=Math.atan2(bz,bx),span=Math.PI/4-.06;
  const edge=angle=>{
    let far=0;
    for (let r=24;r<140;r+=1) {if (!insideRing(home[0]+Math.cos(angle)*r,home[1]+Math.sin(angle)*r,pitch.outer)) break;far=r;}
    return far;
  };
  const response=radius=>{
    const n=18;
    let sum=0,hits=0,count=0;
    for (let k=0;k<n;k++) {
      const a0=base-span+2*span*k/n,a1=base-span+2*span*(k+1)/n,r0=radius(a0),r1=radius(a1);
      if (!r0 || !r1) continue;
      const v=ridge(tile,[home[0]+Math.cos(a0)*r0,home[1]+Math.sin(a0)*r0],[home[0]+Math.cos(a1)*r1,home[1]+Math.sin(a1)*r1],{side:1.4});
      sum+=v;hits+=Math.abs(v)>1.6?Math.sign(v):0;count++;
    }
    return count>n*.6?{mean:sum/count,steady:Math.abs(hits)/count}:null;
  };
  let best=null;
  const consider=(kind,value,radius)=>{
    const r=response(radius);
    if (!r) return;
    const strength=Math.abs(r.mean)*r.steady;
    if (!best || strength>best.strength) best={kind,value,strength,mean:r.mean,steady:r.steady};
  };
  // The infield's own edge is also a line at a steady distance: fences start well beyond it.
  const mid=edge(base);
  if (mid>nearest) for (let d=-4;d<=3;d+=1) consider('edge',d,a=>{const r=edge(a);return r>nearest*.8?r+d:0;});
  for (let r=Math.max(45,Math.ceil(nearest));r<Math.min(128,mid+4);r+=1) consider('arc',r,()=>r);
  if (!best) return null;
  const line=best.kind==='arc'?outfieldArc(home,base,best.value):outfieldLine(home,base,pitch.outer,-best.value);
  const fence=best.strength>3 && best.steady>.6;
  return line && {...best,kind:line.kind,points:line.points,fence,track:fence?trackWidth(tile.imagery,home,line.points):0};
}

// A warning track is a continuous strip of bare ground inside a fence,
// with live grass farther in. Reject the narrow shadow of the fence itself.
export function trackWidth(image,home,points) {
  const widths=[];
  for (let k=1;k<=15;k++) {
    const [x,z]=points[Math.round((points.length-1)*k/16)];
    const dx=home[0]-x,dz=home[1]-z,length=Math.hypot(dx,dz);
    if (length<32) continue;
    const green=image.ndvi(x+dx*9/length,z+dz*9/length);
    if (green==null || green<.23) continue;
    let width=0;
    for (let d=1;d<=7;d++) {
      const a=x+dx*d/length,b=z+dz*d/length,v=image.ndvi(a,b),rgb=image.color(a,b);
      if (v==null || v>Math.min(.17,green-.14) || !rgb || rgb[0]<rgb[2]+10 || rgb[0]<rgb[1] || rgb[0]<82) break;
      width=d;
    }
    if (width>=3 && width<=6) widths.push(width);
  }
  return widths.length>=11?widths.sort((a,b)=>a-b)[widths.length>>1]+.5:0;
}
