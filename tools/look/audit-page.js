// Runs inside the page (window.rebel): measures faults in the generated world that can be
// stated as rules. Returns {counts:{rule:n}, faults:[{rule,x,z,y,note}]}.
export function auditPage(radius=420,clashText='',forms={}) {
  const r=window.rebel,w=r.world,faults=[],totals={};
  const add=(rule,x,z,note='',y=0)=>faults.push({rule,x:+x.toFixed(1),z:+z.toFixed(1),y:+y.toFixed(1),note});
  const near=(x,z)=>Math.hypot(x,z)<radius;
  const tiles=[...w.tiles.values()].filter(t=>near((t.bounds[0]+t.bounds[2])/2,(t.bounds[1]+t.bounds[3])/2));
  const lanes=w.network.lanes.filter(l=>l.points.length>1 && l.points.some(p=>near(p[0],p[2])));
  const along=function*(l,step) {
    for (let i=1;i<l.points.length;i++) {
      const a=l.points[i-1],b=l.points[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/step));
      for (let k=0;k<n;k++) {const t=k/n;yield [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
    }
  };
  // 1. Something solid stands in a lane.
  totals.laneMetres=0;
  for (const l of lanes) {
    let last=null;
    for (const [x,y,z] of along(l,2)) {
      if (!near(x,z)) continue;
      totals.laneMetres+=2;
      if (!Number.isFinite(y)) {add('lane-no-surface',x,z,l.id);continue;}
      for (const c of w.colliders(x,z,.9)) {
        if (c.gone || c.y1<y+.35 || c.y0>y+2.4 || /car/.test(c.kind)) continue;
        const inside=c.type==='cylinder'?Math.hypot(c.x-x,c.z-z)<c.r+.9:ringNear(c.ring,x,z,.9);
        if (inside) add('solid-in-lane',x,z,c.kind,y);
      }
      // 2. The lane steps or is steeper than any street.
      if (last && Math.abs(y-last[1])>Math.hypot(x-last[0],z-last[2])*.22+.12) add('lane-step',x,z,`${(y-last[1]).toFixed(2)} m`,y);
      // 3. The surface a car would touch is not pavement.
      const g=w.groundAt(x,z,y+1);
      if (!g) add('lane-hole',x,z,'',y);
      else {
        if (!/road|parking|driveway/.test(g.surface)) add('lane-off-pavement',x,z,g.surface,y);
        if (Math.abs(g.y-y)>.6) add('lane-floats',x,z,`${(y-g.y).toFixed(2)} m`,y);
      }
      last=[x,y,z];
    }
  }
  // 4. Curbs inside travelled lanes.
  const curbAt=new Map(),cell=(x,z)=>`${Math.floor(x)},${Math.floor(z)}`;
  for (const t of tiles) for (const m of t.packets) if (m.material==='curb') for (let i=0;i<m.position.length;i+=9) {
    const k=cell(m.position[i],m.position[i+2]);
    if (!curbAt.has(k)) curbAt.set(k,m.position[i+1]);
  }
  totals.curbCells=curbAt.size;
  for (const l of lanes) if (!l.minor) for (const [x,y,z] of along(l,1.2)) {
    if (!near(x,z)) continue;
    const c=curbAt.get(cell(x,z));
    if (c!==undefined && Math.abs(c-y)<1.2) add('curb-in-lane',x,z,l.cls,y);
  }
  // 5. Tile seams: the two sides must agree.
  totals.seamMetres=0;
  for (const t of tiles) {
    const [x0,z0,x1,z1]=t.bounds;
    for (let k=2;k<256;k+=2) for (const [ax,az,bx,bz] of [[x1-.02,z0+k,x1+.02,z0+k],[x0+k,z1-.02,x0+k,z1+.02]]) {
      if (!w.tileAt(bx,bz)) continue;
      const a=w.groundAt(ax,az),b=w.groundAt(bx,bz);
      totals.seamMetres+=2;
      if (!a || !b) {add('seam-hole',ax,az);continue;}
      // A curb that runs along the seam is a curb.
      const along_=Math.abs(a.y-b.y)<.2 && a.surface!==b.surface && [0,1,-1].some(d=>curbAt.has(cell(ax+d,az)) || curbAt.has(cell(ax,az+d)));
      if (along_) continue;
      if (Math.abs(a.y-b.y)>.04) add('seam-step',ax,az,`${(a.y-b.y).toFixed(2)} m ${a.surface}/${b.surface}`,a.y);
      else if (a.surface!==b.surface && /road/.test(a.surface+b.surface)) add('seam-surface',ax,az,`${a.surface}/${b.surface}`,a.y);
    }
    // 6. Holes inside a tile.
    for (let i=3;i<256;i+=7) for (let j=3;j<256;j+=7) if (!w.groundAt(x0+i,z0+j)) add('ground-hole',x0+i,z0+j);
  }
  // 7. Trees where no tree can stand.
  totals.trees=0;
  const instances=f=>{for (const t of tiles) for (const p of t.instances ?? []) if (f.test(p.kind)) for (let k=0;k<p.count;k++) yieldTo(p.kind,p.data,k*12);};
  let yieldTo;
  yieldTo=(kind,d,o)=>{
    const x=d[o],z=d[o+2],height=d[o+5];
    if (!near(x,z)) return;
    totals.trees++;
    const g=w.groundAt(x,z);
    if (g && /road|driveway|parking|water|sidewalk/.test(g.surface)) add('tree-on-'+g.surface,x,z,kind,d[o+1]);
    if (g && Math.abs(g.y-d[o+1])>.7) add('tree-off-ground',x,z,`${(d[o+1]-g.y).toFixed(2)} m`,d[o+1]);
    for (const c of w.colliders(x,z,.2)) if (c.kind==='building' && c.type==='prism' && ringNear(c.ring,x,z,0)) {add('tree-in-building',x,z,kind,d[o+1]);break;}
  };
  instances(/^veg:(?!.*(shrub|bush|flower|hedge|grass|corn|soybean|sorghum|grain|cotton|vegetable|vineyard|hay))/);
  totals.plants=totals.trees;
  // 8. Props on travelled pavement.
  totals.props=0;
  yieldTo=(kind,d,o)=>{
    const x=d[o],z=d[o+2];
    if (!near(x,z)) return;
    totals.props++;
    const g=w.groundAt(x,z,d[o+1]+1);
    if (g && g.surface==='road' && !/signal|wire|car/.test(kind)) add('prop-on-road',x,z,kind,d[o+1]);
  };
  instances(/^(sign|lamp|hydrant|mailbox|pole|bench|bin|yard|site|sport|play)/);
  // 9. Cars standing in lanes; how many line residential curbs.
  totals.parked=0;totals.curbCars=0;
  yieldTo=(kind,d,o)=>{
    const x=d[o],z=d[o+2];
    if (!near(x,z)) return;
    totals.parked++;
    const g=w.groundAt(x,z,d[o+1]+1);
    if (g?.surface==='road') totals.curbCars++;
    if (g?.surface==='ground') add('car-on-grass',x,z,'',d[o+1]);
  };
  instances(/^car\./);
  totals.residentialMetres=Math.round(lanes.filter(l=>l.cls==='residential' && !l.from).reduce((n,l)=>n+[...along(l,2)].filter(p=>near(p[0],p[2])).length*2,0)/2);
  // 10. Houses a car cannot reach.
  let houses=0,reached=0;
  for (const t of tiles) for (const f of t.meta.buildings?.frontage ?? []) {
    if (f.kind!=='house' || !f.garage || !near(f.garage.x,f.garage.z)) continue;
    houses++;
    const g=f.garage,p=w.groundAt(g.x+g.dirX*2,g.z+g.dirZ*2);
    if (p && /driveway|parking/.test(p.surface)) reached++;else add('house-no-driveway',g.x,g.z);
  }
  // 11. Water: one level across seams, a bed beneath every part of it, floors in pools, boats afloat, docks joined to land.
  totals.waterPoints=0;totals.pools=0;totals.boats=0;
  for (const t of tiles) {
    const m=t.meta.waterBodies,[x0,z0]=t.bounds;
    for (const p of m?.pools ?? []) {
      totals.pools++;
      const x=p.ring.reduce((q,v)=>q+v[0],0)/p.ring.length,z=p.ring.reduce((q,v)=>q+v[1],0)/p.ring.length,g=w.groundAt(x,z,p.y+.1);
      if (!g || g.y>p.y-.6 || g.y<p.y-4) add('pool-no-floor',x,z,g?`${(p.y-g.y).toFixed(2)} m`:'',p.y);
      if (!w.waterAt?.(x,z)) add('pool-no-water',x,z,'',p.y);
    }
    if (!m?.level) continue;
    for (let j=0;j<m.size;j+=2) for (let i=0;i<m.size;i+=2) {
      const o=j*m.size+i,x=x0+i*m.step-.01,z=z0+j*m.step-.01;
      if (m.shore[o]>-15 || x<x0 || z<z0) continue;
      totals.waterPoints++;
      const g=w.groundAt(x,z,m.level[o]-.5);
      if (!g) add('water-no-bed',x,z,'',m.level[o]);
      else if (g.y>m.level[o]) add('water-under-ground',x,z,`${(g.y-m.level[o]).toFixed(2)} m`,g.y);
      else if (!w.waterAt?.(x,z)) add('water-unknown',x,z,'',m.level[o]);
    }
    for (let k=1;k<m.size-1;k++) for (const [a,nx,nz,b] of [[k*m.size+m.size-1,1,0,k*m.size],[(m.size-1)*m.size+k,0,1,k]]) {
      const n=w.tiles.get(`${t.tx+nx},${t.tz+nz}`)?.meta.waterBodies;
      if (m.shore[a]>-5 || !n?.level) continue;
      const x=x0+(nx?256:k*m.step),z=z0+(nz?256:k*m.step);
      if (Math.abs(n.level[b]-m.level[a])>.05) add('water-step',x,z,`${(n.level[b]-m.level[a]).toFixed(2)} m`,m.level[a]);
      if (n.shore[b]>0) add('water-seam',x,z,'',m.level[a]);
    }
  }
  yieldTo=(kind,d,o)=>{
    const x=d[o],z=d[o+2];
    if (!near(x,z) || !d[o+11]) return;
    totals.boats++;
    const q=w.waterAt?.(x,z);
    if (!q) add('boat-aground',x,z,kind,d[o+1]);
  };
  instances(/^boat\./);
  // Buildings: nothing grows under a roof on posts; every wall answers to an id the game can destroy.
  const covers=tiles.flatMap(t=>t.meta.buildings?.covers ?? []);
  totals.covers=covers.length;totals.structures=0;totals.named=0;
  yieldTo=(kind,d,o)=>{if (covers.some(c=>ringInside(c.outer,d[o],d[o+2]))) add('plant-under-cover',d[o],d[o+2],kind,d[o+1]);};
  if (covers.length) instances(/^veg:(?!corn|soybean|sorghum|grain|cotton|vegetable|vineyard|hay)/);
  for (const t of tiles) {
    const parts=new Set();
    for (const m of t.packets) for (const q of m.parts ?? []) parts.add(q.id);
    for (const s of t.meta.buildings?.structures ?? []) {
      if (!near(s.centre[0],s.centre[2])) continue;
      totals.structures++;totals.named+=Number(Boolean(s.name));
      if (!parts.has(s.id)) add('structure-without-mesh',s.centre[0],s.centre[2],s.kind,s.centre[1]);
    }
    for (const c of t.colliders ?? []) if (c.kind==='building' && !c.id) {const [x,z]=c.ring?.[0] ?? [c.x,c.z];if (near(x,z)) add('building-without-id',x,z);}
  }
  Object.assign(totals,{houses,drives:reached,tiles:tiles.length});
  // R1. Every mapped pitch carries something.
  totals.pitches=0;totals.fields=0;
  for (const t of tiles) {
    for (const p of t.meta.recreation?.pitches ?? []) if (near(p.x,p.z)) {totals.pitches++;if (!p.built) add('pitch-not-built',p.x,p.z,p.sport);}
    totals.fields+=t.meta.recreation?.field ?? 0;
  }
  // R2. Fences: never across a drive, street, court or pool; never two side by side.
  totals.fencePanels=0;
  const panels=[];
  for (const t of tiles) for (const c of t.colliders) if (c.kind==='fence' && c.type==='prism') {
    const x=c.ring.reduce((q,p)=>q+p[0],0)/c.ring.length,z=c.ring.reduce((q,p)=>q+p[1],0)/c.ring.length;
    if (!near(x,z)) continue;
    totals.fencePanels++;
    const g=w.groundAt(x,z);
    if (g && /road|driveway|parking|water/.test(g.surface)) add('fence-on-'+g.surface,x,z,c.id ?? '');
    const dx=c.ring[1][0]-c.ring[0][0],dz=c.ring[1][1]-c.ring[0][1],l=Math.hypot(dx,dz) || 1;
    panels.push({x,z,dx:dx/l,dz:dz/l,l,run:String(c.id ?? '').split(':').slice(0,3).join(':')});
  }
  const bins=new Map();
  for (const p of panels) {const k=`${Math.floor(p.x/6)},${Math.floor(p.z/6)}`;if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(p);}
  for (const p of panels) for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) for (const q of bins.get(`${Math.floor(p.x/6)+i},${Math.floor(p.z/6)+j}`) ?? []) {
    if (q===p || q.run>=p.run || Math.abs(p.dx*q.dx+p.dz*q.dz)<.96) continue;
    const off=Math.abs((q.x-p.x)*-p.dz+(q.z-p.z)*p.dx),along=Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz);
    if (off<2.2 && along<p.l*.5) add('fence-doubled',p.x,p.z,`${p.run} ${q.run}`);
  }
  // R3. Destructible things carry an id and what they are made of.
  totals.recreationColliders=0;
  for (const t of tiles) for (const c of t.colliders) if (/^(play|sport|golf|site|yard)\./.test(c.kind ?? '')) {totals.recreationColliders++;if (!c.id || !c.material) {const p=c.ring?.[0] ?? [c.x,c.z];if (near(p[0],p[1])) add('collider-no-id',p[0],p[1],c.kind);}}
  // Homes no drive comes near, whatever was planned; curb cars by length; lot furniture where cars drive.
  totals.homes=0;totals.homesReached=0;
  for (const t of tiles) for (const f of t.meta.buildings?.frontage ?? []) {
    const a=f.garage ?? f.door;
    if (f.kind!=='house' || !a || !near(a.x,a.z) || a.x<t.bounds[0] || a.x>=t.bounds[2] || a.z<t.bounds[1] || a.z>=t.bounds[3]) continue;
    totals.homes++;
    let hit=false;
    for (let r=2;r<=20 && !hit;r+=1.5) for (let k=0;k<24 && !hit;k++) {
      const g=w.groundAt(a.x+Math.cos(k*Math.PI/12)*r,a.z+Math.sin(k*Math.PI/12)*r);
      if (g && /driveway|parking/.test(g.surface)) hit=true;
    }
    if (hit) totals.homesReached++;else add('home-unreached',a.x,a.z);
  }
  totals.curbPer100=totals.residentialMetres?+(totals.curbCars/totals.residentialMetres*100).toFixed(2):0;
  totals.stalls=tiles.reduce((n,t)=>n+(t.meta.stalls ?? 0),0);
  // R1. Structures: decks are solid beneath their lanes, clear what they cross, and stand off it.
  for (const l of lanes) for (const [x,y,z] of along(l,4)) {
    if (!near(x,z) || !Number.isFinite(y)) continue;
    const solid=w.colliders(x,z,.3);
    if (l.level && !l.from && !solid.some(c=>c.kind==='deck' && c.y1<y+.05 && c.y1>y-1.2)) add('deck-not-solid',x,z,'',y);
    const top=w.groundAt(x,z);
    if (!l.level && top && top.y-y>.9 && top.y-1.25-y<4) add('low-clearance',x,z,`${(top.y-1.25-y).toFixed(2)} m`,y);
    for (const c of w.colliders(x,z,4)) if (c.kind==='pier' && c.type==='cylinder' && c.y0<y+3 && c.y1>y+.5 && Math.hypot(c.x-x,c.z-z)<c.r+(l.width ?? 3.4)/2+1) add('pier-near-lane',x,z,'',y);
  }
  // R2. A street lane that leads nowhere although the world goes on.
  for (const l of lanes) if (!l.from && !l.minor && !l.next.length) {
    const [x,,z]=l.points.at(-1);
    if (near(x,z) && Math.hypot(x,z)<radius-60 && w.tileAt(x,z)) add('lane-ends',x,z,l.cls);
  }
  // R3. Track lies on its bed and never across a street.
  totals.tiePanels=0;
  yieldTo=(kind,d,o)=>{
    const x=d[o],z=d[o+2];
    if (!near(x,z)) return;
    totals.tiePanels++;
    const g=w.groundAt(x,z,d[o+1]+.6);
    if (!g || Math.abs(g.y-d[o+1])>.3) add('track-off-bed',x,z,g?`${(d[o+1]-g.y).toFixed(2)} m`:'',d[o+1]);
    if (g && /road|parking/.test(g.surface)) add('track-on-road',x,z,'',d[o+1]);
  };
  instances(/^rail\.ties/);
  // P1. Nothing of a building hangs in the air: what starts above the ground rests on something, or hangs from a wall beside it.
  totals.raisedParts=0;
  const solids=tiles.flatMap(t=>t.colliders.filter(c=>/building|post|porch|pier/.test(c.kind ?? ''))).map(c=>({c,box:c.type==='cylinder'?[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r]:c.ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity])}));
  for (const t of tiles) for (const c of t.colliders) if (c.kind==='building' && c.type==='prism' && c.ring) {
    const x=c.ring.reduce((q,p)=>q+p[0],0)/c.ring.length,z=c.ring.reduce((q,p)=>q+p[1],0)/c.ring.length,g=near(x,z) && w.groundAt(x,z);
    if (!g || c.y0<g.y+2.5) continue;
    totals.raisedParts++;
    const spots=[[x,z],...c.ring],held=spots.some(([a,b])=>solids.some(({c:q,box})=>a>box[0]-1.2 && a<box[2]+1.2 && b>box[1]-1.2 && b<box[3]+1.2 && q!==c && q.y0<c.y0-.3 && q.y1>c.y0-1.6 && (q.type==='cylinder' || ringNear(q.ring,a,b,1.2)))) ||
      solids.some(({c:q,box})=>q!==c && q.y0<c.y0-.3 && q.y1>c.y0-1.6 && (q.type==='cylinder'?ringNear(c.ring,q.x,q.z,.5):q.ring.some(([a,b])=>ringNear(c.ring,a,b,.5)) || ringNear(c.ring,(box[0]+box[2])/2,(box[1]+box[3])/2,0)));
    if (!held) add('part-floats',x,z,`${(c.y0-g.y).toFixed(1)} m ${c.id ?? ''}`,c.y0);
  }
  // Occupancy: every pair of things that intersect or break a clearance (clash-rules.js, the same rules tools/look/clashes.mjs runs).
  if (clashText) {
    const sizes={'car.parked':[-.92,0,-2.3,.92,1.5,2.3]};
    for (const [k,p] of Object.entries(r.instancer.prototypes)) {
      const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      for (const q of p.parts ?? [p]) {const g=q.geometry;if (!g) continue;g.computeBoundingBox();const {min,max}=g.boundingBox;[min.x,min.y,min.z].forEach((v,i)=>{b[i]=Math.min(b[i],v);});[max.x,max.y,max.z].forEach((v,i)=>{b[i+3]=Math.max(b[i+3],v);});}
      if (b[0]<Infinity) sizes[k]=b;
    }
    const tileOf=(x,z)=>w.tileAt(x,z),raw=(x,z,y)=>{const t=tileOf(x,z);const h=t && w.rawSurface?.(t,x,z,y);return h ?? null;};
    const q=new Function('return '+clashText)()({tiles,ground:raw,sizes,forms,box:[-radius,-radius,radius,radius]});
    faults.push(...q.faults);Object.assign(totals,{occupancy:q.totals});
  }
  // M1. What moves has one owner, and its tile does not go on drawing it.
  for (const q of r.game.actors?.audit(0,0,radius) ?? []) add('owned-twice',q.x,q.z,q.what);
  // M2. Moored boats float clear of one another, and swimmable water is whole: no dry holes in it.
  const moored=tiles.flatMap(t=>t.colliders.filter(c=>c.kind==='boat' && !c.gone && c.ring));
  totals.mooredBoats=moored.length;
  moored.forEach((c,i)=>{for (let j=i+1;j<moored.length;j++) {const d=moored[j];if (Math.hypot(c.x-d.x,c.z-d.z)<9 && d.ring.some(([x,z])=>ringInside(c.ring,x,z))) add('boats-overlap',c.x,c.z,`${c.instance?.kind} ${d.instance?.kind}`,c.y0);}});
  for (let x=-radius;x<radius;x+=9) for (let z=-radius;z<radius;z+=9) {
    if (!near(x,z) || w.waterAt(x,z)) continue;
    const round=[0,1,2,3,4,5,6,7].map(k=>w.waterAt(x+Math.cos(k*.785)*3,z+Math.sin(k*.785)*3));
    if (round.every(q=>q && q.depth>1.2)) {const g=w.groundAt(x,z,round[0].y+.4);if (!g || g.y<round[0].y-.2) add('water-hole',x,z,g?.surface ?? 'none',round[0].y);}
  }
  // L1. Every marked stall can be used: nothing stands in it, no other lies over it, and pavement lies before it.
  const stalls=tiles.flatMap(t=>{const d=t.meta?.lotStalls ?? [],out=[];for (let k=0;k+8<d.length;k+=9) if (near(d[k],d[k+1])) out.push(Array.from(d.slice(k,k+9)));return out;}),stallBins=new Map(),bin=(x,z)=>`${Math.floor(x/8)},${Math.floor(z/8)}`;
  totals.stalls=stalls.length;
  for (const s of stalls) {const k=bin(s[0],s[1]);if (!stallBins.has(k)) stallBins.set(k,[]);stallBins.get(k).push(s);}
  const inStall=(s,x,z,m)=>{const f=s[2]*s[5]-s[3]*s[4],dx=x-s[0],dz=z-s[1],a=(dx*s[5]-dz*s[4])/(f || 1),b=(dz*s[2]-dx*s[3])/(f || 1);return Math.abs(a)<s[7]/2-m && Math.abs(b)<s[6]/2-m;};
  for (const s of stalls) {
    const g=w.groundAt(s[0],s[1]);
    if (!s[8]) for (const c of w.colliders(s[0],s[1],2.4)) {
      if (c.gone || /car|deck|bridge/.test(c.kind ?? '') || !g || c.y1<g.y+.25 || c.y0>g.y+2) continue;
      const pts=c.ring ?? [[c.x,c.z]];
      if (pts.some(([x,z])=>inStall(s,x,z,.42))) {add('stall-blocked',s[0],s[1],c.kind ?? 'building',g.y);break;}
    }
    if (![1.2,2.6,4].every(d=>/parking|road|driveway/.test(w.groundAt(s[0]-s[2]*(s[7]/2+d),s[1]-s[3]*(s[7]/2+d))?.surface ?? ''))) add('stall-no-aisle',s[0],s[1],'',g?.y ?? 0);
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) for (const o of stallBins.get(bin(s[0]+i*8,s[1]+j*8)) ?? []) if (o!==s && (o[0]>s[0] || o[0]===s[0] && o[1]>s[1]) && inStall(s,o[0],o[1],.5)) add('stall-overlap',s[0],s[1],'',g?.y ?? 0);
  }
  // L2. Two fences never run side by side a stride apart.
  const fenceRuns=tiles.flatMap(t=>t.colliders.filter(c=>c.kind==='fence' && c.ring && !c.gone && near(c.ring[0][0],c.ring[0][1])).map(c=>{const a=[(c.ring[0][0]+c.ring[3][0])/2,(c.ring[0][1]+c.ring[3][1])/2],b=[(c.ring[1][0]+c.ring[2][0])/2,(c.ring[1][1]+c.ring[2][1])/2],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;return {x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,id:String(c.id).split(':').slice(0,3).join(':')};})),runBins=new Map();
  totals.fencePanels=fenceRuns.length;
  for (const p of fenceRuns) {const k=bin(p.x,p.z);if (!runBins.has(k)) runBins.set(k,[]);runBins.get(k).push(p);}
  for (const p of fenceRuns) for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) for (const o of runBins.get(bin(p.x+i*8,p.z+j*8)) ?? []) {
    if (o.x<p.x || o===p || o.id===p.id || Math.abs(o.dx*p.dx+o.dz*p.dz)<.97) continue;
    const u=(o.x-p.x)*p.dx+(o.z-p.z)*p.dz,v=Math.abs((o.z-p.z)*p.dx-(o.x-p.x)*p.dz);
    if (Math.abs(u)<1.2 && v<1.9 && v>.02) add('fence-doubled',p.x,p.z,`${p.id} ${o.id}`);
  }
  // V1. Crowns over walks and lanes are pruned up; V2. purple leaves stand only where someone planted them.
  const needs={sidewalk:2.5,path:2.5,driveway:2.6,parking:2.9,road:4.2};
  totals.trees=0;
  for (const t of tiles) for (const p of t.instances ?? []) {
    const size=/^veg:/.test(p.kind) && forms[p.kind.slice(4)];
    if (!size || size[0]<5 || /palm|saguaro/.test(p.kind)) continue;
    for (let k=0;k<p.count;k++) {
      const o=k*12,x=p.data[o],z=p.data[o+2],h=size[0]*p.data[o+5],r=size[1]*p.data[o+4];
      if (!near(x,z) || !p.data[o+5]) continue;
      totals.trees++;
      let need=0,foot=p.data[o+1],hung=false;
      for (const s of [.45,.85]) for (let a=0;a<8;a++) {
        const g=w.groundAt(x+Math.cos(a*Math.PI/4)*r*s,z+Math.sin(a*Math.PI/4)*r*s),n=needs[g?.surface] ?? 0;
        // A deck beside the crown: it passes over or under, or keeps back.
        if (n && g.y-foot>2.5) {if (foot+h>g.y-1 && p.data[o+7]<Math.min(g.y+n-foot,h*.46)-.35) hung=true;} else need=Math.max(need,n);
      }
      if (hung || need && p.data[o+7]<Math.min(need,h*.42)-.35) add('crown-over-way',x,z,`${p.kind} ${h.toFixed(0)} m`,p.data[o+1]);
      if (p.data[o+9]<p.data[o+8]*.52 && !w.colliders(x,z,42).some(c=>c.kind==='building')) add('purple-in-wild',x,z,p.kind,p.data[o+1]);
    }
  }
  // S1. Nothing grows on yards and aprons; S2. water is level across a tile's edge; S3. no bank stands through the water; S4. surf only where the sea comes in.
  totals.yardTrees=0;
  for (const t of tiles) for (const p of t.instances ?? []) if (/^veg:/.test(p.kind)) for (let k=0;k<p.count;k++) {
    const o=k*12,x=p.data[o],z=p.data[o+2];
    if (!near(x,z) || !p.data[o+5]) continue;
    const m=w.groundAt(x,z)?.mesh?.material ?? w.groundAt(x,z)?.surface;
    if (/^(gravel|dirt|apron|gravelYard|dirtYard)$/.test(m ?? '')) add('plant-on-yard',x,z,p.kind,p.data[o+1]);
  }
  for (const t of tiles) {
    const [wx,nz,ex,sz]=t.bounds;
    for (let k=4;k<256;k+=8) for (const [x,z,a,b] of [[ex,nz+k,.3,0],[wx+k,sz,0,.3]]) {
      if (!near(x,z)) continue;
      const p=w.waterAt(x-a,z-b),q=w.waterAt(x+a,z+b);
      if (p && q && p.kind!=='pool' && q.kind!=='pool' && Math.abs(p.y-q.y)>.06) add('water-step',x,z,`${(q.y-p.y).toFixed(2)} m`,p.y);
    }
    for (let z=nz+4;z<sz;z+=12) for (let x=wx+4;x<ex;x+=12) if (near(x,z)) {
      const meta=t.meta.waterBodies;
      if (!meta?.level) continue;
      const i=Math.round((x-wx)/meta.step),j=Math.round((z-nz)/meta.step),d=meta.shore[j*meta.size+i]/10,y=meta.level[j*meta.size+i],g=d<-3?w.groundAt(x,z,y+.3):null;
      if (g && !g.provisional && /water|ground/.test(g.surface) && g.y>y+.05) add('bed-above-water',x,z,`${(g.y-y).toFixed(2)} m`,y);
    }
  }
  // R1. Wheels meet no step where pavement becomes deck; paint lies on pavement (tools/look/roads-probe.js looks closer).
  totals.deckMetres=0;
  for (const l of lanes) for (const o of [-.8,.8]) {
    let last=null;
    for (let i=1;i<l.points.length;i++) {
      const [p,q]=[l.points[i-1],l.points[i]],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/.5)),d=Math.hypot(q[0]-p[0],q[2]-p[2]) || 1,dx=(q[0]-p[0])/d,dz=(q[2]-p[2])/d;
      for (let k=0;k<n;k++) {
        const x=p[0]+(q[0]-p[0])*k/n-dz*o,z=p[2]+(q[2]-p[2])*k/n+dx*o;
        if (!near(x,z)) {last=null;continue;}
        const g=w.groundAt(x,z,p[1]+(q[1]-p[1])*k/n+.45);
        if (!g || g.provisional) {last=null;continue;}
        if (g.surface==='deck') totals.deckMetres+=.5;
        if (last && (g.surface==='deck') !== (last.surface==='deck') && Math.abs(g.y-last.y)>.07) add('deck-step',x,z,`${(g.y-last.y).toFixed(2)} m`,g.y);
        last=g;
      }
    }
  }
  // B1. One building to a spot: two shells never fill the same box. B2. A shop front opens on paving, not on a bed or lawn.
  const shells=tiles.flatMap(t=>t.meta.buildings?.structures ?? []).filter(s=>s.box && near(s.centre[0],s.centre[2]));
  shells.forEach((a,i)=>{
    for (let k=i+1;k<shells.length;k++) {
      const b=shells[k],w2=Math.min(a.box[3],b.box[3])-Math.max(a.box[0],b.box[0]),d2=Math.min(a.box[5],b.box[5])-Math.max(a.box[2],b.box[2]);
      if (w2<=0 || d2<=0) continue;
      const A=(a.box[3]-a.box[0])*(a.box[5]-a.box[2]),B=(b.box[3]-b.box[0])*(b.box[5]-b.box[2]);
      if (w2*d2>.9*Math.max(A,B) && Math.min(A,B)>200) add('building-twice',a.centre[0],a.centre[2],`${a.id} ${b.id}`,a.base);
    }
  });
  for (const t of tiles) for (const f of t.meta.buildings?.frontage ?? []) if (f.kind==='mainstreet' && f.door && near(f.door.x,f.door.z)) {
    totals.shopDoors=(totals.shopDoors ?? 0)+1;
    const s=w.groundAt(f.door.x+f.door.dirX*1.6,f.door.z+f.door.dirZ*1.6)?.surface;
    if (s==='ground') add('shop-on-grass',f.door.x,f.door.z,f.id,0);
  }
  const counts={};
  for (const f of faults) counts[f.rule]=(counts[f.rule] ?? 0)+1;
  return {counts,totals,faults};

  function ringInside(ring,x,z) {
    let v=false;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) if ((ring[i][1]>z)!==(ring[j][1]>z) && x<(ring[j][0]-ring[i][0])*(z-ring[i][1])/(ring[j][1]-ring[i][1])+ring[i][0]) v=!v;
    return v;
  }
  function ringNear(ring,x,z,d) {
    let inside=false,best=Infinity;
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [ax,az]=ring[j],[bx,bz]=ring[i];
      if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
      const ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));
      best=Math.min(best,Math.hypot(x-ax-ux*t,z-az-uz*t));
    }
    return inside || best<d;
  }
}
