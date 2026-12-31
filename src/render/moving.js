// The shadows of what moves, laid over the two outer shadow maps every frame.
//
// Those maps are drawn when their box steps, ten metres apart (sun.js): right for a town, but a walker's head, a car's roof and every
// car down the street are read from them too (chunks.js: what hangs high above its shadow has a soft edge and is asked of the coarser
// map). Drawn with the town, those shadows stood still and then jumped after their owners. So the outer maps are drawn with only what
// stands. Then, each frame, the few texels under each mover are put aside, the movers are drawn on top, and before the next time the
// texels are put back. No map is drawn anew for a step someone takes, and no shader knows of it.
//
// Nobody has to say that his thing moves: whatever is not streamed with the town is watched, and laid over as soon as it stirs (watch.js).
// moves() is for those who know better than a look at their meshes where their casters are: people, cars, trains.
import {Vector4} from 'three';
import {mapOf,servedBefore} from './cascades.js';
import {Watch} from './watch.js';

const held=new Set();
/** on: are they laid over at all (render/together.js)? Else what moves is drawn into every map with the town. */
export const lays={on:false};
/**
 * Says that an object of the scene moves, with all it holds. each(push,map): push(x,y,z,r), a sphere round every one of its casters
 * that is drawn into that map; nothing may reach out of them. wide: also asked for the widest map (vehicles, not people).
 * Returns the way back.
 */
export function moves(object,each,{wide=false}={}) {
  const entry={object,each,wide};
  object.moves=true;held.add(entry);
  return ()=>{object.moves=false;held.delete(entry);};
}
/** Is it in the scene being drawn, and nothing above it hidden? */
export function stands(object,scene) {
  for (let o=object;o;o=o.parent) {if (o===scene) return true;if (o.visible===false) return false;}
  return false;
}

/** Places for the texels put aside, row by row. Pure. */
export function createShelf(width,height) {
  let x=0,y=0,row=0;
  return {
    begin() {x=y=row=0;},
    /** [x,y] for w by h texels, or null when there is no room. */
    place(w,h,at) {
      if (x+w>width) {x=0;y+=row;row=0;}
      if (w>width || y+h>height) return null;
      at[0]=x;at[1]=y;x+=w;row=Math.max(row,h);
      return at;
    }};
}
/**
 * The texels a sphere's casters can touch in a map of `size` texels, `half` metres each way: [x,y,w,h] into out, or null when none.
 * m: the map's matrix, world to 0..1 (LightShadow.matrix).
 */
export function texelsOf(m,size,half,x,y,z,r,out) {
  const u=(m[0]*x+m[4]*y+m[8]*z+m[12])*size,v=(m[1]*x+m[5]*y+m[9]*z+m[13])*size,q=r/(half*2)*size+2;
  const x0=Math.max(0,Math.floor(u-q)),y0=Math.max(0,Math.floor(v-q)),x1=Math.min(size,Math.ceil(u+q)),y1=Math.min(size,Math.ceil(v+q));
  if (!(x1>x0 && y1>y0)) return null;
  out[0]=x0;out[1]=y0;out[2]=x1-x0;out[3]=y1-y0;
  return out;
}

const VERTEX=`#version 300 es
in vec2 aCorner;in vec4 aPlace;in vec2 aShift;uniform vec2 uSize;flat out ivec2 vShift;
void main(){vShift=ivec2(aShift);gl_Position=vec4((aPlace.xy+aCorner*aPlace.zw)/uSize*2.-1.,0.,1.);}`;
const FRAGMENT=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D uFrom;flat in ivec2 vShift;
void main(){gl_FragDepth=texelFetch(uFrom,ivec2(gl_FragCoord.xy)+vShift,0).r;}`;

// After how many frames each map gets its movers at the latest. The widest shows only what is well over a hundred metres away, but a shadow there that
// would have gone further than a dot as the eye sees it, of a picture DOTS high, is moved at once.
// Nearly all that far cars do is to drive along the look: turned to for every metre they went, the widest map was laid over in two frames of three.
// THROWN: metres past the edge of the picture from which something may still throw its shadow into it.
const EVERY=[0,1,3],DOTS=720,THROWN=40,MOST=512;
/** Side of the squares that are put aside where the movers' own rectangles are too many or lie too much over one another. */
const BLOCK=64;
/** The card's part: copies rectangles of depth from one map to another. */
class Aside {
  constructor(renderer,width,height) {
    this.renderer=renderer;
    const gl=this.gl=renderer.getContext();
    this.width=width;this.height=height;
    const made=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return s;};
    const program=this.program=gl.createProgram();
    gl.attachShader(program,made(gl.VERTEX_SHADER,VERTEX));gl.attachShader(program,made(gl.FRAGMENT_SHADER,FRAGMENT));
    ['aCorner','aPlace','aShift'].forEach((name,i)=>gl.bindAttribLocation(program,i,name));
    gl.linkProgram(program);
    this.uSize=gl.getUniformLocation(program,'uSize');
    // The maps answer by comparison; this reads what they hold.
    const s=this.sampler=gl.createSampler();
    for (const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.NONE]]) gl.samplerParameteri(s,k,v);
    const {state}=renderer,t=this.texture=gl.createTexture();
    state.bindTexture(gl.TEXTURE_2D,t,gl.TEXTURE0);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,width,height);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    this.frame=gl.createFramebuffer();
    state.bindFramebuffer(gl.FRAMEBUFFER,this.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    this.corners=gl.createBuffer();this.places=gl.createBuffer();this.data=new Float32Array(MOST*6);
    const bound=this.arrays=gl.createVertexArray();
    gl.bindVertexArray(bound);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.corners);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.places);gl.bufferData(gl.ARRAY_BUFFER,this.data.byteLength,gl.DYNAMIC_DRAW);
    for (const [i,size,offset] of [[1,4,0],[2,2,16]]) {gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,24,offset);gl.vertexAttribDivisor(i,1);}
    this.view=new Vector4(0,0,width,height);
  }
  /** rows: [map x, map y, w, h, shelf x, shelf y] n times. back: from the shelf to the map. lean: render/lean-draws.js, told that the card was used. */
  copy(target,rows,n,back,lean) {
    const {gl,renderer,data}=this,{state}=renderer,depth=renderer.properties.get(target.depthTexture).__webglTexture;
    if (!n || !depth) return;
    lean?.forget?.();
    for (let i=0;i<n;i++) {
      const o=i*6,mx=rows[o],my=rows[o+1],sx=rows[o+4],sy=rows[o+5];
      data[o]=back?mx:sx;data[o+1]=back?my:sy;data[o+2]=rows[o+2];data[o+3]=rows[o+3];data[o+4]=back?sx-mx:mx-sx;data[o+5]=back?sy-my:my-sy;
    }
    if (back) renderer.setRenderTarget(target);
    else {state.bindFramebuffer(gl.FRAMEBUFFER,this.frame);state.viewport(this.view);}
    state.setBlending(0);state.setCullFace(0);state.setScissorTest(false);state.setPolygonOffset(false);
    state.buffers.color.setMask(false);state.buffers.depth.setTest(true);state.buffers.depth.setMask(true);state.buffers.depth.setFunc(ALWAYS);
    state.buffers.stencil.setTest(false);
    state.useProgram(this.program);
    state.bindTexture(gl.TEXTURE_2D,back?this.texture:depth,gl.TEXTURE0);gl.bindSampler(0,this.sampler);
    gl.uniform2f(this.uSize,back?target.width:this.width,back?target.height:this.height);
    gl.bindVertexArray(this.arrays);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.places);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,n*6);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);
    gl.bindSampler(0,null);
    lean?.away?.();
  }
}
const ALWAYS=1; // three's AlwaysDepth
let tiled=null;
const TILED=renderer=>{
  if (tiled===null) {
    const gl=renderer.getContext?.(),told=gl?.getExtension?.('WEBGL_debug_renderer_info'),asked=typeof location==='undefined'?null:new URLSearchParams(location.search).get('moving');
    // The copy is as large as the map: not on a phone or a tablet, nor where memory is short.
    const {userAgent='',maxTouchPoints=0,deviceMemory=8}=typeof navigator==='undefined'?{}:navigator,small=/mobi|android|iphone|ipad/i.test(userAgent) || maxTouchPoints>1 || deviceMemory<4;
    tiled=asked==='whole' || !small && Boolean(told) && /apple|mali|adreno|powervr/i.test(String(gl.getParameter(told.UNMASKED_RENDERER_WEBGL)));
  }
  return tiled;
};

const at=[0,0],box=[0,0,0,0];
export class Moving {
  constructor(renderer,lean) {
    this.renderer=renderer;this.lean=lean;
    this.maps=[null,1,2].map(k=>k && {rows:new Float32Array(MOST*6),n:0,shelf:null,whole:0,own:null,laid:-9});
    this.frame=0;this.aside=null;
    this.wants=[];this.sorted=[];this.sets=[null,[],[]];this.balls=this.sets[1];this.count=0;this.was=new Float32Array(0);this.wasCount=-1;this.met=-1;
    this.watch=new Watch();
    this.stats={saved:0,texels:0,drawn:[0,0,0],full:0,merged:0,watch:this.watch.stats};
  }
  /**
   * In place of three's own drawing of the shadow maps. render(lights,scene): three's; casters: the walks (render/casters.js), told which
   * of them to give. False where there is nothing to lay over, and all is drawn as three does.
   */
  draw(render,lights,casters,scene) {
    // The scene seen another way before the picture is drawn (the water's mirror): three draws no shadow map for it, and what was ordered
    // for this frame must stay ordered. To lay the movers over then would take the order for done: with water in sight no outer map was
    // ever drawn anew, and trees by the road threw no shade until the water was out of the look.
    const {shadowMap}=this.renderer;
    if (shadowMap?.autoUpdate===false && !shadowMap.needsUpdate) return;
    const inner=[],outer=[],fresh=[];
    for (const l of lights) {
      const k=l.shadow?mapOf(l.shadow.camera):-1;
      if (k>0) {outer.push(l);if (l.shadow.needsUpdate) fresh.push(l);} else inner.push(l);
    }
    // Once a frame, with the nearest map: another view of the same frame (a mirror) finds the maps as they are.
    if (!outer.length || !inner.some(l=>l.shadow?.needsUpdate)) {render(lights,casters.every());for (const l of fresh) this.maps[mapOf(l.shadow.camera)].n=0;return;}
    this.frame++;this.met=-1;
    const {renderer}=this,target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    render(inner,casters.every());
    // One that lay in a resting map has stirred: that map is drawn without it, once.
    const {watch}=this,redraw=watch.look(casters.watched);
    for (const l of outer) {
      const k=mapOf(l.shadow.camera),m=this.maps[k];
      if (redraw&k && l.shadow.map && !l.shadow.needsUpdate) {l.shadow.needsUpdate=true;fresh.push(l);watch.stats.redraws++;}
      if (!l.shadow.map) continue;
      m.due=l.shadow.needsUpdate || this.frame-m.laid>=EVERY[k] || k===2 && this.far(scene,casters.eye);
      if (m.due) m.laid=this.frame;
      if (l.shadow.needsUpdate) m.n=0;
    }
    for (const l of fresh) {
      const k=mapOf(l.shadow.camera);
      watch.settle(k);
      render([l],casters.still(watch.movers.size?o=>watch.movers.has(o) && watch.over(o,k):null));
    }
    for (const l of outer) {
      const k=mapOf(l.shadow.camera),m=this.maps[k];
      if (!l.shadow.map || m.due===false) continue;
      const aside=this.shelfOf(k,l.shadow);
      if (m.whole && fresh.includes(l)) aside.copy(l.shadow.map,[0,0,m.whole,m.whole,0,0],1,false,this.lean);
      aside.copy(l.shadow.map,m.rows,m.n,true,this.lean);
      const some=this.gather(k,m,l.shadow,scene);
      this.stats.drawn[k]=some.length;
      if (this.refused) {
        // Someone found no room: he is drawn into the map with the town, now, and is missing in no frame.
        l.shadow.needsUpdate=true;
        render([l],casters.still(watch.movers.size?o=>watch.movers.has(o) && watch.over(o,k):null));
        l.shadow.needsUpdate=false;
        if (m.whole) aside.copy(l.shadow.map,[0,0,m.whole,m.whole,0,0],1,false,this.lean);
      }
      if (!some.length) continue;
      if (!m.whole) aside.copy(l.shadow.map,m.rows,m.n,false,this.lean);
      // three's own drawing of this one map, with the movers alone and what it holds left as it is.
      const {clear}=renderer;
      renderer.clear=()=>{};l.shadow.needsUpdate=true;
      try {render([l],casters.only(some));} finally {renderer.clear=clear;l.shadow.needsUpdate=false;}
    }
    renderer.setRenderTarget(target,face,level);
  }
  /**
   * Where the texels of map k are put aside. A card that draws in tiles (Apple's) reads and writes all of a map whenever it is turned to: there
   * the middle map, which has its turn every frame, keeps a clean copy of itself, made when it is drawn, and is turned to once instead of twice.
   */
  shelfOf(k,shadow) {
    const m=this.maps[k],{x:size}=shadow.mapSize;
    if (TILED(this.renderer) && k===1) {
      if (m.whole!==size) {m.own=new Aside(this.renderer,size,size);m.whole=size;}
      return m.own;
    }
    // Three quarters are the middle map's, the rest the widest's; for a coarse map a small shelf.
    if (!this.aside) {this.side=Math.min(2048,Math.max(512,size/2));this.aside=new Aside(this.renderer,this.side,this.side);}
    m.shelf ??=createShelf(this.side,this.side*(k===1?3:1)/4);
    return this.aside;
  }
  /** Spheres round all that moves and is drawn into map k: this.balls (each map has its own), [x,y,z,r,object] each. Of the widest map's once a frame, whoever asks. */
  collect(k,scene) {
    const {watch}=this,balls=this.balls=this.sets[k];
    if (k===2 && this.met>=0) return this.count=this.met;
    let n=0,object=null;
    const push=(x,y,z,r)=>{
      const b=balls[n++] ??={x:0,y:0,z:0,r:0,object:null};
      b.x=x;b.y=y;b.z=z;b.r=r;b.object=object;
    };
    for (const entry of held) {
      if (k===2 && !entry.wide || !stands(entry.object,scene)) continue;
      object=entry.object;entry.each(push,k);
    }
    for (const o of watch.movers) if (watch.over(o,k)) {object=o;watch.spheres(o,push);}
    this.count=n;if (k===2) this.met=n;
    return n;
  }
  /**
   * Has the shadow of one of those far away gone further than a dot of the picture since the widest map had them? (One that the maps before it have
   * only just ceased to answer for alone waits its turn: it is three frames until any of it is read from the widest.)
   */
  far(scene,eye) {
    const n=this.collect(2,scene),{balls,was}=this,e=eye?.matrixWorld?.elements;
    if (n!==this.wasCount || !e) return n>0 || this.wasCount>0;
    const p=eye.projectionMatrix?.elements,wide=p && p[11]===-1?Math.hypot(1/p[0],1/p[5]):Infinity,dot=wide<Infinity?2/(p[5]*DOTS):0; // (the way across the look for each metre from the eye)
    for (let i=0;i<n;i++) {
      const b=balls[i],o=i*3,dx=b.x-was[o],dy=b.y-was[o+1],dz=b.z-was[o+2];
      if (dx===0 && dy===0 && dz===0) continue;
      const ex=b.x-e[12],ey=b.y-e[13],ez=b.z-e[14],d2=ex*ex+ey*ey+ez*ez,ax=dy*ez-dz*ey,ay=dz*ex-dx*ez,az=dx*ey-dy*ex;
      // The part of the way that lies across the look, over the distance.
      if (ax*ax+ay*ay+az*az<=dot*dot*d2*d2) continue;
      const deep=-(ex*e[8]+ey*e[9]+ez*e[10]);
      if (Math.sqrt(Math.max(0,d2-deep*deep))>Math.max(0,deep)*wide+THROWN+b.r) continue; // out of the picture
      if (!servedBefore(2,b.x,b.y,b.z,b.r)) return true;
    }
    return false;
  }
  /** Who is drawn into map k, and the texels under them: into m.rows, with a place on the shelf for each. */
  gather(k,m,shadow,scene) {
    const {size=shadow.mapSize.x}=m,e=shadow.matrix.elements,half=shadow.camera.right,{wants}=this;
    const {whole}=m,top=k===1 || whole?0:this.side*3/4,met=this.collect(k,scene),{balls}=this;
    if (k===2) {
      if (this.was.length<met*3) this.was=new Float32Array(met*3+96);
      for (let i=0;i<met;i++) {const b=balls[i];this.was[i*3]=b.x;this.was[i*3+1]=b.y;this.was[i*3+2]=b.z;}
      this.wasCount=met;
    }
    let some=[],n=0,last=null;
    this.refused=false;
    for (let i=0;i<met;i++) {
      const b=balls[i];
      if (k===2 && servedBefore(2,b.x,b.y,b.z,b.r)) continue; // the maps before it answer for all of its shadow
      if (!texelsOf(e,size,half,b.x,b.y,b.z,b.r,box)) continue;
      const w=wants[n] ??={x:0,y:0,w:0,h:0,object:null};
      w.x=box[0];w.y=box[1];w.w=box[2];w.h=box[3];w.object=b.object;n++;
      const area=box[2]*box[3];
      if (last?.object===b.object) last.n+=area;else some.push(last={object:b.object,n:area});
    }
    // The highest first: so they lie close on the shelf, a bus among cars too.
    const list=this.sorted;
    for (;;) {
      list.length=0;
      for (let i=0;i<n;i++) if (some.some(q=>q.object===wants[i].object)) list.push(wants[i]);
      list.sort((a,b)=>b.h-a.h);
      m.shelf?.begin();m.n=0;
      this.stats.saved=list.length;this.stats.texels=0;
      let full=list.length>MOST;
      for (const w of list) {
        if (full) break;
        if (whole) {at[0]=w.x;at[1]=w.y;} else if (!m.shelf.place(w.w,w.h,at)) {full=true;break;}
        const o=m.n++*6,{rows}=m;
        rows[o]=w.x;rows[o+1]=w.y;rows[o+2]=w.w;rows[o+3]=w.h;rows[o+4]=at[0];rows[o+5]=at[1]+top;
        this.stats.texels+=w.w*w.h;
      }
      if (!full) return some.map(q=>q.object);
      // Many small ones over one another: every square of the map that any of them touches, once.
      if (this.squares(m,list,size,top)) {this.stats.merged++;return some.map(q=>q.object);}
      // No room to put aside what is under them all: those that ask for most are not drawn, for they could not be taken off again.
      this.stats.full++;
      const most=some.reduce((a,b)=>b.n>a.n?b:a);
      some=some.filter(q=>q!==most);
      if (this.watch.stand(most.object,k)) this.refused=true;
    }
  }
  /** The same texels as squares of BLOCK, side by side in one strip where they touch. False: no room. */
  squares(m,list,size,top) {
    const n=Math.ceil(size/BLOCK),grid=this.grid?.length===n*n?this.grid.fill(0):this.grid=new Uint8Array(n*n);
    for (const w of list) for (let y=w.y/BLOCK|0;y*BLOCK<w.y+w.h;y++) for (let x=w.x/BLOCK|0;x*BLOCK<w.x+w.w;x++) grid[y*n+x]=1;
    m.shelf?.begin();m.n=0;this.stats.texels=0;
    const widest=m.whole?n:Math.floor(this.side/BLOCK);
    for (let y=0;y<n;y++) for (let x=0;x<n;) {
      if (!grid[y*n+x]) {x++;continue;}
      let e=x+1;
      while (e<n && grid[y*n+e] && e-x<widest) e++;
      const X=x*BLOCK,Y=y*BLOCK,W=Math.min(size,e*BLOCK)-X,H=Math.min(size,Y+BLOCK)-Y;
      if (m.n===MOST) return false;
      if (m.whole) {at[0]=X;at[1]=Y;} else if (!m.shelf.place(W,H,at)) return false;
      const o=m.n++*6,{rows}=m;
      rows[o]=X;rows[o+1]=Y;rows[o+2]=W;rows[o+3]=H;rows[o+4]=at[0];rows[o+5]=at[1]+top;
      this.stats.texels+=W*H;x=e;
    }
    return true;
  }
}
