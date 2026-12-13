import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt,project} from '../../core/line.js';
import {decide} from '../../world/feature-evidence.js';
import {laneOffsets} from '../roads/offsets.js';
import {planWalks} from './walks.js';

import {sampleBands,clearShoulder} from './read-band.js';
import {asPlanned} from '../streets2/section.js';
import {specBands} from '../streets2/lines.js';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const metres=v=>parseFloat(v)*(/'|ft|feet/i.test(v)?.3048:1);

// Plain one-way tags describe the travel side, except for contraflow.
// A per-lane restriction names lanes from left to right in travel order.
function kerbBus(tags,side,oneway,reverse) {
  const dir=oneway?(reverse?'backward':'forward'):side>0?'forward':'backward';
  const raw=tags['bus:lanes:'+dir] ?? tags['psv:lanes:'+dir] ??
    (oneway || side>0?tags['bus:lanes'] ?? tags['psv:lanes']:null);
  if (!raw) return false;
  const lanes=String(raw).split('|');
  if (oneway && side<0 && lanes.length<2) return false;
  return lanes[oneway && side<0?0:lanes.length-1]==='designated';
}

// A track may be separated by paint, parking, grass, or another path.
// Only place hardware that is explicitly identified and fits in the buffer.
export function bikeDivider(tags,key,buffer) {
  const part=tags['cycleway:'+key+':separation'] ?? tags['cycleway:both:separation'] ??
    tags['cycleway:separation'] ?? tags['separation:'+key];
  if (buffer>=.45 && /^(kerb|curb|raised_kerb|concrete_barrier)$/.test(part)) return 'kerb';
  if (buffer>=.3 && /^(bollards?|flex_posts?|flexible_bollards?|delineators?|posts?)$/.test(part)) return 'bollard';
  return '';
}

/** [from, length] of the part of an edge that every tile holding its street has the photograph of. */
function readable(edge) {
  if (!edge.reading || lengthOf(edge.reading)<239.5) return [0,edge.length];
  let from=Infinity,to=-Infinity;
  for (let s=0;s<=edge.length;s+=5) {
    const p=pointAt(edge.points,s);
    if (project(edge.reading,p.x,p.z).distance<3) {from=Math.min(from,s);to=Math.max(to,s);}
  }
  return to>from?[from,to-from]:[0,0];
}
// A repeat across and along the shoulder excludes trees, painted cars and entire coloured streets.
export function readRoad(tile,edge,tags={},reverse=false) {
  const bands=[],{half}=edge;
  if (!tile.imagery && !Object.keys(tags).length) return bands;
  let span=null;
  for (const side of [-1,1]) {
    const key=side*(reverse?-1:1)>0?'right':'left';
    const bike=tags['cycleway:'+key] ?? tags['cycleway:both'] ??
      (!edge.oneway || side===(/^opposite/.test(tags.cycleway)?-1:1)?tags.cycleway:'');
    const busTag=tags['busway:'+key] ?? tags['busway:both'] ?? (side===(tags.busway==='opposite_lane'?-1:1)?tags.busway:null);
    const mappedBus=/^(lane|opposite_lane|designated)$/.test(busTag) || kerbBus(tags,side,edge.oneway,reverse);
    const mappedBike=/^(lane|opposite_lane|track|opposite_track|shared_lane)$/.test(bike);
    if (edge.roundabout || edge.roundApproach || edge.freeway || edge.link || half<(bike==='shared_lane'?2.1:3.3) || edge.length<8 || !mappedBus && !mappedBike && edge.rank<5) continue;
    const [from,length]=span ??= readable(edge);
    if (length<8) continue;
    const count=Math.max(2,Math.min(64,Math.ceil(length/4))),samples=new Array(count);
    const canBus=!mappedBike && (side>0 || !edge.oneway || mappedBus || edge.busDesignated) && (mappedBus || edge.rank>=5 && half>=6);
    const sample=i=>{
      const s=from+length*(i+.5)/count,p=pointAt(edge.points,s);
      const [stripe,busStripe]=sampleBands(tile.imagery,p,side,half,!mappedBus,canBus);
      return {s,stripe,busStripe};
    };
    // Every qualifying pair contains an even sample. Only read the intervening pixels on candidates.
    for (let i=0;i<count;i+=2) samples[i]=sample(i);
    if (samples.some(p=>p.stripe || p.busStripe)) for (let i=1;i<count;i+=2) samples[i]=sample(i);
    const coherent=(p,q,k)=>p?.[k] && q?.[k] && Math.abs(p[k].centre-q[k].centre)<1.4;
    const repeat=(p,i,k)=>coherent(p,samples[i-1],k) || coherent(p,samples[i+1],k);
    const repeated=k=>samples.filter((p,i)=>repeat(p,i,k)).length;
    const bus=mappedBus || repeated('busStripe')>=(edge.busDesignated?4:Math.max(6,Math.ceil(samples.length*.61)));
    if (!bus && !mappedBike && repeated('stripe')<Math.max(4,Math.ceil(samples.length*.3))) {
      if (!edge.rural && edge.rank>=5 && (edge.measured || edge.width) && edge.lanes && (!edge.oneway || side>0)) {
        const offsets=laneOffsets(edge),outer=side>0 || !edge.oneway?(side>0?offsets.forward:offsets.backward).at(-1):-offsets.forward[0];
        const width=half-outer-offsets.width/2;
        if (width>=1.3 && width<=2.6 && clearShoulder(tile.imagery,edge,side,width,from,length))
          bands.push({kind:'shoulder',side,width,inset:0,buffer:0,ranges:[],symbol:/shoulder/.test(bike ?? ''),confidence:.72});
      }
      continue;
    }
    const kind=bus?'bus':bike==='shared_lane'?'sharrow':'bike';
    const strips=samples.map(p=>bus?p.busStripe:p.stripe).filter(Boolean),middle=key=>strips.map(o=>o[key]).sort((a,b)=>a-b)[strips.length>>1];
    const inset=strips.length>=3?Math.max(0,middle('inset')):.12;
    const measured=bus?null:metres(tags['cycleway:'+key+':width'] ?? tags['cycleway:both:width'] ?? tags['cycleway:width']);
    const width=clamp(measured || (strips.length>=3?middle('width'):kind==='bus'?3:1.55),kind==='bus'?2.6:1,kind==='bus'?3.6:2.4);
    const gap=tags['cycleway:'+key+':buffer'] ?? tags['cycleway:both:buffer'] ?? tags['cycleway:buffer'];
    const buffer=kind==='bike'?clamp(gap==null?(bike?.includes('track')?.5:0):metres(gap) || 0,0,1.6):0;
    const separator=bikeDivider(tags,key,buffer);
    const dir=!bus && (tags['cycleway:'+key+':oneway'] ?? tags['cycleway:both:oneway']);
    const direction=dir==='-1'?(reverse?1:-1):edge.oneway?(String(bus?busTag:bike).includes('opposite')?-1:1):side;
    const ranges=[];
    for (const [i,p] of samples.entries()) if (repeat(p,i,bus?'busStripe':'stripe')) {
      const a=Math.max(0,p.s-length/count/2),b=Math.min(edge.length,p.s+length/count/2),last=ranges.at(-1);
      if (last && a-last[1]<=(bus?6:3.5)) last[1]=b;else ranges.push([a,b]);
    }
    // Painted along most of what is read of a longer street: painted along it.
    if (length<edge.length-8 && ranges.reduce((n,[a,b])=>n+b-a,0)>length*.6) ranges.splice(0,ranges.length,[0,edge.length]);
    bands.push({kind,side,direction,width,inset,buffer,separator,colour:kind==='bus'?'red':'green',ranges,confidence:mappedBus || mappedBike?1:repeated(bus?'busStripe':'stripe')/samples.length});
  }
  return bands;
}

// Reserve the observed curbside space before traffic lanes and junction links are built.
export function fitStreetLanes(tile,network) {
  // A cycleway drawn inside the kerbs is this street's bike lane (streetscape/walks.js): one plan, never a lane and a path at once.
  const inside=planWalks(tile,network).bands;
  for (const e of network.edges) {
    if (e.bridge || e.indoor || !overlaps(e.box,tile.bounds,55)) continue;
    // Planned from the survey's tags (gen/streets2): bike and bus lanes are in its lane list; the photograph adds none.
    if (asPlanned(e)) {
      const bands=specBands(e);
      for (const b of bands) if (b.kind==='bike' && b.buffer) {
        const key=b.side*(e.streetReverse?-1:1)>0?'right':'left';
        b.separator=bikeDivider(e.streetTags ?? e.facts?.tags ?? {},key,b.buffer);
      }
      if (bands.length) e.streetBands=bands;
      continue;
    }
    const bands=readRoad(tile,e,e.streetTags,e.streetReverse);
    const room=[0,0];
    for (const b of inside) if (b.edge===e && !bands.some(o=>o.side===b.side && o.kind==='bike')) {
      bands.push({kind:'bike',side:b.side,direction:e.oneway?1:b.side,width:b.width,inset:Math.max(0,-b.o-b.width/2),buffer:0,separator:'',colour:'green',ranges:[],confidence:.9});
    }
    if (bands.length) e.streetBands=bands;
    // One kerb, one use: where a bike or bus lane runs at the kerb no cars stand there (streets/kerbs.js planned them first).
    if (e.kerb) for (const b of bands) if (b.kind==='bike' || b.kind==='bus') e.kerb[b.side>0?'right':'left']=null;
    if (bands.length) decide(tile,'bands',e.id,bands.map(b=>`${b.kind} ${b.side} ${b.width.toFixed(2)} ${b.inset.toFixed(2)} ${b.ranges.flat().map(v=>v.toFixed(0)).join()}`).join(';'));
    for (const b of bands) if (b.kind==='bike' || b.kind==='bus') {
      const side=b.side>0?1:0;
      room[side]=Math.max(room[side],b.width+b.buffer+b.inset+.12);
    }
    if (!room.some(Boolean)) continue;
    if (e.oneway) {
      const available=2*e.half-room[0]-room[1];
      if (available<2.4) continue;
      e.lanes=[Math.min(e.lanes[0],Math.max(1,Math.floor(available/2.85))),0];
      e.travelShift=(room[0]-room[1])/2;
      e.laneWidth=Math.min(e.laneWidth,(available-.3)/e.lanes[0]-.15);
    } else {
      if (e.centre && e.half-Math.max(...room)-e.centre/2<2.7) e.centre=0;
      const available=[room[1],room[0]].map(r=>Math.max(2.4,e.half-r-e.centre/2-.15));
      e.lanes=e.lanes.map((n,i)=>Math.min(n,Math.max(1,Math.floor(available[i]/2.8))));
      e.laneWidth=Math.min(e.laneWidth,...available.map((w,i)=>w/e.lanes[i]-.3));
    }
  }
}
