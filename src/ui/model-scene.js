// What the player watches while the place is made: a model of it, assembling from the very data the world is built
// from. The far country's ground, streets and blocks first (they come in seconds), then each finished tile rises
// out of it, buildings and trees; tiles still under way scan in place. At the end the camera comes down to where
// the world will first be seen. Runs in a worker on its own canvas (model-worker.js), or on the page without one.
import * as THREE from 'three';
import earcut from 'earcut';

const NEON=new THREE.Color(.18,1,.004),HEAD=`uniform float uTime,uReach;varying vec3 vAt;
float ease(float t){t=clamp(t,0.,1.);return 1.-pow(1.-t,3.);}`;
// Into the dark with distance; the haze at the horizon is the green of the menus.
const TAIL=`float gone=smoothstep(uReach*.55,uReach,length(vAt.xz));
  gl_FragColor=vec4(mix(c,vec3(.043,.047,.055),gone),1.);`;
const ORBIT=820,SPIN=.06,DESCENT=2.6;
// The way down does not end in a halt: after DESCENT seconds the last REST metres are still to go, ever more slowly, until the world's own
// camera takes over in mid-movement (glide.js).
const REST=12,LINGER=2.6; // metres; seconds in which what is left of them falls to a third. (flow: for a caller that takes over the model's live camera)

function shader(vertex,fragment,u,extra={}) {
  return new THREE.ShaderMaterial({uniforms:u,toneMapped:false,fog:false,...extra,vertexShader:HEAD+vertex,fragmentShader:HEAD+fragment});
}

/** The share of the way down (length metres) after t (0..1) of the descent and `after` seconds more. Its speed never breaks: what is left at t=1
 *  is gone through at the speed the descent ends with, dying away. */
export function descentShare(t,after,length,rest=REST) {
  const left=Math.min(.5,rest/Math.max(1,length)),v=left*DESCENT/LINGER; // its speed at t=1, in shares a descent
  // Cubic from rest to 1-left with speed v at the end.
  const a=1-left;
  return t<1?t*t*((3*a-v)+(v-2*a)*t):1-left*Math.exp(-after/LINGER);
}
export function createModelScene(canvas,{reduced=false,flow=false}={}) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setClearColor(0x0b0c0e,1);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,4,9000);
  const u={uTime:{value:0},uReach:{value:2600}};
  // Ground of the far country: a dark plate with a fine grid, lit from the sun's side, a bright front crossing it as it comes.
  const ground=shader(`attribute float born;varying float vAge;varying vec3 vN;
    void main(){vAge=uTime-born;vN=normal;vec3 p=position;p.y+=(ease(vAge/1.2)-1.)*40.;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vAge;varying vec3 vN;void main(){
      if (vAge<0.) discard;
      vec2 g=abs(fract(vAt.xz/32.)-.5),w=fwidth(vAt.xz/32.);
      float line=1.-min(smoothstep(0.,w.x*1.3,.5-g.x),smoothstep(0.,w.y*1.3,.5-g.y));
      float sun=clamp(dot(normalize(vN),normalize(vec3(.45,.8,.3))),0.,1.);
      vec3 c=vec3(.017,.02,.022)*(.5+sun*1.2)+vec3(.022,.03,.026)*line*(1.-smoothstep(300.,1600.,length(vAt.xz)));
      float past=length(vAt.xz)/900.-vAge*.7,front=exp(-past*past*60.)*smoothstep(2.,.3,vAge);
      c+=vec3(.18,1.,.004)*front*.16;
      ${TAIL}}`,u);
  const street=shader(`attribute float born;attribute vec3 shade;varying float vAge;varying float vTone;
    void main(){vAge=uTime-born;vTone=dot(shade,vec3(.33));vec3 p=position;p.y+=.6+(ease(vAge/1.2)-1.)*40.;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vAge,vTone;void main(){
      if (vAge<0.) discard;
      vec3 c=mix(vec3(.07,.078,.088),vec3(.2,.22,.24),clamp(vTone*3.,0.,1.));
      c=mix(c,vec3(.18,1.,.004),smoothstep(1.6,0.,vAge-length(vAt.xz)/1400.)*.8);
      ${TAIL}}`,u,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  // Blocks and buildings grow from their footing; their edges catch the neon as they rise.
  const block=shader(`attribute vec2 rise;varying float vAge,vUp,vTall;varying vec3 vN;
    void main(){vAge=uTime-rise.x;float k=ease(vAge/1.1);vec3 p=position;vUp=p.y-rise.y;vTall=max(vUp,0.);p.y=rise.y+vUp*k;vN=normal;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `uniform float uLit;varying float vAge,vUp,vTall;varying vec3 vN;void main(){
      if (vAge<0.) discard;
      vec3 n=normalize(vN);
      float sun=clamp(dot(n,normalize(vec3(.45,.7,.3))),0.,1.),up=step(.7,n.y);
      vec3 c=mix(vec3(.014,.016,.019),vec3(.07,.077,.086),sun)*(1.+up*.35)*uLit;
      c*=1.-(1.-up)*smoothstep(.8,.95,abs(fract(vUp/3.2)-.5)*2.)*.3;
      c+=vec3(.18,1.,.004)*(1.-up)*smoothstep(4.,0.,abs(vUp-1.))*smoothstep(2.6,.2,vAge)*.7;
      ${TAIL}}`,{...u,uLit:{value:1}},{side:THREE.DoubleSide});
  const far=block.clone();
  far.uniforms={...u,uLit:{value:.7}};
  const tree=shader(`attribute vec2 born;varying float vAge;
    void main(){vAge=uTime-born.x;vec3 p=position;vAt=p;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=ease(vAge/.9)*born.y*700./-m.z;}`,
    `varying float vAge;void main(){
      vec2 q=gl_PointCoord-.5;float r=length(q);
      if (vAge<0. || r>.5) discard;
      vec3 c=mix(vec3(.02,.05,.03),vec3(.07,.15,.06),clamp(.6-q.y-q.x*.6,0.,1.));
      ${TAIL}}`,u);
  const lane=shader(`attribute vec2 run;varying float vAge,vBig;
    void main(){vAge=uTime-run.x;vBig=run.y;vec3 p=position;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vAge,vBig;void main(){
      if (vAge<0.) discard;
      vec3 c=mix(vec3(.1,.11,.125),vec3(.36,.39,.43),vBig);
      c=mix(c,vec3(.18,1.,.004),smoothstep(1.,0.,vAge));
      ${TAIL}}`,u,{side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  // Tiles under way: a frame that breathes and a line that scans, brighter the nearer it is to done.
  const scan=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:'attribute float stage;varying vec2 vUv;varying float vSeed,vStage;uniform float uTime;void main(){vUv=uv;vStage=stage;vec4 p=instanceMatrix*vec4(position,1.);vSeed=p.x*.013+p.z*.017;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float uTime;varying vec2 vUv;varying float vSeed,vStage;void main(){
      vec2 e=min(vUv,1.-vUv);float edge=1.-smoothstep(.004,.012,min(e.x,e.y));
      float p=.5+.5*sin(uTime*2.4+vSeed*6.),line=smoothstep(.025,0.,abs(fract(uTime*(.2+vStage*.3)+vSeed)-vUv.y));
      gl_FragColor=vec4(.46,1.,.01,edge*(.1+.25*p)*(.4+vStage)+line*.16*vStage);}`});
  const frameGeometry=new THREE.PlaneGeometry(250,250).rotateX(-Math.PI/2),stages=new THREE.InstancedBufferAttribute(new Float32Array(240),1);
  frameGeometry.setAttribute('stage',stages);
  const frames=new THREE.InstancedMesh(frameGeometry,scan,240);
  frames.frustumCulled=false;frames.count=0;
  scene.add(frames);

  // The map's streets: drawn in from the middle outward, then given up as the ground of the far country rises under them.
  const mapLine=shader(`attribute vec2 run;varying float vAge,vBig;
    void main(){vAge=uTime-run.x;vBig=run.y;vec3 p=position;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `uniform float uGone;varying float vAge,vBig;void main(){
      if (vAge<0.) discard;
      vec3 c=mix(vec3(.05,.2,.02),vec3(.12,.5,.03),vBig)+vec3(.18,1.,.004)*smoothstep(.8,0.,vAge)*.6;
      c*=1.-uGone;
      ${TAIL}}`,{...u,uGone:{value:0}},{side:THREE.DoubleSide,transparent:false});
  let map=null;
  const patches=new Map(),blocks=new Map(),tiles=new Map(),done=new Set(),m4=new THREE.Matrix4();
  let base=null,clock=0,spin=-.7,start=null,descent=null,size=[1,1,1],sized=null,fov=60,live=true;
  const add=(geometry,material,order=0)=>{const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.renderOrder=order;scene.add(mesh);return mesh;};
  const lift=(array)=>{for (let i=1;i<array.length;i+=3) array[i]-=base;return array;};
  const filled=(n,v)=>new Float32Array(n).fill(v);
  // From the first frame, before any data: the survey grid of the place, swept by a neon front from the middle out. It sinks
  // away under the far country's own ground as that arrives.
  let plate=add(new THREE.CircleGeometry(1700,72).rotateX(-Math.PI/2).translate(0,-2,0),shader(`void main(){vAt=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    `uniform float uGone;void main(){
      vec2 g=abs(fract(vAt.xz/64.)-.5),w=fwidth(vAt.xz/64.);
      float line=1.-min(smoothstep(0.,w.x*1.4,.5-g.x),smoothstep(0.,w.y*1.4,.5-g.y)),r=length(vAt.xz);
      float sweep=fract(uTime*.38-r/1700.),front=exp(-pow(sweep*6.,2.))*smoothstep(1700.,200.,r);
      vec3 c=vec3(.014,.016,.018)+vec3(.03,.06,.03)*line*(1.-smoothstep(400.,1700.,r))+vec3(.18,1.,.004)*(front*.22+line*front*.5);
      c=mix(vec3(.043,.047,.055),c,(1.-uGone)*(1.-smoothstep(1100.,1700.,r)));
      ${TAIL}}`,{...u,uGone:{value:0}}),-1);

  /** A far patch: {key,terrain:{position,index},ribbons:{position,index,shade},blocks:[{key,position,normal,base}]}. */
  function patch(p) {
    if (patches.has(p.key)) return;
    base ??=p.base ?? 0;
    const born=clock+.05,group=[];
    patches.set(p.key,group);
    if (p.terrain?.index.length) {
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(lift(p.terrain.position),3));
      g.setAttribute('born',new THREE.BufferAttribute(filled(p.terrain.position.length/3,born),1));
      g.setIndex(new THREE.BufferAttribute(p.terrain.index,1));g.computeVertexNormals();
      group.push(add(g,ground,0));
    }
    if (p.ribbons?.index.length) {
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(lift(p.ribbons.position),3));
      g.setAttribute('shade',new THREE.BufferAttribute(p.ribbons.shade,3));
      g.setAttribute('born',new THREE.BufferAttribute(filled(p.ribbons.position.length/3,born),1));
      g.setIndex(new THREE.BufferAttribute(p.ribbons.index,1));
      group.push(add(g,street,1));
    }
    for (const b of p.blocks ?? []) {
      if (done.has(b.key) || blocks.has(b.key)) continue;
      const g=new THREE.BufferGeometry(),n=b.position.length/3,rise=new Float32Array(n*2);
      lift(b.position);
      for (let i=0;i<n;i++) {rise[i*2]=born+.4+Math.hypot(b.position[i*3],b.position[i*3+2])/2400;rise[i*2+1]=b.base[i]-base;}
      g.setAttribute('position',new THREE.BufferAttribute(b.position,3));
      g.setAttribute('normal',new THREE.BufferAttribute(b.normal,4,true));
      g.setAttribute('rise',new THREE.BufferAttribute(rise,2));
      blocks.set(b.key,add(g,far,2));
    }
  }

  /** A finished tile: {key,bounds,prisms:[{ring,y0,y1}],lanes:[{points,big}],trees:Float32Array xyz}. */
  function tile(t) {
    if (tiles.has(t.key)) return;
    base ??=t.base ?? 0;
    done.add(t.key);
    const old=blocks.get(t.key);
    if (old) {scene.remove(old);old.geometry.dispose();blocks.delete(t.key);}
    const [w,n]=t.bounds,born=clock+.05,at=(x,z)=>born+.35+Math.hypot(x-w,z-n)/256*.8,group=[];
    tiles.set(t.key,group);
    {
      const position=[],normal=[],rise=[];
      const put=(x,y,z,nx,ny,nz,b,y0)=>{position.push(x,y-base,z);normal.push(nx,ny,nz);rise.push(b,y0-base);};
      for (const q of t.prisms) {
        let area=0;
        q.ring.forEach(([x,z],i)=>{const [a,b]=q.ring[(i+1)%q.ring.length];area+=x*b-a*z;});
        const ring=area<0?q.ring.slice().reverse():q.ring,b=at(ring[0][0],ring[0][1]),y0=q.y0+.4,y1=Math.max(q.y0+2.5,q.y1);
        ring.forEach(([x,z],i)=>{
          const [p,r]=ring[(i+1)%ring.length],l=Math.hypot(p-x,r-z) || 1,nx=(r-z)/l,nz=-(p-x)/l;
          for (const [vx,vy,vz] of [[x,y0,z],[p,y1,r],[p,y0,r],[x,y0,z],[x,y1,z],[p,y1,r]]) put(vx,vy,vz,nx,0,nz,b,y0);
        });
        const flat=ring.flat(),tri=earcut(flat);
        for (let i=0;i<tri.length;i+=3) for (const k of [tri[i],tri[i+2],tri[i+1]]) put(flat[k*2],y1,flat[k*2+1],0,1,0,b,y0);
      }
      if (position.length) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));g.setAttribute('rise',new THREE.Float32BufferAttribute(rise,2));
        group.push(add(g,block,3));
      }
    }
    {
      const position=[],run=[],index=[];
      for (const l of t.lanes) {
        const half=l.big>.9?2.1:l.big>.3?1.6:1.1;
        const P=l.points;
        for (let i=1;i<P.length/2;i++) {
          const ax=P[i*2-2],az=P[i*2-1],bx=P[i*2],bz=P[i*2+1];
          const len=Math.hypot(bx-ax,bz-az) || 1,ox=-(bz-az)/len*half,oz=(bx-ax)/len*half,o=position.length/3,y=(l.y ?? base)-base+.9;
          for (const [x,z] of [[ax,az],[bx,bz]]) for (const s of [-1,1]) {position.push(x+ox*s,y,z+oz*s);run.push(at(x,z)-.25,l.big);}
          index.push(o,o+1,o+2,o+1,o+3,o+2);
        }
      }
      if (index.length) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('run',new THREE.Float32BufferAttribute(run,2));g.setIndex(index);
        group.push(add(g,lane,4));
      }
    }
    if (t.trees?.length) {
      const n=t.trees.length/4,born2=new Float32Array(n*2),position=new Float32Array(n*3);
      for (let i=0;i<n;i++) {position[i*3]=t.trees[i*4];position[i*3+1]=t.trees[i*4+1]-base+3;position[i*3+2]=t.trees[i*4+2];born2[i*2]=at(t.trees[i*4],t.trees[i*4+2])+.6;born2[i*2+1]=t.trees[i*4+3];}
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(position,3));g.setAttribute('born',new THREE.BufferAttribute(born2,2));
      const points=new THREE.Points(g,tree);
      points.frustumCulled=false;scene.add(points);group.push(points);
    }
  }

  /** Tiles under way: [[tx,tz,stage 0..1]]. */
  function pending(list) {
    let i=0;
    for (const [tx,tz,stage] of list) {
      if (i>=240 || tiles.has(`${tx},${tz}`)) continue;
      frames.setMatrixAt(i,m4.makeTranslation((tx+.5)*256,(start?.y ?? base ?? 0)-(base ?? 0)+1.5,(tz+.5)*256));
      stages.array[i++]=stage;
    }
    frames.count=i;frames.instanceMatrix.needsUpdate=true;stages.needsUpdate=true;
  }

  /** Where the first view of the world will be: {x,y,z,yaw,pitch}, the camera the page's glide starts from. */
  function arrive(pose) {start=pose;}
  /** The world is nearly whole: down to its first view. */
  function descend() {
    if (!descent && start) descent={from:camera.position.clone(),q:camera.quaternion.clone(),t:reduced?1:0,after:reduced?1e9:0};
  }
  /** The map's streets, drawn flat as glowing lines until the ground of their country arrives: [{k,flat}]. */
  function streets(list) {
    const position=[],run=[],index=[];
    for (const {k,flat} of list) {
      const half=[2.2,3,4,5,7][k] ?? 3;
      for (let i=1;i<flat.length/2;i++) {
        const ax=flat[i*2-2],az=flat[i*2-1],bx=flat[i*2],bz=flat[i*2+1],len=Math.hypot(bx-ax,bz-az) || 1,ox=-(bz-az)/len*half,oz=(bx-ax)/len*half,o=position.length/3;
        if (Math.hypot(ax,az)>1600) continue;
        for (const [x,z] of [[ax,az],[bx,bz]]) for (const s of [-1,1]) {position.push(x+ox*s,0,z+oz*s);run.push(clock+.2+Math.hypot(x,z)/900,k/4);}
        index.push(o,o+1,o+2,o+1,o+3,o+2);
      }
    }
    if (!index.length) return;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('run',new THREE.Float32BufferAttribute(run,2));g.setIndex(index);
    map=add(g,mapLine,1);
  }

  const look=new THREE.Euler(0,0,0,'YXZ'),q=new THREE.Quaternion(),goal=new THREE.Vector3();
  function draw(dt) {
    if (!live) return;
    clock+=dt;
    u.uTime.value=clock;
    if (plate && patches.size) {
      const g=plate.material.uniforms.uGone;g.value=Math.min(1,g.value+dt/2.5);
      if (g.value>=1) {scene.remove(plate);plate.geometry.dispose();plate=null;}
    }
    // Once the far country stands under them, the flat streets go.
    if (map && patches.size) {mapLine.uniforms.uGone.value=Math.min(1,mapLine.uniforms.uGone.value+dt/2.5);if (mapLine.uniforms.uGone.value>=1) {scene.remove(map);map.geometry.dispose();map=null;}}
    const [w,h,dpr]=size;
    camera.aspect=w/h;camera.fov=fov;
    if (descent && start) {
      if (descent.t<1) descent.t=Math.min(1,descent.t+dt/DESCENT);else descent.after+=dt;
      if (start.exact) descent.after=1e9;
      const {t}=descent,k=t*t*(3-2*t);
      camera.fov=start.fov ?? fov;
      look.set(start.pitch,start.yaw+Math.PI,start.roll ?? 0,'YXZ');q.setFromEuler(look);
      goal.set(start.x,start.y-(base ?? 0),start.z);
      camera.position.lerpVectors(descent.from,goal,descentShare(t,descent.after,descent.from.distanceTo(goal),flow?REST:0));
      camera.quaternion.slerpQuaternions(descent.q,q,k);
      // Near the ground the haze draws in, as the world's own does.
      u.uReach.value=2600-k*900;
    } else {
      if (!reduced) spin+=dt*SPIN;
      const y=(base===null?0:0)+ORBIT*.55;
      camera.position.set(Math.sin(spin)*ORBIT,y,Math.cos(spin)*ORBIT);
      camera.lookAt(0,30,0);
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    // Setting a canvas's size, even to the same, reallocates its drawing buffers: only when it changed.
    if (sized!==size) {sized=size;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);}
    renderer.render(scene,camera);
  }
  return {
    patch,tile,pending,arrive,descend,streets,draw,
    // One pixel a CSS pixel: the model is dark lines and glow, and every pixel drawn is processor time the world being built needs.
    resize(w,h,dpr) {size=[Math.max(1,w),Math.max(1,h),Math.min(1,dpr)];},
    set fov(v) {fov=v;},
    /** The camera has come down to the first view. */
    get there() {return Boolean(descent && descent.t>=1);},
    /** How far down it is, 0..1; and where the camera is now, in metres above the sea, with its turn. */
    get down() {return descent?.t ?? 0;},
    get eye() {const {position:p,quaternion:r}=camera;return [p.x,p.y+(base ?? 0),p.z,r.x,r.y,r.z,r.w];},
    end() {live=false;renderer.dispose();renderer.forceContextLoss?.();},
  };
}
