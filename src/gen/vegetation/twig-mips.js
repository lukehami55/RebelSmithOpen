// The smaller pictures of bare twigs. Averaged, fine lines go to a grey haze, and sharpened again to crumbs where they fork. Far off one sees fewer
// lines of a real tree, not fainter ones: so every level is drawn anew, the thick wood first, each line half a texel wide at least, then finer and
// finer until as much of the card is covered as near by. A fork is never thicker than what bears it: what is drawn hangs together.
const WIDE=.5,LAST=32;

/** Lines of one twig as placed on a card, in shares of it (row 0 the tip). position, aux: of its geometry, four corners to a stick, aux.w -1 the bare twig and
 *  aux.x what it goes by in rank; toCard: (x,y,z) -> [u,v]. */
export function linesOn(position,aux,toCard,out=[]) {
  for (let i=0;i<aux.length/4;i++) {
    if (aux[i*4+3]!==-1) continue;
    const c=[0,1,2,3].map(k=>toCard(position[(i+k)*3],position[(i+k)*3+1],position[(i+k)*3+2])),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    out.push({a:mid(c[0],c[1]),b:mid(c[2],c[3]),wide:Math.max(Math.hypot(c[0][0]-c[1][0],c[0][1]-c[1][1]),Math.hypot(c[2][0]-c[3][0],c[2][1]-c[3][1])),rank:aux[i*4]});
    i+=3;
  }
  return out;
}
function draw(lines,n,size) {
  const out=new Uint8ClampedArray(size*size);
  for (let k=0;k<n;k++) {
    const {a,b,wide}=lines[k],ax=a[0]*size,ay=a[1]*size,dx=b[0]*size-ax,dy=b[1]*size-ay,l=dx*dx+dy*dy || 1e-9,half=Math.max(WIDE,wide*size)/2+.5;
    for (let y=Math.max(0,Math.floor(Math.min(ay,ay+dy)-half));y<=Math.min(size-1,Math.max(ay,ay+dy)+half);y++) for (let x=Math.max(0,Math.floor(Math.min(ax,ax+dx)-half));x<=Math.min(size-1,Math.max(ax,ax+dx)+half);x++) {
      const px=x+.5-ax,py=y+.5-ay,t=Math.max(0,Math.min(1,(px*dx+py*dy)/l)),v=Math.min(1,half-Math.hypot(px-dx*t,py-dy*t))*255;
      if (v>out[y*size+x]) out[y*size+x]=v;
    }
  }
  return out;
}
const mean=m=>m.reduce((n,v)=>n+v,0)/m.length;
/** mask: the twigs of a card, size² -> its smaller levels, from size/2 to LAST; below that they are averaged (textures.js). */
export function twigLevels(lines,mask,size) {
  const whole=mean(mask),own=[...lines].sort((a,b)=>b.rank-a.rank),out=[];
  for (let s=size/2;s>=LAST;s/=2) {
    let lo=1,hi=own.length;
    while (lo<hi) {const m=(lo+hi)>>1;if (mean(draw(own,m,s))<whole) lo=m+1;else hi=m;}
    out.push(draw(own,lo,s));
  }
  return out;
}
