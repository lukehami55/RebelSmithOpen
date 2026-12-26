// A short bank facing a public entrance often has neither a mapped lot nor
// an aisle. Look for the dividers themselves, in a strip parallel to the
// wall. The door supplies a search window, never permission to park.
const STEP=.25,HALF=24,N=2*HALF/STEP+1;
// Consecutive probes overlap by three samples. Share the contrast
// reads along the wall, including the unmarked paving between bays.
function scanner(image) {
  const line=new Float32Array(N),sum=new Float32Array(N),rgb=[0,0,0];
  const strips=Array.from({length:5},()=>new Float32Array(N));
  let previous=-Infinity;
  return (x,z,ux,uz,nx,nz,depth,start,end)=>{
    for (let d=Math.max(depth-2,previous+3);d<=depth+2;d++) {
      const a=x-ux*HALF+d*nx,b=z-uz*HALF+d*nz,strip=strips[Math.floor(d)%5];
      for (let i=0;i<N;i++) {
        const c=image.color(a+i*STEP*ux,b+i*STEP*uz,rgb);
        line[i]=c?(c[0]+c[1]+c[2])/3:0;
      }
      for (let i=3;i<N-3;i++) {
        const l=line[i-3],r=line[i+3],v=line[i],contrast=v-Math.max(l,r);
        strip[i]=v>=90 && l>=50 && r>=50 && Math.abs(l-r)<=30 && contrast>4?Math.min(contrast,23):0;
      }
    }
    previous=depth;
    for (let i=start+2;i<=end-2;i++) {
      let votes=0,total=0;
      for (const strip of strips) if (strip[i]) {votes++;total+=strip[i];}
      sum[i]=votes>=3?total:0;
    }
    const peaks=[];
    for (let i=start+3;i<=end-3;i++) {
      if (sum[i]<18 || sum[i]<sum[i-1] || sum[i]<=sum[i+1]) continue;
      const last=peaks.at(-1);
      if (last && i-last.i<6) {
        if (last.weight>=sum[i]) continue;
        peaks.pop();
      }
      peaks.push({i,u:i*STEP-HALF,weight:sum[i]});
    }
    return peaks;
  };
}

function repeat(peaks) {
  let best;
  // At half a metre per pixel a single divider can disappear entirely.
  // Allow one lost line inside a longer run, never extrapolate its ends.
  for (let i=0;i<peaks.length-3;i++) for (let j=i+3;j<peaks.length;j++) {
    const u=peaks[i].u;
    for (let count=j-i;count<=j-i+(j-i>=4?1:0);count++) {
      const pitch=(peaks[j].u-u)/count;
      if (pitch<2.42 || pitch>3.22) continue;
      let score=0,prev=-1;
      for (let k=i;k<=j;k++) {
        const delta=peaks[k].u-u,n=Math.round(delta/pitch);
        if (n<=prev || Math.abs(delta-n*pitch)>.28) {score=0;break;}
        prev=n;score+=peaks[k].weight;
      }
      if (score<(count===3?46:25)*(count+1)) continue;
      if (!best || score>best.score) best={score,u,pitch,count};
    }
  }
  return best;
}

// A row can cross a seam with its door well into the other tile. Test
// a box enclosing both searches (including turns), centred 16 m out.
// Its furthest edge stays within the 64 m halo from the door.
export function reachesTile(tile,door) {
  const [w,n,e,s]=tile.bounds;
  const x=door.x+16*door.dirX,z=door.z+16*door.dirZ;
  return x>=w-40 && x<=e+40 && z>=n-40 && z<=s+40;
}

export function entranceRows(tile,open,occupied) {
  const out=[],image=tile.imagery;
  if (!image?.blocks || !tile.buildingPlan?.frontage?.length) return out;
  for (const {door,id,kind,engineApron} of tile.buildingPlan.frontage) {
    if (!door || engineApron || !/^(civic|church|school|mainstreet|office|hotel|pad|retail|strip)$/.test(kind)) continue;
    const {x,z,dirX,dirZ}=door;
    if (!reachesTile(tile,door) || occupied(x+dirX*12,z+dirZ*12,16)) continue;
    const candidates=[];
    // A short wall need not be exactly parallel to the paint.
    for (const turn of [0,-.12,.12]) {
      const c=Math.cos(turn),s=Math.sin(turn),nx=dirX*c-dirZ*s,nz=dirX*s+dirZ*c,ux=-nz,uz=nx;
      const at=(u,d)=>[x+u*ux+d*nx,z+u*uz+d*nz];
      let dividers;
      for (let d=4.5;d<=37;d+=2) {
        let lo=Infinity,hi=-Infinity;
        for (let u=-21;u<=21;u+=3) {
          if (!open(x+u*ux+d*nx,z+u*uz+d*nz)) continue;
          lo=Math.min(lo,u);hi=u;
        }
        if (hi-lo<6) continue;
        dividers??=scanner(image);
        const fit=repeat(dividers(x,z,ux,uz,nx,nz,d,(lo+HALF-3)/STEP,(hi+HALF+3)/STEP));
        if (!fit) continue;
        const {pitch,count,score}=fit;
        let before=0,after=0;
        for (let k=0;k<count;k++) {
          const u=fit.u+(k+.5)*pitch;
          if (open(...at(u,d-5))) before++;
          if (open(...at(u,d+5))) after++;
        }
        if (Math.max(before,after)<count*.75) continue;
        const head=before>after || before===after && d>14?1:-1;
        const stalls=[];
        for (let k=0;k<count;k++) {
          const u=fit.u+(k+.5)*pitch,[a,c]=at(u,d);
          if (!open(a,c) || !open(...at(u,d+2*head)) || !open(...at(u,d-5*head))) continue;
          stalls.push({x:a,z:c,ux,uz,fx:head*nx,fz:head*nz,k,pitch,depth:5.4,support:true,
            remoteBank:d>16,frontage:d<12 && head<0?door:null});
        }
        if (stalls.length>=3 && stalls.every((p,i)=>!i || p.k===stalls[i-1].k+1)) candidates.push({head,score,stalls,wall:true});
      }
    }
    if (candidates.length) out.push({key:'entry:'+id,rows:candidates.sort((a,b)=>b.score-a.score)});
  }
  return out;
}
