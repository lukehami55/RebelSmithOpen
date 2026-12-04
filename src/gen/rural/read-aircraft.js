import {airRaster} from './air-raster.js';
import {lightPlanes} from './light-planes.js';
import {areaOf,convexHull,ringArea} from '../recreation/geometry.js';
import {inside,rect,unit,unitAt,subset} from './layout.js';

// Match the whole connected bright silhouette. Wings extend on both sides of the
// fuselage. The four gaps either side of the nose and tail distinguish it from a roof.
function silhouette(cells) {
  const hull=convexHull(cells),perimeter=hull.reduce((d,p,i)=>{const q=hull[(i+1)%hull.length];return d+Math.hypot(q[0]-p[0],q[1]-p[1]);},0);
  if (cells.length>(Math.abs(ringArea(hull))+perimeter/2+1)*.83) return null;
  let best=null;
  const uvs=new Float32Array(cells.length*2);
  for (let k=0;k<24;k++) {
    const yaw=k*Math.PI/24,c=Math.cos(yaw),s=Math.sin(yaw);
    let left=Infinity,right=-Infinity,fore=-Infinity,aft=Infinity;
    for(let j=0;j<cells.length;j++){
      const x=cells[j][0],z=cells[j][1],u=x*c-z*s,v=x*s+z*c;
      left=Math.min(left,u);right=Math.max(right,u);fore=Math.max(fore,v);aft=Math.min(aft,v);uvs[j*2]=u;uvs[j*2+1]=v;
    }
    const width=right-left+1,length=fore-aft+1,mid=(left+right)/2;
    if (width<6.4 || width>57 || length<width*.56 || length>width*1.45) continue;
    const fill=cells.length/(width*length);
    if (fill<.12 || fill>.61) continue;
    let wingSum=0,wingCount=0,inner=0,innerN=0;
    for (let j=0;j<uvs.length;j+=2) {
      const wingRadius=Math.abs(uvs[j]-mid),v=uvs[j+1];
      if (wingRadius>width*.27){wingSum+=v;wingCount++;}else if(wingRadius>width*.14){inner+=v;innerN++;}
    }
    if (!wingCount) continue;
    const wing=wingSum/wingCount;
    if (Math.min(fore-wing,wing-aft)<length*.19) continue;
    const reach=[0,0,0,0],quarters=[0,0,0,0];
    let spine=0,tail=0,nose=0;
    for(let j=0;j<uvs.length;j+=2){
      const u=uvs[j],v=uvs[j+1];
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
    if (score<(width<17?.68:.75) || best && score<=best.score) continue;
    const sweep=innerN?Math.abs(wing-inner/innerN)/(width*.26):0;
    const type=width>=26?'airliner':width>15.5 && sweep>.35?'businessJet':width>15.5?'twin':
      unit(c*mid+s*wing,-s*mid+c*wing,81)<.62?'highWing':'lowWing';
    best={type,sweep,x:c*mid+s*wing,z:-s*mid+c*wing,span:width,yaw:yaw+(nose>tail?Math.PI:0),score,confidence:score};
  }
  return best;
}

// The terminal end of a mapped stand supplies the nose direction, never occupancy.
// Search for a long bright spine with pavement on both sides and two swept wings.
// This still works when the jet bridge connects the fuselage to a much larger blob.
const turns=72,offsetCache=new Map();
function standOffsets(cols) {
  if (offsetCache.has(cols)) return offsetCache.get(cols);
  // Integer sample offsets are the same at every stand. Avoid trigonometry and
  // transformed sample arrays in the inner loop of the matcher.
  const built=[];
  const templates=i=>{
    if(built[i])return built[i];
    const yaw=i*2*Math.PI/turns,c=Math.cos(yaw),s=Math.sin(yaw);
    const at=(u,v)=>Math.round(c*u+s*v)+cols*Math.round(-s*u+c*v);
    const spine=[-11,-7,6,10].map(v=>[-.8,.8,-4.4,4.4].map(u=>at(u,v)));
    const wings=[13,17,21].map(r=>[-1,1].flatMap(sign=>[.42,.64,.83].map(t=>{
      const u=r*t*sign,v=-(t-.27)*r*.60;
      return [-1.4,0,1.4,-5,5].map(q=>at(u,v+q));
    })));
    const body=Array.from({length:11},(_,j)=>[-1.3,0,1.3].map(u=>at(u,(j-5)*2.3)));
    const coarse=[-6,6].map(v=>[-2.7,0,2.7].map(u=>at(u,v)));
    return built[i]={yaw,spine,wings,body,coarse};
  };
  if (offsetCache.size>=16) offsetCache.clear();
  offsetCache.set(cols,templates);return templates;
}
function standPlanes(gates,sample,onApron,box) {
  const {pixels:P,cols,x0,z0,atIndex:read}=sample;
  const templates=standOffsets(cols);
  const stride=3,xMin=Math.ceil(box[0]/stride)*stride,zMin=Math.ceil(box[1]/stride)*stride;
  const width=Math.floor((box[2]-xMin)/stride)+1,height=Math.floor((box[3]-zMin)/stride)+1;
  const nearest=new Int16Array(width*height).fill(-1),distance=new Float32Array(width*height).fill(78**2);
  const peaks=new Array(gates.length);
  gates.forEach(({point:[gx,gz]},g)=>{
    const left=Math.max(0,Math.ceil((gx-78-xMin)/stride)),right=Math.min(width-1,Math.floor((gx+78-xMin)/stride));
    for (let j=Math.max(0,Math.ceil((gz-78-zMin)/stride));j<=Math.min(height-1,Math.floor((gz+78-zMin)/stride));j++) {
      const dz=(zMin+j*stride-gz)**2;
      for (let i=left;i<=right;i++) {
        const t=j*width+i,d=dz+(xMin+i*stride-gx)**2;
        if (d<distance[t]) {distance[t]=d;nearest[t]=g;}
      }
    }
  });
  for (let j=0;j<height;j++) {
    const z=zMin+j*stride;
    for (let i=0;i<width;i++) {
      const q=j*width+i,g=nearest[q],x=xMin+i*stride,t=(z-z0)*cols+x-x0;
      if (g<0 || distance[q]<400 || read(t)<178 || P[t]-Math.min(read(t-5),read(t+5),read(t-5*cols),read(t+5*cols))<9 || !onApron(x,z)) continue;
      const [gx,gz]=gates[g].point;
      let best=peaks[g];
      const heading=Math.round(Math.atan2(gx-x,gz-z)*turns/(2*Math.PI))+turns;
      const [fore,aft]=templates(heading%turns).coarse;
      if (Math.max(read(t+fore[0]),read(t+fore[1]),read(t+fore[2]))<163 ||
          Math.max(read(t+aft[0]),read(t+aft[1]),read(t+aft[2]))<163) continue;
      sample.cover(x,z,25);
      for (const offset of [0,-2,2,-5,5]) {
        const {yaw,spine,wings,body}=templates((heading+offset)%turns);
        let sum=0,along=0,misses=0;
        for (const a of spine) {
          const edge=Math.max(P[t+a[2]],P[t+a[3]]),diff=Math.max(P[t+a[0]],P[t+a[1]])-edge;
          if (edge && diff>13) {along++;sum+=Math.min(65,diff);} else if (++misses===2) break;
        }
        if (along<3 || sum<86) continue;
        let bright=0,mean=0;
        for (const a of body) {const L=Math.max(P[t+a[0]],P[t+a[1]],P[t+a[2]]);mean+=L;if (L>=166) bright++;}
        if (bright<9 || mean<body.length*186 || ![-12,12].every(d=>onApron(x+Math.sin(yaw)*d,Math.round(z+Math.cos(yaw)*d)))) continue;
        for (let k=0;k<wings.length;k++) {
          let score=sum/4,wingCount=0;
          for (const a of wings[k]) {
            const edge=(P[t+a[3]]+P[t+a[4]])/2,diff=Math.max(P[t+a[0]],P[t+a[1]],P[t+a[2]])-edge;
            if (edge>45 && diff>9) {wingCount++;score+=Math.min(60,diff)/5;}
          }
          if (wingCount>=5 && score>=48 && (!best || score>best.score)) best={x,z,span:26+k*8,yaw,score,confidence:.85,type:'airliner'};
        }
      }
      peaks[g]=best;
    }
  }
  return peaks.filter(Boolean);
}

export function aircraft(tile,shape) {
  const [w,n,e,s]=subset(shape.box,tile.bounds);
  if (w>=e || n>=s) return [];
  // Read the full wing outline even when its centre falls beside a tile edge.
  const halo=subset(shape.box,tile.bounds.map((v,i)=>v+(i<2?-32:32)));
  const x0=Math.floor((halo[0]-12)/16)*16,z0=Math.floor((halo[1]-12)/16)*16;
  const cols=Math.ceil(halo[2])-x0+13,rows=Math.ceil(halo[3])-z0+13,sample=airRaster(tile);
  const large=areaOf(shape)>30000;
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
  const gates=(tile.vectors.sites ?? []).filter(p=>p.cls==='airport_gate' && p.point);
  const nearby=gates.filter(g=>g.point[0]>w-110 && g.point[0]<e+110 && g.point[1]>n-110 && g.point[1]<s+110);
  let out=[];
  if (large && nearby.length) {
    // Read three-metre gate candidates first. Only a bright fuselage pointing
    // toward its stand needs a complete one-metre wing and tail template.
    out=standPlanes(nearby,sample,onApron,halo);
  } else {
    const pixels=new Uint8Array(cols*rows),mask=new Uint8Array(pixels.length);
    const step=[-1,1,-cols,cols,1-cols,cols-1,-cols-1,cols+1];
    const bw=Math.ceil(cols/16),bh=Math.ceil(rows/16),refine=new Uint8Array(bw*bh),needed=new Uint8Array(bw*bh);
    // Survey 4 m samples first. Flat concrete and blocks off the apron never need a fine scan.
    for (let j=0;j<bh;j++) for (let i=0;i<bw;i++) {
      const x=x0+i*16,z=z0+j*16;
      if (!onApron(x+8,z+8) && !onApron(x+1,z+1) && !onApron(x+15,z+1) && !onApron(x+1,z+15) && !onApron(x+15,z+15)) continue;
      let lo=255,hi=0;
      for (let v=0;v<16;v+=4) for (let u=0;u<16;u+=4) {const q=sample(x+u,z+v);if (q>0) {lo=Math.min(lo,q);hi=Math.max(hi,q);}}
      if (hi<136 || hi-lo<16) continue;
      refine[j*bw+i]=1;
      for (let v=Math.max(0,j-1);v<=Math.min(bh-1,j+1);v++) for (let u=Math.max(0,i-1);u<=Math.min(bw-1,i+1);u++) needed[v*bw+u]=1;
    }
    for(let j=0;j<bh;j++){
      for(let i=0;i<bw;i++){
        if(!needed[j*bw+i])continue;
        const end=i;while(i+1<bw && needed[j*bw+i+1])i++;
        const l=end*16,r=Math.min(cols,(i+1)*16),t=j*16,b=Math.min(rows,t+16);
        sample.fill([x0+l,z0+t,x0+r-1,z0+b-1]);
        for(let v=t;v<b;v++){
          const k=(z0+v-sample.z0)*sample.cols+x0+l-sample.x0;
          pixels.set(sample.pixels.subarray(k,k+r-l),v*cols+l);
        }
      }
    }
    // Neutral pavement around each candidate supplies a local reference even on concrete.
    const darker=(value,limit)=>value>0 && value<limit?1:0;
    for (let j=10;j<rows-10;j++) for (let i=10;i<cols-10;i++) {
      const t=j*cols+i,v=pixels[t];if(v<135 || !refine[(j>>4)*bw+(i>>4)]) continue;
      const limit=v-19,m=8*cols,d=6*cols+6,b=6*cols-6;
      const diagonal=darker(pixels[t-d],limit)+darker(pixels[t+d],limit)+darker(pixels[t-b],limit)+darker(pixels[t+b],limit);
      if (diagonal+darker(pixels[t-8],limit)+darker(pixels[t+8],limit)+darker(pixels[t-m],limit)+darker(pixels[t+m],limit)>=4) mask[t]=1;
    }
    const oversized=new Uint8Array(mask.length);
    for (let t=0;t<mask.length;t++) {
      if (!mask[t]) continue;
      const queue=[t];mask[t]=0;
      for (let i=0;i<queue.length;i++) {
        const a=queue[i];
        for(const d of step) if(mask[a+d]) {mask[a+d]=0;queue.push(a+d);}
      }
      let minI=cols,maxI=0,minJ=rows,maxJ=0;
      for (const cell of queue){const i=cell%cols,j=(cell/cols)|0;minI=Math.min(minI,i);maxI=Math.max(maxI,i);minJ=Math.min(minJ,j);maxJ=Math.max(maxJ,j);}
      if(Math.max(maxI-minI,maxJ-minJ)>18)for(const cell of queue)oversized[cell]=1;
      if (queue.length<11 || queue.length>900) continue;
      const cells=queue.map(a=>[a%cols+x0,Math.floor(a/cols)+z0]);
      const [px,pz]=cells[0];if(!onApron(px,pz)) continue;
      const stand=large && gates.some(g=>Math.hypot(px-g.point[0],pz-g.point[1])<78);
      let extent=0;for (const q of cells) extent=Math.max(extent,Math.abs(q[0]-px),Math.abs(q[1]-pz));
      if (extent<(stand?9:4)) continue;
      if (stand) continue;
      const p=silhouette(cells);
      if (!p || p.x<w || p.x>=e || p.z<n || p.z>=s || p.span>=26 && !large) continue;
      if ((tile.imagery.ndvi(p.x,p.z) ?? 0)>.16 || rect(p.x,p.z,p.yaw,p.span*.86,p.span*.75).some(q=>!inside(shape,...q))) continue;
      if (tile.vectors.nearBuildings?.some(b=>inside(b,p.x,p.z))) continue;
      out.push(p);
    }
    for (const p of lightPlanes(pixels,cols,rows,x0,z0,onApron,[w,n,e,s]).sort((a,b)=>b.score-a.score)) {
      if (oversized[(p.z-z0)*cols+p.x-x0] || out.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<7) || rect(p.x,p.z,p.yaw,8,6).some(q=>!inside(shape,...q))) continue;
      out.push({...p,score:p.score/130,type:unitAt(tile?.origin,p.x,p.z,81)<.62?'highWing':'lowWing'});
    }
  }
  const kept=[];
  for (const p of out.sort((a,b)=>b.score-a.score)) if (!kept.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<Math.max(q.span,p.span)*.7)) kept.push(p);
  return kept.filter(p=>p.x>=w && p.x<e && p.z>=n && p.z<s && (tile.imagery.ndvi(p.x,p.z) ?? 0)<.16 &&
    !tile.vectors.nearBuildings?.some(b=>inside(b,p.x,p.z))).slice(0,24);
}
