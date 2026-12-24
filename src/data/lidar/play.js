// What stands on a playground, from the laser returns over it. Pure: swing beams (a thin line of returns at head height and more with
// next to nothing beside or under it) and groups of returns that belong together, with their size and height. What each group is, is
// decided where the playground is planned (gen/recreation/read-play-survey.js).

/** Heights looked at, metres over the ground. Taller things within reach are trees, and what is under their edge is not read. */
const LOW=.35,TREE=5.4,MAST=8,SMALL=9;
const BEAM={from:1.75,to:3.5,least:2.1,most:26,flat:.36,wide:.4};
const DIRECTIONS=60,ROUND=6;

export function inside(ring,x,z) {
  let odd=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j];
    if (a[1]>z!==b[1]>z && x<a[0]+(z-a[1])/(b[1]-a[1])*(b[0]-a[0])) odd=!odd;
  }
  return odd;
}
const middle=l=>{const s=l.slice().sort((a,b)=>a-b);return s[s.length>>1];};
const at=(l,q)=>{const s=l.slice().sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(s.length*q))];};

/** The longest stretch of sorted places without a gap: [first, last] indices. */
function run(places,gap) {
  let best=[0,0],from=0;
  for (let i=1;i<=places.length;i++) if (i===places.length || places[i].t-places[i-1].t>gap) {
    if (places[i-1].t-places[from].t>places[best[1]].t-places[best[0]].t) best=[from,i-1];
    from=i;
  }
  return best;
}

/** The plainest swing beam among the returns not yet spoken for, or null. */
function findBeam(list,gap) {
  let best=null;
  const high=list.filter(p=>!p.used && p.h>=BEAM.from && p.h<=BEAM.to);
  if (high.length<4) return null;
  for (let k=0;k<DIRECTIONS;k++) {
    const a=k/DIRECTIONS*Math.PI,dx=Math.cos(a),dz=Math.sin(a),rows=high.map(p=>({p,t:p.x*dx+p.z*dz,o:p.z*dx-p.x*dz})).sort((q,r)=>q.o-r.o || q.t-r.t);
    for (let i=0,j=0;i<rows.length;i++) {
      while (j<rows.length && rows[j].o-rows[i].o<=BEAM.wide) j++;
      if (j-i<4 || best && j-i<=best.on.length) continue;
      const band=rows.slice(i,j),level=middle(band.map(q=>q.p.h)),even=band.filter(q=>Math.abs(q.p.h-level)<=BEAM.flat).sort((q,r)=>q.t-r.t);
      if (even.length<4) continue;
      const [f,l]=run(even,gap),on=even.slice(f,l+1),length=on.at(-1).t-on[0].t;
      if (length<BEAM.least || on.length<4 || best && on.length<=best.on.length) continue;
      // Beside a beam there is air; beside the edge of a roof there is more roof. Its legs stand out at the ends only.
      const mid=on.reduce((s,q)=>s+q.o,0)/on.length,t0=on[0].t,t1=on.at(-1).t,trim=Math.min(1,length*.2);
      let beside=0,under=0;
      for (const p of list) {
        const t=p.x*dx+p.z*dz,o=Math.abs(p.z*dx-p.x*dz-mid);
        if (t<t0+trim || t>t1-trim) continue;
        if (o>.45 && o<1.5 && p.h>level-.7) beside++;
        if (o<.35 && p.h<level-.9) under++;
      }
      if (beside>on.length*.34 || under>on.length*.9) continue;
      best={on,length,level,dx,dz,mid,t0,t1};
    }
  }
  return best;
}

/**
 * points: {n,x,z,hag}; ring: the outline; density: returns a square metre round here; roofed(x,z): on or at the eaves of a mapped
 * building, which is drawn as one.
 * -> {returns, seen (share of open ground hit), shade (share under trees), density, beams:[{x,z,ux,uz,long,height,returns,beside}],
 *     groups:[{x,z,ux,uz,long,short,area,top,middle,spread,high,low,returns,tree}], fence:{share,offset,height}} or null without returns
 */
export function playProfile(points,ring,density=2,roofed=()=>false) {
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]),w=Math.min(...xs)-ROUND,n=Math.min(...zs)-ROUND,e=Math.max(...xs)+ROUND,s=Math.max(...zs)+ROUND;
  if (!(e-w<160 && s-n<160)) return null;
  const cols=Math.ceil(e-w),rows=Math.ceil(s-n),trees=new Uint8Array(cols*rows),tops=new Float32Array(cols*rows),ground=new Uint8Array(cols*rows),near=[];
  for (let i=0;i<points.n;i++) {
    const x=points.x[i],z=points.z[i],h=points.hag[i];
    if (x<w || x>=e || z<n || z>=s || !(h<60) || roofed(x,z)) continue;
    const o=Math.floor(z-n)*cols+Math.floor(x-w);
    if (h>TREE) {if (trees[o]<255) trees[o]++;tops[o]=Math.max(tops[o],h);if (h<MAST) near.push({x,z,h,o,used:false});}
    else if (h>=LOW) near.push({x,z,h,o,used:false});
    else if (ground[o]<255) ground[o]++;
  }
  // A net on a mast or a high roof stands a little over that height on a few square metres: no tree is so low and so small.
  const known=new Uint8Array(cols*rows);
  for (let o=0;o<trees.length;o++) if (trees[o] && !known[o]) {
    const stack=[o],all=[];
    let top=0;
    known[o]=1;
    while (stack.length) {
      const q=stack.pop(),i=q%cols;
      all.push(q);top=Math.max(top,tops[q]);
      for (const dj of [-cols,0,cols]) for (let di=-1;di<=1;di++) {const k=q+dj+di;if (i+di>=0 && i+di<cols && trees[k] && !known[k]) {known[k]=1;stack.push(k);}}
    }
    if (all.length<=SMALL && top<MAST) for (const q of all) trees[q]=0;
  }
  const shaded=o=>{let c=0;const i=o%cols;for (const dj of [-cols,0,cols]) for (let di=-1;di<=1;di++) if (i+di>=0 && i+di<cols) c+=trees[o+dj+di] ?? 0;return c>1;};
  let cells=0,under=0,seen=0;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) if (inside(ring,w+i+.5,n+j+.5)) {const o=j*cols+i;cells++;if (shaded(o)) under++;else if (ground[o]) seen++;}
  if (!cells) return null;
  // Outlines are drawn from pictures and lie a step or two off. A swing beam just past one is still this playground's.
  const within=(p,r)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>inside(ring,p.x+a,p.z+b)),list=near.filter(p=>!shaded(p.o) && within(p,2)),out=new Set(list.filter(p=>!within(p,.8)));
  const open=near.filter(p=>!shaded(p.o)),fence=fencing(ring,open,(x,z)=>x>=w && x<e && z>=n && z<s && shaded(Math.floor(z-n)*cols+Math.floor(x-w)));
  const gap=Math.max(1.2,Math.min(2.8,4.4/Math.sqrt(density))),beams=[],groups=[];
  for (let b;beams.length<6 && (b=findBeam(list,gap));) {
    const {on,length,level,dx,dz,mid,t0,t1}=b;
    // What hangs from it and what holds it up go with it.
    for (const p of list) {
      const t=p.x*dx+p.z*dz,o=Math.abs(p.z*dx-p.x*dz-mid),end=t<t0+.9 || t>t1-.9;
      if (t>t0-.7 && t<t1+.7 && o<(end?1.5:.9) && p.h<level+.5) p.used=true;
    }
    if (length>BEAM.most) continue;
    const t=(t0+t1)/2;
    // People swing out to both sides, so nothing stands there; a row of returns out of a deck or a crown has its neighbours.
    let beside=0;
    for (const p of near) {const o=Math.abs(p.z*dx-p.x*dz-mid),q=p.x*dx+p.z*dz;if (p.h>.9 && o>.6 && o<3.5 && q>t0+.8 && q<t1-.8) beside++;}
    beams.push({x:t*dx-mid*dz,z:t*dz+mid*dx,ux:dx,uz:dz,long:length,height:level,returns:on.length,beside});
  }
  const rest=list.filter(p=>!p.used && !out.has(p)),reach=density>4?1:1.25;
  for (const seed of rest) {
    if (seed.used) continue;
    const members=[],stack=[seed];
    seed.used=true;
    while (stack.length) {
      const p=stack.pop();
      members.push(p);
      for (const q of rest) if (!q.used && Math.abs(q.x-p.x)<reach && Math.abs(q.z-p.z)<reach && Math.hypot(q.x-p.x,q.z-p.z)<reach) {q.used=true;stack.push(q);}
    }
    if (members.length>=Math.max(3,density*.9)) groups.push(describe(members,o=>shaded(o) || shaded(o-1) || shaded(o+1) || shaded(o-cols) || shaded(o+cols)));
  }
  return {returns:near.length,seen:seen/cells,shade:under/cells,density,beams,groups,fence};
}

/** How much of the outline, in 6 m stretches, has a thin line of waist to head high returns along it, just inside or up to 3.5 m outside. */
function fencing(ring,list,shaded) {
  const low=list.filter(p=>p.h>.5 && p.h<2.6),spots=new Map(),cell=(x,z)=>`${Math.floor(x/1.4)},${Math.floor(z/1.4)}`;
  for (const p of low) {const k=cell(p.x,p.z);if (!spots.has(k)) spots.set(k,[]);spots.get(k).push(p);}
  const hit=(x,z)=>{for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) for (const p of spots.get(cell(x+i*1.4,z+j*1.4)) ?? []) if (Math.hypot(p.x-x,p.z-z)<.75) return p;return null;};
  const turn=ring.reduce((t,a,i)=>{const b=ring[(i+1)%ring.length];return t+a[0]*b[1]-b[0]*a[1];},0)>0?1:-1,samples=[];
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l);
    for (let k=0;k<n;k++) {const t=(k+.5)/n;samples.push({x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,nx:turn*(b[1]-a[1])/l,nz:-turn*(b[0]-a[0])/l});}
  }
  let read=0,closed=0;
  const offsets=[],heights=[];
  for (let from=0;from+3<samples.length;from+=6) {
    const part=samples.slice(from,from+6).filter(q=>!shaded(q.x,q.z));
    if (part.length<4) continue;
    read++;
    const share=o=>part.filter(q=>hit(q.x+q.nx*o,q.z+q.nz*o)).length/part.length;
    let best=null;
    for (let o=-1;o<=3.5;o+=.5) {const s=share(o);if (s>=.7 && (!best || s>best.s)) best={o,s};}
    if (!best || Math.min(share(best.o-1.7),share(best.o+1.7))>.35) continue;
    closed++;offsets.push(best.o);
    for (const q of part) {const p=hit(q.x+q.nx*best.o,q.z+q.nz*best.o);if (p) heights.push(p.h);}
  }
  return {share:read?closed/read:0,read,offset:offsets.length?middle(offsets):0,height:heights.length?at(heights,.8):0};
}

function describe(list,byTree) {
  const spots=new Map();
  for (const p of list) spots.set(`${Math.floor(p.x*2)},${Math.floor(p.z*2)}`,[Math.floor(p.x*2)/2+.25,Math.floor(p.z*2)/2+.25]);
  const c=[...spots.values()],mx=c.reduce((t,p)=>t+p[0],0)/c.length,mz=c.reduce((t,p)=>t+p[1],0)/c.length;
  let xx=0,zz=0,xz=0;
  for (const [x,z] of c) {xx+=(x-mx)**2;zz+=(z-mz)**2;xz+=(x-mx)*(z-mz);}
  const a=.5*Math.atan2(2*xz,xx-zz),ux=Math.cos(a),uz=Math.sin(a),u=list.map(p=>(p.x-mx)*ux+(p.z-mz)*uz),v=list.map(p=>(p.z-mz)*ux-(p.x-mx)*uz),h=list.map(p=>p.h);
  const [u0,u1,v0,v1]=[Math.min(...u),Math.max(...u),Math.min(...v),Math.max(...v)],cu=(u0+u1)/2,cv=(v0+v1)/2;
  return {x:mx+cu*ux-cv*uz,z:mz+cu*uz+cv*ux,ux,uz,long:u1-u0,short:v1-v0,area:c.length/4,top:at(h,.95),middle:middle(h),
    spread:at(h,.9)-at(h,.25),high:h.filter(q=>q>2.2).length/h.length,low:h.filter(q=>q<1.3).length/h.length,returns:list.length,tree:list.filter(p=>byTree(p.o)).length/list.length};
}
