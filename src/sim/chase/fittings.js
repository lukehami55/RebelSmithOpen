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
  bar(liner,0,1.082,-2.943,1.71,.445,.086,.02);
  bar(edge,0,1.316,-2.998,1.82,.052,.176,.012);
  bar(paint,0,1.288,-2.9,1.74,.037,.034,.006);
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
  return finish('Ribbed bed liner',.65,.23);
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
function policeDoors() {
  const {bar,finish}=kit(),{list,width}=strokes('POLICE');
  for (const s of [-1,1]) {
    for (const [ax,ay,bx,by] of list) {
      bar(0x0b1826,s*1.004,.698+(ay+by)*.018,-.08-s*(ax+bx-width)*.045,
        .005,Math.abs(ay-by)*.036+.036,Math.abs(ax-bx)*.09+.036);
    }
    bar(0xe5a43c,s*1.004,.617,-.085,.005,.031,1.69);
  }
  return finish('Patrol markings',.52,.1);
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
  const root=new THREE.Group();
  root.add(policeDoors());
  for (const s of [-1,1]) {
    const light=s>0?blue:red;
    function glow(material,x,y,z,w,h) {
      const sprite=new THREE.Sprite(material);
      sprite.position.set(s*x,y,z);sprite.scale.set(w,h,1);
      sprite.renderOrder=5;root.add(sprite);
    }
    glow(hot,.714,.845,2.395,1.17,.75);
    glow(light,.36,1.851,.078,2.6,1.64);
    glow(light,.36,1.851,.085,2.75,.21);
    glow(light,.213,.679,2.561,1.2,.7);
  }
  return {root,flash(time) {
    // Match game/vehicles/material.js, including its clock rollover.
    const t=time%1000,b=Math.sin(t*11)*Math.sin(t*37)>=0;
    red.opacity=b?.04:1;blue.opacity=b?1:.04;
    return b?blue.color:red.color;
  }};
}
