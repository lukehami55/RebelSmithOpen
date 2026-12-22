// What there is to save about a pin, read from the finished world: the homes, where on each of them fire can sit, and the places along
// the street from which the bucket sees them. Nothing here knows any one place; a block without hydrants, trees or a street still plays.
import {keyOf,ringArea,ringGap} from '../../world/destruction.js';
import {clamp,wrap} from '../../game/core/math.js';

const SHARES=[.8,1.2,.65,.4,.25],LOOK=48,EYES=[9.5,7.5,12,6,15],OVER=34,FLAT=.96;
/** What a picture all of blank wall and roof is marked down by. */
const DULL=4;
const NEVER=/^(canopy|tank|parking|wreck|water_tower|silo|greenhouse|bleachers|stadium)$/,SMALL=/^(garage|shed|strip-garage)$/;
/** Where the eye rides while the engine drives: over the cab, under the wires. */
export const STOWED=4.5;

/** A length of road the engine may drive, from lanes end to end: {length, at(s)->{x,y,z,dx,dz}}. points: [x,y,z]. Pure. */
export function roadOf(points) {
  const line=points.filter((p,i)=>!i || Math.hypot(p[0]-points[i-1][0],p[2]-points[i-1][2])>.05),run=[0];
  for (let i=1;i<line.length;i++) run.push(run[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][2]-line[i-1][2]));
  const length=run.at(-1) ?? 0;
  function at(s) {
    s=clamp(s,0,length);
    let lo=0,hi=run.length-1;
    while (hi-lo>1) {const m=lo+hi>>1;if (run[m]<=s) lo=m;else hi=m;}
    const a=line[lo],b=line[hi] ?? a,l=run[hi]-run[lo] || 1,k=(s-run[lo])/l;
    return {x:a[0]+(b[0]-a[0])*k,y:a[1]+(b[1]-a[1])*k,z:a[2]+(b[2]-a[2])*k,dx:(b[0]-a[0])/l,dz:(b[2]-a[2])/l};
  }
  return {length,points:line,at};
}

/** The lane through or beside a point carried on both ways, always the straightest way on, for up to `reach` metres each way. Pure. */
export function carryOn(lanes,lane,reach=130) {
  const byId=new Map(lanes.map(l=>[l.id,l])),before=new Map();
  for (const l of lanes) for (const n of l.next ?? []) {const id=n?.id ?? n;if (!before.has(id)) before.set(id,[]);before.get(id).push(l);}
  const way=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[2]-p[2]) || 1;return [(q[0]-p[0])/l,(q[2]-p[2])/l];};
  const first=l=>way(l.points[0],l.points[1]),last=l=>way(l.points.at(-2),l.points.at(-1)),span=l=>l.points.reduce((s,p,i)=>i?s+Math.hypot(p[0]-l.points[i-1][0],p[2]-l.points[i-1][2]):0,0);
  const used=new Set([lane]),chain=[lane];
  for (const forward of [true,false]) {
    let at=lane,run=0;
    while (run<reach) {
      const mine=forward?last(at):first(at);
      const list=(forward?(at.next ?? []).map(n=>byId.get(n?.id ?? n)):before.get(at.id) ?? []).filter(l=>l && !l.gone && !used.has(l) && l.points.length>1);
      let best=null,most=.82;
      for (const l of list) {const w=forward?first(l):last(l),k=w[0]*mine[0]+w[1]*mine[1];if (k>most) {most=k;best=l;}}
      if (!best) break;
      used.add(best);run+=span(best);at=best;
      if (forward) chain.push(best);else chain.unshift(best);
    }
  }
  return chain.flatMap(l=>l.points);
}

/** Up to n of a list, spread: each taken is the one best by worth among those at least `gap` from all taken. Pure. */
export function spaced(list,n,gap,worth=()=>0) {
  const left=list.slice().sort((a,b)=>worth(b)-worth(a)),out=[];
  for (const p of left) {
    if (out.length>=n) break;
    if (out.every(q=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>=gap)) out.push(p);
  }
  return out;
}

/**
 * The windows of a big building's wall, which are drawn by its shader on a grid and are nowhere on record: read back from a triangle of
 * that wall, whose uv counts bays across and metres up. hit: {mesh,tri} of a 'bldgFacade' mesh. [{x,y,z,w,h}], at most as high as `top`. Pure.
 */
export function panesOf({mesh:{index,position,uv,extra},tri},top=Infinity) {
  const [a,b,c]=[0,1,2].map(k=>index[tri*3+k]),[floorH,height,bay,code]=extra.aFacade.array.slice(a*4,a*4+4),style=Math.floor(code/256)%16,out=[];
  if (style===6 || style>8) return out; // a parking deck, a walkway, a stand: no rooms behind
  const at=(i,k)=>position[i*3+k],u=i=>uv[i*2],v=i=>uv[i*2+1],du1=u(b)-u(a),dv1=v(b)-v(a),du2=u(c)-u(a),dv2=v(c)-v(a),det=du1*dv2-du2*dv1;
  if (Math.abs(det)<1e-9) return out;
  const across=[0,1,2].map(k=>((at(b,k)-at(a,k))*dv2-(at(c,k)-at(a,k))*dv1)/det),up=[0,1,2].map(k=>((at(c,k)-at(a,k))*du1-(at(b,k)-at(a,k))*du2)/det);
  const us=[u(a),u(b),u(c)],from=Math.round(Math.min(...us)),to=Math.round(Math.max(...us)),rows=Math.floor(height/floorH+.02);
  // As the shader cuts them: [sill, head, share of the bay].
  const [lo,hi,share]={1:[.86,Math.min(2.65,floorH-.5),.72],2:[.92,Math.min(2.75,floorH-.55),.9],3:[.4,floorH-.4,.9],4:[.4,floorH-.4,.8],5:[.75,floorH-.45,.82],7:[.62,2.2,1.7/bay],8:[.03,2.25,1.9/bay]}[style] ?? [.82,2.3,(bay>3.4?1.9:1.24)/bay];
  for (let row=0;row<rows;row++) for (let col=from;col<to;col++) {
    const du=col+.5-u(a),dv=row*floorH+(lo+hi)/2-v(a),p=[0,1,2].map(k=>at(a,k)+across[k]*du+up[k]*dv);
    if (p[1]<top) out.push({x:p[0],y:p[1],z:p[2],w:Math.min(3.2,share*bay),h:hi-lo});
  }
  return out;
}
/** Half of what one picture holds across, with a margin that keeps a fire whole (radians). */
const FIELD=.58;
/**
 * The middle of a view: from the way that takes in most, round to the weight of what is in it, as far as all of that stays in.
 * list: [{yaw,worth}]. Pure.
 */
export function centred(list,yaw,half=FIELD) {
  const held=list.filter(s=>s.worth>0 && Math.abs(wrap(s.yaw-yaw))<=half+1e-9).map(s=>({a:wrap(s.yaw-yaw),worth:s.worth}));
  if (!held.length) return yaw;
  const mean=held.reduce((n,s)=>n+s.a*s.worth,0)/held.reduce((n,s)=>n+s.worth,0),lo=Math.min(...held.map(s=>s.a)),hi=Math.max(...held.map(s=>s.a));
  return yaw+clamp(mean,hi-half,lo+half);
}
/**
 * Which few trees to take away so that most comes into view. list: [{over:Set of trees before it, size}]. A tree goes for what it hides
 * together with those already gone; none that hides next to nothing. [{tree,worth}]. Pure.
 */
export function inTheWay(list,most=3,least=1.9) {
  const out=[],gone=new Set();
  while (out.length<most) {
    const hides=new Map();
    for (const {over,size} of list) {
      const left=[...over].filter(t=>!gone.has(t));
      for (const t of left) hides.set(t,(hides.get(t) ?? 0)+size/left.length);
    }
    let best=null,worth=least;
    for (const [t,k] of hides) if (k>worth) {worth=k;best=t;}
    if (!best) break;
    gone.add(best);out.push({tree:best,worth});
  }
  return out;
}
/** The way to look that has most worth within one picture, not more than half a right angle from `middle`. list: [{yaw,worth}]. Pure. */
export function bestWay(list,middle,half=FIELD) {
  let best=middle,top=0;
  for (let a=-.78;a<=.79;a+=.06) {
    const k=list.reduce((n,s)=>n+(Math.abs(wrap(s.yaw-middle-a))<=half?s.worth:0),0)*(1-.12*Math.abs(a));
    if (k>top+1e-6) {top=k;best=middle+a;}
  }
  return best;
}

/**
 * Stands along the road, in the order the engine comes to them: up to `most`, each far enough on from the last to show something new.
 * list: [{s,worth,ids:Set}]. Pure.
 */
export function chooseStands(list,most=4,{gap=17,least=.45}={}) {
  if (!list.length) return [];
  const out=[list.reduce((a,b)=>b.worth>a.worth?b:a)];
  while (out.length<most) {
    let best=null,top=0;
    for (const c of list) {
      // Far enough on to show something new, near enough that the drive there is a breath and not a wait.
      const ways=out.map(o=>Math.abs(o.s-c.s));
      if (Math.min(...ways)<gap || Math.min(...ways)>60 || c.worth<out[0].worth*least) continue;
      const fresh=[...c.ids].filter(id=>!out.some(o=>o.ids.has(id))).length;
      // Homes not yet in any view count most; a stand that shows nothing new is worth the drive only if it sees as well as the best.
      const k=c.worth*(fresh?.6+.25*Math.min(3,fresh):.3);
      if (k>top) {top=k;best=c;}
    }
    if (!best || top<out[0].worth*least*.5) break;
    out.push(best);
  }
  // Two views make three acts only by going back: a third that is not quite as good is better than that.
  if (out.length===2 && least>.3 && gap>11) return chooseStands(list,most,{gap,least:.3});
  // One view for four minutes is a dull round: where there is no second as good, one a few steps on will do.
  if (out.length<2 && gap>11) return chooseStands(list,2,{gap:11,least:.25});
  return out.sort((a,b)=>a.s-b.s);
}

/** Where most homes stand close together within `reach` of the pin, nearer first: {x,z,n}, or null. A road close by is worth a home. list: [{x,z,way}]. Pure. */
export function thickest(list,reach=360) {
  let best=null,top=0;
  for (const h of list) {
    const off=Math.hypot(h.x,h.z);
    if (off>reach) continue;
    const near=list.filter(o=>Math.hypot(o.x-h.x,o.z-h.z)<42),k=Math.min(8,near.length)-off*.004-(h.way?0:1.2);
    if (k>top) {top=k;best={x:near.reduce((s,o)=>s+o.x,0)/near.length,z:near.reduce((s,o)=>s+o.z,0)/near.length,n:near.length};}
  }
  return best;
}
/** Everything in the loaded world that could be a home, and whether a road an engine can drive runs close by: for thickest(). */
export const homesOf=world=>{const lanes=drivable(world);return [...world.tiles.values()].flatMap(t=>t.meta?.buildings?.structures ?? []).filter(s=>!NEVER.test(s.kind) && s.height>=2 && ringArea(s.ring)>24).map(s=>({x:s.ring.reduce((n,p)=>n+p[0],0)/s.ring.length,z:s.ring.reduce((n,p)=>n+p[1],0)/s.ring.length}))
  .map(h=>({...h,way:lanes.some(l=>offLane(l,h.x,h.z)<48)}));};
/** Metres from a lane to a point. */
function offLane({points},x,z) {
  let d=Infinity;
  for (let i=1;i<points.length;i++) {const a=points[i-1],b=points[i],ux=b[0]-a[0],uz=b[2]-a[2],k=clamp(((x-a[0])*ux+(z-a[2])*uz)/(ux*ux+uz*uz || 1),0,1);d=Math.min(d,Math.hypot(a[0]+ux*k-x,a[2]+uz*k-z));}
  return d;
}
const drivable=world=>[...(world.network.lanes ?? [])].filter(l=>!l.gone && l.points?.length>1 && !/^(footway|path|cycleway|steps|track_rail)$/.test(l.cls ?? ''));

/** Parts that share one map id are one building to the destruction rules, known by the first of them: it is counted once, as that part. Pure. */
export const isNew=(homes,b,s)=>b.ring===s.ring && !homes.some(h=>h.b.id===b.id);

/**
 * Surveys a place a slice at a time: run the generator until it returns {units, stands, road, hazards, hydrants}, or null when there is
 * nothing that could burn. build: destruct.build; pieces: destruct.pieces; fleet for parked cars.
 */
export function* survey({world,view,arena,destruct,fleet,random,centre={x:0,z:0},clearTree=null}) {
  const {build,pieces}=destruct,homes=[];
  const down=(x,z,top)=>view.raycast(x,top,z,0,-1,0,top+200,{posts:false,ground:false,sheer:false});
  for (const tile of world.tiles.values()) for (const s of tile.meta?.buildings?.structures ?? []) {
    const d=ringGap(s.ring,centre.x,centre.z),area=ringArea(s.ring);
    if (d>150 || area<14 || s.height<2 || NEVER.test(s.kind)) continue;
    const c=tile.colliders.find(c=>!c.gone && (c.kind ?? 'building')==='building' && keyOf(c)===s.id),b=c && build.buildingOf(c);
    if (b && isNew(homes,b,s)) homes.push({b,d,area,small:SMALL.test(s.kind) || area<42,x:b.x,z:b.z,seats:null});
  }
  const above=s=>view.raycast(s.x+s.nx*.16,s.y,s.z+s.nz*.16,0,1,0,6,{posts:false,ground:false})?.t ?? 2.4;
  yield;
  /** The window or door itself at a place in a wall, by the mesh that draws it: {x,y,z,w,h}, or null. */
  function openingAt(x,y,z,nx,nz) {
    const hit=view.raycast(x+nx*.7,y,z+nz*.7,-nx,0,-nz,1.4,{posts:false,ground:false,sheer:false}),m=hit?.mesh,size=m?.extra?.aOpen?.array;
    if (hit?.material!=='bldgOpening' || !size || !(hit.tri>=0)) return null;
    const v=[0,1,2].map(k=>m.index[hit.tri*3+k]),mid=k=>{const a=v.map(i=>m.position[i*3+k]);return (Math.min(...a)+Math.max(...a))/2;};
    return {x:mid(0),y:mid(1),z:mid(2),w:size[v[0]*4],h:size[v[0]*4+1]};
  }
  // --- where on a home fire can sit ---
  function seatsOf(h) {
    if (h.seats) return h.seats;
    const {b}=h,out=[],top=b.box[4]+6,high=Math.min(b.roof,b.base+OVER),ring=b.ring;
    const w=b.windows ?? [];
    for (let k=0;k<w.length;k+=3) {
      if (w[k+1]>high+1) continue;
      const [nx,nz]=build.wallNormal(b,w[k],w[k+2]);
      // Where its mesh says how large it is, its fire fills it; one as high as a door burns from the floor up.
      const o=openingAt(w[k],w[k+1],w[k+2],nx,nz);
      if (o && o.w>.5 && o.h>.6) {out.push({kind:'window',x:o.x,y:o.y,z:o.z,nx,ny:0,nz,wide:clamp(o.w*1.05,1.2,4.6),foot:o.h>1.9?o.h/2:0,pane:{w:o.w,h:o.h}});continue;}
      // Else the middle of something low is a door, a garage's above all: its fire stands on the ground before it.
      const low=b.height<14 && w[k+1]-b.base<1.42;
      out.push({kind:'window',x:w[k],y:w[k+1],z:w[k+2],nx,ny:0,nz,wide:low?2.2:b.height>12?1.9:1.5,foot:low?w[k+1]-b.base-.06:0});
    }
    const tall=b.roof-b.base>OVER+4;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const p=ring[j],q=ring[i],l=Math.hypot(q[0]-p[0],q[1]-p[1]);
      if (l<2.6) continue;
      const n=Math.max(1,Math.round(l/5.2)),mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,[nx,nz]=build.wallNormal(b,mx,mz);
      if (b.height>7.5) {
        const hit=view.raycast(mx+nx*1.2,b.base+Math.min(7.2,b.height*.75),mz+nz*1.2,-nx,0,-nz,2.6,{posts:false,ground:false,sheer:false});
        if (hit?.material==='bldgFacade' && hit.mesh && hit.tri>=0) for (const p of panesOf(hit,high)) out.push({kind:'window',x:p.x,y:p.y,z:p.z,nx,ny:0,nz,wide:Math.max(1.5,p.w*1.15),pane:p});
      }
      for (let k=0;k<n;k++) {
        const t=(k+.5)/n,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;
        if (!tall) {
          // A parapet stands higher than the roof behind it, and is thin: the fire stands on its top, not in the gutter it hides.
          const g=down(x-nx*.3,z-nz*.3,top),lip=[.04,.12,.2].map(k=>down(x-nx*k,z-nz*k,top)).filter(Boolean).reduce((a,q)=>!a || q.y>a.y?q:a,null),high=g && lip && lip.y>g.y+.2 && lip.y<g.y+2.6;
          if (g && g.y>b.base+1.9 && g.y<b.roof+5) out.push({kind:'eave',x:x+nx*.1,y:(high?lip.y:g.y)-.15,z:z+nz*.1,nx,ny:0,nz,wide:Math.min(4.2,l/n*.85),lip:Boolean(high),slope:!high && g.ny>.3?Math.max(0,(g.nx*nx+g.nz*nz)/g.ny):0});
        }
        // No windows on record: a door or a vent in the wall will do.
        if (!w.length) out.push({kind:'window',x,y:b.base+Math.min(1.5,b.height*.5),z,nx,ny:0,nz,wide:1.5,blank:true});
      }
    }
    if (!tall) {
      const [x0,,z0,x1,,z1]=b.box,step=Math.max(3.2,Math.sqrt((x1-x0)*(z1-z0)/40));
      for (let x=x0+step*.5;x<x1;x+=step) for (let z=z0+step*.5;z<z1;z+=step) {
        const g=down(x,z,top);
        if (g && g.ny>.3 && g.y>b.base+1.9 && g.kind!=='tree' && ringGap(ring,x,z)<.1 && even(g)) out.push({kind:'roof',x:g.x,y:g.y,z:g.z,nx:g.nx,ny:g.ny,nz:g.nz,wide:2.8});
      }
    }
    return h.seats=out;
  }
  /** Plain roof round a point: not a chimney, a vent or the very ridge, where a patch of fire would hang in the air. */
  function even(g) {
    for (const [dx,dz] of [[.8,0],[-.8,0],[0,.8],[0,-.8]]) {
      const q=down(g.x+dx,g.z+dz,g.y+4);
      if (!q || Math.abs(q.y-(g.y-(g.nx*dx+g.nz*dz)/g.ny))>.3) return false;
    }
    return true;
  }
  // --- what the bucket can see ---
  const leafy=(ex,ey,ez,dx,dy,dz,d)=>{let n=0;for (let t=2.5;t<d-1.2;t+=1.3) if (arena.env.leaves(ex+dx*t,ey+dy*t,ez+dz*t) && ++n>1) return true;return false;};
  function sees(e,s) {
    const dx=s.x+s.nx*.3-e.x,dy=s.y+(s.ny>.3?.5:.1)-e.y,dz=s.z+s.nz*.3-e.z,d=Math.hypot(dx,dy,dz);
    // A front seen all but edge on shows its fire as a thin leaning tongue.
    if (d>LOOK+14 || dx*s.nx+dy*s.ny+dz*s.nz>(s.kind==='roof'?-.12:-.2)*d) return false;
    const hit=view.raycast(e.x,e.y,e.z,dx/d,dy/d,dz/d,d-.35,{sheer:false,ground:false});
    return !hit && !leafy(e.x,e.y,e.z,dx/d,dy/d,dz/d,d);
  }
  /** The trees whose crowns lie on the line from the eye to a seat; none when a wall is in the way, or it is turned away. */
  function crownsTo(e,s) {
    const dx=s.x+s.nx*.3-e.x,dy=s.y+.2-e.y,dz=s.z+s.nz*.3-e.z,d=Math.hypot(dx,dy,dz),out=new Set();
    if (d>LOOK+14 || dx*s.nx+dy*s.ny+dz*s.nz>-.12*d || view.raycast(e.x,e.y,e.z,dx/d,dy/d,dz/d,d-.35,{sheer:false,ground:false,posts:false})) return out;
    for (let t=2;t<d-.6;t+=1) for (const c of view.solids.crowns(e.x+dx/d*t,e.z+dz/d*t,.1,crowns)) {
      const foot=c.gy ??= view.groundAt(c.x,c.z)?.y ?? 0;
      if (Math.hypot(e.x+dx/d*t-c.x,e.z+dz/d*t-c.z)/c.r<1 && Math.abs(e.y+dy/d*t-foot-c.h*.58)<c.h*.46) out.add(c);
    }
    return out;
  }
  const crowns=[];
  /** Share of the picture that way which is covered by leaves close to the bucket, or by a wall on which nothing can burn. */
  function hidden(e,yaw,seen) {
    let n=0,all=0;
    const live=new Set(seen.filter(v=>v.seats.some(s=>showing(s)===1)).map(v=>v.h.b.id)),far=Math.max(20,seen.reduce((m,v)=>Math.max(m,v.d),0));
    for (let a=-.6;a<.61;a+=.12) for (const p of [-.02,-.16,-.3]) {
      const dx=Math.sin(yaw+a)*Math.cos(p),dy=Math.sin(p),dz=Math.cos(yaw+a)*Math.cos(p),w=Math.abs(a)<.3?1.7:1;
      all+=w;
      // A crown between the bucket and the homes splits the picture, however far off it stands.
      if (leafy(e.x,e.y,e.z,dx,dy,dz,far)) {n+=w*1.25;continue;}
      const c=view.raycast(e.x,e.y,e.z,dx,dy,dz,19,{sheer:false,posts:false,ground:false})?.collider;
      if (c && !live.has(keyOf(c))) n+=w;
    }
    return Math.min(1,n/all);
  }
  /**
   * How much of the picture is taken up by nothing: bare roof, or wall without a window, where no fire will stand, the more so the nearer
   * it is. 0 a street and the fronts along it, 1 all of it one blank slab.
   */
  function blank(e,yaw,seen,tilt=-.17) {
    const live=seen.flatMap(v=>v.seats),byId=new Map(homes.map(h=>[h.b.id,h]));
    let n=0,all=0;
    for (let a=-.66;a<.67;a+=.12) for (let p=-.42;p<.3;p+=.12) {
      const q=Math.cos(tilt+p),dx=Math.sin(yaw+a)*q,dy=Math.sin(tilt+p),dz=Math.cos(yaw+a)*q,w=1.25-Math.abs(a)*.6;
      all+=w;
      const hit=view.raycast(e.x,e.y,e.z,dx,dy,dz,62,{posts:false,sheer:false}),c=hit?.collider;
      if (!c || (c.kind ?? 'building')!=='building' && !/parking|canopy|garage|deck/.test(c.kind)) continue;
      const x=e.x+dx*hit.t,y=e.y+dy*hit.t,z=e.z+dz*hit.t,roof=hit.ny>.6,close=(s,d)=>Math.abs(s.x-x)<d && Math.abs(s.z-z)<d && Math.abs(s.y-y)<d;
      const burns=live.some(s=>roof?s.kind!=='window' && close(s,3.6):s.kind!=='roof' && close(s,3.8)),home=byId.get(keyOf(c));
      const dull=burns?roof?hit.ny>FLAT?.5:.25:0:roof?1:home && home.seats?.some(s=>s.kind==='window' && !s.blank && s.nx*hit.nx+s.nz*hit.nz>.9 && close(s,4.6))?.12:/Opening|Facade|Glass/.test(hit.material ?? '')?.2:.85;
      n+=w*dull*clamp(1.5-hit.t/44,.2,1);
    }
    return n/all;
  }
  const wires=[];
  /** Open air round the bucket, and on its way up from the cab. */
  function clear(x,z,floor,high) {
    for (const c of view.colliders(x,z,1.7)) if (!c.gone && c.kind!=='car' && c.y1>floor+STOWED-1.6 && c.y0<floor+high+1.6) return false;
    for (let y=floor+STOWED-1;y<=floor+high+1.2;y+=1.4) for (const [ox,oz] of [[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]]) if (arena.env.leaves(x+ox,y,z+oz)) return false;
    wires.length=0;
    view.solids.wires(x-1.5,floor+STOWED-.6,z-1.5,x+1.5,floor+high+1.4,z+1.5,wires);
    return !wires.length;
  }
  // --- along the street ---
  const lanes=drivable(world),near=[];
  for (const l of lanes) {
    const d=offLane(l,centre.x,centre.z);
    if (d<95) near.push({l,d:d+(/service|alley|track/.test(l.cls ?? '') || l.service?28:0)+(/motorway|trunk/.test(l.cls ?? '')?60:0)});
  }
  near.sort((a,b)=>a.d-b.d);
  const roads=[],drawn=new Set();
  for (const {l,d} of near) {
    if (roads.length>=4) break;
    if (drawn.has(l.id)) continue;
    const points=carryOn(lanes,l).map(p=>[p[0],view.floorAt(p[0],p[2],p[1]===p[1] && p[1]!==undefined?p[1]+1:undefined)?.y ?? p[1] ?? 0,p[2]]);
    for (const o of near) if (o.l.points.every(p=>points.some(q=>Math.hypot(q[0]-p[0],q[2]-p[2])<7))) drawn.add(o.l.id);
    roads.push({...roadOf(points),off:d});
    yield;
  }
  // No road at all: it has driven onto the open ground beside the homes, along whatever line is longest clear.
  if (!roads.length) {
    const fields=[];
    for (let a=0;a<Math.PI;a+=Math.PI/10) for (const off of [-36,-26,-17,17,26,36]) {
      const dx=Math.sin(a),dz=Math.cos(a),ox=centre.x+dz*off,oz=centre.z-dx*off,line=[];
      for (const way of [1,-1]) {
        for (let s=way>0?0:-4,was=null;Math.abs(s)<=56;s+=4*way) {
          const x=ox+dx*s,z=oz+dz*s,g=view.floorAt(x,z);
          if (!g || (g.ny ?? 1)<.95 || view.waterAt(x,z) || was!==null && Math.abs(g.y-was)>.55 || view.colliders(x,z,3).some(c=>!c.gone && c.y1>g.y+.4 && c.y0<g.y+4)) break;
          was=g.y;
          if (way>0) line.push([x,g.y,z]);else line.unshift([x,g.y,z]);
        }
      }
      if (line.length>9) fields.push({line,off:60-line.length*2+Math.abs(Math.abs(off)-24)*.5});
    }
    yield;
    for (const f of fields.sort((p,q)=>p.off-q.off).slice(0,4)) roads.push({...roadOf(f.line),off:f.off});
  }
  if (!roads.length) {
    const p=arena.openNear(centre.x,centre.z,0),h=homes.slice().sort((a,b)=>a.d-b.d)[0],dx=h?h.z-p.z:1,dz=h?p.x-h.x:0,l=Math.hypot(dx,dz) || 1;
    roads.push({...roadOf([-9,0,9].map(k=>{const x=p.x+dx/l*k,z=p.z+dz/l*k;return [x,view.floorAt(x,z)?.y ?? p.y,z];})),off:0});
  }
  const spots=[];
  for (const road of roads) {
    let quick=[];
    for (let s=6;s<road.length-5;s+=4.5) {
      const p=road.at(s);
      if (Math.hypot(p.x-centre.x,p.z-centre.z)>125) continue;
      for (const side of [1,-1]) {
        // Right hand of the way it drives is (-dz, dx).
        const rx=-p.dz*side,rz=p.dx*side;
        let worth=0;
        for (const h of homes) {
          const dx=h.x-p.x,dz=h.z-p.z,d=Math.max(4,ringGap(h.b.ring,p.x,p.z)),l=Math.hypot(dx,dz) || 1;
          if (d>LOOK || (dx*rx+dz*rz)/l<.3) continue;
          worth+=(h.small?.25:1)*clamp(1.35-Math.abs(d-19)/34,.1,1.3);
        }
        if (worth>.2) quick.push({road,s,side,p,rx,rz,worth:worth-road.off*.004-Math.hypot(p.x-centre.x,p.z-centre.z)*.006});
      }
    }
    quick.sort((a,b)=>b.worth-a.worth);
    spots.push(...spacedBy(quick,14));
    yield;
  }
  function spacedBy(list,n) {const out=[];for (const q of list) {if (out.length>=n) break;if (out.every(o=>o.side!==q.side || Math.abs(o.s-q.s)>=8)) out.push(q);}return out;}
  spots.sort((a,b)=>b.worth-a.worth);
  const found=[];
  for (const q of spots.slice(0,34)) {
    let best=null;
    for (const high of EYES) {
      if (best && best.worth>7 && best.bare<.12) break;
      // The ladder leans away from the homes, so that more of them fits the view, or out over them past a tree.
      for (const out of [-4.5,-1.5,3]) {
        const x=q.p.x+q.rx*out,z=q.p.z+q.rz*out,floor=q.p.y;
        if (!clear(x,z,floor,high)) continue;
        const e={x,y:floor+high,z},seen=[];
        for (const h of homes) {
          const dx=h.x-x,dz=h.z-z,d=ringGap(h.b.ring,x,z);
          if (d>LOOK || d<6 || (dx*q.rx+dz*q.rz)/(Math.hypot(dx,dz) || 1)<.18) continue;
          const big=h.b.height>7.5 && h.area>160,list=spaced(seatsOf(h).filter(s=>(s.x-x)*q.rx+(s.z-z)*q.rz>2),16,big?3:1.8,s=>-Math.hypot(s.x-x,s.y-e.y,s.z-z)+(s.kind==='window'?big?9:1:0)).filter(s=>sees(e,s));
          if (list.length>=(h.small?2:3)) seen.push({h,seats:list,d});
        }
        // All of it has to fit one picture: the way to look that takes in most, and only what lies that way.
        const worthOf=s=>(s.h.small?.4:1)*showing(s.s)*clamp(1.5-Math.abs(s.h.away-18)/17,.12,1.2);
        const ways=seen.flatMap(v=>(v.h.away=v.d,v.seats.map(s=>({h:v.h,s,yaw:Math.atan2(s.x-x,s.z-z)})))).map(s=>({yaw:s.yaw,worth:worthOf(s)})),yaw=centred(ways,bestWay(ways,Math.atan2(q.rx,q.rz)));
        for (const v of seen) v.seats=v.seats.filter(s=>Math.abs(wrap(Math.atan2(s.x-x,s.z-z)-yaw))<=FIELD);
        for (let i=seen.length-1;i>=0;i--) if (seen[i].seats.length<(seen[i].h.small?2:3)) seen.splice(i,1);
        // A home counts for how much of it shows, how near the best distance it is and how near the middle of the picture it lies.
        // Two or three close by are worth more than a whole row far off.
        let worth=seen.length?seen.map(v=>{
          const c=((v.h.x-x)*Math.sin(yaw)+(v.h.z-z)*Math.cos(yaw))/(Math.hypot(v.h.x-x,v.h.z-z) || 1);
          return (v.h.small?.4:1)*Math.min(1,v.seats.reduce((k,s)=>k+showing(s),0)/7)*clamp(1.5-Math.abs(v.d-18)/17,.12,1.2)*clamp(.35+c*.8,.4,1);
        }).sort((a,b)=>b-a).reduce((n,k,i)=>n+k*(SHARES[i] ?? .15),0)*3*(1-.96*Math.min(1,1.35*hidden(e,yaw,seen)))-Math.abs(high-9.5)*.05-Math.abs(out+4.5)*.04:0;
        // Looked at last, and only where it could still be the best.
        const bare=seen.length && (!best || worth>best.worth)?blank(e,yaw,seen):1;
        worth*=1-clamp(DULL*(bare-.04),0,.9);
        if (seen.length && (!best || worth>best.worth)) best={e,out,high,seen,worth,yaw,bare};
        yield;
      }
    }
    if (best) found.push({...q,...best,rx:Math.sin(best.yaw),rz:Math.cos(best.yaw),worth:best.worth-q.road.off*.008-Math.hypot(q.p.x-centre.x,q.p.z-centre.z)*.012,ids:new Set(best.seen.map(v=>v.h))});
  }
  if (!found.length) return null;
  // One road for the whole round: the one whose stands together show most.
  let road=null,picked=[],top=-1;
  for (const r of roads) {
    const list=chooseStands(found.filter(f=>f.road===r)),k=list.reduce((n,c)=>n+c.worth,0)*.5+new Set(list.flatMap(c=>[...c.ids])).size*1.6;
    if (list.length && k>top) {top=k;road=r;picked=list;}
  }
  // The bucket stops where it sees best, and what still stands in the way is gone before anyone comes: a tree or two at most from each
  // stand, the ones that hide most of the homes it is there for.
  const felled=[];
  for (const c of picked) {
    const {e,yaw}=c,homesHere=homes.filter(h=>h.d!==undefined && h.seats && ringGap(h.b.ring,e.x,e.z)<LOOK && Math.abs(wrap(Math.atan2(h.x-e.x,h.z-e.z)-yaw))<FIELD);
    const behind=homesHere.flatMap(h=>spaced(h.seats,18,1.8).map(s=>({s,size:(h.small?.4:1)*showing(s)*clamp(1.5-ringGap(h.b.ring,e.x,e.z)/40,.4,1.2)})));
    // One that splits the picture is in the way even where it hides no window: the taller, the nearer, the more so in the middle.
    const reach=Math.max(...c.seen.map(v=>v.d))+4,splits=view.solids.crowns(e.x+Math.sin(yaw)*18,e.z+Math.cos(yaw)*18,20,[]).map(t=>({t,d:Math.hypot(t.x-e.x,t.z-e.z),a:Math.abs(wrap(Math.atan2(t.x-e.x,t.z-e.z)-yaw))})).filter(q=>q.d<reach && q.a<FIELD)
      .map(({t,d,a})=>({over:new Set([t]),size:36*t.r*t.h/(d*d)*(1-a/FIELD)}));
    for (const {tree} of inTheWay([...splits,...behind.map(({s,size})=>({over:crownsTo(e,s),size}))])) {
      if (felled.includes(tree)) continue;
      felled.push(tree);tree.gone=true;clearTree?.(tree);
    }
    yield;
    for (const h of homesHere) {
      const all=spaced(h.seats.filter(s=>Math.abs(wrap(Math.atan2(s.x-e.x,s.z-e.z)-yaw))<=FIELD),16,h.b.height>7.5 && h.area>160?3:1.8,s=>-Math.hypot(s.x-e.x,s.y-e.y,s.z-e.z)+(s.kind==='window'?1:0)).filter(s=>sees(e,s));
      if (all.length<(h.small?2:3)) continue;
      const old=c.seen.find(v=>v.h===h);
      if (old) old.seats=[...new Set([...old.seats,...all])];else if (felled.length) {c.seen.push({h,seats:all,d:ringGap(h.b.ring,e.x,e.z)});c.ids.add(h);}
    }
    yield;
  }
  // Each home keeps the seats that can be seen from somewhere, a handful, of different kinds.
  const units=new Map();
  for (const c of picked) for (const v of c.seen) {
    const list=units.get(v.h) ?? units.set(v.h,new Set()).get(v.h);
    for (const s of v.seats) list.add(s);
  }
  const made=[...units].map(([h,set])=>{
    const of=kind=>[...set].filter(s=>s.kind===kind),b=h.b;
    const seats=[...spaced(of('window'),b.height>12?8:4,b.height>12?3.4:2.3),...spaced(of('eave'),3,3.4),...spaced(of('roof'),b.area>260?5:4,3.3).filter((s,k)=>s.ny<FLAT || k<2)].slice(0,12).map((s,k)=>({...s,k}));
    return {id:b.id,b,kind:b.kind,small:h.small,x:b.x,y:(b.base+Math.min(b.roof,b.base+OVER))/2,z:b.z,tough:{wood:1,metal:.75,brick:.85,concrete:.7,glass:.75}[b.material] ?? .9,seats,names:set};
  }).filter(u=>u.seats.length>=2);
  // The windows round each that burns: fire goes over to them, so that a wall burns as one and not in dots.
  for (const u of made) {
    const h=homes.find(h=>h.b===u.b),tall=u.b.height>12,rest=h.seats.filter(s=>s.kind==='window' && !s.blank && !s.foot && !u.seats.some(q=>Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z)<.9) && picked.some(c=>(c.e.x-s.x)*s.nx+(c.e.z-s.z)*s.nz>0));
    for (const s of u.seats) if (s.kind==='window' && !s.blank && !s.foot) {
      const off=k=>Math.hypot(k.x-s.x,(k.y-s.y)*.8,k.z-s.z)+(k.y<s.y-.8?3.5:k.y>s.y+.8?-.6:0);
      const near=rest.filter(k=>k.nx*s.nx+k.nz*s.nz>.96 && Math.hypot(k.x-s.x,k.y-s.y,k.z-s.z)<(tall?8:4.6)).sort((a,b)=>off(a)-off(b)).slice(0,tall?5:2);
      for (const k of near) rest.splice(rest.indexOf(k),1);
      s.kin=near.map(k=>({x:k.x,y:k.y,z:k.z,nx:k.nx,nz:k.nz,w:k.pane?.w ?? k.wide*.9,h:k.pane?.h ?? 1.7,known:Boolean(k.pane)}));
    }
  }
  // Too many to follow are no fun: the ones most seen.
  const keep=new Set(made.sort((a,b)=>b.seats.length*(b.small?.5:1)-a.seats.length*(a.small?.5:1)).slice(0,9));
  const stands=picked.map(c=>({s:c.s,side:c.side,eye:c.e,high:c.high,bare:c.bare,out:c.out,p:c.p,rx:c.rx,rz:c.rz,
    view:[...keep].filter(u=>c.ids.has(homes.find(h=>h.b===u.b))).map(u=>({unit:u,seats:u.seats.filter(s=>sees(c.e,s) && Math.abs(wrap(Math.atan2(s.x-c.e.x,s.z-c.e.z)-c.yaw))<=FIELD+.02)})).filter(v=>v.seats.length>1)})).filter(c=>c.view.length);
  if (!stands.length) return null;
  // Where the ladder can go on up to from each, over the roofs, with as much to see: the last act is fought from there.
  for (const c of stands) {
    let top=0;
    const seats=c.view.flatMap(v=>v.seats),yaw=Math.atan2(c.rx,c.rz);
    for (const up of [7,5.5,4,3]) for (const out of [c.out-3,c.out,c.out+3,c.out+6]) {
      const x=c.p.x+c.rx*out,z=c.p.z+c.rz*out;
      if (!clear(x,z,c.p.y,c.high+up)) continue;
      const e={x,y:c.p.y+c.high+up,z},n=seats.filter(s=>sees(e,s)).length/seats.length,k=n+up*.03-Math.abs(out-c.out)*.01;
      if (n>.72 && k>top && hidden(e,yaw,c.view.map(v=>({h:v.unit,seats:v.seats,d:ringGap(v.unit.b.ring,x,z)})))<.45 && blank(e,yaw,c.view,-.28)<.34) {top=k;c.over=e;}
    }
    yield;
  }
  const list=[...keep].filter(u=>stands.some(s=>s.view.some(v=>v.unit===u)));
  // How much wall there is over a window before the eave: what smoke blackens.
  for (const u of list) for (const s of u.seats) if (s.kind==='window') s.room=above(s);
  yield;
  // The first fire: where it shows best from the first stand, turned to the eye, near, and not at the rim of the picture.
  const shows=(c,v,s)=>{const x=c.eye.x-s.x,y=c.eye.y-s.y,z=c.eye.z-s.z,d=Math.hypot(x,y,z),turned=(s.nx*x+s.ny*y+s.nz*z)/d,off=Math.abs(wrap(Math.atan2(-x,-z)-Math.atan2(c.rx,c.rz)));
    return ({window:1,eave:.75,roof:.6})[s.kind]*Math.max(.05,turned)*Math.min(1,21/d)**1.5*Math.min(1,d/13)*(1-.45*off)*(v.unit.small?.55:1)*(s.pane || s.kind!=='window'?1:.8);};
  const [first,seat]=stands[0].view.flatMap(v=>v.seats.map(s=>[v,s])).sort((a,b)=>shows(stands[0],...b)-shows(stands[0],...a))[0];
  first.first=true;seat.first=true;
  // --- what else matters here: tanks and cars that could go, hydrants that could help ---
  const hazards=[],hydrants=[],stations=[...world.tiles.values()].flatMap(t=>(t.meta?.buildings?.structures ?? []).filter(s=>s.kind==='canopy').map(s=>s.ring));
  for (const c of stands) {
    const at={x:c.eye.x+c.rx*18,z:c.eye.z+c.rz*18};
    for (const n of pieces.instances(at.x,at.z,32)) {
      const gas=/^(propane|pump|dispenser|yard\.grill)/.test(n.kind),main=/hydrant/.test(n.kind);
      if (!gas && !main) continue;
      const p={kind:gas?'gas':'hydrant',node:n,x:n.x,y:n.y0+n.h*.6,z:n.z,r:n.r,stands:[]},all=gas?hazards:hydrants;
      if (all.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<2)) continue;
      p.stands=stands.map((c,i)=>open(c,p)?i:-1).filter(i=>i>=0);
      if (p.stands.length) all.push(p);
    }
    // The pumps of a filling station are not pieces but part of the ground it stands on.
    for (const q of view.colliders(at.x,at.z,34)) {
      if (q.gone || !(/^(propane|pump|dispenser)/.test(q.kind ?? '') || q.kind==='prop' && stations.some(r=>ringGap(r,...midOf(q))<3))) continue;
      const [x,z]=midOf(q),p={kind:'gas',x,y:q.y0+1,z,r:1,stands:[]};
      if (hazards.length>=3 || hazards.some(o=>Math.hypot(o.x-x,o.z-z)<7)) continue;
      p.stands=stands.map((c,i)=>open(c,p)?i:-1).filter(i=>i>=0);
      if (p.stands.length) hazards.push(p);
    }
    if (hazards.length<4) {
      const cars=[];
      fleet.parkedNear(at.x,at.z,24,f=>cars.push(f));
      for (const f of cars) {
        const p={kind:'car',car:f,x:f.x,y:f.y+.9,z:f.z,r:2,stands:[]};
        if (hazards.length>=5 || hazards.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<6) || !list.some(u=>ringGap(u.b.ring,p.x,p.z)<13) || Math.hypot(p.x-c.p.x,p.z-c.p.z)<9) continue;
        p.stands=stands.map((c,i)=>open(c,p)?i:-1).filter(i=>i>=0);
        if (p.stands.length) hazards.push(p);
      }
    }
    yield;
  }
  // Few places have one standing just where it can be seen: where a stand has none, one is set out as the street might have had it.
  for (const [i,c] of stands.entries()) {
    for (const [all,make] of [[hydrants,kerbside],[hazards,wallside]]) {
      if (all.some(p=>p.stands.includes(i))) continue;
      const p=make(c);
      if (p) all.push({...p,stands:stands.map((c,k)=>open(c,p)?k:-1).filter(k=>k>=0)});
      yield;
    }
  }
  /** Level bare ground with nothing on it, {y,surface}, or null. */
  function bare(x,z,y,r) {
    const g=view.groundAt(x,z,y+1.5);
    if (!g || g.provisional || g.surface==='water' || (g.ny ?? 1)<.95 || Math.abs(g.y-y)>2.5) return null;
    const at={y:g.y,surface:g.surface};
    return view.colliders(x,z,r).some(c=>!c.gone && c.y1>at.y+.15 && c.y0<at.y+1.6) || arena.env.leaves(x,at.y+.7,z)?null:at;
  }
  /** A hydrant: on the verge or the walk, a step from where cars drive, in the picture and as near as can be to what may burn. */
  function kerbside(c) {
    const yaw=Math.atan2(c.rx,c.rz),near=c.view.flatMap(v=>v.seats);
    let best=null,top=-Infinity;
    for (let a=-.52;a<.53;a+=.08) for (let d=c.high*1.75;d<36;d+=1.1) {
      const x=c.eye.x+Math.sin(yaw+a)*d,z=c.eye.z+Math.cos(yaw+a)*d,k=-Math.abs(a)*4-Math.abs(near.reduce((m,s)=>Math.min(m,Math.hypot(s.x-x,s.z-z)),40)-5);
      if (k<=top) continue;
      const g=bare(x,z,c.p.y,.7);
      if (!g || DRIVEN.test(g.surface)) continue;
      let to=null;
      for (let b=0;b<8 && to===null;b++) {const s=view.groundAt(x+Math.sin(b*.7854)*1.5,z+Math.cos(b*.7854)*1.5,g.y+1)?.surface;if (s && DRIVEN.test(s)) to=b*.7854;}
      if (to===null || list.some(u=>ringGap(u.b.ring,x,z)<1.2)) continue;
      const p={kind:'hydrant',x,y:g.y+.5,z,r:.3,set:{yaw:to,y:g.y}};
      if (open(c,p)) {top=k;best=p;}
    }
    return best;
  }
  /** Gas bottles: against the wall of a low home, beside a window and never under it. */
  function wallside(c) {
    let best=null,top=-Infinity;
    for (const {unit:{b},seats} of c.view) if (b.height<12) for (const s of seats) {
      if (s.kind!=='window' || s.y-b.base>3.2) continue;
      for (const off of [-3.4,-2.6,-1.9,1.9,2.6,3.4]) {
        const x=s.x+s.nx*.42-s.nz*off,z=s.z+s.nz*.42+s.nx*off,k=-Math.abs(Math.abs(off)-2.4)-Math.hypot(x-c.eye.x,z-c.eye.z)*.1;
        if (k<=top) continue;
        const g=view.groundAt(x,z,b.base+1.5),y=g && !g.provisional && Math.abs(g.y-b.base)<1.2?g.y:null;
        if (y===null || DRIVEN.test(g.surface)) continue;
        // Wall behind all of it, and nothing else within reach of its sides.
        if (![-.5,0,.5].every(t=>{const w=view.raycast(x-s.nz*t+s.nx*.4,y+.8,z+s.nx*t+s.nz*.4,-s.nx,0,-s.nz,1.2,{ground:false});return w && Math.abs(w.t-.82)<.14;})) continue;
        if (b.windows?.length) {let by=9;for (let k=0;k<b.windows.length;k+=3) if (b.windows[k+1]<b.base+3.2) by=Math.min(by,Math.hypot(b.windows[k]-x,b.windows[k+2]-z));if (by<1.25) continue;}
        const p={kind:'gas',x,y:y+.9,z,r:.6,set:{yaw:Math.atan2(s.nx,s.nz),y}};
        if (open(c,p)) {top=k;best=p;}
      }
    }
    return best;
  }
  /** In the picture from a stand, and nothing before it. */
  function open({eye:e,rx,rz},p) {const dx=p.x-e.x,dy=p.y+.6-e.y,dz=p.z-e.z,d=Math.hypot(dx,dy,dz);return d<44 && d>9 && dy/d>-.62 && (dx*rx+dz*rz)/Math.hypot(dx,dz)>.8 && !view.raycast(e.x,e.y,e.z,dx/d,dy/d,dz/d,d-1.9,{ground:false,sheer:false}) && !leafy(e.x,e.y,e.z,dx/d,dy/d,dz/d,d);}
  return {units:list,stands,road,hazards,hydrants,homes,felled};
}
/** Ground that cars are driven over. */
const DRIVEN=/^(road|asphalt|parking|driveway)/;
const midOf=c=>c.type==='cylinder'?[c.x,c.z]:[0,1].map(k=>c.ring.reduce((n,p)=>n+p[k],0)/c.ring.length);
/** How well a seat shows its fire from the street: out of a wall or on a slope best, lying on a flat roof least. */
const showing=s=>s.kind==='roof' && s.ny>FLAT?.3:1;
/** How near the middle of a stand's view a home lies: 1 straight ahead. */
