// Crowns that stand against each other. A crown's own shade is baked for a tree on its own; in a wood its sides look into its neighbours, and
// what one sees from the road is round lit crowns with dark clefts between. Which sides are closed is told by four bits a tree (east first,
// then towards +z), sent in whole steps of LIMB above the height its crown is pruned to. (Four, for then every corner of every leaf card finds
// its share without working out an angle: the squares of a direction's two parts are one together.)
export const SIDES=4;
/** More than any crown is pruned up, in metres. */
export const LIMB=32;
const CELL=16,CLOSE=1.15,TALL=.65;

/** trees: [{x,z,height,radius}] of a tile -> the bits of each. A neighbour closes a side if the crowns touch, or all but, and it is not much
 *  the lower. Past the tile's border nothing is known: there a tree in a wood is closed as it is on its other sides. */
export function hemOf(trees,bounds=null) {
  const cells=new Map(),key=(i,j)=>i*65536+j,at=v=>Math.floor(v/CELL);
  let most=0;
  trees.forEach((t,k)=>{const q=key(at(t.x),at(t.z)),l=cells.get(q);if (l) l.push(k);else cells.set(q,[k]);most=Math.max(most,t.radius);});
  return trees.map((t,k)=>{
    const reach=(t.radius+most)*CLOSE;
    let bits=0;
    for (let i=at(t.x-reach);i<=at(t.x+reach);i++) for (let j=at(t.z-reach);j<=at(t.z+reach);j++) for (const o of cells.get(key(i,j)) ?? []) {
      if (o===k) continue;
      const n=trees[o],dx=n.x-t.x,dz=n.z-t.z,d=Math.hypot(dx,dz);
      if (d<.3 || d>(t.radius+n.radius)*CLOSE || n.height<t.height*TALL) continue;
      // As wide as it is seen from here, half a side at least.
      const a=Math.atan2(dz,dx)/(2*Math.PI)*SIDES,half=Math.max(.5,Math.asin(Math.min(.9,n.radius*.7/d))/(2*Math.PI)*SIDES);
      for (let s=Math.ceil(a-half);s<=a+half;s++) bits|=1<<((s%SIDES+SIDES)%SIDES);
    }
    if (bounds && bits) {
      const past=[];let closed=0;
      for (let s=0;s<SIDES;s++) {
        const a=s/SIDES*2*Math.PI,x=t.x+Math.cos(a)*t.radius*2,z=t.z+Math.sin(a)*t.radius*2;
        if (x<bounds[0] || x>bounds[2] || z<bounds[1] || z>bounds[3]) past.push(s);else if (bits>>s&1) closed++;
      }
      if (past.length && closed*2>=SIDES-past.length) for (const s of past) bits|=1<<s;
    }
    return bits;
  });
}

/** vegLimbOf(iScale.w): the height pruned to (a field's rows keep theirs, below nought). vegHem(iScale.w,way): how far that side is closed, 0..1.
 *  vegHemmed(closed,out,up): what is left of the light there; out: from the bole 0 to the rim 1, up: from the foot 0 to the top 1. */
export const HEM=`
float vegLimbOf(float w) {return w<0.?w:mod(w,${LIMB}.);}
float vegHem(float w,vec2 way) {
  if (w<${LIMB}.) return 0.;
  vec4 on=mod(floor(w/vec4(${[1,2,4,8].map(k=>k*LIMB+'.').join()})),2.);
  vec2 q=way*way;
  return dot(q,vec2(way.x<0.?on.z:on.x,way.y<0.?on.w:on.y))/max(q.x+q.y,1e-6);
}
float vegHemmed(float closed,float out_,float up) {return 1.-VEG_CLEFT*closed*smoothstep(.15,.95,out_)*(1.-smoothstep(.5,.95,up));}
`;
/** How much of the light between two crowns is gone, at the rim. */
export const CLEFT='#define VEG_CLEFT .7\n';
