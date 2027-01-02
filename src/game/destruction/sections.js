// How a building lets go: not piece by piece, but in sections. A wall goes over about its foot, a side of the roof or a floor comes
// down in one, the upper part of a tower sinks as it stands; only where a section strikes, or bends too far, does it break into
// its pieces, and each flies on with the speed it had there. A section moves by one closed form, so the vertex shader (wreck.js)
// carries it for the price of a piece. Pure.
import {clamp} from '../core/math.js';

const G=9.81,hash=(a,b,c=0)=>{let h=Math.imul(a+7,374761393)^Math.imul(b+13,668265263)^Math.imul(c+3,2246822519);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};

/**
 * A section: {p pivot, axis (unit), k 1/s and th0 rad (it goes over by itself: th0*(cosh(kt)-1)), w rad/s (as it was pushed),
 * acc m/s2, start s, free s: from then on nothing holds it any more and it only turns on as it turned}. How far it has turned after t
 * seconds, and how fast it turns. (Without `free` the sum runs away: a front that fell for five seconds spun like a drill and threw what broke off it for miles.)
 */
export const turned=(s,t)=>{const m=Math.min(t,s.free);return s.th0*(Math.cosh(s.k*m)-1)+s.w/s.k*Math.sinh(s.k*m)+(t-m)*turning(s,m);};
const turning=(s,t)=>{const m=Math.min(t,s.free);return s.th0*s.k*Math.sinh(s.k*m)+s.w*Math.cosh(s.k*m);};
export const section=(p,axis,{k=.01,th0=0,w=0,acc=[0,0,0],start=0,bend=Infinity,jag=0,hinge=false,free=3.2/Math.max(.01,k)}={})=>({p,axis,k:Math.max(.01,k),th0,w,acc,start,bend,jag,hinge,free});

/** Where a point of it is after t seconds, and how fast it goes there: into out [x,y,z,vx,vy,vz]. */
export function carried(s,[x,y,z],t,out=[]) {
  const a=turned(s,t),r=turning(s,t),[ax,ay,az]=s.axis,c=Math.cos(a),n=Math.sin(a),dx=x-s.p[0],dy=y-s.p[1],dz=z-s.p[2],d=(ax*dx+ay*dy+az*dz)*(1-c);
  const rx=dx*c+(ay*dz-az*dy)*n+ax*d,ry=dy*c+(az*dx-ax*dz)*n+ay*d,rz=dz*c+(ax*dy-ay*dx)*n+az*d,h=t*t/2;
  out[0]=s.p[0]+rx+s.acc[0]*h;out[1]=s.p[1]+ry+s.acc[1]*h;out[2]=s.p[2]+rz+s.acc[2]*h;
  out[3]=r*(ay*rz-az*ry)+s.acc[0]*t;out[4]=r*(az*rx-ax*rz)+s.acc[1]*t;out[5]=r*(ax*ry-ay*rx)+s.acc[2]*t;
  return out;
}
/**
 * When a piece leaves its section: where it strikes (`floor`: the height of what lies there), or where the section has bent as far
 * as its matter bears, a crack running through it rather than all at once. -> {t, at [x,y,z,vx,vy,vz], turn rad}
 */
export function leaves(s,c,floor,most=9) {
  const [x,y,z]=c.c,at=[],low=Math.min(.5,c.half[1]*.5)+.06,crack=s.jag*(hash(Math.round(x*.45),Math.round(y*.6),Math.round(z*.45))-.5),bend=s.bend*(1+crack),lever=y-s.p[1];
  const hits=t=>{carried(s,c.c,t,at);return turned(s,t)>=bend || at[1]<=floor+low && (!s.hinge || lever>1.2 && t>.1) || at[4]<-.5 && at[1]<=floor+low;};
  let a=0,b=.08;
  while (b<most && !hits(b)) {a=b;b+=.08;}
  for (let n=0;n<4;n++) {const m=(a+b)/2;if (hits(m)) b=m; else a=m;}
  carried(s,c.c,b,at);
  return {t:b,at,turn:turned(s,b)};
}

// How long a stretch of wall or roof holds together, metres; how far it bends before it breaks, radians; how ragged that is.
const HOLDS={wood:{run:5.5,bend:1.35,jag:.3},metal:{run:7,bend:1.45,jag:.2},brick:{run:4.2,bend:.62,jag:1},concrete:{run:6,bend:.85,jag:.7},glass:{run:5,bend:.8,jag:.7}};
const flatOf=n=>Math.abs(n[1])>.5;
const add=(m,k,v)=>{let l=m.get(k);if (!l) m.set(k,l=[]);l.push(v);};

/**
 * A low building in sections. b {x,z,base,height,material}; hit {x,y,z}; near(c) 0..1: how much of the blow reached a piece (what
 * was struck hardest is thrown by itself); blocked(x,z): something else stands there. Gives every cluster `.sec` (an index) or -1. -> sections
 */
export function fallingHouse(clusters,b,hit,near,blocked,random) {
  const hold=HOLDS[b.material] ?? HOLDS.concrete,out=[],faces=new Map(),rest=[],anchors=[];
  // A wave of failure runs through it from where it was struck.
  const wait=(x,z)=>.04+Math.min(.55,Math.hypot(x-hit.x,z-hit.z)*.028);
  for (const c of clusters) {
    c.sec=-1;
    if (near(c)>.42) continue;
    if (c.face && c.area>.25) add(faces,c.face,c);else rest.push(c);
  }
  const make=(list,s)=>{const i=out.push(s)-1;for (const c of list) c.sec=i;const m=middle(list);anchors.push([...m,i]);};
  for (const [f,list] of faces) {
    const U=c=>c.c[0]*f.u[0]+c.c[1]*f.u[1]+c.c[2]*f.u[2],us=list.map(U),lo=Math.min(...us),hi=Math.max(...us),n=Math.max(1,Math.round((hi-lo)/hold.run)),runs=new Map();
    list.forEach((c,i)=>{const at=(us[i]-lo)/((hi-lo) || 1)*n+(hash(Math.floor(c.c[1]*1.1),Math.round(lo*7),3)-.5)*.35;add(runs,clamp(Math.floor(at),0,n-1),c);});
    for (const run of runs.values()) {
      const m=middle(run),low=Math.min(...run.map(c=>c.c[1]-c.half[1]*Math.abs(c.axes[1][1])-c.half[0]*Math.abs(c.axes[0][1]))),high=Math.max(...run.map(c=>c.c[1])),tall=high-low,start=wait(m[0],m[2]);
      if (flatOf(f.n)) {
        // A side of the roof, a ceiling, a floor: down in one, one edge first. The lower it is the sooner it lands, so it starts later.
        const up=clamp((m[1]-b.base)/b.height,0,1.2),ox=b.x-m[0],oz=b.z-m[2],l=Math.hypot(ox,oz),in_=l>1?1:0,ax=in_?oz/l:f.u[0],az=in_?-ox/l:f.u[2],h=Math.hypot(ax,az) || 1;
        make(run,section(m,[ax/h,0,az/h],{k:.9,w:(in_?.16:-.1)+random()*.22,acc:[0,-G*(.66+.16*random()),0],start:start+.12+(1-up)*.16+random()*.08}));
      } else if (tall<1.1 || run.length<3) rest.push(...run);
      else {
        // A wall goes over about its foot: out, or in on top of the floors where it was struck from outside or a neighbour stands before it.
        const struck=(m[0]-hit.x)*f.n[0]+(m[2]-hit.z)*f.n[2]<0 && Math.hypot(m[0]-hit.x,m[2]-hit.z)<7;
        let side=random()<(struck?.2:.72)?1:-1;
        if (side>0 && [.35,.7,1].some(q=>blocked(m[0]+f.n[0]*tall*q,m[2]+f.n[2]*tall*q))) side=-1;
        make(run,section([m[0],Math.max(low,b.base-.2),m[2]],[f.n[2]*side,0,-f.n[0]*side],{k:Math.sqrt(1.5*G/Math.max(1.5,tall)),th0:.05+.05*random(),w:.35+.4*random()+(struck?.5:0),
          acc:[0,-G*(tall>4?.12:.05),0],start:start+random()*.12,bend:hold.bend*(tall>4.2?.72:1),jag:hold.jag,hinge:true}));
      }
    }
  }
  // Trim, chimneys, what is fixed to things, and the loose stuff inside go with the section nearest to them.
  if (anchors.length) for (const c of rest) {
    let best=Infinity;
    for (const [x,y,z,i] of anchors) {const d=(x-c.c[0])**2+(y-c.c[1])**2*1.5+(z-c.c[2])**2;if (d<best) {best=d;c.sec=i;}}
  }
  return out;
}

/**
 * A tall one: what stands above the blow sinks as it stands, in a few broad parts, the middle or the struck side first, and leans a
 * little to where its footing went; what is under it is crushed as it comes (no section). lean {dx,dz,by}: over the way it was struck.
 */
export function fallingTower(clusters,b,hit,span,random,{lean=null,rate=5.4}={}) {
  const parts=Math.max(1,Math.min(3,Math.round(span/17))),out=[],at=new Map(),ring=Math.max(4,span/parts);
  for (const c of clusters) {
    c.sec=-1;
    if (c.c[1]<hit.y) continue;
    const key=parts>1?`${Math.floor((c.c[0]-b.x)/ring+.5+(hash(Math.floor(c.c[1]/3),1)-.5)*.25)},${Math.floor((c.c[2]-b.z)/ring+.5+(hash(Math.floor(c.c[1]/3),2)-.5)*.25)}`:'0';
    add(at,key,c);
  }
  const ox=hit.x-b.x,oz=hit.z-b.z,l=Math.hypot(ox,oz) || 1,dx=lean?lean.dx:ox/l,dz=lean?lean.dz:oz/l;
  for (const list of at.values()) {
    // One that leans turns about its rear edge: about its middle the rear foot of it would swing up, and hang there while the rest came down.
    const m=middle(list),far=Math.hypot(m[0]-hit.x,m[2]-hit.z),rear=lean?list.reduce((d,c)=>Math.min(d,(c.c[0]-m[0])*dx+(c.c[2]-m[2])*dz),0):0,i=out.push(section([m[0]+dx*rear,hit.y,m[2]+dz*rear],[dz,0,-dx],{k:.5,free:3,th0:.01,w:lean?.05+.22*lean.by:.012+.03*random(),acc:[0,-rate,0],start:parts>1?Math.min(.5,far/span*.4):.02}))-1;
    for (const c of list) c.sec=i;
  }
  return out;
}

/** Bays that lost their footing, a section for every group: down, and out at the edge that broke first. group(c) -> a key and what it hangs beside. */
export function fallingBays(clusters,groupOf,away,random) {
  const at=new Map(),out=[];
  for (const c of clusters) {c.sec=-1;const g=groupOf(c);if (g!==null) add(at,g,c);}
  for (const [g,list] of at) {
    if (list.length<3) continue;
    const m=middle(list),[ox,oz]=away(m,g),low=Math.min(...list.map(c=>c.c[1])),i=out.push(section([m[0]-ox*1.5,low,m[2]-oz*1.5],[oz,0,-ox],{k:1.6,free:1,th0:.03,w:.05+.22*random(),acc:[0,-G*(.7+.12*random()),0],start:0}))-1;
    out[i].group=g;
    for (const c of list) c.sec=i;
  }
  return out;
}
function middle(list) {
  let a=0,x=0,y=0,z=0;
  for (const c of list) {const w=c.area ?? .1;a+=w;x+=c.c[0]*w;y+=c.c[1]*w;z+=c.c[2]*w;}
  return [x/a,y/a,z/a];
}
