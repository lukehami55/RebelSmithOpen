// How far it is to the edge of the paving, for all tiles near the eye in one texture.
//
// A worn drive has to know where its edge is: earth, moss and the lawn come in from there. That stands in its tile's cover, and a cover each
// meant a material each, so the drives of thirty tiles were thirty draws of each kind. But the edge is all a drive asks for, and only within REACH
// metres. So this one number of each cover lies here once more, a layer a tile, and all drives share a material again.
//
// The layers are laid out like tiles on a floor, SIDE by SIDE and over again: which one a place belongs to follows from the place alone. A layer
// changes hands long before the eye comes near enough to read it, and at once where it could not (a jump, a tile that came late).
import * as THREE from 'three';

export const REACH=160; // metres from the eye within which the edge is read (laid.js)
const TILE=256,PAD=4,SIDE=4,SIZE=TILE+2*PAD,EDGE=2*SIZE*SIZE*4+2; // where in a cover it begins: its third layer, the third number (gen/ground/cover.js)
const SURE=REACH+40; // the eye may be drawn from a little beside where it was asked about
const mod=v=>v&SIDE-1;

export const EDGE_PARS=/* glsl */`
uniform sampler2DArray edges;
/** Metres to the edge of the paving, 0 on it. The steps are taken from the place itself: the layer changes from one tile to the next. */
float edgeAt(vec2 w){
  vec2 t=floor(w/${TILE}.);ivec2 at=ivec2(t)&${SIDE-1};
  return (128.-textureGrad(edges,vec3((w-t*${TILE}.+${PAD}.)/${SIZE}.,at.x+at.y*${SIDE}),dFdx(w)/${SIZE}.,dFdy(w)/${SIZE}.).r*255.)/32.;
}
`;

export class EdgeMap {
  constructor() {
    const t=this.texture=new THREE.DataArrayTexture(new Uint8Array(SIZE*SIZE*SIDE*SIDE),SIZE,SIZE,SIDE*SIDE);
    // Read as a cover is (textures.js).
    Object.assign(t,{format:THREE.RedFormat,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:2});
    this.sources=new Map(); // 'tx,tz' -> the source of the tile that stands there
    this.lies=new Array(SIDE*SIDE).fill(null); // what each layer holds: a source, or null: no edge anywhere
    this.sent=0;
  }
  static at({bounds:[w,n,e]}) {return Math.abs(e-w-SIZE)<1e-6?`${Math.round((w+PAD)/TILE)},${Math.round((n+PAD)/TILE)}`:null;}
  /** A tile with drives. (A far patch has other bounds, and lies beyond where the edge is read.) */
  add(source) {const key=source.cover?.image?.data && EdgeMap.at(source);if (key) this.sources.set(key,source);}
  drop(source) {const key=EdgeMap.at(source);if (key && this.sources.get(key)===source) this.sources.delete(key);}
  /** Before a picture from x, z: all that may be read in it is right; of what comes next, one layer a picture. */
  follow(x,z) {
    const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE);
    let ahead=true;
    for (let j=tz-1;j<=tz+1;j++) for (let i=tx-1;i<=tx+1;i++) {
      const layer=mod(i)+mod(j)*SIDE,source=this.sources.get(`${i},${j}`) ?? null;
      if (this.lies[layer]===source) continue;
      const near=Math.hypot(Math.max(i*TILE-x,x-(i+1)*TILE,0),Math.max(j*TILE-z,z-(j+1)*TILE,0))<SURE;
      if (!near && !ahead) continue;
      if (!near) ahead=false;
      this.lay(layer,source);
    }
  }
  lay(layer,source) {
    const n=SIZE*SIZE,into=this.texture.image.data,o=layer*n,from=source?.cover.image.data;
    if (from) for (let k=0,c=EDGE;k<n;k++,c+=4) into[o+k]=from[c];else into.fill(0,o,o+n);
    this.lies[layer]=source;
    this.texture.addLayerUpdate(layer);this.texture.needsUpdate=true;this.sent++;
  }
}
