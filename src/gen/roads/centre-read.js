// Does the photograph show a lane in the middle of a two-way street? One pixel says little: at NAIP's half metre a yellow line stands a
// few hundredths above the asphalt. Followed along a street and added up it is plain: two yellow lines a lane apart in place of one, a
// strip between them that few tyres have darkened, pavement a lane wider than the lanes counted, on a road busy enough to want it.
// centreOdds weighs those (weights: centre-weights.js, a logistic fit to 2100 street pieces in 164 places across the country whose
// middle is surveyed, or was looked at) and gives the chance of a lane there, or null where there is too little to see.
import {samples} from '../../core/line.js';
import {MEAN,SPREAD,WEIGHT} from './centre-weights.js';

const CELL=.25,C=113,MID=56,RUN=8,APART=[1.5,1.75,2,2.25,2.5],WANDER=12,SIDE=25;
const RANKS={trunk:7,primary:6,secondary:5,tertiary:4,unclassified:3};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

const small=new Float64Array(16);
/** The middle value of the first n of `small`, which it sorts. */
function middle(n) {
  for (let i=1;i<n;i++) {const v=small[i];let j=i;while (j && small[j-1]>v) {small[j]=small[j-1];j--;}small[j]=v;}
  return n&1?small[n>>1]:(small[(n>>1)-1]+small[n>>1])/2;
}
/** A profile less its own running median over 15 cells: what stands out in it, narrower than a lane. */
function standing(row) {
  const out=new Float64Array(C);
  for (let k=-7;k<=7;k++) small[k+7]=row[Math.max(0,k)];
  for (let j=0;;) {
    out[j]=row[j]-middle(15);
    if (++j===C) return out;
    // One value leaves the window and one comes: the rest stay sorted.
    const old=row[Math.max(0,j-8)];
    let i=0;
    while (small[i]!==old) i++;
    small[i]=row[Math.min(C-1,j+7)];
  }
}
/** The way across the windows that scores best: it may wander 3 m from the mapped line, a little at a time. [cells, mean score] */
function follow(score) {
  const n=score.length,from=[],lo=MID-WANDER;
  let V=null;
  for (let i=0;i<n;i++) {
    const next=new Float64Array(SIDE),back=new Int32Array(SIDE);
    for (let k=0;k<SIDE;k++) {
      let best=0,at=0;
      if (V) {best=-Infinity;for (let j=0;j<SIDE;j++) {const v=V[j]-Math.abs(k-j)*.06;if (v>best) {best=v;at=j;}}}
      next[k]=score[i][lo+k]-.12*Math.abs(k-WANDER)*CELL+best;back[k]=at;
    }
    from.push(back);V=next;
  }
  let k=0;
  for (let j=1;j<SIDE;j++) if (V[j]>V[k]) k=j;
  const path=[],total=V[k]/n;
  for (let i=n-1;i>=0;i--) {path[i]=k+lo;k=from[i][k];}
  return [path,total];
}

/** What the photograph shows along a line, as numbers (order: centre-weights.js), or null. points: the stretch of the street that is read. */
export function centreSigns(points,imagery,{lanes=1,cls,aadt=0}) {
  if (!imagery?.color) return null;
  const rows=samples(points,1),n=Math.min(30,Math.floor(rows.length/RUN));
  if (n<4) return null;
  // The fit knows one photograph alone. On another service's, or the mosaic that stands in for all of them, it would guess: it says nothing.
  if (imagery.preferred) for (let i=0;i<n*RUN;i+=RUN) if (!imagery.preferred(rows[i].x,rows[i].z)) return null;
  const L=[],Y=[],N=[],light=[],c=[0,0,0],lum=new Float64Array(RUN*C),yel=new Float64Array(RUN*C);
  let seen=0;
  for (let i=0;i<n;i++) {
    const usual=new Float64Array(C),g=new Float64Array(C);
    for (let a=0;a<RUN;a++) {
      const p=rows[i*RUN+a];
      for (let j=0,k=a*C;j<C;j++,k++) {
        const o=(j-MID)*CELL,had=imagery.color(p.x-p.dz*o,p.z+p.dx*o,c);
        if (had) seen++;
        lum[k]=had?(c[0]+c[1]+c[2])/3:0;yel[k]=had?(c[0]+c[1])/2-c[2]:0;
      }
    }
    for (let j=0;j<C;j++) {
      const o=(j-MID)*CELL;
      for (let a=0;a<RUN;a+=2) {const p=rows[i*RUN+a];small[a>>1]=imagery.ndvi(p.x-p.dz*o,p.z+p.dx*o) ?? -1;}
      g[j]=middle(4);
      for (let a=0;a<RUN;a++) small[a]=lum[a*C+j];
      usual[j]=middle(RUN);
    }
    const road=usual.slice(MID-12,MID+13).sort()[12],scale=100/Math.max(road,40);
    // Cars and arrows are not the pavement: only what is about as light as the rest of its strip counts.
    const l=new Float64Array(C),y=new Float64Array(C);
    for (let j=0;j<C;j++) {
      let sl=0,sy=0,w=.001;
      for (let k=j;k<RUN*C;k+=C) if (Math.abs(lum[k]-usual[j])<.16*road) {sl+=lum[k];sy+=yel[k];w++;}
      l[j]=sl/w*scale;y[j]=sy/w*scale;
    }
    L.push(l);Y.push(y);N.push(g);light.push(road);
  }
  if (seen<.8*n*RUN*C) return null;
  const good=N.map((g,i)=>light[i]>45 && Math.max(...g.slice(MID-10,MID+11))<.12?1:0),lit=good.reduce((a,b)=>a+b,0);
  const H=Y.map(row=>{const s=standing(row);return s.map((v,j)=>clamp((s[Math.max(0,j-1)]+v+s[Math.min(C-1,j+1)])/3,-2.5,2.5));});
  const B=L.map(row=>standing(row).map(v=>clamp(v,-12,12))),G=H.map((h,i)=>h.map(v=>v*good[i]));
  // The best pair of yellow lines, and the best single one.
  let pair=null;
  for (const h of APART) {
    const k=h/CELL,[path,v]=follow(G.map(r=>r.map((m,j)=>{const a=r[j+k] ?? 0,b=r[j-k] ?? 0;return (a+b)/2+.5*Math.min(a,b)-.5*m;})));
    if (!pair || v>pair.v) pair={path,v,h};
  }
  const {path,v,h}=pair,[one,vn]=follow(G.map(r=>r.map(m=>m*1.5)));
  const at=(P,p,d)=>P.map((r,i)=>r[clamp(p[i]+Math.sign(d)*Math.round(Math.abs(d)/CELL),0,C-1)]);
  // The mean of a measure over the lit windows, and how surely it is not nothing.
  const sure=list=>{
    const s=list.filter((_,i)=>good[i]);
    if (s.length<3) return [0,0];
    const m=s.reduce((a,b)=>a+b,0)/s.length;
    return [m,m/(Math.sqrt(s.reduce((a,b)=>a+(b-m)**2,0)/(s.length-1)/s.length)+.12)];
  };
  const with2=(a,b,f)=>a.map((q,i)=>f(q,b[i])),sum=(...lists)=>lists[0].map((_,i)=>lists.reduce((a,l)=>a+l[i],0));
  const l=at(H,path,-h),r=at(H,path,h),m=at(H,path,0),sl=sure(l),sr=sure(r);
  const band=sum(...[-1,-.5,0,.5,1].map(d=>at(L,path,d))),flank=sum(...[-1,1].flatMap(s=>[.75,1.25,1.75,2.25].map(d=>at(L,path,s*(h+d)))));
  const out=[...sure(with2(with2(l,r,Math.min),m,(a,b)=>a-b)),...sure(with2(with2(l,r,(a,b)=>(a+b)/2),m,(a,b)=>a-b)),...sure(m),...sl,...sr,Math.min(sl[1],sr[1]),
    ...sure(with2(band,flank,(a,b)=>clamp(a/5-b/8,-20,20))),...sure(at(H,one,0)),...sure(with2(at(B,path,-h-3.4),at(B,path,h+3.4),(a,b)=>a+b)),
    ...sure(with2(with2(at(B,path,-h),at(B,path,h),Math.min),at(B,path,0),(a,b)=>a-b))];
  // How far to the plants either side.
  const mean=path.reduce((a,b)=>a+b,0)/n,c0=Math.floor(mean+.5),total=lit+.001,plant=j=>N.reduce((a,g,i)=>a+g[j]*good[i],0)/total;
  const [e0,e1]=[1,-1].map(s=>{let k=8;while (c0+s*k>=0 && c0+s*k<C && k<48 && plant(c0+s*k)<.1) k++;return k*CELL;});
  out.push(v,vn,v-vn,h,e0+e1,Math.min(e0,e1),Math.max(e0,e1),lit/n,Math.log(n*RUN),(mean-MID)*CELL);
  out.push(lanes===1?1:0,lanes===2?1:0,lanes>=3?1:0,RANKS[cls] ?? 3,aadt?Math.log(aadt):8.7,e0+e1-6.8*lanes,aadt?0:1);
  for (const [P,less] of [[H,0],[B,0],[L,100]]) {
    const across=d=>at(P,path,d).reduce((a,q,i)=>a+(q-less)*good[i],0)/total;
    for (let d=0;d<=8;d+=.5) out.push((across(d)+across(-d))/2);
  }
  return out;
}

/** The chance (0 to 1) that a lane lies in the middle of the street, or null where the photograph cannot say. */
export function centreOdds(points,imagery,road) {
  const x=centreSigns(points,imagery,road);
  if (!x) return null;
  let t=WEIGHT[x.length];
  for (let i=0;i<x.length;i++) t+=clamp((x[i]-MEAN[i])/SPREAD[i],-4,4)*WEIGHT[i];
  return 1/(1+Math.exp(-t));
}
