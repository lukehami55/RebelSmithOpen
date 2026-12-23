// The player's car model: Car Concept (CC BY 4.0), merged by material, with rigged wheels,
// lamps and a contact shadow. A procedural sedan stands in until it loads.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bakedGeometry} from '../assets.js';
import {CAR} from '../physics/car.js';
import {ENGINE} from '../physics/engine.js';
import {env} from '../../render/environment.js';
import {LOCAL_SKY,localUniforms} from '../../render/local-sky.js';
import {damp,smoothstep} from '../core/math.js';
import {burnOf,WEAR_FRAGMENT,WEAR_VERTEX} from './wear.js';
import {contactTexture} from './contact.js';
import {colouredMesh} from './cabin.js';
import {plate} from './parts.js';
import {Shell,M} from './shell.js';
import {addGrips,handTurn} from './grips.js';

// The source emissive texture has a fixed digital speed of zero. Use its
// existing trapezoidal UV island for live instruments, leaving speed and units
// to the HUD. No updates outside the cockpit or between segment changes.
function instruments(material) {
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=80;
  const ctx=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas);
  map.flipY=false;map.generateMipmaps=false;map.minFilter=THREE.LinearFilter;map.colorSpace=THREE.SRGBColorSpace;
  material.emissiveMap=map;material.emissive.setHex(0xffffff);material.emissiveIntensity=1.35;
  let previous=-1;
  function read(s) {
    const gear=s.gear<0?-1:s.speed<.3 && s.throttle<.05?0:s.gear;
    const rpm=Math.round(Math.min(1,s.rpm/ENGINE.redline)*14),boost=Math.round(s.nitro*14);
    const key=(gear+1)*256+rpm*16+boost;
    if (key===previous) return;
    previous=key;
    ctx.fillStyle='#000';ctx.fillRect(0,0,384,80);
    ctx.textAlign='center';ctx.fillStyle='#ffe5b4';ctx.font='bold 64px sans-serif';
    ctx.fillText(gear<0?'R':gear===0?'N':String(gear),192,63);
    ctx.font='bold 21px sans-serif';
    ctx.fillText('RPM',99,31);ctx.fillText('BOOST',285,31);
    for (let i=0;i<14;i++) {
      ctx.fillStyle=i>=rpm?'#473628':i>=12?'#ff4732':'#ffb655';
      ctx.fillRect(47+i*7.5,39,5.5,21);
      ctx.fillStyle=i>=boost?'#243943':'#79cbdc';
      ctx.fillRect(233+i*7.5,39,5.5,21);
    }
    map.needsUpdate=true;
  }
  return {read,map};
}

// The rear insert follows the curvature of the bumper. Each station gives
// the bottom and top of the smoked panel in the scaled GLB's axle frame.
function rearPanel(S,lenses,side) {
  const profile=[
    [[0,.087,-1.938],[0,.164,-1.924]],
    [[.26,.068,-1.936],[.23,.175,-1.92]],
    [[.56,.079,-1.916],[.55,.192,-1.888]],
    [[.78,.124,-1.866],[.855,.211,-1.812]],
  ];
  const face=(shell,points,m)=>shell.face(side>0?points.reverse():points,m);
  for (let j=1;j<profile.length;j++) {
    const at=(u,v,lift=0)=>{
      const [a,b]=profile[j-1],[c,d]=profile[j];
      const p=a.map((q,k)=>(q*(1-v)+b[k]*v)*(1-u)+(c[k]*(1-v)+d[k]*v)*u);
      return [side*p[0],p[1],p[2]-lift];
    };
    face(S,[at(0,0),at(1,0),at(1,1),at(0,1)],M.gloss);
    face(S,[at(0,1),at(1,1),at(1,1.12,-.018),at(0,1.12,-.018)],M.dark);
    if (j===1) face(S,[at(0,.16,.002),at(1,.21,.002),at(1,.29,.002),at(0,.27,.002)],M.alloy);
    if (j===3) face(S,[at(1,0,-.022),at(1,1,-.022),at(1,1),at(1,0)],M.dark);
    // Two tapered light guides per side with a divider at the panel joint.
    if (j>1) for (const [v,h] of [[.59,.23],[.24,.12]]) {
      const l=j===2?.06:.018,r=j===2?.985:.92;
      face(lenses,[at(l+.045,v,.004),at(r-.045,v,.004),at(r,v+h,.004),at(l,v+h,.004)],M.red);
    }
  }
}

function fascia(lenses) {
  const S=new Shell();
  plate(S,-.236,2.218,1);
  for (const side of [-1,1]) {
    const strip=(points,m,front=false)=>{
      const face=points.map(([x,y,z])=>[x*side,y,z]);
      S.face((side>0)===front?face:face.reverse(),m);
    };
    // Tapered brake cooling ducts, recessed vanes and reflector surrounds.
    strip([[.26,-.323,2.2],[.548,-.313,2.148],[.62,-.187,2.145],[.34,-.208,2.202]],M.gloss,true);
    for (let i=0;i<3;i++) {
      const y=-.295+i*.032,x=.315+i*.02;
      strip([[x,y,2.203],[x+.214,y,2.164],[x+.219,y+.009,2.164],[x+.005,y+.009,2.203]],M.dark,true);
    }
    strip([[.36,-.118,-1.933],[.752,-.08,-1.889],[.794,-.018,-1.881],[.408,-.055,-1.933]],M.gloss);
    strip([[.393,-.102,-1.936],[.745,-.069,-1.892],[.765,-.04,-1.889],[.418,-.07,-1.936]],M.red);
    rearPanel(S,lenses,side);
  }
  const mesh=colouredMesh(S,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.32}));
  mesh.name='Fascia inserts';
  return mesh;
}

// The original plate is black on a black diffuser. Reuse its UVs and
// material slot for a light plate with a dark registration.
function registration() {
  const c=document.createElement('canvas');c.width=384;c.height=112;
  const g=c.getContext('2d');
  g.fillStyle='#18212b';g.fillRect(0,0,384,112);
  g.fillStyle='#e3e3d4';g.fillRect(26,6,332,100);
  g.fillStyle='#356179';g.fillRect(26,6,332,16);
  g.fillStyle='#152238';g.font='bold 80px monospace';g.textAlign='center';
  g.fillText('624 TKR',192,91,296);
  const map=new THREE.CanvasTexture(c);
  map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

const BLUR=(()=>{ // radial streaks of a turning wheel
  let t=null;
  return ()=>{
    if (t) return t;
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
    r.addColorStop(0,'rgba(34,35,37,.95)');r.addColorStop(.18,'rgba(60,61,64,.9)');r.addColorStop(.3,'rgba(44,45,47,.78)');r.addColorStop(.7,'rgba(36,37,39,.72)');r.addColorStop(.86,'rgba(70,71,74,.9)');r.addColorStop(.97,'rgba(58,59,62,.9)');r.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=r;g.fillRect(0,0,128,128);
    t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    return t;
  };
})();

// The seat shells, roof brace and exterior gaskets share one black material.
// Tint them once in the existing batch so the seat backs read through glass.
function trimColours(g,name) {
  const p=g.attributes.position,tint=new THREE.Color(),rgb=new Uint8Array(p.count*3);
  const seat=name.startsWith('InteriorSeatsFrame');
  const base=seat?0x53555a:name==='InteriorCage'?0x42464b:0x0a0a0a;
  tint.setHex(base);
  const bolster=new THREE.Color(0x922d32);
  for (let i=0;i<p.count;i++) {
    if (seat) {
      const edge=Math.abs(Math.abs(p.getX(i))-.45);
      tint.setHex(base).lerp(bolster,smoothstep(.105,.155,edge)*smoothstep(-.12,.08,p.getY(i)));
    }
    rgb[i*3]=Math.round(tint.r*255);rgb[i*3+1]=Math.round(tint.g*255);rgb[i*3+2]=Math.round(tint.b*255);
  }
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3,true));
}

export function createPlayerCar(scene,assets) {
  const group=new THREE.Group();
  group.name='Player car';
  const body=new THREE.Group();
  group.add(body);
  const wheels=CAR.wheels.map(()=>{const pivot=new THREE.Group(),spin=new THREE.Group();pivot.add(spin);group.add(pivot);return {pivot,spin};});
  const uWear={value:new THREE.Vector4()},coated=[],discs=[],tyres=[];
  let door=null;
  // Sample the paired lenses in body space once. A bumper proxy puts the
  // bloom behind the actual rear strip, particularly in side views.
  const lenses={};
  function bindLenses(geometry,kind) {
    const pos=geometry.attributes.position,pair=[new THREE.Vector3(),new THREE.Vector3()],counts=[0,0];
    for (let i=0;i<pos.count;i++) {
      const x=pos.getX(i);
      if (Math.abs(x)<CAR.width*.19) continue;
      const j=x>0?1:0;
      pair[j].x+=x;pair[j].y+=pos.getY(i);pair[j].z+=pos.getZ(i);counts[j]++;
    }
    if (counts.every(Boolean)) lenses[kind]=pair.map((v,i)=>v.divideScalar(counts[i]));
  }
  const highStop={value:0};
  const lamps={brake:[],head:[],reverse:[]},levels={brake:0,head:0,reverse:0,day:0};
  let inside=false,display=null,ready=false,steeringWheel=null,wheelAxis=null;
  let gloves=null,hands=true,glass=null;
  function showCabin() {
    if (gloves) gloves.visible=inside && hands;
    if (glass) {
      glass.opacity=inside?.065:.22;
      const side=inside?THREE.BackSide:THREE.FrontSide;
      if (glass.side!==side) {glass.side=side;glass.needsUpdate=true;}
      glass.envMapIntensity=inside?.48:1.28;
    }
  }
  const owned=[],eye=new THREE.Vector3(.36,.335,-.1),cockpit=eye.clone();
  const stand=new THREE.Mesh(new THREE.BoxGeometry(1.8,.6,4.3).translate(0,.1,0),new THREE.MeshStandardMaterial({color:0x6b1016,roughness:.4}));
  body.add(stand);
  scene.add(group);
  // Soft contact shadow, separate so it stays on the ground when the body leans or jumps.
  // The visible hubs sit outboard of the physics contacts. Fit the shadow to
  // the art's track and leave less occlusion behind the short rear overhang.
  const tex=contactTexture([{front:CAR.length/2,end:-CAR.length/2,radius:CAR.radius,axles:[CAR.wheels[0].z,CAR.wheels[2].z],track:1.875,width:CAR.width,rearInset:.31}]);
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(CAR.width*1.5,CAR.length*1.16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,color:0}));
  contact.renderOrder=2;contact.name='car contact shadow';
  scene.add(contact);

  const loading=assets.load('car-concept.glb').then(gltf=>{
    if (!gltf) return false;
    const source=gltf.scene;
    source.updateMatrixWorld(true);
    const find=re=>{let hit=null;source.traverse(o=>{if (!hit && re.test(o.name)) hit=o;});return hit;};
    const nodes=['WheelFrontL','WheelFrontR','WheelRearL','WheelRearR'].map(n=>source.getObjectByName(n));
    const centre=o=>new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    // The hub is the wheel node's own origin; its box is thrown off by the caliper and by the authored steering.
    const c=nodes.map(o=>o.getWorldPosition(new THREE.Vector3())),front=c[0].clone().add(c[1]).multiplyScalar(.5),rear=c[2].clone().add(c[3]).multiplyScalar(.5);
    // Frame of the model: forward from rear axle to front axle, up along y.
    const f=front.clone().sub(rear);
    const scale=CAR.wheelbase/f.length();
    f.normalize();
    const up=new THREE.Vector3(0,1,0),left=new THREE.Vector3().crossVectors(up,f).normalize();
    const toCar=new THREE.Matrix4().makeBasis(left,up.crossVectors(f,left),f).invert();
    const mid=front.clone().add(rear).multiplyScalar(.5).applyMatrix4(toCar).multiplyScalar(scale);
    const base=new THREE.Matrix4().makeTranslation(-mid.x,-mid.y-(CAR.cg-CAR.radius),-mid.z).multiply(new THREE.Matrix4().makeScale(scale,scale,scale)).multiply(toCar);
    const wheelSet=new Set();
    nodes.forEach(n=>n.traverse(o=>wheelSet.add(o)));
    const mats=new Map();
    const tune=m=>{
      if (mats.has(m)) return mats.get(m);
      let out=m;
      const n=m.name;
      if (/^Glass/i.test(n)) glass=out=new THREE.MeshStandardMaterial({name:'Glass',color:0x263c43,roughness:.07,transparent:true,depthWrite:false});
      else {
        out=m.clone();
        out.transmission=0;out.iridescence=0;
        if (n==='Dashboard') {out.roughness=.73;out.envMapIntensity=.25;display=instruments(out);owned.push(display.map);}
        if (!n) {out.vertexColors=true;out.color.setHex(0xffffff);out.roughness=.6;}
        if (n==='Interior 3 Carmine') {out.color.setHex(0x692a2b);out.roughness=.69;out.envMapIntensity=.72;}
        if (n==='Interior 1' || n==='Interior 2') {out.color.setHex(n==='Interior 1'?0x26282c:0x39383a);out.roughness=.59;}
        if (n==='License') {out.map=registration();owned.push(out.map);out.roughness=.42;}
        if (/^Paint/i.test(n)) {
          const red=n.startsWith('Paint 1');
          out.color.setHex(red?0xb81221:0x252932);
          // Broad pigmented base lobe underneath a much smoother dielectric coat.
          out.metalness=red?.48:.36;out.roughness=red?.32:.29;out.envMapIntensity=1.22;
          out.normalScale.multiplyScalar(.52);out.aoMapIntensity=.62;
          if (out.isMeshPhysicalMaterial) {out.clearcoat=1;out.clearcoatRoughness=.085;}
        }
        if (/^Rim1/i.test(n)) {out.color.setHex(0x535960);out.roughness=.28;out.metalness=.76;}
        if (/^Rim2/i.test(n)) {out.color.setHex(0xb7bec4);out.roughness=.23;out.metalness=.9;}
        if (/^Tire/i.test(n)) tyres.push(out);
        if (/^Brakelight/i.test(n)) {
          out.color.setHex(0x5c060b);out.roughness=.15;
          out.emissive=new THREE.Color(1,.008,.006);out.emissiveIntensity=0;out.emissiveMap=null;lamps.brake.push(out);
        }
        if (/^Headlight/i.test(n)) {
          out.color.setHex(0xa8c3ce);out.roughness=.13;
          out.emissive=new THREE.Color(1,.96,.88);out.emissiveIntensity=0;lamps.head.push(out);
        }
        if (/^Signallight/i.test(n)) {out.emissive=new THREE.Color(1,.9,.8);out.emissiveIntensity=0;lamps.reverse.push(out);}
      }
      if (!/^(Rim|Tire|Disc|Brake$)/i.test(n)) worn(out,/^Glass/i.test(n));
      if (out.clearcoat>0) coated.push(out);
      mats.set(m,out);owned.push(out);
      return out;
    };
    const front0=CAR.half[2]+.12,worn=(m,glass)=>{
      const reflect=glass || /^Paint/i.test(m.name);
      m.onBeforeCompile=s=>{
        s.uniforms.uWear=uWear;
        if (reflect) {
          Object.assign(s.uniforms,localUniforms);
          s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+LOCAL_SKY)
            .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
              #ifndef FLIP_SIDED
                vec3 panelAt=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
                vec3 panelRay=(vec4(reflect(-geometryViewDir,normal),0.)*viewMatrix).xyz;
                vec3 panelTint=localTint(localBlock(panelAt,panelRay));
                reflectedLight.indirectSpecular*=panelTint;
                #ifdef USE_CLEARCOAT
                  clearcoatSpecularIndirect*=panelTint;
                #endif
              #endif`);
        }
        if (lamps.brake.includes(m)) {
          // Split the high stop pair from the bumper running lights in
          // body space. Both use the same material and draw submission.
          s.uniforms.uHighStop=highStop;
          s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uHighStop;')
            .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
            if (vWearAt.y>${(CAR.cg+.29).toFixed(3)}) totalEmissiveRadiance*=uHighStop;`);
        }
        s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nuniform vec4 uWear;varying vec3 vWearAt;\n${WEAR_VERTEX}`)
          .replace('#include <begin_vertex>',`#include <begin_vertex>\nvWearAt=vec3(transformed.x,transformed.y+${CAR.cg},transformed.z);transformed=wearCrush(transformed,vec2(transformed.z/${front0.toFixed(2)},transformed.x/.98),uWear);`);
        // Alpha blending attenuates both lobes. Keep the exterior pane's
        // dielectric reflection and let the tint attenuate the cabin behind it.
        if (glass) s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          #ifndef FLIP_SIDED
            float grazing=1.-saturate(dot(normal,geometryViewDir));
            diffuseColor.a=mix(diffuseColor.a,1.,pow4(grazing)*grazing);
            outgoingLight=totalDiffuse+totalSpecular/max(.1,diffuseColor.a);
          #endif
          #include <opaque_fragment>`);
        s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform vec4 uWear;varying vec3 vWearAt;\n${WEAR_FRAGMENT}`)
          .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\nif (dot(uWear,uWear)>1e-6) wearSurface(vWearAt,vec2(vWearAt.z/${front0.toFixed(2)},vWearAt.x/.98),uWear,${glass},diffuseColor.rgb,roughnessFactor,metalnessFactor);`);
      };
      m.customProgramCacheKey=()=>'player-car-4'+(glass?'g':reflect?'p':lamps.brake.includes(m)?'s':'');
    };
    const gather=(filter,matrix,into,name,shadow=true)=>{
      const by=new Map();
      source.traverse(o=>{
        if (!o.isMesh || !filter(o)) return;
        const m=tune(Array.isArray(o.material)?o.material[0]:o.material);
        if (!by.has(m)) by.set(m,[]);
        const g=bakedGeometry(o,new THREE.Matrix4().multiplyMatrices(matrix,o.matrixWorld));
        // The GLB bakes cavity shadows into TEXCOORD_1, separate from the
        // tiled normal maps on TEXCOORD_0. Neither UV set needs transforming.
        if (o.geometry.attributes.uv1) g.setAttribute('uv1',o.geometry.attributes.uv1);
        if (m.vertexColors) trimColours(g,o.name);
        by.get(m).push(g);
      });
      for (const [m,list] of by) {
        if (into===body && lamps.brake.includes(m)) {
          bindLenses(list[0],'tail');
          const g=new THREE.BufferGeometry();
          g.setAttribute('position',new THREE.Float32BufferAttribute(guides.p,3));
          g.setAttribute('normal',new THREE.Float32BufferAttribute(guides.n,3));
          g.setAttribute('uv',new THREE.Float32BufferAttribute(guides.u,2));
          g.setIndex(new THREE.Uint32BufferAttribute(guides.i,1));list.push(g);
        }
        const g=list.length>1?mergeGeometries(list):list[0];
        list.forEach(l=>{if (l!==g) l.dispose();});
        const mesh=new THREE.Mesh(g,m);
        mesh.name=`${name} ${m.name}`;
        mesh.castShadow=shadow && !/^Glass/.test(m.name);mesh.receiveShadow=true;
        if (/^Glass/.test(m.name)) mesh.renderOrder=5;
        owned.push(g);
        if (into===body && lamps.head.includes(m)) bindLenses(g,'head');
        into.add(mesh);
      }
    };
    const steering=find(/^InteriorSteeringCylinder/),steerSet=new Set();
    steering?.traverse(o=>steerSet.add(o));
    body.remove(stand);
    const guides=new Shell(),inserts=fascia(guides);
    worn(inserts.material,false);owned.push(inserts.geometry,inserts.material);body.add(inserts);
    // The driver's door, on its own hinge.
    const doorNode=['BodyDoorLColor1','BodyDoorRColor1'].map(n=>source.getObjectByName(n)).filter(Boolean).sort((a,b)=>b.getWorldPosition(new THREE.Vector3()).applyMatrix4(base).x-a.getWorldPosition(new THREE.Vector3()).applyMatrix4(base).x)[0],doorSet=new Set();
    doorNode?.traverse(o=>doorSet.add(o));
    gather(o=>!wheelSet.has(o) && !steerSet.has(o) && !doorSet.has(o),base,body,'body');
    if (doorNode) {
      const p=doorNode.getWorldPosition(new THREE.Vector3()).applyMatrix4(base);
      door=new THREE.Group();door.position.copy(p);
      gather(o=>doorSet.has(o),new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z).multiply(base),door,'door');
      body.add(door);
    }
    if (steering) {
      const p=centre(steering).applyMatrix4(base),holder=new THREE.Group();
      holder.position.copy(p);eye.set(p.x,p.y+.235,p.z-.4);
      // Keep the driver's hand targets on the authored wheel. Move the
      // viewpoint independently, just under the sloping glass.
      cockpit.set(p.x,p.y+.303,p.z-.525);
      // The source includes the stalk in the bounds. Its rim sits 90 mm
      // closer to the driver, canted 19 degrees above the steering axis.
      p.z-=.09;holder.position.copy(p);
      gather(o=>steerSet.has(o),new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z).multiply(base),holder,'steering',false);
      const grips=new Shell();
      addGrips(grips,.149);
      gloves=colouredMesh(grips,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68}));
      gloves.name='Driving gloves';gloves.rotation.x=.33;holder.add(gloves);
      owned.push(gloves.geometry,gloves.material);
      body.add(holder);
      steeringWheel=holder;wheelAxis=new THREE.Vector3(0,0,1).applyQuaternion(gloves.quaternion);
    }
    nodes.forEach((node,i)=>{
      const p=c[i].clone().applyMatrix4(base);
      // The model's front wheels are posed at 30 degrees of lock. Turn each axle back across the car,
      // about its own hub, so spinning about x and steering about y are both true.
      const axle=new THREE.Vector3().setFromMatrixColumn(node.matrixWorld,0).transformDirection(base),side=axle.x<0?-1:1;
      const straight=new THREE.Matrix4().makeRotationY(Math.atan2(axle.z*side,axle.x*side)).multiply(new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z)).multiply(base);
      const mine=o=>{for (let q=o;q;q=q.parent) if (q===node) return true;return false;},pad=o=>/BrakePad/i.test(o.name);
      gather(o=>mine(o) && !pad(o),straight,wheels[i].spin,'wheel');
      gather(o=>mine(o) && pad(o),straight,wheels[i].pivot,'caliper'); // the caliper does not turn with the wheel
      // Axle spacing sets the overall GLB scale. Measure the straightened
      // tread separately: its authored radius is about 8 mm too large.
      const tread=wheels[i].spin.getObjectByName('wheel Tiretread')?.geometry.attributes.position;
      if (tread) {
        let r=0;
        for (let k=0;k<tread.count;k++) r=Math.max(r,Math.hypot(tread.getY(k),tread.getZ(k)));
        if (r>0) wheels[i].pivot.scale.set(1,CAR.radius/r,CAR.radius/r);
      }
      wheels[i].x=p.x;
      const disc=new THREE.Mesh(new THREE.CircleGeometry(.272,28),new THREE.MeshStandardMaterial({map:BLUR(),transparent:true,opacity:0,roughness:.5,metalness:.3,depthWrite:false}));
      disc.rotation.y=p.x>0?Math.PI/2:-Math.PI/2;disc.position.x=Math.sign(p.x)*.139;disc.visible=false;disc.renderOrder=4;
      wheels[i].pivot.add(disc);discs.push(disc);owned.push(disc.geometry,disc.material);
    });
    showCabin();ready=true;
    return true;
  });
  const Q=new THREE.Quaternion(),N=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),QY=new THREE.Quaternion();

  return {
    group,body,loading,contact,eye,cockpit,lenses,hood:{x:0,y:.495,z:1.07},
    get ready() {return ready;},
    setInside(v) {if (inside!==v) {inside=v;showCabin();}},
    setHands(v) {hands=v;showCabin();},
    hideStandIn() {},
    /** Copy the physics pose. ground: {y,nx,ny,nz} under the car. */
    update(car,dt,{occupied=false,lights=false,ground=null,steer=0,wear=null,doorAngle=0,night=0,lost=0}={}) {
      const s=car.state;
      if (inside) display?.read(s);
      const wet=Math.max(env.uWet.value,env.uRain.value*.7);
      for (const m of tyres) m.roughness=.79-.37*wet;
      if (glass) glass.roughness=.07+.09*env.uRain.value;
      group.position.set(s.x,s.y,s.z);
      group.quaternion.set(s.qx,s.qy,s.qz,s.qw);
      s.wheels.forEach((w,i)=>{
        const spec=CAR.wheels[i],{pivot,spin}=wheels[i];
        pivot.position.set(wheels[i].x ?? spec.x,car.attach-w.len,spec.z);
        pivot.rotation.y=w.steer;
        spin.rotation.x=w.angle;
        pivot.visible=!(lost>>i&1);
        const d=discs[i];
        if (d) {const k=smoothstep(14,40,Math.abs(w.spin));d.visible=k>.01;d.material.opacity=k*.92;}
      });
      const intact=1-burnOf(wear?.[3] ?? 0);
      if (wear) {uWear.value.fromArray(wear);for (const m of coated) m.clearcoat=intact;}
      if (door) door.rotation.y=-doorAngle;
      if (steeringWheel) steeringWheel.quaternion.setFromAxisAngle(wheelAxis,inside?handTurn(steer):-steer*3.2);
      const reversing=s.gear===-1 && s.throttle>.05;
      levels.brake=damp(levels.brake,s.brake>.08 || s.handbrake?1:0,20,dt);
      levels.head=damp(levels.head,lights?1:0,5,dt);
      levels.reverse=damp(levels.reverse,reversing?1:0,12,dt);
      highStop.value=levels.brake;
      // By day the brake lamps have the sun to beat, and the lamps ahead burn low whenever someone drives.
      levels.day=damp(levels.day,occupied?1:0,5,dt);
      for (const m of lamps.brake) m.emissiveIntensity=(levels.brake*(.89+2.5*(1-night))+levels.head*(.19+.3*(1-night))+.02)*(1-.28*night)*intact;
      for (const m of lamps.head) m.emissiveIntensity=(levels.head*4.5+1.5*levels.day*(1-levels.head)+.05)*(1+night)*intact;
      for (const m of lamps.reverse) m.emissiveIntensity=levels.reverse*2.4;
      if (ground) {
        const lift=Math.max(0,s.y-CAR.cg-ground.y);
        contact.visible=true;
        contact.position.set(s.x,ground.y+.02,s.z);
        N.set(ground.nx,ground.ny,ground.nz);
        Q.setFromUnitVectors(UP,N);
        contact.quaternion.copy(Q).multiply(QY.setFromAxisAngle(UP,car.heading()));
        contact.material.opacity=.95*(1-smoothstep(.08,1.4,lift));
      } else contact.visible=false;
    },
    setVisible(v) {group.visible=v;contact.visible=v;},
    dispose() {scene.remove(group,contact);owned.forEach(o=>o.dispose());tex.dispose();contact.geometry.dispose();contact.material.dispose();stand.geometry.dispose();stand.material.dispose();},
  };
}
