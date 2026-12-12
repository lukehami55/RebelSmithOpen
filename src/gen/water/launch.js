// The measured slab plus room to float clear of a trailer beyond its toe.
export function launchLanes(tile) {
  const lanes=[];
  for (const {ramp} of tile.ruralPlan ?? []) if (ramp) {
    const {x,z,l,w,yaw}=ramp,ux=Math.sin(yaw),uz=Math.cos(yaw),mid=5-.16*l;
    lanes.push({x:x+ux*mid,z:z+uz*mid,ux,uz,hu:l/2+5,hv:w/2+.65});
  }
  return lanes;
}

export function inLaunch(lanes,x,z,pad=0) {
  return lanes.some(b=>Math.abs((x-b.x)*b.ux+(z-b.z)*b.uz)<b.hu+pad &&
    Math.abs((z-b.z)*b.ux-(x-b.x)*b.uz)<b.hv+pad);
}

// Cut the straight section at the two tyre paths per lane. All offsets stay
// inside the slab, including on narrow single-track launches.
export function launchSlab(mesh,vtx,half,a,b,{lanes,w}) {
  const quad=(l,r)=>mesh.quad(vtx(l,b),vtx(r,b),vtx(r,a),vtx(l,a));
  if (half(a)>w/2 || half(b)>w/2) {
    mesh.quad(vtx(-half(b),b),vtx(half(b),b),vtx(half(a),a),vtx(-half(a),a));
    return;
  }
  const width=w/lanes,track=Math.min(.87,width*.27);
  for (let i=0;i<lanes;i++) {
    const c=-w/2+(i+.5)*width;
    let left=c-width/2;
    for (const t of [c-track,c+track]) {
      quad(left,t-.3);quad(t-.3,t);quad(t,t+.3);
      left=t+.3;
    }
    quad(left,c+width/2);
  }
}

// Darken the splash zone and algae stain below it on the actual slab and grooves.
// Use ramp-local distances so split slabs and angled lanes match.
export function wearLaunch(packet,{x,z,yaw,w,lanes,l},level) {
  const {position:p,color}=packet,dx=Math.sin(yaw),dz=Math.cos(yaw);
  const width=w/lanes,track=Math.min(.87,width*.27);
  for (let i=0;i<p.length;i+=3) {
    const u=(p[i]-x)*dz-(p[i+2]-z)*dx,v=(p[i]-x)*dx+(p[i+2]-z)*dz;
    const h=p[i+1]-level+.06*Math.sin(2*u+.8*v)+.035*Math.cos(3*v-u);
    const stain=Math.max(0,Math.min(1,(.32-h)/.42));
    const splash=Math.max(0,1-Math.abs(h-.18)/.65);
    const offset=Math.abs((u+w/2)%width-width/2);
    const tyre=Math.max(0,1-Math.abs(offset-track)/.32)*Math.max(0,Math.min(1,(v/l+.5)*10,1-v/3));
    const dark=.12*splash+tyre*(.13+.04*Math.cos(1.7*v+u));
    color[i]*=1-.21*stain-dark;
    color[i+1]*=1-.11*stain-dark;
    color[i+2]*=1-.19*stain-dark;
  }
}
