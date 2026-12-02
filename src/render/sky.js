// A photographed sky gives the backdrop, the sun's direction, ambient light and
// the colour of distance. Everything else in the scene is lit from it.
import * as THREE from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {installChunks} from './chunks.js';

// Sun azimuth is set by rotating the photograph: south-east at mid-morning,
// which is also how most aerial survey imagery is lit.
const AZIMUTH=THREE.MathUtils.degToRad(142);

function analyse(texture) {
  const {data,width,height}=texture.image,half=data instanceof Uint16Array;
  const read=(x,y,k)=>{const v=data[(y*width+x)*4+k];return half?THREE.DataUtils.fromHalfFloat(v):v;};
  let best=-1,bx=0,by=0;
  for (let y=0;y<height/2;y+=2) for (let x=0;x<width;x+=2) {
    const l=read(x,y,0)+read(x,y,1)+read(x,y,2);
    if (l>best) {best=l;bx=x;by=y;}
  }
  const elevation=(.5-(by+.5)/height)*Math.PI;
  const columnAzimuth=(bx+.5)/width*Math.PI*2;
  const band=(centre,spread,e0,e1)=>{
    const sum=[0,0,0];
    let n=0;
    for (let y=Math.floor((.5-e1/180)*height);y<(.5-e0/180)*height;y++) for (let x=0;x<width;x+=3) {
      let d=Math.abs(x/width*Math.PI*2-centre);
      d=Math.min(d,Math.PI*2-d);
      if (d>spread) continue;
      for (let k=0;k<3;k++) sum[k]+=Math.min(4,read(x,y,k));
      n++;
    }
    return sum.map(v=>v/Math.max(1,n));
  };
  return {elevation,columnAzimuth,toward:band(columnAzimuth,.8,2,9),away:band(columnAzimuth+Math.PI>Math.PI*2?columnAzimuth-Math.PI:columnAzimuth+Math.PI,1.4,2,9),
    peak:best};
}

// Radiance to spherical harmonics, with the ground half filled by bounced light.
function project(texture,turn,coefficients) {
  const {data,width,height}=texture.image,basis=new Array(9).fill(0),d=new THREE.Vector3();
  const read=(x,y,k)=>Math.min(6,THREE.DataUtils.fromHalfFloat(data[(y*width+x)*4+k]));
  let total=0;
  for (let y=4;y<height;y+=8) {
    const elevation=(.5-(y+.5)/height)*Math.PI,c=Math.cos(elevation);
    for (let x=4;x<width;x+=8) {
      const a=((x+.5)/width-.5)*Math.PI*2-turn;
      d.set(c*Math.cos(a),Math.sin(elevation),c*Math.sin(a));
      const rgb=elevation<0?[.2,.21,.17]:[0,1,2].map(k=>read(x,y,k));
      THREE.SphericalHarmonics3.getBasisAt(d,basis);
      for (let j=0;j<9;j++) {
        coefficients[j].x+=basis[j]*rgb[0]*c;coefficients[j].y+=basis[j]*rgb[1]*c;coefficients[j].z+=basis[j]*rgb[2]*c;
      }
      total+=c;
    }
  }
  for (const v of coefficients) v.multiplyScalar(4*Math.PI/total);
}

export async function createSky(renderer,scene,{url}) {
  const texture=await new HDRLoader().setDataType(THREE.HalfFloatType).loadAsync(url);
  texture.mapping=THREE.EquirectangularReflectionMapping;
  texture.minFilter=THREE.LinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.generateMipmaps=false;
  const info=analyse(texture);
  // three maps u=atan(z,x)/2pi+.5 to direction; find where the photo's sun lands, then turn it to AZIMUTH.
  const photo=info.columnAzimuth-Math.PI; // angle of atan2(z,x)
  const wanted=Math.atan2(-Math.cos(AZIMUTH),Math.sin(AZIMUTH));
  const elevation=Math.max(info.elevation,THREE.MathUtils.degToRad(34));
  const sun=new THREE.Vector3(Math.cos(elevation)*Math.sin(AZIMUTH),Math.sin(elevation),-Math.cos(elevation)*Math.cos(AZIMUTH)).normalize();
  const turn=photo-wanted;
  const intensity=1.0;
  installChunks({sun:sun.toArray(),horizonSun:info.toward.map(v=>v*intensity),horizonAway:info.away.map(v=>v*intensity)});

  const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,toneMapped:true,
    uniforms:{map:{value:texture},turn:{value:turn},sun:{value:sun},
      toward:{value:new THREE.Vector3(...info.toward)},away:{value:new THREE.Vector3(...info.away)}},
    vertexShader:'varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}',
    fragmentShader:`uniform sampler2D map;uniform float turn;uniform vec3 sun,toward,away;varying vec3 vDir;
      void main(){
        vec3 d=normalize(vDir);
        float a=atan(d.z,d.x)+turn;
        vec2 uv=vec2(a*.15915494+.5,asin(clamp(max(d.y,.004),-1.,1.))*.31830989+.5);
        vec3 c=texture2D(map,vec2(fract(uv.x),uv.y)).rgb;
        c=min(c,vec3(12.0));
        // Hand over to the haze colour at the horizon, the same one distant ground fades to.
        float t=.5+.5*dot(normalize(d.xz+1e-5),normalize(sun.xz));
        vec3 haze=mix(away,toward,t*t);
        c=mix(haze,c,smoothstep(-.005,.11,d.y));
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),material);
  dome.frustumCulled=false;
  dome.renderOrder=1000;
  scene.add(dome);

  // The sun itself is a light with shadows; keep it out of the ambient copy.
  const pixels=texture.image.data,limit=THREE.DataUtils.toHalfFloat(6),soft=texture.clone();
  soft.image={...texture.image,data:pixels.slice()};
  soft.source=new THREE.TextureSource(soft.image);
  for (let i=0;i<soft.image.data.length;i+=4) for (let k=0;k<3;k++) if (THREE.DataUtils.fromHalfFloat(soft.image.data[i+k])>6) soft.image.data[i+k]=limit;
  soft.needsUpdate=true;
  const probe=new THREE.LightProbe();
  project(texture,turn,probe.sh.coefficients);
  probe.intensity=1;
  scene.add(probe);

  const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(soft);
  scene.environment=env.texture;
  scene.environmentRotation=new THREE.Euler(0,turn,0);
  pmrem.dispose();
  soft.dispose();
  return {dome,sun,info,texture,probe,environment:env.texture};
}
