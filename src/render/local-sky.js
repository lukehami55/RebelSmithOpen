// A small height field shared by the ground, windows and car. Each sample
// stores a vertical interval, foliage coverage and occupancy. Empty texels
// are zero, so dividing by occupancy also works on filtered silhouettes.
import * as THREE from 'three';
import {env} from './environment.js';

const SIZE=256,CELL=.75,SPAN=SIZE*CELL;
const overlaps=(tile,x,z)=>{
  const [w,n,e,s]=tile.bounds;
  return e>=x-28 && s>=z-28 && w<=x+SPAN+28 && n<=z+SPAN+28;
};
const blank=new THREE.DataTexture(new Uint8Array(4),1,1);
blank.needsUpdate=true;
export const localUniforms={localHeights:{value:blank},localBox:{value:new THREE.Vector4()},localLeaves:env.uLeaf,localTrees:{value:.5}};

export function drawHeights(data,tiles,x,y,z) {
  data.fill(0);
  const code=h=>Math.min(255,Math.max(0,Math.round(h-y)));
  const xs=[];
  for (const tile of tiles) {
    if (!tile.shown || !overlaps(tile,x,z)) continue;
    const list=tile.meta?.vegetation?.list;
    let tree=0;
    for (const c of tile.colliders ?? []) {
      if (c.kind==='tree') {
        const t=list?.[tree++];
        if (!t || c.gone || t.gone || t.x!==c.x || t.z!==c.z || t.h<2) continue;
        const cx=(t.x-x)/CELL-.5,cz=(t.z-z)/CELL-.5,r=Math.min(14,t.r)/CELL;
        if (cx+r<0 || cx-r>=SIZE || cz+r<0 || cz-r>=SIZE || !(r>0)) continue;
        const base=c.y0+.5;
        for (let j=Math.max(0,Math.ceil(cz-r));j<=Math.min(SIZE-1,cz+r);j++) {
          for (let i=Math.max(0,Math.ceil(cx-r));i<=Math.min(SIZE-1,cx+r);i++) {
            const d2=((i-cx)**2+(j-cz)**2)/(r*r);
            if (d2>1) continue;
            const k=(j*SIZE+i)*4,f=Math.sqrt(1-d2),top=code(base+t.h*(.63+.37*f));
            if (data[k+3] && (!data[k+2] || data[k]>=top)) continue;
            data[k]=top;data[k+1]=code(base+t.h*(.63-.38*f));data[k+2]=255;data[k+3]=255;
          }
        }
      } else if (c.kind==='building' && c.ring && !c.gone && !c.standin && c.y1>y && c.y1-c.y0>1) {
        // A visible tile can reach far outside the reflection map. The
        // collider index has already measured these footprints.
        const b=c.box;
        if (b && (b[2]<x || b[0]>=x+SPAN || b[3]<z || b[1]>=z+SPAN)) continue;
        const ring=c.ring,top=code(c.y1),bottom=code(c.y0);
        let min=b?.[1] ?? Infinity,max=b?.[3] ?? -Infinity;
        if (!b) for (const p of ring) {min=Math.min(min,p[1]);max=Math.max(max,p[1]);}
        for (let j=Math.max(0,Math.ceil((min-z)/CELL-.5));j<SIZE && z+(j+.5)*CELL<max;j++) {
          let n=0;
          const row=z+(j+.5)*CELL;
          for (let i=0,a=ring[ring.length-1];i<ring.length;a=ring[i++]) {
            const b=ring[i];
            if ((a[1]>row)!==(b[1]>row)) xs[n++]=(a[0]+(row-a[1])*(b[0]-a[0])/(b[1]-a[1])-x)/CELL-.5;
          }
          // A single span is the common case, even on concave buildings.
          if (n>2) {xs.length=n;xs.sort((a,b)=>a-b);}
          else if (n===2 && xs[0]>xs[1]) {const tmp=xs[1];xs[1]=xs[0];xs[0]=tmp;}
          for (let h=1;h<n;h+=2) for (let i=Math.max(0,Math.ceil(xs[h-1]));i<SIZE && i<xs[h];i++) {
            const k=(j*SIZE+i)*4,occupied=data[k+3] && !data[k+2];
            data[k]=occupied?Math.max(data[k],top):top;
            data[k+1]=occupied?Math.min(data[k+1],bottom):bottom;
            data[k+2]=0;data[k+3]=255;
          }
        }
      }
    }
  }
}

// Snap to whole mip blocks, so a moving eye does not slide the shade
// around. No data uploads while the local neighborhood is unchanged.
export function createLocalSky(world,enabled=true) {
  const box=localUniforms.localBox.value;
  box.set(0,0,0,0);
  if (!enabled) return null;
  const data=new Uint8Array(SIZE*SIZE*4),map=new THREE.DataTexture(data,SIZE,SIZE);
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  localUniforms.localHeights.value=map;
  let dirty=true,changes=-1,visible=0;
  const stats={updates:0,ms:0,worst:0};
  let trees=-1; // the share of the ground about that lies under trees; what panes mirror goes by it
  const off=world.onTile((kind,tile)=>{if (!tile || overlaps(tile,box.x,box.z)) dirty=true;});
  return {
    stats,
    update(p) {
      const T=localUniforms.localTrees;if (trees>=0) T.value+=(trees-T.value)*.01;
      const x=12*Math.round(p.x/12)-SPAN/2,z=12*Math.round(p.z/12)-SPAN/2,y=24*Math.round(p.y/24)-72;
      let count=0;
      for (const tile of world.tiles.values()) if (tile.shown && overlaps(tile,x,z)) count++;
      if (!dirty && count===visible && changes===world.destroyed?.size && x===box.x && y===box.y && z===box.z) return;
      visible=count;
      const start=performance.now();
      dirty=false;changes=world.destroyed?.size;
      drawHeights(data,world.tiles.values(),x,y,z);
      box.set(x,y,z,1/SPAN);
      let under=0;for (let i=2;i<data.length;i+=4*7) under+=data[i];
      const first=trees<0;trees=under/255/(data.length/28);if (first) localUniforms.localTrees.value=trees;
      map.needsUpdate=true;
      stats.updates++;stats.ms=performance.now()-start;stats.worst=Math.max(stats.worst,stats.ms);
    },
    dispose() {
      off?.();map.dispose();
      if (localUniforms.localHeights.value===map) {localUniforms.localHeights.value=blank;box.w=0;}
    }
  };
}

// The picture holds whole metres, but the card reads its bytes as 0 to 1: with LOCAL_METRES 255 the heights are true, and walls and
// crowns are met. Ground and panes were tuned with 1 (next to nothing is met); only the player's car asks for true ones so far.
export const LOCAL_SKY=/* glsl */`
#ifndef LOCAL_METRES
#define LOCAL_METRES 1.
#endif
uniform sampler2D localHeights;
uniform vec4 localBox;
uniform float localLeaves;
float localFade(vec2 uv){
  vec2 edge=abs(uv-.5);
  return 1.-smoothstep(.35,.485,max(edge.x,edge.y));
}
// Trace a broad cone. Near hits have sharper edges than distant ones.
// Return occlusion by walls and foliage separately for different tints.
vec2 localBlock(vec3 p,vec3 ray){
  if (localBox.w==0. || ray.y<-.38 || ray.y>.96) return vec2(0.);
  vec2 uv=(p.xz-localBox.xz)*localBox.w;
  float fade=localFade(uv);
  if (fade<=0.) return vec2(0.);
  vec2 hit=vec2(0.);
  float travel=1.85;
  for (int i=0;i<9;i++){
    vec2 q=uv+ray.xz*(localBox.w*travel);
    vec4 t=textureLod(localHeights,q,max(0.,float(i)*.32-.7));
    vec3 h=t.rgb*vec3(vec2(LOCAL_METRES),1.)/max(.002,t.a);
    float y=p.y-localBox.y+ray.y*travel;
    float span=min(h.r-y,y-h.g);
    float weight=smoothstep(-.8,.9,span)*smoothstep(.06,.74,t.a)*localFade(q);
    hit=max(hit,weight*vec2(1.-h.b,h.b));
    travel*=1.54;
  }
  return hit*fade;
}
vec3 localTint(vec2 hit){
  return mix(mix(vec3(1.),vec3(.105,.19,.105),hit.y*(.29+.71*localLeaves)),vec3(.22,.21,.20),hit.x);
}
`;
