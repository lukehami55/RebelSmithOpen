// Read: where home plate is, how big the infield is and whether it is skinned.
import {grow,insideShape,insideRing,makeFrame,rectFrame} from './geometry.js';
import {patch,ridge} from './evidence.js';
import {FOOT_BASES,HOME_CIRCLE,infieldTemplate,rubberOf} from './plan-diamond.js';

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

/** Cells that look like bare soil rather than turf, as a standard score. */
function soilField(tile,outer,corner) {
  const f=makeFrame(corner.x+corner.bx*24,corner.z+corner.bz*24,corner.bx,corner.bz),p=patch(tile,f,38,44,1);
  if (!p) return null;
  const wide=grow({outer,holes:[]},9),use=new Uint8Array(p.n);
  let n=0,lm=0,vm=0;
  for (let o=0;o<p.n;o++) {
    const [x,z]=f.at(p.u(o%p.cols),p.v(Math.floor(o/p.cols)));
    if (!wide.some(w=>insideShape(x,z,w)) || Number.isNaN(p.lum[o])) continue;
    use[o]=1;n++;lm+=p.lum[o];vm+=p.ndvi[o];
  }
  if (n<600) return null;
  lm/=n;vm/=n;
  let ls=0,vs=0;
  for (let o=0;o<p.n;o++) if (use[o]) {ls+=(p.lum[o]-lm)**2;vs+=(p.ndvi[o]-vm)**2;}
  ls=Math.sqrt(ls/n) || 1;vs=Math.sqrt(vs/n) || 1;
  const s=new Float32Array(p.n);
  for (let o=0;o<p.n;o++) s[o]=use[o]?Math.max(-2,Math.min(2,(p.lum[o]-lm)/ls*.8-(p.ndvi[o]-vm)/vs)):NaN;
  const field={p,s,off:24};
  field.cells={1:cellsOf(field,1),2:cellsOf(field,2)};
  return field;
}

// The template of plan-diamond, unrolled: this runs a million times per field.
function score(field,t,step) {
  const c=field.cells[step],n=c.length,{base,arc,foul,grass,d,e}=t,rubber=rubberOf(base),half=base*Math.SQRT2/2,arc2=arc*arc,far=(arc+8)**2,wide=foul*Math.SQRT2,home=HOME_CIRCLE*HOME_CIRCLE;
  let a=0,an=0,b=0,bn=0;
  for (let k=0;k<n;k+=3) {
    const x=c[k]-d,y=c[k+1]-e,q=x-rubber,r=q*q+y*y;
    if (r>far) continue;
    const ay=y<0?-y:y;
    if (x*x+y*y<home || r<=arc2 && ay<=x+wide && !(grass && Math.abs(x-half)+ay<half-1.5 && r>7.5625)) {a+=c[k+2];an++;} else {b+=c[k+2];bn++;}
  }
  if (an*step*step<140 || bn*step*step<120) return -9;
  return a/an-b/bn;
}
function cellsOf({p,s,off},step) {
  const out=[];
  for (let j=0;j<p.rows;j+=step) for (let i=0;i<p.cols;i+=step) {const v=s[j*p.cols+i];if (v===v) out.push(p.u(i)+off,p.v(j),v);}
  return Float32Array.from(out);
}

/** -> {home:[x,z], bx,bz, base, arc, foul, grass, score, sure} */
export function readDiamond(tile,pitch) {
  const corners=homeCorners(pitch.outer),softball=/softball/.test(pitch.sport ?? '');
  let best=null;
  if (tile.imagery) for (const corner of corners) {
    const field=soilField(tile,pitch.outer,corner);
    if (!field) continue;
    let local=null;
    for (const base of FOOT_BASES) {
      if (softball && base>21) continue;
      for (const arc of base<19?[15.2,18.3,20.5]:base<22?[18.3,21.5]:[24.4,28.9]) for (const foul of [1,2.8,5.5]) for (const grass of [false,true])
        for (const d of [2,4.5,7,9.5,12,15]) for (const e of [-3,0,3]) {
          // Big skinned infields do not exist on small fields.
          if (!grass && arc>22 && corner.reach<85 || base>26 && corner.reach<64) continue;
          const t={base,arc,foul,grass,d,e},q=score(field,t,2);
          if (!local || q>local.q) local={...t,q};
        }
    }
    if (!local || local.q<-5) continue;
    // Finer steps around the winner.
    for (const [key,steps] of [['d',[-1.2,1.2]],['e',[-1.5,1.5]],['arc',[-1.5,1.5]],['foul',[-.9,1.2]],['d',[-.6,.6]],['e',[-.7,.7]]]) for (const delta of steps) {
      const t={...local,[key]:local[key]+delta},q=score(field,t,1);
      if (key==='foul' && t.foul<.5) continue;
      if (q>score(field,local,1)+.004) local={...t,q};
    }
    local.q=score(field,local,1);
    const total=local.q+corner.square*.3+Math.min(.25,corner.reach*.003);
    if (!best || total>best.total) best={...local,total,corner,field};
  }
  const corner=best?.corner ?? corners[0];
  if (!corner) return null;
  const sure=Boolean(best && best.q>.55);
  const reach=corner.reach,base=sure?best.base:reach>82?27.43:reach>66?21.34:18.29;
  const guess={base,arc:base>26?28.96:base>20?21.3:18.3,foul:1.6,grass:base>26,d:6,e:0};
  const t=sure?best:guess,px=-corner.bz,pz=corner.bx;
  const home=[corner.x+corner.bx*t.d+px*t.e,corner.z+corner.bz*t.d+pz*t.e];
  let tone=null;
  if (best?.field && sure) {
    const {p,off}=best.field;
    tone=p.tone((u,v)=>infieldTemplate(u+off-t.d,v-t.e,t)===1 && u+off-t.d>4);
  }
  return {home,bx:corner.bx,bz:corner.bz,base:t.base,arc:t.arc,foul:t.foul,grass:t.grass,score:best?.q ?? 0,sure,tone,reach,outfield:readOutfield(tile,pitch,home,corner,Math.max(t.base*2.55,rubberOf(t.base)+t.arc+9))};
}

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
  const radius=best.kind==='arc'?()=>best.value:a=>edge(a)+best.value,points=[];
  for (let k=0;k<=26;k++) {const a=base-Math.PI/4+Math.PI/2*k/26,r=radius(a);if (r) points.push([home[0]+Math.cos(a)*r,home[1]+Math.sin(a)*r]);}
  return {...best,points,fence:best.strength>3 && best.steady>.6};
}
