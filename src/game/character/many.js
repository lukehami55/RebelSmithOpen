// Many different bodies in one draw. Each is some runs of triangles out of one shared geometry; a frame's list of runs goes to the card in a single
// call (WEBGL_multi_draw, which three reaches through its batched meshes; without it three draws them one by one), and one small picture of numbers
// says whose each run is. What is not worn is not in the list, and in every pass whoever stands outside it is left out.
import {DataTexture,FloatType,Frustum,Matrix4,Mesh,RGBAFormat,Sphere,Vector3} from 'three';

const WIDE=128,ROWS=40;
/** The picture of numbers: whose each run is, list after list, and then what is said of each body, handed out anew every frame. */
export function createLedger(lists) {
  const data=new Float32Array(WIDE*ROWS*4),texture=new DataTexture(data,WIDE,ROWS,RGBAFormat,FloatType),first=[];
  let free=0,at=0;
  for (const n of lists) {first.push(free);free+=Math.ceil(n/4);}
  return {data,texture,first,
    begin() {at=free;},
    /** Room for n texels: the first one's number, or -1 when the picture is full. */
    room(n) {const t=at;if (at+n>WIDE*ROWS) return -1;at+=n;return t;},
    done() {if (at>free) texture.needsUpdate=true;}};
}
/** For the shaders of all who are drawn from it: told(i) is texel i, whose() the first texel of whoever this run belongs to. */
export const LEDGER=`
#ifndef GL_ANGLE_multi_draw
#define gl_DrawID _gl_DrawID
uniform int _gl_DrawID;
#endif
uniform highp sampler2D uTold;uniform int uList;
vec4 told(int i){return texelFetch(uTold,ivec2(i&${WIDE-1},i>>${Math.log2(WIDE)}),0);}
int whose(){return int(told(uList+(gl_DrawID>>2))[gl_DrawID&3]+.5);}
mat4 placeOf(int i){vec4 a=told(i),b=told(i+1),c=told(i+2);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
`;

/** One tier's runs this frame. base: its list's first texel; cap: runs at most. */
export function createRuns(ledger,base,cap) {
  const starts=new Int32Array(cap),counts=new Int32Array(cap),full=new Int32Array(cap),ball=[],ends=[],told=ledger.data;
  let n=0,m=0;
  return {starts,counts,told,base,
    /** Runs, and bodies, in the list. */
    get n() {return n;},get bodies() {return m;},
    begin() {n=m=0;},
    /** Whose numbers are at texel who, inside a ball of radius r; runs: [first index, how many, ...]. */
    add(who,x,y,z,r,runs) {
      if (n+runs.length/2>cap) return;
      for (let i=0;i<runs.length;i+=2) {starts[n]=runs[i]*4;full[n]=runs[i+1];told[base*4+n++]=who;}
      ball[m*4]=x;ball[m*4+1]=y;ball[m*4+2]=z;ball[m*4+3]=r;ends[m++]=n;
    },
    /** Leaves out whoever is outside these planes; gives how many runs are left to go through. */
    within(planes) {
      let i=0,last=0;
      for (let k=0;k<m;k++) {
        const o=k*4,x=ball[o],y=ball[o+1],z=ball[o+2],r=ball[o+3],end=ends[k];
        let seen=true;
        for (let j=0;j<6;j++) {const p=planes[j],v=p.normal;if (v.x*x+v.y*y+v.z*z+p.constant<-r) {seen=false;break;}}
        for (;i<end;i++) counts[i]=seen?full[i]:0;
        if (seen) last=end;
      }
      return last;
    }};
}

const frustum=new Frustum(),seen=new Matrix4();
/** The mesh. runs: what the picture shows; shade: what the shadow maps show instead (none: nothing is cast). */
export class Many extends Mesh {
  constructor(geometry,material,runs,shade=null) {
    super(geometry,material);
    // What three asks of a batched mesh. Its own pictures of matrices are not used: the shaders read the ledger.
    this.isBatchedMesh=true;this._colorsTexture=null;this._multiDrawCount=0;
    this.runs=runs;this.shade=shade;this.boundingSphere=new Sphere(new Vector3(),1e4);
    this.frustumCulled=false;this.castShadow=!!shade;this.receiveShadow=true;this.visible=false;
    this.use(runs);
  }
  use(runs,camera=null) {
    this._multiDrawStarts=runs.starts;this._multiDrawCounts=runs.counts;
    if (camera) this._multiDrawCount=runs.within(frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth).planes);
  }
  raycast() {}
  onBeforeRender(renderer,scene,camera) {this.use(this.runs,camera);}
  onBeforeShadow(renderer,object,camera,shadowCamera) {this.use(this.shade,shadowCamera);}
}
