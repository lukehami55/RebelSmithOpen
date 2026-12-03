// Stroke centre paths in metres, viewed from the approach. Designation ink
// occupies about 6 by 18 m. Chamfered turns preserve the counters in 6, 8, 9.
const paths={
  0:[[[-1.4,8],[1.4,8],[2.1,7],[2.1,-7],[1.4,-8],[-1.4,-8],[-2.1,-7],[-2.1,7],[-1.4,8]]],
  1:[[[-2,5.2],[0,8],[0,-8]]],
  2:[[[-2,5.6],[-2,7],[ -1.4,8],[1.4,8],[2.1,7],[2.1,3],[-2.1,-4],[-2.1,-8],[2.1,-8]]],
  3:[[[-2,8],[2.1,8],[2.1,1],[.9,0],[2.1,-1],[2.1,-7],[1.3,-8],[-2.1,-8]],[[-.9,0],[1.2,0]]],
  4:[[[1.3,-8],[1.3,8],[-2.1,-2],[2.8,-2]]],
  5:[[[2,8],[-2.1,8],[-2.1,1],[1.3,1],[2.1,0],[2.1,-7],[1.2,-8],[-2.1,-8]]],
  6:[[[2,8],[-1.3,8],[-2.1,7],[-2.1,-7],[-1.3,-8],[1.3,-8],[2.1,-7],[2.1,-1],[1.3,0],[-2.1,0]]],
  7:[[[-2.1,8],[2.1,8],[-.6,-8]]],
  8:[[[-1.3,0],[-2.1,1],[-2.1,7],[-1.3,8],[1.3,8],[2.1,7],[2.1,1],[1.3,0],[-1.3,0],[-2.1,-1],[-2.1,-7],[-1.3,-8],[1.3,-8],[2.1,-7],[2.1,-1],[1.3,0]]],
  9:[[[-2.1,-8],[1.3,-8],[2.1,-7],[2.1,7],[1.3,8],[-1.3,8],[-2.1,7],[-2.1,1],[-1.3,0],[2.1,0]]],
  L:[[[-2,8],[-2,-8],[2.1,-8]]],C:[[[2.1,8],[-1.2,8],[-2.1,7],[-2.1,-7],[-1.2,-8],[2.1,-8]]],
  R:[[[-2,-8],[-2,8],[1.2,8],[2.1,7],[2.1,1],[1.2,0],[-2,0],[2.1,-8]]],
};
export function designationPaint(text,stroke,u,v,sign) {
  const digits=text.match(/^\d+/)[0],suffix=text.slice(digits.length);
  const draw=(ch,offset,base)=>{
    for(const path of paths[ch])for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[c,d]=path[i],l=Math.hypot(c-a,d-b),ex=(c-a)/l*.86,ey=(d-b)/l*.86;
      stroke(u-sign*(offset+a-ex),base+sign*(b-ey),u-sign*(offset+c+ex),base+sign*(d+ey),1.8);
    }
  };
  if(suffix)draw(suffix,0,v);
  [...digits].forEach((ch,i)=>draw(ch,(i-(digits.length-1)/2)*9.4,v+(suffix?sign*24:0)));
}
function clip(ring,box){
  for(let k=0;k<4 && ring.length;k++){
    const axis=k%2,edge=box[k],out=[];let a=ring.at(-1),da=(a[axis]-edge)*(k<2?1:-1);
    for(const b of ring){
      const db=(b[axis]-edge)*(k<2?1:-1);
      if((da<0)!==(db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
      if(db>=0)out.push(b);a=b;da=db;
    }
    ring=out;
  }
  return ring;
}
// A wide stripe can cross the tile when its centreline never enters it. Clip
// the ink itself, and use common subdivisions on both sides of the seam.
export function paintStrip(r,a,b,width,color,box) {
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.001)return;
  const ux=-dz/l*width/2,uz=dx/l*width/2,steps=Math.ceil(l/8);
  const vertex=(t,side)=>[a[0]+t*dx+side*ux,a[1]+t*dz+side*uz];
  for(let i=0;i<steps;i++){
    const t=i/steps,h=(i+1)/steps,ax=a[0]+dx*t,az=a[1]+dz*t,bx=a[0]+dx*h,bz=a[1]+dz*h;
    if(Math.max(ax,bx)+Math.abs(ux)<=box[0]||Math.min(ax,bx)-Math.abs(ux)>=box[2]||
      Math.max(az,bz)+Math.abs(uz)<=box[1]||Math.min(az,bz)-Math.abs(uz)>=box[3])continue;
    const shape=clip([vertex(t,1),vertex(h,1),vertex(h,-1),vertex(t,-1)],box);
    if(shape.length>=3)r.paint.push({shape,color});
  }
}

function halfTriangle(ring,x,z,upper) {
  const out=[],distance=p=>(p[0]-x+p[1]-z-4)*(upper?1:-1);
  let a=ring.at(-1),da=distance(a);
  for(const b of ring){
    const db=distance(b);
    if((da<0)!==(db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    if(db>=0)out.push(b);a=b;da=db;
  }
  return out;
}
// The ground triangulator uses 4 m squares with a NE/SW diagonal on airport
// flats. Match that triangulation instead of interpolating across the tile lip.
export function drapeRunway(items,tile) {
  if(!tile.field)return items;
  const out=[];
  for(const item of items){
    if(!item.shape){out.push(item);continue;}
    const xs=item.shape.map(p=>p[0]),zs=item.shape.map(p=>p[1]);
    for(let z=4*Math.floor(Math.min(...zs)/4);z<Math.max(...zs);z+=4)for(let x=4*Math.floor(Math.min(...xs)/4);x<Math.max(...xs);x+=4){
      const ring=clip(item.shape,[x,z,x+4,z+4]);if(ring.length<3)continue;
      for(const upper of [false,true]){
        const shape=halfTriangle(ring,x,z,upper);
        if(shape.length>=3)out.push({...item,shape});
      }
    }
  }
  return out;
}
export function runwayHeight(tile,x,z) {
  const i=4*Math.floor(x/4),j=4*Math.floor(z/4),u=(x-i)/4,v=(z-j)/4,f=tile.field;
  const b=f.height(i+4,j,false),c=f.height(i,j+4,false);
  return u+v<=1?f.height(i,j,false)*(1-u-v)+b*u+c*v:f.height(i+4,j+4,false)*(u+v-1)+b*(1-v)+c*(1-u);
}
