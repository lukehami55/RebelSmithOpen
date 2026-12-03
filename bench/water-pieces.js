import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {figureSet} from '../src/game/water/figures.js';
import {readPerson} from '../src/game/character/character.js';
import {createWaterPrototypes} from '../src/gen/water/prototypes.js';
import {createWaterMaterial} from '../src/render/water.js';
import {createSky} from '../src/render/sky.js';
import {createWaterMirror} from '../src/render/water-mirror.js';
import {createSun} from '../src/render/sun.js';

const names={runabout:'Bowrider',pontoon:'Pontoon',fishing:'Aluminium fishing boat',rowboat:'Rowboat',jetski:'Personal watercraft',
  kayak:'Sit-in kayak',canoe:'Canoe',paddleboard:'Paddleboard',sailboat:'Daysailer',cruiser:'Cuddy cruiser',
  pile:'Dock pile',lift:'Boat lift',canopy:'Lift canopy',raft:'Swim raft',buoy:'Mooring buoy',stone:'Bank stone',reeds:'Reeds',cordgrass:'Cordgrass',lily:'Lily pads',berth:'Lift and floating landing',frame:'Lift canopy and post joints'};
const tints={runabout:[.12,.16,.3],pontoon:[.08,.20,.24],fishing:[.95,.94,.90],rowboat:[.08,.2,.24],
  kayak:[.82,.6,.06],canoe:[.1,.36,.12],paddleboard:[.06,.4,.42],jetski:[.5,.07,.06],canopy:[.07,.26,.34]};
const query=new URLSearchParams(location.search);
const sheet=document.querySelector('#sheet'),title=document.querySelector('h1'),nav=document.querySelector('nav');

// Local origins and headings mirror the read-only CREW table in game/water/life.js.
const berths={
  runabout:[['sit',.5,.5,-.35,0],['sit',-.5,.5,-.35,0],['sit',0,.48,-2,0]],
  pontoon:[['sit',.7,.86,-1.05,0],['sit',-.85,.84,1.6,1.5],['sit',.85,.84,1.9,-1.5]],
  fishing:[['sit',0,.74,-1.75,0],['fish',.1,.48,1.2,.9]],
  cruiser:[['sit',.6,1.95,.1,0],['sit',-.4,1.5,-4.2,0]],jetski:[['sit',0,.82,-.45,0]],
  kayak:[['kayak',0,.1,-.1,0]],canoe:[['canoe',0,.28,-1.5,0],['canoe',0,.28,1.2,0]],
  paddleboard:[['board',0,.1,-.1,0]],sailboat:[['sit',.55,1.1,-2.6,-1.4]],rowboat:[['sit',0,.36,-.15,Math.PI]]
};
async function makeCrew(time) {
  const gltf=await new GLTFLoader().loadAsync('../assets/game/people.glb');
  const src=readPerson(gltf,'man2').meshes[1];
  src.geometry.computeBoundingBox();
  const scale=1.75/src.geometry.boundingBox.getSize(new THREE.Vector3()).y;
  const poses=figureSet(gltf,'man2',time).geometry;
  const material=new THREE.MeshStandardMaterial({map:src.material.map,roughness:.86,alphaTest:.45,side:THREE.DoubleSide});
  const groups={};
  for (const [kind,seats] of Object.entries(berths)) {
    const group=new THREE.Group();
    for (const [pose,x,y,z,yaw] of seats) {
      const figure=new THREE.Mesh(poses[pose],material);
      figure.scale.setScalar(scale);figure.position.set(x,y,z);figure.rotation.y=yaw;
      figure.castShadow=true;figure.receiveShadow=true;group.add(figure);
    }
    group.updateMatrixWorld(true);group.visible=false;groups[kind]=group;
  }
  return groups;
}

// Section cut through the actual mesh, amidships. Blue marks the submerged skin.
function waterSection(geometry) {
  const p=geometry.attributes.position,ids=geometry.index.array,segments=[];
  let keel=0,beam=0;
  for (let i=0;i<ids.length;i+=3) {
    const cross=[];
    for (let j=0;j<3;j++) {
      const a=ids[i+j],b=ids[i+(j+1)%3],za=p.getZ(a),zb=p.getZ(b);
      if ((za<0)===(zb<0)) continue;
      const t=za/(za-zb),x=THREE.MathUtils.lerp(p.getX(a),p.getX(b),t),y=THREE.MathUtils.lerp(p.getY(a),p.getY(b),t);
      cross.push([x,y]);keel=Math.min(keel,y);
      if (y<.5) beam=Math.max(beam,Math.abs(x));
    }
    if (cross.length===2) segments.push(cross);
  }
  const out=document.createElement('canvas');out.width=510;out.height=180;
  Object.assign(out.style,{position:'fixed',bottom:'16px',right:'16px',width:'min(34vw,300px)',pointerEvents:'none'});
  const ctx=out.getContext('2d'),zoom=Math.min(213/beam,87/-keel),waterY=70;
  ctx.fillStyle='#112735ed';ctx.fillRect(0,0,510,180);
  ctx.fillStyle='#265b6e';ctx.fillRect(0,waterY,510,180-waterY);
  ctx.strokeStyle='#78c5cf';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,waterY);ctx.lineTo(510,waterY);ctx.stroke();
  ctx.save();ctx.beginPath();ctx.rect(0,45,510,135);ctx.clip();
  ctx.strokeStyle='#fff1ce';ctx.lineWidth=3;ctx.beginPath();
  for (const [[x,y],[u,v]] of segments) {ctx.moveTo(255+x*zoom,waterY-y*zoom);ctx.lineTo(255+u*zoom,waterY-v*zoom);}
  ctx.stroke();ctx.restore();ctx.fillStyle='white';ctx.font='22px system-ui';
  ctx.fillText('Midship depth  /  '+(-keel).toFixed(2)+' m',16,30);
  return out;
}

async function start() {
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.78;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.03,5000),time={value:1.4};
  scene.fog=new THREE.FogExp2('#ffffff',.00024);
  const sky=await createSky(renderer,scene,{url:'../assets/sky/daylight.hdr'});
  scene.environmentIntensity=.62;
  const sun=createSun(scene,sky.sun,'low',[1,.95,.87],4.2);
  const geometry=new THREE.PlaneGeometry(6500,6500).rotateX(-Math.PI/2);
  for (const [key,value] of Object.entries({aBody:[6,-45,2,.12],aMotion:[0,0,0,0],aRimA:[0,0,0,0],aRimB:[0,0,0,0],aTone:[.21,.4,0,0]}))
    geometry.setAttribute(key,new THREE.Float32BufferAttribute(Array(4).fill(value).flat(),4));
  const water=new THREE.Mesh(geometry,createWaterMaterial(time,{deep:true,mirror:true}));water.receiveShadow=true;scene.add(water);
  const mirror=createWaterMirror({renderer,scene,camera,world:{waterAt:()=>({y:0})},skip:()=>[water]});
  const models={},counts={};
  for (const [kind,{geometry,material}] of Object.entries(createWaterPrototypes(time))) {
    const name=kind.split('.')[1];
    geometry.setAttribute('aVariant',new THREE.InstancedBufferAttribute(new Float32Array([0,0]),2));
    const model=new THREE.InstancedMesh(geometry,material,1);
    model.setColorAt(0,new THREE.Color(...(tints[name] ?? [1,1,1])));
    model.castShadow=model.receiveShadow=true;model.visible=false;
    counts[name]=geometry.index.count/3;models[name]=model;scene.add(model);
  }
  // Three instances exercise the same bank-stone variant slots a mapper can set.
  const rock=models.stone,stones=new THREE.InstancedMesh(rock.geometry.clone(),rock.material,3);
  stones.geometry.setAttribute('aVariant',new THREE.InstancedBufferAttribute(new Float32Array([0,0,1,0,2,0]),2));
  const bank=new THREE.Group(),bar=new THREE.Mesh(new THREE.SphereGeometry(1,42,15),
    new THREE.MeshStandardMaterial({color:'#837969',roughness:.96}));
  bar.scale.set(4,.39,1.65);bar.position.y=-.26;bar.receiveShadow=true;bank.add(bar,stones);
  for (let i=0;i<3;i++) {
    const pose=new THREE.Object3D();pose.position.set((i-1)*1.73,.23,.13*(i%2));
    pose.rotation.y=i*1.57;pose.scale.setScalar([.87,1,.77][i]);pose.updateMatrix();
    stones.setMatrixAt(i,pose.matrix);stones.setColorAt(i,new THREE.Color(1,1,1));
  }
  stones.castShadow=stones.receiveShadow=true;bank.visible=false;scene.add(bank);
  const crew=await makeCrew(time);scene.add(...Object.values(crew));
  function size(w,h) {renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function reset() {bank.visible=false;for (const group of Object.values(crew)) group.visible=false;for (const mesh of Object.values(models)) {mesh.visible=false;mesh.position.set(0,0,0);mesh.rotation.y=0;mesh.scale.set(1,1,1);}}
  const forward=new THREE.Vector3(),target=new THREE.Vector3();
  function draw() {
    camera.lookAt(target);camera.getWorldDirection(forward).setY(0).normalize();
    sun.update(target,forward,true);sky.dome.position.copy(camera.position);mirror.update();renderer.render(scene,camera);
  }
  function portrait(name,w,h,angle='close') {
    reset();size(w,h);
    if (name==='stone') {
      bank.visible=true;target.set(0,.25,0);camera.position.set(1.30,1.37,6.45);draw();return;
    }
    if (name==='frame') {
      models.lift.visible=models.canopy.visible=true;
      models.lift.scale.x=2.35/2.4+.12;models.canopy.scale.x=2.35/2.4+.14;models.canopy.position.y=.05;
      target.set(0,1.55,0);camera.position.set(8.5,1.05,-5.75);draw();return;
    }
    if (name==='berth') {
      // The home mooring raises a boat 55 cm and sizes the lift from beam and length.
      for (const key of ['canopy','lift','runabout','raft','fishing']) models[key].visible=true;
      models.runabout.position.y=.55;
      models.lift.scale.x=2.35/2.4+.12;models.canopy.scale.x=2.35/2.4+.14;
      models.canopy.position.y=.05;models.raft.position.x=3.12;models.fishing.position.x=5.64;
      target.set(2.3,.98,0);camera.position.copy(target).add(new THREE.Vector3(4.5,3.1,-10.6));
      draw();return;
    }
    const model=models[name];model.visible=true;
    const ridden=angle==='crew',low=angle==='side' || angle==='bow';
    if (ridden) crew[name].visible=true;
    const dir=(angle==='side'?new THREE.Vector3(1,0,.07):angle==='bow'?new THREE.Vector3(.14,0,1):
      ridden?new THREE.Vector3(.98,name==='cruiser'?.17:.43,name==='cruiser'?.39:-.57):name==='jetski'?new THREE.Vector3(1,.78,.56):new THREE.Vector3(.88,.48,.76)).normalize();
    const right=new THREE.Vector3(dir.z,0,-dir.x).normalize(),up=new THREE.Vector3().crossVectors(dir,right);
    // Frame the actual above-water projections; a tall mast and a low paddleboard fill different axes.
    const p=new THREE.Vector3(),points=[],positions=model.geometry.attributes.position;
    let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
    function include(pos,matrix=null) {
      for (let i=0;i<pos.count;i++) {
        p.fromBufferAttribute(pos,i);if (matrix) p.applyMatrix4(matrix);
        if (p.y<-.025 || ((low || ridden) && name==='sailboat' && p.y>2.9)) continue;
        const x=right.dot(p),y=up.dot(p);
        xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
        points.push([x,y,p.dot(dir)]);
      }
    }
    include(positions);
    if (ridden) for (const figure of crew[name].children) include(figure.geometry.attributes.position,figure.matrixWorld);
    const cx=(xmin+xmax)/2,cy=(ymin+ymax)/2,tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    let distance=0;
    for (const [x,y,d] of points) distance=Math.max(distance,d+1.19*Math.max(Math.abs(x-cx)/(tan*camera.aspect),Math.abs(y-cy)/tan));
    target.copy(right).multiplyScalar(cx).addScaledVector(up,cy);
    camera.position.copy(target).addScaledVector(dir,distance);
    if (low) {
      camera.position.y=.19;
      // At bow range a 19 cm eye looks up appreciably. Fit again in that perspective.
      for (let attempt=0;attempt<10;attempt++) {
        camera.lookAt(target);camera.updateMatrixWorld();
        let extent=0;
        for (const [x,y,d] of points) {
          p.copy(right).multiplyScalar(x).addScaledVector(up,y).addScaledVector(dir,d).project(camera);
          extent=Math.max(extent,Math.abs(p.x),Math.abs(p.y));
        }
        if (extent<.91) break;
        camera.position.addScaledVector(dir,Math.max(.06,distance*.065));
      }
    }
    draw();
  }
  function fleet() {
    reset();size(innerWidth,innerHeight);
    const places={cruiser:[-9,-6],sailboat:[3,-8],pontoon:[-12,3],fishing:[-4,1],runabout:[7,-1],
      rowboat:[9,6],jetski:[-5,8],canoe:[1,6],kayak:[5,11],paddleboard:[-1,12]};
    for (const [name,[x,z]] of Object.entries(places)) {
      const mesh=models[name];mesh.position.set(x,0,z);mesh.rotation.y=.83+x*.03;mesh.visible=true;
    }
    target.set(0,1,2);camera.position.copy(target).addScaledVector(new THREE.Vector3(.16,.17,1).normalize(),60);draw();
  }
  let section=null;
  function show(view,angle='close') {
    section?.remove();section=null;
    const single=view==='fleet' || view==='frame' || view==='berth' || !!models[view];
    document.body.classList.toggle('single',single);
    renderer.domElement.hidden=!single;sheet.hidden=single;
    const labels={crew:'Crew fit, 1.75 m',side:'Waterline, broadside',bow:'Waterline, bow'};
    title.textContent=(view==='fleet'?'Fleet at 60 m':names[view] ?? 'Water pieces')+(labels[angle]?'  /  '+labels[angle]:'');
    nav.innerHTML=single?'<a href="?">All pieces</a>':'<a href="?view=fleet">Fleet at 60 m</a>';
    if (berths[view]) for (const key of ['close','side','bow','crew']) {
      const a=document.createElement('a');a.href='?view='+view+'&angle='+key;a.textContent=key;
      a.style.marginLeft='12px';nav.append(a);
    }
    if (view==='fleet') fleet();
    else if (single) {
      portrait(view,innerWidth,innerHeight,angle);
      if (angle==='side' && berths[view]) {
        section=waterSection(models[view].geometry);document.body.append(section);
      }
    }
    else {
      sheet.replaceChildren();
      const width=Math.max(240,Math.ceil(innerWidth/(innerWidth>720?5:2))),height=Math.round(width*.59);
      for (const name of [...Object.keys(models),'berth']) {
        portrait(name,width,height);
        const a=document.createElement('a'),img=new Image(),label=document.createElement('span');
        img.src=renderer.domElement.toDataURL();img.alt='';
        a.className='piece';a.href='?view='+name;label.textContent=names[name];a.append(img,label);sheet.append(a);
      }
    }
  }
  document.body.append(renderer.domElement);
  show(query.get('view'),query.get('angle') ?? 'close');
  window.bench={show,counts,ready:true};
  window.addEventListener('resize',()=>show(query.get('view'),query.get('angle') ?? 'close'));
}
start().catch(e=>{title.textContent=e.message;window.bench={failed:e.stack};console.error(e);});
