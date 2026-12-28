// Lamps after dark: the glow of each lens, a faint shaft in the air before a floodlight, and the list of lights the field
// draws (light-field.js). Two instanced draws for the whole neighbourhood, nothing at all by day. A felled lamp (zero scale)
// goes out. A lens glows toward where it faces and not through the housing behind it; a light falls where it is aimed.
import * as THREE from 'three';
import {STRIDE} from '../core/packets.js';
import {hashPoint} from '../core/rng.js';
import {fixedOf} from '../core/fixed.js';
import {frame,inside,orientedBox} from '../gen/buildings/poly.js';
import {env} from './environment.js';
import {createBounceField} from './bounce-field.js';
import {carried,createLightField,FIELD} from './light-field.js';
import {LAMP_HOURS,lampTurn} from './lamp-hours.js';
import {createShelter} from './season-shelter.js';
import {ADD_LIGHT} from './add-light.js';

const REACH=900,NEAR=FIELD/2+24,WARM=[1,.74,.45],WHITE=[.9,.95,1],SOFT=[1,.8,.56],FIELD_WHITE=[.95,.97,1],ROAD=[1,.85,.65];
// A flat lens under a head is seen from far down the street at a low angle: its cone is wide (a short aim).
const DOWN=[0,-.35,0],tilted=a=>[0,-Math.sin(a),Math.cos(a)];
const row=(xs,y,z,aim)=>xs.map(x=>[x,y,z,...aim]);
// kind -> lenses [x,y,z, aim x,y,z] in the lamp's frame (aim 0,0,0: glows all round), height of the lens, pool: reach,
// strength, colour, and for an aimed lamp how far ahead its pool lies (the fixture's own tilt from its height).
const KINDS={
  'lamp.street':{lens:[[0,8.71,2.2,...DOWN]],high:8.7,r:24,k:1.5,c:ROAD,throw:2.6,road:true},
  'lamp.highway':{lens:[[0,11.9,3,...DOWN]],high:11.8,r:32,k:1.5,c:WHITE,throw:3.4,road:true},
  'lamp.residential':{lens:[[0,5.15,0,0,0,0]],high:5.1,r:15,k:1.1,c:SOFT},
  'lamp.walk':{lens:[[0,4.13,0,0,-.5,0]],high:4.1,r:14,k:1.1,c:WHITE},'lamp.acorn':{lens:[[0,3.65,0,0,0,0]],high:3.6,r:12,k:1,c:SOFT},
  'pole.arm':{lens:[[0,7.6,2.02,...DOWN]],high:7.6,r:20,k:1.3,c:ROAD,throw:2.2,road:true},
  'lamp.lot':{lens:row([-.78,.78],7.79,0,DOWN),high:7.8,r:23,k:1.5,c:WHITE},
  'lamp.flood':{lens:row([-1.21,-.61,0,.61,1.21],15.8,.2,tilted(.41)),high:15.6,r:46,k:1.5,c:FIELD_WHITE,throw:15.8/Math.tan(.41),shaft:1},
  'sport.lightPole':{lens:[...row([-1.4,-.47,.47,1.4],17.2,.37,tilted(.42)),...row([-1.4,-.47,.47,1.4],18,.37,tilted(.42))],high:17.6,r:48,k:1.7,c:FIELD_WHITE,throw:17.6/Math.tan(.42),shaft:1},
  'sport.courtLight':{lens:[[0,7.05,1.25,...DOWN]],high:7,r:17,k:1.6,c:FIELD_WHITE},
  'range.flood':{lens:row([-.55,.55],19.98,1,tilted(.52)),high:20,r:58,k:1.7,c:FIELD_WHITE,throw:20/Math.tan(.52),shaft:1},
};
export const LAMP_KINDS=Object.keys(KINDS);

// Three caps an instanced draw at the first bound attribute's capacity.
// Reuse storage on a drive and release its cached limit only on growth,
// so entering a large lot from an unlit road cannot truncate the row.
function updateLenses(geometry,place,aim,tone) {
  const count=place.length/4;
  geometry.instanceCount=count;
  const old=geometry.attributes.place;
  if (!old || count>old.count) {
    if (old) geometry.dispose();
    const capacity=Math.max(16,Math.ceil(count*1.5));
    const bind=(name,n)=>geometry.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(THREE.DynamicDrawUsage));
    bind('place',4);bind('aim',tone?3:4);
    if (tone) bind('tone',3);
  }
  if (!count) return;
  for (const [key,values] of [['place',place],['aim',aim],['tone',tone]]) {
    if (!values) continue;
    const attr=geometry.attributes[key];
    attr.array.set(values);attr.clearUpdateRanges();attr.addUpdateRange(0,values.length);
    attr.needsUpdate=true;
  }
}

// Read the finished public glazing, including the exact suite identifier,
// sill and exterior normal. Shop windows are owned by a single building
// packet. Split wide glass into short lengths so light follows the wall.
export function displayLights(tile) {
  const list=[];
  for (const p of tile.packets ?? []) {
    if (p.material!=='bldgOpening') continue;
    const opening=p.extra.aOpen.array,frame=p.extra.aCase.array;
    let part=0;
    for (let i=0;i+5<p.index.length;i+=6) {
      const k=p.index[i],tag=opening[4*k+2],style=Math.floor(tag/256)%32;
      if (style!==10 && style!==18 || p.index[i]===p.index[i+1]) continue;
      const w=opening[4*k],h=opening[4*k+1];
      if (w<.85 || h<1.35) continue;
      const j=k*3,ux=p.normal[j]/32767,uz=p.normal[j+2]/32767;
      if (ux*ux+uz*uz<.95) continue;
      const unit=frame[2*k+1],suite=unit<0?-1-unit:tag%256;
      while (p.parts?.[part] && p.parts[part].start+p.parts[part].count<=i) part++;
      const owner=p.parts?.[part]?.start<=i?p.parts[part].id:null;
      const y=p.position[j+1]-p.uv[2*k+1]+Math.min(1.7,h*.6);
      const count=Math.min(12,Math.ceil(w/4.6)),span=w/count;
      for (let a=0;a<count;a++) {
        const s=(a+.5)*span-p.uv[k*2],x=p.position[j]+uz*s+ux*.12,z=p.position[j+2]-ux*s+uz*.12;
        list.push({x,y,z,ux,uz,high:2.25,r:10,throw:2.1,k:.88*Math.min(1,span/3.4),
          rgb:style===18?SOFT:[1,.65,.34],suite,lobby:style===18,wall:true,owner});
      }
    }
  }
  return list;
}

/** sky: given on the high tier alone, whose shade is lit by the street about it (bounce-field.js). */
export function createLamps({scene,instancer,world,renderer,sky=null}) {
  const field=createLightField({renderer,scene,world}),bounce=sky?field.bounce(createBounceField):null;
  field.shelter=createShelter(world);
  const geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  // Filter the luminous core in screen pixels. The physical housing and the
  // softer halo can still grow as the camera gets closer.
  const pixel={value:2/720};
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...ADD_LIGHT,toneMapped:false,fog:false,uniforms:{uNight:env.uNight,pixel,uVeil:env.uVeil},
    vertexShader:LAMP_HOURS+`attribute vec4 place;attribute vec3 tone;attribute vec3 aim;uniform float uNight,pixel;uniform vec2 uVeil;varying vec2 vUv;varying vec3 vTone,vHalo;varying float vCore,vBig;
      void main(){
        vUv=uv*2.-1.;
        vec3 eye=cameraPosition-place.xyz;
        float far=length(eye),cone=length(aim),aimed=step(.1,cone);
        float facing=dot(eye/max(far,.01),aim/max(cone,1e-3));
        // A driver sees a thin bright edge under a flat road or lot head,
        // even at grazing angles. Floodlight banks keep their narrower cone.
        float seen=aimed<.5?1.:cone<.5?smoothstep(0.,.028,facing)*(.68+.32*smoothstep(.035,.27,facing)):
          smoothstep(.02,.35,facing)*(.3+.7*smoothstep(.35,.85,facing));
        vHalo=tone*lampOn(fract(place.w),uNight)*(1.-smoothstep(${(REACH*.7).toFixed(1)},${REACH.toFixed(1)},far))*mix(.8,1.,smoothstep(20.,120.,far))*exp(-far*.0011);
        // Air with water in it shines about a lamp, most below the head, and hides the lens itself with distance.
        vTone=vHalo*seen*exp(-far*uVeil.y);vHalo*=uVeil.x*exp(-far*uVeil.y*.75)*smoothstep(1.5,9.,far);
        if (seen<=0.&&uVeil.x<=0.) {gl_Position=vec4(2.,2.,2.,1.);return;}
        // Drawn just before the lens, not through its housing.
        vec4 m=viewMatrix*vec4(place.xyz,1.);m.xyz*=1.-min(aimed>.5?.06:.4,(aimed>.5?.08:.35)/max(far,.5));
        float px=max(.0001,-m.z*pixel/projectionMatrix[1][1]);
        float s=max(.34+floor(place.w)*.012+far*.0032,2.6*px);
        vCore=clamp(.14+.0016*far,1.65*px,5.5*px)/s;
        vBig=uVeil.x>0.?1.+(3.6+4.6*uVeil.x+far*.018)*(.4+.6*uVeil.x)/s:1.;if(aimed<.5) vUv.y=-abs(vUv.y);
        m.xy+=position.xy*2.*s*vBig;gl_Position=projectionMatrix*m;
      }`,
    fragmentShader:`varying vec2 vUv;varying vec3 vTone,vHalo;varying float vCore,vBig;void main(){float w=length(vUv),d=w*vBig;if (w>1.) discard;float k=max(0.,1.-d);vec3 c=vTone*k*k*(k*.42+(1.-smoothstep(0.,vCore,d))*1.5);if(vBig>1.) c+=vHalo*(1.-w)*(1.-w)*(.075/(w+.06))*mix(1.25,.45,smoothstep(-.6,.35,vUv.y/(w+.05)));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`});
  const glow=new THREE.Mesh(geometry,material);
  Object.assign(glow,{frustumCulled:false,matrixAutoUpdate:false,renderOrder:5,visible:false,name:'lamp glow'});
  scene.add(glow);
  // The air before a floodlight: a faint cone, brightest at the lens, gone by the ground; seen best along its edge.
  const cone=new THREE.InstancedBufferGeometry().copy(new THREE.CylinderGeometry(1,1,1,14,1,true).translate(0,-.5,0));
  const shaftMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,...ADD_LIGHT,toneMapped:false,fog:false,side:THREE.DoubleSide,uniforms:{uNight:env.uNight,uVeil:env.uVeil},
    vertexShader:`attribute vec4 place;attribute vec4 aim;uniform float uNight;uniform vec2 uVeil;varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
      void main(){
        vec3 d=normalize(aim.xyz),side=normalize(cross(d,abs(d.y)>.99?vec3(1.,0.,0.):vec3(0.,1.,0.))),up=cross(side,d);
        float len=aim.w,r=place.w;
        vAlong=-position.y;
        vec3 p=place.xyz+d*(-position.y*len)+(side*position.x+up*position.z)*r*(.1+.9*vAlong);
        vN=normalize(side*position.x+up*position.z);vAt=p;
        vK=uNight*(1.+4.*uVeil.x)*exp(-distance(cameraPosition,p)*uVeil.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float vAlong;varying vec3 vN;varying vec3 vAt;varying float vK;
      void main(){
        vec3 v=normalize(cameraPosition-vAt);
        // At a triangle's edge what is handed over can lie a hair outside its range: pow of less than nothing is no number, and bloom makes a black block of it.
        float edge=pow(max(0.,1.-abs(dot(v,vN))),1.4),d=distance(cameraPosition,vAt);
        float a=vK*.016*edge*pow(max(0.,1.-vAlong),1.6)*smoothstep(0.,.08,vAlong)*smoothstep(4.,14.,d)*(1.-smoothstep(380.,620.,d));
        gl_FragColor=vec4(vec3(.95,.97,1.)*a,1.);
        #include <colorspace_fragment>
      }`});
  const shafts=new THREE.Mesh(cone,shaftMaterial);
  Object.assign(shafts,{frustumCulled:false,matrixAutoUpdate:false,renderOrder:4,visible:false,name:'lamp shafts'});
  scene.add(shafts);
  // What falls out of doors: shop fronts on their walk, a lamp by some house doors. Read once a tile.
  const doors=new WeakMap(),soffits=new WeakMap();
  // Lay out pools in the canopy's axes. An axis-aligned bounding box
  // used to light empty corners and nearly double the count on a
  // diagonal forecourt. Cache the fit with the existing tile metadata.
  function lightsOf(c) {
    let list=soffits.get(c);
    if (list) return list;
    soffits.set(c,list=[]);
    const {cx,cz,angle,w,d}=orientedBox(c.outer),f=frame(cx,cz,angle);
    const nx=Math.max(1,Math.round(w/9)),nz=Math.max(1,Math.round(d/9));
    for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
      const [x,z]=f.world(w*((i+.5)/nx-.5),d*((j+.5)/nz-.5));
      if (inside(x,z,c.outer)) list.push({x,y:c.y,z,r:13,high:4.6,rgb:WHITE,k:1.5});
    }
    return list;
  }
  function doorsOf(tile) {
    let list=doors.get(tile);
    if (list) return list;
    doors.set(tile,list=displayLights(tile));
    const [west,north,east,south]=tile.bounds;
    for (const f of tile.meta.buildings?.frontage ?? []) {
      const shop=/strip|retail|mainstreet|pad|bigbox|fuel|hotel|mall|restaurant/.test(f.kind),lobby=/apartment|office|tower|midrise|highrise|civic|school|church|medical/.test(f.kind);
      const rgb=/office|medical|fuel|bigbox/.test(f.kind)?WHITE:shop || lobby?SOFT:WARM;
      for (const d of f.doors ?? (f.door?[f.door]:[])) {
        // Neighbours also list the frontage. Only the tile holding the threshold supplies its pool.
        if (!d || d.x<west || d.x>=east || d.z<north || d.z>=south) continue;
        if (!shop && !lobby && hashPoint(...fixedOf(d.x,d.z,world.origin),7)%5>2) continue;
        // Wall lamps throw their light out from the wall, not into the house.
        const x=d.x+d.dirX*(shop?2:1.2),z=d.z+d.dirZ*(shop?2:1.2),g=world.groundAt(x,z) ?? world.groundAt(d.x,d.z);
        if (g) {
          const high=(shop?3:lobby?2.8:2.4)+(d.lift ?? 0);
          list.push({x:d.x+d.dirX*.3,y:g.y+high,z:d.z+d.dirZ*.3,r:shop?10:6,high,rgb,k:shop?.76:lobby?.56:.42,turn:lampTurn(d.x,d.z),
            ux:d.dirX,uz:d.dirZ,throw:shop?2.2:lobby?1.8:1.3,wall:true,owner:'b:'+f.id});
        }
      }
    }
    return list;
  }
  let eye=null,clock=0,dirty=true,removed=0;
  world.onTile(()=>{dirty=true;});
  const turn=(c,s,[x,y,z])=>[c*x+s*z,y,-s*x+c*z];
  function rebuild(x,z) {
    const lens=[],tones=[],aims=[],still=[],cones=[],coneAims=[],near=(px,pz)=>Math.abs(px-x)<NEAR+40 && Math.abs(pz-z)<NEAR+40;
    for (const list of instancer.tiles.values()) for (const p of list) {
      const kind=KINDS[p.kind];
      if (!kind || p.box[0]>x+REACH || p.box[2]<x-REACH || p.box[1]>z+REACH || p.box[3]<z-REACH) continue;
      for (let k=0;k<p.count;k++) {
        const o=k*STRIDE,px=p.data[o],py=p.data[o+1],pz=p.data[o+2],scale=p.data[o+5];
        if (!scale) continue;
        const c=Math.cos(p.data[o+3]),s=Math.sin(p.data[o+3]);
        // The whole part of a lens's last figure is its size, the rest its turn.
        let mx=0,mz=0,my=0;
        const turned=lampTurn(px,pz);
        const n=kind.lens.length;
        for (const [ax,ay,az,...dir] of kind.lens) {
          const [lx,,lz]=turn(c,s,[ax,0,az]),aim=turn(c,s,dir);
          lens.push(px+lx,py+ay*scale,pz+lz,Math.floor(kind.r*.5)+.99*turned);tones.push(...kind.c);aims.push(...aim);
          mx+=(px+lx)/n;mz+=(pz+lz)/n;my+=(py+ay*scale)/n;
        }
        const [ux,,uz]=turn(c,s,[0,0,1]);
        // A floodlight may know how far off the middle of its field is (the packet's last figure): its heads are aimed across it.
        const reach=kind.shaft && p.data[o+11]>0?p.data[o+11]:kind.throw*scale,wide=kind.shaft?Math.max(1,reach/(kind.throw*scale)):1;
        if (near(mx,mz)) still.push({x:mx,y:my,z:mz,r:kind.r*wide,high:kind.high*scale,rgb:kind.c,k:kind.k*Math.min(1.25,wide),turn:turned,...(kind.throw?{ux,uz,throw:reach,road:kind.road}:{})});
        if (kind.shaft) {
          const aim=turn(c,s,kind.lens[0].slice(3)),len=Math.hypot(kind.high*scale,kind.throw*scale)*.92;
          cones.push(mx,my,mz,len*.28);coneAims.push(...aim,len);
        }
      }
    }
    // Lit canopies: one light per stretch of soffit. Neighbouring tiles list the same canopy.
    const seen=new Set();
    for (const tile of world.tiles.values()) for (const c of tile.meta.buildings?.covers ?? []) {
      if (c.kind!=='fuel' || !c.outer?.length) continue;
      const id=c.id ?? c.outer[0].map(Math.round).join();
      if (seen.has(id)) continue;
      seen.add(id);
      for (const light of lightsOf(c)) if (near(light.x,light.z)) still.push(light);
    }
    for (const tile of world.tiles.values()) {
      const [w,n,e,s]=tile.bounds;
      if (w<x+NEAR && e>x-NEAR && n<z+NEAR && s>z-NEAR) {
        for (const light of doorsOf(tile)) if (!world.destroyed?.has(light.owner)) still.push(light);
      }
    }
    updateLenses(geometry,lens,aims,tones);
    updateLenses(cone,cones,coneAims);
    field.still(still);
  }
  return {
    update(camera,dt) {
      const on=env.uNight.value>.02;
      if (on) pixel.value=2/(renderer.domElement?.height || 720);
      clock+=dt;
      const {x,z}=camera.position;
      if (removed!==world.destroyed?.size) {removed=world.destroyed?.size;dirty=true;}
      if (on && (!eye || clock>2.5 && dirty || Math.hypot(x-eye[0],z-eye[1])>24)) {eye=[x,z];clock=0;dirty=false;rebuild(x,z);}
      glow.visible=on && geometry.instanceCount>0;
      shafts.visible=on && cone.instanceCount>0;
      field.update(camera.position);
      if (bounce) {
        bounce.update(camera.position,{light:sky.light,skylight:sky.skylight,leaf:env.uLeaf.value,rest:env.uRest.value,dormant:env.uDormant.value,snow:env.uSnow.value});
        if (bounce.ready) carried[9].setRGB(...sky.below.map(v=>v*sky.ambient));
      }
    },
    /** Something was knocked down. */
    refresh() {dirty=true;},
  };
}
