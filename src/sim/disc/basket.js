// Sweep the disc centre against the basket expanded by the rim and thickness.
// Dimensions correspond to golf.discBasket. A hit on the pole, band or the
// outside of the tray is a rebound, never a completed hole.
function cylinder(x,y,z,dx,dy,dz,r,low,high) {
  const a=dx*dx+dz*dz,b=x*dx+z*dz,c=x*x+z*z-r*r;
  const det=b*b-a*c;
  if (det<0 || a<1e-14 && c>0) return null;
  const side=a>1e-14?(-b-Math.sqrt(det))/a:-Infinity;
  const out=a>1e-14?(-b+Math.sqrt(det))/a:Infinity;
  if (!dy && (y<low || y>high)) return null;
  const cap=dy>0?(low-y)/dy:dy<0?(high-y)/dy:-Infinity;
  const end=dy>0?(high-y)/dy:dy<0?(low-y)/dy:Infinity;
  const t=Math.max(0,side,cap);
  if (t>Math.min(out,end,1)) return null;
  if (cap>side && cap>=0) return {t,nx:0,ny:-Math.sign(dy),nz:0};
  const u=x+t*dx,w=z+t*dz,d=Math.hypot(u,w) || 1;
  return {t,nx:u/d,ny:0,nz:w/d};
}

export function basketContact(s,b,disc,plane) {
  const x=s.px-b.x,y=s.py-b.y,z=s.pz-b.z,dx=s.x-s.px,dy=s.y-s.py,dz=s.z-s.pz;
  if (Math.max(Math.abs(x),Math.abs(z))>.46+Math.hypot(dx,dz)) return null;
  const r=disc.width,h=disc.radius+r*Math.sqrt(Math.max(0,1-plane[1]**2));
  let hit=null;
  function part(kind,radius,low,high) {
    const m=cylinder(x,y,z,dx,dy,dz,radius+r,low-h,high+h);
    if (!m || hit && m.t>=hit.t || m.nx*dx+m.ny*dy+m.nz*dz>=0) return;
    hit={...m,kind};
  }
  part('band',.27,1.3,1.46);
  part('tray',.33,.62,.82);
  part('pole',.03,0,1.53);
  part('chains',.215,.83,1.30);
  if (!hit) return null;
  const {nx,ny,nz,t,kind}=hit;
  const vx=s.vx,vy=s.vy,vz=s.vz,v=Math.hypot(vx,vy,vz),vn=vx*nx+vy*ny+vz*nz;
  const u=x+t*dx,w=z+t*dz,radial=Math.hypot(u,w);
  // A centred strike loads more chains. A grazing edge or a fast drive
  // can spit out. A descending disc entirely inside the lip drops in.
  const caught=kind==='chains' && v<19 && -vn/(v || 1)>.34+.020*v ||
    kind==='tray' && ny>0 && radial+r<.33 && v<10;
  if (caught) {
    const scale=.15/(radial || 1);
    Object.assign(s,{x:b.x+u*scale,y:b.y+.65,z:b.z+w*scale,vx:0,vy:0,vz:0,spin:0,mode:'rest',end:'basket'});
  } else {
    s.x=b.x+u+nx*.003;s.y=b.y+y+t*dy+ny*.003;s.z=b.z+w+nz*.003;
    const keep=kind==='chains'?.44:.78,e=kind==='chains'?.12:.35;
    s.vx=keep*vx-(keep+e)*vn*nx;
    s.vy=keep*vy-(keep+e)*vn*ny;
    s.vz=keep*vz-(keep+e)*vn*nz;
    s.spin*=keep;
  }
  return {kind,caught};
}
