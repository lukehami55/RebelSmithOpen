// Painted lines of a planned cross-section, read off its lane list: every line on a boundary between two of its lanes, so paint
// never runs inside a lane nor off the pavement.
const WHITE=[.86,.86,.83],YELLOW=[.87,.62,.11],NARROW=.13;
const quietOf=edge=>edge.cls==='residential' || edge.cls==='living_street' || edge.cls==='unclassified' && !edge.rural;

const ONLY=t=>Boolean(t?.length) && t.every(v=>/left|right|reverse/.test(v)) && !t.some(v=>/through|none/.test(v));
const travelLanes=e=>e.laneSpec?e.laneSpec.filter(l=>l.kind==='lane' && l.dir===(e.oneway<0?-1:1)).length:(e.lanes?.[0] ?? 0)+(e.lanes?.[1] ?? 0);
/**
 * Where a turn bay begins: a short one-way piece that gains the lanes which become the next piece's turn-only lanes (the survey tags
 * turn lanes on the last piece before the junction). {left, right}: how many of its lanes, from each side in travel order, are the bay's.
 */
export function bayStart(edge) {
  if (!(edge.oneway && edge.length<150)) return null;
  const end=edge.oneway>0?'b':'a',start=end==='a'?'b':'a';
  const along=node=>node.edges.filter(q=>q.edge!==edge && q.edge.oneway && q.edge.cls===edge.cls && (q.edge.name || '')===(edge.name || ''));
  const down=along(edge[end]),up=along(edge[start]);
  if (down.length!==1 || up.length!==1) return null;
  const D=down[0].edge,n=travelLanes(edge),nd=travelLanes(D),gain=n-travelLanes(up[0].edge);
  const t=D.oneway<0?D.turns?.backward ?? D.turns?.forward:D.turns?.forward;
  if (gain<1 || t?.length!==nd) return null;
  let left=0,right=0;
  while (left<nd && ONLY(t[left]) && !t[left].some(v=>/right/.test(v))) left++;
  while (right<nd && ONLY(t[nd-1-right]) && !t[nd-1-right].some(v=>/left|reverse/.test(v))) right++;
  const added=Math.max(0,nd-n),side=k=>Math.min(gain,Math.max(0,k-added));
  const out={left:side(left),right:side(right)};
  return out.left || out.right?out:null;
}

/** [{group, off, color, style, shared}] as sections.js layoutOf. */
export function specLines(edge) {
  const spec=edge.laneSpec,out=[],line=(group,off,color,style,shared=style==='solid')=>out.push({group,off,color,style,shared});
  // Lots, drives, alleys and service roads carry no lines; nor where the survey says none are painted.
  if (edge.facts?.unmarked || edge.cls==='service' || edge.cls==='unknown' || edge.cls==='track') return out;
  const lanes=spec.filter(l=>l.kind==='lane');
  // Quiet streets carry no centre line (bike lanes paint their own), unless the survey counts their lanes or says they are marked.
  const told=edge.facts?.lanes>0 || edge.facts?.tags?.lane_markings==='yes';
  if (!edge.oneway && quietOf(edge) && !told && !spec.some(l=>l.kind==='centre')) return out;
  // The survey's turn lanes, per lane of the list: a lane that only turns is kept from the through lanes by a solid line.
  const turnOf=new Map();
  for (const [dir,key] of [[1,'forward'],[-1,'backward']]) {
    const mine=spec.filter(l=>l.kind==='lane' && l.dir===dir),list=edge.turns?.[key];
    if (list?.length===mine.length) (dir>0?mine:mine.toReversed()).forEach((l,k)=>turnOf.set(l,list[k]));
  }
  // A bay that begins on this piece (bayStart): its lanes are turn-only here too, so the line beside them is solid (MUTCD 3B: turn bays).
  const bay=bayStart(edge);
  if (bay) {
    const mine=spec.filter(l=>l.kind==='lane' && l.dir===(edge.oneway<0?-1:1)),order=edge.oneway<0?mine.toReversed():mine;
    order.forEach((l,k)=>{if (!turnOf.has(l) && (k<bay.left || k>=order.length-bay.right)) turnOf.set(l,[k<bay.left?'left':'right']);});
  }
  const only=l=>ONLY(turnOf.get(l));
  for (let i=1;i<spec.length;i++) {
    const a=spec[i-1],b=spec[i],at=a.to;
    if (a.kind==='lane' && b.kind==='lane') {
      if (a.dir===b.dir) line('lane',at,WHITE,only(a)!==only(b)?'solid':'dash',false);
      else if (edge.rural && edge.rank<=5) line('centre',at,YELLOW,'dash');
      else for (const o of [-NARROW,NARROW]) line('middle',at+o,YELLOW,'solid');
    } else if (a.kind==='lane' && b.kind==='centre' || a.kind==='centre' && b.kind==='lane') {
      // Shared turn lane: solid outside, broken inside.
      const into=a.kind==='centre'?1:-1;
      line('middle',at,YELLOW,'solid');line('inner',at-into*.22,YELLOW,'dash');
    } else if (a.kind==='lane' && b.kind==='median' || a.kind==='median' && b.kind==='lane') line('middle',at+(a.kind==='lane'?-.1:.1),YELLOW,'solid');
    else if (a.kind==='lane' || b.kind==='lane') {
      // A travel lane's outer edge beside a shoulder, bike lane, bus lane or parking; the bike and bus lanes paint their own (streetscape/paint.js).
      if (/bike|bus/.test(a.kind+b.kind)) continue;
      const side=a.kind==='lane'?1:-1;
      if (side<0 && edge.oneway && (edge.rank>=5 || edge.link)) line('left',at+.1,YELLOW,'solid');
      else if (b.kind!=='parking' && a.kind!=='parking' || edge.rank>=5) {
        line(side>0?'right':'left',at-side*.1,WHITE,'solid');
        if (/parking/.test(a.kind+b.kind)) out.at(-1).parking=true;   // the parking lane's edge line: the road kit keeps it with the stall marks
      }
    }
  }
  // A one-way carriageway's left edge where nothing lies beyond its first lane (a freeway's left shoulder is in the list).
  if (edge.oneway && lanes.length && spec[0].kind==='lane' && edge.half>2.6 && (edge.rank>=5 || edge.link)) line('left',spec[0].from+.35,YELLOW,'solid');
  if (lanes.length && spec.at(-1).kind==='lane' && (edge.rank>=5 || edge.link) && !edge.curbed) line('right',spec.at(-1).to-.35,WHITE,'solid');
  return out;
}

/** A bike lane's colour as the survey tags it on that side ('cycleway[:side|:both]:surface:colo(u)r' or ':lane:colour'), or null. */
export function bikeColour(tags,side) {
  for (const s of [side>0?'right':'left','both','']) for (const k of ['surface:colour','surface:color','lane:colour']) {
    const v=tags?.[`cycleway${s?':'+s:''}:${k}`];
    if (v) return String(v).toLowerCase();
  }
  return null;
}
/** Whether the survey tags a bus lane red (any colour tag of the way's bus lanes: busway[:side]:colour, colour:lanes, surface:colour:lanes...). */
export const busRed=tags=>Object.entries(tags ?? {}).some(([k,v])=>/colou?r/.test(k) && /bus|lanes/.test(k) && /red/i.test(String(v)));
/** Bike and bus lanes as the street-edge kit's bands (streetscape/paint.js, sections.js): green only where the survey tags it green. */
export function specBands(edge) {
  const spec=edge.laneSpec,half=edge.half,out=[];
  spec.forEach((l,i)=>{
    if (l.kind!=='bike' && l.kind!=='bus') return;
    const side=(l.from+l.to)/2>0?1:-1,outer=side>0?l.to:-l.from,buffer=spec[i-side]?.kind==='buffer'?spec[i-side].to-spec[i-side].from:0;
    const direction=l.dir===0?side:l.dir,ranges=[];
    if (l.kind==='bike' && bikeColour(edge.facts?.tags,side)==='green') ranges.push([0,edge.length]);
    out.push({kind:l.kind,side,direction,width:l.to-l.from,inset:Math.max(0,half-outer),buffer,separator:'',colour:l.kind==='bus'?'red':'green',ranges:l.kind==='bus'?busRed(edge.facts?.tags)?[[0,edge.length]]:[]:ranges,confidence:1,planned:true});
  });
  // The survey's shared lanes (cycleway[:side]=shared_lane): sharrows in the kerbside travel lane (streetscape/paint.js), never guessed.
  for (const [side,k] of [[1,1],[-1,0]]) {
    if (edge.survey?.bikes?.[k]!=='shared_lane' || out.some(b=>b.side===side) || edge.oneway && side<0 && edge.survey?.bikes?.[1]==='shared_lane') continue;
    out.push({kind:'sharrow',side,direction:edge.oneway?1:side,width:1.55,inset:0,buffer:0,separator:'',colour:'green',ranges:[],confidence:1,planned:true});
  }
  return out;
}
