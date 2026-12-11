// What lies between the two carriageways of a divided street: one body from nose to nose, bounded by the kerbs of the
// carriageways themselves, so its outline is as smooth as theirs. Its finish is chosen once per median from the
// photograph of all of it; where it is too narrow to mow it is concrete. Map lines and pictures inside it are evidence
// for that choice, never surfaces of their own.
import {roadLook} from '../../core/roadlook.js';
import {overlaps} from '../../data/geography.js';
import {project,samples} from '../../core/line.js';
import {FINE_SPAN,decide,evidenceOf,hueOf} from '../../world/feature-evidence.js';
import * as clip from '../ground/clip.js';
import {colourClass,lightness} from '../recreation/palette.js';
import {kerbAt} from './sides.js';

const STEP=2,MOW=.8,REACH=36,WHOLE=600,JOIN=4.5,OPEN={open:true};
// A left-turn bay ahead of a median opening: storage and taper, about 60 m (US practice for arterials); its width eases in over the taper.
export const BAY=60,BAY_LANE=3.4,TAPER=15,NOSE=1.2;

/**
 * The left-turn bays of one median run: at each end that is an opening, the carriageway that travels toward it turns left from a lane
 * cut into the median (US practice: a lane's width, BAY long with a TAPER, leaving a NOSE of median). Rings of pavement, or [].
 * A sample: {s, x,z (the run's own side, under its kerb), ox,oz (the twin's side), nx,nz (toward the twin), gap}.
 */
export function bayStrips(run,open,dir) {
  const out=[],a=run[0].s,b=run.at(-1).s,lo=Math.min(a,b),hi=Math.max(a,b),up=b>=a?1:-1;
  for (const [k,end] of [[0,a],[1,b]]) {
    if (!open[k]) continue;
    // The carriageway that drives toward this end: the run's own if its traffic runs toward it, else its twin.
    const toward=(k===1?up:-up)*dir>0,inner=[],outer=[];
    for (const q of run) {
      const d=Math.abs(q.s-end);
      if (d>BAY || q.s<lo || q.s>hi) continue;
      const w=Math.min(BAY_LANE+.4,Math.max(0,q.gap-NOSE+.4))*Math.min(1,(BAY-d)/TAPER);
      if (q.gap<BAY_LANE+NOSE) {if (inner.length) break;continue;}
      const [x,z,sx]=toward?[q.x,q.z,1]:[q.ox,q.oz,-1];
      inner.push([x,z]);outer.push([x+sx*q.nx*w,z+sx*q.nz*w]);
    }
    if (inner.length>=3) out.push([...inner,...outer.reverse()]);
  }
  return out;
}
const twinOf=(p,others)=>{
  let best=null;
  for (const o of others) {
    if (p.x<o.box[0]-REACH || p.x>o.box[2]+REACH || p.z<o.box[1]-REACH || p.z>o.box[3]+REACH) continue;
    const q=project(o.points,p.x,p.z),left=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx,ahead=(q.x-p.x)*p.dx+(q.z-p.z)*p.dz;
    if (left<=2 || left>REACH || Math.abs(ahead)>Math.max(1.5,left*.2) || q.dx*p.dx+q.dz*p.dz>-.86 || q.s<.5 || q.s>o.length-.5) continue;
    if (!best || q.distance<best.reach) best={edge:o,q,reach:q.distance};
  }
  return best;
};
const divided=e=>e.oneway && !e.link && !e.roundabout && !e.roundApproach && !e.freeway && !e.bridge && e.rank>=4 && e.cls!=='service';

/** One finish for a whole median, from the photograph over all of it (feature-evidence: the same read in every tile that holds it). */
function finishOf(tile,id,rings,gap,bay=true) {
  const box=extent(rings.flat()),long=Math.max(box[2]-box[0],box[3]-box[1]),fine=long<=FINE_SPAN,step=fine?.75:1.5;
  // A narrow strip is read finely, close to its kerbs; a wide one away from a turn bay across its middle only (the mapped carriageways may
  // stand off the real kerbs, so its edges can be lane).
  const thin=gap<1.8,inset=!bay && gap>=6?Math.max(step,gap*.3):step;
  const list=gap<.9?[]:evidenceOf(tile).samples({id,kind:'median',parts:rings.map(outer=>({outer,holes:[]})),box},thin?{inset:.3,step:.5}:{inset,step});
  const t={grass:0,pavers:0,concrete:0,gravel:0,bright:0,warm:0,n:0};
  for (const p of list) {
    const c=[p.r,p.g,p.b],hue=colourClass(c),l=lightness(c);
    t.n++;
    if (p.v!=null?p.v>.16 || p.v>.07 && p.g>=p.r*.98:/green|olive/.test(hueOf(p.r,p.g,p.b))) t.grass++;
    else if (/red|brown|orange/.test(hue)) t.pavers++;
    else if (l>140) {t.concrete++;t.bright++;if (hue==='tan') t.warm++;}
    else if (/tan/.test(hue)) t.gravel++;
    else t.concrete+=.5;
  }
  // A raised median wide enough to plant (1.8 m) is planted unless the photograph plainly shows a hard top over most of it: shade,
  // crowns and cars read as anything, so the hard finish needs the stronger evidence. Narrow separators and noses are concrete.
  // Narrow ones are planted only where the photograph plainly shows green down most of them (a planted strip), else poured.
  if (thin) return t.n>=6 && list.known>=.6 && t.grass>t.n*.45?'grass':'concrete';
  if (t.n<9 || list.known<.6) return 'grass';
  if (t.grass>t.n*(bay?.25:.15)) return 'grass';
  // Away from a turn bay a median wide enough to plant is planted: a light read of its middle is shade, the mapped line standing off the real
  // kerb, or turn lanes (flushOf); only decorative hardscape plainly seen (pavers, gravel) is kept.
  // (roads-y3 islands) A median the photograph shows bright and not green over most of its middle is poured, not planted: planted, its
  // cover reads the concrete as bare soil and it draws as a brown bed.
  if (!bay) return ['pavers','gravel'].find(key=>t[key]>t.n*.6) ?? (roadLook('islands') && t.bright>t.n*.5?tile.region?.arid && t.warm>t.bright*.5?'gravel':'concrete':'grass');
  return ['pavers','gravel'].find(key=>t[key]>t.n*.55) ?? (t.concrete>t.n*.7?'concrete':'grass');
}

/** Mean colour of the photograph over a ring, or null where too little of it is known. */
function meanOf(tile,id,ring,opts) {
  const list=evidenceOf(tile).samples({id,kind:'median',parts:[{outer:ring,holes:[]}],box:extent(ring)},opts);
  let r=0,g=0,b=0,n=0;
  for (const p of list) {r+=p.r;g+=p.g;b+=p.b;n++;}
  return n>=6 && list.known>=.6?[r/n,g/n,b/n]:null;
}
/**
 * A wide median away from turn bays whose middle the photograph shows as the same pavement as its carriageway beside it is that street's
 * own pavement (turn lanes and a painted median the lane count does not hold), laid flush: 'street'. Else the finish read.
 */
function flushOf(tile,id,piece,ring,gap,fill) {
  if (gap<6) return fill;
  const road=[...piece.map(q=>[q.x-q.nx*1,q.z-q.nz*1]),...piece.map(q=>[q.x-q.nx*4,q.z-q.nz*4]).reverse()];
  const a=meanOf(tile,id,ring,{inset:Math.max(1.5,gap*.3),step:1.5}),b=meanOf(tile,`${id}:road`,road,{inset:.5,step:1});
  return a && b && Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<24?'street':fill;
}

/**
 * pavement: every street's pavement (region). -> [{outer,holes,box,fill,edge}] the bodies, less pavement, and
 * `whole`: their union, which nothing else may lay a surface in.
 * A median runs from nose to nose whichever carriageway the map lets build each stretch of it: its strips are chained end
 * to end over the divided streets within WHOLE of the tile, so every tile it reaches sees all of it and decides its finish alike.
 */
export function medianBodies(tile,network,pavement) {
  const ways=network.edges.filter(e=>divided(e) && overlaps(e.box,tile.padded,WHOLE)),byFill=new Map(),out=[],runs=[];
  for (const e of ways) {
    const others=ways.filter(o=>o!==e && overlaps(o.box,e.box,REACH));
    if (!others.length) continue;
    // Streets across it end a median: its noses stand either side of them.
    const across=network.edges.filter(o=>o!==e && !o.bridge && !o.tunnel && overlaps(o.box,e.box,REACH));
    const list=[];
    for (const p of samples(e.points,STEP)) {
      const t=twinOf(p,others);
      // One side builds each stretch: the carriageway that sorts first.
      if (!t || t.edge.id<e.id) {list.push(null);continue;}
      const nx=p.dz,nz=-p.dx,mine=kerbAt(e,p.s,-1),theirs=kerbAt(t.edge,t.q.s,-1),a=mine-.4,b=t.reach-theirs+.4,gap=t.reach-mine-theirs;
      const mx=p.x+nx*(mine+gap/2),mz=p.z+nz*(mine+gap/2);
      if (across.some(o=>{if (o===t.edge || mx<o.box[0]-12 || mx>o.box[2]+12 || mz<o.box[1]-12 || mz>o.box[3]+12) return false;const c=project(o.points,mx,mz);return c.distance<(o.half ?? 3)+.5 && Math.abs(c.dx*p.dx+c.dz*p.dz)<.6;})) {list.push(OPEN);continue;}
      list.push({s:p.s,x:p.x+nx*a,z:p.z+nz*a,ox:p.x+nx*b,oz:p.z+nz*b,gap,mx,mz,nx,nz});
    }
    // Runs of samples with a twin: one strip each, out to beneath both kerbs.
    // Each run knows whether a street crosses the median at either end (an opening: traffic turns left there).
    let run=[],from=0;
    const opening=(i,d)=>{for (let k=1;k<=6;k++) {const q=list[i+d*k];if (q===OPEN) return true;if (q && q.gap>.3) return false;}return false;};
    const flush=end=>{if (run.length>=3) runs.push({edge:e,run,open:[opening(from,-1),opening(end,1)],near:overlaps(extent(run.flatMap(q=>[[q.x,q.z],[q.ox,q.oz]])),tile.padded,REACH+8)});run=[];};
    list.forEach((q,i)=>{
      if (q && q.gap>.3 && (!run.length || Math.abs(q.gap-run.at(-1).gap)<4)) {if (!run.length) from=i;run.push(q);return;}
      flush(i-1);
      if (q && q.gap>.3) {from=i;run.push(q);}
    });
    flush(list.length-1);
  }
  // Runs whose ends meet are one median.
  const root=runs.map((_,i)=>i),find=i=>root[i]===i?i:root[i]=find(root[i]);
  const ends=r=>[r.run[0],r.run.at(-1)];
  for (let i=0;i<runs.length;i++) for (let j=i+1;j<runs.length;j++) {
    if (ends(runs[i]).some(a=>ends(runs[j]).some(b=>Math.hypot(a.mx-b.mx,a.mz-b.mz)<JOIN))) root[find(i)]=find(j);
  }
  const medians=new Map(),bays=[];
  runs.forEach((r,i)=>{const k=find(i);if (!medians.has(k)) medians.set(k,[]);medians.get(k).push(r);});
  for (const list of medians.values()) {
    if (!list.some(r=>r.near)) continue;
    list.sort((a,b)=>a.edge.id<b.edge.id?-1:a.edge.id>b.edge.id?1:a.run[0].s-b.run[0].s);
    // Where the median's width changes (a turn pocket's taper, a narrower stretch) its pieces are finished each on its own, so a planted
    // stretch survives beside a paved turn transition. Pieces meet with a sample's overlap.
    for (const r of list) {
      const typical=[...r.run.map(q=>q.gap)].sort((a,b)=>a-b)[r.run.length>>1];
      const pieces=widthPieces(r.run).map(piece=>{
        const ring=[...piece.map(q=>[q.x,q.z]),...piece.map(q=>[q.ox,q.oz]).reverse()],gap=piece.reduce((n,q)=>n+q.gap,0)/piece.length;
        const id=`${r.edge.id}@${Math.round(piece[0].s)}`,bay=turnBay(r,piece,gap,typical),f=finishOf(tile,id,[ring],gap,bay);
        return {piece,ring,gap,fill:bay?f:flushOf(tile,id,piece,ring,gap,f)};
      });
      // A lone piece that differs from both its neighbours (which agree) is read noise: it takes theirs.
      const read=pieces.map(p=>p.fill);
      pieces.forEach((p,i)=>{if (i && i<pieces.length-1 && read[i-1]===read[i+1] && read[i]!==read[i-1] && p.gap>=1.8===pieces[i-1].gap>=1.8) p.fill=read[i-1];});
      for (const ring of bayStrips(r.run,r.open,r.edge.oneway<0?-1:1)) bays.push({outer:ring});
      for (const {piece,ring,gap,fill:f} of pieces) {
        if (!r.near && !overlaps(extent(piece.flatMap(q=>[[q.x,q.z],[q.ox,q.oz]])),tile.padded,REACH+8)) continue;
        const fill=decide(tile,'median',`${r.edge.id}@${Math.round(piece[0].s)}`,f),key=`${fill}|${gap<1.8?1:0}`;
        if (fill==='street') {bays.push({outer:ring});continue;}
        if (!byFill.has(key)) byFill.set(key,[]);
        byFill.get(key).push({outer:ring});
      }
    }
  }
  // Turn bays are street: the median's body stands beside them.
  const bay=bays.length?clip.dropSmall(clip.polygonRegion(bays),1):[];
  let taken=[];
  for (const [key,rings] of [...byFill].sort(([a],[b])=>a<b?-1:1)) {
    const [fill,thin]=key.split('|');
    let body=clip.subtract(clip.polygonRegion(rings),pavement,taken,bay);
    body=clip.dropSmall(clip.clean(body,.02),1.5);
    if (!body.length) continue;
    taken=clip.union(taken,body);
    // What a mower cannot reach is poured (a narrow strip the photograph shows planted is planted across).
    const wide=fill==='grass' && thin!=='1'?clip.offset(clip.offset(body,-MOW,{round:true}),MOW+.02,{round:true}):body,narrow=clip.dropSmall(clip.subtract(body,wide),.4);
    for (const [region,finish] of [[clip.intersect(body,wide),fill],[narrow,'concrete']]) for (const p of clip.toPolygons(region)) {
      const outer=clip.fromRing(p.outer);
      out.push({outer,holes:p.holes.map(clip.fromRing),box:extent(outer),fill:finish});
    }
  }
  return {bodies:out,whole:taken,bays:bay};
}
/** Whether a piece of a median run is where a turn bay physically lies: within BAY of an opening the run ends at, or where the median
 *  narrows toward its end (the carriageway's taper into a bay). Elsewhere a wide median is planted unless its middle reads plainly hard. */
export function turnBay(r,piece,gap,typical) {
  const s0=piece[0].s,s1=piece.at(-1).s,a=r.run[0].s,b=r.run.at(-1).s,lo=Math.min(a,b),hi=Math.max(a,b);
  const near=(open,end)=>open && Math.min(Math.abs(s0-end),Math.abs(s1-end))<BAY;
  if (near(r.open[0],a) || near(r.open[1],b)) return true;
  return gap<typical*.75 && Math.min(s0,s1)-lo<BAY+24 || gap<typical*.75 && hi-Math.max(s0,s1)<BAY+24;
}
/** A strip's samples cut where its width moves more than a metre from where the piece began, and every LONG samples (24 m) so planted
 *  stretches and paved turn bays are read apart (each piece at least 3 samples, 6 m). */
const LONG=12;
export function widthPieces(run) {
  const out=[];
  let piece=[run[0]],ref=run[0].gap;
  for (let i=1;i<run.length;i++) {
    const q=run[i];
    if ((Math.abs(q.gap-ref)>1 && piece.length>=3 || piece.length>LONG) && run.length-i>=3) {out.push(piece);piece=[run[i-1],q];ref=q.gap;}
    else piece.push(q);
  }
  out.push(piece);
  return out;
}
const extent=ring=>ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
