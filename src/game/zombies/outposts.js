import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {SITES,linked,unlocked} from './operation.js';

const dark=0x20282b,black=0x10191c,steel=0x889293,paint=0xe2dfcb,amber=0xf59429,red=0xbf3926;
const sides=[-1,1],pi=Math.PI;

// Bake the fixed pieces of each assembly into a single shaded draw.
function assembly(parent) {
  const parts=[];
  function add(shape,color,x,y,z,rx=0,ry=0,rz=0) {
    const g=shape.index?shape.toNonIndexed():shape;
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const rgb=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) rgb.toArray(colors,i);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(g);
  }
  function box(color,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0) {
    add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz);
  }
  function tube(color,x,y,z,r,h,rx=0,rz=0,end=r) {
    add(new T.CylinderGeometry(end,r,h,12),color,x,y,z,rx,0,rz);
  }
  function finish() {
    const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.23}));
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  return {box,tube,add,finish};
}

function relay(parent) {
  const {box,tube,add,finish}=assembly(parent);
  box(black,0,.1,0,1.26,.28,.91,.055);
  box(0x525b50,0,.81,0,1.08,1.25,.77,.055);
  box(dark,0,1.46,0,1.21,.095,.84,.025);
  for(const s of sides) {
    for(const t of sides) box(steel,.52*s,.83,.38*t,.049,1.2,.056);
    box(dark,0,.93,.392*s,.87,.74,.044,.02);
    box(0x457279,0,1.06,.423*s,.66,.31,.025);
    for(let i=0;i<7;i++) box(i===0?amber:steel,i*.1-.3,.696,.425*s,.052,.055,.026);
    for(let i=0;i<5;i++) box(black,.55*s,.45+i*.065,0,.04,.036,.48);
    tube(steel,.31*s,1.99,0,.036,1.18,0,s*.54);
    box(amber,.42*s,1.47,0,.12,.15,.86);
  }
  tube(steel,0,3.76,0,.087,4.7,0,0,.045);
  for(let i=0;i<6;i++) tube(i%2?red:dark,0,1.63+i*.79,0,.098,.15);
  for(const y of [4.8,5.66]) {
    box(steel,0,y,0,1.52,.065,.065);
    for(const s of sides) box(paint,s*.68,y,0,.16,.6,.14,.038);
  }
  add(new T.SphereGeometry(.62,24,12).scale(1,1,.29),paint,0,3.55,-.21,.43);
  tube(dark,0,3.7,-.57,.032,.78,-1.15);
  tube(amber,0,3.87,-.93,.085,.19,-1.15);
  finish();
}

function depot(parent) {
  const {box,tube,finish}=assembly(parent);
  for (const s of sides) box(black,s*.54,.035,0,.18,.18,1.23);
  for(let i=0;i<3;i++) {
    const y=.315+i*.424,w=1.75-i*.31,d=1.12-i*.17;
    box(i===2?0x706650:0x434e40,0,y,0,w,.405,d,.05);
    box(0x737b62,0,y+.13,0,w+.025,.095,d+.025,.018);
    for(const s of sides) {
      box(dark,w*s*.337,y,0,.102,.43,d+.048,.015);
      box(black,w*s*.5,y,0,.024,.14,.32,.01);
      box(steel,(w*.5+.02)*s,y+.036,0,.027,.034,.26);
      for(const t of sides) {
        box(amber,w*s*.337,y+.06,(d*.5+.03)*t,.09,.14,.031,.01);
        box(steel,w*s*.337,y+.058,(d*.5+.05)*t,.045,.049,.012);
      }
      if(i===2) for(const a of [true,false])
        box(paint,0,y,(d*.5+.02)*s,a?.23:.07,a?.07:.23,.018);
    }
  }
  for (const s of sides) {
    tube(dark,.82*s,.95,0,.035,1.84);
    box(black,.82*s,1.93,0,.32,.24,.135,.03);
    box(paint,.82*s,1.93,0,.264,.18,.15);
  }
  finish();
}

function airlift(parent) {
  const {box,tube,add,finish}=assembly(parent);
  const glass=0x294653;
  // Rounded pressure cabin, glazed nose and raised engine cowlings.
  box(paint,0,0,0,2.4,2.22,4.25,.66);
  add(new T.SphereGeometry(1,32,20).scale(1.19,1.02,1.65),red,0,-.08,1.42);
  add(new T.SphereGeometry(1,32,20).scale(1.14,.89,1.58),glass,0,.21,1.48);
  box(dark,0,.51,2.78,.083,1.44,.1,.035,-.58);
  box(red,0,-.88,.12,2.14,.55,4.32,.26);
  // Underfloor access panels, fasteners, intake grilles and landing lights.
  // The underside is the part of the craft most visible from the pickup.
  box(dark,0,-1.147,-.34,1.48,.06,2.98,.028);
  for(const side of sides) {
    for(const z of [-1.22,-.26,.7]) {
      box(0x75302a,.38*side,-1.184,z,.716,.038,.917,.018);
      for(const x of [.09,.665]) for(const t of sides) {
        tube(steel,side*x,-1.208,z+t*.391,.022,.015);
      }
    }
    box(black,side*.389,-1.212,-1.2,.43,.033,.58);
    for(let j=0;j<7;j++) box(steel,side*.389,-1.235,-1.44+j*.08,.401,.022,.034,0,.33);
    box(paint,side*.853,-1.115,.18,.11,.051,3.13,.021);
    tube(dark,side*.63,-1.154,1.53,.162,.162);
    tube(paint,side*.63,-1.24,1.53,.123,.024);
    for(const z of [-1.13,1.16]) {
      tube(steel,side*1.287,-1.7,z,.109,.22,pi/2);
      tube(black,side*.82,-1.085,z,.108,.42,0,side*.49);
    }
  }
  tube(dark,0,-1.195,1.88,.31,.31);
  add(new T.SphereGeometry(.258,20,12),steel,0,-1.32,1.88);
  tube(black,0,-1.517,1.9,.205,.117);
  tube(paint,0,-1.587,1.9,.165,.033);
  box(paint,0,-1.216,.217,.92,.015,.263);
  box(paint,0,-1.216,.217,.266,.015,.91);
  // Hoist mounted above the starboard sliding door.
  box(dark,1.374,.887,-.46,.729,.115,.24,.025);
  box(amber,1.658,.937,-.46,.32,.342,.59,.063);
  tube(black,1.66,.742,-.46,.122,.172);
  for(let i=0;i<4;i++) box(black,1.82,.933,-.617+i*.11,.02,.27,.049,0,.27);
  tube(red,0,.44,-4.27,.21,5.65,pi/2-.15,0,.83);
  box(red,0,1.36,-6.86,.19,2.25,.94,.08,-.39);
  box(paint,0,1.05,-5.85,3.4,.11,.66,.054);
  for (const s of sides) {
    box(dark,.53*s,1.07,-.58,.87,.67,2.52,.31);
    tube(steel,.53*s,1.12,-1.95,.24,.68,pi/2);
    tube(black,.53*s,1.12,-2.29,.187,.03,pi/2);
    box(red,1.2*s,-.35,0,.032,.28,3.25);
    for (const z of [-1.04,.03,1.1]) {
      box(black,1.18*s,.33,z,.092,.81,.96,.044);
      box(glass,1.224*s,.33,z,.03,.71,.86,.012);
      box(steel,1.225*s,-.17,z-.31,.065,.048,.2);
    }
    for (const z of [-1.13,1.16]) tube(dark,s*1.01,-1.21,z,.068,1.18,0,s*.49);
    tube(black,s*1.29,-1.7,0,.084,4.35,pi/2);
    tube(black,s*1.29,-1.55,2.41,.084,.62,1.02);
    for (const v of [true,false]) box(paint,s*1.226,-.39,-1.02,.028,v?.49:.15,v?.15:.49);
  }
  for (let j=0;j<3;j++) tube(paint,0,.68+j*.051,-5.74-j*.34,.367-j*.035,.15,pi/2-.15);
  tube(steel,0,1.62,0,.135,1.04);
  tube(dark,0,1.97,0,.39,.2);
  const hull=finish();
  hull.material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHull;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvHull=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHull;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float streak=sin(55.*vHull.x+sin(4.*vHull.z))*sin(9.*vHull.y+4.*vHull.z);
        float weather=.087*streak+.043*sin(dot(vHull,vec3(97.,221.,39.)));
        diffuseColor.rgb*=.9+weather;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(vHull.y < -1.2 && vHull.z > 1.32 && diffuseColor.r>.52)
          totalEmissiveRadiance+=vec3(2.9,3.1,3.4);`);
  };
  const main=assembly(parent),tail=assembly(parent);
  for(const s of sides) {
    main.box(dark,s*3.11,0,0,5.82,.052,.29);
    main.box(dark,0,0,s*3.11,.29,.052,5.82);
    main.box(amber,s*5.93,0,0,.18,.06,.3);
    main.box(amber,0,0,s*5.93,.3,.06,.18);
  }
  tail.box(black,0,0,0,.08,2.14,.16);
  tail.box(black,0,0,0,.08,.16,2.14);
  const rotor=main.finish(),fan=tail.finish();
  rotor.position.y=2.12;fan.position.set(.18,1.37,-6.95);
  const blur=new T.Mesh(new T.RingGeometry(.53,6.04,96).rotateX(-pi/2),
    new T.MeshBasicMaterial({color:0x22232b,side:T.DoubleSide,transparent:true,opacity:.12,depthWrite:false}));
  blur.position.y=2.12;parent.add(blur);
  return {rotor,fan};
}

// The hook is suspended in world gravity. Attach the upper end to the cabin
// after roll and pitch, then pay out to a fixed height over the street.
function rescueHoist(group) {
  const pivot=new T.Group();
  pivot.name='Rescue hoist';
  group.add(pivot);
  const line=new T.Mesh(new T.CylinderGeometry(.016,.016,1,8).translate(0,-.5,0),
    new T.MeshStandardMaterial({color:0x434341,roughness:.46,metalness:.35}));
  pivot.add(line);
  const rig=assembly(pivot);
  rig.tube(black,0,-.076,0,.061,.16);
  rig.tube(amber,0,-.08,0,.064,.07);
  rig.add(new T.TorusGeometry(.074,.017,8,20),steel,0,-.211,0);
  for(const side of sides) {
    rig.box(amber,side*.136,-.533,0,.053,.619,.046,.008,0,0,side*.41);
    rig.box(black,side*.231,-.75,0,.068,.088,.061,.008,0,0,side*.41);
  }
  rig.box(amber,0,-.815,0,.53,.079,.131,.027);
  rig.box(black,0,-.821,0,.246,.086,.134,.019);
  const harness=rig.finish();
  harness.name='Rescue sling';
  return (craft,t,clock)=>{
    const amount=T.MathUtils.smoothstep(1-t,.72,.984);
    pivot.visible=amount>0;
    if(!pivot.visible) return;
    pivot.position.set(1.66,.676,-.46).applyQuaternion(craft.quaternion).add(craft.position);
    pivot.rotation.set(.04*Math.cos(clock*1.47),clock*.57,.062*Math.sin(clock*1.47));
    line.scale.y=Math.max(.015,(pivot.position.y-1.39)*amount);
    harness.position.y=-line.scale.y;
  };
}

function downwash(group,texture) {
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  g.instanceCount=48;
  g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:48},(_,i)=>i/48),1));
  const clock={value:0},force={value:0};
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,force,mask:{value:texture}},
    vertexShader:`
      uniform float clock,force;
      attribute float seed;
      varying vec2 tex;
      varying float alpha;
      void main() {
        float t=fract(seed*17.+clock*.72),a=seed*453.+clock*.28;
        float r=1.3+t*7.4;
        vec3 p=vec3(sin(a)*r,.21+t*(.49+.3*sin(7.*a)),cos(a)*r);
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=position.xy*vec2(4.6,1.76)*(.42+t);
        tex=uv;alpha=force*sin(t*3.14159)*.29;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 tex;
      varying float alpha;
      uniform sampler2D mask;
      void main(){
        gl_FragColor=vec4(.48,.372,.288,alpha*texture2D(mask,tex).a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const gust=new T.Mesh(g,m);
  gust.frustumCulled=false;group.add(gust);
  return (time,wash)=>{gust.visible=wash>0;clock.value=time;force.value=wash;};
}
// Short segments follow the actual street profile, including ramps and curbs.
function perimeter(parent,world,site,radius,color) {
  const pos=[];
  function edge(j,r) {
    const a=j*pi/48,x=r*Math.cos(a),z=r*Math.sin(a);
    const g=world.groundAt(site.x+x,site.z+z,site.y+1.7);
    return [x,(g?.y ?? site.y)-site.y+.065,z];
  }
  for(let j=0;j<96;j++) {
    const a=edge(j,radius),b=edge(j+.83,radius),c=edge(j,radius-.11),d=edge(j+.83,radius-.11);
    if([a,b,c,d].some(v=>Math.abs(v[1])>2.5)) continue;
    pos.push(...a,...b,...c,...b,...c,...d);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const ring=new T.Mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.7,depthWrite:false}));
  parent.add(ring);
  return ring;
}

// Keep scattered pieces anchored to the sampled road, even on a cross slope.
function roadside(group,world,bay,index) {
  const {box,add,finish}=assembly(group);
  const u=Math.sin(bay.yaw),v=Math.cos(bay.yaw);
  let seed=15629+index*593;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function floor(x,z) {
    const g=world.groundAt(bay.x+x*v+z*u,bay.z-x*u+z*v,bay.y+1);
    return g && !g.provisional && g.surface!=='water' && Math.abs(g.y-bay.y)<.64?g.y-bay.y:null;
  }
  for(let i=0;i<46;i++) {
    const x=(i%2?-1:1)*(1.15+random()**2*2.25),z=random()*8-4;
    const y=floor(x,z);
    if(y===null) continue;
    const angle=random()*pi,scale=.4+random()*.6;
    if(i%5===0 && index!==2) {
      box(i%3?0xc1b49b:0x91745c,x,y+.019,z,.22*scale,.005,.31*scale,0,.04,angle,-.033);
    } else {
      add(new T.OctahedronGeometry(.068*scale).scale(1,.23,1.9),i%3?0x373533:0x697379,x,y+.015,z,0,angle);
    }
  }
  if(index<2) for(let i=0;i<4;i++) {
    const x=(index===1?-1:1)*(1.51+i*.18),z=2.55-i*1.74;
    const y=floor(x,z);
    if(y===null) continue;
    const tip=i===2?1.45:0;
    const place=(shape,c,h)=>add(shape,c,x+h*Math.sin(tip),y+h*Math.cos(tip)+(tip?.175:.01),z,0,0,-tip);
    place(new T.BoxGeometry(.36,.05,.36),black,.024);
    place(new T.CylinderGeometry(.037,.137,.52,16),0xd64c17,.307);
    for(const h of [.29,.44]) {
      const r=.153-.192*h;
      place(new T.CylinderGeometry(r-.005,r+.005,.056,16),0xe6dfce,h);
    }
  }
  if(index===1) {
    // An open emergency case beneath the ambulance's rear step.
    const y=floor(0,-4.42);
    if(y!==null) {
      box(0x883022,0,y+.105,-4.42,.61,.21,.4,.031);
      box(black,0,y+.218,-4.42,.55,.02,.34,.01);
      box(red,0,y+.392,-4.183,.61,.42,.07,.03,.19);
      for(const s of sides) {
        box(paint,s*.13,y+.263,-4.47,.188,.076,.126,.017,.05,s*.2);
        box(steel,s*.2,y+.167,-4.635,.049,.072,.022);
      }
    }
  }
  finish();
}

// Wind-carried soot above the stranded van. One draw with depth-tested,
// camera-facing billows. The low-frequency eddies move independently.
function soot(group,texture) {
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  geometry.instanceCount=30;
  geometry.setAttribute('start',new T.InstancedBufferAttribute(Float32Array.from({length:30},(_,i)=>i/30),1));
  const time={value:0},material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:time,mask:{value:texture}},
    vertexShader:`
      attribute float start;
      uniform float clock;
      varying vec2 tex;
      varying float opacity;
      void main() {
        float t=fract(start+clock*.121),a=start*131.+clock*.48;
        vec3 p=vec3(.28+sin(a)*(.09+t),1.04+10.*t,2.06+cos(a*.73)*(.13+t*.95));
        vec4 center=modelMatrix*vec4(p,1.);
        center.x+=5.3*t*t;center.z+=t*.73;
        vec4 view=viewMatrix*center;
        view.xy+=position.xy*(.72+5.7*t);
        tex=uv;opacity=.37*smoothstep(0.,.12,t)*(1.-t);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform sampler2D mask;
      varying vec2 tex;
      varying float opacity;
      void main() {
        vec2 p=tex-.5;
        float swirl=sin(19.*p.x+sin(p.y*17.))*sin(21.*p.y);
        gl_FragColor=vec4(.047,.039,.043,texture2D(mask,tex).a*opacity*(1.+swirl*.23));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const plumes=new T.Mesh(geometry,material);
  plumes.frustumCulled=false;group.add(plumes);
  return time;
}

export function createOutposts(scene,world,evacuation) {
  const root=new T.Group();
  let stations=[],texture,aircraft,rotors,smoke,sootTime,winch,dust,clock=0;
  function glow(parent,x,y,z,size,color) {
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,color,blending:T.AdditiveBlending,depthWrite:false}));
    sprite.position.set(x,y,z);sprite.scale.setScalar(size);parent.add(sprite);
    return sprite;
  }
  function build(sites) {
    scene.add(root);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [offset,alpha] of [[0,1],[.14,.74],[.45,.22],[1,0]]) gradient.addColorStop(offset,'rgba(255,255,255,'+alpha+')');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
    texture=new T.CanvasTexture(canvas);
    stations=sites.map((site,i)=>{
      const group=new T.Group(),kit=new T.Group();
      root.add(group);group.add(kit);
      group.position.copy(site);kit.rotation.y=site.yaw;
      const ring=perimeter(group,world,site,SITES[i].radius,i===2?0x7effcd:0xffc364);
      if(i===0) relay(kit);
      if(i===1) depot(kit);
      const lights=[];
      if (i===0) lights.push(glow(kit,0,6.2,0,1.65,amber));
      else if(i===1) for(const s of sides) lights.push(glow(kit,s*.82,1.93,0,1.47,amber));
      else {
        const flares=assembly(kit);
        for (const s of sides) for(const t of sides) {
          flares.tube(dark,s*1.3,.08,t*1.3,.077,.22);
          lights.push(glow(kit,s*1.3,.29,t*1.3,1.4,0x71ffbb));
        }
        flares.finish();
        smoke=Array.from({length:14},()=>{
          const puff=glow(kit,0,0,0,1,0x37ef9b);
          puff.material.blending=T.NormalBlending;
          return puff;
        });
        aircraft=new T.Group();group.add(aircraft);rotors=airlift(aircraft);
        winch=rescueHoist(group);dust=downwash(group,texture);
        glow(aircraft,0,-1.64,1.9,3.6,0xc8e9ff);
        for(const side of sides) glow(aircraft,side*.63,-1.27,1.53,1.2,0xffe6ba);
        glow(aircraft,0,2.51,-7.22,1,0xff4826);
      }
      return {group,ring,lights};
    });
    world.outposts=sites.slice(0,2).map(({x,y,z},i)=>({type:'cylinder',kind:'metal',x,z,r:i?.92:.65,y0:y-.15,y1:y+(i?1.34:1.49)}));
  }
  function update(dt,op) {
    if(!op) return;
    if(!stations.length) {
      build(op.sites);
      evacuation.install(op.bays,world.outposts);
      op.bays.forEach((bay,i)=>{
        if(!bay) return;
        const group=new T.Group();
        group.position.copy(bay);group.rotation.y=bay.yaw;
        root.add(group);
        roadside(group,world,bay,i);
        if(i===2) sootTime=soot(group,texture);
      });
    }
    clock+=dt;
    if(sootTime) sootTime.value=clock;
    const open=unlocked(op);
    stations[2].group.visible=open;
    stations.forEach(({ring,lights},i)=>{
      const done=i===0?linked(op):i===1?op.depot:op.won;
      ring.visible=!done && (i!==0 || op.hold[0]===SITES[0].hold);
      for(const lamp of lights) lamp.material.opacity=done?.08:.78+.22*Math.sin(clock*5);
    });
    if(!open) return;
    const t=1-op.flight/SITES[2].duration,yaw=op.sites[2].yaw;
    const wash=Math.max(0,1-t*3);
    smoke.forEach((p,j)=>{
      const f=(j/14+clock*.21)%1;
      p.position.set(1.3+f*(1.8+4*wash+Math.sin(f*7+clock)),.25+f*(7-4.5*wash),1.3+Math.cos(f*6+clock)*f);
      p.scale.setScalar(.65+f*(4.6+2.3*wash));
      p.material.opacity=(1-f)*(.68-.25*wash);
    });
    aircraft.visible=op.called;
    dust(clock,wash);
    if (!op.called) {winch(aircraft,1,clock);return;}
    const approach=110*t*t;
    aircraft.position.set(Math.sin(yaw)*approach,10+32*t*t+Math.sin(clock*1.8)*.29,Math.cos(yaw)*approach);
    aircraft.rotation.set(.09*t+.026*Math.sin(clock),yaw+pi+.54*(1-t),.043*Math.cos(clock*1.4),'YXZ');
    rotors.rotor.rotation.y=clock*26;
    rotors.fan.rotation.x=clock*37;
    winch(aircraft,t,clock);
  }
  function clear() {
    evacuation.clear();
    delete world.outposts;
    scene.remove(root);
    root.traverse(o=>{
      if(o.isMesh) o.geometry.dispose();
      o.material?.dispose();
    });
    texture?.dispose();root.clear();stations=[];aircraft=rotors=smoke=texture=sootTime=winch=dust=null;
  }
  return {update,clear};
}
