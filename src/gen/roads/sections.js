// One street through all the pieces it is mapped in. Where two pieces continue one another their lines agree at the joint
// (same direction, same offsets: halfway between the two) and each piece carries its half of the change; broken lines keep one rhythm along the whole
// mapped segment. A piece asks only its own two neighbours, so every tile paints and drives the same street.
import {lengthOf,pointAt,project,samples,slice} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {heading,isMinor,partingAt} from './network.js';
import {laneOffsets} from './offsets.js';
import {designSpeed,sidesAt,taperLength} from './gores.js';
import {corridor} from '../ground/clip.js';
import {asPlanned} from '../streets2/section.js';
import {specLines} from '../streets2/lines.js';
import {bayOf} from './sides.js';
import {shoulderOnly,turnGuide} from './turn-paint.js';
import {turnOffset} from './slip-turn.js';
import {CHIPS,isOverlaid,roadFinish} from './surface.js';
import {hashString} from '../../core/rng.js';
export {sidesAt};

const WHITE=[.86,.86,.83],YELLOW=[.87,.62,.11],ON=3.05,PERIOD=12.2,NARROW=.13;
const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};

/**
 * Lines of a cross-section: [{group, off, color, style:'solid'|'dash', shared}] in metres right of the middle. One rule set for every
 * piece (streets2/lines.js specLines with roads/marking-rules.js): a planned piece reads its lane list, an old kit's piece the list
 * of its lanes as they lie (partsOf), so a street keeps its lines whichever planner drew each piece.
 */
export function layoutOf(edge) {
  if (edge.facts?.unmarked) return [];
  const lines=asPlanned(edge)?specLines(edge):specLines(edge,partsOf(edge,edge.half,edge.half));
  if (edge.splitBay!=null) for (const q of lines) if (q.bay) {q.dir=q.bay;q.side=-1;}
  const lanes=laneOffsets(edge);
  for (const [dir,key] of [[1,'forward'],[-1,'backward']]) {
    const list=lanes[key],turns=edge.turns?.[key];
    for (let i=1;i<list.length;i++) {
      const off=dir*(list[i-1]+list[i])/2;
      const q=lines.find(l=>l.group==='lane' && Math.abs(l.off-off)<.15);
      if (!q) continue;
      q.dir=dir;q.index=i;
      if (q.style!=='solid' || turns?.length!==list.length) continue;
      const only=(l,re)=>l?.length && l.every(v=>re.test(v));
      if (only(turns[i-1],/left|reverse/)) q.side=-1;
      else if (only(turns[i],/right/)) q.side=1;
    }
  }
  return lines;
}
// A low-rank side street does not terminate the two halves of a major road.
// Exclude four-way crossings, splits, ambiguous forks and signal approaches
// (the latter are still trimmed by the control plan when drawing).
export function sideLeg(edge,end) {
  if (edge.rank<5 || edge.link || edge.roundabout || edge.freeway) return null;
  const list=edge[end].edges.filter(q=>!isMinor(q.edge));
  if (list.length!==3) return null;
  const other=list.find(q=>q.edge!==edge && q.edge.cls===edge.cls && q.edge.name===edge.name &&
    !q.edge.link && q.edge.oneway===edge.oneway && (!edge.oneway || q.out===(end==='b')));
  const side=list.find(q=>q!==other && q.edge!==edge);
  if (!other || side.edge.rank>=edge.rank || side.edge.link || side.edge.rank>5) return null;
  const u=heading(edge,end),v=heading(other.edge,other.out?'a':'b');
  return u[0]*v[0]+u[1]*v[1]<-.95?other:null;
}
/** The piece that carries an edge on through one of its ends: {edge,out} or null. */
export function continues(edge,end) {
  const node=edge[end];
  const streets=node.edges.filter(q=>!isMinor(q.edge));
  // A junction carries no street on; a split or merge of one-way roads does, like a gore.
  const ins=streets.filter(q=>!q.out).length,split=streets.every(q=>q.edge.oneway) && (ins===1 || ins===streets.length-1);
  if (isMinor(edge) || streets.length<2) return null;
  if (streets.length>2 && !node.gore && !split) return sideLeg(edge,end);
  const me=heading(edge,end);
  let best=null;
  for (const q of streets) {
    if (q.edge===edge || q.edge.oneway!==edge.oneway) continue;
    // Of three at a gore the through road continues; the branch begins there.
    if (edge.oneway && q.out===(end==='a')) continue;
    if (node.gore && (q.edge.link!==edge.link || q.edge.rank!==edge.rank)) continue;
    const h=heading(q.edge,q.out?'a':'b'),dot=me[0]*h[0]+me[1]*h[1];
    if (dot<-.82 && (!best || dot<best.dot)) best={edge:q.edge,out:q.out,dot};
  }
  return best;
}

const held=new WeakMap();
/** {a,b}: how an edge begins and ends: {tangent:[dx,dz] along the edge, match: partner offsets per line of layoutOf (null: none), lanes, reach} */
export function joins(edge) {
  let out=held.get(edge);
  if (out) return out;
  out={a:null,b:null};
  held.set(edge,out);
  for (const end of ['a','b']) {
    const on=continues(edge,end);
    if (!on || continues(on.edge,on.out?'a':'b')?.edge!==edge) continue;
    const me=heading(edge,end),h=heading(on.edge,on.out?'a':'b'),sign=end==='a'?1:-1;
    const t=[sign*(me[0]-h[0]),sign*(me[1]-h[1])],l=Math.hypot(...t) || 1;
    const join={tangent:[t[0]/l,t[1]/l],reach:0,match:null,lanes:null,edge:on.edge};
    out[end]=join;
    // Does the partner run the same way as I do? Offsets are read from each piece's own line, which a run may have moved (runs.js).
    const same=on.out===(end==='b'),lean=(same?on.edge.shift ?? 0:-(on.edge.shift ?? 0))-(edge.shift ?? 0);
    const mine=layoutOf(edge),theirs=layoutOf(on.edge).map(q=>({...q,dir:same?q.dir:-q.dir,off:(same?q.off:-q.off)+lean,group:same || !/left|right/.test(q.group)?q.group:q.group==='left'?'right':'left'}));
    if (edge[end].exchange) {
      // The through separators keep their offsets. Only the median
      // boundary moves with the taper, using the regular edge inset.
      join.match=mine.map(q=>q.off);
      join.lanes=laneOffsets(edge);
      join.fixed=0;
      // The old outer-lane divider becomes the new through edge.
      if (end==='a') {
        const i=mine.findIndex(q=>q.group==='right'),line=theirs.find(q=>q.side===1);
        if (i>=0 && line) {join.match[i]=line.off;join.fixed=8;}
      }
      continue;
    }
    join.match=mine.map(()=>null);
    let most=0;
    const family=q=>q.group==='lane' && q.dir?'lane'+q.dir:q.group;
    for (const group of new Set(mine.map(family))) {
      const I=mine.map((q,i)=>i).filter(i=>family(mine[i])===group).sort((p,q)=>mine[p].off-mine[q].off),J=theirs.filter(q=>family(q)===group).sort((p,q)=>p.off-q.off);
      // A turn lane that begins (or ends) at the joint (MUTCD 3B.20: a lane added for turns): the solid line beside it is the line the other
      // piece lacks, and the rest meet one to one and in order, whatever the two pieces' widths (int3 audit: Camelback eastbound west
      // of Central lost its kerb-side guide to a nearest-offset match).
      const turn=list=>list.filter(q=>q.group==='lane' && q.style==='solid');
      const [ti,tj]=[turn(I.map(i=>mine[i])),turn(J)];
      if (I.length===J.length) I.forEach((i,k)=>{join.match[i]=J[k].off;});
      else if (group.startsWith('lane') && I.length===J.length+1 && ti.length===1 && !tj.length) {I.filter(i=>mine[i]!==ti[0]).forEach((i,k)=>{join.match[i]=J[k].off;});join.turn=mine.indexOf(ti[0]);}
      else if (group.startsWith('lane') && J.length===I.length+1 && tj.length===1 && !ti.length) {const K=J.filter(q=>q!==tj[0]);I.forEach((i,k)=>{join.match[i]=K[k].off;});}
      else {
        const at=align(I.map(i=>mine[i].off),J.map(q=>q.off),2.2);
        I.forEach((i,k)=>{if (at[k]>=0) join.match[i]=J[at[k]].off;});
      }
    }
    // One transition for pavement and lines (transition test track): where the pavement tapers (gores.js planTapers puts the whole
    // taper on the narrower piece, over the speed's merging or shifting length), the lines take the same stretch and the same easing:
    // the narrower piece's lines run all the way to the wider piece's, which keep their places. Elsewhere, halfway, each its share.
    const taper=t=>t?.shoulder?null:t;
    const tHere=taper(edge[end==='a'?'taperA':'taperB']),tThere=taper(on.edge[on.out?'taperA':'taperB']);
    join.taper=tHere?'thin':tThere?'wide':null;
    // A very short feeder between a divided split and a pocket cannot
    // carry a lane-width shift. Open the pocket inside the wide pavement
    // instead, using its dotted entry. The served through block stays put.
    const wide=tHere?on.edge:edge,thin=tHere?edge:on.edge;
    const pocket=(tHere?theirs:mine).find(q=>q.side===-1);
    const inside=pocket && (tHere || tThere) && !wide.oneway && !thin.oneway &&
      (thin.a.split || thin.b.split) && thin.length<24 && wide.length>=32 &&
      wide.lanes[0]+wide.lanes[1]===thin.lanes[0]+thin.lanes[1]+1;
    // Halfway, but never off this piece's own pavement.
    const keep=(o,room)=>Math.max(-Math.max(0,edge.half-room),Math.min(Math.max(0,edge.half-room),o));
    if (inside) {
      join.pocket=true;
      if (tHere) {
        mine.forEach((q,i)=>{if (join.match[i]!==null) join.match[i]=q.off;});
        join.fixed=0;
      } else {
        join.fixed=Math.min(edge.length*.94,Math.max(30,10*laneOffsets(edge).width));
        join.opens=true;
      }
    } else if (join.taper==='thin') join.fixed=tHere.reach;
    else if (join.taper==='wide') {mine.forEach((q,i)=>{if (join.match[i]!==null) join.match[i]=q.off;});join.fixed=0;}
    else mine.forEach((q,i)=>{if (join.match[i]!==null) join.match[i]=keep((join.match[i]+q.off)/2,.3);});
    mine.forEach((q,i)=>{if (join.match[i]!==null) most=Math.max(most,Math.abs(join.match[i]-q.off));});
    const own=laneOffsets(edge),their=laneOffsets(on.edge),[tf,tb]=(same?[their.forward,their.backward]:[their.backward,their.forward]).map((l,k)=>l.map(o=>o+(k?-lean:lean)));
    // Lanes meet one to one and in order; a lane the other piece lacks moves with its nearest paired neighbour, a lane apart (its stop line staggers, lanes never squeeze).
    // Lanes stay on this piece's pavement as it stands at the joint (a taper widens it toward a wider neighbour).
    const [L,R]=sidesAt(edge,end==='a'?0:edge.length),room=own.width/2+.25,onF=o=>Math.max(room-L,Math.min(R-room,o)),onB=o=>Math.max(room-R,Math.min(L-room,o));
    const pair=(p,q,on)=>{
      const at=alignBlock(p,q),mid=p.map((o,i)=>at[i]<0?null:(q[at[i]]+o)/2),out=p.map((o,i)=>{
        if (at[i]<0) return null;
        const n=q[at[i]],m=mid[i];
        if (inside) return tHere?o:n;
        if (join.taper==='thin') return n;
        if (join.taper==='wide') return o;
        if (!(Math.sign(n)===Math.sign(o) && Math.abs(n)>Math.abs(o))) return m;
        // Held on the pavement only while it stays a lane from its neighbours.
        const held=Math.sign(o)*Math.max(Math.abs(o),Math.abs(on(m)));
        return [mid[i-1],mid[i+1]].every(v=>v==null || Math.abs(v-held)>=own.width*.95)?held:m;
      });
      return p.map((o,i)=>{
        if (out[i]!==null) return out[i];
        for (let d=1;d<p.length;d++) for (const k of [i-d,i+d]) if (out[k]!=null) return o+out[k]-p[k];
        return o;
      });
    };
    join.lanes={forward:pair(own.forward,tf,onF),backward:pair(own.backward,tb,onB)};
    for (const [p,q] of [[own.forward,join.lanes.forward],[own.backward,join.lanes.backward]]) p.forEach((o,i)=>{most=Math.max(most,Math.abs(o-q[i]));});
    join.most=most;
  }
  // Where both ends change, each takes its share of a short piece.
  const want=j=>j?.fixed!=null?0:j && j.most>.02?12+j.most*26:0,a=want(out.a),b=want(out.b);
  const free=Math.max(0,edge.length-(out.a?.fixed ?? 0)-(out.b?.fixed ?? 0)),k=Math.min(1,free*.96/(a+b || 1));
  if (out.a) out.a.reach=out.a.fixed ?? a*k;
  if (out.b) out.b.reach=out.b.fixed ?? b*k;
  return out;
}
/** Monotone one-to-one pairing of two sorted offset lists: index into q for each of p, -1 alone. Pairs nearer than `limit`; ties go to the inner pairs, so both pieces find the same. */
export function align(p,q,limit) {
  const n=p.length,m=q.length,C=Array.from({length:n+1},()=>new Array(m+1).fill(Infinity)),B=Array.from({length:n+1},()=>new Array(m+1).fill(0)),alone=limit/2;
  C[0][0]=0;
  for (let i=0;i<=n;i++) for (let j=0;j<=m;j++) {
    const c=C[i][j];
    if (c===Infinity) continue;
    if (i<n && c+alone<C[i+1][j]-1e-9) {C[i+1][j]=c+alone;B[i+1][j]=1;}
    if (j<m && c+alone<C[i][j+1]-1e-9) {C[i][j+1]=c+alone;B[i][j+1]=2;}
    const d=i<n && j<m?Math.abs(p[i]-q[j]):Infinity;
    if (d<limit && c+d+1e-6*(i+j)<C[i+1][j+1]-1e-9) {C[i+1][j+1]=c+d+1e-6*(i+j);B[i+1][j+1]=3;}
  }
  const out=new Array(n).fill(-1);
  for (let i=n,j=m;i || j;) {
    const b=B[i][j];
    if (b===3) out[--i]=--j;else if (b===1) i--;else j--;
  }
  return out;
}

/** Lanes of two pieces pair as one block: lanes come and go at a side, never between two that carry on. Same pairs from either side. */
export function alignBlock(p,q) {
  const [long,short]=p.length>=q.length?[p,q]:[q,p];
  let best=0,cost=Infinity;
  for (let k=0;k<=long.length-short.length;k++) {
    let c=0;
    for (let t=0;t<short.length;t++) c+=Math.abs(long[k+t]-short[t]);
    if (c<cost-1e-6) {cost=c;best=k;}
  }
  return p.map((_,i)=>p===long?i-best>=0 && i-best<short.length?i-best:-1:i+best);
}

const blend=(own,a,b,j,s,length)=>{
  let o=own;
  if (a!==null && j.a?.reach) o+=(a-own)*(1-ease(s/j.a.reach));
  if (b!==null && j.b?.reach) o+=(b-own)*(1-ease((length-s)/j.b.reach));
  return o;
};

/** A lane's line where its piece changes toward its neighbours. points: a trimmed stretch that begins `from` along the edge, in the lane's direction. */
export function easedLane(edge,points,offset,dir,index,from,plain,flare=null) {
  if (edge.turnFit?.parallel!=null && dir==='f') return samples(points,1).map(p=>{
    const o=turnOffset(edge,from+p.s,offset);
    return [p.x-p.dz*o,p.z+p.dx*o];
  });
  if (edge.pocket && edge.a.gore && dir==='f') {
    const pocket=edge.pocket;
    return samples(points,1).map(p=>{
      const o=offset+(pocket.offset-offset)*(1-ease((from+p.s)/pocket.reach));
      return [p.x-p.dz*o,p.z+p.dx*o];
    });
  }
  const j=joins(edge),list=dir==='f'?'forward':'backward',a=j.a?.lanes?.[list][index] ?? null,b=j.b?.lanes?.[list][index] ?? null;
  if (!(j.a?.reach && a!==null) && !(j.b?.reach && b!==null)) return plain(points,offset);
  return samples(points,2).map(p=>{
    const s=dir==='f'?from+p.s:edge.length-from-p.s,o=blend(offset,a,b,j,s,edge.length)+(flare?Math.sign(offset)*flare(edge,s):0);
    return [p.x-p.dz*o,p.z+p.dx*o];
  });
}

/** Stretches [s0,s1] of an edge that a broken line paints: one rhythm along the mapped segment. */
export function dashRuns(edge,s0,s1) {
  const p=edge.phase ?? {at:0,dir:1,scale:1,total:edge.length},count=Math.round(p.total/PERIOD);
  if (count<1) return p.total>4 && s1-s0>=ON?[[(s0+s1-ON)/2,(s0+s1+ON)/2]]:[];
  const step=p.total/count,out=[],u=s=>p.at+p.dir*s*p.scale,lo=Math.min(u(s0),u(s1)),hi=Math.max(u(s0),u(s1));
  for (let k=Math.max(0,Math.floor(lo/step-.5)-1);k<=Math.min(count-1,Math.ceil(hi/step)+1);k++) {
    const a=((k+.5)*step-ON/2-p.at)*p.dir/p.scale,b=((k+.5)*step+ON/2-p.at)*p.dir/p.scale,q=[Math.max(s0,Math.min(a,b)),Math.min(s1,Math.max(a,b))];
    if (q[1]-q[0]>.25) out.push(q);
  }
  return out.sort((a,b)=>a[0]-b[0]);
}

// World-fixed value noise, so a lane's wear agrees whichever tile lays it.
const wHash=(i,j)=>{let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
function wNoise(x,z) {
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (wHash(i,j)*(1-a)+wHash(i+1,j)*a)*(1-b)+(wHash(i,j+1)*(1-a)+wHash(i+1,j+1)*a)*b;
}
/** What a stretch of the sheet is (bits of its blue byte): a joint runs along its right-hand side; what it is made of (`make`: plain asphalt,
 *  slabs of concrete, asphalt over slabs, chips); a shoulder, where nobody drives; from `lane` up its number across the road (two bits), so
 *  that lanes side by side do not wear alike; and from `state` up how cracked it is (pavement.js STATE). Slabs have no state: with one the
 *  same number means asphalt cut open and patched many times over. */
export const SHEET={joint:1,make:6,slab:2,overlaid:4,chips:6,shoulder:8,lane:16,state:64},STEP=4,ROOM=16;
/** Metres along the mapped way at `s` of an edge, as the sheet counts them. */
const alongWay=(edge,s)=>{
  // No two streets are cracked alike: each has its own stretch of the pattern.
  const phase=edge.phase ?? {at:0,dir:1,scale:1};
  return (hashString(String(edge.osm ?? edge.id ?? ''))>>>0)%997*4+phase.at+phase.dir*s*phase.scale;
};
/** Does the count of metres begin anew where the street runs on into the next piece ({edge,out}, runsOn)? */
const anew=(edge,s,next)=>Boolean(next?.edge) && Math.abs(alongWay(edge,s)-alongWay(next.edge,next.out?0:next.edge.length))>.3;
/**
 * The lane sheet: one ribbon over every lane between adjacent lines, which darkens the pavement the way years of use do
 * (render/lane-sheet.js draws it: the oil strip, the joints between lanes, sealed cracks, patches, the cuts of a concrete road).
 * uv: metres right of the middle of the traffic; metres along the mapped street, so neighbouring lanes, pieces and tiles share one crack.
 * colour: how much traffic (red), the pavement's age (green, filled in by gen/ground/index.js; none where the metres begin anew, so that no
 * crack is cut off there: they pale out on the way to it), what it is (blue: SHEET), and how far its
 * right-hand side lies from the middle of the traffic (alpha, in sixteenths of its range).
 */
function laneSheet(wear,edge,lines,j,s0,s1,on) {
  if (s1-s0<(on.a && on.b?1:8)) return;
  const finish=roadFinish(edge);
  if (finish && finish!==3 && finish!==CHIPS || /^(unpaved|gravel|ground|dirt|sand|compacted|fine_gravel)$/.test(edge.surface)) return;
  const offs=lines.map((q,i)=>{const a=j.a?.match?.[i] ?? null,b=j.b?.match?.[i] ?? null;return s=>blend(q.off,a,b,j,s,edge.length);});
  const mid=(s0+s1)/2;
  // A lane bounded by the kerb, not a line: the pavement's edge (less its gutter) bounds it. An unmarked two-way street: its middle.
  const gutter=edge.curbed?.5:.3,rims=[s=>-sidesAt(edge,s)[0]+gutter,s=>sidesAt(edge,s)[1]-gutter];
  for (const o of [...rims,...(!edge.oneway && !lines.length?[()=>0]:[])]) if (!offs.some(f=>Math.abs(f(mid)-o(mid))<1.1)) offs.push(o);
  const order=offs.map((f,i)=>[f(mid),i]).sort((p,q)=>p[0]-q[0]);
  if (edge.turnFit) {
    const {width,forward}=laneOffsets(edge);
    offs.splice(0,offs.length,...[-.5,.5].map(side=>s=>turnOffset(edge,s,forward[0])+side*width));
    order.splice(0,order.length,[0,0],[width,1]);
  }
  // HPMS counts both directions. Scale wear by approximate traffic per lane
  // and keep a class-based estimate where the survey has no counts.
  const lanes=Math.max(1,(edge.lanes?.[0] ?? 1)+(edge.lanes?.[1] ?? 0))*(edge.oneway?2:1);
  const busy=edge.aadt>0?Math.min(1,.24+.68*Math.sqrt(edge.aadt/(lanes*5500))):Math.min(1,.12+.12*(edge.rank ?? 4));
  // Between two yellow lines is a median, which has no lane's wear, or a shared turn lane: the same mat with the same cracks, but few drive on it.
  const yellow=i=>i<lines.length && lines[i].color[2]<.4;
  const newA=anew(edge,0,on.a),newB=anew(edge,edge.length,on.b);
  let list,first=true;
  for (let k=1;k<order.length;k++) {
    const A=offs[order[k-1][1]],B=offs[order[k][1]],gap=order[k][0]-order[k-1][0],shared=yellow(order[k-1][1]) && yellow(order[k][1]);
    if (gap<.9 || gap>11 || shared && !edge.centre) continue;
    // The wide shoulder beyond a merge is not a second travelled lane.
    const shoulder=gap<2.7 || edge.oneway && !edge.link && edge.lanes[0]===1 && shoulderOnly(edge) && A(mid)>laneOffsets(edge).forward[0];
    list??=samples(slice(edge.points,s0,s1),STEP);
    if (list.length<2) continue;
    // On a controlled approach, the incoming tracks persist nearly to
    // the bar. Keep the ordinary fade on the departing side and at gaps.
    const forward=edge.oneway || (A(mid)+B(mid))*.5>(edge.axis ?? 0);
    const stop=forward?wear.brakeB:wear.brakeA;
    // On a wide street without lane lines people drive beside its middle and park along the rest.
    const inner=!edge.oneway && gap>5.2?(forward?s=>A(s)+2:s=>B(s)-2):s=>(A(s)+B(s))/2;
    // Lanes are numbered from the street's middle: where a bay for turning opens at one side, the others stay who they were, tone and all.
    const lane=Math.floor((gap*.5+order[k-1][0]-(edge.axis ?? 0))/3.4)&3,rim=first && !shoulder;first=false;
    const what=(k<order.length-1?SHEET.joint:0)|(finish===3?SHEET.slab:finish===CHIPS?SHEET.chips:isOverlaid(edge)?SHEET.overlaid:edge.patched?SHEET.slab:0)|(shoulder?SHEET.shoulder:0)|lane*SHEET.lane|(finish===3?0:edge.cracked ?? 0)*SHEET.state;
    const put=list.map(v=>{
      const s=s0+v.s,a=A(s),b=B(s),c=inner(s),x=v.x-v.dz*c,z=v.z+v.dx*c;
      const braking=stop==null?0:Math.max(0,1-Math.abs((forward?edge.length-s:s)-stop)/24);
      const ends=Math.min(1,on.a?1:(s-s0)/(forward?10:10-7*braking),on.b?1:(s1-s)/(forward?10-7*braking:10)),n=wNoise(x*.06,z*.06)*.65+wNoise(x*.21+17,z*.21+5)*.35;
      // Two pieces that run on into each other end along one line across the street.
      const [dx,dz]=on.a && s<.02 && j.a?j.a.tangent:on.b && s>edge.length-.02 && j.b?j.b.tangent:[v.dx,v.dz];
      // And square with the place they meet: a line drawn beside it ends a finger short, and the two ends left a pale hair across the street.
      const node=on.a && s<.02?edge.a:on.b && s>edge.length-.02?edge.b:null,off=node?(node.x-v.x)*dx+(node.z-v.z)*dz:0,to=Math.abs(off)<.1?off:0;
      return {x:v.x+dx*to,z:v.z+dz*to,dx,dz,a,b,c,k:shoulder?0:Math.max(0,ends)*Math.min(1,busy*(.85+.35*braking))*(shared?.3:1)*(.4+.6*n),at:alongWay(edge,s),cut:newA && s<.02 || newB && s>edge.length-.02};
    });
    const row=w=>w.id ??= [w.a,w.c,w.b].map((o,i)=>{
      wear.uv.push(o-w.c,w.at);
      return wear.vertex(w.x-w.dz*o,w.z+w.dx*o,[rim && !i?0:w.k,w.cut?1/255:edge.bridge?edge.deckAge ?? .47:0,what/255,Math.min(1,(w.b-w.c)/ROOM)]);
    });
    for (let i=1;i<put.length;i++) {
      const u=put[i-1],v=put[i],mx=(u.x-u.dz*u.c+v.x-v.dz*v.c)/2,mz=(u.z+u.dx*u.c+v.z+v.dx*v.c)/2;
      if (!wear.inside(mx,mz)) continue;
      const p=row(u),r=row(v);
      for (let q=0;q<2;q++) wear.index.push(p[q],p[q+1],r[q],p[q+1],r[q+1],r[q]);
    }
  }
}

/** Lays an edge's lane sheet between two distances. on: {a,b} true where the street runs on through that end and its wear with it: no fade there. */
export function layWear(paint,edge,s0,s1,on={}) {
  if (paint.wear && (!edge.bridge || paint.wear.over) && !edge.tunnel) laneSheet(paint.wear,edge,layoutOf(edge),joins(edge),s0,Math.min(s1,edge.length),on);
}
/**
 * The piece on which traffic drives straight on past an end where nobody has to stop: {edge,out} or null. A side street or a drive that comes in
 * there changes nothing of the pavement: its wear, its cracks and its joints go through. Both pieces give the same answer.
 * free(edge,end): nothing stops traffic there.
 */
export function runsOn(edge,end,free) {
  const past=(e,at)=>{
    const legs=e[at].edges.filter(q=>q.edge!==e && !isMinor(q.edge) && !q.edge.link && q.edge.oneway===e.oneway && (!e.oneway || q.out===(at==='b')));
    const u=heading(e,at),bend=q=>{const v=heading(q.edge,q.out?'a':'b');return u[0]*v[0]+u[1]*v[1];};
    const only=e[at].edges.filter(q=>!isMinor(q.edge)).length===2;
    const list=legs.filter(q=>only?bend(q)<-.8:q.edge.name===e.name && q.edge.cls===e.cls && bend(q)<-.95);
    return list.length===1?list[0]:null;
  };
  // A stub too short for a sheet of its own carries one only if that goes through at its far end too.
  const carries=(e,at)=>!isMinor(e) && !e.link && !e.turnFit && !e.roundabout && !e.tunnel && !e[at==='a'?'flareA':'flareB'] && free(e,at) && (e.length>30 || free(e,at==='a'?'b':'a'));
  if (!carries(edge,end)) return null;
  const on=past(edge,end),back=on?.out?'a':'b';
  return on && on.edge!==edge && past(on.edge,back)?.edge===edge && carries(on.edge,back)?on:null;
}

/**
 * Where traffic enters a one-way left-turn bay on its piece (sides.js bayOf; `dir` 1 forward): [s0,s1] along the edge, over the bay
 * taper from the end it is entered at (the map splits the way where the bay begins). AASHTO 9.7.2: a bay's taper about 8:1 at 30 mph
 * to 15:1 at 50 mph and more, of the bay's width; never more than a third of the piece.
 */
export function bayEntry(edge,dir,length=edge.length) {
  const mph=designSpeed(edge)*2.23694,ratio=8+7*Math.max(0,Math.min(1,(mph-30)/20)),w=edge.centre || 3.3;
  const L=Math.min(length/3,ratio*w);
  return dir>0?[0,L]:[length-L,length];
}
// A flush median borrows the opposing yellow line after the taper.
const flushEntry=(a,b)=>a?.oneway && a.taperB && b?.medianOwnsYellow && b.lanes[0]===a.lanes[0]+1 &&
  b.turns?.forward?.[0]?.includes('left');

// Measure a queue in travel order, across survey splits. A driveway, slip
// or intermediate change on the opposite side does not restart the dots.
export function bayRun(edge,dir,side) {
  const step=(e,d,up)=>{
    const end=(d>0)===up?'a':'b',next=continues(e,end);
    if (!next || next.edge.name!==edge.name || next.edge.link || next.edge.bridge!==edge.bridge) return null;
    const sign=next.out===up?-1:1;
    const match=layoutOf(next.edge).find(q=>q.dir===sign && q.side===side);
    return match?{e:next.edge,d:sign}:null;
  };
  const seen=new Set([edge]),parts=[edge];
  let before=0,after=0,last=edge,sign=dir,first=edge;
  for (const up of [true,false]) {
    let e=edge,d=dir;
    for (let i=0;i<12;i++) {
      const next=step(e,d,up);
      if (!next || seen.has(next.e) || before+edge.length+after+next.e.length>240) break;
      ({e,d}=next);seen.add(e);
      if (up) {before+=e.length;first=e;parts.unshift(e);}
      else {after+=e.length;last=e;sign=d;parts.push(e);}
    }
  }
  // The widening is already on the incoming carriageway. Count that
  // distance once, so the dots and the first arrow share one entry.
  const length=before+edge.length+after;
  const incoming=side<0 && first.medianOwnsYellow && first.oneway && joins(first).a?.edge;
  const lead=first.splitBay?.lead ?? (flushEntry(incoming,first)?incoming.taperB.reach:0);
  let entry=Math.max(0,bayEntry(edge,1,length+lead)[1]-lead);
  if (side<0 && first.leftHeads)
    entry=Math.min(entry,Math.max(0,length-first.leftHeads.at(-1)-6));
  return {before,after,length,last,end:sign>0?'b':'a',entry,parts};
}

// Read a surveyed left bay in the direction of travel, across all its
// pieces. A short bright transverse head on the median side must repeat
// at least three times at a consistent pitch. Cars and stop bars alone
// give no rhythm. Retain this evidence only on a fully widened approach.
export function readBayHeads(edges,imagery,box) {
  if (!imagery?.color) return;
  const done=new Set(),rgb=[];
  for (const e of edges) {
    if (done.has(e) || !e.oneway || e.link || e.freeway || e.bridge || e.turns?.inferred ||
        e.turns?.forward?.[0]?.join()!=='left' || box && !overlaps(e.box,box,15)) continue;
    const run=bayRun(e,1,-1),first=run.parts[0];
    if (run.length<55 || run.length>200 || !first.a.edges.some(q=>!q.out && q.edge.taperB &&
        q.edge.lanes[0]<first.lanes[0]) || !run.parts.every(p=>p.oneway && !p.turns?.inferred)) continue;
    const peaks=[];
    let after=0;
    for (const p of run.parts.toReversed()) {
      done.add(p);
      const off=laneOffsets(p).forward[0];
      const light=(s,r)=>{
        const q=pointAt(p.points,p.length-s),c=imagery.color(q.x-q.dz*(off+r),q.z+q.dx*(off+r),rgb);
        return c?(c[0]+c[1]+c[2])/3:0;
      };
      for (let d=2;d<p.length-3;d+=.35) {
        if (d+after<14) continue;
        const a=light(d,-1.2),b=light(d,-.75);
        if (Math.min(a,b)<155 || (a+b)/2<light(d,.95)+16) continue;
        const base=Math.max(light(d-1.5,-1.2),light(d+1.5,-1.2));
        if (base<75 || a<base+17 || b<base+10) continue;
        const last=peaks.at(-1),score=a+b-2*base;
        if (!last || d+after-last.d>4) peaks.push({d:d+after,score});
        else if (last.score<score) Object.assign(last,{d:d+after,score});
      }
      after+=p.length;
    }
    let best=[];
    for (let i=0;i<peaks.length-2;i++) {
      const pitch=peaks[i+1].d-peaks[i].d;
      if (pitch<14 || pitch>38) continue;
      const heads=[peaks[i].d,peaks[i+1].d];
      for (let j=i+2;j<peaks.length;j++) {
        if (Math.abs(peaks[j].d-heads.at(-1)-pitch)>pitch*.18) break;
        heads.push(peaks[j].d);
      }
      if (heads.length>best.length) best=heads;
    }
    if (best.length>=3) for (const p of run.parts) p.leftHeads=best;
  }
}

// Distances from the stop end of the full bay. Keep each symbol on one
// piece, even if a split falls right under an otherwise valid arrow.
export function approachStations(run,edge,q,first,last,L,marks) {
  if (q.side<0 && edge.leftHeads) {
    const heads=edge.leftHeads;
    // A queue can obscure the upstream repeat. Continue the measured
    // pitch once, only in the fully widened, surveyed turn-only lane.
    const pitch=(heads.at(-1)-heads[0])/(heads.length-1),d=heads.at(-1)+pitch;
    if (heads.length>=3 && heads.length<6 && pitch>=L+8 && d<=last && !edge.turns?.inferred) {
      let cut=run.length;
      if (!run.parts.slice(0,-1).some(p=>{cut-=p.length;return d<cut+.5 && d+L>cut-.5;})) return [...heads,d];
    }
    return heads;
  }
  if (marks) return q.side<0?[2*marks[0]-marks[1],...marks]:marks;
  const busy=(run.last.facts?.hpms?.aadt ?? run.last.aadt)>=18000;
  const count=last-first>90 || busy && last-first>=40?3:last-first>=L+12?2:1;
  const cuts=[];
  let at=run.length;
  for (const p of run.parts.slice(0,-1)) cuts.push(at-=p.length);
  const out=[];
  for (let i=0;i<count;i++) {
    const d=first+(last-first)*i/Math.max(1,count-1);
    const choices=[d,...cuts.flatMap(c=>[c+.6,c-L-.6])].filter(s=>s>=first && s<=last &&
      (!out.length || s-out.at(-1)>=L+12) && !cuts.some(c=>s<c+.5 && s+L>c-.5));
    if (choices.length) out.push(choices.sort((a,b)=>Math.abs(a-d)-Math.abs(b-d))[0]);
  }
  return out;
}
// A roundabout fork may be too short to measure a divided road's
// usual width. Both branch centrelines then start at the same map
// point. Offset independently, the two yellow lines swap sides and the
// white lines start inside the through lanes. Use the two-way cross-section
// until the branches have opened, without moving the network or the kerbs.
function splitterJoin(edge) {
  if (!edge.oneway || edge.roundabout || edge.parting || edge.lanes[0]!==1) return null;
  for (const out of [true,false]) {
    const node=out?edge.a:edge.b;
    if (node.edges.length<3 || !node.edges.some(q=>q.edge.roundApproach)) continue;
    const split=partingAt(node);
    if (!split || !split.twins.some(q=>q.edge===edge)) continue;
    const twin=split.twins.find(q=>q.edge!==edge)?.edge,{edge:stem,out:reverse}=split.way;
    if (!twin || twin.parting || twin.lanes[0]!==1 || stem.centre || stem.lanes.some(n=>n!==1)) continue;
    const sign=reverse===out?-1:1,p=pointAt(stem.points,reverse?0:stem.length);
    const lines=layoutOf(stem),stripe=lines.find(q=>q.group==='middle' && q.style==='solid' && sign*q.off>0);
    if (!stripe) continue;
    const white=lines.find(q=>q.group===(sign>0?'right':'left'));
    // A shallow V needs a longer taper. Hand back to the usual offsets
    // once the two pavements separate, measured across their mean heading.
    const limit=Math.min(20,edge.length,twin.length);
    let reach=Math.min(8,limit);
    while (reach<limit) {
      const a=pointAt(edge.points,out?reach:edge.length-reach),b=pointAt(twin.points,out?twin.length-reach:reach);
      if (((a.z-b.z)*(a.dx-b.dx)-(a.x-b.x)*(a.dz-b.dz))*.5>=edge.half+twin.half) break;
      reach=Math.min(limit,reach+4);
    }
    return {x:p.x,z:p.z,dx:p.dx*sign,dz:p.dz*sign,left:stripe.off*sign,right:white && white.off*sign,
      twin,out,reach};
  }
  return null;
}

// Fit a cubic between the exact stripe endpoints and their tangents. Use
// the existing strip samples so the join adds no vertices or tile seams.
function fitSplitter(put,nose,target,p,length) {
  const {x,z,dx,dz,out,reach}=nose,start=out?0:put.length-1,step=out?1:-1;
  const distance=v=>out?p+v.s:length-p-v.s;
  if (distance(put[start])>=reach) return;
  let end=start;
  while (put[end+step] && distance(put[end])<reach) end+=step;
  const b=put[end],run=distance(b),ax=x-dz*target,az=z+dx*target,bx=b.x-b.dz*b.o,bz=b.z+b.dx*b.o;
  for (let k=start;k!==end;k+=step) {
    const v=put[k],t=distance(v)/run,u=1-t,f=ease(t),m=step*run*t*u;
    v.x=ax+(bx-ax)*f+m*(u*dx-t*b.dx);v.z=az+(bz-az)*f+m*(u*dz-t*b.dz);
    // Offset each side of the ribbon normal to the fitted curve.
    const h=6*t*u*step/run,l=u*(3*u-2),r=t*(3*t-2);
    const tx=(bx-ax)*h+l*dx+r*b.dx,tz=(bz-az)*h+l*dz+r*b.dz,size=Math.hypot(tx,tz) || 1;
    v.dx=tx/size;v.dz=tz/size;v.o=0;
    v.joined=nose.twin;
  }
}

const PAIR=.13; // half the way between the two lines of a pair (streets2/lines.js)
/** Paints an edge's lines between two distances. */
export function paintLines(paint,edge,s0,s1,guide=false) {
  const j=joins(edge),lines=layoutOf(edge),end=Math.min(s1,edge.length),at0=s0<.02,at1=end>edge.length-.02;
  const nose=!guide && splitterJoin(edge);
  if (!guide && !paint.wear?.apart) layWear(paint,edge,s0,end);
  if (edge.turnFit && !guide) turnGuide(paint,edge,s0,end,WHITE);
  lines.forEach((q,i)=>{
    // The end of a lane beside a kerb carries no paint, except where the stripe was read off the photograph at an entrance (access.js).
    if (q.bare && !edge.accessGuide && !edge.accessExit) return;
    if (edge.medianPocket && (q.side===-1 || q.group==='left' && q.color[2]<.3)) return;
    // At a raised refuge the kerb bounds the slip. Its through road owns
    // the sole white separator, including the parallel part of the turn.
    if (q.group==='right' && (shoulderOnly(edge) || edge.link && (edge.a.channelised || edge.b.channelised))) return;
    // At the start of a flush pocket, close the incoming yellow taper
    // against its opposing stripe. The separator owns the rest of it.
    if (edge.medianOwnsYellow && q.group==='left' && q.color[2]<.3) {
      const twin=edge.pocketTwin;
      if (!guide && !edge.flareGuide && twin && !twin.medianOwnsYellow && flushEntry(j.a?.edge,edge)) {
        const stripe=layoutOf(twin).find(l=>l.group==='left' && l.color[2]<.3);
        const reach=Math.min(edge.length,5),p=pointAt(edge.points,reach),t=project(twin.points,p.x,p.z);
        if (stripe && t && t.s>5 && t.s<twin.length-5 && t.dx*p.dx+t.dz*p.dz<-.98) {
          const target=(t.x-t.dz*stripe.off-p.x)*-p.dz+(t.z+t.dx*stripe.off-p.z)*p.dx;
          if (target<q.off-1 && target>q.off-7) strip(s0,Math.min(end,reach),s=>q.off+(target-q.off)*s/reach,q);
        }
      }
      return;
    }
    // The small side street meets the outside edge. The median edge
    // continues past it to the start of the flare on the next section.
    if (guide && at1 && edge.flareThrough && q.group==='left' && q.color[2]<.3) {
      strip(s0,end,()=>q.off,q);
      return;
    }
    if (guide && (!q.dir || q.side || (at0?j.a:j.b)?.match?.[i]==null)) return;
    const a=j.a?.match?.[i] ?? null,b=j.b?.match?.[i] ?? null;
    // A line the neighbour does not carry on begins where the change is over.
    // A turn lane's line that begins at the joint is drawn from it: the lane is there, its taper lies on the neighbour.
    const from=j.a?.match && a===null && at0 && j.a.turn!==i?Math.max(s0,j.a.reach):s0,to=j.b?.match && b===null && at1 && j.b.turn!==i?Math.min(end,edge.length-j.b.reach):end;
    // An edge line keeps its inset from its own pavement edge, which tapers toward a neighbour's (gores.js planTapers): it follows the
    // kerb or the median and never sweeps across a lane. Only the inset eases toward the neighbour's, halfway at the joint.
    // An inset that differs by more than a shoulder's worth is the neighbour's own (a wider shoulder, a moved run): each keeps its own.
    const edgeLine=q.group==='left' || q.group==='right',sign=q.group==='left'?-1:1;
    const rim=s=>{
      // A shoulder carried past a lane gain ends outside the stripe.
      if (sign>0 && edge.taperA?.shoulder && s<edge.taperA.reach) return edge.half;
      const [L,R]=sidesAt(edge,s);
      return sign<0?-L:R;
    };
    const own=q.off-sign*edge.half,inset=(m,s)=>m===null || Math.abs(m-rim(s)-own)>.6?null:m-rim(s);
    const along=edgeLine && !j.a?.pocket && !j.b?.pocket?s=>rim(s)+blend(own,inset(a,0),inset(b,edge.length),j,s,edge.length):s=>blend(q.off,a,b,j,s,edge.length);
    // Where a two-way street parts into this carriageway and its twin (roads/splits.js), the yellow left edge parts from the double centre
    // line over a MUTCD taper (a median's nose).
    const part=sign<0 && q.color[2]<.3 && edge.parting?Object.fromEntries(['a','b'].filter(k=>edge.parting[k]!=null).map(k=>{
      const at=k==='a'?0:edge.length,to=edge.parting[k]+NARROW;
      return [k,{to,reach:Math.min(edge.length*.9,taperLength(Math.abs(along(at)-to),designSpeed(edge)))}];
    })):null;
    const off=!part?along:s=>{
      if (edge.taperB?.entry && part.b) return q.off+(part.b.to-q.off)*ease(1-(edge.length-s)/edge.taperB.reach);
      let o=along(s);
      if (part.a) o+=(part.a.to-o)*(1-ease(s/part.a.reach));
      if (part.b) o+=(part.b.to-o)*(1-ease((edge.length-s)/part.b.reach));
      return o;
    };
    const i0=paint.index.length;
    const dots=(lo,hi,origin,dir,offset=off,line=q)=>{
      const start=dir>0?lo-origin:origin-hi,finish=dir>0?hi-origin:origin-lo;
      for (let d=Math.floor(start/1.83)*1.83;d<finish;d+=1.83) {
        const x=origin+dir*d-(dir>0?0:.61);
        strip(Math.max(lo,x),Math.min(hi,x+.61),offset,{...line,wide:true});
      }
    };
    const gain=end=>q.dir && j[end]?.match?.[i]===null && j[end].taper==='wide' && !edge.link && !edge.freeway && !edge[end].gore;
    if (sign<0 && q.color[2]<.3 && !guide && (edge.taperB?.entry || flushEntry(edge,j.b?.edge))) {
      if (!edge.flareGuide) strip(from,to,off,q);
      const lanes=laneOffsets(edge),boundary=lanes.forward[0]-lanes.width/2;
      dots(Math.max(from,edge.length-edge.taperB.reach*.75),to,edge.length,1,()=>boundary,{...q,color:WHITE,shared:false});
    } else if (guide) dots(from,to,at0?-.305:edge.length+.305,at0?1:-1);
    else if (q.bay || q.side) {
      const dir=q.bay || q.dir,run=q.side?bayRun(edge,dir,q.side):{before:0,entry:bayEntry(edge,1)[1]};
      const origin=dir>0?-run.before:edge.length+run.before,cut=origin+dir*run.entry;
      if (dir>0) {dots(j.a?.opens?Math.max(from,5):from,Math.min(to,cut),origin,1);strip(Math.max(from,cut),to,off,q);}
      else {dots(Math.max(from,cut),j.b?.opens?Math.min(to,edge.length-5):to,origin,-1);strip(from,Math.min(to,cut),off,q);}
    } else if (q.style==='dash' && (gain('a') || gain('b'))) {
      // The extra boundary on the wide side of a lane add/drop. Keep the
      // normal dash phase everywhere outside its short dotted extension.
      const reach=Math.min(edge.length/2,Math.max(18,designSpeed(edge)*2));
      const lo=gain('a')?reach:0,hi=gain('b')?edge.length-reach:edge.length;
      dots(from,Math.min(to,lo),0,1);dots(Math.max(from,hi),to,edge.length,-1);
      for (const [p,r] of dashRuns(edge,Math.max(from,lo),Math.min(to,hi))) strip(p,r,off,q);
    } else if (q.beside && paint.pocket) {
      // The shared lane is the left-turn pocket of whoever comes to a signal: solid white beside the lanes it serves, a double yellow
      // from the others (MUTCD 3B.02, 3B.04, figure 3B-7).
      const [lo,hi]=paint.pocket;
      for (const [x0,x1,serves] of [[from,Math.min(to,lo),-1],[Math.max(from,hi),to,1]]) {
        if (q.beside!==serves) strip(x0,x1,off,q);
        else if (q.group==='middle') strip(x0,x1,off,{...q,color:WHITE});
      }
      const s0=Math.max(from,lo),s1=Math.min(to,hi);
      if (q.style==='solid') strip(s0,s1,off,q);
      else for (const [p,r] of dashRuns(edge,s0,s1)) strip(p,r,off,q);
    } else if (q.style==='solid' && q.group==='right' && (edge.accessGuide || edge.accessExit)) {
      const last=Math.min(to,edge.length-(edge.accessGuide?.cut ?? 0)),gap=edge.accessExit;
      if (!gap) strip(from,last,off,q);
      else {
        strip(from,Math.min(last,gap.stop),off,q);
        strip(Math.max(from,gap.resume),last,s=>q.off+(off(s)-q.off)*ease((s-gap.resume)/Math.max(.01,edge.length-gap.resume)),q);
      }
    } else if (q.style==='solid' && edge.oneway && q.group==='left' && q.color[2]<.3 &&
      (edge.a.medianAccess || edge.b.medianAccess)) {
      // Use the same two noses as the curb. The service path crosses
      // diagonally, so neither of its endpoints defines the paint break.
      const station=([x,z])=>project(edge.points,x,z).s;
      const lo=edge.a.medianAccess?Math.max(from,edge.medianPocketStart ?? 0,...edge.a.medianAccess.map(station)):from;
      const hi=edge.b.medianAccess?Math.min(to,...edge.b.medianAccess.map(station)):to;
      strip(lo,hi,off,q);
    } else if (q.style==='solid') strip(from,to,off,q);
    else if (q.passing) {
      // A solid line on the side of the direction that may not pass; the broken line stands beside one, or in the middle where both may.
      const {ahead,back}=q.passing,solid=(list,o)=>{for (const [a,b] of list) if (Math.min(b,to)-Math.max(a,from)>.05) strip(Math.max(a,from),Math.min(b,to),s=>off(s)+o,{...q,style:'solid',shared:true});};
      solid(ahead,PAIR);solid(back,-PAIR);
      const on=(list,s)=>list.some(([a,b])=>s>=a && s<=b);
      for (const [p,r] of dashRuns(edge,from,to)) {
        const m=(p+r)/2,A=on(ahead,m),B=on(back,m);
        if (!(A && B)) strip(p,r,A?s=>off(s)-PAIR:B?s=>off(s)+PAIR:off,q);
      }
    } else for (const [p,r] of dashRuns(edge,from,to)) strip(p,r,off,q);
    if (q.parking) (paint.symbols ??=[]).push([i0,paint.index.length]);   // kept beside the road kit's kerbs (kit/game-hook.js)
  });
  function strip(p,r,off,q) {
    const line=r-p>.05?slice(edge.points,p,r):[];
    if (line.length<2) return;
    // Edge lines of a through road may turn dotted beside a ramp's lane (gores.js neighbours): finer steps for 0.9 m dots.
    const list=samples(line,q.shared && paint.covered && !edge.link?.45:1.6),put=list.map((v,k)=>{
      let {dx,dz}=v;
      if (k===0 && p<.02 && j.a) [dx,dz]=j.a.tangent;
      if (k===list.length-1 && r>edge.length-.02 && j.b) [dx,dz]=j.b.tangent;
      return {x:v.x,z:v.z,s:v.s,dx,dz,o:off(p+v.s)};
    });
    const fit=nose && !q.wide && q.style==='solid' && (q.group==='left' || q.group==='right') && Number.isFinite(nose[q.group]);
    if (fit) fitSplitter(put,nose,nose[q.group],p,edge.length);
    for (let k=1;k<put.length;k++) {
      const u=put[k-1],v=put[k],mx=(u.x-u.dz*u.o+v.x-v.dz*v.o)/2,mz=(u.z+u.dx*u.o+v.z+v.dx*v.o)/2;
      const c=paint.inside(mx,mz)?paint.covered?.(mx,mz,u.dx,u.dz,q.shared,fit && (u.joined || v.joined)):true;
      // Dotted: 0.9 m of paint in every 3.6 m (fixed to the edge's own length, so every tile paints the same dots), 0.2 m wide. Broken
      // between two ramps' lanes: 3.05 m in every 12.2 m.
      const at=p+(u.s+v.s)/2;
      if (c && !(c==='dot' && at%3.6<.9 || c==='lane' && at%12.2<3.05) || paint.off?.(mx,mz)) continue;
      const ids=[],w2=c==='dot' || q.wide?.1:.055;
      for (const w of [u,v]) for (const o of [w.o-w2,w.o+w2]) ids.push(paint.vertex(w.x-w.dz*o,w.z+w.dx*o,q.color));
      paint.index.push(ids[0],ids[1],ids[2],ids[1],ids[3],ids[2]);
    }
  }
}
export {lengthOf,pointAt};

/** s -> [left,right] of an edge's pavement, for the street-edges builder. */
export const pavementEdges=edge=>s=>sidesAt(edge,s);
/** The larger half-width of an edge's pavement s metres along it. */
export const halfAt=(edge,s)=>Math.max(...sidesAt(edge,s));
/** The pavement of an edge as a clip region; where it widens toward a neighbour gores.js tapers() adds the strip. */
export const edgeRibbon=(edge,options={cap:'round'})=>corridor(edge.points,edge.half,options);

/**
 * The cross-section s metres along an edge, left to right in metres right of edge.points:
 * {left, right, parts:[{kind:'shoulder'|'parking'|'bike'|'bus'|'buffer'|'lane'|'centre'|'median', dir, from, to}]} (dir 1 with the edge, -1 against).
 */
export function sectionAt(edge,s=edge.length/2) {
  const [left,right]=sidesAt(edge,s);
  if (asPlanned(edge)) return {left,right,parts:edge.laneSpec.map(({kind,dir,from,to})=>({kind,dir,from,to}))};
  return {left,right,parts:partsOf(edge,left,right,s)};
}
/** The old kit's lanes of an edge as a list left to right (kinds as a planned lane list), between pavement edges `left` and `right`. */
export function partsOf(edge,left,right,s=edge.length/2) {
  const {forward,backward,width}=laneOffsets(edge),parts=[],bay={forward:1,backward:-1}[bayOf(edge)];
  const lanes=[...backward.map(o=>({o:-o,dir:-1})),...forward.map(o=>({o,dir:1}))].sort((a,b)=>a.o-b.o);
  const bands=(edge.streetBands ?? []).filter(b=>b.kind!=='shoulder' && (!b.ranges?.length || b.ranges.some(([a,c])=>s>=a && s<=c)));
  const side=sign=>{
    const out=[];
    let at=sign>0?right:left;
    for (const b of bands.filter(b=>b.side===sign).sort((p,q)=>(p.inset ?? 0)-(q.inset ?? 0))) {
      const inner=Math.max(0,edge.half-(b.inset ?? .12)-b.width);
      if (b.inset>.2) out.push({kind:'gutter',from:edge.half-b.inset,to:at});
      out.push({kind:b.kind,from:inner,to:inner+b.width,dir:b.direction ?? sign});
      if (b.buffer>.2) out.push({kind:'buffer',from:inner-b.buffer,to:inner});
      at=inner-(b.buffer ?? 0);
    }
    return {out,at};
  };
  const L=side(-1),R=side(1),first=lanes[0],last=lanes.at(-1);
  const edgeL=first?first.o-width/2:-L.at,edgeR=last?last.o+width/2:R.at;
  // Parking where the survey says cars stand (or, silent, where a curbed urban street has the room); never where it says no.
  const parks=sign=>{const v=edge.survey?.parking?.[sign>0?1:0];return v==='no'?false:v?true:null;};
  const outer=(from,to,sign)=>to-from<.05?null:{kind:(parks(sign) ?? (edge.curbed && edge.rank<7)) && to-from>=(parks(sign)?1.8:2.1) && !edge.freeway?'parking':'shoulder',from,to,dir:sign};
  const push=q=>{if (q && q.to-q.from>.02) parts.push(q);};
  for (const q of L.out.toReversed()) push({...q,from:-q.to,to:-q.from});
  push(outer(-L.at,Math.max(-L.at,edgeL),-1));
  // Two ways that meet with no shared lane nor median between them meet at the middle (offsets.js keeps them a hair apart).
  const span=lanes.map(l=>({from:l.o-width/2,to:l.o+width/2}));
  lanes.forEach((l,i)=>{const n=lanes[i+1];if (n && l.dir!==n.dir && !edge.centre && !edge.median && span[i+1].from-span[i].to<.6) {const m=(span[i].to+span[i+1].from)/2;span[i].to=m;span[i+1].from=m;}});
  lanes.forEach((l,i)=>{
    push({kind:'lane',dir:l.dir,from:span[i].from,to:span[i].to});
    const next=lanes[i+1];
    if (next && span[i+1].from-span[i].to>.05) push({kind:edge.centre && l.dir!==next.dir?'centre':'median',from:span[i].to,to:span[i+1].from,dir:0,...(bay && edge.centre && l.dir!==next.dir?{bay}:{})});
  });
  push(outer(Math.min(R.at,edgeR),R.at,1));
  for (const q of R.out) push(q);
  return parts;
}
