// Runs inside the page (window.rebel): measures faults in the generated world that can be
// stated as rules. Returns {counts:{rule:n}, faults:[{rule,x,z,y,note}]}.
export function auditPage(radius=420,clashText='',forms={}) {
  const r=window.rebel,w=r.world,faults=[],totals={};
  const add=(rule,x,z,note='',y=0)=>faults.push({rule,x:+x.toFixed(1),z:+z.toFixed(1),y:+y.toFixed(1),note});
  // Measured about the address (home): world 0 is a corner of an Earth-fixed lattice, not the address.
  const H=r.home ?? {x:0,z:0},from=(x,z)=>Math.hypot(x-H.x,z-H.z),near=(x,z)=>from(x,z)<radius;
  const tiles=[...w.tiles.values()].filter(t=>near((t.bounds[0]+t.bounds[2])/2,(t.bounds[1]+t.bounds[3])/2));
  if (forms.only==='houses') {houseRules();const counts={};for (const f of faults) counts[f.rule]=(counts[f.rule] ?? 0)+1;return {counts,totals,faults};}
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
      // A deck far from the camera is close detail still at rest (world/near.js): the ground under it answers, not a fault of the lane.
      else if (l.level>0 && g.y<y-.6 && Math.hypot(x-r.camera.position.x,z-r.camera.position.z)>220) totals.deckAtRest=(totals.deckAtRest ?? 0)+2;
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
    if (near(x,z) && from(x,z)<radius-60 && w.tileAt(x,z)) add('lane-ends',x,z,l.cls);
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
  for (const q of r.game.actors?.audit(H.x,H.z,radius) ?? []) add('owned-twice',q.x,q.z,q.what);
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
  const stalls=tiles.flatMap(t=>{const d=t.meta?.lotStalls ?? [],out=[];for (let k=0;k+9<d.length;k+=10) if (near(d[k],d[k+1])) out.push(Array.from(d.slice(k,k+10)));return out;}),stallBins=new Map(),bin=(x,z)=>`${Math.floor(x/8)},${Math.floor(z/8)}`;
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
  // L1b (parking). A stall stands on lot pavement, not on an island; it is in a row of three or more; rows that meet nose to nose
  // share their head line; and its aisle leads to a lane within a short drive over pavement.
  const near8=(x,z)=>{const out=[];for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) out.push(...(stallBins.get(bin(x+i*8,z+j*8)) ?? []));return out;};
  const lanePts=new Map();
  for (const l of lanes) for (const [x,,z] of l.points) {const k=`${Math.floor(x/6)},${Math.floor(z/6)}`;lanePts.set(k,true);}
  const reachMemo=new Map(),paved=(x,z)=>/parking|road|driveway/.test(w.groundAt(x,z)?.surface ?? '');
  const reaches=(x,z)=>{
    const key=`${Math.floor(x/12)},${Math.floor(z/12)}`;
    if (reachMemo.has(key)) return reachMemo.get(key);
    const seen=new Set(),queue=[[Math.round(x/2),Math.round(z/2)]];
    let ok=false;
    for (let n=0;n<4000 && queue.length && !ok;n++) {
      const [i,j]=queue.shift(),k=i+','+j;
      if (seen.has(k)) continue;
      seen.add(k);
      if (lanePts.has(`${Math.floor(i*2/6)},${Math.floor(j*2/6)}`)) ok=true;
      for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if (!seen.has((i+a)+','+(j+b)) && paved((i+a)*2,(j+b)*2)) queue.push([i+a,j+b]);
    }
    reachMemo.set(key,ok);
    return ok;
  };
  for (const s of stalls) {
    if (s[8]) continue;
    const at=(f,u)=>[s[0]+s[2]*f+s[4]*u,s[1]+s[3]*f+s[5]*u],g=w.groundAt(s[0],s[1]);
    if ([[.3,0],[-.3,0],[0,.3],[0,-.3]].filter(([f,u])=>!/parking|road|driveway/.test(w.groundAt(...at(f*s[7],u*s[6]))?.surface ?? '')).length>=2) add('stall-on-island',s[0],s[1],w.groundAt(s[0],s[1])?.surface ?? '',g?.y ?? 0);
    let run=1;
    for (const k of [1,-1]) {let q=s;for (let n=0;n<3;n++) {const o=near8(q[0]+q[4]*q[6]*k,q[1]+q[5]*q[6]*k).find(o=>o!==q && o[2]*q[2]+o[3]*q[3]>.8 && Math.hypot(o[0]-q[0]-q[4]*q[6]*k,o[1]-q[1]-q[5]*q[6]*k)<.9);if (!o) break;run++;q=o;}}
    if (run<3) add('stall-half-row',s[0],s[1],`${run}`,g?.y ?? 0);
    const hx=s[0]+s[2]*s[7]/2,hz=s[1]+s[3]*s[7]/2;
    for (const o of near8(hx,hz)) {
      if (o===s || o[2]*s[2]+o[3]*s[3]>-.97) continue;
      const ox=o[0]+o[2]*o[7]/2,oz=o[1]+o[3]*o[7]/2,along=Math.abs((ox-hx)*s[4]+(oz-hz)*s[5]),across=Math.abs((ox-hx)*s[2]+(oz-hz)*s[3]);
      if (across<.9 && along>.25*s[6] && along<.75*s[6]) {add('stall-heads-misaligned',s[0],s[1],along.toFixed(2),g?.y ?? 0);break;}
    }
    // Judged from the map in the worker (gen/ground/lots/audit.js): on a walk, in a building or pitch, past the end of a mapped lot, no way near.
    if (s[9]) add('stall-outside-lot',s[0],s[1],['walk','building','spill','no way'].filter((_,b)=>s[9]&1<<b).join('+'),g?.y ?? 0);
    if (near(s[0],s[1]) && Math.hypot(s[0],s[1])<radius*.6 && !reaches(s[0]-s[2]*(s[7]/2+3),s[1]-s[3]*(s[7]/2+3))) add('stall-unreachable',s[0],s[1],'',g?.y ?? 0);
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
  // L1-L4. Lanes and paint (lanes builder). A lane that continues another straight on starts where it ended; a count that changes
  // and changes back within 200 m without a ramp is a flicker; a painted line runs between lanes, never under the wheels; rails never
  // lie at the height of a freeway they cross.
  {
    const byId=w.network.byId,links=[...byId.values()].filter(l=>l.from && l.turn==='s'),meets=new Map();
    for (const l of byId.values()) if (l.from && l.junction) {const e=byId.get(l.from)?.edge;if (e) {if (!meets.has(l.junction)) meets.set(l.junction,new Set());meets.get(l.junction).add(e);}}
    for (const k of links) {
      const a=byId.get(k.from),b=byId.get(k.to);
      if (!a || !b || a.minor || b.minor || a.edge===b.edge) continue;
      const p=a.points.at(-1),q=b.points[0];
      if (!near(p[0],p[2])) continue;
      totals.laneJoins=(totals.laneJoins ?? 0)+1;
      const gap=Math.hypot(q[0]-p[0],q[2]-p[2]),junction=meets.get(k.junction)?.size ?? 0;
      if (junction<=1 && gap>1.2) add('lane-jump',p[0],p[2],`${gap.toFixed(1)} m ${a.count}>${b.count}`,p[1]);
    }
    // A carriageway's count along its straight-on chain.
    for (const l of lanes) {
      if (l.minor || l.from || l.index!==0) continue;
      const chain=[l];
      for (let at=l,k=0;k<6;k++) {
        const s=at.next.map(id=>byId.get(id)).find(x=>x?.turn==='s'),n=s && byId.get(s.to);
        if (!n || n.index!==0 && n.count>1 && !byId.get(n.left)) break;
        chain.push(n);at=n;
      }
      let run=0;
      for (let i=1;i<chain.length-1;i++) {
        run+=chain[i].length ?? 0;
        const a=chain[i-1],b=chain[i],c=chain[i+1];
        if (b.count!==a.count && c.count===a.count && (b.length ?? 0)<200 && b.cls===a.cls && b.cls===c.cls && !/link/.test(b.cls)) {
          const p=b.points[b.points.length>>1];
          if (near(p[0],p[2])) add('lane-count-flicker',p[0],p[2],`${a.count}>${b.count}>${c.count} over ${Math.round(b.length)} m`,p[1]);
        }
      }
    }
    const paint=new Set(),pk=(x,z)=>`${Math.round(x*2)},${Math.round(z*2)}`;
    for (const t of tiles) for (const m of t.packets) if (m.material==='paint') for (let i=0;i<m.position.length;i+=3) if (near(m.position[i],m.position[i+2])) paint.add(pk(m.position[i],m.position[i+2]));
    const painted=(x,z)=>paint.has(pk(x,z)) || paint.has(pk(x+.5,z)) || paint.has(pk(x-.5,z)) || paint.has(pk(x,z+.5)) || paint.has(pk(x,z-.5));
    for (const l of lanes) {
      if (l.minor || (l.length ?? 0)<40 || l.speed<11) continue;
      let hits=0,n=0,start=null;
      for (const [x,y,z] of along(l,1)) {
        if (!near(x,z)) {hits=n=0;continue;}
        n++;if (painted(x,z)) hits++;
        start??=[x,y,z];
        if (n>=30) {if (hits>16) add('paint-under-wheels',x,z,`${l.cls} ${hits}/30`,y);hits=n=0;start=null;}
      }
    }
    // Rails at the height of a freeway they cross.
    const fast=lanes.filter(l=>!l.from && (l.cls==='motorway' || l.cls==='trunk' && l.speed>22));
    yieldTo=(kind,d,o)=>{
      const x=d[o],y=d[o+1],z=d[o+2];
      if (!near(x,z)) return;
      for (const l of fast) for (let i=1;i<l.points.length;i++) {
        const a=l.points[i-1],b=l.points[i];
        if (Math.min(a[0],b[0])-3>x || Math.max(a[0],b[0])+3<x || Math.min(a[2],b[2])-3>z || Math.max(a[2],b[2])+3<z) continue;
        const ux=b[0]-a[0],uz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*ux+(z-a[2])*uz)/(ux*ux+uz*uz || 1))),d2=Math.hypot(x-a[0]-ux*t,z-a[2]-uz*t),ly=a[1]+(b[1]-a[1])*t;
        if (d2<(l.width ?? 3.6)/2+.5 && Math.abs(ly-y)<4.5) {add('rail-at-highway',x,z,`${l.cls} ${(y-ly).toFixed(1)} m`,y);return;}
      }
    };
    instances(/^rail\.ties/);
  }
  // E1-E5. Street edges (edges builder). Ground pieces never lie in one another (overlap) and meet without a riser or a gap (joint);
  // nothing is laid inside a median but what crosses it; paint lies on what cars use; a median's outline has no sharp jags.
  {
    const R=Math.min(radius,130),FLAT=new Set(['street','gutter','lot','driveAsphalt','driveConcrete','sidewalk','trail','ground','recSurface','apron','gravelYard','dirtYard']);
    const hitsAt=(x,z)=>{
      const t=w.tileAt(x,z);
      if (!t?.index) return null;
      const {index,packets,bounds:[x0,z0]}=t,c=Math.floor((x-x0)/4),r=Math.floor((z-z0)/4),out=[];
      if (c<0 || r<0 || c>=index.cols || r>=index.rows) return null;
      const cell=r*index.cols+c;
      for (let k=index.starts[cell];k<index.starts[cell+1];k++) {
        const ref=index.data[k],m=packets[ref>>>22],q=(ref&0x3fffff)*3,p=m.position,ix=m.index,a=ix[q]*3,b=ix[q+1]*3,d=ix[q+2]*3;
        const ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[d]-p[a],vz=p[d+2]-p[a+2],den=ux*vz-uz*vx,qx=x-p[a],qz=z-p[a+2],s=(qx*vz-qz*vx)/den,u=(ux*qz-uz*qx)/den;
        if (s<-1e-4 || u<-1e-4 || s+u>1.0002) continue;
        out.push({m,y:p[a+1]+s*(p[b+1]-p[a+1])+u*(p[d+1]-p[a+1])});
      }
      return out;
    };
    let points=0;
    const top=list=>list.reduce((b,h)=>!b || h.y>b.y?h:b,null);
    const hx=Math.round(H.x),hz=Math.round(H.z);
    for (let x=hx-R;x<hx+R;x+=.5) for (let z=hz-R;z<hz+R;z+=.5) {
      if (Math.hypot(x-hx,z-hz)>R) continue;
      const here=hitsAt(x,z);
      if (!here) continue;
      points++;
      const flat=here.filter(h=>FLAT.has(h.m.material) && !h.m.onDeck && h.y>-1e4),curb=here.some(h=>h.m.material==='curb' || h.m.material==='deck' || h.m.onDeck);
      if (!flat.length) {if (!here.length) add('ground-gap',x,z);continue;}
      const t=top(flat);
      // Two pieces under one point, a little way inside both (not just meeting along an edge there).
      const other=flat.find(h=>h.m!==t.m && t.y-h.y<.05 && h.m.material!==t.m.material);
      if (other && [[.07,.05],[-.06,.07],[.05,-.07],[-.07,-.05]].every(([a,b])=>{const q=hitsAt(x+a,z+b);return q && q.some(h=>h.m===t.m) && q.some(h=>h.m===other.m);})) add('surface-overlap',x,z,flat.map(h=>h.m.material).join('/'),t.y);
      if (curb) continue;
      for (const [dx,dz] of [[.5,0],[0,.5]]) {
        const next=hitsAt(x+dx,z+dz),o=next && top(next.filter(h=>FLAT.has(h.m.material)));
        if (!o || o.m===t.m) continue;
        // Close in on where one piece gives way to the other, then compare them 6 cm apart: a riser shows what is beneath.
        let a=0,b=1,ha=t,hb=o;
        for (let k=0;k<5;k++) {
          const f=(a+b)/2,h=hitsAt(x+dx*f,z+dz*f),q=h && top(h.filter(v=>FLAT.has(v.m.material)));
          if (!q) break;
          if (q.m===t.m) {a=f;ha=q;} else {b=f;hb=q;}
        }
        const near_=[hitsAt(x+dx*a,z+dz*a),hitsAt(x+dx*b,z+dz*b)];
        if (near_.some(l=>!l || l.some(h=>h.m.material==='curb' || h.m.material==='deck' || h.m.onDeck))) continue;
        if (Math.abs(hb.y-ha.y)>.03+Math.abs(o.y-t.y)*(b-a)) add('joint-step',x+dx*b,z+dz*b,`${ha.m.material}/${hb.m.material} ${(hb.y-ha.y).toFixed(3)} m`,ha.y);
      }
    }
    totals.edgePoints=points;
    const medians=[...w.tiles.values()].flatMap(t=>t.meta?.streetscape?.medians ?? []).filter(m=>near(...m.ring[0]) && Math.hypot(...m.ring[0])<R);
    totals.medians=medians.length;
    for (const {ring,fill} of medians) {
      let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
      for (const [x,z] of ring) {minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
      for (let i=0;i<ring.length;i++) {
        const a=ring[(i+ring.length-1)%ring.length],b=ring[i],c=ring[(i+1)%ring.length],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);
        if (l1<.9 || l2<.9 || fill==='grass') continue;
        const cos=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(l1*l2);
        if (cos<Math.cos(35*Math.PI/180)) add('median-jagged',b[0],b[1],`${Math.round(Math.acos(Math.max(-1,cos))*180/Math.PI)} deg`);
      }
      for (let x=Math.ceil(minX);x<maxX;x+=1) for (let z=Math.ceil(minZ);z<maxZ;z+=1) if (ringInside(ring,x,z)) {
        const s=w.groundAt(x,z)?.surface;
        if (/sidewalk|trail|driveway|parking|lot|hard/.test(s ?? '') && !ringNear(ring,x,z,0) ) add('walk-in-median',x,z,s);
      }
    }
    let paintTris=0;
    for (const t of w.tiles.values()) for (const m of t.packets) if (m.material==='paint' && m.color) {
      const p=m.position,ix=m.index,c=m.color;
      for (let q=0;q<ix.length;q+=3) {
        const a=ix[q]*3,x=(p[a]+p[ix[q+1]*3]+p[ix[q+2]*3])/3,z=(p[a+2]+p[ix[q+1]*3+2]+p[ix[q+2]*3+2])/3;
        if (!near(x,z) || from(x,z)>R) continue;
        paintTris++;
        // Tooled joints and tactile pads belong on walks.
        const k=ix[q]*(c.length/(p.length/3));
        if (Math.abs(c[k]-c[k+1])<6 && c[k]<80 || c[k]>140 && c[k+2]<40 && c[k+1]<130) continue;
        const g=w.groundAt(x,z,p[a+1]+.05);
        if (g && /^(ground|sidewalk|path|trail|court|bed)$/.test(g.surface)) add('paint-off-surface',x,z,g.surface,p[a+1]);
      }
    }
    totals.paintTriangles=paintTris;
    // E6. What a wheel or a foot meets along every drive and walk: no step but a kerb's lip.
    const along=(line,rule,most)=>{
      let last=null;
      for (let i=1;i<line.length;i++) {
        const [a,b]=[line[i-1],line[i]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.25));
        for (let k=0;k<n;k++) {
          const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
          if (from(x,z)>R) {last=null;continue;}
          const g=w.groundAt(x,z,(last?.y ?? 1e4)+.4);
          if (!g || g.provisional) {last=null;continue;}
          if (last && Math.abs(g.y-last.y)>most && !/curb/.test(g.surface+last.surface)) add(rule,x,z,`${last.surface}/${g.surface} ${(g.y-last.y).toFixed(2)} m`,g.y);
          last=g;
        }
      }
    };
    let ways=0;
    for (const t of w.tiles.values()) {
      for (const d of t.meta?.streetscape?.drives ?? []) {ways++;along(d,'drive-step',.06);}
      for (const l of t.meta?.walks ?? []) {ways++;along(l,'walk-step',.06);}
    }
    totals.ways=ways;
  }
  houseRules();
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
  // H1-H9 (houses). How the pieces of one house meet, read off what is drawn: an opening has its wall behind it and nothing of its
  // own house in front of it (roof, another wing, a porch roof); seen from above, a house is roof all over, with no gap where
  // planes fail to meet and no level strip or eave trim along its top; no roof or wall stands far outside the walls' outline
  // (wings and dormers poking through); a chimney stands on its roof or the ground, clear of the eaves, above the roof round it;
  // a garage door opens onto a drive.
  function houseRules() {
    const HOME=/^(house|rowhouse|townhouse|tripledecker|duplex|mobilehome)$/,homes=new Map();
    for (const t of tiles) for (const s of t.meta?.buildings?.structures ?? []) if (HOME.test(s.kind) && s.ring?.length>2 && near(s.centre[0],s.centre[2])) homes.set(s.id,{s,ring:s.ring,roof:[],wall:[],trim:[],open:[]});
    // The outline the house was built on (its collider), not the mapped one.
    for (const t of tiles) for (const c of t.colliders ?? []) if (c.kind==='building' && c.ring && homes.has(c.id)) homes.get(c.id).ring=c.ring;
    const take=(list,p,a,b,c)=>{const P=p.position;list.push(P[a*3],P[a*3+1],P[a*3+2],P[b*3],P[b*3+1],P[b*3+2],P[c*3],P[c*3+1],P[c*3+2]);};
    for (const t of tiles) for (const p of t.packets ?? []) {
      const into={bldgRoof:'roof',bldgWall:'wall',bldgTrim:'trim',bldgDetail:'trim',bldgOpening:'open'}[p.material];
      if (!into || !p.parts || !p.position?.length) continue;
      const kind=p.extra?.aOpen;
      for (const q of p.parts) {
        const h=homes.get(q.id);
        if (!h) continue;
        if (into!=='open') {for (let i=q.start;i<q.start+q.count;i+=3) take(h[into],p,p.index[i],p.index[i+1],p.index[i+2]);continue;}
        // Openings are quads of two triangles: four corners, the front normal and the style.
        for (let i=q.start;i+5<q.start+q.count+1;i+=6) {
          const v=[...new Set([...p.index.slice(i,i+6)])];
          if (v.length!==4) {i-=3;continue;}
          v.sort((a,b)=>a-b);
          const P=k=>[p.position[v[k]*3],p.position[v[k]*3+1],p.position[v[k]*3+2]],n0=[p.normal[v[0]*3],p.normal[v[0]*3+1],p.normal[v[0]*3+2]],nl=Math.hypot(...n0) || 1,n=n0.map(q=>q/nl);
          const e=kind?kind.array.slice(v[0]*kind.itemSize,v[0]*kind.itemSize+kind.itemSize):[0,0,0,0];
          h.open.push({c:[P(0),P(1),P(2),P(3)],n,type:Math.floor(e[2]/256)%32});
        }
      }
    }
    const hit=(tris,o,d,far)=>{
      let best=far;
      for (let i=0;i<tris.length;i+=9) {
        const ax=tris[i],ay=tris[i+1],az=tris[i+2],e1x=tris[i+3]-ax,e1y=tris[i+4]-ay,e1z=tris[i+5]-az,e2x=tris[i+6]-ax,e2y=tris[i+7]-ay,e2z=tris[i+8]-az;
        const px=d[1]*e2z-d[2]*e2y,py=d[2]*e2x-d[0]*e2z,pz=d[0]*e2y-d[1]*e2x,det=e1x*px+e1y*py+e1z*pz;
        if (Math.abs(det)<1e-9) continue;
        const f=1/det,sx=o[0]-ax,sy=o[1]-ay,sz=o[2]-az,u=(sx*px+sy*py+sz*pz)*f;
        if (u<0 || u>1) continue;
        const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(d[0]*qx+d[1]*qy+d[2]*qz)*f;
        if (v<0 || u+v>1) continue;
        const k=(e2x*qx+e2y*qy+e2z*qz)*f;
        if (k>1e-4 && k<best) {best=k;hit.i=i;}
      }
      return best<far?best:null;
    };
    const upOf=(tris,i)=>{const e1=[tris[i+3]-tris[i],tris[i+4]-tris[i+1],tris[i+5]-tris[i+2]],e2=[tris[i+6]-tris[i],tris[i+7]-tris[i+1],tris[i+8]-tris[i+2]];
      const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];return Math.abs(n[1])/(Math.hypot(...n) || 1);};
    // Signed distance to the outline: negative inside.
    const edge=(ring,x,z)=>{let best=Infinity;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i],ux=bx-ax,uz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz || 1)));best=Math.min(best,Math.hypot(x-ax-ux*t,z-az-uz*t));}return ringInside(ring,x,z)?-best:best;};
    const once=new Set(),flag=(rule,h,x,z,note,y)=>{const k=rule+h.s.id;if (once.has(k)) return;once.add(k);add(rule,x,z,`${h.s.kind} ${h.s.id.slice(2,10)} ${note}`,y);};
    let n=0,openings=0,garages=0,chimneys=0;const kinds={};
    for (const h of homes.values()) kinds[h.s.kind+(h.roof.length?'':'-noroof')]=(kinds[h.s.kind+(h.roof.length?'':'-noroof')] ?? 0)+1;
    for (const h of homes.values()) {
      if (!h.roof.length || !h.wall.length) continue;
      n++;
      const {s,ring}=h,g=w.groundAt(s.centre[0],s.centre[2])?.y ?? s.centre[1];
      let top=-Infinity;for (let i=1;i<h.roof.length;i+=3) top=Math.max(top,h.roof[i]);
      // H1/H2. Openings: wall behind, nothing of the house in front.
      for (const o of h.open) {
        openings++;
        const [a,b,,d]=o.c,blockedBy=[];let behind=0,front=0;
        for (const fu of [.15,.5,.85]) for (const fv of [.15,.5,.85]) {
          const p=[0,1,2].map(k=>a[k]+(b[k]-a[k])*fu+(d[k]-a[k])*fv+o.n[k]*.03);
          if (hit(h.wall,p,o.n.map(v=>-v),.3)!==null) behind++;
          const r1=hit(h.roof,p,o.n,.45),w1=hit(h.wall,p,o.n,.45);
          if (r1!==null || w1!==null) {front++;blockedBy.push(r1!==null?'roof':'wall');}
        }
        const m=[(a[0]+o.c[2][0])/2,(a[1]+o.c[2][1])/2,(a[2]+o.c[2][2])/2];
        const facing=`n=${o.n[0].toFixed(2)},${o.n[2].toFixed(2)}`;
        if (front>=2) add('house-opening-blocked',m[0],m[2],`${s.id.slice(2,10)} t${o.type} ${front}/9 ${[...new Set(blockedBy)].join('+')} ${facing}`,m[1]);
        if (9-behind>=2) add('house-opening-off-wall',m[0],m[2],`${s.id.slice(2,10)} t${o.type} ${9-behind}/9 ${facing}`,m[1]);
        // H8. A garage door opens onto a drive, never into a wall.
        if (o.type===8 || o.type===9) {
          garages++;
          const c=[(a[0]+b[0])/2,a[1],(a[2]+b[2])/2],l=Math.hypot(o.n[0],o.n[2]) || 1,ux=o.n[0]/l,uz=o.n[2]/l;
          const at=k=>w.groundAt(c[0]+ux*k,c[2]+uz*k,c[1]+1.5)?.surface ?? '';
          if (at(1.2)==='building' || hit(h.wall,[c[0]+ux*.05,c[1]+1,c[2]+uz*.05],[ux,0,uz],3)!==null) add('house-garage-into-wall',c[0],c[2],s.id.slice(2,10),c[1]);
          else if (![1.2,2.5,4,6,8].some(k=>/road|driveway|parking|hard|gravel|lot|drive/.test(at(k)))) add('house-garage-no-drive',c[0],c[2],`${s.id.slice(2,10)} ${at(2.5)}`,c[1]);
        }
      }
      // H3/H4/H5. From above: roof all over; no level strip at the top of a pitched roof; no eave trim inside the outline.
      let [x0,z0,x1,z1]=[Infinity,Infinity,-Infinity,-Infinity];
      for (const [x,z] of ring) {x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}
      let trimY=0,cells=0,holes=0,sloped=0,flatTop=0,trimTop=0,hx=0,hz=0,fx=0,fz=0;
      for (let x=x0+.3;x<x1;x+=.6) for (let z=z0+.3;z<z1;z+=.6) {
        if (edge(ring,x,z)>-.6) continue;
        cells++;
        const o=[x,top+2,z],dn=[0,-1,0],rr=hit(h.roof,o,dn,60),ri=hit.i,tt=hit(h.trim,o,dn,60),ti=hit.i;
        if (rr===null) {holes++;hx=x;hz=z;continue;}
        const up=upOf(h.roof,ri);
        if (up<.995) sloped++;
        else if (top+2-rr>top-.6) {flatTop++;fx=x;fz=z;}
        if (tt!==null && tt<rr-.01 && upOf(h.trim,ti)>.995 && top+2-tt>top-1.2 && top+2-tt<top+.2) {trimTop++;fx=x;fz=z;trimY=top+2-tt;}
      }
      if (cells>4) {
        if (holes>=2 && holes>cells*.02) flag('house-roof-gap',h,hx,hz,`${holes}/${cells}`,top);
        if (sloped>cells*.6 && flatTop>=2) flag('house-roof-flat-top',h,fx,fz,`${flatTop}/${cells}`,top);
        if (trimTop>=2) flag('house-trim-on-roof',h,fx,fz,`${trimTop}/${cells} ${(trimY-top).toFixed(2)} m`,trimY);
      }
      // H6/H7. Roofs and walls stand within reach of the outline (eaves, porches and stoops aside).
      // Porch and stoop roofs stand out at the first floor; what stands out higher up is a wing or dormer through its neighbour.
      const high=(x,y,z)=>y-Math.max(w.groundAt(x,z,y)?.y ?? g,g)>4.4;
      // Level porch roofs (stacked porches) and narrow walls (chimney stacks) are allowed out.
      const out=(list,i,most,sloped)=>{
        if (sloped && upOf(list,i)>.98) return;
        const xs=[list[i],list[i+3],list[i+6]],zs=[list[i+2],list[i+5],list[i+8]];
        if (!sloped && Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))<1.6) return;
        for (let k=i;k<i+9;k+=3) {const o=edge(ring,list[k],list[k+2]);if (o>most && high(list[k],list[k+1],list[k+2])) return [list[k],list[k+1],list[k+2],o];}
      };
      for (let i=0;i<h.roof.length;i+=9) {const q=out(h.roof,i,1.05,true);if (q) {flag('house-roof-beyond-walls',h,q[0],q[2],`${q[3].toFixed(1)} m`,q[1]);break;}}
      for (let i=0;i<h.wall.length;i+=9) {const q=out(h.wall,i,.4,false);if (q) {flag('house-wall-beyond-outline',h,q[0],q[2],`${q[3].toFixed(1)} m`,q[1]);break;}}
      // H9. Chimneys: narrow upright triangles of wall that rise to the roof's top, gathered into stacks.
      const narrow=[];
      for (let i=0;i<h.wall.length;i+=9) {
        const q=h.wall,xs=[q[i],q[i+3],q[i+6]],ys=[q[i+1],q[i+4],q[i+7]],zs=[q[i+2],q[i+5],q[i+8]];
        const wide=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs)),y1=Math.max(...ys);
        const e1x=xs[1]-xs[0],e1z=zs[1]-zs[0],e2x=xs[2]-xs[0],e2z=zs[2]-zs[0],e1y=ys[1]-ys[0],e2y=ys[2]-ys[0],nx=e1y*e2z-e1z*e2y,nz=e1x*e2y-e1y*e2x;
        if (wide>.2 && wide<1.5 && upOf(q,i)<.1 && y1>top-.5) narrow.push(Object.assign([(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2,Math.min(...ys),y1,Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],{dir:Math.round(Math.atan2(nx,nz)/(Math.PI/4))&7}));
      }
      const stacks=[];
      for (const q of narrow) {const c=stacks.find(c=>Math.hypot(c[0]-q[0],c[1]-q[1])<1);if (c) {c.dirs.add(q.dir);c[2]=Math.min(c[2],q[2]);c[3]=Math.max(c[3],q[3]);c[4]=Math.min(c[4],q[4]);c[5]=Math.max(c[5],q[5]);c[6]=Math.min(c[6],q[6]);c[7]=Math.max(c[7],q[7]);c.n++;} else stacks.push(Object.assign(q.slice(),{n:1,dirs:new Set([q.dir])}));}
      for (const c of stacks) {
        // A stack has four sides; two faces meeting at a corner are a wall's end, not a chimney.
        if (c.n<4 || c.dirs.size<3) continue;
        chimneys++;
        const [cx,cz,y0,y1,ax,bx,az,bz]=c,gr=w.groundAt(cx,cz)?.y ?? g,corners=[[ax+.02,az+.02],[bx-.02,az+.02],[ax+.02,bz-.02],[bx-.02,bz-.02]];
        const roofUnder=corners.map(([x,z])=>{const t=hit(h.roof,[x,y1+.05,z],[0,-1,0],30);return t===null?-Infinity:y1+.05-t;});
        if (y0>gr+.4 && roofUnder.some(y=>y<y0-.05)) add('house-chimney-floating',cx,cz,`${s.id.slice(2,10)} ${(y0-Math.min(...roofUnder.map(y=>Number.isFinite(y)?y:gr))).toFixed(2)} m`,y0);
        if (y0>gr+1 && corners.some(([x,z])=>edge(ring,x,z)>-.25)) add('house-chimney-at-eave',cx,cz,s.id.slice(2,10),y0);
        const over=hit(h.roof,[cx,top+20,cz],[0,-1,0],40);
        if (over!==null && top+20-over>y1-.25) add('house-chimney-buried',cx,cz,`${s.id.slice(2,10)} ${(top+20-over-y1).toFixed(2)} m`,y1);
      }
    }
    Object.assign(totals,{kinds,houses:n,houseOpenings:openings,houseGarageDoors:garages,houseChimneys:chimneys});
  }
}
