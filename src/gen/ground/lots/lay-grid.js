// A lot's plan laid on the ground a tile can see. Every slot of every half-row is one stall of the grid; a slot is left
// empty only where something stands in it (a building, an island, a lane, the lot's edge) or no aisle opens before it.
// A row is the run of whole stalls between two such things. What a slot is depends only on the ground at that slot,
// so two tiles that both see it lay it alike.

const MIN_RUN=3;

/** Corners of slot k of half h, and its middle: {x,z,fx,fz,ring}. */
export function slotOf(grid,h,k) {
  const {c,s,alpha,depth}=grid,{pitch,phase}=h.read ?? grid,cos=Math.cos(alpha),sin=Math.sin(alpha);
  const fu=(h.lean || 0)*cos,fv=h.head*sin,vh=h.head>0?h.v1:h.v0,uh=phase+(k+.5)*pitch;
  const uc=uh-fu*depth/2,vc=vh-fv*depth/2;
  return {x:uc*c-vc*s,z:uc*s+vc*c,fx:fu*c-fv*s,fz:fu*s+fv*c,ux:c,uz:s};
}

/**
 * Lays a plan. local: {window:[w,n,e,s] (where this tile knows the ground), open(x,z), green(x,z), planter(x,z) (a row's end
 * cap, at the photograph's own resolution; optional), photo(x,z) (the photograph's saturation, NDVI, warm, dark; optional), building(x,z),
 * cut(x,z,r) (a lane or street within r), claims(x,z) (inside this lot), near(x,z) (just outside it, where it may still
 * lay a stall), stand(x,z) (a stall's own ground: open, reaching the drawn edge)}. Returns {rows, islands}: rows of stalls
 * [{lot, half, module, k0, k1, stalls}] and islands where the photograph shows planting in a row.
 */
export function layGrid(grid,lot,local) {
  const lotGrid=grid,{c,s,depth,alpha}=grid,rows=[],islands=[],hatches=[],[w,n,e,s0]=local.window;
  // u range of the lot.
  let u0=Infinity,u1=-Infinity;
  for (const p of [...lot.polys,...(lot.more ?? [])]) for (const [x,z] of p.outer) {const u=x*c+z*s;u0=Math.min(u0,u);u1=Math.max(u1,u);}
  const known=(x,z)=>x>w+3 && x<e-3 && z>n+3 && z<s0-3;
  const islandsAt=new Set();
  grid.halves.forEach((h,hi)=>{
    const grid=h.read?{...lotGrid,...h.read}:lotGrid,{pitch,phase}=grid;
    const k0=grid.pocket?0:Math.floor((u0-phase)/pitch)-2,k1=grid.pocket?grid.pocket-1:Math.ceil((u1-phase)/pitch)+2;
    const cells=[];
    for (let k=k0;k<=k1;k++) cells.push(judge(grid,h,k,local,known));
    // A painted no-parking end (hatchedEnd): the box the photograph shows hatched across a row's head is no stall and no
    // island, but flush paint, whole across the module (both its rows find the same box).
    if (local.photo) {
      const mates=grid.halves.filter(q=>q.module===h.module),lo=Math.min(...mates.map(q=>q.v0)),hi2=Math.max(...mates.map(q=>q.v1));
      const ends=[];
      for (let i=0;i<cells.length;i++) if (cells[i].state==='stall') {
        if (!(i>0 && cells[i-1].state==='stall')) ends.push(phase+(k0+i)*pitch,-1);
        if (!(i+1<cells.length && cells[i+1].state==='stall')) ends.push(phase+(k0+i+1)*pitch,1);
      }
      for (let q=0;q<ends.length;q+=2) {
        const box=hatchedEnd(grid,lo,hi2,ends[q],ends[q+1],local);
        if (!box) continue;
        for (let i=0;i<cells.length;i++) {
          const a=phase+(k0+i)*pitch;
          if (cells[i].state!=='unknown' && Math.min(a+pitch,box.u[1])-Math.max(a,box.u[0])>.6) cells[i]={state:'hatch'};
        }
        // Both rows of the module find the box, their ends a little apart (and one may follow it further): one box, both spans.
        const at=(u,v)=>[u*c-v*s,u*s+v*c];
        // An entrance hatch's wings (wider than the module, past the row's head) are pieces of their own, kept once.
        const piece=(span,across,wing)=>{
          let one=hatches.find(o=>o.module===h.module && o.wing===wing && Math.min(o.span[1],span[1])-Math.max(o.span[0],span[0])>0 && Math.min(o.across[1],across[1])-Math.max(o.across[0],across[0])>0);
          if (!one) hatches.push(one={module:h.module,wing,span,across,fx:c,fz:s,lot:lot.key});
          one.span=[Math.min(one.span[0],span[0]),Math.max(one.span[1],span[1])];
          one.across=[Math.min(one.across[0],across[0]),Math.max(one.across[1],across[1])];
          const [u0,u1]=one.span,v0=one.across[0]+.15,v1=one.across[1]-.15;
          [one.x,one.z]=at((u0+u1)/2,(v0+v1)/2);
          one.long=u1-u0;one.wide=v1-v0;
          one.ring=[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];
        };
        piece(box.u,[lo,hi2],0);
        for (const [f0,f1,a,b] of box.wings) if (b-a>=1) piece([f0,f1],[a,b],Math.sign(a-lo));
      }
    }
    // Runs: unknown cells (beyond what this tile sees) neither cut a row nor make one.
    let run=null;
    const flush=end=>{
      if (!run) return;
      const n=run.stalls.length;
      if (n>=MIN_RUN || run.open0 || run.open1) rows.push(run);
      run=null;
    };
    for (let i=0;i<cells.length;i++) {
      const cell=cells[i],k=k0+i;
      if (cell.state==='stall') {
        if (!run) run={lot:lot.key,half:hi,module:h.module,head:h.head,k0:k,k1:k,stalls:[],open0:i>0 && cells[i-1].state==='unknown',open1:false};
        run.k1=k;
        run.stalls.push(cell.stall);
      } else {
        if (run && cell.state==='unknown') run.open1=true;
        flush();
      }
    }
    flush();
    // Islands: a short break in a row where the photograph shows planting, and the end of a row where any planting shows
    // just past its last stall (a kerbed nose with a shrub or a tree): whole across the module. Only at breaks and ends, so a
    // crown leaning over the middle of a row never cuts it.
    const planted=i=>{
      if (i<0 || i>=cells.length || /^(stall|unknown|out|hatch)$/.test(cells[i].state)) return false;
      const p=slotOf(grid,h,k0+i);
      if (!local.claims(p.x,p.z)) return false;
      let open=0,green=0,mulch=0;
      for (const f of [-.42,-.15,.15,.42]) for (const r of [-.36,0,.36]) {
        const x=p.x+p.fx*depth*f+p.ux*pitch*r,z=p.z+p.fz*depth*f+p.uz*pitch*r;
        if (local.open(x,z)) {open++;if (local.green(x,z)) green++;}
      }
      // Or a kerbed mulch or gravel end over half the slot, which green misses.
      return open>=10 && (green>=2 || (mulchIn(p,local,pitch,depth)>=6 ? 'mulch' : false));
    };
    for (let i=0;i<cells.length;i++) if (cells[i].state==='stall') for (const k of [i-1,i+1]) if (cells[k] && cells[k].state!=='stall' && cells[k].state!=='green') {const why=planted(k);if (why) cells[k]={...cells[k],state:'green',planted:true,mulch:why==='mulch'};}
    for (let i=1;i<cells.length;i++) {
      if (cells[i].state!=='green' || cells[i-1].state==='green') continue;
      let j=i;
      while (j<cells.length && cells[j].state==='green') j++;
      const before=cells[i-1].state==='stall',after=j<cells.length && cells[j].state==='stall';
      if (j-i>4 || !(before || after)) continue;
      const key=`${h.module}|${k0+i}|${k0+j}`;
      if (islandsAt.has(key)) continue;
      islandsAt.add(key);
      const mates=grid.halves.filter(q=>q.module===h.module),lo=Math.min(...mates.map(q=>q.v0)),hi2=Math.max(...mates.map(q=>q.v1));
      let ua=phase+(k0+i)*pitch+.15,ub=phase+(k0+j)*pitch-.15;
      // A slanted row's ends lean with its lines.
      const lean=(h.lean || 0)*Math.cos(alpha)/Math.sin(alpha),vh=h.head>0?h.v1:h.v0,at=(u,v)=>{const q=u+(v-vh)*lean;return [q*c-v*s,q*s+v*c];};
      // A row's end cap is the kerbed planter the photograph shows past the last stall (local.planter), as far as it reaches: from
      // within 1.5 m of the stall, outward while half the module across reads as planter (gaps to 0.5 m), never longer than the
      // slots it stands in nor under 1.2 m; across, only where half its length reads as one, so two islands side by side stay
      // two. Round noses: a kerbed rock or shrub end, not whole empty slots. A break between two runs is the longest stretch of
      // it that reads so (the whole gap where none does). Under a tree's crown (a slot judge found planted over half) the island
      // keeps the whole planter it reads, a quarter across, so the trunk has its ground.
      const cap=before!==after,crowned=cells.slice(i,j).some(q=>!q.planted);
      let spans=[[lo+.15,hi2-.15]];
      const sees=local.planter ?? local.green;
      // Across the module, the stretches where half the cap's length reads as planter (gaps to 0.5 m), each 1.2 m or more; the
      // whole module where none does.
      const spansOf=(ua,ub)=>{
        if (!local.planter) return [[lo+.15,hi2-.15]];
        const along=v=>{let n=0,g=0;for (let u=ua+.25;u<=ub-.25;u+=.5) {n++;if (sees(...at(u,v))) g++;}return n?g/n:0;};
        const found=[];
        let run=null,gap=0;
        for (let v=lo+.15;v<=hi2-.15+1e-6;v+=.25) {
          if (along(v)>=.5) {if (!run) found.push(run=[v,v]);run[1]=v;gap=0;}
          else if (run && (gap+=.25)>.5) run=null;
        }
        const wide=found.map(([v0,v1])=>[Math.max(lo+.15,v0-.25),Math.min(hi2-.15,v1+.25)]).filter(([v0,v1])=>v1-v0>=1.2);
        return wide.length?wide:[[lo+.15,hi2-.15]];
      };
      const across=(u,v0,v1)=>{let n=0,g=0;for (let v=v0+.5;v<v1-.4;v+=1) {n++;if (sees(...at(u,v))) g++;}return n?g/n:0;};
      if (crowned && cap && local.tops) {
        // Under a tree the cap is two things, each its own size: the kerb the photograph shows outside the crowns (read as an
        // uncrowned cap is), and the trunk's ground, 3 m round each leafy LiDAR top in the slots (the game's tree, fused
        // from the photograph's crown, may stand a metre off the top). A crown's width is not the kerb's.
        const crowns=local.tops.filter(t=>{const p=[t.x*c+t.z*s,-t.x*s+t.z*c];return p[0]>ua-t.radius-1 && p[0]<ub+t.radius+1 && p[1]>lo-t.radius-1 && p[1]<hi2+t.radius+1;});
        const under=(x,z)=>crowns.some(t=>Math.hypot(t.x-x,t.z-z)<t.radius);
        const bare=(u,v0,v1)=>{let n=0,g=0;for (let v=v0+.5;v<v1-.4;v+=1) {const p=at(u,v);if (under(...p)) continue;n++;if (sees(...p)) g++;}return n>=2?g/n:0;};
        const dir=before?1:-1,start=before?ua:ub,room=ub-ua,pieces=[];
        let near=null,far=null,miss=0;
        for (let t=0;t<=room;t+=.25) {
          if (bare(start+dir*t,lo,hi2)>=.5) {if (near===null) near=t;far=t;miss=0;}
          else if (near===null ? t>1.5 : (miss+=.25)>.5) break;
        }
        if (near!==null && far-near>=.5) {
          const t0=Math.max(0,near-.25),t1=Math.min(room,Math.max(far+.25,t0+1.2));
          pieces.push(before?[start+t0,start+t1]:[start-t1,start-t0]);
        }
        const trunks=[];
        for (const t of crowns) {
          const u=t.x*c+t.z*s,v=-t.x*s+t.z*c;
          if (u<ua-.3 || u>ub+.3 || v<lo-.3 || v>hi2+.3) continue;
          const a=Math.max(ua,Math.min(u-1.5,ub-3)),b=Math.min(ub,a+3),v0=Math.max(lo+.15,Math.min(v-1.5,hi2-.15-3)),v1=Math.min(hi2-.15,v0+3);
          trunks.push([a,b,v0,v1]);
        }
        if (pieces.length || trunks.length) {
          const kerb=pieces.map(([a,b])=>[a,b,null]);
          for (const [a,b,v0,v1] of trunks) if (!kerb.some(([p,q])=>a>=p-.3 && b<=q+.3)) kerb.push([a,b,[v0,v1]]);
          for (const [a,b,band] of kerb) {
            const bands=band?[band]:spansOf(a,b);
            for (const [v0,v1] of bands) {
              const ring=roundedBand(at,a,b,v0,v1,Math.min(1.2,(b-a)/2-.05,(v1-v0)/2-.05));
              const [x,z]=at((a+b)/2,(v0+v1)/2);
              islands.push({x,z,ring,fx:-s,fz:c,width:b-a,depth:v1-v0,planted:b-a>1.35,lot:lot.key,...(cells.slice(i,j).some(q=>q.mulch)?{mulch:true}:{})});
            }
          }
          continue;
        }
        // Neither kerb nor trunk read: the least cap, against the last stall.
        [ua,ub]=before?[ua,ua+1.2]:[ub-1.2,ub];
      } else if (crowned && cap) {
        const greenAt=u=>{let n=0,g=0;for (let v=lo+.5;v<hi2-.4;v+=1) {n++;if (sees(...at(u,v))) g++;}return g>=Math.max(1,n*.25);};
        let first=Infinity,last=-Infinity;
        for (let u=ua;u<=ub;u+=.25) if (greenAt(u)) {first=Math.min(first,u);last=u;}
        if (first>last) [first,last]=before?[ua,ua+1.2]:[ub-1.2,ub];
        let a=Math.max(ua,first-.25),b=Math.min(ub,last+.25);
        if (b-a<1.2) {const m=(a+b)/2;a=Math.max(ua,Math.min(m-.6,ub-1.2));b=a+1.2;}
        ua=a;ub=b;
      } else if (!cap && !crowned && local.planter) {
        let best=null,run=null,miss=0;
        for (let u=ua;u<=ub+1e-6;u+=.25) {
          if (across(u,lo,hi2)>=.5) {if (!run) run=[u,u];run[1]=u;miss=0;if (!best || run[1]-run[0]>best[1]-best[0]) best=[...run];}
          else if (run && (miss+=.25)>.5) run=null;
        }
        if (best && best[1]-best[0]>=.75) [ua,ub]=[Math.max(ua,best[0]-.25),Math.min(ub,best[1]+.25)];
        if (ub-ua<1.2) {const m=(ua+ub)/2;ua=m-.6;ub=m+.6;}
      }
      else if (cap) {
        const dir=before?1:-1,start=before?ua:ub,room=ub-ua;
        let near=null,far=null,miss=0;
        for (let t=0;t<=room;t+=.25) {
          if (across(start+dir*t,lo,hi2)>=.5) {if (near===null) near=t;far=t;miss=0;}
          else if (near===null ? t>1.5 : (miss+=.25)>.5) break;
        }
        // No planter read: the least cap, against the last stall.
        if (near===null) [near,far]=[0,1.2];
        let t0=Math.max(0,near-.25),t1=Math.min(room,far+.25);
        if (t1-t0<1.2) {const m=(t0+t1)/2;t0=Math.max(0,Math.min(m-.6,room-1.2));t1=t0+1.2;}
        [ua,ub]=before?[start+t0,start+t1]:[start-t1,start-t0];
      }
      if (local.planter && !crowned) spans=spansOf(ua,ub);
      for (const [v0,v1] of spans) {
        const ring=roundedBand(at,ua,ub,v0,v1,Math.min(cap?1.5:.9,(ub-ua)/2-.05,(v1-v0)/2-.05));
        const [x,z]=at((ua+ub)/2,(v0+v1)/2);
        islands.push({x,z,ring,fx:-s,fz:c,width:ub-ua,depth:v1-v0,planted:ub-ua>1.35,lot:lot.key,...(cells.slice(i,j).some(q=>q.mulch)?{mulch:true}:{})});
      }
    }
  });
  return {rows,islands,hatches:hatches.map(({module,wing,span,across,...q})=>q)};
}

/**
 * The hatched no-parking box at a row's head, if the photograph shows one: from a pitch inside the row's end (edge u, the row
 * running on the -dir side) to a pitch and a half past it, the lines across the module (every 0.25 m) that read as paint on
 * paving: lighter than the aisles beside the module (median 10 levels over theirs), textured (spread over 4), with nothing
 * dark in it (a car: under 5% of it 25 levels below the aisles) and no more coloured than they are (paint and asphalt are
 * grey; rock, mulch and car bodies are not). The run of such lines nearest the edge (bridging a gap of up to two lines), 1.2 m long or more (followed on past the
 * scan while it lasts, up to 20 m: an entrance's large hatch), is the box if it is
 * striped as a hatch is: across it, stripe and gap repeat every 0.6-1.8 m (mean autocorrelation over 0.45: a concrete pad or a
 * pale kerbed nose has only its edges), at least a third of the lines across are the last moved sideways by 0.2-0.7 m (the
 * stripes lean: a zebra crossing's blocks stand still), and the box spans the whole module (8 m or more: a single bay's pale
 * end is a nose or a walk). An entrance's hatch, followed past the scan, widens to its own sides
 * there (its wings). -> {u: [u0, u1], wings: [[u0, u1, v0, v1]]} or null
 */
function hatchedEnd(grid,lo,hi,edge,dir,local) {
  if (hi-lo<8) return null;
  const {c,s,pitch}=grid,read=(u,v)=>local.photo(u*c-v*s,u*s+v*c);
  const base=[],bsat=[];
  for (let t=-pitch*2;t<=pitch*2;t+=.5) for (const v of [lo-3,hi+3]) {const q=read(edge+t,v);if (q && !q.dark) {base.push(q.L);bsat.push(q.sat);}}
  if (base.length<8) return null;
  base.sort((a,b)=>a-b);bsat.sort((a,b)=>a-b);
  const L0=base[base.length>>1],S0=bsat[bsat.length>>1];
  const line=u=>{
    const v=[];
    for (let w=lo+.3;w<=hi-.3;w+=.35) {const q=read(u,w);if (q) v.push(q);}
    if (v.length<6) return false;
    const L=v.map(q=>q.L).sort((a,b)=>a-b),m=L.reduce((a,b)=>a+b,0)/L.length,sd=Math.sqrt(L.reduce((a,b)=>a+(b-m)**2,0)/L.length);
    const dark=v.filter(q=>q.L<L0-25).length,sat=v.reduce((a,q)=>a+q.sat,0)/v.length;
    return L[L.length>>1]>=L0+10 && sd>=4 && dark<=v.length*.05 && sat<=S0+.01;
  };
  // Runs bridge a stray line or two (a worn stripe): one ends at the third failing line in a row.
  let best=null,run=null,miss=0,t=-pitch;
  const step=()=>{
    if (line(edge+dir*t)) {if (!run) run=[t,t];run[1]=t;miss=0;}
    else if (run && ++miss>2) {if (run[1]-run[0]>=1.2) best=run;run=null;}
  };
  for (;t<=pitch*1.5 && !best;t+=.25) step();
  // A box still running at the scan's end goes on as far as it reads (an entrance's large hatch, to 20 m past the row's end).
  for (;t<=20 && run && !best;t+=.25) step();
  if (!best && run && run[1]-run[0]>=1.2) best=run;
  if (!best) return null;
  const a=Math.min(edge+dir*(best[0]-.12),edge+dir*(best[1]+.12)),b=Math.max(edge+dir*(best[0]-.12),edge+dir*(best[1]+.12));
  // Each line across, every 0.1 m, less its 2 m running mean.
  const lines=[];
  for (let u=a+.3;u<=b-.3;u+=.4) {
    const L=[];
    for (let v=lo+.3;v<=hi-.3;v+=.1) {const q=read(u,v);if (!q) break;L.push(q.L);}
    if (L.length<40 || L.length<Math.floor((hi-lo-.6)/.1)) continue;
    const m=L.map((_,k)=>{let t=0,n=0;for (let d=-10;d<=10;d++) if (L[k+d]!==undefined) {t+=L[k+d];n++;}return L[k]-t/n;});
    if (m.reduce((x,y)=>x+y*y,0)>=1) lines.push(m);
  }
  if (!lines.length) return null;
  let repeat=0;
  for (const m of lines) {
    const z=m.reduce((x,y)=>x+y*y,0);
    let top=0;
    for (let lag=6;lag<=18;lag++) {let r=0;for (let k=0;k+lag<m.length;k++) r+=m[k]*m[k+lag];top=Math.max(top,r/z*m.length/(m.length-lag));}
    repeat+=top/lines.length;
  }
  const shifts=[];
  for (let k=1;k<lines.length;k++) {
    const p=lines[k-1],q=lines[k];let top=-Infinity,at=0;
    for (let lag=-8;lag<=8;lag++) {let r=0,n=0;for (let t=0;t<p.length;t++) if (q[t+lag]!==undefined) {r+=p[t]*q[t+lag];n++;}if (r/n>top) {top=r/n;at=lag;}}
    shifts.push(Math.abs(at));
  }
  const lean=shifts.filter(v=>v>=2 && v<=7).length;
  if (!(repeat>=.45 && lean*3>=shifts.length && lean)) return null;
  // An entrance's hatch (followed past the scan) is wider than the module: out to each side over the part past the scan, as
  // far as the columns along it read as paint (to 12 m; along the stripes' slant the photograph's spread is a little less).
  let v0=lo,v1=hi,f0=0,f1=0;
  if (best[1]>pitch*1.5+1) {
    f0=Math.min(edge+dir*pitch*1.5,edge+dir*best[1]);f1=Math.max(edge+dir*pitch*1.5,edge+dir*best[1]);
    const column=v=>{
      const w=[];
      for (let u=f0+.2;u<=f1-.2;u+=.35) {const q=read(u,v);if (q) w.push(q);}
      if (w.length<6) return false;
      const L=w.map(q=>q.L).sort((x,y)=>x-y),m=L.reduce((x,y)=>x+y,0)/L.length,sd=Math.sqrt(L.reduce((x,y)=>x+(y-m)**2,0)/L.length);
      return L[L.length>>1]>=L0+10 && sd>=3 && w.filter(q=>q.L<L0-25).length<=w.length*.05 && w.reduce((x,q)=>x+q.sat,0)/w.length<=S0+.01;
    };
    while (v0>lo-12 && column(v0-.25)) v0-=.25;
    while (v1<hi+12 && column(v1+.25)) v1+=.25;
  }
  return {u:[a,b],wings:[[f0,f1,v0,lo],[f0,f1,hi,v1]]};
}

/**
 * How much of slot p is mulch or gravel, of 12 points: warm, not dark, no more saturated than 0.45 (a red car body is), and
 * more saturated (by 0.05) or greener (NDVI by 0.07) than the aisle before it (the median of 9 points 2-4.4 m out), so a
 * pale weathered lot and a dark desert one are each read against their own paving. 0 without the photograph.
 */
function mulchIn(p,local,pitch,depth) {
  if (!local.photo) return 0;
  const sat=[],ndvi=[];
  for (const f of [depth/2+2,depth/2+3.2,depth/2+4.4]) for (const r of [-.36,0,.36]) {
    const q=local.photo(p.x-p.fx*f+p.ux*pitch*r,p.z-p.fz*f+p.uz*pitch*r);
    if (q && !q.dark) {sat.push(q.sat);ndvi.push(q.ndvi);}
  }
  if (sat.length<5) return 0;
  sat.sort((a,b)=>a-b);ndvi.sort((a,b)=>a-b);
  const s0=sat[sat.length>>1],n0=ndvi[ndvi.length>>1];
  let m=0;
  for (const f of [-.42,-.15,.15,.42]) for (const r of [-.36,0,.36]) {
    const q=local.photo(p.x+p.fx*depth*f+p.ux*pitch*r,p.z+p.fz*depth*f+p.uz*pitch*r);
    if (q && q.warm && !q.dark && q.sat<=.45 && (q.sat>s0+.05 || q.ndvi>n0+.07)) m++;
  }
  return m;
}

/** What slot k of half h is: a stall, green (planting), blocked, or unknown (beyond what the tile sees). */
function judge(grid,h,k,local,known) {
  const p=slotOf(grid,h,k),{pitch,depth}=grid,at=(f,r)=>[p.x+p.fx*f+p.ux*pitch*r,p.z+p.fz*f+p.uz*pitch*r];
  if (!known(p.x,p.z) || !known(...at(depth*.5+5,0)) || !known(...at(-depth*.5-5,0))) return {state:'unknown'};
  const inside=local.claims(p.x,p.z);
  if (!inside && !local.near?.(p.x,p.z)) return {state:'out'};
  // A stall inside the outline may reach its drawn edge (stand: the lot paving grown 0.75 m); one drawn past it stands
  // wholly on paving.
  const ground=inside?local.stand ?? local.open:local.open;
  let shut=0,green=0;
  for (const f of [-.42,-.15,.15,.42]) for (const r of [-.36,0,.36]) {
    const [x,z]=at(depth*f,r);
    if (local.building(x,z)) return {state:'blocked'};
    if (!ground(x,z)) shut++;
    else if (local.green(x,z)) green++;
  }
  // Unpaved anywhere much is no stall; green is planting only over half of it: a crown overhanging a stall leaves it a stall.
  if (shut>(inside?1:0)) return {state:'blocked'};
  // In a mapped pocket the kerb, rather than an overhanging crown, fixes
  // the bank's depth. Still require a visible, paved mouth to the stall.
  if (green>=6 && !(grid.pocket && [-.32,0,.32].filter(r=>{
    const q=at(-depth*.42,r);
    return local.open(...q) && !local.green(...q) && !local.planter?.(...q);
  }).length>=2)) return {state:'green'};
  // Stand clear of walls by a walker's width, and of lanes and streets.
  for (const [f,r] of [[depth*.5+.7,0],[depth*.5+.7,-.5],[depth*.5+.7,.5],[0,-.5-.9/pitch],[0,.5+.9/pitch]]) if (local.building(...at(f,r))) return {state:'blocked'};
  // No lane, street or walk runs through the stall: its middle, its ends and its sides.
  for (const [f,r] of [[0,0],[depth*.45,0],[-depth*.45,0],[0,-.45],[0,.45],[depth*.45,-.45],[depth*.45,.45],[-depth*.45,-.45],[-depth*.45,.45]]) if (local.cut(...at(f,r),0)) return {state:'blocked'};
  // An aisle opens before it.
  for (const f of [1.4,4.2]) if (!local.open(...at(-depth/2-f,0))) return {state:'blocked'};
  const stall={x:p.x,z:p.z,fx:p.fx,fz:p.fz,ux:p.ux,uz:p.uz,pitch,depth,score:1,angled:grid.alpha<Math.PI/2-1e-3,k,seen:grid.source==='photo'};
  if (stall.angled) stall.slant=true;
  return {state:'stall',stall};
}

// A gap on one side of a double row need not continue into the opposite
// row. Check the final stall footprints from all grids before pouring the
// curb. Keep a rounded half-length bed on the free side where possible.
export function fitCaps(islands,free) {
  const kept=[];
  for (const i of islands) {
    const {x,z,fx,fz,width,depth,ring}=i;
    if (free(ring,x,z)) {kept.push(i);continue;}
    if (!(depth>=8 && depth<=14 && width>1 && width<=7)) continue;
    const at=(u,v)=>[x+u*fz+v*fx,z-u*fx+v*fz];
    for (const sign of [-1,1]) {
      const mid=sign*depth/4,[cx,cz]=at(0,mid);
      const half=roundedBand(at,-width/2,width/2,mid-depth/4+.1,mid+depth/4-.1,Math.min(1.2,width/2-.05));
      if (free(half,cx,cz)) kept.push({...i,x:cx,z:cz,depth:depth/2-.2,ring:half});
    }
  }
  return kept;
}

function roundedBand(at,u0,u1,v0,v1,r) {
  const ring=[],m=Math.max(.05,Math.min(r,(v1-v0)/2-.05));
  for (const [u,v,a0] of [[u1-m,v1-m,0],[u0+m,v1-m,90],[u0+m,v0+m,180],[u1-m,v0+m,270]]) for (let k=0;k<=4;k++) {
    const a=(a0+k*22.5)*Math.PI/180;
    ring.push(at(u+Math.cos(a)*m,v+Math.sin(a)*m));
  }
  return ring;
}
