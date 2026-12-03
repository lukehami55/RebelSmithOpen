import {areaOf,convexHull,ringArea} from '../recreation/geometry.js';
import {inside,rect,sampleLight,subset} from './layout.js';

// Match the whole connected bright silhouette. Wings extend on both sides of the
// fuselage. The four gaps either side of the nose and tail distinguish it from a roof.
function silhouette(cells) {
  const hull=convexHull(cells),perimeter=hull.reduce((d,p,i)=>{const q=hull[(i+1)%hull.length];return d+Math.hypot(q[0]-p[0],q[1]-p[1]);},0);
  if (cells.length>(Math.abs(ringArea(hull))+perimeter/2+1)*.83) return null;
  let best=null;
  for (let k=0;k<24;k++) {
    const yaw=k*Math.PI/24,c=Math.cos(yaw),s=Math.sin(yaw);
    let left=Infinity,right=-Infinity,fore=-Infinity,aft=Infinity;
    const uv=cells.map(([x,z])=>{const u=x*c-z*s,v=x*s+z*c;left=Math.min(left,u);right=Math.max(right,u);fore=Math.max(fore,v);aft=Math.min(aft,v);return [u,v];});
    const width=right-left+1,length=fore-aft+1,mid=(left+right)/2;
    if (width<6.4 || width>57 || length<width*.56 || length>width*1.45) continue;
    const fill=cells.length/(width*length);
    if (fill<.12 || fill>.61) continue;
    let wingSum=0,wingCount=0;
    for (const [u,v] of uv) if (Math.abs(u-mid)>width*.27) {wingSum+=v;wingCount++;}
    if (!wingCount) continue;
    const wing=wingSum/wingCount;
    if (Math.min(fore-wing,wing-aft)<length*.19) continue;
    const reach=[0,0,0,0],quarters=[0,0,0,0];
    let spine=0,tail=0,nose=0;
    for (const [u,v] of uv) {
      const x=(u-mid)/width,z=(v-wing)/length;
      if (Math.abs(x)>.23 && Math.abs(z)<.15) reach[x>0?0:1]++;
      if (Math.abs(x)<.14 && Math.abs(z)>.14) reach[z>0?2:3]++;
      if (Math.abs(x)>.22 && Math.abs(z)>.20) quarters[(x>0?1:0)+(z>0?2:0)]++;
      if (Math.abs(x)<.16 || Math.abs(z)<.16) spine++;
      if (v<aft+length*.22 && Math.abs(x)>.08) tail++;
      if (v>fore-length*.22 && Math.abs(x)>.08) nose++;
    }
    if (Math.min(...reach)<Math.max(1,cells.length*.035) || Math.max(...quarters)>cells.length*.085) continue;
    const score=spine/cells.length-Math.max(...quarters)/cells.length;
    if (score<.75 || best && score<=best.score) continue;
    best={x:c*mid+s*wing,z:-s*mid+c*wing,span:width,yaw:yaw+(nose>tail?Math.PI:0),score,confidence:score};
  }
  return best;
}

// On a commercial stand the wings can be much darker than the white fuselage.
// Look for bilateral swept wings along a connected bright body with a narrow nose and tail.
function airliner(cells,lux) {
  if (cells.length<34 || cells.length>850) return null;
  let x=0,z=0;for (const p of cells) {x+=p[0];z+=p[1];}x/=cells.length;z/=cells.length;
  let xx=0,zz=0,xz=0;for (const p of cells) {xx+=(p[0]-x)**2;zz+=(p[1]-z)**2;xz+=(p[0]-x)*(p[1]-z);}
  const axis=Math.atan2(2*xz,zz-xx)/2;
  let best=null;
  for (const turn of [0,Math.PI/2]) for (const delta of [-.17,0,.17]) {
    const yaw=axis+turn+delta,c=Math.cos(yaw),s=Math.sin(yaw);
    for (const shift of [-4,0,4]) for (const r of [14,18,22]) {
      const cx=x+s*shift,cz=z+c*shift,L=(u,v)=>lux(cx+c*u+s*v,cz-s*u+c*v);
      const axial=[-.69,-.41,-.17,.17,.41,.69].map(v=>L(0,r*v)-Math.max(L(-3.5,r*v),L(3.5,r*v))).sort((a,b)=>a-b);
      if (axial[2]<15 || axial[4]<28) continue;
      for (const sign of [-1,1]) {
        let hits=0,total=0;
        for (const side of [-1,1]) for (const u of [.39,.59,.78]) {
          const v=-sign*(u-.23)*r*.55;
          const centre=Math.max(L(side*u*r,v-1.1),L(side*u*r,v),L(side*u*r,v+1.1));
          const edge=(L(side*u*r,v-4.4)+L(side*u*r,v+4.4))/2;
          if (centre-edge>13) {hits++;total+=centre-edge;}
        }
        if (hits<5) continue;
        const score=(Math.min(axial[3],65)+total/6)/100;
        if (score>.38 && (!best || score>best.score)) best={x:cx,z:cz,span:r*2,yaw:yaw+(sign<0?Math.PI:0),score,confidence:Math.min(.98,score)};
      }
    }
  }
  return best;
}

export function aircraft(tile,shape) {
  const [w,n,e,s]=subset(shape.box,tile.bounds);
  if (w>=e || n>=s) return [];
  // Read the full wing outline even when its centre falls beside a tile edge.
  const halo=subset(shape.box,tile.bounds.map((v,i)=>v+(i<2?-32:32)));
  const x0=Math.floor((halo[0]-12)/16)*16,z0=Math.floor((halo[1]-12)/16)*16;
  const cols=Math.ceil(halo[2])-x0+13,rows=Math.ceil(halo[3])-z0+13,light=sampleLight(tile.imagery);
  const pixels=new Uint8Array(cols*rows),mask=new Uint8Array(pixels.length),large=areaOf(shape)>30000;
  const rowsOfCuts=new Map(),rings=[shape.outer,...(shape.holes ?? [])];
  const onApron=(x,z)=>{
    let cuts=rowsOfCuts.get(z);
    if (!cuts) {
      cuts=[];
      for (const ring of rings) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const a=ring[j],b=ring[i];if ((a[1]>z)!==(b[1]>z)) cuts.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
      }
      cuts.sort((a,b)=>a-b);rowsOfCuts.set(z,cuts);
    }
    for (let i=1;i<cuts.length;i+=2) if (x>=cuts[i-1] && x<cuts[i]) return true;
    return false;
  };
  const bw=Math.ceil(cols/16),bh=Math.ceil(rows/16),refine=new Uint8Array(bw*bh),needed=new Uint8Array(bw*bh);
  // Survey 4 m samples first. Flat concrete and blocks off the apron never need a fine scan.
  for (let j=0;j<bh;j++) for (let i=0;i<bw;i++) {
    const x=x0+i*16,z=z0+j*16;
    if (!onApron(x+8,z+8) && !onApron(x+1,z+1) && !onApron(x+15,z+1) && !onApron(x+1,z+15) && !onApron(x+15,z+15)) continue;
    let lo=255,hi=0;
    for (let v=0;v<16;v+=4) for (let u=0;u<16;u+=4) {const q=light(x+u,z+v);if (q>0) {lo=Math.min(lo,q);hi=Math.max(hi,q);}}
    if (hi<143 || hi-lo<17) continue;
    refine[j*bw+i]=1;
    for (let v=Math.max(0,j-1);v<=Math.min(bh-1,j+1);v++) for (let u=Math.max(0,i-1);u<=Math.min(bw-1,i+1);u++) needed[v*bw+u]=1;
  }
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) if (needed[(j>>4)*bw+(i>>4)]) pixels[j*cols+i]=light(x0+i,z0+j) || 0;
  // Neutral pavement around each candidate supplies a local reference even on concrete.
  const darker=(value,limit)=>value>0 && value<limit?1:0;
  for (let j=10;j<rows-10;j++) for (let i=10;i<cols-10;i++) {
    const t=j*cols+i,v=pixels[t];if(v<143 || !refine[(j>>4)*bw+(i>>4)]) continue;
    const limit=v-22,m=8*cols,d=6*cols+6,b=6*cols-6;
    const diagonal=darker(pixels[t-d],limit)+darker(pixels[t+d],limit)+darker(pixels[t-b],limit)+darker(pixels[t+b],limit);
    if (diagonal+darker(pixels[t-8],limit)+darker(pixels[t+8],limit)+darker(pixels[t-m],limit)+darker(pixels[t+m],limit)>=4) mask[t]=1;
  }
  const gates=(tile.vectors.sites ?? []).filter(p=>p.cls==='airport_gate' && p.point);
  const lux=(x,z)=>pixels[(Math.round(z)-z0)*cols+Math.round(x)-x0] ?? 0;
  const out=[],step=[-1,1,-cols,cols,1-cols,cols-1,-cols-1,cols+1];
  for (let t=0;t<mask.length;t++) {
    if (!mask[t]) continue;
    const queue=[t],cells=[];mask[t]=0;
    for (let i=0;i<queue.length;i++) {
      const a=queue[i];if (i<1000) cells.push([a%cols+x0,Math.floor(a/cols)+z0]);
      for(const d of step) if(mask[a+d]) {mask[a+d]=0;queue.push(a+d);}
    }
    if (queue.length<13 || queue.length>900) continue;
    const [px,pz]=cells[0];if(!onApron(px,pz)) continue;
    const stand=large && gates.some(g=>Math.hypot(px-g.point[0],pz-g.point[1])<78);
    let extent=0;for (const q of cells) extent=Math.max(extent,Math.abs(q[0]-px),Math.abs(q[1]-pz));
    if (extent<(stand?9:4)) continue;
    let p=stand?airliner(cells,lux):null;
    if (!p && (!stand || extent>=19)) p=silhouette(cells);
    if (stand && p && p.span<26) continue;
    if (!p || p.x<w || p.x>=e || p.z<n || p.z>=s || p.span>=26 && !large) continue;
    if ((tile.imagery.ndvi(p.x,p.z) ?? 0)>.16 || rect(p.x,p.z,p.yaw,p.span*.86,p.span*.75).some(q=>!inside(shape,...q))) continue;
    if (tile.vectors.nearBuildings?.some(b=>inside(b,p.x,p.z))) continue;
    if (stand) {
      const gate=gates.reduce((best,g)=>Math.hypot(p.x-g.point[0],p.z-g.point[1])<Math.hypot(p.x-best.point[0],p.z-best.point[1])?g:best);
      const bearing=Math.atan2(gate.point[0]-p.x,gate.point[1]-p.z);
      p.yaw+=Math.round((bearing-p.yaw)/(Math.PI/2))*Math.PI/2;
    }
    out.push(p);
  }
  const kept=[];
  for (const p of out.sort((a,b)=>b.score-a.score)) if (!kept.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<Math.max(q.span,p.span)*.7)) kept.push(p);
  return kept.slice(0,12);
}
