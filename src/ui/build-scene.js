// What the player watches while the world is made: a model of the place assembling itself
// from the real tiles as they finish. Ground plates rise, streets draw in, buildings grow.
import * as THREE from 'three';
import earcut from 'earcut';

const TILE=256,BLACK='#0b0c0e';
const HEAD=/* glsl */`
uniform float uTime,uLeave;
float ease(float t){t=clamp(t,0.,1.);return 1.-pow(1.-t,3.);}
`;
const FADE=/* glsl */`
  float gone=smoothstep(uReach*.72,uReach,length(vAt.xz));
  gl_FragColor=vec4(mix(c,vec3(.043,.047,.055),gone),1.);
  #include <colorspace_fragment>
`;

function material(vertex,fragment,uniforms,extra={}) {
  return new THREE.ShaderMaterial({uniforms,toneMapped:false,fog:false,...extra,
    vertexShader:HEAD+vertex,fragmentShader:'uniform float uTime,uReach;varying vec3 vAt;\n'+fragment});
}

export function createBuildScene() {
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,5,6000);
  scene.background=new THREE.Color(BLACK);
  const u={uTime:{value:0},uLeave:{value:0},uReach:{value:900}};
  const plate=material(`attribute float born;varying vec3 vAt;varying float vAge;varying vec2 vUv;varying vec3 vN;
    void main(){vAge=uTime-born;vUv=uv;vN=normal;vec3 p=position;p.y+=(ease(vAge/1.1)-1.)*60.;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vAge;varying vec2 vUv;varying vec3 vN;void main(){
      if (vAge<0.) discard;
      vec2 g=abs(fract(vUv*16.)-.5),w=fwidth(vUv*16.);
      float l=1.-min(smoothstep(0.,w.x*1.2,.5-g.x),smoothstep(0.,w.y*1.2,.5-g.y));
      vec2 e=min(vUv,1.-vUv)*256.;
      float edge=1.-smoothstep(0.,1.6,min(e.x,e.y));
      float sun=clamp(dot(normalize(vN),normalize(vec3(.5,.75,.35))),0.,1.);
      vec3 c=vec3(.016,.018,.022)*(.55+sun*1.1)+vec3(.02,.023,.028)*l*.7+vec3(.03,.036,.042)*edge*.5;
      // A bright front sweeps each plate as it arrives.
      float front=exp(-pow((vUv.x+vUv.y)*.5-vAge*.9,2.)*160.)*smoothstep(1.6,.2,vAge);
      c+=vec3(.18,1.,.004)*(front*.35+edge*.5*smoothstep(1.8,.1,vAge));
      ${FADE}}`,u);
  const block=material(`attribute vec3 grow;varying vec3 vAt;varying float vAge,vUp,vTop;varying vec3 vN;
    void main(){vAge=uTime-grow.x;float k=ease(vAge/.9);vec3 p=position;vTop=grow.z;vUp=p.y-grow.y;p.y=grow.y+vUp*k;vN=normal;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vAge,vUp,vTop;varying vec3 vN;void main(){
      if (vAge<0.) discard;
      vec3 n=normalize(vN);
      float sun=clamp(dot(n,normalize(vec3(.5,.62,.35))),0.,1.),up=step(.7,n.y);
      vec3 c=mix(vec3(.012,.014,.017),vec3(.055,.061,.07),sun)*(1.+up*.3);
      float floors=(1.-up)*smoothstep(.82,.95,abs(fract(vUp/3.2)-.5)*2.)*.35;
      c*=1.-floors;
      float rim=(1.-up)*smoothstep(.9,0.,vTop-vUp);
      c+=vec3(.18,1.,.004)*rim*(smoothstep(3.,.4,vAge)*.9+.012);
      ${FADE}}`,u);
  const road=material(`attribute vec2 run;varying vec3 vAt;varying float vAge;varying float vBig;
    void main(){vAge=uTime-run.x;vBig=run.y;vec3 p=position;vAt=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying float vAge,vBig;void main(){
      if (vAge<0.) discard;
      vec3 c=mix(vec3(.06,.068,.08),vec3(.3,.33,.37),vBig);
      c=mix(c,vec3(.18,1.,.004),smoothstep(.9,0.,vAge));
      ${FADE}}`,u,{side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const tree=material(`attribute vec2 born;varying vec3 vAt;varying float vAge;
    void main(){vAge=uTime-born.x;vec3 p=position;p.y+=3.;vAt=p;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=ease(vAge/.8)*born.y*900./-m.z;}`,
    `varying float vAge;void main(){
      vec2 q=gl_PointCoord-.5;float r=length(q);
      if (vAge<0. || r>.5) discard;
      vec3 c=mix(vec3(.02,.045,.03),vec3(.06,.12,.06),clamp(.6-q.y-q.x*.6,0.,1.));
      ${FADE}}`,u);
  const waiting=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:HEAD+'varying vec2 vUv;varying float vSeed;void main(){vUv=uv;vec4 p=instanceMatrix*vec4(position,1.);vSeed=p.x*.013+p.z*.017;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float uTime;varying vec2 vUv;varying float vSeed;void main(){
      vec2 e=min(vUv,1.-vUv);float edge=1.-smoothstep(.004,.012,min(e.x,e.y));
      float p=.5+.5*sin(uTime*2.4+vSeed*6.),scan=smoothstep(.03,0.,abs(fract(uTime*.35+vSeed)-vUv.y));
      gl_FragColor=vec4(.46,1.,.01,edge*(.12+.3*p)+scan*.18);}`});
  const frames=new THREE.InstancedMesh(new THREE.PlaneGeometry(TILE-6,TILE-6).rotateX(-Math.PI/2),waiting,220);
  frames.frustumCulled=false;
  frames.count=0;
  scene.add(frames);
  const tiles=new Map(),matrix=new THREE.Matrix4();
  let baseY=null,clock=0,spin=-.6,reach=700;

  function add(world,tile) {
    const [w,n]=tile.bounds,cx=w+TILE/2,cz=n+TILE/2;
    if (Math.hypot(cx,cz)>1050) return;
    const group=new THREE.Group(),born=clock+.05,delay=p=>born+.55+Math.hypot(p[0]-w,p[1]-n)/TILE*.9;
    const heightAt=(x,z)=>(world.groundAt(x,z)?.y ?? baseY ?? 0)-(baseY ?? 0);
    baseY ??=world.groundAt(0,0)?.y ?? world.groundAt(cx,cz)?.y ?? 0;
    {
      const N=14,position=[],uv=[],at=[],index=[];
      for (let j=0;j<=N;j++) for (let i=0;i<=N;i++) {
        const x=w+i/N*TILE,z=n+j/N*TILE;
        position.push(x,heightAt(Math.min(x,w+TILE-.05),Math.min(z,n+TILE-.05)),z);uv.push(i/N,j/N);at.push(born);
        if (i<N && j<N) {const a=j*(N+1)+i;index.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2);}
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('born',new THREE.Float32BufferAttribute(at,1));
      g.setIndex(index);g.computeVertexNormals();
      group.add(new THREE.Mesh(g,plate));
    }
    {
      const position=[],run=[],index=[];
      for (const lane of tile.meta.lanes ?? []) {
        if (lane.points.length<2) continue;
        const big=lane.minor?0:lane.rank>=5?1:.45,half=lane.from?1.5:lane.minor?1.1:1.7;
        for (let i=1;i<lane.points.length;i++) {
          const a=lane.points[i-1],b=lane.points[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]) || 1,ox=-(b[2]-a[2])/l*half,oz=(b[0]-a[0])/l*half,o=position.length/3;
          for (const p of [a,b]) for (const s of [-1,1]) {position.push(p[0]+ox*s,(Number.isFinite(p[1])?p[1]-baseY:heightAt(p[0],p[2]))+.7,p[2]+oz*s);run.push(delay([p[0],p[2]])-.2,big);}
          index.push(o,o+1,o+2,o+1,o+3,o+2);
        }
      }
      if (index.length) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('run',new THREE.Float32BufferAttribute(run,2));g.setIndex(index);
        group.add(new THREE.Mesh(g,road));
      }
    }
    {
      const position=[],normal=[],grow=[];
      const put=(p,nx,ny,nz,d,y,h)=>{position.push(...p);normal.push(nx,ny,nz);grow.push(d,y,h);};
      for (const c of tile.colliders ?? []) {
        if (c.kind!=='building' || c.type!=='prism' || c.ring.length>80) continue;
        let area=0;
        c.ring.forEach(([x,z],i)=>{const [p,q]=c.ring[(i+1)%c.ring.length];area+=x*q-p*z;});
        const ring=area<0?c.ring.slice().reverse():c.ring,d=delay(ring[0]),y=c.y0-baseY+.8,h=Math.max(2.5,c.y1-c.y0-.8);
        ring.forEach(([x,z],i)=>{
          const [p,q]=ring[(i+1)%ring.length],l=Math.hypot(p-x,q-z) || 1,nx=(q-z)/l,nz=-(p-x)/l;
          const a=[x,y,z],b=[p,y,q],t=[p,y+h,q],s=[x,y+h,z];
          for (const v of [a,t,b,a,s,t]) put(v,nx,0,nz,d,y,h);
        });
        const flat=ring.flat(),tri=earcut(flat);
        for (let i=0;i<tri.length;i+=3) for (const k of [tri[i],tri[i+2],tri[i+1]]) put([flat[k*2],y+h,flat[k*2+1]],0,1,0,d,y,h);
      }
      if (position.length) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));g.setAttribute('grow',new THREE.Float32BufferAttribute(grow,3));
        const mesh=new THREE.Mesh(g,block);
        block.side=THREE.DoubleSide;
        group.add(mesh);
      }
    }
    {
      const position=[],at=[];
      for (const p of tile.instances ?? []) if (/^veg:/.test(p.kind) && !/shrub|bush|hedge|flower/.test(p.kind)) for (let k=0;k<p.count;k+=2) {
        const o=k*12;
        position.push(p.data[o],p.data[o+1]-baseY,p.data[o+2]);at.push(delay([p.data[o],p.data[o+2]])+.7,5+((k*37)%5));
      }
      if (position.length) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('born',new THREE.Float32BufferAttribute(at,2));
        group.add(new THREE.Points(g,tree));
      }
    }
    for (const o of group.children) o.frustumCulled=false;
    tiles.set(tile.key,group);
    scene.add(group);
  }

  return {
    /** Draws the model; world supplies finished tiles and the ones under way. */
    draw(renderer,world,dt,offset=0) {
      clock+=dt;
      u.uTime.value=clock;
      let budget=1;
      for (const [key,tile] of world.tiles) if (!tiles.has(key) && budget-->0) {tiles.set(key,null);add(world,tile);}
      let i=0;
      for (const [key,p] of world.pending) {
        if (i>=220 || Math.hypot(p.tx+.5,p.tz+.5)*TILE>1000) continue;
        frames.setMatrixAt(i++,matrix.makeTranslation((p.tx+.5)*TILE,-2,(p.tz+.5)*TILE));
      }
      frames.count=i;
      frames.instanceMatrix.needsUpdate=true;
      spin+=dt*.07;
      reach+=((world.tiles.size>14?560:760)-reach)*Math.min(1,dt*.3);
      const w=renderer.domElement.clientWidth || innerWidth,h=renderer.domElement.clientHeight || innerHeight;
      camera.aspect=w/h;
      camera.setViewOffset(w,h,-offset/2,0,w,h);
      camera.position.set(Math.sin(spin)*reach,reach*.58,Math.cos(spin)*reach);
      camera.lookAt(0,10,0);
      camera.updateMatrixWorld();
      const tone=renderer.toneMapping,shadow=renderer.shadowMap.autoUpdate;
      renderer.toneMapping=THREE.NoToneMapping;
      renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(null);
      renderer.render(scene,camera);
      renderer.toneMapping=tone;
      renderer.shadowMap.autoUpdate=shadow;
    },
    clear() {
      for (const group of tiles.values()) if (group) {scene.remove(group);group.traverse(o=>o.geometry?.dispose());}
      tiles.clear();
      baseY=null;
    },
  };
}
