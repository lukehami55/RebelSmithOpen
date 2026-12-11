// A crossover can have a turn pocket on both sides even when only one
// carriageway counts it. Look for two white strokes parting beside a
// clear lane and a raised nose. A bright kerb alone is not a separator.
import {offsetLine,project} from '../../core/line.js';
import {layoutOf,sidesAt} from '../roads/sections.js';

const middle=a=>a.sort((x,y)=>x-y)[a.length>>1];
const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};

// Read across the through lane's left boundary every metre upstream.
// Two peaks with darker pavement between them near the tip, one narrow
// stripe farther back. Fit straight strokes, never a polyline of pixels.
export function splitGuide(level,length) {
  const offsets=[],forks=[];
  let last=-1;
  for (let s=0;s<=length;s++) {
    const row=Array.from({length:17},(_,i)=>level(s,(i-6)*.25));
    const base=Math.max(row[0],row[16]);
    const peak=(a,b)=>{
      let k=a;
      for (let j=a+1;j<=b;j++) if (row[j]>row[k]) k=j;
      return k;
    };
    const l=peak(3,6);
    if (row[l]>base+18) {
      last=s;
      offsets.push((l-6)*.25);
      const r=peak(l+4,13);
      if (s<=6 && row[r]>base+16 && Math.min(row[l],row[r])-Math.min(...row.slice(l+1,r))>8)
        forks.push((r-l)*.25);
    }
    if (s-last>3) break;
  }
  if (last<16 || offsets.length<last*.75 || forks.length<3) return;
  const width=middle(forks),offset=middle(offsets);
  // Parallel buffer markings never converge.
  let joined=0;
  for (let s=last-7;s<=last;s++) if (level(s,offset)>level(s,offset+width)+12) joined++;
  if (width>1.75 || joined<5) return;
  // After the peaks blur together a wider bright band still locates
  // the branch. Stop at the first sustained run of a single stripe.
  let wide=6;
  for (let s=7;s<=last && s-wide<=3;s++) {
    if (Math.max(level(s,offset+.55),level(s,offset+1))>Math.max(level(s,-1.5),level(s,2.5))+19) wide=s;
  }
  return {offset,width,length:last,branch:Math.min(last,wide+6)};
}

// The arrow has a broad head on the median side and a narrow stem
// farther upstream, on the through side. Require clear asphalt before
// and behind it, so a stopped car cannot stand in for a stencil.
function arrowStation(level,length) {
  let best=0,station;
  for (let s=length-2;s>=Math.max(12,length-12);s-=.25) {
    const base=Math.max(level(s-2,2),level(s+2,2),level(s+1,2.25));
    const head=Math.min(level(s,1.5),level(s,2),level(s,2.25))-base;
    const stem=level(s+1,1)-base;
    if (head>35 && stem>22 && head+stem>best) {best=head+stem;station=s;}
  }
  return station;
}

/** s upstream from the observed tip, t left from the through lane.
 * The opposite carriageway's departing piece must span the entire fit.
 * At the upstream seam both kerbs return to the normal pavement edges. */
export function accessPocket(edge,other,tip,image) {
  if (!edge?.curbed || !other?.curbed || !edge.oneway || !other.oneway ||
      edge.name!==other.name || edge.length>100 || edge.lanes[0]<2 ||
      edge.facts?.unmarked || other.facts?.unmarked || edge.link || other.link ||
      edge.bridge || other.bridge || edge.tunnel || other.tunnel) return;
  const lines=layoutOf(edge),turn=lines.find(q=>q.side===-1);
  if (turn && turn.index!==1 || !turn && edge.turns?.forward) return;
  const p=project(edge.points,...tip),{dx,dz,s:end}=p;
  const boundary=turn?-turn.off:edge.half,nose=p.distance-boundary;
  if (p.side!==-1 || nose<4.4 || nose>6.8 || end<(turn?20:38)) return;
  const at=(s,t)=>[p.x-dx*s+dz*(boundary+t),p.z-dz*s-dx*(boundary+t)];
  const back=project(other.points,...at(end,nose)),across=([x,z])=>(x-p.x)*dz-(z-p.z)*dx-boundary;
  if (back.s>=other.length-.3 || back.dx*dx+back.dz*dz>-.98 ||
      edge.points.some(q=>Math.abs(across(q)+boundary)>.5)) return;
  const opposite=across([back.x,back.z]),far=opposite-sidesAt(other,back.s)[0],near=sidesAt(edge,0)[0]-boundary;
  if (far<6 || far>10 || far-near<2 || Math.abs(near-(turn?3.4:0))>.8 ||
      other.points.some(q=>Math.abs(across(q)-opposite)>.75)) return;
  const rgb=[],level=(s,t)=>{
    const c=image.color(...at(s,t),rgb);
    return c?(c[0]+c[1]+c[2])/3:NaN;
  };
  const guide=splitGuide(level,end);
  if (!guide || !turn && end-guide.length<12) return;
  // Check the proposed storage against the island behind the nose.
  // A green bed or a second bright band in the lane vetoes the fit.
  const tones=[];
  for (let s=5;s<=guide.length;s+=2) {
    const mid=level(s,nose),lane=level(s,2.3),through=level(s,-1.5);
    if (image.ndvi?.(...at(s,nose))>.16) return;
    if (mid>lane+14 && Math.abs(lane-through)<20) {
      const c=image.color(...at(s,nose),rgb);
      tones.push(c[0]-c[2]);
    }
  }
  if (tones.length<(guide.length-4)*.32) return;
  const {offset,width,length,branch}=guide;
  const guides=[[at(0,offset),at(length,offset)],[at(0,offset+width),at(branch,offset)]];
  const left=[],right=[];
  // Round ends have vertical tangents at s=0 and ease into parallel
  // sides. The kerb beside the pocket retreats only after the paint ends.
  const bay=Math.max(3.4,3.8+offset),rim=Math.min(opposite-other.half,2*nose-bay+.5),taper=turn?Math.min(length,end-12):length;
  if (rim-bay<2 || rim-nose<.8) return;
  const n=Math.ceil(end);
  for (let i=0;i<=n;i++) {
    const s=end*(i/n)**2;
    const flare=Math.sqrt(1-Math.max(0,1-s/14)**2);
    const l=nose+(bay-nose)*flare+(near-bay)*ease((s-taper)/(end-taper));
    const r=nose+(rim-nose)*flare+(far-rim)*ease(s/end);
    left.push(at(s,l));
    if (i) right.push(at(s,r));
  }
  // Keep short chords through the hairpin. The default paint spacing
  // would cut through its kerb instead of wrapping around the tip.
  const outer=[...left.reverse(),...right],line=offsetLine(outer,.35);
  const k=Math.ceil(Math.sqrt(2/end)*n),yellow=[line.slice(0,n-k+1)];
  for (let i=n-k;i<n+k;i++) yellow.push([line[i],line[i+1]]);
  yellow.push(line.slice(n+k));
  const station=arrowStation(level,length);
  const arrow=station && {origin:at(station+2,(bay+offset)/2),dx,dz};
  return {start:back.s,outer,
    fill:middle(tones)>18?'gravel':'concrete',
    seam:{outer:[at(end-.1,near),at(end+2.5,near),at(end+2.5,far),at(end-.1,far)]},
    pavement:{outer:[at(-2,-1),at(end,-1),at(end,11),at(-2,11)]},
    paint:{guides,lines:yellow,bars:[],arrow}};
}
