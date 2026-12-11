// A parking aisle can pass several short banks separated by fingers of
// landscaping. Where the map traces both returns of a bank, fit the bays
// between them. A single phase for the entire aisle loses the end stalls.
export function aislePockets(lot,run,grid) {
  const out=[],{c,s}=grid;
  for (const {outer} of lot.polys) {
    const points=outer.map(([x,z])=>({u:x*c+z*s,v:-x*s+z*c-run.v}));
    const n=points.length;
    for (let i=0;i<n;i++) {
      const a=points[i],b=points[(i+1)%n],length=Math.abs(b.u-a.u);
      if (length<9 || length>45 || Math.abs(a.v-b.v)>length*.07) continue;
      const u0=Math.min(a.u,b.u),u1=Math.max(a.u,b.u);
      if (u0<run.u0-5 || u1>run.u1+5) continue;
      const head=Math.sign(a.v);
      // Both sides must return towards the aisle, stopping at its edge.
      const returns=(p,q)=>Math.abs(p.u-q.u)<1 && head*q.v>2.2 && head*q.v<5.3 &&
        head*(p.v-q.v)>3.5 && head*(p.v-q.v)<6.5;
      const before=points[(i+n-1)%n],after=points[(i+2)%n];
      if (!returns(a,before) || !returns(b,after)) continue;
      const gap=Math.min(Math.abs(a.v),Math.abs(b.v));
      if (gap<7.8 || gap>10) continue;
      // Use the actual back kerb as datum, keeping both ends inside it.
      const theta=grid.theta+Math.atan((b.v-a.v)/(b.u-a.u)),ux=Math.cos(theta),uz=Math.sin(theta);
      const [x,z]=outer[a.u<b.u?i:(i+1)%n],span=Math.hypot(length,b.v-a.v);
      const count=Math.round((span-.45)/grid.pitch),pitch=Math.min(2.95,(span-.45)/count);
      if (pitch<2.5) continue;
      const phase=x*ux+z*uz+(span-pitch*count)/2,v=-x*uz+z*ux-head*.2;
      const reach=Math.min(Math.abs(a.v-before.v),Math.abs(b.v-after.v));
      const depth=Math.min(grid.depth,Math.max(4.8,Math.min(gap-3.25,reach-.2)));
      const h={v0:head>0?v-depth:v,v1:head>0?v:v+depth,head,module:0,lean:0};
      out.push({...grid,key:grid.key+'|p:'+out.length,c:ux,s:uz,theta,pitch,phase,depth,dv:depth,
        halves:[h],pocket:count});
    }
  }
  return out;
}

// A narrow planted strip against the back kerb sometimes gets closed up
// as extra asphalt. Require continuous support across the bank, stopping
// short of any intervening path or drive.
export function pocketBorders(rows,planter,clear) {
  const borders=[];
  if (!planter) return borders;
  for (const row of rows) {
    const g=row.grid;
    if (!g?.pocket || row.stalls.length<g.pocket*.7) continue;
    const {c,s,pitch,phase}=g,h=g.halves[0],v=h.head>0?h.v1:h.v0;
    const at=(u,d)=>[u*c-(v+h.head*d)*s,u*s+(v+h.head*d)*c];
    const a=phase-.2,b=phase+g.pocket*pitch+.2;
    let width=0;
    for (let d=1;d<=7;d++) {
      let hits=0,total=0,blocked=false;
      for (let u=a+.5;u<b;u++) {
        const p=at(u,d);
        if (!clear(...p)) {blocked=true;break;}
        if (planter(...p)) hits++;
        total++;
      }
      if (blocked || hits<total*.6) break;
      width=d;
    }
    if (width>=3) borders.push({outer:[at(a,.1),at(b,.1),at(b,width),at(a,width)]});
  }
  return borders;
}
