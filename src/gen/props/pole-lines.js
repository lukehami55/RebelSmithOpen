// Distribution lines along streets and down alleys: which street carries one, on which side, and its poles, wires, guys and lamps.
//
// A line belongs to its street, not to the piece between two drives. Each tile draws the stretch of the street inside it: poles at even
// steps between a pole at each border and the street's ends. The pole at a border is chosen from what both tiles know there (the
// clearance record reaches 15 m past a tile), so both name the same spot and side, and no wire waits for a neighbour to load.
import {pointAt,project,samples,lengthOf} from '../../core/line.js';
import {hashPoint,hashString} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {overlaps} from '../../data/geography.js';
import {isMinor} from '../roads/network.js';
import {conductors,poleJumpers,serviceDrops,spanClear} from './distribution.js';
import {overheadShare,streetSettings} from './overhead.js';

const nameOf=e=>String(e.name || e.osm || e.id);
const carries=e=>!e.freeway && !e.bridge && !e.link && !e.tunnel && (e.service==='alley' || !isMinor(e));
/** Metres between poles: on town streets, down alleys, through open country. */
const TOWN=40,ALLEY=34,COUNTRY=60;
/** How far past the curve of the kerb a corner's pole or lamp stands, m. */
const PAST=3;
/** The longest span strung, m, but in the country. */
const LONGEST=76;
/** Heights above the ground of the crossarm's insulators, of a single phase's pin, and of the house supply with the cables under it. */
const ARMS=9.3,PIN=10.36,LOW=7.62;

/** Streets as whole lines: [{name,points,length,pieces:[{edge,s,turned}]}], pieces joined end to end where the street simply goes on. */
export function streets(edges) {
  const at=new Map(),out=[],used=new Set(),list=edges.filter(carries).sort((a,b)=>a.id<b.id?-1:1);
  const put=(node,e)=>{const k=`${node.x.toFixed(1)},${node.z.toFixed(1)}|${nameOf(e)}`;if (!at.has(k)) at.set(k,[]);at.get(k).push(e);return k;};
  const ends=new Map(list.map(e=>{const [a,b]=[e.points[0],e.points.at(-1)].map(([x,z])=>({x,z}));return [e,[put(a,e),put(b,e)]];}));
  for (const first of list) {
    if (used.has(first)) continue;
    used.add(first);
    const run=[{edge:first,turned:false}];
    for (const back of [false,true]) for (;;) {
      const tip=back?run[0]:run.at(-1),node=ends.get(tip.edge)[(tip.turned!==back)?0:1],next=at.get(node).filter(e=>!used.has(e));
      // Where a street parts in two, neither half is its going on.
      if (next.length!==1 || at.get(node).length!==2 || Boolean(next[0].oneway)!==Boolean(tip.edge.oneway)) break;
      const edge=next[0],turned=(ends.get(edge)[0]===node)===back;
      used.add(edge);
      if (back) run.unshift({edge,turned}); else run.push({edge,turned});
    }
    const points=[],pieces=[];
    let s=0;
    for (const {edge,turned} of run) {
      const p=turned?edge.points.toReversed():edge.points;
      pieces.push({edge,turned,s});
      points.push(...(points.length?p.slice(1):p));
      s+=lengthOf(p);
    }
    out.push({name:nameOf(first),points,pieces,length:s});
  }
  return out;
}

/** The usual side of a street at p, h its hashed name: one compass direction for all of its length, the same from every tile. */
export const usual=(p,h)=>{const a=(h&1?22.5:202.5)*Math.PI/180;return -p.dz*Math.sin(a)+p.dx*Math.cos(a)>=0?1:-1;};

/** Where other streets meet a line: [{s,node,through,at}]; at: metres along it to the corner's pole or lamp, just past the curve of the kerb on
 *  the longer side of the junction; through: the line goes on past it. legs: node -> the streets there. */
export function cornersOf(line,legs) {
  const {pieces}=line,own=new Set(pieces.map(p=>p.edge)),last=pieces.at(-1),out=[];
  const ends=[...pieces.map(({edge,turned,s})=>[s,turned?edge.b:edge.a]),[line.length,last.turned?last.edge.a:last.edge.b]];
  for (const [i,[s,node]] of ends.entries()) {
    if (![...legs.get(node) ?? []].some(e=>!own.has(e))) continue;
    // ahead: the piece that starts here; back: the one that ends here.
    const ahead=pieces[i],back=pieces[i-1],on=!back || ahead && (ahead.edge.length>back.edge.length+.1 || Math.abs(ahead.edge.length-back.edge.length)<=.1 && ahead.edge.id<back.edge.id)?ahead:back;
    const trim=(on.edge.a===node?on.edge.trimA:on.edge.trimB) || 0,step=Math.min(on.edge.length/2,trim+PAST);
    out.push({s,node,through:s>1 && s<line.length-1,at:s+(on===ahead?step:-step)});
  }
  return out;
}
/** node -> the edges that meet there. */
export function legsOf(edges) {
  const legs=new Map();
  for (const e of edges) for (const n of [e.a,e.b]) if (n) {if (!legs.has(n)) legs.set(n,new Set());legs.get(n).add(e);}
  return legs;
}

/** The stretches of a line inside a box: [{from,to,enters,leaves}], in metres along it; enters, leaves: it goes on beyond the border. */
export function inside(points,[w,n,e,s]) {
  const out=[],within=(x,z)=>x>=w && x<e && z>=n && z<s;
  let run=0,open=null;
  const [x0,z0]=points[0];
  if (within(x0,z0)) open={from:0,enters:false};
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az);
    if (l<1e-6) continue;
    const cuts=[];
    for (const [a,d,q] of [[ax,bx-ax,w],[ax,bx-ax,e],[az,bz-az,n],[az,bz-az,s]]) if (Math.abs(d)>1e-9) {const t=(q-a)/d;if (t>0 && t<=1) cuts.push(t);}
    for (const t of cuts.sort((a,b)=>a-b)) {
      const u=Math.min(1,t+1e-4/l),now=u<1?within(ax+(bx-ax)*u,az+(bz-az)*u):i+1<points.length?within(bx+(points[i+1][0]-bx)*1e-5,bz+(points[i+1][1]-bz)*1e-5):within(bx,bz);
      if (now && !open) open={from:run+l*t,enters:true};
      else if (!now && open) {out.push({...open,to:run+l*t,leaves:true});open=null;}
    }
    run+=l;
  }
  if (open) out.push({...open,to:run,leaves:false});
  return out.filter(r=>r.to-r.from>4);
}

/** wants: where the side streets' lamps belong, [{edge,p}]; each hangs on the nearest pole of its own street that is close enough.
 *  -> {lamps: names of the main streets lit so, hung: the wants that hang on a pole} */
export function poleLines(tile,put,{names,mappedPoles,roofs,throughRoof,tallUnder,lit,wants=[]}) {
  const {rows}=put,{vectors,network}=tile,setting=streetSettings(tile),near=network.edges.filter(e=>overlaps(e.box,tile.bounds,66));
  const legs=legsOf(near.filter(e=>carries(e) && e.service!=='alley'));
  const lines=streets(near),wires=tile.lidar?.wires ?? [],mapped=vectors.utilityLines ?? [],drawn=[],lamps=new Set();
  const stamp=(x,z,salt)=>{const [u,v]=fixedOf(x,z,tile.origin);return hashPoint(Math.round(u),Math.round(v),salt);};
  const told=new Map(),odds=edge=>{if (!told.has(edge)) told.set(edge,overheadShare(edge,setting(edge)));return told.get(edge);};
  const pieceAt=(line,s)=>{let k=line.pieces.length-1;while (k && line.pieces[k].s>s) k--;return line.pieces[k];};
  /** What the survey shows beside a stretch: metres of mapped line, mapped poles and tens of metres with wire in the point cloud, by side. */
  function seen(line,{from,to}) {
    const pts=line.points,box=[Infinity,Infinity,-Infinity,-Infinity];
    for (const p of samples(pts,8)) if (p.s>=from-8 && p.s<=to+8) {box[0]=Math.min(box[0],p.x);box[1]=Math.min(box[1],p.z);box[2]=Math.max(box[2],p.x);box[3]=Math.max(box[3],p.z);}
    const cells={'-1':new Set(),'1':new Set()},run={'-1':0,'1':0},poles={'-1':[],'1':[]};
    const beside=(x,z)=>{
      if (x<box[0]-22 || x>box[2]+22 || z<box[1]-22 || z>box[3]+22) return null;
      const q=project(pts,x,z),out=q.distance-pieceAt(line,q.s).edge.half;
      return out<-1 || out>12 || q.s<from || q.s>to || q.s<1 || q.s>line.length-1?null:q;
    };
    for (const [x,z] of wires) {const q=beside(x,z);if (q) cells[q.side].add(Math.floor(q.s/10));}
    for (const l of mapped) if (overlaps(l.box,box,22)) for (const p of samples(l.points,2)) {const q=beside(p.x,p.z);if (q && Math.abs(p.dx*q.dx+p.dz*q.dz)>.8) run[q.side]+=2;}
    for (const pole of mappedPoles) {const q=beside(...pole.spot);if (q) poles[q.side].push({...pole,q});}
    const score=side=>run[side]/10+poles[side].length*3+(cells[side].size>=LEAST && cells[side].size>=(to-from)/10*SHARE?cells[side].size:0);
    const side=score('1')>=score('-1')?1:-1;
    return score(side)>=2?{side,poles:poles[side]}:null;
  }
  /** The other carriageways of the same street: the line then stands on the outer side of one of the two. */
  const twins=line=>line.pieces[0].edge.oneway?lines.filter(o=>{
    if (o===line || o.name!==line.name || !o.pieces[0].edge.oneway) return false;
    const m=pointAt(line.points,line.length/2),q=project(o.points,m.x,m.z);
    return q.distance<50 && q.s>1 && q.s<o.length-1;
  }):[];

  for (const line of lines) {
    const h=hashString(line.name),beside=twins(line),pair=beside.length>0 || line.pieces[0].edge.oneway && line.pieces.some(p=>p.edge.divided);
    for (const reach of inside(line.points,tile.bounds)) {
      let part=reach;
      const length=part.to-part.from,mid=pointAt(line.points,(part.from+part.to)/2),found=seen(line,part);
      // A border's own block, which both tiles know alike, says for both of them whether the line goes on over it. A line comes into the tile
      // where a border says so, and one that starts inside ends inside where the border has none.
      const share=s=>odds(pieceAt(line,s).edge),need=.5+(((h>>>8)%1000)/1000-.5)*SPREAD;
      const enters=part.enters && (found || share(part.from)>=need),leaves=part.leaves && (found || share(part.to)>=need);
      if (!found) {
        // Its line is seen along the other carriageway.
        if (beside.some(o=>inside(o.points,tile.bounds).some(p=>seen(o,p)))) continue;
        if (!enters && !leaves && line.pieces.reduce((n,{edge,s})=>{const l=Math.min(part.to,s+edge.length)-Math.max(part.from,s);return l>0?n+l/length*odds(edge):n;},0)<need) continue;
        // Towards a border it does not cross, it ends with the last block that has one.
        const has=line.pieces.map(q=>({from:Math.max(part.from,q.s),to:Math.min(part.to,q.s+q.edge.length)})).filter(q=>q.to-q.from>1 && share((q.from+q.to)/2)>=need);
        if (!has.length) continue;
        part={...part,from:part.enters && !enters?has[0].from:part.from,to:part.leaves && !leaves?has.at(-1).to:part.to};
      }
      // On a divided street the outer side of a carriageway is the right of its traffic.
      const outer=line.pieces[0].turned?-1:1,sideAt=p=>found?.side ?? (pair?outer:usual(p,h));
      if (pair && (found?found.side!==outer:usual(mid,h)!==outer)) continue;
      const middle=pieceAt(line,(part.from+part.to)/2).edge,lane=middle.service==='alley',country=!lane && (middle.rural || middle.density<.8);
      const step=lane?ALLEY:country?COUNTRY:TOWN,three=lane?h%2===0:middle.rank>=5?!(country && h%3===0):h%5===0;
      const stand=(s,shifts,side,edge=pieceAt(line,s).edge)=>{
        const off=edge.half+(lane?.35:edge.curbed?1.1:country?3.6:2);
        for (const d of shifts) {
          const at=s+d;
          if (at<.3 || at>line.length-.3) continue;
          const p=pointAt(line.points,at),rx=-p.dz*side,rz=p.dx*side,spot=put.settle('pole.utility',p.x+rx*off,p.z+rz*off,rx,rz,{max:lane?1.6:4,...lane?{road:.1}:{}});
          if (spot && put.clear(...spot,1.2)) return {spot,s:at,rx,rz,yaw:Math.atan2(p.dx,p.dz),p,edge};
        }
        return null;
      };
      // At a border both tiles try the same places in the same order, whichever way each of them walks the street.
      const border=s=>{
        const p=pointAt(line.points,s),way=p.dx>.001 || Math.abs(p.dx)<=.001 && p.dz>0?1:-1,tries=[0,2,-2,4,-4,6,-6,8,-8].map(d=>d*way),side=sideAt(p);
        const q=stand(s,tries,side) ?? (found || pair?null:stand(s,tries,-side));
        return q && {...q,border:true};
      };
      const free=[0,2.5,-2.5,5,-5,8,-8,11,-11,14,-14],known=(found?.poles ?? []).map(({spot,yaw,q})=>({spot,yaw,s:q.s,rx:-q.dz*q.side,rz:q.dx*q.side,p:q,edge:pieceAt(line,q.s).edge,mapped:true})).sort((a,b)=>a.s-b.s);
      const lead=e=>Math.max(4,e+3),head=pieceAt(line,part.from),tail=pieceAt(line,part.to-.1);
      const start=known[0]?.s<part.from+24?null:enters?border(part.from):stand(part.from+lead(head.turned?head.edge.trimB:head.edge.trimA),[0,3,6,9],sideAt(mid));
      const finish=known.at(-1)?.s>part.to-24?null:leaves?border(part.to):stand(part.to-lead(tail.turned?tail.edge.trimA:tail.edge.trimB),[0,-3,-6,-9],sideAt(mid));
      // In town a pole stands at every corner: of 2,487 corners on streets with a line 92 in 100 had one within 14 m.
      const held=[start,...known,finish].filter(Boolean).map(q=>q.s),corner=lane || country?[]:cornersOf(line,legs).filter(c=>c.at>part.from+CLOSE && c.at<part.to-CLOSE && !held.some(s=>Math.abs(s-c.at)<CLOSE))
        .map(c=>stand(c.at,[0,2,4,6].map(d=>c.at<c.s?-d:d),sideAt(mid))).filter(Boolean);
      const fixed=[start,...[...known,...corner].sort((a,b)=>a.s-b.s),finish].filter(Boolean).filter((q,i,all)=>!i || q.s-all[i-1].s>6);
      const between=side=>{
        const poles=[];
        let missed=0;
        // Without a pole that is given, the ends of the stretch bound the even steps.
        for (const [i,q] of [...fixed,null].entries()) {
          const from=fixed[i-1]?.s ?? part.from,to=q?.s ?? part.to,n=Math.max(1,Math.round((to-from)/step));
          for (let k=1;k<n;k++) {const p=stand(from+(to-from)*k/n,free,side);if (p) poles.push(p); else missed++;}
          if (q) poles.push(q);
        }
        return {poles,missed};
      };
      // Where a lot or a drive takes up the usual side, the line goes along the other one.
      let {poles,missed}=between(sideAt(mid));
      let along=sideAt(mid);
      if (!found && !pair && missed>poles.length*.5) {
        const other=between(-along);
        if (other.missed<missed) {({poles}=other);along=-along;}
      }
      // Past a row of side streets and drives it steps over the road and back.
      if (!pair) for (let i=1;i<poles.length;i++) {
        const gap=poles[i].s-poles[i-1].s,q=gap>Math.max(LONGEST,step*1.4)-6 && stand(poles[i-1].s+gap/2,free,-along);
        if (q) poles.splice(i++,0,q);
      }
      // Two that were pushed together by what stands between them are one.
      poles=poles.filter((q,i)=>q.mapped || q.border || ![poles[i-1],poles[i+1]].some(p=>p && (p.mapped || p.border || p.s<q.s) && Math.hypot(p.spot[0]-q.spot[0],p.spot[1]-q.spot[1])<16));
      drawn.push({line,poles,step,three,lane,country,h});
    }
  }

  // Two lines that come within a few steps of each other at a corner share the pole there.
  const stood=drawn.flatMap(set=>set.poles.map(q=>({q,set})));
  for (const set of drawn) set.poles.forEach((q,i)=>{
    if (q.mapped || q.border) return;
    const end=i===0 || i===set.poles.length-1,other=stood.find(o=>o.set!==set && o.q!==q && o.set.poles.includes(o.q) && Math.hypot(o.q.spot[0]-q.spot[0],o.q.spot[1]-q.spot[1])<(end?12:6));
    if (other && !set.poles.includes(other.q)) set.poles[i]=other.q;
  });

  // String the wire, pole to pole; a pole stands only where it carries one.
  const strung=[],ends=[];
  const string=(a,b,{three,step})=>{
    const p=a.spot,q=b.spot,d=Math.hypot(p[0]-q[0],p[1]-q[1]);
    if (d<4 || d>Math.max(LONGEST,step*1.4)) return false;
    const run=conductors(a,b),ya=tile.height(...p),yb=tile.height(...q);
    if (!spanClear(tile,p,q,ya+ARMS,yb+ARMS) || (three?run.runs:[[p,q]]).some(([u,v])=>throughRoof(u,v) || tallUnder(u,v))) return false;
    if (three) {
      rows.add('wire',p[0],ya+ARMS,p[1],run.yaw,{sy:yb-ya,sz:run.length});
      poleJumpers(names,run.jumpers,ya+ARMS,yb+ARMS);
    } else rows.add('wire.one',p[0],ya+PIN,p[1],run.yaw,{sy:yb-ya,sz:run.length});
    rows.add('wire.low',p[0],ya+LOW,p[1],run.yaw,{sy:yb-ya,sz:run.length});
    for (const [u,v] of [[a,b],[b,a]]) (u.pull??=[]).push([(v.spot[0]-u.spot[0])/d,(v.spot[1]-u.spot[1])/d]);
    if (three) a.three=b.three=true;
    strung.push([p,q]);
    return true;
  };
  for (const set of drawn) {
    for (let i=1;i<set.poles.length;i++) string(set.poles[i-1],set.poles[i],set);
    for (const q of set.poles) if (q.pull) {q.set??=set;if (q.pull.length===1 && !q.border) ends.push(q);}
  }
  // A line that ends beside another is fed from it: over the crossing, or on along the road where its name changes.
  const all=[...new Set(drawn.flatMap(s=>s.poles.filter(q=>q.pull)))];
  for (const a of ends) {
    if (a.pull.length>1) continue;
    let best=null;
    for (const b of all) {
      if (b.set===a.set) continue;
      const dx=b.spot[0]-a.spot[0],dz=b.spot[1]-a.spot[1],d=Math.hypot(dx,dz);
      if (d>4 && d<48 && (!best || d<best.d) && (dx*a.pull[0][0]+dz*a.pull[0][1])/d<.5) best={b,d};
    }
    if (best) string(a,best.b,{three:a.set.three && best.b.set.three,step:40});
  }

  // A side street's lamp hangs on the pole nearest to where it belongs.
  const arms=new Map(),hung=new Set();
  for (const want of wants) {
    let best=null;
    for (const set of drawn) if (!set.lane && !set.country && set.line.name===nameOf(want.edge)) for (const q of set.poles) {
      const d=Math.hypot(q.spot[0]-want.p.x,q.spot[1]-want.p.z)-q.edge.half;
      if (q.pull && !arms.has(q) && d<ARM_REACH && (!best || d<best.d)) best={q,d};
    }
    if (best) arms.set(best.q,want);
  }
  const supports=new Map();
  for (const set of drawn) set.poles.forEach((q,i)=>{
    if (!q.pull || supports.has(q.spot.join())) return;
    const [x,z]=q.spot,y=tile.height(x,z),mark=stamp(x,z,37);
    supports.set(q.spot.join(),q.spot);
    if (!q.mapped) {
      const can=!q.border && mark%3===0,kind=q.three?can?'pole.utility':'pole.line':can?'pole.tap':'pole.single';
      rows.add(kind,x,y,z,q.yaw);
      put.reserve('pole.utility',q.spot);
      put.pole(x,z,.15,10,kind);
    }
    // A pole pulled one way is held from the other.
    const gx=-q.pull.reduce((n,p)=>n+p[0],0),gz=-q.pull.reduce((n,p)=>n+p[1],0),g=Math.hypot(gx,gz);
    if (g>.3 && !q.border && tile.surfaceAt(x+gx/g*3.9,z+gz/g*3.9)==='ground' && put.clear(x+gx/g*3.9,z+gz/g*3.9,1)) rows.add('pole.guy',x,y,z,Math.atan2(gx/g,gz/g));
    if (set.lane || set.country) return;
    const main=q.edge.rank>=5,want=main?null:arms.get(q);
    if ((main?!set.three || h3(set.h):want) && lit(q.edge,q.p,q.spot)) {
      rows.add('pole.arm',x,y,z,Math.atan2(-q.rx,-q.rz));
      if (main) lamps.add(set.line.name); else hung.add(want);
    }
  });
  serviceDrops(tile,rows,[...supports.values()],roofs);
  return {lamps,hung,drawn,strung};
}
/** A corner has no pole of its own where another stands this near, m. */
const CLOSE=16;
/** How far along the street from where a lamp belongs its pole may stand, m: half a span and a little. */
const ARM_REACH=24;
const h3=h=>(h>>>4)%5<3;
// Tens of metres with wire beside a stretch before the point cloud is believed: at least this many, and this share of its length.
const LEAST=4,SHARE=.25;
/** How far a street's own chance moves the line between "has poles" and "has none" about one half. */
const SPREAD=.3;
