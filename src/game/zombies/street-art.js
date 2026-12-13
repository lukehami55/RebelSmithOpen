import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function randomSource() {
  let k=7732;
  return ()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296);
}

// Atlas quadrants: scuffed direction stencil, tyre tracks, a circular oil
// stain and a duplicated public notice. No network textures at match start.
function paint() {
  const rand=randomSource();
  const a=document.createElement('canvas');a.width=a.height=1024;
  const c=a.getContext('2d');
  c.fillStyle='#f7db97';c.textAlign='center';c.font='900 134px Arial';
  c.fillText('EVAC',256,415,409);
  c.beginPath();
  for(const [x,y] of [[51,221],[256,27],[461,221],[461,291],[256,129],[51,291]])c.lineTo(x,y);
  c.closePath();c.fill();
  c.fillRect(45,438,422,13);
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<8500;i++) {
    c.fillStyle=i%2?'#000':'#0008';
    c.fillRect(rand()*512,rand()*512,1+rand()**4*28,rand()*6);
  }
  c.globalCompositeOperation='source-over';
  for(const lane of [604,914]) {
    for(let y=10;y<503;y++) {
      const bend=35*Math.sin(y*.009),fade=Math.min(1,(y-10)/128,(503-y)/31);
      c.fillStyle='rgba(21,14,10,'+(.41+rand()*.34)*fade+')';
      for(let j=0;j<4;j++) c.fillRect(lane+bend+j*10-24+rand()*2,y,7+rand()*4,1.5);
    }
  }
  for(let i=0;i<3800;i++) {
    const r=rand()**1.38*224,angle=rand()*Math.PI*2;
    const size=1+rand()**2*38*(1.-r/242);
    c.fillStyle=i%3?'#19161817':'#27141014';
    c.beginPath();c.ellipse(254+r*Math.cos(angle),765+r*Math.sin(angle),size,size*.5,angle,0,7);c.fill();
  }
  c.fillStyle='#cfbc9c';c.fillRect(526,525,485,485);
  c.fillStyle='#873729';c.fillRect(542,545,453,84);
  c.font='900 56px Arial';c.fillStyle='#f3e5c8';c.fillText('EVACUATE',768,609);
  c.font='bold 33px Arial';c.fillStyle='#342b26';c.fillText('EMERGENCY ORDER',768,674);
  for(let i=0;i<14;i++) for(let j=0;j<2;j++) c.fillRect(552+220*j,705+18*i,113+rand()*88,9);
  c.fillRect(549,969,427,11);
  const atlas=new T.CanvasTexture(a);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  return atlas;
}

// Drape a single patch over finished terrain. Discard the entire patch at
// a height discontinuity: projecting across a ditch would bridge the air.
export function drape(world,p,dx,dz,yaw,w,h,tile,steps=6) {
  const u=Math.sin(p.yaw),v=Math.cos(p.yaw),cx=p.x+v*dx+u*dz,cz=p.z-u*dx+v*dz;
  const top=world.groundAt(cx,cz,p.y+1.65);
  if(!top || top.provisional || Math.abs(top.y-p.y)>1.55) return null;
  if(tile===0 && !['road','asphalt','concrete','sidewalk'].includes(top.surface)) return null;
  const y=top.y;
  const g=new T.PlaneGeometry(w,h,steps,steps),{position,uv}=g.attributes;
  g.rotateX(-Math.PI/2).rotateY(yaw);
  for(let i=0;i<position.count;i++) {
    const x=cx+position.getX(i),z=cz+position.getZ(i);
    const ground=world.groundAt(x,z,y+1.2);
    if(!ground || !Number.isFinite(ground.y) || ground.provisional || ground.surface==='water' || ground.surface==='ice' ||
       Math.abs(ground.y-y)>.83 || ground.ny<.89) return null;
    const height=ground.y+.019;
    if(i%(steps+1) && Math.abs(position.getY(i-1)-height)>.26 ||
       i>steps && Math.abs(position.getY(i-steps-1)-height)>.26) return null;
    position.setXYZ(i,x,height,z);
    uv.setXY(i,(tile%2+.005+uv.getX(i)*.99)*.5,(1-Math.floor(tile/2)+.005+uv.getY(i)*.99)*.5);
  }
  return g;
}

export function streetArt(root,world,op) {
  const patches=[],rand=randomSource(),scraps=[];
  const add=(...args)=>{const g=drape(world,...args);if(g) patches.push(g);};
  for(const [i,p] of op.sites.entries()) {
    if(i>0) add(p,1.36,-7,p.yaw+Math.PI,2.1,3.33,0);
    add(p,0,0,0,i===2?5:3.1,2.9,2);
    const car=op.bays[i];
    if(car) {
      add(car,0,-5.1,car.yaw,2.59,10.8,1,11);
      add(car,0,1.22,car.yaw,4.3,5.8,2);
    }
    for(let j=0;j<45;j++) {
      const x=(rand()-.5)*11,z=(rand()-.5)*24;
      const n=.19+.14*rand();
      add(p,x,z,rand()*6.28,n,n*1.35,3,1);
      if(j%4===0) scraps.push(p.x+x,p.y+.24,p.z+z);
    }
  }
  if(!patches.length) return null;
  const map=paint(),material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,opacity:.66});
  const tracks=new T.Mesh(mergeGeometries(patches),material);
  tracks.name='Evacuation trail';tracks.renderOrder=-1;root.add(tracks);
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(.22,.294,2,3));
  g.instanceCount=scraps.length/3;
  g.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(scraps),3));
  const clock={value:0},wash={value:0};
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{clock,wash,atlas:{value:map},zone:{value:new T.Vector3().copy(op.sites[2])}},
    vertexShader:`
      uniform float clock,wash;
      uniform vec3 zone;
      attribute vec3 origin;
      varying vec2 tex;
      varying float shade;
      void main() {
        float seed=fract(dot(origin.xz,vec2(.231,1.839)));
        float t=fract(clock*(.107+seed*.059)+seed*11.);
        float f=sin(3.141593*t);
        float lift=f*f;
        float jet=wash*(1.-smoothstep(2.,13.,length(origin-zone)));
        float a=t*19.+seed*7.;
        vec3 p=origin;
        p.x+=7.*t-3.5;p.z+=cos(a*.53)*.58;
        p.xz+=normalize(origin.xz-zone.xz+vec2(.01))*jet*t*7.;
        p.y+=lift*(.57+seed*1.6+.4*sin(a)+jet*2.);
        vec3 local=position;
        local.z+=.043*sin(uv.y*5.+a);
        local.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*local.yz;
        local.xz=mat2(cos(2.*a),sin(2.*a),-sin(2.*a),cos(2.*a))*local.xz;
        float size=1.-smoothstep(19.,45.,length(cameraPosition-p));
        p+=local*(size*smoothstep(.06,.42,lift));
        shade=.31+.13*sin(a);
        tex=uv*.455+vec2(.527,.028);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 tex;
      varying float shade;
      void main(){
        gl_FragColor=vec4(texture2D(atlas,tex).rgb*shade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const paper=new T.Mesh(g,m);paper.name='Windblown notices';paper.frustumCulled=false;root.add(paper);
  return {update(t,strength){clock.value=t;wash.value=strength;},dispose(){map.dispose();}};
}
