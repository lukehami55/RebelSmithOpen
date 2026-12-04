// Assemble: a rink's boards, the netting over its ends, its snow banks and its sheet of ice. Worker-safe.
//   Boards: a kick plate, white faces, a cap rail, a darker back with its studs; doors open toward the benches.
//   Banks and piles are drawn always and lie under the ground until env.uSnow (with uIce) lifts them (recBuild pattern 12).
//   The sheet is its own material (recRink): it freezes over with env.uIce and carries the lines; in summer it is not drawn at all.
import {Build,PATTERN,COLOURS} from './builder.js';
import {linear} from './palette.js';
import {boardLine,rinkFrame} from './rink.js';
import {post} from './build-fence.js';
import {meshRegion} from '../ground/mesh.js';
import {intersect,polygonRegion,rectRegion} from '../ground/clip.js';

const H=1.07,T=.1,NET=3.05,dim=c=>linear(c).map(v=>v*.62);
const WHITE=dim('#e8e6de'),KICK=dim('#d6b120'),BACK=dim('#a9a395'),STUD=dim('#8a8478'),SNOW=dim('#f2f5f8'),BLACK=COLOURS.black;
export const PATTERN_DASHER=11,PATTERN_BANK=12;

/** Board segments with door gaps taken out: [{a,b,end}] where a and b are line points (x,z,nx,nz,u,v). */
export function boardSegments(rink) {
  const f=rinkFrame(rink),line=boardLine(f,rink.r),out=[];
  const lerp=(p,q,t)=>({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,nx:p.nx,nz:p.nz,u:p.u+(q.u-p.u)*t,v:p.v+(q.v-p.v)*t,s:p.s+(q.s-p.s)*t});
  for (let i=0;i<line.length;i++) {
    const a=line[i],b=line[(i+1)%line.length],end=a.end || b.end;
    let parts=[[0,1]];
    for (const d of rink.doors ?? []) {
      if (d.shut || Math.abs(a.v-d.side*f.hv)>.01 || Math.abs(b.v-d.side*f.hv)>.01) continue;
      const t0=(d.u-d.width/2-a.u)/(b.u-a.u),t1=(d.u+d.width/2-a.u)/(b.u-a.u),lo=Math.min(t0,t1),hi=Math.max(t0,t1);
      parts=parts.flatMap(([p,q])=>hi<=p || lo>=q?[[p,q]]:[[p,Math.max(p,lo)],[Math.min(q,hi),q]].filter(([m,n])=>n-m>.02));
    }
    for (const [p,q] of parts) out.push({a:lerp(a,b,p),b:lerp(a,b,q),end,door:parts.length>1});
  }
  return out;
}

/** Prisms that stop people, cars and the drone: one per panel, as high as the boards or the netting over them. */
export function rinkSolids(rink) {
  if (!rink.boards) return [];
  return boardSegments(rink).map(({a,b,end},k)=>({ring:[[a.x,a.z],[b.x,b.z],[b.x+b.nx*T,b.z+b.nz*T],[a.x+a.nx*T,a.z+a.nz*T]],h:end?NET:H,material:end?'net':'wood',id:`board${k}`}));
}

/** One upright face between two ground points, its front toward `want` (x,z). */
function face(build,p,q,ya,yb,y0,y1,want,colour,pattern,s,fade) {
  const A=[p[0],ya+y0,p[1]],B=[q[0],yb+y0,q[1]],C=[q[0],yb+y1,q[1]],D=[p[0],ya+y1,p[1]],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
  const n=[(B[2]-A[2])*(D[1]-A[1])-(B[1]-A[1])*(D[2]-A[2]),0,(B[1]-A[1])*(D[0]-A[0])-(B[0]-A[0])*(D[1]-A[1])];
  if (n[0]*want[0]+n[2]*want[1]>=0) build.quad(A,B,C,D,[[s,y0],[s+l,y0],[s+l,y1],[s,y1]],colour,pattern,fade);
  else build.quad(B,A,D,C,[[s+l,y0],[s,y0],[s,y1],[s+l,y1]],colour,pattern,fade);
}

export function buildRink(rink,{build,fabric,tile,own,id}) {
  // Banks are buried most of the year, and the shadow pass knows nothing of that: they cast no shadow.
  const snow=new Build(460);
  if (!rink.boards) {banks(rink,snow,tile,own,false);return snow.packet('recBuild',false);}
  const fade=520,cap=dim(rink.cap),f=rinkFrame(rink),ground=(x,z)=>tile.height(x,z);
  for (const [k,{a,b,end}] of boardSegments(rink).entries()) {
    const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
    if (!own(mx,mz)) continue;
    build.mark(`${id}:board${k}`);
    const ya=ground(a.x,a.z),yb=ground(b.x,b.z),inA=[a.x,a.z],inB=[b.x,b.z],outA=[a.x+a.nx*T,a.z+a.nz*T],outB=[b.x+b.nx*T,b.z+b.nz*T],nIn=[-(a.nx+b.nx)/2,-(a.nz+b.nz)/2],nOut=[-nIn[0],-nIn[1]];
    face(build,inA,inB,ya,yb,-.05,.22,nIn,KICK,PATTERN_DASHER,a.s,fade);
    face(build,inA,inB,ya,yb,.22,H-.08,nIn,WHITE,PATTERN_DASHER,a.s,fade);
    face(build,inA,inB,ya,yb,H-.08,H,nIn,cap,PATTERN.plain,a.s,fade);
    face(build,outA,outB,ya,yb,-.05,H,nOut,BACK,PATTERN.boards,a.s,fade);
    // Cap rail: a flat top over both faces, a little proud of each.
    const lip=.03,o=[a.x-a.nx*lip,ya+H+.012,a.z-a.nz*lip],p=[b.x-b.nx*lip,yb+H+.012,b.z-b.nz*lip],q=[b.x+b.nx*(T+lip),yb+H+.012,b.z+b.nz*(T+lip)],r=[a.x+a.nx*(T+lip),ya+H+.012,a.z+a.nz*(T+lip)];
    const up=(p[0]-o[0])*(r[2]-o[2])-(p[2]-o[2])*(r[0]-o[0]);
    if (up<0) build.quad(o,p,q,r,[[0,0],[1,0],[1,.2],[0,.2]],cap,PATTERN.plain,fade);else build.quad(o,r,q,p,[[0,0],[0,.2],[1,.2],[1,0]],cap,PATTERN.plain,fade);
    // Studs on the back at each joint.
    build.box(a.x+a.nx*(T+.03),a.z+a.nz*(T+.03),a.nz,-a.nx,.03,.045,ya-.05,ya+H-.02,STUD,PATTERN.timber,{fade:fade*.6,top:false});
    if (end) {
      // Netting over the ends and round the corners, on posts behind the boards.
      post(build,outA[0],outA[1],ya+H,ya+NET,.03,BLACK,fade*.8);
      build.bar([outA[0],ya+NET,outA[1]],[outB[0],yb+NET,outB[1]],.02,BLACK,PATTERN.metal,fade*.8);
      fabric.mark(`${id}:board${k}`);
      fabric.quad([outA[0],ya+H,outA[1]],[outB[0],yb+H,outB[1]],[outB[0],yb+NET,outB[1]],[outA[0],ya+NET,outA[1]],[[a.s,H],[b.s,H],[b.s,NET],[a.s,NET]],4);
      fabric.mark(null);
    }
  }
  // Doors stand open toward the benches: a leaf of board, hinged at the jamb nearer the middle.
  for (const d of rink.doors ?? []) {
    if (d.shut) continue;
    const hinge=d.u+(d.u<0?d.width/2:-d.width/2),[x,z]=f.at(hinge,d.side*(f.hv+T)),out=[f.uz*-d.side*-1,-f.ux*-d.side*-1].map(v=>v),ox=-f.uz*d.side,oz=f.ux*d.side;
    void out;
    if (!own(x,z)) continue;
    const g=ground(x,z),cx=x+ox*d.width/2,cz=z+oz*d.width/2;
    build.mark(`${id}:door${d.u.toFixed(0)}`);
    build.box(cx,cz,ox,oz,d.width/2,.04,g,g+H,WHITE,PATTERN_DASHER,{fade});
  }
  build.mark(null);
  banks(rink,snow,tile,own,true);
  return snow.packet('recBuild',false);
}

/** Snow pushed off the sheet: a bank outside the boards (or round the edge of a pond sheet) and piles at the corners. */
function banks(rink,build,tile,own,boarded) {
  const f=rinkFrame(rink),line=boardLine(f,rink.r,3),fade=460,gap=boarded?T+.05:.2,crest=boarded?.85:.45,wide=boarded?2.6:1.8;
  const keep=p=>!(rink.doors ?? []).some(d=>Math.abs(p.v-d.side*f.hv)<.1 && Math.abs(p.u-d.u)<(d.shut?d.width/2+1:4.2));
  const at=(p,d,h)=>{const x=p.x+p.nx*(gap+d),z=p.z+p.nz*(gap+d);return [x,tile.height(x,z)+h,z];};
  // Cross-section: against the boards, the crest, the toe.
  const profile=[[0,crest*.75],[wide*.35,crest],[wide*.75,crest*.45],[wide,-.02]];
  for (let i=0;i<line.length;i++) {
    const a=line[i],b=line[(i+1)%line.length];
    if (!keep(a) || !keep(b) || !own((a.x+b.x)/2,(a.z+b.z)/2)) continue;
    // Banks wane and swell along their length.
    const ka=.75+.35*Math.sin(a.s*.37+rink.seed*9),kb=.75+.35*Math.sin(b.s*.37+rink.seed*9);
    for (let j=0;j+1<profile.length;j++) {
      const [d0,h0]=profile[j],[d1,h1]=profile[j+1],p=at(a,d0,h0*ka),q=at(b,d0,h0*kb),r=at(b,d1,h1*kb),s=at(a,d1,h1*ka);
      const n=(q[0]-p[0])*(s[2]-p[2])-(q[2]-p[2])*(s[0]-p[0]);
      // uv.y carries each corner's height above its ground: the shader sinks the bank by it until snow lies.
      const uv=[[0,h0*ka],[1,h0*kb],[1,h1*kb],[0,h1*ka]];
      if (n<0) build.quad(p,q,r,s,uv,SNOW,PATTERN_BANK,fade);else build.quad(q,p,s,r,[uv[1],uv[0],uv[3],uv[2]],SNOW,PATTERN_BANK,fade);
    }
  }
  if (!boarded) return;
  // Piles where the plough leaves them, off two corners.
  for (const [cu,cv] of [[1,1],[-1,-1]]) {
    const [x,z]=f.at(cu*(f.hu+3.2),cv*(f.hv+1.6));
    if (!own(x,z)) continue;
    const R=2.6+rink.seed*.8,Hh=1.5,n=10,rings=[[0,Hh],[.45,Hh*.9],[.8,Hh*.5],[1.05,-.03]],pt=(k,j)=>{const a=k/n*Math.PI*2,[t,h]=rings[j],w=1+.12*Math.sin(a*3+rink.seed*7);const px=x+Math.cos(a)*R*t*w,pz=z+Math.sin(a)*R*t*w;return [px,tile.height(px,pz)+h,pz,h];};
    for (let k=0;k<n;k++) for (let j=0;j+1<rings.length;j++) {
      const a=pt(k,j),b=pt(k+1,j),c=pt(k+1,j+1),d=pt(k,j+1);
      build.quad(a.slice(0,3),d.slice(0,3),c.slice(0,3),b.slice(0,3),[[0,a[3]],[0,d[3]],[1,c[3]],[1,b[3]]],SNOW,PATTERN_BANK,fade);
    }
  }
}

/** The sheet: one packet of material recRink over the rink's inside, clipped to the tile. uv = metres in the rink's frame. */
export function rinkSheet(rink,tile) {
  if (!rink.ice) return null;
  const region=intersect(polygonRegion([{outer:rink.ring,holes:[]}]),rectRegion(tile.bounds));
  if (!region.length) return null;
  const s=meshRegion(region,tile.bounds,4),n=s.p.length/2;
  if (!s.i.length) return null;
  const f=rinkFrame(rink),position=new Float32Array(n*3),uv=new Float32Array(n*2),info=new Float32Array(n*4),normal=new Int16Array(n*3);
  for (let k=0;k<n;k++) {
    const x=s.p[k*2],z=s.p[k*2+1],[u,v]=f.local(x,z);
    position.set([x,tile.height(x,z)+.015,z],k*3);uv.set([u,v],k*2);info.set([f.hu,f.hv,rink.r,rink.lines+(rink.boards?0:4)+rink.seed*.9],k*4);normal.set([0,32767,0],k*3);
  }
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<n*3;k+=3) for (let a=0;a<3;a++) {b[a]=Math.min(b[a],position[k+a]);b[a+3]=Math.max(b[a+3],position[k+a]+.08);}
  return {material:'recRink',position,normal,uv,color:null,index:n>65535?new Uint32Array(s.i):new Uint16Array(s.i),extra:{aRink:{array:info,itemSize:4,normalized:false}},
    castShadow:false,receiveShadow:true,lod:'all',bounds:b};
}
