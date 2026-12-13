// Bridge profiles. A connected run of decks is graded as one taut line between the ground at its
// abutments, lifted over whatever passes beneath, then eased. The answer depends only on the whole
// structure and the shared survey, so every tile that sees part of a bridge computes the same deck.
import {pointAt,project,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {isMinor} from './network.js';
import {deckIndex} from './deck-index.js';


export const DEPTH=1.25; // road surface to the underside of the girders
const SPACING=4,APPROACH=34,HOLD=18,EASE=12;
const CLEAR={road:5,service:4.5,rail:6.7};

// Widths are read tile by tile; what decides a profile is not.
const nominal=e=>e.foot?1.8:e.link?4.2:e.freeway?7.5:5.5;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/** Where two lines cross: [{s,t,x,z,sin}] with distances along each. */
export function crossings(a,b) {
  const out=[];
  let s=0;
  for (let i=1;i<a.length;i++) {
    const [px,pz]=a[i-1],rx=a[i][0]-px,rz=a[i][1]-pz,l=Math.hypot(rx,rz);
    let t=0;
    for (let j=1;j<b.length;j++) {
      const [qx,qz]=b[j-1],vx=b[j][0]-qx,vz=b[j][1]-qz,m=Math.hypot(vx,vz),den=rx*vz-rz*vx;
      if (Math.abs(den)>1e-9) {
        const u=((qx-px)*vz-(qz-pz)*vx)/den,v=((qx-px)*rz-(qz-pz)*rx)/den;
        if (u>=0 && u<=1 && v>=0 && v<=1) out.push({s:s+u*l,t:t+v*m,x:px+rx*u,z:pz+rz*u,sin:Math.abs(den)/(l*m || 1)});
      }
      t+=m;
    }
    s+=l;
  }
  return out;
}

// The ground along an approach, seen past the notch a survey often leaves at the abutment.
function approachLine(node,edge,out,far) {
  // Along the street for the whole approach, however many pieces it is mapped in.
  const line=(out?edge.points:edge.points.toReversed()).slice();
  let last=edge,at=out?edge.b:edge.a,length=edge.length;
  for (let k=0;k<6 && length<APPROACH+2;k++) {
    const on=at.edges.filter(({edge:e})=>e!==last && !e.bridge && e.cls===last.cls && e.link===last.link);
    if (on.length!==1) break;
    const more=on[0].out?on[0].edge.points:on[0].edge.points.toReversed();
    line.push(...more.slice(1));length+=on[0].edge.length;last=on[0].edge;at=on[0].out?last.b:last.a;
  }
  const reach=Math.min(APPROACH,length),list=[];
  for (let s=0;s<=reach+.01;s+=SPACING) {
    const p=pointAt(line,Math.max(.01,s));
    let sum=0,n=0;
    for (const o of [-1.8,0,1.8]) for (const d of [-1,1]) {const h=far(p.x-p.dz*o+p.dx*d,p.z+p.dx*o+p.dz*d);if (h!=null) {sum+=h;n++;}}
    list.push({x:p.x,z:p.z,dx:p.dx,dz:p.dz,s,y:n?sum/n:null});
  }
  const known=list.filter(p=>p.y!=null);
  if (!known.length) return null;
  // Reject only an isolated return above BOTH adjacent stations. Keep
  // the actual grade on a steep approach, and leave broad crests intact.
  for (let i=1;i<list.length-1;i++) {
    const a=list[i-1].y,b=list[i].y,c=list[i+1].y;
    if (a!=null && c!=null && b!=null && b>Math.max(a,c)+.55 && Math.abs(c-a)<SPACING*.22)
      list[i].y=(a+c)/2;
  }
  for (const p of list) p.y??=known[0].y;
  const fit=list.filter(p=>p.s>=12);
  if (fit.length>3) {
    const ms=fit.reduce((a,p)=>a+p.s,0)/fit.length,my=fit.reduce((a,p)=>a+p.y,0)/fit.length;
    const slope=Math.max(-.08,Math.min(.08,fit.reduce((a,p)=>a+(p.s-ms)*(p.y-my),0)/fit.reduce((a,p)=>a+(p.s-ms)**2,0)));
    for (const p of list) if (p.s<12) {
      const want=my+slope*(p.s-ms);
      if (p.y<want-.35) p.y=want;
    }
  }
  return {line:list,half:edge.half+(edge.middle ?? 0),edge};
}

/** Two spans bear on one another: they cross, or run close enough to share pavement. */
export function bears(a,b,reach=12) {
  if (crossings(a,b).length) return true;
  for (const [p,q] of [[a,b],[b,a]]) for (const s of samples(p,10)) if (project(q,s.x,s.z).distance<reach) return true;
  return false;
}

// The decks over a window, everything they join, and the decks those pass over.
function wanted(all,box) {
  if (!box) return all;
  const out=new Set(all.filter(e=>overlaps(e.box,box,e.half+14))),queue=[...out],set=new Set(all);
  while (queue.length) {
    const e=queue.pop(),add=o=>{if (!out.has(o)) {out.add(o);queue.push(o);}};
    for (const n of [e.a,e.b]) for (const {edge} of n.edges) if (set.has(edge)) add(edge);
    for (const o of all) if (!out.has(o) && (o.level || 1)<=(e.level || 1) && overlaps(o.box,e.box,12) && bears(e.points,o.points)) add(o);
  }
  return [...out];
}

/**
 * far(x,z): survey height or null. others: {rails:[{points,bridge}]}.
 * Returns {has(edge), yAt(edge,s), height(edge,x,z), approaches, edges}.
 */
export function planStructures(network,far,{rails=[]}={},box=null) {
  const bridges=wanted(network.edges.filter(e=>e.bridge && e.length>.8),box).sort((a,b)=>a.id<b.id?-1:1),profiles=new Map(),approaches=[];
  const empty={edges:[],approaches,profiles,has:()=>false,yAt:()=>null,height:()=>null,near:()=>[],at:()=>[],below:(x,z,h)=>h,grounded:()=>false,extension:()=>null};
  if (!bridges.length) return empty;
  // One unknown per sample; ends of edges share the node's unknown.
  const y=[],fixed=[],low=[],links=[],ground=[];
  const variable=(h,f=false)=>{y.push(h ?? 0);fixed.push(f);low.push(-Infinity);links.push([]);ground.push(h);return y.length-1;};
  const join=(a,b,d)=>{const w=1/Math.max(.5,d);links[a].push([b,w]);links[b].push([a,w]);};
  const nodeVar=new Map(),soft=new Map();
  const nodeOf=node=>{
    if (nodeVar.has(node.key)) return nodeVar.get(node.key);
    const grounded=node.edges.filter(({edge})=>!edge.bridge && edge.length>1);
    const runs=grounded.filter(({edge})=>!isMinor(edge) || grounded.every(g=>isMinor(g.edge))).map(({edge,out})=>approachLine(node,edge,out,far)).filter(Boolean);
    const anchored=runs.length>0 || node.edges.length===1;
    const h=runs.length?runs.reduce((a,r)=>a+r.line[0].y,0)/runs.length:far(node.x,node.z);
    const id=variable(h,anchored && h!=null);
    nodeVar.set(node.key,id);
    for (const run of runs) {
      let last=id;
      run.vars=[id];run.node=node.key;
      for (let k=1;k<run.line.length;k++) {
        const v=variable(run.line[k].y,true);
        join(last,v,SPACING);
        if (run.line[k].s<=HOLD) soft.set(v,true);
        run.vars.push(v);last=v;
      }
      soft.set(id,true);
      approaches.push(run);
    }
    return id;
  };
  for (const edge of bridges) {
    const list=samples(edge.points,SPACING),vars=list.map((p,i)=>i===0?nodeOf(edge.a):i===list.length-1?nodeOf(edge.b):variable(far(p.x,p.z)));
    for (let i=1;i<vars.length;i++) join(vars[i-1],vars[i],list[i].s-list[i-1].s);
    profiles.set(edge,{list,vars});
  }
  // Abutments side by side are one abutment: a notch under one of them is not a step between them.
  const ends=bridges.flatMap(e=>[[e,e.a],[e,e.b]]).filter(([,n])=>fixed[nodeVar.get(n.key)]);
  for (let i=0;i<ends.length;i++) for (let j=i+1;j<ends.length;j++) {
    const [[e,n],[o,m]]=[ends[i],ends[j]],u=nodeVar.get(n.key),v=nodeVar.get(m.key);
    const twins=e.oneway && o.oneway && e.cls===o.cls && e.link===o.link && e.rank>=5?7:0;
    if (u===v || Math.hypot(n.x-m.x,n.z-m.z)>nominal(e)+nominal(o)+twins || (e.level || 1)!==(o.level || 1) || Math.abs(y[u]-y[v])>2.6) continue;
    const top=Math.max(y[u],y[v]);
    for (const [at,key] of [[u,n.key],[v,m.key]]) for (const run of approaches) if (run.node===key) run.line.forEach((p,k)=>{
      const id=run.vars[k];
      if (k) y[id]=p.y=Math.max(p.y,p.y+(top-y[at])*Math.max(0,1-p.s/24));
    });
    y[u]=y[v]=top;
  }
  // Ground the survey shows beneath must stay beneath.
  for (const {list,vars} of profiles.values()) {
    const total=list.at(-1).s;
    list.forEach((p,i)=>{
      const g=ground[vars[i]],in_=Math.min(p.s,total-p.s);
      if (g!=null && !fixed[vars[i]] && in_>8) low[vars[i]]=Math.max(low[vars[i]],g+Math.min(.6,(in_-8)*.04));
    });
  }
  // Decks that cross without meeting lie one over the other, and share nothing.
  const touching=(e,o)=>e.a===o.a || e.a===o.b || e.b===o.a || e.b===o.b,levelOf=e=>e.level || 1,over=new Map();
  for (const edge of bridges) for (const o of bridges) {
    if (o===edge || touching(edge,o) || !overlaps(o.box,edge.box,1)) continue;
    const below=levelOf(o)<levelOf(edge) || levelOf(o)===levelOf(edge) && o.rank+(o.id<edge.id?.5:0)<edge.rank+(edge.id<o.id?.5:0);
    if (!below) continue;
    // Side by side in plan they are stacked for as long as they overlap: a path or a track on the lower chord.
    const met=crossings(edge.points,o.points),unlike=o.rank<2!==edge.rank<2;
    if (!met.length && !unlike) continue;
    const runs=profiles.get(edge).list.filter(p=>{const q=project(o.points,p.x,p.z);return q.distance<nominal(edge)+Math.min(nominal(o),o.rank<2?1.8:9)-1.5 && q.s>.1 && q.s<o.length-.1 && Math.abs(q.dx*p.dx+q.dz*p.dz)>.9 && (unlike || met.some(c=>Math.abs(c.s-p.s)<120 && c.sin<.35));});
    if (!met.length && runs.length<6) continue;
    over.set(edge,[...(over.get(edge) ?? []),{under:o,met,runs}]);
  }
  const stacked=(a,b)=>over.get(a)?.some(q=>q.under===b) || over.get(b)?.some(q=>q.under===a);
  // Decks that share pavement (a ramp leaving a carriageway, twin carriageways) share its height too.
  for (let i=0;i<bridges.length;i++) for (let j=i+1;j<bridges.length;j++) {
    const a=bridges[i],b=bridges[j];
    if (!overlaps(a.box,b.box,a.half+b.half)) continue;
    const kin=a.a===b.a || a.a===b.b || a.b===b.a || a.b===b.b,P=profiles.get(a),Q=profiles.get(b);
    if (!kin && ((a.level || 1)!==(b.level || 1) || stacked(a,b) || a.rank<2!==b.rank<2)) continue;
    P.list.forEach((p,k)=>{
      const q=project(b.points,p.x,p.z),along=Math.abs(p.dx*q.dx+p.dz*q.dz);
      // Opposing carriageways a narrow median apart are one bridge.
      const twin=!kin && a.oneway && b.oneway && a.freeway===b.freeway && a.rank>=5 && b.rank>=5 && p.dx*q.dx+p.dz*q.dz<-.94;
      if (q.distance>nominal(a)+nominal(b)+(twin?7:0) || along<.94) return;
      // Measured along the samples themselves: an edge's length goes stale when a later stage moves its line.
      const last=Q.list.length-1,n=Math.max(0,Math.min(last,Math.round(q.s/(Q.list[last].s || 1)*last)));
      if (P.vars[k]!==Q.vars[n]) {const w=kin?3:1;links[P.vars[k]].push([Q.vars[n],w]);links[Q.vars[n]].push([P.vars[k],w]);}
    });
  }
  // Beside the ground half of a divided road, a deck that has already begun keeps level with it.
  for (const edge of bridges) {
    if (!edge.oneway || edge.rank<5 || edge.foot) continue;
    const P=profiles.get(edge),total=P.list.at(-1).s;
    for (const o of network.edges) {
      if (o.bridge || !o.oneway || o.rank<5 || o.link!==edge.link || o.freeway!==edge.freeway || !overlaps(o.box,edge.box,o.half+edge.half+8)) continue;
      P.list.forEach((p,k)=>{
        const end=p.s<40 && fixed[P.vars[0]]?0:total-p.s<40 && fixed[P.vars.at(-1)]?P.vars.length-1:-1;
        if (end<0 || k===0 || k===P.list.length-1) return;
        const q=project(o.points,p.x,p.z);
        if (q.distance>nominal(edge)+nominal(o)+7 || q.s<.1 || q.s>o.length-.1 || p.dx*q.dx+p.dz*q.dz>-.94) return;
        let sum=0,n=0;
        for (const d of [-3,0,3]) {const h=far(q.x+q.dx*d,q.z+q.dz*d);if (h!=null) {sum+=h;n++;}}
        if (n && Math.abs(sum/n-y[P.vars[end]])<1.6) links[P.vars[k]].push([variable(sum/n,true),.7]);
      });
    }
  }
  const require=(profile,s,reach,height)=>profile.list.forEach((p,i)=>{
    if (Math.abs(p.s-s)<=reach && !fixed[profile.vars[i]]) low[profile.vars[i]]=Math.max(low[profile.vars[i]],height);
  });
  const overDeck=[];
  for (const [edge,list] of over) for (const {under,met,runs} of list) {
    const profile=profiles.get(edge);
    for (const c of met) overDeck.push({profile,s:c.s,reach:(under.half+2.5)/Math.max(.35,c.sin),under,t:c.t});
    for (const p of runs) overDeck.push({profile,s:p.s,reach:SPACING*.6,under,t:project(under.points,p.x,p.z).s});
  }
  for (const edge of bridges) {
    const profile=profiles.get(edge);
    for (const o of network.edges) {
      if (o===edge || o.cls==='track' || o.service==='driveway' || !overlaps(o.box,edge.box,1)) continue;
      for (const c of crossings(edge.points,o.points)) {
        if (o.bridge) {
          if (touching(edge,o) && levelOf(o)<levelOf(edge) && c.s>=25 && c.s<=edge.length-25) overDeck.push({profile,s:c.s,reach:(o.half+2.5)/Math.max(.35,c.sin),under:o,t:c.t});
          continue;
        }
        if (touching(edge,o) && (c.s<20 || c.s>edge.length-20) || c.s<5 || c.s>edge.length-5) continue;
        // Keep the low reading when a bridge return contaminates the
        // survey. Three readings on a sustained incline instead describe
        // a pitched road: clear its uphill edge, not its downhill edge.
        const reach=Math.min(14,nominal(edge)/Math.max(.35,c.sin),c.t,o.length-c.t);
        const sample=d=>{const p=pointAt(o.points,Math.max(0,Math.min(o.length,c.t+d)));return far(p.x,p.z) ?? Infinity;};
        const r=reach>2?reach:5,a=sample(-r),b=sample(0),d=sample(r);
        let g=Math.min(a,b,d);
        if (reach>2 && Math.abs(a-d)>.18 && Math.abs(a-d)<=r*.24 && Math.abs(a+d-2*b)<.25 &&
            b>=g && b<=Math.max(a,d)) g=Math.max(a,d);
        if (g<Infinity) require(profile,c.s,(o.half+1.5)/Math.max(.35,c.sin),g+(isMinor(o)?CLEAR.service:CLEAR.road)+DEPTH);
      }
    }
    for (const rail of rails) {
      if (rail.bridge || !overlaps(rail.box,edge.box,1)) continue;
      for (const c of crossings(edge.points,rail.points)) {
        const g=far(c.x,c.z);
        if (g!=null && c.s>5 && c.s<edge.length-5) require(profile,c.s,4/Math.max(.35,c.sin),g+CLEAR.rail+DEPTH);
      }
    }
  }
  // Nothing to stand on (an end outside the survey): hang from the nearest known ground.
  for (let i=0;i<y.length;i++) if (!Number.isFinite(y[i])) y[i]=0;
  const count=y.length,free=[],parent=Array.from({length:count},(_,i)=>i),find=i=>{while (parent[i]!==i) {parent[i]=parent[parent[i]];i=parent[i];}return i;};
  for (let i=0;i<count;i++) {
    if (!fixed[i] && links[i].length) free.push(i);
    for (const [j] of links[i]) if (!fixed[i] && !fixed[j]) parent[find(i)]=find(j);
  }
  // Each separate run settles by itself, so its answer never depends on what else a tile holds.
  const runs=new Map();
  for (const i of free) {const r=find(i);if (!runs.has(r)) runs.set(r,[]);runs.get(r).push(i);}
  const solve=list=>{
    const omega=2/(1+Math.sin(Math.PI/Math.max(8,Math.min(160,list.length)))),n=list.length,start=new Uint32Array(n+1),to=[],weight=[],total=new Float64Array(n);
    list.forEach((i,k)=>{
      for (const [j,w] of links[i]) {to.push(j);weight.push(w);total[k]+=w;}
      start[k+1]=to.length;
    });
    for (let pass=0;pass<2500;pass++) {
      let moved=0;
      for (let k=0;k<n;k++) {
        const i=list[k];
        let sum=0;
        for (let q=start[k];q<start[k+1];q++) sum+=y[to[q]]*weight[q];
        const next=Math.max(low[i],y[i]+omega*(sum/total[k]-y[i])),d=Math.abs(next-y[i]);
        if (d>moved) moved=d;
        y[i]=next;
      }
      if (moved<1e-4) break;
    }
  };
  const relax=()=>{for (const list of runs.values()) solve(list);};
  const valueAt=({list,vars},s)=>{
    const u=Math.max(0,Math.min(list.length-1.0001,s/(list.at(-1).s || 1)*(list.length-1))),i=Math.floor(u);
    return y[vars[i]]+(y[vars[i+1]]-y[vars[i]])*(u-i);
  };
  // Start every free run from its fixed ends, not from the river bed.
  const known=[...nodeVar.values()].filter(i=>fixed[i]).map(i=>y[i]),mean=known.length?known.reduce((a,b)=>a+b,0)/known.length:0;
  for (const i of free) y[i]=Math.max(mean,low[i]);
  relax();
  for (let round=0;round<4 && overDeck.length;round++) {
    let raised=0;
    for (const c of overDeck) {
      const want=valueAt(profiles.get(c.under),c.t)+CLEAR.road+DEPTH+.3;
      c.profile.list.forEach((p,i)=>{
        const v=c.profile.vars[i];
        if (Math.abs(p.s-c.s)<=c.reach && !fixed[v] && low[v]<want-.01) {low[v]=want;raised++;}
      });
    }
    if (!raised) break;
    relax();
  }
  // Ease the kinks, letting the last of each approach move with the deck.
  const movable=[...free.map(i=>[i,1]),...[...soft.keys()].map(i=>[i,1])];
  for (let pass=0;pass<EASE;pass++) {
    const next=movable.map(([i])=>{
      let sum=0,total=0;
      for (const [j,w] of links[i]) {sum+=y[j]*w;total+=w;}
      return total?y[i]+.5*(sum/total-y[i]):y[i];
    });
    movable.forEach(([i],k)=>{y[i]=fixed[i]?next[k]:Math.max(next[k],low[i]-.3);});
  }
  for (const run of approaches) run.line.forEach((p,k)=>{p.y=y[run.vars[k]];});
  for (const profile of profiles.values()) profile.list.forEach((p,i)=>{p.y=y[profile.vars[i]];p.ground=ground[profile.vars[i]];});
  // Behind an abutment the surface runs on along the street that leads to it.
  const extensions=new Map(),grounded=node=>node.edges.some(({edge})=>!edge.bridge) || node.edges.length===1;
  for (const edge of bridges) for (const end of ['a','b']) {
    const node=edge[end];
    if (!grounded(node)) continue;
    const pts=end==='a'?edge.points:edge.points.toReversed(),p=pointAt(pts,.01);
    let best=null;
    for (const run of approaches) {
      if (run.node!==node.key || run.line.length<2) continue;
      const f=run.line[0],dot=-(f.dx*p.dx+f.dz*p.dz)+(run.edge.cls===edge.cls?.2:0);
      if (dot>.6 && (!best || dot>best.dot)) best={run,dot};
    }
    const y0=y[nodeVar.get(node.key)];
    extensions.set(`${edge.id}/${end}`,best?{line:best.run.line.map(q=>[q.x,q.z]),list:best.run.line,blunt:false}:
      {line:[[node.x,node.z],[node.x-p.dx*14,node.z-p.dz*14]],list:[{s:0,y:y0},{s:14,y:y0}],blunt:true});
  }
  const extension=(edge,end)=>extensions.get(`${edge.id}/${end}`) ?? null;
  const boxed=bridges.map(edge=>{
    const b=edge.box.slice();
    for (const end of ['a','b']) for (const [x,z] of extension(edge,end)?.line ?? []) {b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);}
    return {edge,box:b};
  });
  const near=(x,z,pad)=>boxed.filter(({edge,box})=>x>box[0]-edge.half-pad && x<box[2]+edge.half+pad && z>box[1]-edge.half-pad && z<box[3]+edge.half+pad).map(b=>b.edge);
  // How far out a deck's surface counts: twins joined by a median lie in one plane from middle to middle, as a banked road does.
  const reach=e=>e.middle?2*(e.half+e.middle):e.half+2,ramp=e=>e.middle?reach(e):2.5,yAt=(e,s)=>valueAt(profiles.get(e),s);
  let index=null;
  // Built on first use: medians and walks change how far a deck reaches.
  const surface=()=>index ??=deckIndex(bridges,{extension,yAt,reach});
  /** Deck height for an edge's deck at a point, blended with decks it joins or runs beside. */
  const height=(edge,x,z)=>{
    const list=surface().at(x,z),me=list.find(r=>r.edge===edge);
    if (!me) {const p=project(edge.points,x,z);return yAt(edge,p.s);}
    let w=Math.max(.05,Math.min(1,(reach(edge)-me.d)/ramp(edge))),sum=me.y*w;
    for (const p of list) {
      if (p===me || p.d>reach(p.edge)) continue;
      const gap=Math.abs(p.y-me.y);
      if (gap>1.6) continue;
      const k=Math.min(1,(reach(p.edge)-p.d)/ramp(p.edge))*(1-smooth(edge.middle && p.edge.middle?.8:.3,1.6,gap));
      sum+=p.y*k;w+=k;
    }
    return sum/w;
  };
  /** Ground that lies beneath a deck, kept a hand's breadth below it. */
  const below=(x,z,h)=>{
    for (const r of surface().at(x,z).slice()) {
      const e=r.edge;
      if (r.s<0 || r.s>e.length || r.d>e.half+(e.middle ?? 0)+.6) continue;
      const top=height(e,x,z);
      if (Math.abs(top-h)<.7) h=Math.min(h,top-.1);
    }
    return h;
  };
  return {edges:bridges,approaches,profiles,near,height,extension,grounded,below,at:(x,z)=>surface().at(x,z),has:e=>profiles.has(e),yAt};
}

/** Visits lattice nodes near a ribbon: nearest point on it as (o, x, z, distance, s, u) with u the fractional list index. */
function alongRibbon(list,reach,{bounds:[w,n],side,step},visit) {
  const best=new Map();
  for (let i=1;i<list.length;i++) {
    const a=list[i-1],b=list[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz || 1;
    const i0=Math.max(0,Math.ceil((Math.min(a.x,b.x)-reach-w)/step)),i1=Math.min(side-1,Math.floor((Math.max(a.x,b.x)+reach-w)/step));
    const j0=Math.max(0,Math.ceil((Math.min(a.z,b.z)-reach-n)/step)),j1=Math.min(side-1,Math.floor((Math.max(a.z,b.z)+reach-n)/step));
    for (let j=j0;j<=j1;j++) for (let k=i0;k<=i1;k++) {
      const x=w+k*step,z=n+j*step,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2)),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
      if (d>reach) continue;
      const o=j*side+k,held=best.get(o);
      if (!held || d<held[2]) best.set(o,[x,z,d,a.s+(b.s-a.s)*t,i-1+t]);
    }
  }
  for (const [o,[x,z,d,s,u]] of best) visit(o,x,z,d,s,u);
}
const blend=(list,u,key='y')=>{const i=Math.min(list.length-2,Math.floor(u));return list[i][key]+(list[i+1][key]-list[i][key])*(u-i);};

/** Pulls a height lattice toward the approaches of nearby bridges. */
export function gradeApproaches(out,lattice,approaches,box,edges=[]) {
  const sums=new Map();
  for (const a of approaches) {
    if (a.line.length<2) continue;
    const f=a.line[0],list=[{x:f.x-f.dx*7,z:f.z-f.dz*7,s:-7,y:f.y-.7},...a.line],reach=a.line.at(-1).s;
    if (!list.some(p=>p.x>box[0] && p.x<box[2] && p.z>box[1] && p.z<box[3])) continue;
    const beside=new Set(approaches.filter(q=>q!==a && Math.hypot(q.line[0].x-f.x,q.line[0].z-f.z)<26 && Math.abs(q.line[0].y-f.y)<1.5).map(q=>q.edge));
    const kin=o=>beside.has(o) || o===a.edge || o.a===a.edge.a || o.a===a.edge.b || o.b===a.edge.a || o.b===a.edge.b;
    const strangers=edges.filter(o=>!o.bridge && !kin(o) && list.some(p=>p.x>o.box[0]-o.half-12 && p.x<o.box[2]+o.half+12 && p.z>o.box[1]-o.half-12 && p.z<o.box[3]+o.half+12));
    alongRibbon(list,a.half+7.5,lattice,(o,x,z,d,s,u)=>{
      let k=(1-smooth(a.half+1.5,a.half+7.5,d))*(s<0?1-smooth(2.5,7,-s):1-smooth(Math.min(10,reach*.4),Math.max(6,reach),s));
      if (k<=0) return;
      const target=blend(list,u);
      // A street running below keeps its own grade.
      if (strangers.length && Math.abs(target-out[o])>.3 && strangers.some(q=>x>q.box[0]-q.half-2 && x<q.box[2]+q.half+2 && z>q.box[1]-q.half-2 && z<q.box[3]+q.half+2 && project(q.points,x,z).distance<q.half+2)) k*=1-smooth(.3,1.2,Math.abs(target-out[o]));
      const held=sums.get(o) ?? [0,0,0];
      held[0]+=target*k;held[1]+=k;held[2]=Math.max(held[2],k);
      sums.set(o,held);
    });
  }
  for (const [o,[sum,total,k]] of sums) if (total) out[o]+=(sum/total-out[o])*k;
}

/** Bridge ways that bear on a window: those over it, all they join, and the decks they cross. */
export function structureBoxes(roads,box) {
  const spans=roads.filter(r=>r.bridge),byJoint=new Map(),out=new Set(),queue=[];
  for (const r of spans) for (const j of r.joints ?? []) {
    if (!byJoint.has(j.key)) byJoint.set(j.key,[]);
    byJoint.get(j.key).push(r);
  }
  const add=r=>{if (!out.has(r)) {out.add(r);queue.push(r);}};
  for (const r of spans) if (overlaps(r.box,box,30)) add(r);
  while (queue.length) {
    const r=queue.pop();
    for (const j of r.joints ?? []) for (const o of byJoint.get(j.key)) add(o);
    for (const o of spans) if (!out.has(o) && (o.level || 1)<=(r.level || 1) && overlaps(o.box,r.box,12) && bears(r.points,o.points)) add(o);
  }
  return [...out].map(r=>r.box);
}
