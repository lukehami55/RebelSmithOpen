// What stands at the edge of a street: a kerb or not, and a sidewalk or not on each side, from what is known the country over.
// Everything is read along the street's reading stretch or about its middle (roads/network.js), so that every tile which holds a street
// gives it the same edge: the map's walks and tags, the aerial, the years its homes were built, how closely it is built up.
import {lengthOf,pointAt,project,samples} from '../../core/line.js';
import {extent} from '../../data/geography.js';
import {sharedGround} from '../../data/elevation-blocks.js';

const STREET=/^(primary|secondary|tertiary|unclassified|residential|living_street)$/,FOOT=/^(footway|pedestrian|path)$/;
const CELL=50,NEAR=200,WITHIN=14,LEAST=2;

/** Metres of street and of mapped walks in cells of 50 m: about(x,z) -> metres of walk for each metre of street within 200 m (0..1). */
export function walkHabit({roads,paths}) {
  const cells=new Map(),add=(list,k)=>{
    for (const {points} of list) for (const p of samples(points,12)) {
      const key=`${Math.floor(p.x/CELL)},${Math.floor(p.z/CELL)}`;
      let c=cells.get(key);
      if (!c) cells.set(key,c=[0,0]);
      c[k]+=12;
    }
  };
  add(roads.filter(r=>STREET.test(r.cls)),0);
  add(paths.filter(p=>FOOT.test(p.cls) && !p.crosswalk),1);
  return (x,z)=>{
    let street=0,walk=0;
    const n=Math.ceil(NEAR/CELL),i=Math.floor(x/CELL),j=Math.floor(z/CELL);
    for (let b=j-n;b<=j+n;b++) for (let a=i-n;a<=i+n;a++) {
      if (Math.hypot((a+.5)*CELL-x,(b+.5)*CELL-z)>NEAR) continue;
      const c=cells.get(`${a},${b}`);
      if (c) {street+=c[0];walk+=c[1];}
    }
    // A street with walks on both sides has two metres of them for each of its own.
    return Math.min(1,walk/2/Math.max(100,street));
  };
}

/** Share of a line with a mapped walk running along it, [left, right] (0..1), and how far off its middle lies (metres) or null. */
export function mappedWalks(line,paths) {
  const [w,n,e,s]=extent(line),near=paths.filter(p=>p.cls!=='track' && !p.crosswalk && p.box[0]<e+WITHIN && p.box[2]>w-WITHIN && p.box[1]<s+WITHIN && p.box[3]>n-WITHIN);
  if (!near.length) return {share:[0,0],off:[null,null]};
  const pts=samples(line,12),seen=[0,0],off=[[],[]];
  for (const p of pts) {
    const best=[Infinity,Infinity];
    for (const path of near) {
      const q=project(path.points,p.x,p.z);
      if (!q || q.distance>WITHIN || q.distance<LEAST || Math.abs(q.dx*p.dx+q.dz*p.dz)<.8) continue;
      const k=(q.x-p.x)*-p.dz+(q.z-p.z)*p.dx>0?1:0;
      best[k]=Math.min(best[k],q.distance);
    }
    for (const k of [0,1]) if (best[k]<Infinity) {seen[k]++;off[k].push(best[k]);}
  }
  return {share:seen.map(v=>v/pts.length),off:off.map(v=>v.length?v.sort((a,b)=>a-b)[v.length>>1]:null)};
}

// The aerial across one side of a street, half a metre a cell. A walk is three of them: paler or less green than what lies on both sides.
const ACROSS=.5,FIRST=1,LAST=6.5,CLEAR=7;
/**
 * The pale band of a walk beside a street, read off the aerial along `line` past the pavement's edge at `half` metres, on side 1 (right)
 * or -1 (left). {score, at, share}: score over about 8 is a walk nine times in ten; at: metres from the line to its middle.
 */
export function paleBand(line,half,side,imagery) {
  const none={score:-20,at:null,share:0};
  if (!imagery?.color) return none;
  const pts=samples(line,9),long=pts.length>16,cols=Math.ceil((half+LAST)/ACROSS)+6,from=Math.round((half+FIRST)/ACROSS),to=Math.round((half+LAST)/ACROSS),c=[0,0,0],L=[],G=[];
  for (const p of (long?pts.slice(1,-1):pts)) {
    const l=new Float32Array(cols),g=new Float32Array(cols);
    let whole=true;
    for (let k=from-2;k<cols;k++) {
      const d=k*ACROSS*side;
      if (!imagery.color(p.x-p.dz*d,p.z+p.dx*d,c)) {whole=false;break;}
      l[k]=(c[0]+c[1]+c[2])/3;g[k]=c[1]-(c[0]+c[2])/2;
    }
    if (whole) {L.push(l);G.push(g);}
  }
  const n=L.length;
  if (n<4) return none;
  let best=none;
  const row=new Float32Array(n);
  for (let k=from;k<=to;k++) {
    let hits=0;
    for (let r=0;r<n;r++) {
      const l=L[r],g=G[r],pale=(l[k]+l[k+1]+l[k+2])/3,green=(g[k]+g[k+1]+g[k+2])/3;
      const inner=(l[k-2]+l[k-1])/2,outer=(l[k+4]+l[k+5])/2,grass=Math.min((g[k-2]+g[k-1])/2,(g[k+4]+g[k+5])/2)-green;
      row[r]=pale<70?-15:Math.max(-15,Math.min(35,(pale-Math.max(inner,outer))*.6+Math.max(-10,Math.min(25,grass))*.8));
      if (row[r]>CLEAR) hits++;
    }
    const score=row.slice().sort()[n>>1]+20*hits/n;
    if (score>best.score) best={score,at:(k+1)*ACROSS,share:hits/n};
  }
  return best;
}

const BESIDE=1.5,EVERY=6,FEWEST=6,MOST=40,middle=list=>list.length?list.sort((a,b)=>a-b)[list.length>>1]:null;
/**
 * The ground just past a pavement's edges. {step, green}: step: how far it stands above the pavement just inside them (metres, both sides'
 * mean, so that a street across a slope reads level): the turf behind a kerb is a hand higher, a shoulder and its ditch fall away.
 * green: the aerial's greenness two metres out. Each null where it cannot be read.
 * line: the stretch whose photograph is held; whole: the whole street; drawn: the piece of it that is drawn. The height is read wherever along
 * the street every tile that draws it holds the ground anyway (sharedGround), nearest its middle first: no ground is asked for, and no two
 * tiles differ.
 */
export function edgeStep(line,half,height,imagery,whole=line,drawn=whole) {
  const rise=[[],[]],green=[[],[]],beside=(p,s)=>(read,d)=>read(p.x-p.dz*d*s,p.z+p.dx*d*s);
  if (imagery?.ndvi) for (const p of samples(line,EVERY)) for (const k of [0,1]) {const v=beside(p,k?1:-1)(imagery.ndvi,half+2);if (Number.isFinite(v)) green[k].push(v);}
  const held=height && sharedGround(extent(drawn)),out=half+BESIDE;
  if (held) {
    const all=samples(whole,EVERY),mid=(all.length-1)/2,near=all.map((p,i)=>[Math.abs(i-mid),p]).filter(([,p])=>p.x-out>held[0] && p.x+out<held[2] && p.z-out>held[1] && p.z+out<held[3]).sort((a,b)=>a[0]-b[0]).slice(0,MOST);
    if (near.length>=Math.min(FEWEST,all.length)) for (const [,p] of near) for (const k of [0,1]) {
      const at=beside(p,k?1:-1),a=at(height,half-BESIDE),b=at(height,out);
      if (Number.isFinite(a) && Number.isFinite(b)) rise[k].push(b-a);
    }
  }
  const mean=pair=>{const m=pair.map(middle);return m.includes(null)?null:(m[0]+m[1])/2;};
  return {step:mean(rise),green:mean(green)};
}

// The aerial over the middle of a street, a quarter metre a cell: a painted line is one or two of them, paler and yellower than the
// pavement three cells off on both sides, and it is there on most rows. Joints, tracks and tar are fainter or come and go.
const FINE=.25,REACH=1.75,LINE=4.9;
/** Does the aerial show a line along the middle of a street? Yes is sure; no says nothing: worn, shaded and blurred lines do not show. */
export function centreShows(line,imagery) {
  if (!imagery?.color) return false;
  const pts=samples(line,3),mid=Math.round(REACH/FINE),pad=mid+5,c=[0,0,0],L=[],Y=[];
  for (const p of (pts.length>16?pts.slice(4,-4):pts)) {
    const l=new Float32Array(pad*2+1),y=new Float32Array(pad*2+1);
    let whole=true;
    for (let k=-pad;k<=pad && whole;k++) {
      if (!imagery.color(p.x-p.dz*k*FINE,p.z+p.dx*k*FINE,c)) whole=false;
      else {l[k+pad]=(c[0]+c[1]+c[2])/3;y[k+pad]=Math.min(c[0],c[1])-c[2];}
    }
    if (whole) {L.push(l);Y.push(y);}
  }
  const n=L.length;
  if (n<6) return false;
  const all=new Float32Array(n*13);
  for (let r=0;r<n;r++) for (let k=-6;k<=6;k++) all[r*13+k+6]=L[r][k+pad];
  const road=all.sort()[all.length>>1];
  const over=(m,k)=>(m[k]+Math.max(m[k-1],m[k+1]))/2-Math.max(m[k-4]+m[k-3],m[k+3]+m[k+4])/2;
  for (let k=pad-mid;k<=pad+mid;k++) {
    const row=[];
    for (let r=0;r<n;r++) if (Math.abs(L[r][k]-road)<45) row.push(over(L[r],k)+.8*Math.max(-5,Math.min(25,over(Y[r],k))));
    if (row.length>=Math.max(5,n*.25) && row.sort((a,b)=>a-b)[row.length>>1]>LINE) return true;
  }
  return false;
}

/** Walks the survey says of a street, [left, right] along its mapped line: true, false or null (silent, or mapped as its own line). */
export const taggedWalks=road=>(road.facts?.walks ?? [null,null]).map(v=>v==null || v===''?null:v!=='no' && v!=='none');

const ramp=t=>Math.max(0,Math.min(1,t));
// Fitted to kerbs seen in street-level photographs of a hundred streets in twenty places drawn across the country, and tried on a hundred more elsewhere.
const KERB={one:-2.78,built:.86,walk:2.98,near:1.66,old:1.4};
/** How likely a street is kerbed (0..1). built: buildings about it (roads/network.js densityAlong); walk, near, old: 0..1. */
export const kerbOdds=({built,walk,near,old})=>1/(1+Math.exp(-(KERB.one+KERB.built*Math.log1p(Math.min(40,built))+KERB.walk*walk+KERB.near*near+KERB.old*old)));

const QUIET=/^(tertiary|unclassified|residential|living_street)$/; // greater two-way streets are marked anyway (roads/marking-rules.js)
/**
 * A reader of street edges for one tile: (road, stretch, section, paint=true) -> {kerb: 0..1, band, walks: [left, right], line} with walks {share, off, tag, band};
 * kerb: by this stretch alone (street-kerbs.js settles it with its neighbours); band: score of the better of its two pale bands, null where none was looked for;
 * step, green: what lies just past the pavement (edgeStep), of streets asked for with their paint only;
 * line: the aerial shows paint along the middle of a street that might have none.
 * housing: when the homes about a place were built (data/housing.js), or null. height(x,z): the ground, or null where it is not known.
 */
export function edgeReader({roads,paths,imagery,housing,height=null}) {
  const habit=walkHabit({roads,paths});
  return (road,stretch,section,paint=true)=>{
    const {x,z}=pointAt(stretch,lengthOf(stretch)/2),mapped=mappedWalks(stretch,paths),told=taggedWalks(road);
    // Out of town the pale strip beside a road is its gravel shoulder, not a walk. (By the people around: tiles count houses differently.)
    const open=housing?.town && !housing.town(x,z);
    const walks=[0,1].map(k=>({share:mapped.share[k],off:mapped.off[k],tag:told[k],band:paleBand(stretch,section.half,k?1:-1,open?null:imagery)}));
    // A centre lane the photograph gave (centre-lane.js) moves the pavement's edge out, past a walk right behind the kerb: that is looked for
    // from where the edge was as well.
    const within=section.addCentre && section.centre && !open?[1,-1].map(side=>paleBand(stretch,section.half-section.centre/2,side,imagery)):[];
    const sure=walks.some(w=>w.share>.5 || w.tag),seen=Math.max(...[...walks.map(w=>w.band),...within].map(b=>ramp((b.score-4)/12))),year=housing?.at?.(x,z)?.year;
    const near=habit(x,z);
    return {kerb:kerbOdds({built:section.density,walk:sure?1:seen,near,old:year && year<1950?1:0}),band:open?null:Math.max(...walks.map(w=>w.band.score)),...(paint?edgeStep(stretch,section.half,height,imagery,road.read ?? road.points,road.points):{}),walks,near,year,line:paint && !road.oneway && QUIET.test(road.cls) && centreShows(stretch,imagery)};
  };
}
