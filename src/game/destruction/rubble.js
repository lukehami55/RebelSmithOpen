// Fallen stuff is ground: what walks and drives stands on it, rough underfoot, and is stopped where it rises too steeply.
export function createRubble(world,heap) {
  const bump=(x,z)=>Math.sin(x*5.3+z*1.7)*Math.sin(z*4.1-x*2.3)*.07+Math.sin(x*1.9-z*2.7)*.04;
  const firm=(x,z,y)=>{const d=heap.firm(x,z,y);return d>.02?d+bump(x,z)*Math.min(1,d*2):0;};
  return {
    at:firm,
    slope(x,z) {const e=.35;return [(firm(x+e,z,null)-firm(x-e,z,null))/(2*e),(firm(x,z+e,null)-firm(x,z-e,null))/(2*e)];},
    /** A body of radius r with its feet at y, that may step `step`: is a flank of rubble in its way? Fills {depth,nx,nz}. */
    wall(x,z,y,r,out,step=.5,steep=.5) {
      const here=firm(x,z,null);
      let worst=0;
      for (let k=0;k<8;k++) {
        const a=k*.785398,ca=Math.cos(a),sa=Math.sin(a),px=x+ca*r,pz=z+sa*r,d=firm(px,pz,null);
        if (d<.3) continue;
        const g=world.bareGroundAt?.(px,pz,y+d+1)?.y;
        if (g===undefined) continue;
        const rise=g+d-y,slope=(d-here)/r;
        // A heap a body climbs; a flank higher than a step and steeper than it can climb, it does not.
        if (rise>step && (slope>steep || rise>step+r*1.2) && d>.6) {const q=Math.min(r,(rise-step)*.6);if (q>worst) {worst=q;out.nx=-ca;out.nz=-sa;}}
      }
      out.depth=worst;
      return worst>0;
    },
  };
}
