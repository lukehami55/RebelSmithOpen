// Runs inside the page (window.rebel): measures faults in the generated world that can be
// stated as rules. Returns {counts:{rule:n}, faults:[{rule,x,z,y,note}]}.
export function auditPage(radius=420) {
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
  instances(/^veg:(?!.*(shrub|bush|flower|hedge|grass))/);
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
  Object.assign(totals,{houses,drives:reached,tiles:tiles.length});
  const counts={};
  for (const f of faults) counts[f.rule]=(counts[f.rule] ?? 0)+1;
  return {counts,totals,faults};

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
