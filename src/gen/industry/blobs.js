// Flood components on a world-aligned grid. Coarse seeds start finer walks only on possible bodies.
// Reject clipped components: an edge of a roof or of the survey cannot masquerade as a vehicle.
export function blobs(im,box,step,seedStep,classify,{min=8,max=160,active=null}={}) {
  if (!im) return [];
  const w=Math.floor(box[0]/step),n=Math.floor(box[1]/step),cols=Math.ceil(box[2]/step)-w+1,rows=Math.ceil(box[3]/step)-n+1;
  if (cols<3 || rows<3) return [];
  const seen=new Uint8Array(cols*rows),queue=new Int32Array(rows*cols),rgb=[0,0,0],out=[];
  const sample=(i,j)=>{
    const at=i+j*cols;
    if (seen[at]) return seen[at];
    const x=(w+i)*step,z=(n+j)*step,c=im.color(x,z,rgb);
    return seen[at]=c?1+classify(c,x,z):1;
  };
  for (let j=(seedStep-n%seedStep)%seedStep;j<rows;j+=seedStep) for (let i=(seedStep-w%seedStep)%seedStep;i<cols;i+=seedStep) {
    if (active && !active((w+i)*step,(n+j)*step)) continue;
    const type=sample(i,j);
    if (type<2 || type===255) continue;
    let head=0,tail=1,edge=false,xx=0,zz=0,xz=0,sx=0,sz=0;
    seen[i+j*cols]=255;queue[0]=i+j*cols;
    const add=(a,b)=>{if (sample(a,b)===type) {const k=b*cols+a;seen[k]=255;queue[tail++]=k;}};
    while (head<tail) {
      const k=queue[head++],a=k%cols,b=(k-a)/cols;
      sx+=a;sz+=b;xx+=a*a;zz+=b*b;xz+=a*b;
      if (!a || !b || a===cols-1 || b===rows-1) edge=true;
      if (a) add(a-1,b);if (b) add(a,b-1);if (a<cols-1) add(a+1,b);if (b<rows-1) add(a,b+1);
    }
    if (edge || tail*step*step<min || tail*step*step>max) continue;
    const cx=sx/tail,cz=sz/tail,angle=.5*Math.atan2(2*(xz/tail-cx*cz),xx/tail-cx*cx-zz/tail+cz*cz);
    const dx=Math.cos(angle),dz=Math.sin(angle);
    let lo=Infinity,hi=-Infinity,left=Infinity,right=-Infinity;
    for (let t=0;t<tail;t++) {const k=queue[t],a=k%cols-cx,b=Math.floor(k/cols)-cz,u=a*dx+b*dz,v=b*dx-a*dz;
      lo=Math.min(lo,u);hi=Math.max(hi,u);left=Math.min(left,v);right=Math.max(right,v);}
    const l=(hi-lo+1)*step,width=(right-left+1)*step,area=tail*step*step;
    out.push({x:(w+cx+(hi+lo)*dx/2-(right+left)*dz/2)*step,z:(n+cz+(hi+lo)*dz/2+(right+left)*dx/2)*step,
      dx,dz,yaw:Math.atan2(dx,dz),l,w:width,area,fill:area/(l*width),type:type-1});
  }
  return out;
}
