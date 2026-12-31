// Close-up details for the fleet pickup, and the folded strip the player sees leave the truck.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {strokes} from '../../gen/ground/lots/lettering.js';

// One draw for all the moulded, stamped and painted pieces on a moving object.
function kit() {
  const bits=[];
  function part(geometry,color,x,y,z) {
    const g=geometry.index?geometry.toNonIndexed():geometry,c=new THREE.Color(color);
    const n=g.attributes.position.count,tint=new THREE.BufferAttribute(new Float32Array(n*3),3);
    for (let i=0;i<n;i++) tint.setXYZ(i,c.r,c.g,c.b);
    g.setAttribute('color',tint);
    bits.push(g.translate(x,y,z));
  }
  return {part,
    bar(color,x,y,z,w,h,d,round=0) {
      part(round?new RoundedBoxGeometry(w,h,d,1,round):new THREE.BoxGeometry(w,h,d),color,x,y,z);
    },
    finish(name,roughness,metalness) {
      const mesh=new THREE.Mesh(mergeGeometries(bits),new THREE.MeshStandardMaterial({vertexColors:true,roughness,metalness}));
      mesh.name=name;
      mesh.receiveShadow=mesh.castShadow=true;
      return mesh;
    },
  };
}

export function bedLiner() {
  const {bar,part,finish}=kit(),liner=0x24282b,trim=0x373b3e,edge=0x16191b,bolt=0x9ca2a2,paint=0xa3311e;
  // The bed in SPECS.pickup runs from -3.02 to -1.14, with its floor .86 above the road.
  bar(liner,0,.876,-2.06,1.71,.032,1.80);
  for (let i=-8;i<=8;i++) bar(trim,i*.095,.899,-2.055,.05,.018,1.68,.008);
  // Subdivide across the tailgate so its lip can buckle with the body.
  part(new THREE.BoxGeometry(1.71,.445,.086,24),liner,0,1.082,-2.943);
  part(new THREE.BoxGeometry(1.82,.052,.176,24),edge,0,1.316,-2.998);
  part(new THREE.BoxGeometry(1.74,.037,.034,24),paint,0,1.288,-2.9);
  for (let i=-5;i<=5;i++) bar(trim,i*.14,1.08,-2.89,.083,.285,.037,.018);
  for (let i=-3;i<=3;i++) {
    bar(trim,.22*i,1.343,-2.995,.18,.006,.088,.003);
    for (const y of [.93,1.223]) part(new THREE.CylinderGeometry(.009,.009,.012,6).rotateX(Math.PI/2),bolt,i*.22,y,-2.899);
  }
  for (const s of [-1,1]) {
    bar(liner,s*.831,1.08,-2.06,.08,.46,1.79,.012);
    bar(trim,s*.713,.956,-1.86,.27,.177,.87,.08);
    bar(edge,s*.90,1.32,-2.05,.151,.053,1.83,.015);
    bar(paint,s*.814,1.28,-2.05,.045,.052,1.74,.01);
    for (const z of [-2.77,-2.17,-1.54]) {
      bar(trim,s*.9,1.347,z,.101,.009,.185,.004);
      bar(edge,s*.9,1.352,z,.053,.007,.107,.003);
    }
    // Retaining cables and zinc tie-down rings at the rear corners.
    part(new THREE.CylinderGeometry(.008,.008,.48,8).rotateX(.87),0x484a4a,s*.765,1.104,-2.709);
    part(new THREE.TorusGeometry(.054,.008,8,20).rotateY(Math.PI/2),bolt,s*.756,1.106,-2.45);
    for (const [y,z] of [[1.256,-2.526],[.95,-2.89],[1.06,-2.45]]) {
      part(new THREE.CylinderGeometry(.018,.018,.046,8).rotateZ(Math.PI/2),bolt,s*.767,y,z);
    }
  }
  const mesh=finish('Ribbed bed liner',.65,.23),{position,color}=mesh.geometry.attributes;
  const clean=position.clone(),painted=color.clone(),normals=mesh.geometry.attributes.normal.clone();
  let level=0;
  mesh.damage=health=>{
    const stage=health>95?0:health>68?1:health>43?2:health>23?3:4;
    if (stage===level) return;
    level=stage;
    const d=level/4;
    position.copyArray(clean.array);color.copyArray(painted.array);
    for (let i=0;i<clean.count && d;i++) {
      const x=clean.getX(i),y=clean.getY(i),z=clean.getZ(i);
      if (z> -2.2) continue;
      const crush=d*Math.min(1,(-z-2.2)/.65);
      const ridge=Math.max(0,1-Math.abs(x+.31)/.29),dent=Math.max(0,1-Math.abs(x-.42)/.37);
      position.setXYZ(i,x*(1-.046*crush),y+crush*(.105*ridge-.045*dent+.018*Math.sin(x*23)),
        z+crush*(.21+.12*dent+.1*ridge+.018*Math.sin(x*30)));
      if (y>1.26 && Math.sin(x*71+z*10)>.88-.23*d) {
        const steel=.035+.28*d;
        color.setXYZ(i,steel,steel,steel*1.02);
      }
    }
    position.needsUpdate=color.needsUpdate=true;
    if (stage) mesh.geometry.computeVertexNormals();
    else {
      mesh.geometry.attributes.normal.copyArray(normals.array);
      mesh.geometry.attributes.normal.needsUpdate=true;
    }
  };
  return mesh;
}

export function stripModel() {
  const {bar,part,finish}=kit();
  // Width is set by the simulation as the pack opens. Contrasting links read at a distance.
  const step=3.1/14;
  for (let i=0;i<14;i++) {
    const x=(i-6.5)*step;
    for (const sign of [-1,1]) {
      part(new THREE.BoxGeometry(.33,.038,.063).rotateY(sign*.77),sign===1?0xf79917:0x242629,x,sign*.017,0);
      part(new THREE.ConeGeometry(.025,.125,6),0xbdc6ce,x,.069,.076*sign);
    }
    bar(0xeee0b4,x,.04,0,.045,.017,.046);
  }
  for (const s of [-1,1]) bar(0xff9b0b,1.5*s,.014,0,.1,.091,.3,.014);
  return finish('Folding road strip',.32,.32);
}

// Black lettering and a gold rule across the white door panels on each side.
function policeTrim(type,spec) {
  const {bar,finish}=kit(),{list,width}=strokes('POLICE'),h=spec.height,w=spec.width/2;
  const y=type==='coupe'?.57:type==='pickup'?.81:.70;
  for (const s of [-1,1]) {
    if (type!=='police') {
      bar(0xf1f3f4,s*(w+.004),y+.055,0,.01,.45,1.82);
      bar(0x0c1822,s*.34,h+.024,0,.09,.082,.13);
      bar(s>0?0x225dd4:0xe12634,s*.3,h+.087,0,.58,.088,.20,.02);
      bar(0x1b1c21,s*.36,spec.light[0],spec.front+.03,.065,.55,.1,.018);
    }
    for (const [ax,ay,bx,by] of list) {
      bar(0x0b1826,s*(w+.014),y+(ay+by)*.018,-.08-s*(ax+bx-width)*.045,
        .005,Math.abs(ay-by)*.036+.036,Math.abs(ax-bx)*.09+.036);
    }
    bar(0xe5a43c,s*(w+.014),y-.081,-.085,.005,.031,1.65);
  }
  if (type!=='police') bar(0x13171c,0,spec.light[0]-.12,spec.front+.07,1.15,.082,.12,.015);
  return finish('Patrol markings',.52,.1);
}

// Visible on a roll, including after the lights and trim have broken away.
// Share one merged mesh per body style and align the axles to the fleet wheels.
export function undercarriage(spec) {
  const {bar,part,finish}=kit(),[front,rear]=spec.axles,y=spec.clear-.035;
  const rail=0x35393c,steel=0x777670,iron=0x48494b,pipe=0x998872;
  const tube=(r,d)=>new THREE.CylinderGeometry(r,r,d,10);
  for (const s of [-1,1]) {
    bar(rail,s*.53,y,0,.105,.1,spec.length-.52);
    for (const z of [rear+.4,0,front-.47]) {
      bar(iron,s*.32,y,z,.7,.075,.09);
      part(tube(.025,.023),steel,s*.54,y-.055,z);
    }
  }
  for (const z of spec.axles) {
    part(tube(.066,spec.track).rotateZ(Math.PI/2),iron,0,y,z);
    for (const s of [-1,1]) {
      part(new THREE.BoxGeometry(.52,.065,.09).rotateY(s*.56),steel,s*.48,y-.028,z+.16);
    }
  }
  part(tube(.059,front-rear).rotateX(Math.PI/2),steel,0,y-.02,(front+rear)/2);
  part(new THREE.SphereGeometry(.18,10,6).scale(1.15,.76,1),iron,0,y,rear);
  bar(iron,0,y,front-.28,.58,.19,.69,.065);
  for (let i=0;i<6;i++) bar(steel,0,y-.1,front-.48+i*.08,.43,.019,.022);
  const length=front-spec.end-.06;
  part(tube(.042,length).rotateX(Math.PI/2),pipe,.33,y-.035,front-length/2);
  bar(steel,.33,y-.044,rear+.57,.26,.13,.66,.06);
  for (const z of [rear+.37,rear+.77]) bar(rail,.33,y-.112,z,.23,.015,.041);
  return finish('Patrol undercarriage',.58,.42);
}

// What makes a road motorcycle a police one: a white fairing with its screen, crash bars, panniers with the lettering, and the light pods.
// The tyres' inner rings are out of sight; with the rest of this they throw its shadow.
function bikeTrim(spec) {
  const {part,bar,finish}=kit(),white=0xe9ecee,dark=0x15181c,gold=0xe5a43c,ink=0x0b1826;
  const tube=(points,r,color)=>part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),20,r,8),color,0,0,0);
  // The fairing wraps the lamp from below it to the foot of the screen, open at the back for the forks.
  const bowl=new THREE.SphereGeometry(1,32,16,Math.PI*1.08,Math.PI*.84,.72,1.45),at=bowl.attributes.position,keep=[],hole=(x,y)=>Math.hypot(x,y-.907)<.132;
  for (let i=0;i<at.count;i++) at.setXYZ(i,at.getX(i)*.285,at.getY(i)*.27+.955,-at.getZ(i)*.31+.545);
  const ix=bowl.index.array;
  for (let i=0;i<ix.length;i+=3) {
    const [a,b,c]=[ix[i],ix[i+1],ix[i+2]],mx=(at.getX(a)+at.getX(b)+at.getX(c))/3,my=(at.getY(a)+at.getY(b)+at.getY(c))/3;
    if (!hole(mx,my)) keep.push(a,c,b);
  }
  bowl.setIndex(keep);bowl.computeVertexNormals();
  const inner=bowl.clone();inner.setIndex(keep.map((v,i)=>keep[i-i%3+(2-i%3)]));inner.scale(.985,.995,.99);inner.computeVertexNormals();
  part(bowl,white,0,0,0);part(inner,dark,0,0,.004);
  part(new THREE.TorusGeometry(.128,.011,8,28),dark,0,.907,.822);
  tube([[-.262,.99,.62],[-.2,1.135,.735],[0,1.165,.79],[.2,1.135,.735],[.262,.99,.62]],.009,dark);
  const {list,width}=strokes('POLICE');
  for (const s of [-1,1]) {
    // Pods of light either side of the lamp, and on stalks behind the saddle.
    const color=s>0?0x225dd4:0xe12634;
    bar(dark,s*.215,.885,.735,.1,.062,.05,.016);bar(color,s*.215,.885,.752,.086,.048,.04,.014);
    bar(dark,s*.12,1.06,-.93,.02,.36,.02,.006);bar(dark,s*.13,1.245,-.93,.12,.07,.075,.016);bar(color,s*.13,1.247,-.94,.106,.056,.072,.016);
    // Crash bars ahead of the shins and beside the boxes.
    tube([[s*.08,.68,.42],[s*.27,.62,.37],[s*.315,.45,.31],[s*.26,.29,.24],[s*.09,.27,.2]],.0135,0xb9bec2);
    tube([[s*.14,.5,-.42],[s*.33,.45,-.44],[s*.375,.4,-.62],[s*.36,.4,-.86],[s*.16,.47,-.98]],.012,0xb9bec2);
    const box=new RoundedBoxGeometry(.19,.29,.48,2,.045);
    part(box,white,s*.27,.625,-.73);
    bar(dark,s*.27,.735,-.73,.194,.012,.484,.004);
    bar(ink,s*.3665,.555,-.73,.004,.05,.42);bar(gold,s*.367,.522,-.73,.004,.012,.42);
    for (const [ax,ay,bx,by] of list) {
      bar(ink,s*.367,.634+(ay+by)*.011,-.73-s*(ax+bx-width)*.0152,.004,Math.abs(ay-by)*.022+.013,Math.abs(ax-bx)*.0304+.013);
    }
    bar(gold,s*.146,.86,.2,.004,.02,.2);
  }
  bar(dark,0,1.07,-.93,.26,.018,.018,.005);
  bar(dark,0,.93,-.84,.3,.03,.2,.01); // rack
  bar(white,0,1.03,-.8,.26,.16,.19,.03); // radio box
  for (const z of spec.axles) part(new THREE.TorusGeometry(.262,.036,6,20).rotateY(Math.PI/2),dark,0,spec.radius,z);
  const body=finish('Patrol motorcycle',.38,.12);
  // Clear screen, a little smoked at the foot.
  const pane=new THREE.CylinderGeometry(.27,.262,.4,20,5,true,-.98,1.96),p=pane.attributes.position;
  for (let i=0;i<p.count;i++) {const y=p.getY(i)+.2,k=y/.4;p.setXYZ(i,p.getX(i)*(1-.34*k*k),y,p.getZ(i)*.82-.36*y-.06*k*k);}
  pane.computeVertexNormals();pane.translate(0,1.12,.555);
  const screen=new THREE.Mesh(pane,new THREE.MeshStandardMaterial({color:0x9db4c0,roughness:.06,metalness:.1,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false}));
  screen.name='Screen';body.add(screen);
  return body;
}

// A bright core and soft falloff. The lightbar itself is part of the fleet model.
export function cruisers() {
  const n=64,texels=new Uint8Array(n*n*4).fill(255);
  for (let i=0;i<n*n;i++) {
    const r=Math.hypot(i%n+.5-n/2,Math.floor(i/n)+.5-n/2)*2/n;
    texels[4*i+3]=Math.min(255,Math.round(255*(Math.exp(-r*r*180)+.56*Math.exp(-r*5))));
  }
  const map=new THREE.DataTexture(texels,n,n);
  map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
  const flare=color=>new THREE.SpriteMaterial({map,color,blending:THREE.AdditiveBlending,depthWrite:false});
  const hot=flare(0xffecce),red=flare(0xff1532),blue=flare(0x187aff);
  hot.opacity=.65;
  const models=new Map();
  function fit(type,spec) {
    if (models.has(type)) return models.get(type).clone();
    const root=new THREE.Group(),bike=type==='motorcycle',marked=!bike && !type.startsWith('sedan');
    if (bike) {
      root.add(bikeTrim(spec));
      const glow=(material,x,y,z,w,h)=>{const sprite=new THREE.Sprite(material);sprite.position.set(x,y,z);sprite.scale.set(w,h,1);sprite.renderOrder=5;root.add(sprite);};
      glow(hot,0,.907,.86,.95,.7);
      for (const s of [-1,1]) {const light=s>0?blue:red;glow(light,s*.215,.885,.8,.85,.6);glow(light,s*.13,1.25,-.94,1.15,.8);}
      models.set(type,root);
      return root.clone();
    }
    if (marked) root.add(policeTrim(type,spec));
    for (const s of [-1,1]) {
      const light=s>0?blue:red;
      function glow(material,x,y,z,w,h) {
        const sprite=new THREE.Sprite(material);
        sprite.position.set(s*x,y,z);sprite.scale.set(w,h,1);
        sprite.renderOrder=5;root.add(sprite);
      }
      const roof=marked?spec.height+.09:spec.height-.12,z=marked?.115:spec.screen[1]+.38;
      glow(hot,spec.width*.357,(spec.light[0]+spec.light[1])*.5,spec.front-.045,1.17,.75);
      glow(light,.34,roof,z,2.6,1.64);
      glow(light,.34,roof,z+.01,2.75,.21);
      glow(light,.213,spec.light[0]-.07,spec.front+.1,1.2,.7);
    }
    models.set(type,root);
    return root.clone();
  }
  return {fit,flash(time) {
    // Match game/vehicles/material.js, including its clock rollover.
    const t=time%1000,b=Math.sin(t*11)*Math.sin(t*37)>=0;
    red.opacity=b?.04:1;blue.opacity=b?1:.04;
    return b?blue.color:red.color;
  }};
}
