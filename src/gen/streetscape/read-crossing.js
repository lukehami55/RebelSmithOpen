import {colourClass,lightness} from '../recreation/palette.js';
import {median} from '../recreation/evidence.js';

// A single survey across both carriageways can still run over a raised refuge.
// Look for repeated bright bars in the gap itself, as well as on both sides.
// Sample along traffic so that a slightly offset stripe still contributes.
function barPeaks(imagery,at,lo,hi) {
  if (!imagery) return [];
  const tone=(f,r)=>{
    const c=imagery.color(...at(f,r));
    return c?lightness(c):NaN;
  };
  const rows=[];
  for (let r=lo;r<hi;r+=.2) {
    const t=[-1.2,-.6,0,.6,1.2].map(f=>tone(f,r));
    const mid=(t[2]+Math.max(t[0]+t[1],t[1]+t[3],t[3]+t[4]))/3;
    const base=(tone(-3,r)+tone(3,r))/2;
    rows.push({r,mid,base,t});
  }
  return rows.filter(({mid,base},i)=>mid>base+13 && mid>rows[i-1]?.mid && mid>=rows[i+1]?.mid &&
    mid>Math.min(rows[i-4]?.mid,rows[i+4]?.mid)+10);
}

function barWidth(bars) {
  // Width at half contrast. The samples measure the bar along traffic, in
  // the same frame the paint uses, even when the crossing leans.
  const width=median(bars.map(({t,base})=>.6*t.filter(v=>v>(base+Math.max(...t))/2).length));
  return Math.max(1.8,Math.min(2.75,width));
}

export function dividedBars(imagery,at,lo,hi) {
  const bars=barPeaks(imagery,at,lo,hi);
  const gaps=bars.slice(1).map((q,i)=>q.r-bars[i].r).filter(d=>d>=1 && d<=2.35);
  if (gaps.length<4) return null;
  return {pitch:median(gaps),width:barWidth(bars),bars:bars.map(q=>q.r)};
}

// Across an already open mouth, bright concrete at the ends can mimic a
// stripe. Require contrast along traffic too and count split peaks once.
export function openBars(imagery,at,lo,hi) {
  const bars=[];
  for (const q of barPeaks(imagery,at,lo,hi)) {
    if (q.mid<(q.t[0]+q.t[4])/2+8) continue;
    const last=bars.at(-1);
    if (!last || q.r-last.r>=.8) bars.push(q);
    else if (q.mid>last.mid) bars[bars.length-1]=q;
  }
  if (bars.length<5 || bars[1].r>=0 || bars.at(-2).r<=0) return null;
  // One wider centre gap should not stretch the whole run. Reject missing
  // stripes and irregular patterns rather than filling long gaps.
  const gaps=bars.slice(1).map((q,i)=>q.r-bars[i].r),pitch=median(gaps);
  if (pitch<1 || pitch>2.35 || gaps.some(g=>Math.abs(g-pitch)>.45*pitch)) return null;
  return {pitch,width:barWidth(bars)};
}

// Sample only a mapped or planned crossing. Read the contrast of the paint against the same arm.
export function readCrossing(imagery,p,half,tags={}) {
  const mapped=tags?.['crossing:markings']?.split(':')[0],rainbow=tags?.colour==='rainbow';
  const style=rainbow?'decorative':tags?.surface==='bricks'?'brick':/^(continental|ladder|zebra|brick|decorative|lines|surface)$/.test(mapped)?mapped:null;
  const details={rainbow,skew:tags?.['crossing:markings']==='ladder:skewed'};
  if (tags?.['crossing:markings']==='zebra:paired') details.paired=true;
  const colour=tags?.['crossing:markings:colour'];
  if (colour==='white' || colour==='yellow') details.colour=colour;
  if (!imagery) return {style:style ?? 'continental',...details};
  const at=(f,r)=>imagery.color(p.x+p.dx*f-p.dz*r,p.z+p.dz*f+p.dx*r);
  const tone=(f,r)=>{const c=at(f,r);return c?lightness(c):NaN;};
  const columns=[];
  for (let r=-half+.55;r<half-.55;r+=.25) {
    const before=at(-1.7,r),after=at(4.8,r),mid=at(1.4,r);
    const base=median([before?lightness(before):NaN,after?lightness(after):NaN]);
    if (!mid || !Number.isFinite(base)) continue;
    const hue=colourClass(mid);
    const distinct=before && after && colourClass(before)!==hue && colourClass(after)!==hue && Math.max(...mid)-Math.min(...mid)>25;
    columns.push({r,mid:lightness(mid)-base,hue,distinct,yellow:mid[0]>145 && mid[1]>mid[0]*.73 && mid[1]<mid[0]*1.1 && mid[2]<mid[1]*.7,line:Math.min(tone(.05,r),tone(2.8,r))-base});
  }
  if (columns.length<12) return {style:style ?? 'continental',...details};
  const brick=columns.filter(c=>c.distinct && /red|orange/.test(c.hue)).length/columns.length;
  const peaks=columns.filter((q,i,a)=>q.mid>15 && q.mid>a[i-1]?.mid && q.mid>=a[i+1]?.mid);
  const gaps=peaks.slice(1).map((q,i)=>q.r-peaks[i].r).filter(n=>n>=.8 && n<=1.9);
  const ladder=columns.filter(q=>q.mid<12 && q.line>18).length/columns.length>.27;
  const colours=columns.filter(c=>c.mid>15),yellow=colours.filter(c=>c.yellow).length;
  const vivid=columns.filter(c=>c.distinct && /blue|purple|teal|orange|red/.test(c.hue));
  const decorative=vivid.length>columns.length*.6 && new Set(vivid.map(c=>c.hue).filter(h=>vivid.filter(c=>c.hue===h).length>=3)).size>=3;
  const pitch=gaps.length>=3?median(gaps):1.22;
  let skew=false,width=2.75;
  if (gaps.length>=3) {
    // Compare paint with the paving on either side in this same exposure.
    // Aerial contrast only nudges the finish of the entire run of bars.
    details.contrast=median(peaks.map(q=>q.mid));
    const response=d=>median(peaks.map(q=>tone(.55,q.r-d)+tone(2.2,q.r+d)));
    skew=Math.max(response(.25),response(-.25))>response(0)+15;
    for (let d=1.8;d<4.4;d+=.22) {
      if (median(peaks.map(q=>tone(d,q.r)-tone(4.8,q.r)))<10) {width=d;break;}
    }
  }
  return {...details,style:style==='surface' && brick>.65?'brick':style ?? (brick>.65?'brick':decorative?'decorative':ladder?'ladder':skew?'zebra':'continental'),
    colour:details.colour ?? (yellow>=3 && yellow>colours.length*.65?'yellow':'white'),width,pitch,confidence:gaps.length/Math.max(1,peaks.length)};
}


/**
 * Where the photograph shows a crosswalk across a street, between `from` and `to` metres along the street away from the junction (at(s) ->
 * {x,z,dx,dz} on its centreline): {s (its middle), width, kind:'band'|'lines', contrast} or null. At the photographs' 0.6 m a crosswalk's bars
 * blur into one band: across most of the carriageway (kerb to kerb less a margin, leaning k), brighter than the asphalt and than the pavement
 * 2.2 m before or after it (and not darker than the other), 1.2 to 4.5 m long (1.4 where nothing else says it is there) (a stop line is shorter and spans the entering lanes only; a pale junction box is not brighter
 * than what lies beside it). Two narrow bands 1.8 to 3.6 m apart are a crosswalk of two lines. The one nearest `near` is taken.
 */
export function findCrossing(imagery,points,at,{from,to,left,right,k=0,near=from,leans=null,strict=false}) {
  if (!imagery || to-from<3) return null;
  // Leaning crosswalks (a skewed junction's) show sharpest read at their own lean: the clearest of the leans asked wins.
  if (leans) {
    let best=null;
    for (const lean of leans) {
      const f=findCrossing(imagery,points,at,{from,to,left,right,k:lean,near,strict});
      // Contrast, less the distance from where the map puts it and a little for leaning at all.
      if (f) f.score=f.contrast-2*Math.abs(f.s-near)-(lean?6:0);
      if (f && (!best || f.score>best.score)) best=f;
    }
    return best;
  }
  // Keep scan order for the bar test. Reuse a separate numeric row for
  // the lower quantile instead of allocating three filters per scan.
  const STEP=.3,AROUND=2.2,rows=[],rgb=[0,0,0],tones=[],dark=[];
  const ascending=(a,b)=>a-b;
  for (let s=from-AROUND;s<=to+AROUND+1e-9;s+=STEP) {
    const p=at(s),row=[];
    let sum=0;
    tones.length=0;
    for (let r=-left+.8;r<=right-.8;r+=.35) {
      const f=k*r,c=imagery.color(p.x+p.dx*f-p.dz*r,p.z+p.dz*f+p.dx*r,rgb);
      const v=c?lightness(c):NaN;
      row.push(v);
      if (Number.isFinite(v)) {tones.push(v);sum+=v;}
    }
    if (row.length<6 || tones.length<row.length*.8) return null;
    rows.push({s,row,m:sum/tones.length});
    tones.sort(ascending);
    dark.push(tones[Math.floor((tones.length-1)*.3)]);
  }
  // The asphalt: the darker third of each row, the median of those along the scan.
  const asphalt=dark.sort(ascending)[Math.floor((dark.length-1)*.5)],n=Math.round(AROUND/STEP);
  const hot=rows.map((it,i)=>{
    if (i<n || i>=rows.length-n) return false;
    const a=rows[i-n].m,b=rows[i+n].m;
    if (it.m<asphalt+10 || it.m-Math.min(a,b)<8 || it.m-Math.max(a,b)<1) return false;
    // Bars the photograph resolves: separate bright runs no wider than a bar.
    let runs=0,len=0,bright=0;
    for (let j=0;j<=it.row.length;j++) {if (it.row[j]>asphalt+10) {if (it.row[j]>asphalt+16) bright++;len++;continue;}if (len && len*.35<=1.3) runs++;len=0;}
    it.frac=bright/it.row.length;
    it.bars=runs>=3;
    // Brighter than the pavement on one side by a margin, and not darker than on the other (a pale junction box may lie before it).
    return it.frac>=.25;
  });
  const bands=[];
  for (let i=0,a=-1;i<=rows.length;i++) {
    if (hot[i]) {if (a<0) a=i;continue;}
    if (a>=0) {const run=rows.slice(a,i);bands.push([rows[a].s,rows[i-1].s,run.reduce((v,r)=>v+r.m,0)/(i-a)-asphalt,Math.max(...run.map(r=>r.frac)),run.filter(r=>r.bars).length>=run.length/2]);a=-1;}
  }
  const found=[];
  // Alone (no map to say a crossing is there), a band must be a crosswalk's length and cross most of the street: a stop line is neither.
  // (blurred: a long band across most of the street; sharp: three or more bars across it).
  for (const [a,b,c,f,barred] of bands) if (b-a+STEP>=(strict?1.4:1.2) && b-a+STEP<=4.5 && (!strict || barred || f>=.5 && b-a+STEP>=1.8)) found.push({s:(a+b)/2,width:b-a+STEP,kind:'band',contrast:c,k});
  const thin=strict?[]:bands.filter(([a,b])=>b-a+STEP<1.2);
  for (let i=0;i<thin.length;i++) for (let j=i+1;j<thin.length;j++) {
    const gap=(thin[j][0]+thin[j][1]-thin[i][0]-thin[i][1])/2;
    if (gap>=1.8 && gap<=3.6) found.push({s:(thin[i][0]+thin[j][1])/2,width:gap+.3,kind:'lines',contrast:Math.min(thin[i][2],thin[j][2]),k});
  }
  const inside=found.filter(f=>f.s>=from && f.s<=to);
  if (!inside.length) return null;
  return inside.sort((a,b)=>Math.abs(a.s-near)-Math.abs(b.s-near))[0];
}
