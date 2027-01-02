// An eye that stands under trees gets used to the shade; a picture exposed for the sun shows a black floor there. While most of what the player
// looks at lies in the shade, the light of the sky is let in stronger. Sunlit grass has most of its light from the sun and keeps its brightness
// (and the light meter of the high tier, render/camera-look.js, closes again by what the shade has gained).

/** What is added at most, in parts of what is there: to the sky's light, to what shines back, to the light of leaves and bark, which are
 *  lit through as well and need less. */
const EYE={sky:4,mirror:1.2,leaves:2.2};
/** Seconds an eye takes to open, and to close again. */
const OPEN=1.6,CLOSE=1.1;
const SPOTS=[[0,0,2],[3,0,2],[6,-.5,1],[6,0,2],[6,.5,1],[11,-.5,1],[11,0,1.5],[11,.5,1],[18,-.45,1],[18,0,1],[18,.45,1],[27,-.3,.7],[27,.3,.7]];

/** How much of the ground ahead lies in the shade of crowns, 0..1. trees: {x,z,r,h}; sun: the direction to it. Pure. */
export function shaded(at,yaw,trees,sun) {
  const lean=.6/Math.max(.2,sun.y);
  let sum=0,all=0;
  for (const [far,turn,w] of SPOTS) {
    const x=at.x+Math.sin(yaw+turn)*far,z=at.z+Math.cos(yaw+turn)*far;
    all+=w;
    if (trees.some(t=>(x+sun.x*lean*t.h-t.x)**2+(z+sun.z*lean*t.h-t.z)**2<t.r*t.r)) sum+=w;
  }
  return sum/all;
}
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};

export function createShade({sky,scene,world},view) {
  const trees=[],eye={...EYE},plants=world?.plants,low=plants?.prototypes?.uniforms.uMinAmbient.value;
  // Each light with the value its place was lit with, whoever set it, and how much the eye adds.
  const lights=[[sky.probe,'intensity','sky'],[scene,'environmentIntensity','mirror'],...(low?['x','y','z'].map(k=>[low,k,'leaves']):[])].map(([of,key,part])=>({of,key,part,base:0,now:NaN}));
  let open=0,want=0,wait=0,place=null;
  return {
    eye,
    get open() {return open;},
    /** Looks at the ground from `at` along yaw, a few times a second, and follows slowly. Another place (a hole) begins as it is. */
    update(dt,at,yaw,here) {
      wait-=dt;
      const fresh=here!==place;
      if (wait<=0 || fresh) {
        wait=.35;
        view.solids.crowns(at.x+Math.sin(yaw)*12,at.z+Math.cos(yaw)*12,34,trees);
        want=smooth(.2,.75,shaded(at,yaw,trees,sky.light.direction))*(1-(sky.night ?? 0));
      }
      open=fresh?want:open+(want-open)*(1-Math.exp(-dt/(want>open?OPEN:CLOSE)));
      if (Math.abs(want-open)<.004) open=want;
      place=here;
      let changed=false;
      for (const l of lights) {
        if (l.of[l.key]!==l.now) l.base=l.of[l.key];
        l.now=l.base*(1+eye[l.part]*open);
        if (l.of[l.key]!==l.now) {l.of[l.key]=l.now;changed=true;}
      }
      if (!changed || !plants) return;
      // Leaves and bark have a light of their own (gen/vegetation/glsl.js), measured from the same sky.
      const [{base,now}]=lights;
      sky.probe.intensity=base*(1+eye.leaves*open);plants.measureSky();sky.probe.intensity=now;
    },
  };
}
