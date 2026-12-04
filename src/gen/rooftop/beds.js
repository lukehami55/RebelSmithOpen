// Planted roofs are straight-sided beds. What is green along a roof's edge is far more often a crown or a lawn leaning into the
// footprint, moss on worn gravel or a shadow: a bed has to be strongly alive, broad, shut off from what grows beside the building,
// and nearly all of it must be covered by a few rectangles lying along the building, which are what is drawn.
import {orientedBox} from '../buildings/poly.js';
import {convexHull} from '../recreation/geometry.js';
import {bounds} from './geometry.js';

const WIDE=4,LEAST=48,ALIVE=.11,FIRM=.14,MOST=8,RIM=5,TURN=.14;

/** The largest rectangle of set cells, sides no shorter than `least` cells: {x0,z0,x1,z1,n} or null. Pure. */
export function largestRectangle(set,nx,[cx0,cz0,cx1,cz1],least) {
  const tall=new Int32Array(nx+1),stack=new Int32Array(nx+2);
  let best=null;
  for (let z=cz0;z<=cz1;z++) {
    let top=0;
    for (let x=cx0;x<=cx1+1;x++) {
      const h=x<=cx1 && set[z*nx+x]?++tall[x]:0;
      if (x<=cx1) tall[x]=h;
      while (top && tall[stack[top-1]]>=(x<=cx1?h:0)) {
        const height=tall[stack[--top]],left=top?stack[top-1]+1:cx0,width=x-left;
        if (height>=least && width>=least && (!best || height*width>best.n)) best={x0:left,x1:x-1,z0:z-height+1,z1:z,n:height*width};
        if (x>cx1 && !top) break;
      }
      stack[top++]=x;
    }
  }
  return best;
}
const middle=a=>a.length?a.sort((p,q)=>p-q)[a.length>>1]:0;

/**
 * Beds of one roof. grid: roofRaster's {mask,nx,nz,step,box,infra,finish,tone,rgb}; f: its frame; alive(x,z): vegetation index of the picture, on the roof or off it.
 * Returns roof objects of type 'green'.
 */
export function readBeds({mask,nx,nz,step,box,infra,finish,tone,rgb},f,alive) {
  const size=nx*nz,bare=[],raw=new Uint8Array(size),set=new Uint8Array(size);
  for (let k=0;k<size;k+=3) if (tone[k] && mask[k]!==5) bare.push(infra[k]);
  const base=bare.length>size*.02?middle(bare):0;
  // Nothing on a roof is red and alive, and what is blue is shade. Sedum returns little infrared, and shows by its vivid yellow green.
  const live=infra.slice();
  for (let k=0;k<size;k++) {
    if (mask[k]!==5 || finish[k]===2) continue;
    const r=rgb[k]>>16&255,g=rgb[k]>>8&255,b=rgb[k]&255;
    if (g<b+6 || g<r*.92 || g<58) continue;
    live[k]+=.002*Math.max(0,g-b-22);
    if (live[k]>base+ALIVE*.6) raw[k]=1;
  }
  for (let z=1;z<nz-1;z++) for (let x=1;x<nx-1;x++) {
    const k=z*nx+x,n=raw[k-nx-1]+raw[k-nx]+raw[k-nx+1]+raw[k-1]+raw[k]+raw[k+1]+raw[k+nx-1]+raw[k+nx]+raw[k+nx+1];
    if (n>5 || raw[k] && n>4) set[k]=1;
  }
  const seen=new Uint8Array(size),queue=new Int32Array(size),cell=step*step,least=Math.max(2,Math.ceil(WIDE/step)),out=[];
  for (let s=0;s<size;s++) {
    if (!set[s] || seen[s]) continue;
    let n=1,x0=nx,x1=0,z0=nz,z1=0,rim=0,open=0;
    queue[0]=s;seen[s]=1;
    for (let j=0;j<n;j++) {
      const k=queue[j],x=k%nx,z=(k-x)/nx;
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
      for (let d=0;d<4;d++) {
        const q=d===0?k-1:d===1?k+1:d===2?k-nx:k+nx;
        if (set[q]) {if (!seen[q]) {seen[q]=1;queue[n++]=q;}continue;}
        rim++;
        // A parapet, a path or a wall lies between a bed and the ground beside the building; what leans in runs on.
        const dx=d===0?-1:d===1?1:0,dz=d===2?-1:d===3?1:0;
        let off=false,gap=false;
        for (let r=.5;r<=RIM && !gap;r+=.5) {
          const u=box[0]+(x+.5)*step+dx*(step*.5+r),v=box[1]+(z+.5)*step+dz*(step*.5+r),i=Math.floor((u-box[0])/step),w=Math.floor((v-box[1])/step);
          if (i<0 || w<0 || i>=nx || w>=nz || !tone[w*nx+i]) off=true;
          const nd=alive(...f.world(u,v));
          if (nd==null || nd<base+ALIVE*.75) gap=true;
        }
        if (off && !gap) open++;
      }
    }
    if (n*cell<LEAST || open>rim*.18) continue;
    // Crowns are dark and mottled, whatever lies beneath them; a bed is as light as a lawn and as smooth.
    let sum=0,sq=0;
    for (let j=0;j<n;j++) {const t=tone[queue[j]];sum+=t;sq+=t*t;}
    const mean=sum/n,rough=Math.sqrt(Math.max(0,sq/n-mean*mean))/mean;
    if (mean<112 && rough>.13 || rough>.19) continue;
    const voteOf=(list,count)=>{const votes=[0,0,0,0];for (let j=0;j<count;j++) votes[finish[list[j]]]++;votes[2]=0;return votes.indexOf(Math.max(...votes));};
    const put=(ring,tint)=>{const w=ring.map(q=>f.world(...q)),x=(w[0][0]+w[2][0])/2,z=(w[0][1]+w[2][1])/2;out.push({type:'green',shape:{outer:w,holes:[]},x,z,finish:tint,confidence:.91});};
    // One bed, a few degrees off the building's own lines at most.
    const hull=convexHull(Array.from({length:n},(_,j)=>[box[0]+(queue[j]%nx+.5)*step,box[1]+(Math.floor(queue[j]/nx)+.5)*step])),o=hull.length>2?orientedBox(hull):null;
    if (o) {
      const w=o.w+step*.4,d=o.d+step*.4,turn=o.angle-Math.round(o.angle/(Math.PI/2))*Math.PI/2,nd=Array.from(queue.subarray(0,n),k=>live[k]);
      if (Math.abs(turn)<TURN && Math.min(w,d)>=WIDE && n*cell>w*d*.76 && middle(nd)-base>FIRM*.8) {
        const c=Math.cos(o.angle),si=Math.sin(o.angle);
        put([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[o.cx+a*w/2*c-b*d/2*si,o.cz+a*w/2*si+b*d/2*c]),voteOf(queue,n));
        continue;
      }
    }
    const part=new Uint8Array(size);
    for (let j=0;j<n;j++) part[queue[j]]=1;
    const beds=[];
    let covered=0;
    while (beds.length<MOST) {
      const r=largestRectangle(part,nx,[x0,z0,x1,z1],least);
      if (!r || r.n*cell<LEAST) break;
      const nd=[];
      for (let z=r.z0;z<=r.z1;z++) for (let x=r.x0;x<=r.x1;x++) {part[z*nx+x]=0;nd.push(live[z*nx+x]);}
      covered+=r.n;
      if (middle(nd)-base>FIRM*.8) beds.push(r);
    }
    if (covered<n*(n*cell>400?.6:.68)) continue;
    // The broad ones; what is left round them is no bed of its own.
    for (const r of beds) {
      if (r.n<beds[0].n*.35) continue;
      const cells=[];
      for (let z=r.z0;z<=r.z1;z++) for (let x=r.x0;x<=r.x1;x++) cells.push(z*nx+x);
      const a=box[0]+r.x0*step,b=box[1]+r.z0*step,c=box[0]+(r.x1+1)*step,d=box[1]+(r.z1+1)*step;
      put([[a,b],[c,b],[c,d],[a,d]],voteOf(cells,cells.length));
    }
  }
  return out;
}

/** Does the laser survey agree that this bed lies on a roof: level, as high as its building, and under no crown? Unknown agrees. */
export function onRoof(bed,tile,p) {
  const {outer}=bed.shape,[w,n,e,s]=bounds(outer),has=(x,z)=>outer.every(([ax,az],i)=>{const [bx,bz]=outer[(i+1)%outer.length],[ox,oz]=[bed.x-ax,bed.z-az];return ((bx-ax)*(z-az)-(bz-az)*(x-ax))*((bx-ax)*oz-(bz-az)*ox)>=0;});
  let shade=0;
  const area=Math.abs((outer[1][0]-outer[0][0])*(outer[2][1]-outer[0][1])-(outer[2][0]-outer[0][0])*(outer[1][1]-outer[0][1]));
  for (const c of tile.lidar?.canopies ?? []) if (c.x>w-c.radius && c.x<e+c.radius && c.z>n-c.radius && c.z<s+c.radius && has(c.x,c.z)) shade+=c.area ?? Math.PI*c.radius**2;
  if (shade>area*.15) return false;
  const cells=tile.lidar?.roofs?.[p.b.id]?.cells;
  if (!cells) return true;
  const y=[];
  let all=0;
  for (let j=Math.max(0,Math.floor((n-cells.z0)/cells.step));j<cells.rows && cells.z0+j*cells.step<s;j++) for (let i=Math.max(0,Math.floor((w-cells.x0)/cells.step));i<cells.cols && cells.x0+i*cells.step<e;i++) {
    if (!has(cells.x0+(i+.5)*cells.step,cells.z0+(j+.5)*cells.step)) continue;
    all++;
    if (cells.y[j*cells.cols+i]===cells.y[j*cells.cols+i]) y.push(cells.y[j*cells.cols+i]);
  }
  if (y.length<4 || y.length<all*.4) return true;
  y.sort((a,b)=>a-b);
  const mid=y[y.length>>1];
  // Most of it on one plane.
  return y.filter(v=>Math.abs(v-mid)<.7).length>y.length*.75 && mid-(p.obs?.ground ?? tile.rawHeight(bed.x,bed.z))>2.4;
}
