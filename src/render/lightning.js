// Lightning: when it strikes and where, the light it throws into the cloud and over the ground, and now and then the bolt itself.
// The thunder is told how far off it was and comes when it should.
import * as THREE from 'three';
import {rng} from '../core/rng.js';
import {ADD_LIGHT} from './add-light.js';

const PARTS=96;
/** Return strokes down one channel, some hundredths of a second apart, each gone within a tenth: [seconds, strength]. calm: one slow glow
 *  for who asks for less motion. Never more than three in a second. */
export function strokesOf(random,calm=false) {
  if (calm) return [[0,.45]];
  const out=[[0,.75+.25*random()]],more=random()<.3?0:random()<.6?1:2;
  for (let i=0,at=0;i<more;i++) out.push([at+=.1+.2*random()+(i?.12:0),.35+.6*random()]);
  return out;
}
/** How bright it is, a while after the first stroke. */
export function glowAt(strokes,t,calm=false) {
  let k=0;
  for (const [at,s] of strokes) if (t>=at) k=Math.max(k,calm?s*Math.min(1,(t-at)*4)*Math.exp(-(t-at)*2):s*Math.exp(-(t-at)*13)+s*.16*Math.exp(-(t-at)*4));
  return k<.004?0:k;
}
/** The way of a bolt from the cloud to the ground, bent ever finer, and a few limbs that die out: [[a,b,width]...]. */
export function boltOf(random,high,reach=1) {
  const parts=[];
  const limb=(from,to,width,wild,depth)=>{
    let line=[from,to];
    for (let j=0,bend=wild;j<depth;j++,bend*=.55) line=line.flatMap((p,i)=>{
      if (!i) return [p];
      const q=line[i-1];
      return [[(p[0]+q[0])/2+(random()-.5)*bend,(p[1]+q[1])/2+(random()-.5)*bend*.35,(p[2]+q[2])/2+(random()-.5)*bend],p];
    });
    for (let i=1;i<line.length;i++) if (parts.length<PARTS) parts.push([line[i-1],line[i],width*(1-.35*i/line.length)]);
    return line;
  };
  const trunk=limb([0,high,0],[(random()-.5)*high*.5*reach,0,(random()-.5)*high*.5*reach],1,high*.3,5);
  for (let k=0;k<4;k++) {
    const at=trunk[4+Math.floor(random()*(trunk.length*.6))],way=random()*6.283,far=high*(.16+.22*random());
    limb(at,[at[0]+Math.cos(way)*far,at[1]-far*(.5+.6*random()),at[2]+Math.sin(way)*far],.42,far*.4,4);
  }
  return parts;
}

export function createLightning(scene) {
  const geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1)),random=rng(4051);
  const a=new THREE.InstancedBufferAttribute(new Float32Array(PARTS*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(PARTS*4),4);
  geometry.setAttribute('from',a);geometry.setAttribute('to',b);
  geometry.instanceCount=0;
  const uniforms={foot:{value:new THREE.Vector3()},k:{value:0}};
  const mesh=new THREE.Mesh(geometry,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,fog:false,...ADD_LIGHT,toneMapped:false,side:THREE.DoubleSide,
    vertexShader:/* glsl */`
      attribute vec4 from,to;uniform vec3 foot;varying float x,w;
      void main(){
        vec4 p=projectionMatrix*viewMatrix*vec4(from.xyz+foot,1.),q=projectionMatrix*viewMatrix*vec4(to.xyz+foot,1.);
        if(p.w<1.||q.w<1.) {gl_Position=vec4(2.,2.,2.,1.);return;}
        float shape=projectionMatrix[1][1]/projectionMatrix[0][0];
        vec2 d=(q.xy/q.w-p.xy/p.w)*vec2(shape,1.),n=normalize(vec2(-d.y,d.x)+1e-6);
        // A hand's breadth of white heat in a glow some metres wide; from afar no thinner than the picture can show.
        vec4 at=position.y<0.?p:q;
        float wide=max(.0062,5.5*projectionMatrix[1][1]/at.w)*from.w;
        at.xy+=n*position.x*2.*wide/vec2(shape,1.)*at.w;
        x=position.x*2.;w=from.w;
        gl_Position=at;
      }`,
    fragmentShader:/* glsl */`
      uniform float k;varying float x,w;
      void main(){float r=abs(x);gl_FragColor=vec4(k*w*(vec3(1.,1.,1.05)*9.*exp(-r*r*60.)+vec3(.42,.5,1.)*.55*(1.-r)*(1.-r)),1.);
        #include <colorspace_fragment>
      }`}));
  Object.assign(mesh,{name:'lightning',frustumCulled:false,renderOrder:1001,visible:false});
  scene.add(mesh);
  let strokes=null,t=0,wait=3,strike=null;
  return {mesh,
    get strike() {return strike;},
    /** on: a warm storm stands overhead. onStrike({x,z,far,bolt}) at the first stroke. -> {k 0..1, at: its direction} or null. */
    update(dt,{on,camera,groundAt,calm=false,air=0,onStrike}) {
      if (!strokes) {
        if (!on) {wait=2.5;return null;}
        if ((wait-=dt)>0) return null;
        const far=700+5200*random()**1.4,way=random()*6.283,eye=camera.position,x=eye.x+Math.sin(way)*far,z=eye.z+Math.cos(way)*far,bolt=far<3600 && random()<.55;
        strokes=strokesOf(random,calm);t=0;
        strike={x,z,far,bolt,at:new THREE.Vector3(Math.sin(way),bolt?.12:.32,Math.cos(way)).normalize()};
        if (bolt) {
          const foot=groundAt?.(x,z)?.y ?? eye.y-20,parts=boltOf(random,650+350*random());
          parts.forEach(([p,q,w],i)=>{a.setXYZW(i,...p,w);b.setXYZW(i,...q,w);});
          geometry.instanceCount=parts.length;a.needsUpdate=b.needsUpdate=true;
          uniforms.foot.value.set(x,foot,z);
        }
        onStrike?.(strike);
      } else t+=dt;
      const k=glowAt(strokes,t,calm);
      if (!k && t>strokes.at(-1)[0]) {strokes=null;mesh.visible=false;wait=calm?14+12*random():3.5+11*random()**1.6;return null;}
      mesh.visible=strike.bolt && k>.02;
      uniforms.k.value=k*Math.exp(-strike.far*air*.55);
      return {k:k*(1.15-strike.far/8000),at:strike.at};
    },
    dispose() {scene.remove(mesh);geometry.dispose();mesh.material.dispose();},
  };
}
