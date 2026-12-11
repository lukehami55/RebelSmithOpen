// Road kit evidence: longitudinal paint tracks. Peaks found station by station are linked along the corridor into
// tracks; each track is then re-measured ALONG ITSELF (following its own offset, max-pooled +-0.15 m across) over a
// long window, which gives far steadier evidence for "solid vs broken" (MUTCD 3A.06 broken line = 10 ft dash on a
// 40 ft cycle; 3B.04 dotted extension 3 ft on 12 ft) and for colour than a short fixed-offset window. Tracks are
// EVIDENCE ONLY: they re-score peaks (fill, yel, q); no geometry is ever taken from them.

const LINK=0.35;      // max lateral step between stations (m)
const WIN=12;         // half window along the track for fill / period measures (m)

/** Link peaks of consecutive observations into tracks. Mutates obs[k].peaks[j].track. Returns tracks [{id, pts:[[s,u,q,yel,k,j]]}] */
export function linkTracks(obs) {
  const tracks=[];
  let prev=[];   // [{tr, u}]
  for (let k=0;k<obs.length;k++) {
    const o=obs[k],cur=[];
    if (!o.peaks || o.zone) {prev=[];continue;}
    const used=new Set();
    // strongest peaks first claim their continuation
    const order=o.peaks.map((p,j)=>j).sort((a,b)=>o.peaks[b].q-o.peaks[a].q);
    for (const j of order) {
      const p=o.peaks[j];if (p.q<=0) continue;
      let best=null,bd=LINK;
      for (const c of prev) if (!used.has(c.tr)) {const d=Math.abs(c.u-p.u);if (d<bd) {bd=d;best=c;}}
      let tr;
      if (best) {tr=best.tr;used.add(tr);} else {tr={id:tracks.length,pts:[]};tracks.push(tr);}
      tr.pts.push([o.s,p.u,p.q,p.yel,k,j]);p.track=tr.id;
      cur.push({tr,u:p.u});
    }
    prev=cur;
  }
  return tracks;
}

/** Measure each track along itself. ev: Evidence, A: alignment. Adds per-point fill and period scores, and the
 *  track's colour; then writes robust fill / yel back into the peaks. */
export function measureTracks(ev,A,obs,tracks) {
  for (const tr of tracks) {
    if (tr.pts.length<3) continue;
    const P=tr.pts,s0=P[0][0],s1=P[P.length-1][0];
    const uAt=s=>{let i=1;while (i<P.length-1 && P[i][0]<s) i++;const a=P[i-1],b=P[i];const f=(s-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,f));};
    // along-track paint, 0.25 m steps, max over +-0.15 m across
    const ds=0.25,n=Math.floor((s1-s0+2*WIN)/ds)+1,sv=new Float32Array(n),vv=new Float32Array(n);
    for (let i=0;i<n;i++) {
      const s=s0-WIN+i*ds,u=uAt(Math.max(s0,Math.min(s1,s)));let m=0;
      for (const du of [-0.15,0,0.15]) {const [x,z]=A.off(s,u+du);m=Math.max(m,ev.paint(x,z));}
      sv[i]=s;vv[i]=m;
    }
    // colour: q-weighted mean of the peaks' yellow, smoothed per point over the window below
    for (const pt of P) {
      const [s]=pt;
      const i0=Math.max(0,Math.round((s-WIN-(s0-WIN))/ds)),i1=Math.min(n-1,Math.round((s+WIN-(s0-WIN))/ds));
      // lit threshold relative to the robust max of this window
      const w=Array.from(vv.subarray(i0,i1+1)).sort((a,b)=>b-a);
      const mx=w[Math.min(w.length-1,Math.floor(w.length*0.05))];
      let lit=0;for (let i=i0;i<=i1;i++) if (vv[i]>0.5*mx) lit++;
      const fill=(i1>=i0)?lit/(i1-i0+1):0;
      // broken-line periodicity: best phase contrast for the 40 ft and 50 ft cycles (10 ft dash)
      let per=0;
      for (const cyc of [12.19,15.24]) for (let ph=0;ph<cyc;ph+=0.5) {
        let on=0,no=0,off=0,nf=0;
        for (let i=i0;i<=i1;i++) {const m=((sv[i]-ph)%cyc+cyc)%cyc;if (m<3.05) {on+=vv[i];no++;} else {off+=vv[i];nf++;}}
        if (no && nf && mx>0) per=Math.max(per,(on/no-off/nf)/mx);
      }
      pt.push(fill,per,mx);   // pts[6]=fill, [7]=per, [8]=window max
    }
    let ys=0,qs=0;for (const pt of P) {ys+=pt[3]*pt[2];qs+=pt[2];}
    tr.yel=qs?ys/qs:0;tr.len=s1-s0;
  }
  // write back: a peak's fill / colour come from its track where the track is long enough
  for (const tr of tracks) {
    if (tr.pts.length<3) continue;
    for (const pt of tr.pts) {
      const p=obs[pt[4]].peaks[pt[5]];
      const fill=pt[6],per=pt[7];
      // broken when the periodic contrast is clear; solid when lit most of the window
      p.fill=per>0.45 && fill<0.6?Math.min(fill,0.35):fill>0.7?Math.max(fill,0.8):fill;
      p.yel=0.4*p.yel+0.6*tr.yel;
      p.trackLen=tr.len;
    }
  }
  // isolated short tracks (one or two stations) are weak evidence
  for (const tr of tracks) if (tr.pts.length<3) for (const pt of tr.pts) {const p=obs[pt[4]].peaks[pt[5]];p.q*=0.6;p.trackLen=0;}
}
