// Road audit for clashes.mjs: node tools/look/clashes.mjs --at lat,lon --probe tools/look/roads-probe.js
// Rides every lane of the generated tiles and reads the paint: steps and bumps under the wheels, deck edges that end in the
// open, paint off the pavement, lines that end where nothing ends them.
export default async function audit(tiles,{box}) {
  const {sampleSurface}=await import(location.origin+'/src/world/surface-index.js');
  const byKey=new Map(tiles.map(t=>[t.key,t])),tileAt=(x,z)=>byKey.get(`${Math.floor(x/256)},${Math.floor(z/256)}`);
  const ground=(x,z,y=Infinity,skip=null,step=.6)=>{const t=tileAt(x,z);return t?sampleSurface(t,x,z,y,step,skip):null;};
  const inBox=(x,z)=>x>=box[0]+2 && x<box[2]-2 && z>=box[1]+2 && z<box[3]-2;
  const faults=[],totals={},add=(rule,x,z,y,note='')=>faults.push({rule,x:+x.toFixed(1),z:+z.toFixed(1),y:+(y ?? 0).toFixed(1),note});
  const tally=(k,n)=>{totals[k]=(totals[k] ?? 0)+n;};
  const PAVED=/^(street|deck|gutter|lot|driveAsphalt|driveConcrete|apron|trail|bridge)$/;

  // ---- wheels -------------------------------------------------------------------------------------
  const decks=tiles.flatMap(t=>t.packets.filter(p=>p.material==='deck')),deckAt=(x,z)=>decks.some(p=>x>p.bounds[0]-40 && x<p.bounds[3]+40 && z>p.bounds[2]-40 && z<p.bounds[5]+40);
  const lanes=[...new Map(tiles.flatMap(t=>[...t.meta.lanes,...t.meta.links]).map(l=>[l.id,l])).values()];
  for (const lane of lanes) {
    if (lane.minor || lane.turn==='u') continue;
    const pts=lane.points,walk=[];
    for (let i=1;i<pts.length;i++) {
      const [a,b]=[pts[i-1],pts[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.5));
      for (let k=i===1?0:1;k<=n;k++) walk.push({h:a[2]===undefined || b[2]===undefined?null:a[2]+(b[2]-a[2])*k/n,x:a[0]+(b[0]-a[0])*k/n,z:a[1]+(b[1]-a[1])*k/n,dx:(b[0]-a[0])/(l || 1),dz:(b[1]-a[1])/(l || 1)});
    }
    const first=walk[0];
    if (!first) continue;
    for (const o of [-.8,.8]) {
      let y=pts[0][2] ?? null,last=null,prev=null,hist=[];
      for (const p of walk) {
        const x=p.x-p.dz*o,z=p.z+p.dx*o;
        if (!inBox(x,z)) {y=null;last=prev=null;hist=[];continue;}
        const q=y==null?p.h!=null?ground(x,z,p.h+.2):ground(x,z,Infinity,'deck'):ground(x,z,y);
        if (!q) {last=prev=null;hist=[];continue;}
        if (last!=null) {
          const d=q.y-last,expect=prev==null?d:last-prev;
          if (Math.abs(d)>.07 && Math.abs(d-expect)>.055) add(q.surface==='deck' || was==='deck'?'step at a deck':'step in a lane',x,z,q.y,`${(d*100).toFixed(0)} cm ${was}>${q.surface}`);
        }
        prev=last;last=q.y;var was=q.surface;y=q.y;
        hist.push(q.y);
        // Curvature over 8 m: what a fast car feels, not the stone under a tyre.
        if (o>0 && hist.length>32) {
          const n=hist.length-1,mean=k=>(hist[k]+hist[k-1]+hist[k+1])/3,k=Math.abs(mean(n-1)-2*mean(n-16)+mean(n-31))/(7.5*7.5);
          tally('m ridden',.5);
          const fast=lane.speed>17;
          if (fast && deckAt(x,z)) {tally('m fast near decks',.5);if (k>.004) tally('m bump >.004',.5);if (k>.012) {tally('m bump >.012',.5);add('bump near a deck',x,z,q.y,k.toFixed(3));}}
        }
      }
    }
  }
  // ---- deck edges ---------------------------------------------------------------------------------
  const walls=new Map(),bin=(x,z)=>`${Math.floor(x/8)},${Math.floor(z/8)}`;
  for (const t of tiles) for (const c of t.colliders) if (c.ring && /wall|deck|rail|fence|building/.test(c.kind)) {
    const xs=c.ring.map(p=>p[0]),zs=c.ring.map(p=>p[1]);
    for (let j=Math.floor((Math.min(...zs)-1)/8);j<=Math.floor((Math.max(...zs)+1)/8);j++) for (let i=Math.floor((Math.min(...xs)-1)/8);i<=Math.floor((Math.max(...xs)+1)/8);i++) {const k=`${i},${j}`;if (!walls.has(k)) walls.set(k,[]);walls.get(k).push(c);}
  }
  const toRing=(ring,x,z)=>{let best=Infinity,inside=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));best=Math.min(best,Math.hypot(x-ax-ux*t,z-az-uz*t));if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;}return inside?0:best;};
  for (const t of tiles) for (const p of t.packets) {
    if (p.material!=='deck') continue;
    const edges=new Map(),v=p.position,key=i=>`${Math.round(v[i*3]*200)},${Math.round(v[i*3+2]*200)}`;
    for (let k=0;k<p.index.length;k+=3) for (const [a,b,c] of [[0,1,2],[1,2,0],[2,0,1]]) {
      const i=p.index[k+a],j=p.index[k+b],ka=key(i),kb=key(j),id=ka<kb?ka+'|'+kb:kb+'|'+ka;
      const held=edges.get(id);if (held) held.n++;else edges.set(id,{n:1,i,j,o:p.index[k+c]});
    }
    const [w,n,e,s]=t.bounds;
    for (const {n:count,i,j,o} of edges.values()) {
      if (count>1) continue;
      const ax=v[i*3],az=v[i*3+2],bx=v[j*3],bz=v[j*3+2],mx=(ax+bx)/2,mz=(az+bz)/2,l=Math.hypot(bx-ax,bz-az);
      if (l<.15 || [w,e].some(q=>Math.abs(mx-q)<.02) || [n,s].some(q=>Math.abs(mz-q)<.02) || !inBox(mx,mz)) continue;
      let nx=(bz-az)/l,nz=-(bx-ax)/l;
      if ((v[o*3]-mx)*nx+(v[o*3+2]-mz)*nz>0) {nx=-nx;nz=-nz;}
      const y=(v[i*3+1]+v[j*3+1])/2,x=mx+nx*.12,z=mz+nz*.12;
      tally('m deck edge',l);
      if ((walls.get(bin(x,z)) ?? []).some(c=>c.y0<y+.2 && c.y1>y+.1 && toRing(c.ring,x,z)<.3)) continue;
      const g=ground(x,z,y,null,.02+.1);
      if (!g) continue;
      const d=g.y-y;
      if (Math.abs(d)>.06) {tally('m open deck edge with a step',l);add('deck edge ends in the open',mx,mz,y,`${(d*100).toFixed(0)} cm ${g.surface} ${l.toFixed(1)} m`);}
    }
  }
  // ---- paint --------------------------------------------------------------------------------------
  const ends=new Map(),yellow=[];
  for (const t of tiles) for (const p of t.packets) {
    if (p.material!=='paint') continue;
    const v=p.position,c=p.color;
    for (let k=0;k+5<p.index.length;k+=3) {
      const [a,b,d]=[p.index[k],p.index[k+1],p.index[k+2]],x=(v[a*3]+v[b*3]+v[d*3])/3,z=(v[a*3+2]+v[b*3+2]+v[d*3+2])/3,y=(v[a*3+1]+v[b*3+1]+v[d*3+1])/3;
      if (!inBox(x,z)) continue;
      if (c && (c[a*3]<90 || Math.abs(c[a*3]-158)<3 && c[a*3+2]<30)) continue; // tooled joints and tactile pads
      tally('paint triangles',1);
      const g=ground(x,z,y,null,.25);
      if (!g) continue;
      if (!PAVED.test(g.surface)) {tally('paint off pavement',1);add('paint off pavement',x,z,y,g.surface);}
      else if (Math.abs(g.y-y)>.09) {tally('paint floats or is buried',1);add('paint floats or is buried',x,z,y,`${((y-g.y)*100).toFixed(0)} cm over ${g.surface}`);}
      else {
        // Not buried beneath something else either.
        const top=ground(x,z,y+.5,null,0);
        if (top && top.y>y+.04) {tally('paint buried',1);add('paint buried',x,z,y,`${((top.y-y)*100).toFixed(0)} cm under ${top.surface}`);}
      }
    }
    // Ribbons are quads (0,1,2)(1,3,2): their two short sides.
    for (let k=0;k+5<p.index.length;k+=6) {
      const [a,b,d,e,f,g]=[0,1,2,3,4,5].map(i=>p.index[k+i]);
      if (e!==b || g!==d || !c || c[a*3+2]>90 || c[a*3]<150) continue;
      for (const [i,j,m] of [[a,b,d],[d,f,a]]) {
        const x=(v[i*3]+v[j*3])/2,z=(v[i*3+2]+v[j*3+2])/2,id=`${Math.round(x*50)},${Math.round(z*50)}`,held=ends.get(id);
        const ox=(v[m*3]+v[(m===a?b:f)*3])/2,oz=(v[m*3+2]+v[(m===a?b:f)*3+2])/2,l=Math.hypot(x-ox,z-oz) || 1;
        if (held) held.n++;else ends.set(id,{x,z,y:v[i*3+1],dx:(x-ox)/l,dz:(z-oz)/l,n:1});
      }
      tally('yellow m',Math.hypot(v[a*3]-v[d*3],v[a*3+2]-v[d*3+2]));
    }
  }
  const stops=lanes.filter(l=>l.control && l.control!=='none' || l.turn && l.turn!=='s' && !l.minor).map(l=>l.points.at(-1));
  const free=[...ends.values()].filter(q=>q.n===1 && inBox(q.x,q.z));
  for (const q of free) {
    let best=null;
    for (const o of free) {
      if (o===q) continue;
      const d=Math.hypot(o.x-q.x,o.z-q.z);
      if (d<14 && (!best || d<best.d)) {const ahead=(o.x-q.x)*q.dx+(o.z-q.z)*q.dz,face=o.dx*q.dx+o.dz*q.dz;if (ahead>-.6 && face<-.7) best={d,o,ahead,side:Math.abs((o.x-q.x)*-q.dz+(o.z-q.z)*q.dx)};}
    }
    if (best && best.d<.06) continue;
    if (stops.some(p=>Math.hypot(p[0]-q.x,p[1]-q.z)<30)) continue;
    if (best && best.d<9.6 && best.side<.12 && best.d>8.5) continue; // the gap of a broken line
    if (best && best.side>.12 && best.d<6) add('yellow line jogs',q.x,q.z,q.y,`${best.side.toFixed(2)} m aside, ${best.ahead.toFixed(1)} ahead`);
    else if (best && best.d<6) add('yellow line broken',q.x,q.z,q.y,`${best.d.toFixed(2)} m`);
    else add('yellow line ends',q.x,q.z,q.y,'');
  }
  const counts={};
  // One fault a place: the same step is met by both wheels and several lanes.
  const seen=new Map(),kept=[];
  for (const f of faults) {
    const r=/paint/.test(f.rule)?6:/edge/.test(f.rule)?5:4,k=`${f.rule}|${Math.round(f.x/r)},${Math.round(f.z/r)}`;
    if (seen.has(k)) continue;
    seen.set(k,1);kept.push(f);counts[f.rule]=(counts[f.rule] ?? 0)+1;
  }
  return {counts,totals:Object.fromEntries(Object.entries(totals).map(([k,n])=>[k,Math.round(n)])),faults:kept};
}
