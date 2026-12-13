// The roofs of a tile that stand clear of the ground, as triangles (x, underside, z) seen from above: fuel canopies, carports and
// shelters (meta.buildings.covers), and every prism collider that hangs over what lies beneath it (porch and stand roofs, raised
// decks, bridge decks, skyways). Snow blows in under the edge, the more the higher the roof. Pure: no three.
import earcut from 'earcut';

const LIFT=1.9,SMALL=2.5;
// Roofs of roofs: what stands on a roof shelters only the roof, which nothing shows.
const SKIP=/^(roof\.|tree|car$|person|plant|hedge|crop|water\.|lamp|sign|signal|pole|stairs|wall|fence|industry\.(pile|windrow))/;

const area=ring=>{let a=0;for (let i=0,j=ring.length-1;i<ring.length;j=i++) a+=(ring[j][0]-ring[i][0])*(ring[j][1]+ring[i][1]);return a/2;};
/** The ring moved in by d metres; a ring too small for it shrinks toward its middle instead. */
export function inset(ring,d) {
  const n=ring.length,s=Math.sign(area(ring)) || 1,out=[];
  for (let i=0;i<n;i++) {
    const a=ring[(i+n-1)%n],b=ring[i],c=ring[(i+1)%n];
    let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];
    const lu=Math.hypot(ux,uz) || 1,lv=Math.hypot(vx,vz) || 1;
    ux/=lu;uz/=lu;vx/=lv;vz/=lv;
    // Inward normals of the two edges meeting here, and their mitre.
    const nx=-uz*s,nz=ux*s,mx=-vz*s,mz=vx*s,hx=nx+mx,hz=nz+mz,k=hx*nx+hz*nz;
    if (k<.3) return null;
    out.push([b[0]+hx*d/k,b[1]+hz*d/k]);
  }
  return Math.sign(area(out))===Math.sign(area(ring)) && Math.abs(area(out))>Math.abs(area(ring))*.15?out:null;
}
const shrink=(ring,d)=>inset(ring,d) ?? (()=>{
  const cx=ring.reduce((s,p)=>s+p[0],0)/ring.length,cz=ring.reduce((s,p)=>s+p[1],0)/ring.length;
  return ring.map(([x,z])=>[cx+(x-cx)*.6,cz+(z-cz)*.6]);
})();

/** Float32Array of triangles [x,y,z]*3 (y the underside); ground(x,z,yHint) -> {y} | null, the surface below a height. */
export function roofsOf(tile,ground) {
  const out=[];
  const big=ring=>{
    if (ring.length<3 || Math.abs(area(ring))<SMALL) return false;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for (const [x,z] of ring) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    return Math.min(x1-x0,z1-z0)>=1;
  };
  const put=(ring,under,lift,deck=false)=>{
    if (!deck && !big(ring)) return;
    // Deck colliders are consecutive strips of one roof. Insetting each
    // separately opens a slot across the carriageway at every girder join.
    // Keep their common vertices exact, including at tile boundaries.
    const r=deck?ring:shrink(ring,Math.min(2.5,Math.max(.25,lift*.18))),flat=r.flat(),tri=earcut(flat);
    for (const i of tri) out.push(flat[i*2],under,flat[i*2+1]);
  };
  const liftOf=(ring,under)=>{
    const cx=ring.reduce((s,p)=>s+p[0],0)/ring.length,cz=ring.reduce((s,p)=>s+p[1],0)/ring.length,g=ground(cx,cz,under-.3);
    return g?under-g.y:0;
  };
  for (const c of tile.meta?.buildings?.covers ?? []) put(c.outer,c.y,liftOf(c.outer,c.y));
  // Any kit may say so itself: meta.<kit>.shelters = [{ring,y}].
  for (const m of Object.values(tile.meta ?? {})) for (const s of m?.shelters ?? []) put(s.ring,s.y,liftOf(s.ring,s.y));
  for (const c of tile.colliders ?? []) {
    if (c.type!=='prism' || !c.ring || c.standin || c.gone || c.y1-c.y0>6 || SKIP.test(c.kind ?? '') || !big(c.ring)) continue;
    const lift=liftOf(c.ring,c.y0);
    if (lift>=LIFT) put(c.ring,c.y0,lift,c.kind==='deck' && (c.material==='concrete' || c.material==='metal'));
  }
  return new Float32Array(out);
}
