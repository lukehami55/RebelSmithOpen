// The coverage texture is centred on the player. Address it by owner, not
// fragment position: all faces of a building cross the boundary together.
export const CELLS=64,END=3000,START=2450;
export function ownerCode(tx,tz) {
  return 1+(tx & (CELLS-1))+(tz & (CELLS-1))*CELLS;
}

export function tileShare(gap,radius) {
  const t=Math.max(0,Math.min(1,(radius+70-gap)/150));
  return t*t*(3-2*t);
}

export const SCREEN_DOOR='fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))';
const SHARE=`done.g*(1.-done.a*smoothstep(${START}.,${END}.,distance(horizonEye,vFar.xz)))`;
export const HIDE=(level,whole=false,land=false)=>`
  {
    vec2 q=(vFar.xz-coverOrigin)/${256*CELLS}.;
    if (all(greaterThanEqual(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,q);
      ${whole?'':land?`if (${SCREEN_DOOR}<done.b) discard;`:'if (done.r>.5) discard;'}
      float share=${whole?'done.g==0.?1.:'+SHARE:SHARE};
      if (${SCREEN_DOOR}${level?' < ':' >= '}share) discard;
    }
  }`;

// One short per vertex. Positive is the finished tile, negative its shell.
// Zero leaves shared kit materials alone (e.g. props drawn without a tile).
export function fadeBuildings(material,uniforms,position='vWPos') {
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material);
  material.customProgramCacheKey=()=>key()+'-horizon';
  material.onBeforeCompile=(p,r)=>{
    compile.call(material,p,r);
    Object.assign(p.uniforms,uniforms);
    p.vertexShader=p.vertexShader.replace('#include <common>',`#include <common>
      uniform sampler2D finished;
      uniform vec2 coverOrigin;
      attribute float aOwner;
      varying vec4 vHandover;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vHandover=vec4(1.,0.,0.,0.);
        if (aOwner!=0.) {
          float cell=abs(aOwner)-1.;
          vec2 tile=vec2(mod(cell,${CELLS}.),floor(cell/${CELLS}.));
          vec2 uv=(mod(tile-coverOrigin/256.,${CELLS}.)+.5)/${CELLS}.;
          vec4 mask=texture2D(finished,uv);
          vHandover=vec4(mask.b,mask.g,sign(aOwner),mask.a);
        }`);
    p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>
      varying vec4 vHandover;
      uniform vec2 horizonEye;`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        if (vHandover.z>0. && vHandover.x<1. && ${SCREEN_DOOR}>=vHandover.x) discard;
        if (vHandover.z<0.) {
          float noise=${SCREEN_DOOR};
          if (noise<vHandover.x) discard;
          if (noise>=vHandover.y*(1.-vHandover.w*smoothstep(${START}.,${END}.,distance(horizonEye,${position}.xz)))) discard;
        }`);
  };
}
