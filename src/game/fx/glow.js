// Light thrown by fires and flashes: soft pools on the ground beneath what burns, a bloom that shows a fire from far
// off, a shock shell, and on the high tier a fixed number of real lamps. A lamp belongs to one fire, stands where that
// fire stands and goes dark before it is given another place: light never travels.
import * as THREE from 'three';
import {env} from '../../render/environment.js';

const POOLS=30,SHELLS=5,BLOOMS=40,LAMPS=3;

function radial(power) {
  const n=64,data=new Uint8Array(n*n*4);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1),a=Math.pow(Math.max(0,1-r),power);
    data.set([255,255,255,Math.round(a*255)],(y*n+x)*4);
  }
  const t=new THREE.DataTexture(data,n,n);
  t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}

export function createGlow(scene,{light=false}={}) {
  const map=radial(2.1),geometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});
  material.onBeforeCompile=s=>{ // depth a little nearer, so a flat card lights ground that is not quite flat
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*max(.5,1.-.8/max(length(mvPosition.xyz),.5)),1.);
    if (nearer.w>0.) gl_Position.z=nearer.z/nearer.w*gl_Position.w;`);
  };
  material.customProgramCacheKey=()=>'game-glow';
  const pools=new THREE.InstancedMesh(geometry,material,POOLS);
  pools.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(POOLS*3),3);
  Object.assign(pools,{frustumCulled:false,count:0,visible:false,renderOrder:4,name:'fire light'});
  const bloomMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec4 aTone;varying vec2 vQ;varying vec4 vTone;void main(){vQ=position.xy*2.;vTone=aTone;vec4 c=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float s=length(instanceMatrix[0].xyz),d=length(c.xyz);c.xyz*=max(.4,1.-s*.5/max(d,.3));c.xy+=position.xy*s;gl_Position=projectionMatrix*c;}',
    fragmentShader:'varying vec2 vQ;varying vec4 vTone;void main(){float r=length(vQ);if(r>1.)discard;float a=pow(1.-r,2.6);gl_FragColor=vec4(vTone.rgb*a*vTone.a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const blooms=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),bloomMaterial,BLOOMS),aTone=new THREE.InstancedBufferAttribute(new Float32Array(BLOOMS*4),4);
  blooms.geometry.setAttribute('aTone',aTone);
  Object.assign(blooms,{frustumCulled:false,count:0,visible:false,renderOrder:6,name:'fire bloom'});
  const shellMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'attribute float aFade;varying vec3 vN;varying vec3 vV;varying float vA;void main(){vA=aFade;vec4 w=instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying vec3 vN;varying vec3 vV;varying float vA;void main(){float f=max(0.,1.-abs(dot(normalize(vN),normalize(vV))));float a=pow(f,5.)*vA;gl_FragColor=vec4(vec3(.95,.9,.82)*a,a);}'});
  const shells=new THREE.InstancedMesh(new THREE.SphereGeometry(1,28,18),shellMaterial,SHELLS),aFade=new THREE.InstancedBufferAttribute(new Float32Array(SHELLS),1);
  shells.geometry.setAttribute('aFade',aFade);
  Object.assign(shells,{frustumCulled:false,count:0,visible:false,renderOrder:8,name:'shock'});
  scene.add(pools,blooms,shells);
  // The number of lamps never changes: programs depend on it.
  const lamps=light?Array.from({length:LAMPS},(_,i)=>{const l=new THREE.PointLight(0xff8a3c,0,30,1.8);l.name='fire lamp '+i;scene.add(l);return {l,key:null,k:0,flash:null};}):[];
  const fires=new Map(),flashes=[],waves=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),n=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),color=new THREE.Color(),waiting=[];
  let clock=0;
  function serve(dt,camera,night) {
    waiting.length=0;
    for (const [key,f] of fires) {
      f.score=f.k*f.radius/(10+camera.position.distanceTo(p.set(f.x,f.y,f.z)));
      if (f.k>.05 && f.score>.04 && !lamps.some(o=>o.key===key)) waiting.push([f.score,key,f]);
    }
    waiting.sort((a,b)=>b[0]-a[0]);
    for (const o of lamps) {
      const f=o.key && fires.get(o.key);
      // Given up for a fire that matters far more, but only by going dark first.
      const yields=!f || f.k<.03 || waiting[0] && waiting[0][0]>f.score*2.6;
      const want=o.flash?o.flash.k:f && !yields?f.flicker*f.k*f.radius*(1.5-.75*night):0;
      o.k+=(want-o.k)*Math.min(1,dt*(o.flash?30:want>o.k?3:4.5));
      if (o.flash && (o.flash.left-=dt)<=0) o.flash=null;
      if (!o.flash && f && !yields) o.l.position.set(f.x,f.y+.7+f.radius*.1,f.z); // rides with a thing that moves
      else if (!o.flash && o.k<.02) {
        o.k=0;o.key=null;
        const next=waiting.shift();
        if (next) {o.key=next[1];const g=next[2];o.l.position.set(g.x,g.y+.7+g.radius*.1,g.z);}
      }
      o.l.intensity=o.k;
    }
  }
  return {
    /** A fire that burns this frame. */
    fire(key,x,y,z,radius,k,wall=null,bloom=true) {
      let f=fires.get(key);
      if (!f) fires.set(key,f={k:0,seed:fires.size*2.7+x,flicker:1,score:0});
      Object.assign(f,{x,y,z,radius,want:k,seen:0,wall,bloom});
    },
    flash(x,y,z,radius,life,rgb,power=1) {
      flashes.push({x,y,z,radius,life,t:0,rgb,power});
      if (flashes.length>10) flashes.shift();
      const o=life>.3?lamps.find(q=>q.k<.02 && !q.key):null; // only a lamp that is dark may go to it
      if (o) {o.l.position.set(x,y+.6,z);o.flash={k:radius*power*.45*(1-.6*env.uNight.value),left:life*.5};}
    },
    shock(x,y,z,size) {waves.push({x,y,z,size,t:0});if (waves.length>SHELLS) waves.shift();},
    /** What burns now, for the haze. */
    get hot() {return fires.values();},
    get lamps() {return lamps;},
    clear() {fires.clear();flashes.length=waves.length=0;for (const o of lamps) {o.key=o.flash=null;o.k=o.l.intensity=0;}},
    update(dt,camera,world) {
      clock+=dt;
      const night=env.uNight.value;
      let c=0,b=0;
      const put=(x,y,z,radius,r,g,bl)=>{
        if (c>=POOLS) return;
        const gr=world.groundAt(x,z,y+.6);
        if (!gr || y-gr.y>radius*.8) return;
        n.set(gr.nx ?? 0,gr.ny ?? 1,gr.nz ?? 0);
        q.setFromUnitVectors(UP,n);
        m.compose(p.set(x,gr.y+.05,z),q,s.set(radius*2,1,radius*2));
        pools.setMatrixAt(c,m);pools.setColorAt(c,color.setRGB(r,g,bl));
        c++;
      };
      for (const [key,f] of fires) {
        f.seen+=dt;
        f.k+=((f.seen>.25?0:f.want)-f.k)*Math.min(1,dt*2.4);
        if (f.seen>3 && f.k<.015) {fires.delete(key);continue;}
        f.flicker=.8+.1*Math.sin(clock*9+f.seed)+.07*Math.sin(clock*19.7+f.seed*2)+.05*Math.sin(clock*37+f.seed*5);
        const k=f.k*f.flicker,gap=camera.position.distanceTo(p.set(f.x,f.y,f.z));
        // Fires side by side light the same ground: they share it.
        let crowd=1;
        for (const o of fires.values()) if (o!==f) {const d=Math.hypot(o.x-f.x,o.z-f.z);if (d<f.radius) crowd+=o.k*(1-d/f.radius)*1.1;}
        const g=k*(.06+.94*night)/Math.pow(crowd,.85);
        put(f.x,f.y,f.z,f.radius*(1+.35*night),.2*g,.075*g,.018*g);
        if (f.wall && c<POOLS) {
          q.setFromUnitVectors(UP,n.set(f.wall.nx,f.wall.ny ?? 0,f.wall.nz));
          const w=f.radius*1.5;
          m.compose(f.wall.ny?p.set(f.x+f.wall.nx*.12,f.y+.35,f.z+f.wall.nz*.12):p.set(f.x+f.wall.nx*.1,f.y+f.radius*.3,f.z+f.wall.nz*.1),q,s.set(w,1,w));
          pools.setMatrixAt(c,m);pools.setColorAt(c,color.setRGB(.17*g,.06*g,.014*g));c++;
        }
        // The glow of the flame itself: small by day, what you see first at night.
        if (f.bloom && b<BLOOMS && gap>6) {
          const size=f.radius*(.55+.3*night)*(1+gap*.004),a=k*(.05+.17*night)*Math.min(1,(gap-6)/18);
          m.makeScale(size,size,size).setPosition(f.x,f.y+f.radius*.22,f.z);
          blooms.setMatrixAt(b,m);aTone.setXYZW(b,1,.4,.1,a);b++;
        }
      }
      for (let i=flashes.length-1;i>=0;i--) {
        const f=flashes[i];
        f.t+=dt;
        const u=f.t/f.life;
        if (u>=1) {flashes.splice(i,1);continue;}
        const k=(1-u)*(1-u)*f.power*(.03+.2*night)/Math.max(1,flashes.length*.6);
        put(f.x,f.y,f.z,f.radius,f.rgb[0]*k,f.rgb[1]*k,f.rgb[2]*k);
      }
      pools.count=c;pools.visible=c>0;blooms.count=b;blooms.visible=b>0;
      if (c) {pools.instanceMatrix.needsUpdate=true;pools.instanceColor.needsUpdate=true;}
      if (b) {blooms.instanceMatrix.needsUpdate=true;aTone.needsUpdate=true;}
      let w=0;
      for (let i=waves.length-1;i>=0;i--) {
        const v=waves[i];
        v.t+=dt;
        const u=v.t/.34;
        if (u>=1) {waves.splice(i,1);continue;}
        const radius=v.size*(.5+4.2*(1-(1-u)*(1-u)));
        shells.setMatrixAt(w,m.makeScale(radius,radius,radius).setPosition(v.x,v.y,v.z));
        aFade.array[w]=(1-u)*(1-u)*.4;w++;
      }
      shells.count=w;shells.visible=w>0;
      if (w) {shells.instanceMatrix.needsUpdate=true;aFade.needsUpdate=true;}
      if (lamps.length) serve(dt,camera,night);
    },
    dispose() {scene.remove(pools,blooms,shells);pools.dispose();blooms.dispose();shells.dispose();geometry.dispose();material.dispose();map.dispose();blooms.geometry.dispose();bloomMaterial.dispose();shells.geometry.dispose();shellMaterial.dispose();for (const o of lamps) {scene.remove(o.l);o.l.dispose();}},
  };
}
