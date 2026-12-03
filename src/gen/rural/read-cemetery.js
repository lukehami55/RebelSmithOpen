import {segmentDistance} from '../recreation/geometry.js';
import {decide} from '../../world/feature-evidence.js';
import {inside,sampleLight,subset} from './layout.js';

// Isolated pale peaks on turf, then a repeated displacement. Pavement, mottled tree
// crowns and uniform grass have no regularly spaced bright centres.
export function stoneGrid(light,x,z) {
  const dots=[],step=.7,N=21,vals=new Float32Array(N*N);
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) vals[j*N+i]=light(x+(i-10)*step,z+(j-10)*step);
  for (let j=2;j<N-2;j++) for (let i=2;i<N-2;i++) {
    const k=j*N+i,v=vals[k],near=[vals[k-1],vals[k+1],vals[k-N],vals[k+N]],surround=(vals[k-2]+vals[k+2]+vals[k-2*N]+vals[k+2*N])*.25;
    if (v>82 && v>surround+9 && near.every(q=>q<=v) && v>vals[k-1] && v>vals[k-N] && Math.max(v-vals[k-2],v-vals[k+2])>7 && Math.max(v-vals[k-2*N],v-vals[k+2*N])>7) dots.push([i*step,j*step,v,v-surround]);
  }
  if (dots.length<5 || dots.length>57) return {dots:dots.length,confidence:0};
  const votes=new Map();
  for (let a=0;a<dots.length;a++) for (let b=a+1;b<dots.length;b++) {
    let dx=Math.round((dots[b][0]-dots[a][0])/step),dz=Math.round((dots[b][1]-dots[a][1])/step);
    if (dx<0 || !dx && dz<0) {dx=-dx;dz=-dz;}
    const spacing=step*Math.hypot(dx,dz);if (spacing<1.3 || spacing>4.65) continue;
    const key=dx*16+dz+7;let v=votes.get(key);
    if (!v) {v={pairs:0,spacing,yaw:Math.atan2(dx,dz)};votes.set(key,v);}v.pairs++;
  }
  const peaks=[...votes.values()].sort((a,b)=>b.pairs-a.pairs || a.spacing-b.spacing);
  const best=peaks[0] ?? {pairs:0,spacing:2.4,yaw:0};
  best.score=best.pairs/dots.length;
  const cross=peaks.find(q=>Math.abs(Math.cos(q.yaw-best.yaw))<.42);
  const bright=dots.filter(p=>p[2]>150).length/dots.length;
  // Rows of pale marble often mix into a dark lawn in half-metre pixels. Find a
  // coherent phase along both axes, allowing sub-pixel error in the displacement vote.
  let grid=null;
  if (dots.length>=12 && best.pairs>=3) for (const q of peaks.slice(0,1)) {
    const yaw=q.yaw,s=Math.sin(yaw),c=Math.cos(yaw);
    const fit=(u,v)=>{
      const samples=dots.map(p=>p[0]*u+p[1]*v);
      let bestPower=0,spacing=0;
      for (let d=1.65;d<4.3;d+=.22) {
        let re=0,im=0;const freq=2*Math.PI/d;
        for (const a of samples) {re+=Math.cos(a*freq);im+=Math.sin(a*freq);}
        const power=(re*re+im*im)/(samples.length**2);
        if (power>bestPower) {bestPower=power;spacing=d;}
      }
      return [bestPower,spacing];
    };
    const [along,plot]=fit(s,c),[across,row]=fit(c,-s),score=Math.min(along,across);
    if (!grid || score>grid.score) grid={score,yaw,plot,row};
  }
  const relative=dots.filter(p=>p[3]>13 && p[2]>85).length/dots.length;
  return {...best,dots:dots.length,bright,relative,grid,cross:cross?.pairs/dots.length || 0,confidence:best.score};
}
export function readCemetery(tile,p) {
  const win=subset(p.box,tile.bounds.map((v,k)=>v+(k<2?-12:12))),out=[],light=sampleLight(tile.imagery);
  const military=/national cemetery|veterans|military/i.test(p.name ?? '') || p.raw?.cemetery==='military';
  const paths=[...(tile.vectors.paths ?? []),...(tile.vectors.roads ?? []).filter(r=>r.cls==='service')];
  const near=[];
  for(const p of paths) for(let i=1;i<p.points.length;i++){
    const a=p.points[i-1],b=p.points[i];
    const box=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
    if(box[2]>=win[0]-90 && box[0]<=win[2]+90 && box[3]>=win[1]-90 && box[1]<=win[3]+90)near.push({a,b,box,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])});
  }
  for (let z=Math.floor(win[1]/40)*40;z<win[3];z+=40) for (let x=Math.floor(win[0]/40)*40;x<win[2];x+=40) {
    const cx=x+20,cz=z+20;if (!inside(p,cx,cz)) continue;
    const section=subset([x,z,x+40,z+40],win);
    const interior=[p.outer,...(p.holes ?? [])].every(ring=>ring.every((b,i)=>{
      const a=ring[(i+ring.length-1)%ring.length];
      return Math.max(a[0],b[0])<section[0]-5 || Math.min(a[0],b[0])>section[2]+5 || Math.max(a[1],b[1])<section[1]-5 || Math.min(a[1],b[1])>section[3]+5;
    }));
    if ([...(tile.vectors.water??[]),...(tile.vectors.woods??[])].some(q=>inside(q,cx,cz))) continue;
    // A burial section has mottled turf or stone and shadow. Large expanses of
    // smooth lawn, water and unused bare earth do not support inferred rows.
    const levels=[],green=[];
    for (const u of [-10,0,10]) for(const v of [-10,0,10]){
      const l=light(cx+u,cz+v),n=tile.imagery?.ndvi(cx+u,cz+v);
      if(Number.isFinite(l))levels.push(l);if(n!=null)green.push(n);
    }
    levels.sort((a,b)=>a-b);green.sort((a,b)=>a-b);
    if(levels.length>=6 && (!military && levels.at(-2)-levels[1]<6 || levels.at(-2)<45 || green.length && green.at(-2)<.045))continue;
    const grid=tile.imagery && military?stoneGrid(light,cx,cz):{confidence:0,dots:0};

    let yaw=0,nearest=60;
    for (const {a,b,box,yaw:turn} of near) {
      if (cx<box[0]-nearest || cx>box[2]+nearest || cz<box[1]-nearest || cz>box[3]+nearest) continue;
      const d=segmentDistance(cx,cz,a,b);
      if (d<nearest) {nearest=d;yaw=turn;}
    }
    if (grid.confidence>.43 && grid.cross>.22) yaw=grid.yaw;
    const coherent=grid.grid && grid.grid.score>(military?.18:.33) && grid.relative>.58;
    const veteran=military && (grid.dots>=4 || levels.length===0) || grid.confidence>.32 && grid.cross>.20 && grid.bright>.44 && grid.dots>=8 || coherent && (military || grid.bright>.42);
    if (veteran && coherent) yaw=grid.grid.yaw;
    decide(tile,'burials',`${p.id}|${x},${z}`,`${veteran} ${yaw.toFixed(2)}`);
    out.push({id:p.id,shape:p,box:section,interior,yaw,veteran,plot:veteran?Math.max(2.35,Math.min(3,coherent?grid.grid.plot:2.35)):3.25,row:veteran?Math.max(3.2,Math.min(4,coherent?grid.grid.row:3.2)):5.4,confidence:Math.max(.5,grid.confidence),era:p.raw?.start_date?.slice(0,4),density:veteran?.98:.72});
  }
  return out;
}
