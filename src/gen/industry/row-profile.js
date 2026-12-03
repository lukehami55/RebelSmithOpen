// A coloured seed provides a direction. Read neighbouring roofs even if they are too
// weathered for a colour threshold, or broken into several patches by hatches and vents.
const difference=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
export function extendRow(im,seed,{min,max},accept) {
  const {x,z,dx,dz}=seed,scratch=Array.from({length:5},()=>[0,0,0]),get=(a,b,i)=>im.color(x+dx*a-dz*b,z+dz*a+dx*b,scratch[i]);
  const profile=(u,v)=>{
    const c=get(u,v,0),p=get(u,v-.56,1),q=get(u,v+.56,2),a=get(u,v-1.93,3),b=get(u,v+1.93,4);
    if (!c || !p || !q || !a || !b) return 0;
    // The dark aisle between two bright roofs has the same two edges in reverse.
    const brightness=c[0]+c[1]+c[2];
    if (brightness+33<Math.min(a[0]+a[1]+a[2],b[0]+b[1]+b[2]) && Math.max(...c)-Math.min(...c)<48) return 0;
    const flat=Math.max(difference(c,p),difference(c,q)),left=difference(p,a),right=difference(q,b);
    return flat<48 && Math.min(left,right)>14 && left+right>57 && left+right>flat*2.5?Math.min(120,left+right)-flat:0;
  };
  const found=[];
  for (const side of [-1,1]) {
    let last=0;
    for (let offset=2.7;offset<=17;offset+=.67) {
      if (offset-last<2.6) continue;
      const v=offset*side;
      if (!accept(x-dz*v,z+dx*v)) continue;
      let best=null;
      for (const center of [-5,0,5]) {
        if (!profile(center,v) || !profile(center-2,v) || !profile(center+2,v)) continue;
        let a=center,b=center;
        while (a>center-max && profile(a-1,v)) a--;
        while (b<center+max && profile(b+1,v)) b++;
        const length=b-a+1;
        if (length<min || length>max || Math.abs(length-seed.l)>4.3) continue;
        const u=(a+b)/2,cx=x+dx*u-dz*v,cz=z+dz*u+dx*v;
        const score=profile(u,v);
        if (!score || (im.ndvi?.(cx,cz) ?? 0)>.23 || !accept(cx,cz)) continue;
        if (!best || best.score<score) best={x:cx,z:cz,l:length,w:2.55,yaw:seed.yaw,dx,dz,score,fill:.84};
      }
      if (best) {found.push(best);last=offset;}
    }
  }
  return found;
}
