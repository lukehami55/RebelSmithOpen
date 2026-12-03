// A nosewheel, canopy shadow or tie-down stripe can divide the bright cross into
// several blobs. Test the four arms against adjacent pavement at the same scale.
const cache=new Map();
function patterns(stride) {
  if(cache.has(stride))return cache.get(stride);
  const list=[];
  for(let i=0;i<24;i++){
    const yaw=i*Math.PI/24,c=Math.cos(yaw),s=Math.sin(yaw);
    const offset=(u,v)=>Math.round(c*u+s*v)+stride*Math.round(-s*u+c*v);
    const arms=[-1,1].flatMap(sign=>[
      [2.6,4.1,5].map(u=>offset(sign*u,0)),[1.6,2.8,3.7].map(v=>offset(0,sign*v))]);
    const floor=[-1,1].flatMap(a=>[-1,1].map(b=>offset(a*3.6,b*3.5)));
    const tips=[-1,1].flatMap(a=>[-1,1].map(b=>offset(a*1.4,b*3.4)));
    const beyond=[offset(8,0),offset(-8,0),offset(0,8),offset(0,-8)];
    list.push({yaw,arms,floor,tips,beyond});
  }
  if(cache.size>12)cache.clear();cache.set(stride,list);return list;
}
export function lightPlanes(pixels,cols,rows,x0,z0,onApron,box) {
  const out=[],patternsAt=patterns(cols),stride=2;
  for(let j=8;j<rows-8;j+=stride)for(let i=8;i<cols-8;i+=stride){
    const seed=j*cols+i;
    let t=seed;
    if(pixels[t+1]>pixels[t])t++;
    if(pixels[seed+cols]>pixels[t])t=seed+cols;
    if(pixels[seed+cols+1]>pixels[t])t=seed+cols+1;
    const x=x0+t%cols,z=z0+Math.floor(t/cols);
    if(x<box[0]-5||z<box[1]-5||x>box[2]+5||z>box[3]+5||pixels[t]<154)continue;
    if(pixels[t]-Math.min(pixels[t-4],pixels[t+4],pixels[t-4*cols],pixels[t+4*cols])<16||!onApron(x,z))continue;
    const limit=pixels[t]-13;
    let dark=0;
    for(const q of [-5,5,-5*cols,5*cols,-4*cols+4,-4*cols-4,4*cols+4,4*cols-4])
      if(pixels[t+q]>0 && pixels[t+q]<limit)dark++;
    if(dark<4)continue;
    let best=null;
    for(const {yaw,arms,floor,tips,beyond} of patternsAt) {
      const a=pixels[t+floor[0]],b=pixels[t+floor[1]],c=pixels[t+floor[2]],d=pixels[t+floor[3]];
      const base=(a+b+c+d-Math.min(a,b,c,d))/3;
      if(pixels[t]<Math.max(a,b,c,d)+10 || Math.min(a,b,c,d)<52)continue;
      let extended=0;for(const q of beyond)if(pixels[t+q]>base+12)extended++;
      if(extended>=2)continue;
      let sum=0,wing=0,spine=0;
      for(let k=0;k<4;k++){
        const q=arms[k],a=pixels[t+q[0]],b=pixels[t+q[1]],c=pixels[t+q[2]];
        const contrast=(a+b+c-Math.min(a,b,c))/2-base;
        sum+=Math.min(65,contrast);
        if(k%2===0 && contrast>=15)wing++;
        if(k%2===1 && contrast>=10)spine++;
      }
      if(wing!==2 || spine!==2 || sum<88)continue;
      const score=sum/4;
      if(!best||score>best.score)best={x,z,yaw:yaw+(pixels[t+tips[1]]+pixels[t+tips[3]]>pixels[t+tips[0]]+pixels[t+tips[2]]?Math.PI:0),span:10.5,score,confidence:.76};
    }
    if(best)out.push(best);
  }
  return out;
}
