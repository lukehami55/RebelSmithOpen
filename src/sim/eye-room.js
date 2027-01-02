// Where the camera can be: not in leaves, not in a wall, and how it gets from one such place to another.
import {crownOf,crownWidth} from './crowns.js';

const AROUND=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
/** Detours on the way, metres up and to the side, rising at once or along the way: the straight way first, then the smallest. */
const WAYS=[0,1.5,3,6,10,16,24,32].flatMap(up=>[0,3,-3,7,-7,12,-12].flatMap(side=>(up?[false,true]:[false]).map(steep=>({up,side,steep,cost:up+Math.abs(side)*.9+(steep?1:0)}))))
  // And low, below the crowns.
  .concat([0,3,-3,7,-7,12,-12].map(side=>({up:0,side,steep:true,low:true,cost:2+Math.abs(side)*.9}))).sort((a,b)=>a.cost-b.cost);
/** A way between two points by two more: {one,two,long}. */
export const newWay=()=>({one:{x:0,y:0,z:0},two:{x:0,y:0,z:0},long:0,path:null});
/** The grid of the search between crowns: metres from point to point, and how many points at most. */
const CELL=1.2,MOST=5000,NEXT=[];
for (let i=-1;i<2;i++) for (let j=-1;j<2;j++) for (let k=-1;k<2;k++) if (i || j || k) NEXT.push([i,j,k,Math.hypot(i,j,k)*CELL]);

export function createEyeRoom(view) {
  const trees=[],foot=t=>t.gy ?? view.groundAt(t.x,t.z)?.y ?? 0;
  /** Widest a crown is within .4 m above or below a height: the lens is no point. */
  const wide=(c,y)=>Math.max(crownWidth(c,y),crownWidth(c,y-.4),crownWidth(c,y+.4));

  /** Metres a point is inside leaves, with so much room wanted round it; 0: clear. out: the crown it is deepest in. */
  function leaves(p,pad,out=null) {
    let most=0;
    view.solids.crowns(p.x,p.z,pad,trees);
    for (const t of trees) {
      const c=crownOf(t,foot(t)),w=wide(c,p.y),d=w?w+pad-Math.hypot(p.x-c.x,p.z-c.z):0;
      if (d>most) {most=d;if (out) out.crown=c;}
    }
    if (most || !view.solids.brush) return most;
    // Foliage can begin at the very height of the lens.
    if (view.solids.brush(p.x,p.z,p.y+.1)>0) {if (out) out.crown=null;return .3;}
    for (const [i,k] of AROUND) if (view.solids.brush(p.x+i*pad,p.z+k*pad,p.y-.25)>0) {if (out) out.crown=null;return .3;}
    return 0;
  }
  /** Is there a wall, a trunk or a post between two points? -> how much of the way is free, 0..1. Unlike the driving camera's, this also clears thin posts, unless posts is false. */
  function space(a,b,pad=.3,posts=true) {
    const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z) || 1;
    const hit=view.raycast(a.x,a.y,a.z,(b.x-a.x)/d,(b.y-a.y)/d,(b.z-a.z)/d,d+pad,{sheer:false,posts});
    return hit?Math.min(1,Math.max(0,(hit.t-pad)/d)):1;
  }
  /**
   * How far along the sight line from a to the eye b the last leaves are, 0..1; 0: none. A ball can itself lie inside a crown,
   * so a clear foreground is preferred even where the last metre is hidden.
   */
  function cover(a,b) {
    const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),steps=Math.ceil(d/.75);
    view.solids.crowns((a.x+b.x)/2,(a.z+b.z)/2,d/2+.6,trees);
    let closest=0;
    for (const t of trees) {
      const c=crownOf(t,foot(t));
      for (let i=steps;i>steps*closest;i--) {
        const k=i/steps,w=crownWidth(c,a.y+(b.y-a.y)*k);
        if (w && (a.x+(b.x-a.x)*k-c.x)**2+(a.z+(b.z-a.z)*k-c.z)**2<(w+.5*k)**2) {closest=k;break;}
      }
      if (closest===1) break;
    }
    return closest;
  }
  const on={x:0,y:0,z:0},was={x:0,y:0,z:0};
  /** The place k (0..1) along a way from a to b. */
  const along=(a,w,b,k,out=on)=>{
    if (w.path) return walk(w.path,b,k,out);
    const q=1-k,i=q*q*q,j=3*q*q*k,l=3*q*k*k,m=k*k*k,{one,two}=w;
    out.x=i*a.x+j*one.x+l*two.x+m*b.x;out.y=i*a.y+j*one.y+l*two.y+m*b.y;out.z=i*a.z+j*one.z+l*two.z+m*b.z;
    return out;
  };
  /** The place k (0..1) of a searched path, its corners rounded; its end goes along with b. */
  function walk(path,b,k,out) {
    const all=path.at(-1),far=Math.min(.7,k*all.at,(1-k)*all.at);
    let x=0,y=0,z=0;
    for (const o of [-1,-.5,0,.5,1]) {
      const at=k*all.at+o*far;
      let i=1;
      while (i<path.length-1 && path[i].at<at) i++;
      const p=path[i-1],q=path[i],m=q.at>p.at?(at-p.at)/(q.at-p.at):1;
      x+=p.x+(q.x-p.x)*m;y+=p.y+(q.y-p.y)*m;z+=p.z+(q.z-p.z)*m;
    }
    out.x=x/5+(b.x-all.x)*k;out.y=y/5+(b.y-all.y)*k;out.z=z/5+(b.z-all.z)*k;
    return out;
  }
  const free=(a,b)=>{
    const d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),n=Math.ceil(d/.6);
    for (let i=1;i<n;i++) {on.x=a.x+(b.x-a.x)*i/n;on.y=a.y+(b.y-a.y)*i/n;on.z=a.z+(b.z-a.z)*i/n;if (leaves(on,.3)) return false;}
    return space(a,b,.15,false)===1;
  };
  /** Through the gaps of a dense wood, from a to b: a path of points with the metres to each, or null. */
  function search(a,b) {
    const known=new Map(),open=[],rest=(x,y,z)=>Math.hypot(b.x-x,b.y-y,b.z-z);
    const push=q=>{let i=open.length;open.push(q);while (i) {const u=(i-1)>>1;if (open[u].f<=q.f) break;open[i]=open[u];i=u;}open[i]=q;};
    const pop=()=>{
      const top=open[0],q=open.pop(),n=open.length;
      if (n) {let i=0;for (;;) {let c=i*2+1;if (c>=n) break;if (c+1<n && open[c+1].f<open[c].f) c++;if (open[c].f>=q.f) break;open[i]=open[c];i=c;}open[i]=q;}
      return top;
    };
    const first={x:a.x,y:a.y,z:a.z,i:0,j:0,k:0,g:0,f:0,from:null,done:false};
    known.set('0,0,0',first);push(first);
    for (let n=0;open.length && n<MOST;) {
      const p=pop();
      if (p.done) continue;
      p.done=true;n++;
      if (rest(p.x,p.y,p.z)<CELL*2 && free(p,b)) {
        const all=[{x:b.x,y:b.y,z:b.z}];
        for (let q=p;q;q=q.from) all.push(q);
        all.reverse();
        // Straight from point to point as far as it is clear.
        const path=[{x:a.x,y:a.y,z:a.z,at:0}];
        for (let i=0;i<all.length-1;) {
          let t=Math.min(all.length-1,i+24);
          while (t>i+1 && !free(all[i],all[t])) t--;
          const q=all[t],l=path.at(-1);path.push({x:q.x,y:q.y,z:q.z,at:l.at+Math.hypot(q.x-l.x,q.y-l.y,q.z-l.z)});i=t;
        }
        return path;
      }
      for (const [i,j,k,d] of NEXT) {
        const id=`${p.i+i},${p.j+j},${p.k+k}`,g=p.g+d;
        let q=known.get(id);
        if (q===null || q && (q.done || q.g<=g)) continue;
        if (!q) {
          q={x:p.x+i*CELL,y:p.y+j*CELL,z:p.z+k*CELL,i:p.i+i,j:p.j+j,k:p.k+k,done:false};
          if (q.y<(view.groundAt(q.x,q.z,q.y+1)?.y ?? -Infinity)+.9 || leaves(q,.45)) {known.set(id,null);continue;}
        }
        if (!free(p,q)) continue;
        known.set(id,q={...q,g,f:g+1.4*rest(q.x,q.y,q.z),from:p});push(q);
      }
    }
    return null;
  }
  /** Finds the way from a to b that meets neither leaves nor walls: straight where it can be, else over or round them. -> how much it still meets; most: a way that meets so much is none. */
  function way(a,b,w,most=Infinity) {
    w.path=null;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dz) || 1,n=Math.max(8,Math.min(30,Math.ceil(Math.hypot(l,dy)/1.1)));
    const floor=(view.groundAt((a.x+b.x)/2,(a.z+b.z)/2)?.y ?? Math.min(a.y,b.y)-1.6)+1.5,sink=(floor-(a.y+b.y)/8)*4/3;
    const bend=({up,side,steep,low=false})=>{
      const e=steep?.04:1/3,lift=up*4/3,sx=-dz/l*side*4/3,sz=dx/l*side*4/3;
      w.one.x=a.x+dx*e+sx;w.one.y=a.y+dy*e+lift;w.one.z=a.z+dz*e+sz;
      w.two.x=b.x-dx*e+sx;w.two.y=b.y-dy*e+lift;w.two.z=b.z-dz*e+sz;
      if (low) w.one.y=w.two.y=sink;
    };
    let best=most,taken=WAYS[0];
    for (const o of WAYS) {
      // A short step needs no great detour.
      if (o.up>10+l || Math.abs(o.side)>4+l) continue;
      bend(o);
      let bad=0;
      was.x=a.x;was.y=a.y;was.z=a.z;
      for (let i=1;i<=n && bad<best;i++) {
        along(a,w,b,i/n);
        if (i<n && leaves(on,.25)) bad++;
        else if (space(was,on,.15,false)<1) bad+=3;
        was.x=on.x;was.y=on.y;was.z=on.z;
      }
      // A way that seems clear is looked at twice as closely: a strand of hedge is thinner than the steps.
      if (!bad) for (let i=1;i<=n*2+1;i+=2) {along(a,w,b,i/(n*2+2));if (leaves(on,.25)) bad++;}
      if (bad<best) {best=bad;taken=o;}
      if (!bad) break;
    }
    // Nothing simple is clear: looked for once, when it sets out, and never while the ball flies.
    if (best && most===Infinity && (w.path=search(a,b))) {w.long=w.path.at(-1).at;return 0;}
    bend(taken);
    w.long=0;was.x=a.x;was.y=a.y;was.z=a.z;
    for (let i=1;i<=10;i++) {along(a,w,b,i/10);w.long+=Math.hypot(on.x-was.x,on.y-was.y,on.z-was.z);was.x=on.x;was.y=on.y;was.z=on.z;}
    return best;
  }
  const into={crown:null},to={x:0,y:0,z:0};
  let round=1;
  /**
   * Keeps a moving eye out of leaves: it slides round the crown it would enter, goes over it, or waits where it was, which was clear.
   * p: where it wants to be, changed in place; before: where it is.
   */
  function keepOut(p,before,pad=.35) {
    if (!leaves(p,pad,into)) return false;
    const step=Math.hypot(p.x-before.x,p.y-before.y,p.z-before.z),fine=q=>!leaves(q,pad) && space(before,q,.2)===1;
    to.x=p.x;to.y=p.y;to.z=p.z;
    // Round it, as far as it would have gone, on the side it is on already.
    for (let i=0;i<3 && into.crown;i++) {
      const c=into.crown,x=before.x-c.x,z=before.z-c.z,l=Math.hypot(x,z),r=Math.max(l,wide(c,to.y)+pad+.02),turn=x*(p.z-c.z)-z*(p.x-c.x);
      if (Math.abs(turn)>.02*l) round=Math.sign(turn);
      const a=(l>.05?Math.atan2(z,x):0)+round*Math.min(1,step/r);
      to.x=c.x+Math.cos(a)*r;to.z=c.z+Math.sin(a)*r;
      into.crown=null;
      if (!leaves(to,pad,into)) break;
    }
    if (Math.hypot(to.x-before.x,to.y-before.y,to.z-before.z)<=step*1.6+.4 && fine(to)) {p.x=to.x;p.y=to.y;p.z=to.z;return true;}
    to.x=before.x;to.y=before.y+Math.max(.04,step);to.z=before.z;
    if (fine(to)) {p.y=to.y;p.x=to.x;p.z=to.z;return true;}
    if (!leaves(before,pad*.5)) {p.x=before.x;p.y=before.y;p.z=before.z;}
    return true;
  }
  return {leaves,space,cover,way,along,keepOut};
}
