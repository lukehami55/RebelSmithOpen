// The front of a lot, read from the ground as it was laid: where the lawn before a house ends at the walk or the street. No parcels are known.
const PUBLIC=/^(sidewalk|curb|road)$/;

/**
 * home: {x,z (middle of the front wall), dirX,dirZ (out to the street), half, left, right (free ground beside the house, left is -v)}
 * -> {line:[[x,z],[x,z]], depth (metres of front yard), walk (it ends at a public walk rather than at the street)} or null: no yard to
 *  speak of, or one the ground is not known for, or one that ends in a curve.
 */
export function frontLine(tile,home,{least=2.6,most=22}={}) {
  const {x,z,dirX,dirZ,half}=home,nx=-dirZ,nz=dirX,v0=-(half+Math.max(.2,home.left-.35)),v1=half+Math.max(.2,home.right-.35);
  const [w,n,e,s]=tile.bounds,known=(a,b)=>a>w-14 && a<e+14 && b>n-14 && b<s+14,seen=[];
  for (let k=0;k<7;k++) {
    const v=v0+(v1-v0)*(k+.5)/7;
    for (let u=1;u<=most;u+=.35) {
      const a=x+dirX*u+nx*v,b=z+dirZ*u+nz*v;
      if (!known(a,b)) return null;
      const on=tile.surfaceAt(a,b);
      if (on==='building' || on==='water') break;
      if (PUBLIC.test(on)) {seen.push([v,u,on==='sidewalk']);break;}
    }
  }
  if (seen.length<4) return null;
  const walk=seen.filter(q=>q[2]).length*2>seen.length;
  // Straight through what was met, and only where that is straight.
  const m=seen.length,mv=seen.reduce((t,q)=>t+q[0],0)/m,mu=seen.reduce((t,q)=>t+q[1],0)/m,slope=seen.reduce((t,q)=>t+(q[0]-mv)*(q[1]-mu),0)/seen.reduce((t,q)=>t+(q[0]-mv)**2,0);
  if (seen.some(([v,u])=>Math.abs(mu+slope*(v-mv)-u)>.7) || Math.abs(slope)>.35) return null;
  const back=walk?.38:2.3,at=v=>{const u=mu+slope*(v-mv)-back;return [x+dirX*u+nx*v,z+dirZ*u+nz*v];};
  if (mu-back<least) return null;
  return {line:[at(v0),at(v1)],depth:mu-back,walk};
}
