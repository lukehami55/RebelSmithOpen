// Intersect entire planting rows with the parcel, its holes and other mapped uses.
// Partition into lengths only after clipping. One block lattice serves every tile.
import {CROP_BEDS,bedLength} from '../vegetation/crop-forms.js';
import {boxRing,inside,owns,put,touches,unit,unitAt} from './layout.js';
import {ROWS} from './read-field.js';

// Bucket an edge into only the planting rows it actually crosses. A detailed
// photo boundary can contain hundreds of vertices; most lie far from any
// particular row. The half-open edge rule also handles horizontal vertices.
function crossings(rings,first,last,pitch,phase) {
  const rows=Array.from({length:last-first+1},()=>[]);
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    let a=ring[j],b=ring[i];if(a[0]>b[0])[a,b]=[b,a];
    const from=Math.max(first,Math.ceil((a[0]-phase)/pitch)),to=Math.min(last,Math.ceil((b[0]-phase)/pitch)-1);
    if(from>to)continue;
    const slope=(b[1]-a[1])/(b[0]-a[0]);
    for(let k=from;k<=to;k++)rows[k-first].push(a[1]+(k*pitch+phase-a[0])*slope);
  }
  for(const row of rows)row.sort((a,b)=>a-b);
  return rows;
}
function plantingRows(field,blocks,first,last,pitch,phase) {
  const rows=crossings(field,first,last,pitch,phase),blocked=rows.map(()=>[]);
  for(const b of blocks){
    const cuts=crossings(b,first,last,pitch,phase);
    for(let i=0;i<cuts.length;i++)for(let j=1;j<cuts[i].length;j+=2)blocked[i].push([cuts[i][j-1]-.35,cuts[i][j]+.35]);
  }
  return rows.map((ends,i)=>{
    const open=[],closed=blocked[i].sort((a,b)=>a[0]-b[0]);
    for(let j=1;j<ends.length;j+=2){
      let left=ends[j-1]+.28;const right=ends[j]-.28;
      for(const [l,h] of closed){
        if(h<=left)continue;if(l>=right)break;
        if(l>left)open.push([left,l]);
        left=Math.max(left,h);if(left>=right)break;
      }
      if(left<right)open.push([left,right]);
    }
    return open;
  });
}
export function fieldRuns(r,obs,tile,{crop,yaw,across,along,height,trellis,gap,obstacles}) {
  const vine=crop==='vineyard',n=vine?4:ROWS[crop] ?? 6,c=Math.cos(yaw),s=Math.sin(yaw);
  const uv=([x,z])=>[c*x-s*z,s*x+c*z],project=p=>[p.outer,...(p.holes ?? [])].map(r=>r.map(uv));
  const window=boxRing(obs.box).map(uv);
  const lo=Math.min(...window.map(q=>q[0]))-across*n/2,hi=Math.max(...window.map(q=>q[0]))+across*n/2;
  const start=Math.min(...window.map(q=>q[1]))-along,end=Math.max(...window.map(q=>q[1]))+along;
  // Reuse narrow grain blades and tall stalks with the crop-specific
  // height, pitch and leaf tint. Both headlands and bundles use that form.
  const form=crop==='rice'?'grain':crop==='sugarcane'?'sorghum':crop;
  const bed=CROP_BEDS[form],tint=obs.tint??[1,1,1];
  const scale=bed?[across/bed[1],height/bed[0],1/bedLength(crop,bed[1],bed[2])]:null;
  function place(x,z,turn,len,single) {
    if (!owns(obs.box,x,z) || gap && unitAt(tile?.origin,x,z,11)<gap) return;
    const foot=[single?across*.55:across*(n-.55),len*.98];
    if (bed && !(vine && obs.dormant)) {
      const vigor=!vine && crop!=='hay' && !obs.dormant?tile.fieldSurface?.at(x,z) ?? 0:0;
      // Negative variants are annuals. Keep the observation separate from
      // the permanent tint so it can fade away at harvest.
      // Vines use positive width factors about each row's own root.
      // Narrow trellises are trained upright. Don't spread their leaves
      // across the walking aisle even if a long shadow darkened it.
      const variant=vine?Math.min(obs.block?.cover ?? .45,.35+across*.06)/.36:crop==='hay'?0:vigor-2;
      r.pieces.push({kind:'veg:'+form+(single?'End':''),x,z,yaw:turn,sx:scale[0],sy:scale[1],sz:len*scale[2],
        open:true,margin:.15,foot,h:height,tint,variant,extra:unitAt(tile?.origin,x,z,9)});
    }
    if (!bed || vine) {
      const kind=vine?(trellis==='double'?'vineDouble':'vine')+(single?'':'Block'):crop+(single?'End':unitAt(tile?.origin,x,z,9)<.5?'B':'');
      put(r,kind,x,z,turn,{sx:vine?(single?1:across/3):across,sy:height,sz:len,open:true,rowBundle:!vine,
        trellisRows:vine?(single?1:4):0,h:height,foot,margin:.15});
    }
  }
  const emit=(u,v,len,single)=>place(c*u+s*v || 0,-s*u+c*v || 0,yaw,len,single);
  if(obs.circle && !vine) {
    const {x,z,r:radius}=obs.circle,span=(radius-4)/Math.max(1,Math.round(radius/48));
    const near=Math.hypot(Math.max(obs.box[0]-x,0,x-obs.box[2]),Math.max(obs.box[1]-z,0,z-obs.box[3]));
    const far=Math.max(...boxRing(obs.box).map(([a,b])=>Math.hypot(a-x,b-z)));
    for(let ring=Math.max(1,Math.floor(near/(n*across)));ring*n*across<=Math.min(radius,far+n*across);ring++){
      const distance=(ring*n+(n%2?0:.5))*across,segments=Math.max(6,Math.round(Math.PI*2*distance/along)),length=2*distance*Math.sin(Math.PI/segments);
      for(let j=0;j<segments;j++){
        const angle=(j+.5)*Math.PI*2/segments,dx=Math.cos(angle),dz=Math.sin(angle),px=x+dx*distance,pz=z+dz*distance;
        if(px<obs.box[0]-n*across || px>obs.box[2]+n*across || pz<obs.box[1]-n*across || pz>obs.box[3]+n*across)continue;
        if(!inside(obs.shape,px,pz)||obstacles.some(p=>inside(p,px,pz)))continue;
        const turn=-angle;
        if(Math.abs(distance-Math.round(distance/span)*span)>n*across*.5+.4)place(px,pz,turn,length,false);
        else for(let k=0;k<n;k++){
          const off=(k-(n-1)/2)*across,d=distance+off;
          if(Math.abs(d-Math.round(d/span)*span)>.65)place(px+off*dx,pz+off*dz,turn,length*d/distance,true);
        }
      }
    }
    for(let d=span;d<=radius-3;d+=span){
      if(d<near-9 || d>far+9)continue;
      const steps=Math.max(24,Math.ceil(2*Math.PI*d/7));
      for(let j=0;j<steps;j++){
        const a=j*2*Math.PI/steps,b=(j+1)*2*Math.PI/steps,px=x+d*Math.cos((a+b)/2),pz=z+d*Math.sin((a+b)/2);
        if(px<obs.box[0]-5||px>obs.box[2]+5||pz<obs.box[1]-5||pz>obs.box[3]+5||!inside(obs.shape,px,pz)||obstacles.some(p=>inside(p,px,pz)))continue;
        r.paint.push({points:[[x+d*Math.cos(a),z+d*Math.sin(a)],[x+d*Math.cos(b),z+d*Math.sin(b)]],width:.62,color:'soil',wear:.18});
      }
    }
    return;
  }
  const begin=Math.ceil(lo/(across*n)),finish=Math.floor(hi/(across*n));
  if(begin>finish)return;
  const rowOffset=-Math.floor((n-1)/2),first=begin*n+rowOffset,last=finish*n+rowOffset+n-1,phase=obs.phase?.[0]??0;
  const blocks=obstacles.filter(p=>touches(p.box,obs.box,along+n*across)).map(project);
  const rows=plantingRows(project(obs.shape),blocks,first,last,across,phase);
  for(let i=begin;i<=finish;i++){
    const u=(i*n+(n%2?0:.5))*across+phase,offset=(i-begin)*n,lines=rows.slice(offset,offset+n);
    if(!lines.some(line=>line.length))continue;
    const common=lines.every(row=>row.length===1);
    const left=common?Math.max(...lines.map(row=>row[0][0])):Infinity;
    const right=common?Math.min(...lines.map(row=>row[0][1])):-Infinity;
    // Stagger the joins between row bundles. Both owners compute the same
    // cut from its lattice address, including on a clipped headland.
    const vary=bed && !vine && obs.fromLabels;
    const stagger=vary?(unit(i,0,61)-.5)*along:0;
    const cut=j=>j*along+(obs.phase?.[1]??0)+stagger+(vary?(unit(i,j,62)-.5)*along*.16:0);
    for (let j=Math.floor(start/along);j<=Math.ceil(end/along);j++) {
      const a=cut(j),b=cut(j+1);
      if (a>=left && b<=right || !common && lines.every(r=>r.some(q=>q[0]<=a && q[1]>=b))) {emit(u,(a+b)/2,b-a,false);continue;}
      lines.forEach((row,k)=>{for (const [l,h] of row) {
        const from=Math.max(a,l),to=Math.min(b,h);
        if (to-from>.65) emit(u+(k-(n-1)/2)*across,(from+to)/2,to-from,true);
      }});
    }
  }
}
