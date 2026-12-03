// Read: fits the bare ground of a diamond as one shape. Soil and turf are told apart best when both stand far from each other and
// neither is a scrap, so a disc too big, too small or half off the dirt scores below one that lies on it.
import {insideShape,makeFrame} from './geometry.js';
import {patch} from './evidence.js';

export const HOME=3.96;
/** Bases a disc of this radius is laid out for. */
export const baseOf=arc=>arc>25.4?27.43:arc>20.6?21.34:18.29;
const SQ=Math.SQRT2;

/** Cells about a corner: [u,v,soil,tone] with u along the bisector, the score standardised over the field. */
export function soilCells(tile,shapes,corner) {
  const off=30,f=makeFrame(corner.x+corner.bx*off,corner.z+corner.bz*off,corner.bx,corner.bz),p=patch(tile,f,46,46,1);
  if (!p) return null;
  const use=[],lum=[],ndvi=[],warm=[];
  for (let o=0;o<p.n;o++) {
    const u=p.u(o%p.cols),v=p.v(Math.floor(o/p.cols)),x=f.x+f.ux*u-f.uz*v,z=f.z+f.uz*u+f.ux*v;
    // Far outfield says nothing about the infield; the same cells judge every template.
    if (Number.isNaN(p.lum[o]) || u+off>66 || u+off<-10 || !shapes.some(s=>insideShape(x,z,s))) continue;
    use.push([u+off,v]);lum.push(p.lum[o]);ndvi.push(p.ndvi[o]);warm.push(p.rgb[o*3]-p.rgb[o*3+1]);
  }
  if (use.length<700) return null;
  // Crowns and their shade are neither soil nor turf.
  const dim=lum.slice().sort((a,b)=>a-b)[Math.floor(lum.length*.6)]*.74;
  for (let k=use.length-1;k>=0;k--) if (lum[k]<dim) for (const list of [use,lum,ndvi,warm]) {list[k]=list.at(-1);list.pop();}
  if (use.length<500) return null;
  const standard=list=>{
    const s=list.slice().sort((a,b)=>a-b),lo=s[Math.floor(s.length*.2)],hi=s[Math.floor(s.length*.95)],mid=(lo+hi)/2,half=Math.max(1e-6,(hi-lo)/2);
    return list.map(v=>Math.max(-1.6,Math.min(1.6,(v-mid)/half)));
  };
  const a=standard(lum),b=standard(ndvi),c=standard(warm),out=new Float32Array(use.length*4);
  // Worn turf lies between: the level that parts the two best decides which side it falls on.
  const score=a.map((v,k)=>v*.8-b[k]+c[k]*.5),level=partAt(score);
  use.forEach(([u,v],k)=>{out[k*4]=u;out[k*4+1]=v;out[k*4+2]=Math.max(-1,Math.min(1,(score[k]-level)/.55));out[k*4+3]=a[k]-b[k]*.4;});
  return {cells:out,frame:f,off,patch:p};
}

/** The value that parts a list into two groups most unlike one another. */
export function partAt(list) {
  const s=list.slice().sort((a,b)=>a-b),n=s.length,total=s.reduce((a,b)=>a+b,0);
  let sum=0,best=-1,at=s[n>>1];
  for (let k=0;k<n-1;k++) {
    sum+=s[k];
    const p=(k+1)/n;
    // Dirt is neither a sliver of a field nor most of it.
    if (p<.4 || p>.93) continue;
    const gain=p*(1-p)*((total-sum)/(n-k-1)-sum/(k+1))**2;
    if (gain>best) {best=gain;at=(s[k]+s[k+1])/2;}
  }
  return at;
}

/** 1 soil, 0 turf at (x,y): x from home along the axis. t: {arc, disc (its middle from home), foul, grass (side of the grass square or 0)} */
export function bare(x,y,t) {
  if (x*x+y*y<HOME*HOME) return 1;
  const ay=y<0?-y:y,q=x-t.disc,r=q*q+y*y;
  if (r>t.arc*t.arc || ay>x+t.foul*SQ) return 0;
  if (t.grass) {
    const half=t.grass*SQ/2;
    if (Math.abs(x-half)+ay<half-1.6 && (x-t.disc)*(x-t.disc)+y*y>7.5) return 0;
  }
  return 1;
}

/** How cleanly a template parts the cells: difference of means, weighed by how evenly it parts them, and how sharply the disc ends. */
export function parting(cells,t,stride=1) {
  const c=Math.cos(t.turn),s=Math.sin(t.turn),{d,e,arc,disc}=t,foul=t.foul*SQ,arc2=arc*arc,home2=HOME*HOME,grass=Boolean(t.grass),half=t.grass*SQ/2,lawn=half-1.6;
  // The ring about the disc's edge that tells how sharply it ends: its radii squared (a little wide, then judged exactly).
  const lo=(arc-3.2)*(arc-3.2)-.01,hi=(arc+3.2)*(arc+3.2)+.01,hop=4*stride,end=cells.length;
  let a=0,an=0,b=0,bn=0,i=0,ic=0,o=0,oc=0;
  for (let k=0;k<end;k+=hop) {
    const u=cells[k]-d,v=cells[k+1]-e,x=u*c+v*s,y=v*c-u*s,ay=y<0?-y:y,yy=y*y,q=x-disc,r2=q*q+yy;
    // `bare`, in line.
    let soil=true;
    if (!(x*x+yy<home2)) {
      if (r2>arc2 || ay>x+foul) soil=false;
      else if (grass) {const g=x-half;if ((g<0?-g:g)+ay<lawn && r2>7.5) soil=false;}
    }
    if (soil) {a+=cells[k+2];an++;} else {b+=cells[k+2];bn++;}
    if (r2>lo && r2<hi && x>ay+3) {
      const r=Math.sqrt(r2)-arc;
      if (r>-3.2 && r<3.2) {if (r<-.4) {i+=cells[k+3];ic++;} else if (r>.4) {o+=cells[k+3];oc++;}}
    }
  }
  if (an*stride<160 || bn*stride<160) return -9;
  const n=an+bn;
  return (a/an-b/bn)*Math.sqrt(an*bn)/n*2+(ic && oc?(i/ic-o/oc)*.5:0);
}

const STEPS=[['d',3],['e',2.5],['arc',2.2],['disc',2],['foul',1.4],['turn',.06],['grass',2.6]];
const LIMIT={d:[-4,24],e:[-9,9],arc:[11.5,32],disc:[9.5,21],foul:[.4,7.5],turn:[-.09,.09],grass:[16,29]};
/** Best fit at one corner: {d,e,turn,arc,disc,foul,grass,q} or null. */
export function fitInfield(cells,{most=32}={}) {
  let best=null;
  const starts=[];
  for (const [arc,disc,grass] of [[15.2,13,0],[18.3,13,0],[21.3,15,0],[28.6,18.4,0],[28.9,18.4,27.43],[20,14.4,21.34],[16.5,12.6,18.29],[24.5,16.8,26]]) if (arc<=most) for (const d of [2,8,14]) starts.push({d,e:0,turn:0,arc,disc,foul:1.8,grass});
  const ranked=starts.map(t=>({...t,q:parting(cells,t,3)})).sort((a,b)=>b.q-a.q).slice(0,9);
  for (const start of ranked) {
    let t={...start,q:parting(cells,start,2)};
    for (let scale=1;scale>.16;scale*=.5) for (let round=0;round<2;round++) for (const [key,step] of STEPS) {
      if (key==='grass' && !t.grass) continue;
      for (const k of [-1,1]) {
        const value=Math.max(LIMIT[key][0],Math.min(LIMIT[key][1],t[key]+k*step*scale));
        if (key==='arc' && value>most) continue;
        const next={...t,[key]:value},q=parting(cells,next,scale>.4?2:1);
        if (q>t.q+.0005) t={...next,q};
      }
    }
    t.q=parting(cells,t)-Math.abs(t.turn)*.5-Math.abs(t.e)*.004;
    if (!best || t.q>best.q) best=t;
  }
  return best;
}
