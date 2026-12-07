// Our map's streets as OSM for the street engine: one way per mapped piece, with every lane tag the survey holds (data/road-facts.js),
// nodes shared where pieces meet (the map's connectors), lines clipped to a box. Pure: the same pieces give the same XML.
import {toGeo} from '../../data/geography.js';
import {DIP,smoothDips} from './dips.js';
import {centreQuestion} from '../roads/centre-lane.js';
import {medianOf,surveyedLanes} from '../roads/lane-count.js';
const DIP_REACH=DIP+20;

const DRIVE=/^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|unknown)$/;
const LINKED=/^(motorway|trunk|primary|secondary|tertiary)$/;
// What a street engine never needs to plan: lot aisles and drives are the lot and drive kits'.
export const planned=r=>DRIVE.test(r.cls) && !/^(driveway|parking_aisle|drive-through)$/.test(r.service ?? '') && !r.passage && !r.indoor;

/** Liang-Barsky: the runs of a line inside [w,n,e,s], each point carrying its vertex index (or -1 where cut). */
export function clipRuns(points,[w,n,e,s]) {
  const out=[];
  let run=[];
  const flush=()=>{if (run.length>1) out.push(run);run=[];};
  for (let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az;
    let t0=0,t1=1,keep=true;
    for (const [p,q] of [[-dx,ax-w],[dx,e-ax],[-dz,az-n],[dz,s-az]]) {
      if (p===0) {if (q<0) keep=false;continue;}
      if (p<0) t0=Math.max(t0,q/p);else t1=Math.min(t1,q/p);
    }
    if (!keep || t0>=t1) {flush();continue;}
    if (!run.length) run.push(t0>0?{p:[ax+dx*t0,az+dz*t0],i:-1}:{p:[ax,az],i:i-1});
    run.push(t1<1?{p:[ax+dx*t1,az+dz*t1],i:-1}:{p:[bx,bz],i});
    if (t1<1) flush();
  }
  flush();
  return out;
}

const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// Walks are the street-edge kit's: left out, the engine's junction outlines run kerb to kerb.
const SKIP=/^(highway|oneway|bridge|layer|name|service|junction|area|sidewalk(:.*)?)$/;

/** The tags we give one piece: the survey's lane tags, the map's class, direction and level; the federal inventory's lane count where the survey is silent. */
export function tagsOf(r) {
  const f=r.facts ?? {},raw=f.tags ?? {},t={};
  for (const [k,v] of Object.entries(raw)) if (!SKIP.test(k) && v!=null && v!=='') t[k]=String(v);
  t.highway=r.cls==='unknown'?'road':r.link && LINKED.test(r.cls)?`${r.cls}_link`:r.cls;
  if (r.service) t.service=r.service;
  if (r.oneway) t.oneway=r.oneway<0?'-1':'yes';
  const junction=raw.junction ?? r.streetTags?.junction;
  if (junction==='roundabout' || junction==='circular') t.junction=junction;
  if (r.bridge) t.bridge='yes';
  if (r.level) t.layer=String(r.level);
  if (r.width && !t.width) t.width=r.width.toFixed(1);
  const h=f.hpms;
  if (h?.lanes && !t.lanes && !t['lanes:forward'] && !t['lanes:backward'] && !t['turn:lanes'] && !t['turn:lanes:forward']) {
    if (r.oneway || r.link || h.ft===4) t.lanes=String(Math.max(1,Math.min(6,r.link || h.ft===4?Math.min(3,h.lanes):h.ft===2?h.dirLanes ?? Math.ceil(h.lanes/2):h.lanes)));
    else if (h.ft!==1) {
      // The inventory counts through lanes; a continuous turn lane (TURN_LANES_L 3) lies between them.
      const each=Math.max(1,Math.min(4,Math.floor(h.lanes/2))),turns=h.turnL===3 || !h.turnL && f.wayTurn==='centre';
      t.lanes=String(each*2+(turns?1:0));
      // The engine plans a shared centre lane only when it is told what the lane is for; else it is a third driving lane.
      if (turns) {t['lanes:both_ways']='1';t['turn:lanes:both_ways']='left';}
    }
  }
  // A surveyed count of through lanes only, where the inventory says the middle turns (TURN_LANES_L 3): the shared lane is added.
  if (t.lanes && centreQuestion(r,surveyedLanes(r),medianOf(h,f.divider))==='hpms') {
    t.lanes=String(Number(t.lanes)+1);t['lanes:both_ways']='1';t['turn:lanes:both_ways']='left';
  }
  return t;
}

/**
 * roads: map pieces (data/roads.js, with facts); box: [w,n,e,s] world metres. Returns {xml, ring:[[lon,lat]...], ways:Map(wayId->{road,run})}.
 * Nodes are named by connector where pieces meet, so junctions are shared; the first piece (by id) to name one places it.
 */
export function osmOf(roads,box,origin) {
  const list=roads.filter(r=>planned(r) && r.points.length>1 && r.box[0]<=box[2] && r.box[2]>=box[0] && r.box[1]<=box[3] && r.box[3]>=box[1])
    .sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const nodes=new Map(),order=[],ways=new Map(),lines=[];
  const node=(name,p)=>{
    let id=nodes.get(name);
    if (id===undefined) {id=order.length+1;nodes.set(name,id);order.push(p);}
    return id;
  };
  let wayId=0;
  // Tags once per piece; a one-block dip in the count between equal neighbours is read as theirs (dips.js). Each piece is judged among
  // its own neighbours, however far past the box they run, so every block decides alike for a piece two blocks share.
  const M=DIP_REACH,wide=roads.filter(r=>planned(r) && r.points.length>1 && r.box[0]<=box[2]+M && r.box[2]>=box[0]-M && r.box[1]<=box[3]+M && r.box[3]>=box[1]-M);
  const items=wide.map(road=>({road,tags:tagsOf(road)})),tagged=new Map(items.map(it=>[it.road,it]));
  smoothDips(items);
  for (const r of list) {
    const keys=new Map((r.joints ?? []).map(j=>[j.i,j.key])),last=r.points.length-1;
    clipRuns(r.points,box).forEach((raw,k)=>{
      // Vertices a few millimetres apart (a cut at the box's edge beside a vertex) and slivers under a metre are left out: the engine
      // panics on a way of zero length.
      const run=[];
      for (const q of raw) {
        const prev=run.at(-1),joint=q.i>=0 && keys.has(q.i);
        if (prev && Math.hypot(q.p[0]-prev.p[0],q.p[1]-prev.p[1])<.05) {if (joint && !(prev.i>=0 && keys.has(prev.i))) run[run.length-1]=q;continue;}
        run.push(q);
      }
      let length=0;
      for (let m=1;m<run.length;m++) length+=Math.hypot(run[m].p[0]-run[m-1].p[0],run[m].p[1]-run[m-1].p[1]);
      if (run.length<2 || length<1) return;
      // A vertex is shared only where the map joins pieces; ends without a connector are this piece's own.
      const refs=run.map(({p,i},m)=>node(i>=0 && keys.has(i)?`j:${keys.get(i)}`:i===0 || i===last?`e:${r.id}:${i}`:`v:${r.id}:${k}:${m}`,p));
      const dedup=refs.filter((id,m)=>!m || id!==refs[m-1]);
      if (dedup.length<2) return;
      const {tags,smoothed}=tagged.get(r);
      ways.set(++wayId,{road:r,run:k,smoothed,tags});
      lines.push(`<way id="${wayId}">${dedup.map(id=>`<nd ref="${id}"/>`).join('')}${Object.keys(tags).sort().map(k=>`<tag k="${esc(k)}" v="${esc(tags[k])}"/>`).join('')}</way>`);
    });
  }
  const geo=([x,z])=>toGeo(x,z,origin);
  const head=order.map((p,i)=>{const [lat,lon]=geo(p);return `<node id="${i+1}" lat="${lat.toFixed(8)}" lon="${lon.toFixed(8)}"/>`;});
  const [w,n,e,s]=box,[north,west]=geo([w,n]),[south,east]=geo([e,s]);
  const ring=[[west,south],[east,south],[east,north],[west,north],[west,south]];
  const xml=`<?xml version="1.0" encoding="UTF-8"?><osm version="0.6"><bounds minlat="${south.toFixed(8)}" minlon="${west.toFixed(8)}" maxlat="${north.toFixed(8)}" maxlon="${east.toFixed(8)}"/>${head.join('')}${lines.join('')}</osm>`;
  // Pieces whose tags the dip rule changed: their lane list is looked up by these tags wherever the engine folds them into a junction.
  const changed=new Map(items.filter(it=>it.smoothed).map(it=>[it.road.id,it.tags]));
  return {xml,ring,ways,changed};
}
