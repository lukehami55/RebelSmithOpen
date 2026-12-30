// How a building stands: bays in plan by storeys, each with what strength is left in it, what carries it and how far it
// can be carried sideways. A blow weakens bays; what loses its support or cannot bear its load comes down, and what that
// carried after it, in waves. Pure; a few hundred numbers a building.
import {inRing} from '../../world/destruction.js';
import {rng} from '../../core/rng.js';

// hp: blow a bay of common size takes; span: how far it stands out sideways (1 a bay hung from one side, .6 one held from
// both); margin: how many times its own load it could bear; bay: metres.
export const FRAME={
  wood:{hp:300,span:.7,margin:3,bay:3.6},brick:{hp:430,span:.7,margin:2.4,bay:4.2},concrete:{hp:820,span:1,margin:2.3,bay:6},
  glass:{hp:700,span:1.2,margin:2.6,bay:6},metal:{hp:330,span:.7,margin:2.6,bay:6},
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/** The way a footprint lies: its longest side. */
export function frameOf(ring) {
  let best=0,ux=1,uz=0;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const dx=ring[i][0]-ring[j][0],dz=ring[i][1]-ring[j][1],l=Math.hypot(dx,dz);if (l>best) {best=l;ux=dx/l;uz=dz/l;}}
  const box=[Infinity,Infinity,-Infinity,-Infinity];
  for (const [x,z] of ring) {const u=x*ux+z*uz,v=-x*uz+z*ux;box[0]=Math.min(box[0],u);box[1]=Math.min(box[1],v);box[2]=Math.max(box[2],u);box[3]=Math.max(box[3],v);}
  return {ux,uz,box};
}
const PROBES=[[.5,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8]];
/** Marks the bays the bodies fill: those where one of five points of the bay, at half its storey's height, lies in a body. The points stand one
 *  above the other from storey to storey: each is held against a body's outline once, and only heights are compared after that. */
function fill(S,bodies) {
  const {nu,nv,nk,occ}=S,floor=nu*nv,points=[],y=Float64Array.from({length:nk},(_,k)=>S.base+(k+.5)*S.h);
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) for (const [a,b] of PROBES) {const [x,z]=at(S,i+a,j+b);points.push(x,z,j*nu+i);}
  for (const c of bodies) {
    // The storeys a body reaches lie together.
    let k0=0,k1=nk;
    while (k0<nk && !(c.y0<y[k0] && c.y1>y[k0]-.4)) k0++;
    while (k1>k0 && !(c.y0<y[k1-1] && c.y1>y[k1-1]-.4)) k1--;
    if (k0===k1) continue;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    if (c.ring) {for (const [x,z] of c.ring) {x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}}
    else {x0=c.x-c.r;x1=c.x+c.r;z0=c.z-c.r;z1=c.z+c.r;}
    x0-=.01;z0-=.01;x1+=.01;z1+=.01;
    for (let p=0;p<points.length;p+=3) {
      const x=points[p],z=points[p+1],r=points[p+2];
      if (x<x0 || x>x1 || z<z0 || z>z1) continue;
      let k=k0;
      while (k<k1 && occ[k*floor+r]) k++;
      if (k<k1 && (c.ring?inRing(c.ring,x,z):Math.hypot(x-c.x,z-c.z)<c.r)) for (;k<k1;k++) occ[k*floor+r]=1;
    }
  }
}

/** bodies: the prisms and drums it fills. */
export function makeCells({ring,base,roof,floors,material,bodies,seed=1}) {
  const spec=FRAME[material] ?? FRAME.concrete,{ux,uz,box}=frameOf(ring),L=box[2]-box[0],W=box[3]-box[1],n=(l,most)=>clamp(Math.round(l/spec.bay),l>spec.bay*1.35?2:1,most);
  const nu=n(L,14),nv=n(W,14),nk=clamp(floors,1,70),h=(roof-base)/nk,du=L/nu,dv=W/nv;
  const S={spec,material,ux,uz,u0:box[0],v0:box[1],du,dv,nu,nv,nk,h,base,roof,seed,count:nu*nv*nk,
    s:new Float32Array(nu*nv*nk).fill(1),occ:new Uint8Array(nu*nv*nk),down:new Uint8Array(nu*nv*nk)};
  S.hp=spec.hp*clamp(Math.sqrt(du*dv*h/(spec.bay*spec.bay*3)),.7,1.7);
  fill(S,bodies);
  const first=carry(S);
  S.cost0=first.cost;S.load0=first.load;
  S.total=S.occ.reduce((a,b)=>a+b,0);
  return S;
}
export const index=(S,i,j,k)=>(k*S.nv+j)*S.nu+i;
/** World place of a point of the grid. */
export function at(S,i,j) {const u=S.u0+i*S.du,v=S.v0+j*S.dv;return [u*S.ux-v*S.uz,u*S.uz+v*S.ux];}
export function gridOf(S,x,z) {return [(x*S.ux+z*S.uz-S.u0)/S.du,(-x*S.uz+z*S.ux-S.v0)/S.dv];}

/** What stands, how dearly, and what each bay bears. limit: none for the first look. */
function carry(S,limit=null) {
  const {nu,nv,nk,count}=S,cost=new Float32Array(count).fill(Infinity),load=new Float32Array(count),live=c=>S.occ[c] && !S.down[c];
  const queue=[];
  const side=(c,i,j,k,f)=>{if (i>0) f(c-1);if (i<nu-1) f(c+1);if (j>0) f(c-nu);if (j<nv-1) f(c+nu);};
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {const c=j*nu+i;if (live(c)) {cost[c]=0;queue.push(c);}}
  const most=c=>limit===null?99:Math.max(S.spec.span,S.cost0[c]===Infinity?99:S.cost0[c])+1e-4;
  // Straight up costs nothing; sideways a share of a bay.
  for (let q=0;q<queue.length;q++) {
    const c=queue[q],k=Math.floor(c/(nu*nv)),r=c%(nu*nv),i=r%nu,j=Math.floor(r/nu),up=c+nu*nv;
    if (k<nk-1 && live(up) && cost[c]<cost[up]-1e-4) {cost[up]=cost[c];queue.push(up);}
    side(c,i,j,k,d=>{
      if (!live(d)) return;
      const far=2*d-c,fi=far%(nu*nv)%nu,opposite=far>=0 && Math.floor(far/(nu*nv))===k && Math.abs(fi-i)<=2 && live(far) && cost[far]<=cost[c]+1e-4;
      const next=cost[c]+(opposite?.6:1);
      if (next<=most(d) && next<cost[d]-1e-4) {cost[d]=next;queue.push(d);}
    });
  }
  // Loads from the top down; within a storey from what hangs furthest.
  for (let k=nk-1;k>=0;k--) {
    const row=[];
    for (let c=k*nu*nv;c<(k+1)*nu*nv;c++) if (live(c) && cost[c]<Infinity) row.push(c);
    row.sort((a,b)=>cost[b]-cost[a]);
    for (const c of row) {
      load[c]+=1;
      const r=c%(nu*nv),i=r%nu,j=Math.floor(r/nu),below=c-nu*nv;
      if (k && live(below) && cost[below]<=cost[c]+1e-4) {load[below]+=load[c];continue;}
      if (!k) continue;
      const to=[];
      side(c,i,j,k,d=>{if (live(d) && cost[d]<cost[c]-.1) to.push(d);});
      for (const d of to) load[d]+=load[c]/to.length;
    }
  }
  return {cost,load};
}

/** A blow of `amount` at a point, spent over `radius`. -> bays it broke outright. */
export function hit(S,x,y,z,radius,amount,falloff=(d,r)=>Math.max(0,1-d/r)) {
  const [gu,gv]=gridOf(S,x,z),gk=(y-S.base)/S.h,broke=[];
  for (let k=0;k<S.nk;k++) for (let j=0;j<S.nv;j++) for (let i=0;i<S.nu;i++) {
    const c=index(S,i,j,k);
    if (!S.occ[c] || S.down[c]) continue;
    // The roof belongs to the top storey, the ground under the house to the lowest.
    const a=Math.max(0,i-gu,gu-i-1),b=Math.max(0,j-gv,gv-j-1),e=Math.max(0,k?k-gk:0,k<S.nk-1?gk-k-1:0),d=Math.hypot(a*S.du,b*S.dv,e*S.h);
    if (d>=radius) continue;
    S.s[c]-=amount*falloff(d,radius)*Math.pow(.55,Math.hypot(a,b,e))/S.hp;
    if (S.s[c]<=0) {S.s[c]=0;S.down[c]=1;broke.push(c);}
  }
  return broke;
}
/** Bays that limbs go into: capsules {ax,ay,az,bx,by,bz,r}. One that is entered by less than `skin` metres stays: that is a wall scraped, not a room broken open. */
export function reached(S,limbs,skin=1.1) {
  const out=new Set(),step=Math.max(1.5,Math.min(S.du,S.dv,S.h)*.5);
  for (const c of limbs) {
    const r=c.r-Math.min(skin,c.r*.4),n=Math.max(1,Math.ceil(Math.hypot(c.bx-c.ax,c.by-c.ay,c.bz-c.az)/step));
    for (let s=0;s<=n;s++) {
      const x=c.ax+(c.bx-c.ax)*s/n,y=c.ay+(c.by-c.ay)*s/n,z=c.az+(c.bz-c.az)*s/n,[gu,gv]=gridOf(S,x,z),gk=(y-S.base)/S.h,ru=r/S.du,rv=r/S.dv,rk=r/S.h;
      for (let k=Math.max(0,Math.floor(gk-rk));k<=Math.min(S.nk-1,Math.floor(gk+rk));k++) for (let j=Math.max(0,Math.floor(gv-rv));j<=Math.min(S.nv-1,Math.floor(gv+rv));j++) for (let i=Math.max(0,Math.floor(gu-ru));i<=Math.min(S.nu-1,Math.floor(gu+ru));i++) {
        const q=index(S,i,j,k);
        if (!S.occ[q] || S.down[q] || out.has(q)) continue;
        if (Math.hypot(Math.max(0,i-gu,gu-i-1)*S.du,Math.max(0,j-gv,gv-j-1)*S.dv,Math.max(0,k-gk,gk-k-1)*S.h)<r) out.add(q);
      }
    }
  }
  return [...out];
}
/** What comes down now: [[bays] a wave]. `first`: bays already broken. Marks them down. */
export function settle(S,first=[]) {
  const waves=first.length?[first]:[];
  for (let n=0;n<60;n++) {
    const {cost,load}=carry(S,true),next=[];
    for (let c=0;c<S.count;c++) {
      if (!S.occ[c] || S.down[c]) continue;
      if (cost[c]===Infinity) next.push(c);
      else if (S.s[c]<.999 && load[c]>Math.max(1,S.load0[c])*S.spec.margin*S.s[c]+.01) next.push(c);
      else if (load[c]>Math.max(1,S.load0[c])*S.spec.margin+2) next.push(c);
    }
    if (!next.length) break;
    for (const c of next) {S.down[c]=1;S.s[c]=0;}
    waves.push(next);
  }
  // A last scrap of a small house does not stand by itself.
  const left=standing(S);
  if (waves.length && left && left<Math.max(1.5,S.total*.16)) {
    const rest=[];
    for (let c=0;c<S.count;c++) if (S.occ[c] && !S.down[c]) {S.down[c]=1;S.s[c]=0;rest.push(c);}
    waves.push(rest);
  }
  return waves;
}
export function standing(S) {let n=0;for (let c=0;c<S.count;c++) if (S.occ[c] && !S.down[c]) n++;return n;}
/** Every bay goes, lowest first by distance from a point. */
export function raze(S) {const out=[];for (let c=0;c<S.count;c++) if (S.occ[c] && !S.down[c]) {S.down[c]=1;S.s[c]=0;out.push(c);}return out;}

/** Bays as few upright blocks: [{i0,i1,j0,j1,k0,k1}] (inclusive). Bays the building does not fill may be taken in. */
export function blocks(S,cells) {
  const {nu,nv,nk}=S,set=new Set(cells),columns=new Map();
  for (let j=0;j<nv;j++) for (let i=0;i<nu;i++) {
    let k=0;
    while (k<nk) {
      while (k<nk && !set.has(index(S,i,j,k))) k++;
      if (k>=nk) break;
      const k0=k;
      while (k<nk && set.has(index(S,i,j,k))) k++;
      let k1=k-1;
      // Nothing of it is above: the roof goes with the bay.
      let above=false;
      for (let q=k;q<nk;q++) if (S.occ[index(S,i,j,q)]) above=true;
      if (!above) k1=nk-1;
      const key=k0+','+k1;
      if (!columns.has(key)) columns.set(key,new Set());
      columns.get(key).add(j*nu+i);
    }
  }
  const out=[];
  for (const [key,list] of columns) {
    const [k0,k1]=key.split(',').map(Number);
    while (list.size) {
      const r=Math.min(...list),j0=Math.floor(r/nu),i0=r%nu;
      let i1=i0,j1=j0;
      while (i1<nu-1 && list.has(j0*nu+i1+1)) i1++;
      for (;j1<nv-1;j1++) {let ok=true;for (let i=i0;i<=i1;i++) if (!list.has((j1+1)*nu+i)) ok=false;if (!ok) break;}
      for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) list.delete(j*nu+i);
      out.push({i0,i1,j0,j1,k0,k1});
    }
  }
  return out;
}
/** A block as solids to cut by: the body, and ragged bites along its sides where the building goes on. */
export function solidsOf(S,b,{over=3.2,up=40,ragged=true}={}) {
  const random=rng((S.seed*7919+b.i0*31+b.j0*57+b.k0*101+b.k1*7)>>>0),out=[];
  // One leaning plane for each line of the grid, whoever asks. It leans by a share of a bay over the whole height: by an angle, a tower's
  // lines ran metres into the next bays up there, past the box they are cut in, and a strip of wall was left hanging beside the breach.
  const U=[S.ux,0,S.uz],V=[-S.uz,0,S.ux],line=(axis,i)=>{
    const r=rng((S.seed*13+axis*977+i*131)>>>0),n=axis?S.nv:S.nu,d=axis?S.dv:S.du,o=axis?S.v0:S.u0;
    return {at:o+i*d+(i>0 && i<n?(r()-.5)*Math.min(.7,d*.16):0),lean:i>0 && i<n?(r()-.5)*Math.min(.13,.2*d/Math.max(1,S.roof-S.base)):0,out:i<=0 || i>=n};
  };
  const a0=line(0,b.i0),a1=line(0,b.i1+1),c0=line(1,b.j0),c1=line(1,b.j1+1),y0=b.k0?S.base+b.k0*S.h-.14:S.base-1.2,y1=b.k1>=S.nk-1?S.roof+up:S.base+(b.k1+1)*S.h-.14,mid=S.base;
  const plane=(D,l,sign)=>{const n=[D[0]*sign,-l.lean*sign,D[2]*sign],m=Math.hypot(...n),d=(l.at-l.lean*mid)*sign+(l.out?over:0);return [n[0]/m,n[1]/m,n[2]/m,d/m];};
  const planes=[plane(U,a1,1),plane(U,a0,-1),plane(V,c1,1),plane(V,c0,-1),[0,1,0,y1],[0,-1,0,-y0]];
  const past=l=>l.out?over:.6+Math.abs(l.lean)*(y1-mid),ends=[[a0.at-past(a0),a1.at+past(a1)],[c0.at-past(c0),c1.at+past(c1)]],box=[Infinity,y0,Infinity,-Infinity,y1,-Infinity];
  for (const u of ends[0]) for (const v of ends[1]) {const x=u*S.ux-v*S.uz,z=u*S.uz+v*S.ux;box[0]=Math.min(box[0],x-.5);box[3]=Math.max(box[3],x+.5);box[2]=Math.min(box[2],z-.5);box[5]=Math.max(box[5],z+.5);}
  planes.box=box;planes.wide=.9; // broken edges of a bay that went before lie on these planes and stick out of them (shell.js)
  out.push(planes);
  if (!ragged) return out;
  const top=Math.min(y1,S.roof+2),bite=(u,v,y,hu,hv,hy)=>{
    const tilt=(random()-.5)*.5,n1=[S.ux,tilt*.4,S.uz],m=Math.hypot(...n1),x=u*S.ux-v*S.uz,z=u*S.uz+v*S.ux,e=n1.map(q=>q/m),f=[-S.uz,0,S.ux],g=[0,1,0],dot=n=>n[0]*x+n[1]*y+n[2]*z,q=[];
    for (const [n,h] of [[e,hu],[f,hv],[g,hy]]) {q.push([...n,dot(n)+h],[-n[0],-n[1],-n[2],-dot(n)+h]);}
    const r=Math.hypot(hu,hv,hy)*1.2;
    q.box=[x-r,y-r,z-r,x+r,y+r,z+r];
    out.push(q);
  };
  const wide=S.material==='wood' || S.material==='brick'?.55:.9;
  for (const [axis,l,lo,hi] of [[0,a0,ends[1][0],ends[1][1]],[0,a1,ends[1][0],ends[1][1]],[1,c0,ends[0][0],ends[0][1]],[1,c1,ends[0][0],ends[0][1]]]) {
    if (l.out) continue;
    const many=Math.min(7,Math.round((hi-lo)/2.6)*Math.max(1,Math.round((top-y0)/3)));
    for (let k=0;k<many;k++) {
      const t=lo+(hi-lo)*random(),y=y0+(top-y0)*random(),w=wide*(.4+random()),s=wide*(.6+random()*1.2),hy=.3+random()*.7,p=l.at+l.lean*(y-mid);
      if (axis) bite(t,p,y,s,w,hy); else bite(p,t,y,w,s,hy);
    }
  }
  return out;
}
/**
 * The floor under a thing at (x,y,z) in a building that stands: of its own storey, or of one further down where the bay has fallen or
 * where open(x,y,z) says that the floor is broken away; -Infinity where that is the ground, or outside.
 */
export function floorUnder(S,x,z,y,open=()=>false) {
  const [gu,gv]=gridOf(S,x,z),i=Math.floor(gu),j=Math.floor(gv);
  if (i<0 || j<0 || i>=S.nu || j>=S.nv) return -Infinity;
  for (let k=Math.min(S.nk,Math.floor((y-S.base)/S.h));k>0;k--) {
    const c=index(S,i,j,k-1),level=k>=S.nk?S.roof:S.base+k*S.h;
    if (S.occ[c] && !S.down[c] && !open(x,level,z)) return level;
  }
  return -Infinity;
}
