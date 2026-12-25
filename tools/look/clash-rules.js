// What may not touch what. Runs in a page on generated tiles alone (no renderer), or inside audit-page.js.
// input: {tiles:[{key,bounds,packets,instances,colliders,meta,index}], ground(x,z,yHint)->{y,surface(material)}, sizes:{kind:[x0,y0,z0,x1,y1,z1]},
//         forms:{name:[height,radius]}, box:[w,n,e,s], roads:[lane]}
// -> {counts, totals, faults:[{rule,x,z,y,note}]}. Self-contained: it is sent to the page as text.
export function clashes({tiles,ground,sizes,forms,box}) {
  const faults=[],totals={},inBox=(x,z)=>x>=box[0] && x<box[2] && z>=box[1] && z<box[3];
  const add=(rule,x,z,note='',y=0)=>{if (inBox(x,z)) faults.push({rule,x:+x.toFixed(1),z:+z.toFixed(1),y:+y.toFixed(1),note});};
  const tally=(k,n=1)=>{totals[k]=(totals[k] ?? 0)+n;};
  const SURF={street:'road',gutter:'gutter',curb:'curb',deck:'deck',lot:'lot',driveAsphalt:'drive',driveConcrete:'drive',sidewalk:'walk',trail:'walk',bed:'water',bedDeep:'water',poolShell:'pool',waterDock:'dock',recSurface:'court',ground:'ground',ballast:'ballast'};
  const surf=(x,z,y)=>{const g=ground(x,z,y);return g?{y:g.y,s:g.hard?'hard':SURF[g.surface] ?? g.surface}:null;};

  // ---- things ---------------------------------------------------------------------------------
  // {cls, kind, x,z, ux,uz,hu,hv | r | ring, y0,y1, id, tile}
  const things=[];
  const CLASS=[[/^car\.parked/,'car'],[/^sign\./,'sign'],[/^lamp\./,'lamp'],[/^signal\.mast/,'signal'],[/^pole\.|^pylon/,'pole'],[/^hydrant/,'hydrant'],[/^mailbox/,'mailbox'],[/^utility\.cabinet/,'cabinet'],
    [/^(bench|bin|planter|newspaper|shelter|bikerack)/,'furniture'],[/^lot\.(?!stop)|^fuel/,'lotthing'],[/^boat\./,'boat'],[/^water\.(lift|raft|canopy)/,'float'],
    [/^play\./,'play'],[/^sport\./,'sport'],[/^golf\./,'golf'],[/^site\./,'site'],[/^yard\./,'yard'],[/^street\./,'street'],[/^industry\.(dryVan|reefer|reeferUnit|flatbed|tanker|chassis|container|doors|rollDoor|schoolBus|transitBus|rv|boat|cargoVan)/,'stand'],[/^(industry|rural|freight|roof)\./,'site']];
  const SKIP=/wire|signal\.head|utility\.cover|water\.(pile|reeds|stone|lily|cordgrass|buoy)|rail\.|Wire|netBand|base$|mound|\.net$|gateNet|soccerNet|lacrosseNet|lampGlow|bldg|porchLamp|puttFlag|rake|teeMarker|veg:(bunchgrass|flowers|fern|mulch|corn|soybean|sorghum|grain|cotton|vegetable|vineyard|hay)|^roof\.|^industry\.(rtg|crane|dropLine|\w*Car|truck|locomotive|boxcar|gondola|\w*Hopper|autorack|hopperBay|bulkLoad|wearPatch)/;
  for (const t of tiles) for (const p of t.instances ?? []) {
    if (SKIP.test(p.kind)) continue;
    const veg=p.kind.startsWith('veg:')?p.kind.slice(4):null,size=sizes[p.kind],cls=veg?(/shrub|boxwood|hedge|juniper|sapling|agave|creosote|barrel|rock|yucca|yew|holly|privet|hydrangea|azalea|rhododendron|lilac|forsythia|burning|barberry|spirea|rose|palmetto|sage|thornbrush|arborvitae/.test(veg)?'shrub':'tree'):CLASS.find(([r])=>r.test(p.kind))?.[1];
    if (!cls || !veg && !size) continue;
    for (let k=0;k<p.count;k++) {
      // A parked car's sy says who parks there (fleet.js HERE), not its size.
      const d=p.data,o=k*12,x=d[o],y=d[o+1],z=d[o+2],yaw=d[o+3],sx=d[o+4],sy=p.kind==='car.parked'?1:d[o+5],sz=d[o+6];
      if (veg) {
        const [H,R]=forms[veg] ?? [4,2],h=H*sy,r=R*(sx+sz)/2;
        things.push({cls,kind:p.kind,x,z,r:cls==='tree'?Math.max(.08,Math.min(.6,h*.0155)):r*.6,crown:r,h,y0:y,y1:y+h,base:y,limb:d[o+7]});
        continue;
      }
      if (/signal\.mast/.test(p.kind)) {things.push({cls,kind:p.kind,x,z,r:.25,y0:y,y1:y+6,base:y});continue;}
      let b=size;
      const c=Math.cos(yaw),s=Math.sin(yaw),cx=(b[0]+b[3])/2*sx,cz=(b[2]+b[5])/2*sz,hu=(b[3]-b[0])/2*sx,hv=(b[5]-b[2])/2*sz;
      // Lamps and poles: their foot, not their arm.
      const foot=/^(lamp|pole|pylon)/.test(p.kind);
      things.push(foot?{cls,kind:p.kind,x,z,r:.18,y0:y,y1:y+b[4]*sy,base:y}:{cls,kind:p.kind,x:x+cx*c+cz*s,z:z-cx*s+cz*c,ux:c,uz:-s,hu,hv,y0:y+b[1]*sy,y1:y+b[4]*sy,base:y,px:x,pz:z,tilt:d[o+11]});
    }
  }
  const ringBox=r=>r.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
  for (const t of tiles) for (const c of t.colliders ?? []) {
    const cls=/^building$/.test(c.kind)?'building':c.kind==='fence'?'fence':c.kind==='dock'?'dock':c.kind==='sign'?'siteSign':c.kind==='deck'?'bridge':c.kind==='pier'?'pier':c.kind==='wall'?'wall':c.kind==='post' || c.kind==='porch'?'post':null;
    if (!cls) continue;
    if (c.type==='cylinder') things.push({cls,kind:c.kind,x:c.x,z:c.z,r:c.r,y0:c.y0,y1:c.y1,id:c.id,tile:t.key});
    else if (c.ring?.length>2) {const x=c.ring.reduce((q,p)=>q+p[0],0)/c.ring.length,z=c.ring.reduce((q,p)=>q+p[1],0)/c.ring.length;things.push({cls,kind:c.kind,x,z,ring:c.ring,y0:c.y0,y1:c.y1,id:c.id,tile:t.key});}
  }
  for (const a of things) {
    a.box=a.ring?ringBox(a.ring):a.r!==undefined?[a.x-a.r,a.z-a.r,a.x+a.r,a.z+a.r]:(()=>{const p=Math.abs(a.ux)*a.hu+Math.abs(a.uz)*a.hv,q=Math.abs(a.uz)*a.hu+Math.abs(a.ux)*a.hv;return [a.x-p,a.z-q,a.x+p,a.z+q];})();
    if (inBox(a.x,a.z)) tally(a.cls);
  }

  // ---- shapes ---------------------------------------------------------------------------------
  const inRing=(ring,x,z)=>{let v=false;for (let i=0,j=ring.length-1;i<ring.length;j=i++) if ((ring[i][1]>z)!==(ring[j][1]>z) && x<(ring[j][0]-ring[i][0])*(z-ring[i][1])/(ring[j][1]-ring[i][1])+ring[i][0]) v=!v;return v;};
  const ringGap=(ring,x,z)=>{let best=Infinity;for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],dx=ring[i][0]-ax,dz=ring[i][1]-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));best=Math.min(best,Math.hypot(x-ax-dx*u,z-az-dz*u));}return best;};
  /** Signed distance to a thing's plan outline: negative inside. */
  const depth=(a,x,z)=>{
    if (a.r!==undefined) return Math.hypot(x-a.x,z-a.z)-a.r;
    if (a.ring) {const g=ringGap(a.ring,x,z);return inRing(a.ring,x,z)?-g:g;}
    const dx=x-a.x,dz=z-a.z,u=Math.abs(dx*a.ux+dz*a.uz)-a.hu,v=Math.abs(dz*a.ux-dx*a.uz)-a.hv;
    return u<0 && v<0?Math.max(u,v):Math.hypot(Math.max(0,u),Math.max(0,v));
  };
  const spots=a=>{
    if (a.r!==undefined) return [[a.x,a.z],...[0,1,2,3].map(k=>[a.x+Math.cos(k*1.5708)*a.r*.9,a.z+Math.sin(k*1.5708)*a.r*.9])];
    if (a.ring) {const out=[[a.x,a.z]];a.ring.forEach((p,i)=>{const q=a.ring[(i+1)%a.ring.length],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/1.5));for (let k=0;k<n;k++) out.push([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]);});return out;}
    const out=[];
    for (let i=-2;i<=2;i++) for (let j=-1;j<=1;j++) out.push([a.x+a.ux*a.hu*.96*i/2-a.uz*a.hv*.96*j,a.z+a.uz*a.hu*.96*i/2+a.ux*a.hv*.96*j]);
    return out;
  };
  /** How far two things go into one another in plan, over the heights they share; 0 when apart. */
  const bite=(a,b)=>{
    if (Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)<.12) return 0;
    let d=0;
    for (const [p,q] of [[a,b],[b,a]]) for (const [x,z] of spots(p)) d=Math.max(d,-depth(q,x,z));
    return d;
  };
  const bins=new Map(),CELL=10;
  for (const a of things) for (let j=Math.floor(a.box[1]/CELL);j<=Math.floor(a.box[3]/CELL);j++) for (let i=Math.floor(a.box[0]/CELL);i<=Math.floor(a.box[2]/CELL);i++) {const k=i*65536+j;if (!bins.has(k)) bins.set(k,[]);bins.get(k).push(a);}
  const around=(bx,f)=>{const seen=new Set();for (let j=Math.floor(bx[1]/CELL);j<=Math.floor(bx[3]/CELL);j++) for (let i=Math.floor(bx[0]/CELL);i<=Math.floor(bx[2]/CELL);i++) for (const b of bins.get(i*65536+j) ?? []) if (!seen.has(b) && b.box[0]<bx[2] && b.box[2]>bx[0] && b.box[1]<bx[3] && b.box[3]>bx[1]) {seen.add(b);f(b);}};

  // ---- 1. ground a thing may not stand on -----------------------------------------------------
  const BAD={sign:/road|gutter|curb|lot|drive|water|pool/,siteSign:/road|gutter|curb|lot|drive|walk|water|pool|court/,lamp:/road|gutter|curb|drive|water|pool|court/,signal:/road|gutter|curb|lot|drive|water/,pole:/road|gutter|curb|lot|drive|walk|water|pool|court/,
    hydrant:/road|gutter|curb|lot|drive|water|pool/,mailbox:/road|gutter|drive|lot|walk|water|pool/,cabinet:/road|gutter|curb|lot|drive|walk|water/,furniture:/road|gutter|curb|lot|drive|water|pool/,tree:/road|gutter|curb|lot|drive|walk|water|pool|dock|court|ballast/,shrub:/road|gutter|curb|lot|drive|walk|water|pool|dock|court|ballast/,
    fence:/road|gutter|curb|lot|drive|water/,play:/road|gutter|lot|drive|water|pool/,sport:/road|gutter|lot|drive|water|pool/,golf:/road|gutter|lot|water/,site:/road|gutter|curb|lot|drive|water|pool/,yard:/road|gutter|curb|lot|walk|water|pool/,car:/ground|water|court|walk|curb/,boat:/ground|road|walk|curb/,post:/road|gutter|curb/,pier:/road|gutter/,building:/road/};
  for (const a of things) {
    const bad=BAD[a.cls];
    if (!bad || !inBox(a.x,a.z)) continue;
    if (a.cls==='wall' || a.cls==='pier' || a.cls==='building' || a.cls==='post') {
      // Only what stands in the traffic's space above that surface.
      let hit=null,n=0;
      for (const [x,z] of spots(a)) {const g=surf(x,z,a.y0+1.5);if (g && bad.test(g.s) && a.y0<g.y+3.8 && a.y1>g.y+.5) {n++;hit??=[x,z,g];}}
      if (hit && n>(a.cls==='building'?2:0)) add(`${a.cls}-on-${hit[2].s}`,hit[0],hit[1],a.id ?? '',hit[2].y);
      continue;
    }
    if (/^site\.(poolLadder|handRail|umbrella)|diving|lifeguard/.test(a.kind)) continue;
    if (a.kind==='boat.canoe' || a.kind==='boat.kayak') continue;
    let worst=null,n=0;
    const list=spots(a);
    for (const [x,z] of list) {const g=surf(x,z,(a.base ?? a.y0)+.6);if (g && bad.test(g.s) && Math.abs(g.y-(a.base ?? a.y0))<2.5) {n++;if (!worst || /road|water/.test(g.s)) worst=[x,z,g.s];}}
    const least=a.cls==='car'?4:a.cls==='boat'?4:1;
    if (worst && n>=least) add(`${a.cls}-on-${worst[2]}`,a.x,a.z,`${a.kind} ${n}/${list.length}`,a.base ?? a.y0);
    // ---- 2. floating, sunk or on a slope
    if (/^(boat)$/.test(a.cls) || a.ring) continue;
    const g=surf(a.px ?? a.x,a.pz ?? a.z,a.base+1);
    if (g && !/site\.|play\.|sport\.|street\./.test(a.kind)) {
      const d=a.base-g.y;
      if (d>.25) add(`${a.cls}-floats`,a.x,a.z,`${a.kind} ${d.toFixed(2)} m`,a.base);
      else if (d<-.45 && a.cls!=='tree') add(`${a.cls}-sunk`,a.x,a.z,`${a.kind} ${d.toFixed(2)} m`,a.base);
    }
    if (/bench|picnicTable|shelter|bikerack|bin|planter|cabinet|shed|playset|grill/i.test(a.kind) && a.hu) {
      const hs=list.map(([x,z])=>surf(x,z,a.base+1)?.y).filter(v=>v!==undefined),fall=Math.max(...hs)-Math.min(...hs);
      if (fall>.38) add('furniture-on-slope',a.x,a.z,`${a.kind} ${fall.toFixed(2)} m`,a.base);
    }
  }

  // ---- 3. things in one another ---------------------------------------------------------------
  const SOLID=new Set(['building','fence','dock','siteSign','pier','wall','post','car','sign','lamp','signal','pole','hydrant','mailbox','cabinet','furniture','lotthing','boat','float','play','sport','golf','site','yard','tree','shrub','street']);
  const FREE={'post building':1,'building building':1,'post post':1,'wall wall':1,'pier wall':1,'pier pier':1,'bridge wall':1,'bridge pier':1,'bridge bridge':1,'fence fence':1,'play play':1,'sport sport':1,'golf golf':1,'site site':1,'yard yard':1,'site play':1,'dock fence':1,'dock dock':1,
    'boat float':1,'float float':1,'shrub shrub':1,'shrub tree':1,'tree tree':1,'fence sport':1,'golf sport':1,'pier post':1,'dock pier':1,'fence post':1,'fence golf':1,'boat dock':0,'dock wall':1,'street street':1};
  const REACH={tree:.05,shrub:.18,sign:.04,lamp:.05,pole:.05,fence:.05,building:.1,car:.12,boat:.12};
  for (const a of things) {
    if (!SOLID.has(a.cls) || !inBox(a.x,a.z)) continue;
    around(a.box,b=>{
      if (b===a || !SOLID.has(b.cls) || a.cls>b.cls || a.cls===b.cls && (a.x<b.x || a.x===b.x && a.z<=b.z)) return;
      const key=`${a.cls} ${b.cls}`;
      if (FREE[key] || a.id && a.id===b.id) return;
      if (a.cls==='building' && b.cls==='post') return;
      if (/shelter|umbrella|shadeSail|canopy|pergola|arbor/i.test(a.kind+b.kind) && /site|yard|furniture/.test(a.cls+b.cls) && a.cls!=='building' && b.cls!=='building') return;
      const d=bite(a,b),need=Math.max(REACH[a.cls] ?? .06,REACH[b.cls] ?? .06);
      if (d>need) add(`${a.cls}+${b.cls}`,(a.x+b.x)/2,(a.z+b.z)/2,`${a.kind} ${b.kind} ${d.toFixed(2)} m`,Math.max(a.y0,b.y0));
    });
  }
  // Building against building: plain solids of different buildings sharing more than a wall's thickness.
  for (const a of things) if (a.cls==='building' && a.ring && inBox(a.x,a.z)) around(a.box,b=>{
    if (b.cls!=='building' || !b.ring || !(a.id<b.id) || !a.id || !b.id) return;
    const d=bite(a,b);
    if (d>.6) add('building+building',b.x,b.z,`${a.id} ${b.id} ${d.toFixed(1)} m`,Math.max(a.y0,b.y0));
  });
  // Docks of different owners across one another.
  for (const a of things) if (a.cls==='dock' && a.ring && inBox(a.x,a.z)) around(a.box,b=>{
    if (b.cls==='dock' && b.ring && a.id<b.id && bite(a,b)>.35) add('dock+dock',a.x,a.z,`${a.id} ${b.id}`,a.y0);
  });
  // Crowns deep in walls, or standing before a door.
  const doors=[...new Map(tiles.flatMap(t=>(t.meta.buildings?.frontage ?? []).flatMap(f=>[f.door,...(f.doors ?? [])].filter(Boolean).map(d=>[`${d.x.toFixed(1)},${d.z.toFixed(1)}`,d])))).values()];
  for (const a of things) if (a.cls==='tree' && inBox(a.x,a.z)) {
    const [wide,tall]=[a.crown,a.h];
    around([a.x-wide,a.z-wide,a.x+wide,a.z+wide],b=>{
      if (b.cls!=='building' || a.crownHit || b.y1<a.y0+tall*.45 || b.y0>a.y0+tall*.8) return;
      const gap=depth(b,a.x,a.z);
      if (gap>=0 && wide-gap>Math.max(1.5,wide*.5)) {a.crownHit=true;add('crown-in-building',a.x,a.z,`${a.kind} ${(wide-gap).toFixed(1)} m`,a.y0);}
    });
  }
  // Crowns low over walks, drives, lots and lanes: they are limbed up, moved or narrowed (vegetation headroom.js).
  const HEAD={walk:2.3,drive:2.4,lot:2.7,road:3.9};
  for (const a of things) if (a.cls==='tree' && inBox(a.x,a.z) && !/palm|saguaro/.test(a.kind)) {
    const under=Math.max(a.limb ?? 0,(/spruce|fir|cypress/.test(a.kind)?.05:.2)*a.h);
    let worst=null;
    for (let k=0;k<8 && !worst;k++) for (const f of [.55,.85]) {
      const g=surf(a.x+Math.cos(k*.785)*a.crown*f,a.z+Math.sin(k*.785)*a.crown*f,a.base),need=g && HEAD[g.s];
      if (need && under<need-.25) {worst=g.s;break;}
    }
    if (worst) add(`crown-low-${worst}`,a.x,a.z,`${a.kind} underside ${under.toFixed(1)} m`,a.y0);
  }
  for (const d of doors) around([d.x-3,d.z-3,d.x+3,d.z+3],b=>{
    if (!/tree|shrub|pole|lamp|sign|hydrant|mailbox|cabinet|furniture|fence|siteSign|yard/.test(b.cls)) return;
    for (const [u,v] of [[.5,0],[1.1,0],[1.1,.4],[1.1,-.4]]) {
      const x=d.x+d.dirX*u-d.dirZ*v,z=d.z+d.dirZ*u+d.dirX*v;
      if (depth(b,x,z)<.1 && b.kind!=='yard.mat') {add(`door-blocked-${b.cls}`,d.x,d.z,b.kind,b.y0);break;}
    }
  });

  // ---- 4. walls, barriers and fences that come in crumbs --------------------------------------
  for (const cls of ['wall','fence']) {
    const list=things.filter(a=>a.cls===cls && a.ring),parent=new Map(list.map(a=>[a,a])),find=a=>{while (parent.get(a)!==a) a=parent.get(a);return a;};
    for (const a of list) around(a.box.map((v,i)=>i<2?v-.4:v+.4),b=>{if (b.cls===cls && b.ring && Math.abs(b.y0-a.y0)<1.2 && spots(a).some(([x,z])=>depth(b,x,z)<.35)) {const p=find(a),q=find(b);if (p!==q) parent.set(p,q);}});
    const runs=new Map();
    for (const a of list) {const r=find(a);if (!runs.has(r)) runs.set(r,[]);runs.get(r).push(a);}
    for (const r of runs.values()) {
      const l=r.reduce((n,a)=>{const b=a.ring;return n+Math.max(Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1]),Math.hypot(b[2][0]-b[1][0],b[2][1]-b[1][1]));},0),m=r[0];
      const b=r.reduce((q,a)=>[Math.min(q[0],a.box[0]),Math.min(q[1],a.box[1]),Math.max(q[2],a.box[2]),Math.max(q[3],a.box[3])],[Infinity,Infinity,-Infinity,-Infinity]);
      // Runs that leave the audited ground may well go on.
      if (b[0]<box[0]+3 || b[1]<box[1]+3 || b[2]>box[2]-3 || b[3]>box[3]-3) continue;
      tally(`${cls}Runs`);
      // A short return to a house is whole.
      let joined=false;
      for (const a of r) around(a.box.map((v,i)=>i<2?v-.6:v+.6),q=>{if (/building|post/.test(q.cls) && spots(a).some(([x,z])=>depth(q,x,z)<.6)) joined=true;});
      if (joined && cls==='fence') continue;
      if (l<(cls==='wall'?7:3.2) && r.every(a=>!a.id || /^f:/.test(a.id) || cls==='wall')) add(`${cls}-fragment`,m.x,m.z,`${l.toFixed(1)} m`,m.y0);
      if (cls==='wall') for (const a of r) {const g=surf(a.x,a.z,a.y0+1.6);if (g && a.y0-g.y>.12 && !r.some(q=>q.y0<g.y) && things.every(q=>q.cls!=='bridge' || q.box[0]>a.x || q.box[2]<a.x || q.box[1]>a.z || q.box[3]<a.z)) {add('wall-floats',a.x,a.z,`${(a.y0-g.y).toFixed(2)} m`,a.y0);break;}}
    }
  }

  // ---- 5. bridges ------------------------------------------------------------------------------
  // ---- 6. wires through roofs ------------------------------------------------------------------
  for (const t of tiles) for (const p of t.instances ?? []) if (/^wire$|bldgWire/.test(p.kind)) for (let k=0;k<p.count;k++) {
    const d=p.data,o=k*12,x=d[o],y=d[o+1],z=d[o+2],yaw=d[o+3],rise=d[o+5],l=d[o+6];
    if (!inBox(x,z)) continue;
    tally('wire');
    let hit=false;
    for (let s=2;s<l-2 && !hit;s+=2.5) {
      const u=s/l,px=x+Math.sin(yaw)*s,pz=z+Math.cos(yaw)*s,py=y+rise*u-(p.kind==='wire'?.9:3)*4*u*(1-u);
      around([px-.2,pz-.2,px+.2,pz+.2],b=>{
        if (hit) return;
        if (b.cls==='building' && b.y1>py && b.y0<py && depth(b,px,pz)<.2) {hit=true;add('wire+building',px,pz,'',py);}
        if ((b.cls==='lamp' || b.cls==='pole') && b.y1>py+.5 && depth(b,px,pz)<.1) {hit=true;add(`wire+${b.cls}`,px,pz,b.kind,py);}
      });
    }
  }

  // ---- 7. loose pieces: parts of a mesh joined to nothing that stands on the ground -------------
  const LOOSE=/^(bldg(?!Sign|Glass|Window|Light|Interior)|bridge|recBuild|waterDock)/;
  const weld=(x,y,z)=>`${Math.round(x*40)},${Math.round(y*40)},${Math.round(z*40)}`;
  const pieces=[];
  for (const t of tiles) for (const m of t.packets ?? []) {
    if (!LOOSE.test(m.material)) continue;
    const b=m.bounds;
    if (b[3]<box[0] || b[0]>box[2] || b[5]<box[1] || b[2]>box[3]) continue;
    const n=m.position.length/3,parent=new Int32Array(n).map((_,i)=>i),find=i=>{while (parent[i]!==i) {parent[i]=parent[parent[i]];i=parent[i];}return i;},at=new Map();
    for (let i=0;i<n;i++) {const k=weld(m.position[i*3],m.position[i*3+1],m.position[i*3+2]),q=at.get(k);if (q===undefined) at.set(k,i);else parent[find(i)]=find(q);}
    for (let i=0;i<m.index.length;i+=3) {const a=find(m.index[i]);parent[find(m.index[i+1])]=a;parent[find(m.index[i+2])]=find(a);}
    const boxes=new Map();
    for (let i=0;i<m.index.length;i++) {const v=m.index[i],r=find(v);let q=boxes.get(r);if (!q) boxes.set(r,q=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);for (let a=0;a<3;a++) {const p=m.position[v*3+a];if (p<q[a]) q[a]=p;if (p>q[a+3]) q[a+3]=p;}}
    for (const q of boxes.values()) pieces.push({b:q,m:m.material});
  }
  const pbins=new Map(),PC=8,TOUCH=.14;
  pieces.forEach((p,i)=>{for (let j=Math.floor((p.b[2]-TOUCH)/PC);j<=Math.floor((p.b[5]+TOUCH)/PC);j++) for (let k=Math.floor((p.b[0]-TOUCH)/PC);k<=Math.floor((p.b[3]+TOUCH)/PC);k++) {const c=k*65536+j;if (!pbins.has(c)) pbins.set(c,[]);pbins.get(c).push(i);}});
  const root=new Int32Array(pieces.length).map((_,i)=>i),top=i=>{while (root[i]!==i) {root[i]=root[root[i]];i=root[i];}return i;};
  for (const list of pbins.values()) for (let a=0;a<list.length;a++) for (let c=a+1;c<list.length;c++) {
    const p=pieces[list[a]].b,q=pieces[list[c]].b;
    if (p[0]-TOUCH<q[3] && p[3]+TOUCH>q[0] && p[1]-TOUCH<q[4] && p[4]+TOUCH>q[1] && p[2]-TOUCH<q[5] && p[5]+TOUCH>q[2]) {const u=top(list[a]),v=top(list[c]);if (u!==v) root[u]=v;}
  }
  const held=new Set(),groups=new Map();
  pieces.forEach((p,i)=>{
    const r=top(i);
    if (!groups.has(r)) groups.set(r,p);
    if (held.has(r)) return;
    const [x0,y0,z0,x1,,z1]=p.b;
    for (const [x,z] of [[(x0+x1)/2,(z0+z1)/2],[x0,z0],[x1,z0],[x0,z1],[x1,z1]]) {const g=ground(x,z,y0+.4);if (!g || y0<g.y+.22 || SURF[g.surface]==='dock') {held.add(r);return;}}
  });
  for (const [r,p] of groups) {
    const x=(p.b[0]+p.b[3])/2,z=(p.b[2]+p.b[5])/2;
    if (held.has(r) || !inBox(x,z)) continue;
    // Held by what stands there as a collider or an instance.
    let ok=false;
    around([p.b[0]-.3,p.b[2]-.3,p.b[3]+.3,p.b[5]+.3],b=>{if (/building|bridge|pier|post|lamp|pole|float|dock/.test(b.cls) && b.y0<p.b[1]+.3 && b.y1>p.b[1]-.4) ok=true;});
    if (!ok) add(`hangs-${p.m}`,x,z,`${(p.b[4]-p.b[1]).toFixed(2)} m tall`,p.b[1]);
  }

  // ---- 8. overhead room: anything low over a lane ------------------------------------------------
  for (const t of tiles) for (const l of t.meta.lanes ?? []) for (let i=1;i<l.points.length;i++) {
    const flat=p=>p.length>2?[p[0],p[2]]:p,a=flat(l.points[i-1]),b=flat(l.points[i]),n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3));
    for (let k=0;k<n;k++) {
      const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
      if (!inBox(x,z) || l.level) continue;
      const high=ground(x,z),low=high && ground(x,z,-1e9),g=high && (SURF[high.surface]==='deck' || low && high.y-low.y>3)?low:high;
      if (!g) continue;
      around([x-1.1,z-1.1,x+1.1,z+1.1],c=>{
        if (/car|bridge|boat|hydrant/.test(c.cls) || c.y1<g.y+.35 || c.y0>g.y+3.2) return;
        if (c.cls==='tree'?Math.hypot(c.x-x,c.z-z)<c.r+1:depth(c,x,z)<.9) add(`lane-blocked-${c.cls}`,x,z,c.kind,g.y);
      });
    }
  }
  const counts={};
  const seen=new Set(),kept=[];
  for (const f of faults) {const k=`${f.rule}|${Math.round(f.x/1.5)},${Math.round(f.z/1.5)}`;if (seen.has(k)) continue;seen.add(k);kept.push(f);counts[f.rule]=(counts[f.rule] ?? 0)+1;}
  return {counts,totals,faults:kept};
}
