// Street furniture models, built in code at true size. One material for all.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {withDissolve} from './instancer.js';
import {env} from './environment.js';
import {drawLotCells,lotKinds} from './props-lot.js';

const C={steel:'#8d9296',dark:'#23262a',galv:'#a9adad',red:'#a8141b',yellow:'#d7a51c',white:'#e9e9e4',green:'#0d5b3a',wood:'#6b4f38',
  black:'#141516',hydrant:'#b8231f',blue:'#1c4f9c',concrete:'#8f8d87',lens:'#e8e2cf',mail:'#2b2c2f',glass:'#51646b'};
const tint=(geometry,color,glow=0)=>{
  const g=geometry.index?geometry.toNonIndexed():geometry,c=new THREE.Color(color),n=g.attributes.position.count,data=new Float32Array(n*3),uv=new Float32Array(n*2);
  for (let i=0;i<n;i++) {data[i*3]=c.r;data[i*3+1]=c.g;data[i*3+2]=c.b;uv[i*2]=-1;uv[i*2+1]=glow;}
  g.setAttribute('color',new THREE.BufferAttribute(data,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  return g;
};
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));
const cyl=(r0,r1,h,color,x=0,y=0,z=0,n=10,glow=0)=>at(tint(new THREE.CylinderGeometry(r1,r0,h,n),color,glow),x,y+h/2,z);
const box=(w,h,d,color,x=0,y=0,z=0,ry=0,glow=0)=>at(tint(new THREE.BoxGeometry(w,h,d),color,glow),x,y,z,0,ry,0);
const bar=(a,b,r,color,n=8)=>{
  const u=new THREE.Vector3(...a),v=new THREE.Vector3(...b),d=v.clone().sub(u),g=tint(new THREE.CylinderGeometry(r,r,d.length(),n),color);
  g.applyMatrix4(new THREE.Matrix4().compose(u.add(v).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(1,1,1)));
  return g;
};
const curve=(points,r,color,n=8)=>tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),14,r,n),color);
const merge=list=>{
  const g=mergeGeometries(list.map(x=>{for (const k of Object.keys(x.attributes)) if (!['position','normal','color','uv'].includes(k)) x.deleteAttribute(k);return x.index?x.toNonIndexed():x;}));
  g.computeBoundingSphere();
  return g;
};

// Sign faces: front faces +z (toward drivers who look along -z of the prop).
function signAtlas() {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#888';ctx.fillRect(0,0,512,512);
  const cell=(i,f)=>{ctx.save();ctx.translate((i%4)*128,Math.floor(i/4)*128);ctx.beginPath();ctx.rect(0,0,128,128);ctx.clip();f();ctx.restore();};
  cell(0,()=>{
    ctx.fillStyle='#f3f1ec';ctx.fillRect(0,0,128,128);
    ctx.beginPath();for (let k=0;k<8;k++) {const a=(k+.5)*Math.PI/4;ctx.lineTo(64+Math.cos(a)*60,64+Math.sin(a)*60);}ctx.closePath();ctx.fillStyle='#b01620';ctx.fill();
    ctx.fillStyle='#f6f4ee';ctx.font='bold 43px "Arial Narrow",Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('STOP',64,66,100);
  });
  [25,30,35,40,45,50,55].forEach((v,i)=>cell(1+i,()=>{
    ctx.fillStyle='#f4f2ec';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.strokeRect(7,7,114,114);
    ctx.fillStyle='#111';ctx.textAlign='center';ctx.font='bold 21px Arial';ctx.fillText('SPEED',64,33);ctx.fillText('LIMIT',64,55);ctx.font='bold 58px Arial';ctx.fillText(String(v),64,110);
  }));
  cell(8,()=>{ctx.fillStyle='#0c5a38';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#e9efe9';ctx.lineWidth=5;ctx.strokeRect(4,30,120,68);});
  cell(9,()=>{ctx.fillStyle='#1c4f9c';ctx.fillRect(0,0,128,128);ctx.fillStyle='#f4f4f4';ctx.font='bold 40px Arial';ctx.textAlign='center';ctx.fillText('BUS',64,60);ctx.fillRect(30,78,68,26);});
  drawLotCells(ctx,cell);
  const t=new THREE.CanvasTexture(canvas);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.flipY=false;
  return t;
}
const face=(shape,cell,y,z=.02)=>{
  const g=shape.toNonIndexed?.() ?? shape;
  g.computeBoundingBox();
  const b=g.boundingBox,p=g.attributes.position,n=p.count,uv=new Float32Array(n*2),color=new Float32Array(n*3).fill(1);
  for (let i=0;i<n;i++) {
    const u=(p.getX(i)-b.min.x)/(b.max.x-b.min.x),v=1-(p.getY(i)-b.min.y)/(b.max.y-b.min.y);
    uv[i*2]=((cell%4)+.02+u*.96)/4;uv[i*2+1]=(Math.floor(cell/4)+.02+v*.96)/4;
  }
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.BufferAttribute(color,3));
  return at(g,0,y,z);
};
const octagon=r=>new THREE.CircleGeometry(r,8,Math.PI/8);

export function createProps() {
  const atlas=signAtlas();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15});
  material.onBeforeCompile=p=>{
    p.uniforms.atlas={value:atlas};
    p.uniforms.clock=clock;
    p.uniforms.uNight=env.uNight;
    p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSheet;varying vec2 vKind;attribute vec2 aVariant;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nif (uv.x<0. && uv.y>8.5) transformed.x*=aVariant.x;')
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvSheet=uv;vKind=aVariant;');
    p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vSheet;varying vec2 vKind;uniform sampler2D atlas;uniform float clock;uniform float uNight;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        if (vSheet.x>=0.) diffuseColor.rgb=texture2D(atlas,vSheet).rgb;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if (vSheet.x<0. && vSheet.y>.5 && vSheet.y<4.) {
          // Signal lamps: 1 red, 2 amber, 3 green. Same clock as game/traffic/signals.js.
          float s=mod(clock+vKind.y+vKind.x*21.2,42.4);
          float state=s<16.?3.:s<19.6?2.:1.;
          float lit=abs(vSheet.y-state)<.25?1.:.06;
          vec3 hue=vSheet.y<1.5?vec3(1.,.05,.03):vSheet.y<2.5?vec3(1.,.55,.04):vec3(.06,1.,.45);
          diffuseColor.rgb=hue*.08;
          totalEmissiveRadiance+=hue*lit*2.4;
        }
        // 5: lamp lenses, lit after dark. Boards in the last row of the sheet are lit from within.
        if (vSheet.x<0. && vSheet.y>4.5 && vSheet.y<5.5) totalEmissiveRadiance+=vec3(1.,.86,.66)*uNight*3.2;
        if (vSheet.x>=0. && vSheet.x<.5 && vSheet.y>.75) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uNight*.75);`);
  };
  material.customProgramCacheKey=()=>'props';
  const clock={value:0};
  const make=(parts,range,castShadow=true,extra={})=>({geometry:merge(parts),material:withDissolve(shared(range),range),range,castShadow,...extra});
  const shared=()=>{const m=material.clone();m.onBeforeCompile=material.onBeforeCompile;m.customProgramCacheKey=material.customProgramCacheKey;return m;};

  const signPost=(h=2.35)=>bar([0,-.3,-.02],[0,h,-.02],.028,C.galv,6);
  const plate=(g,color=C.steel)=>tint(g,color);
  const lampArm=(h,reach,color)=>[cyl(.14,.12,.5,color,0,0,0,10),cyl(.095,.06,h-.4,color,0,.4,0,10),curve([[0,h-.15,0],[0,h+.35,reach*.35],[0,h+.42,reach]],.035,color),
    box(.26,.09,.62,C.dark,0,h+.4,reach+.2),box(.2,.02,.46,C.lens,0,h+.345,reach+.22,0,5)];
  const kinds={
    'sign.stop':make([signPost(2.5),at(plate(octagon(.385)),0,2.2,-.004,0,Math.PI,0),face(octagon(.385),0,2.2,.006)],150,true),
    'sign.street':make([signPost(3),face(new THREE.PlaneGeometry(.75,.2),8,2.86,.01),at(face(new THREE.PlaneGeometry(.75,.2),8,0,0),0,2.86,-.03,0,Math.PI,0),
      at(face(new THREE.PlaneGeometry(.75,.2),8,0,0),.0,2.63,0,0,Math.PI/2,0),at(face(new THREE.PlaneGeometry(.75,.2),8,0,0),-.02,2.63,0,0,-Math.PI/2,0)],130,true),
    'sign.bus':make([signPost(2.6),face(new THREE.PlaneGeometry(.4,.55),9,2.25,.01),at(plate(new THREE.PlaneGeometry(.4,.55)),0,2.25,-.04,0,Math.PI,0)],130,true),
    'sign.speed':make([signPost(2.5),face(new THREE.PlaneGeometry(.61,.76),2,2.15,.01),at(plate(new THREE.PlaneGeometry(.61,.76)),0,2.15,-.04,0,Math.PI,0)],140,true),
    'lamp.street':make(lampArm(8.4,2.2,C.galv),420),
    'lamp.highway':make(lampArm(11.5,3,C.galv),520),
    'lamp.residential':make([cyl(.1,.085,.35,C.dark),cyl(.075,.05,4.6,C.dark,0,.3),cyl(.06,.17,.14,C.dark,0,4.86),cyl(.15,.19,.36,C.lens,0,5,0,10,5),cyl(.22,.03,.18,C.dark,0,5.36)],260),
    'lamp.lot':make([cyl(.3,.3,.85,C.concrete,0,-.1,0,14),cyl(.1,.085,7.2,C.dark,0,.7),box(1.5,.07,.1,C.dark,0,7.9),box(.4,.09,.36,C.dark,-.78,7.9),box(.4,.09,.36,C.dark,.78,7.9),
      box(.32,.02,.3,C.lens,-.78,7.845,0,0,5),box(.32,.02,.3,C.lens,.78,7.845,0,0,5)],380),
    'lamp.flood':make([cyl(.22,.14,16,C.galv),box(3.2,.16,.16,C.galv,0,15.6),...[-1.3,-.45,.45,1.3].map(x=>box(.55,.5,.28,C.dark,x,15.95,.12))],600),
    hydrant:make([cyl(.17,.17,.06,C.hydrant,0,0,0,12),cyl(.115,.105,.5,C.hydrant,0,.05,0,12),cyl(.14,.14,.05,C.hydrant,0,.52,0,12),
      at(tint(new THREE.SphereGeometry(.118,12,6,0,Math.PI*2,0,Math.PI/2),C.hydrant),0,.57),cyl(.035,.035,.07,C.galv,0,.68,0,6),
      bar([-.22,.4,0],[.22,.4,0],.052,C.galv,10),bar([0,.36,0],[0,.36,.2],.07,C.galv,10)],130),
    bench:make([...[-.2,-.07,.06].map(z=>box(1.65,.035,.11,C.wood,0,.45,z)),...[.6,.74,.88].map((y,i)=>at(box(1.65,.1,.03,C.wood),0,y,-.27-i*.03,-.16)),
      ...[-.68,.68].flatMap(x=>[bar([x,0,.1],[x,.45,.1],.022,C.dark),bar([x,0,-.24],[x,.92,-.34],.022,C.dark),bar([x,.43,-.26],[x,.43,.14],.022,C.dark)])],140),
    bin:make([cyl(.26,.29,.86,C.dark,0,.02,0,14),cyl(.3,.27,.12,C.black,0,.88,0,14)],110),
    mailbox:make([box(.09,1.05,.09,C.wood,0,.5,0),box(.09,.07,.42,C.wood,0,1,.08),box(.19,.13,.48,C.mail,0,1.1,.12),
      at(tint(new THREE.CylinderGeometry(.095,.095,.48,12,1,false,0,Math.PI),C.mail),0,1.165,.12,Math.PI/2,0,Math.PI/2),box(.015,.14,.04,C.red,.105,1.2,.16)],110),
    shelter:make([...[[-1.6,-.6],[1.6,-.6],[-1.6,.6],[1.6,.6]].map(([x,z])=>box(.07,2.4,.07,C.dark,x,1.2,z)),box(3.5,.1,1.6,C.dark,0,2.44,0),box(3.1,1.7,.02,C.glass,0,1.25,-.6),
      box(.02,1.7,1.1,C.glass,-1.6,1.25,0),box(2.2,.06,.4,C.galv,0,.5,-.35)],220),
    bikerack:make([curve([[-.35,0,0],[-.35,.6,0],[-.25,.82,0],[.25,.82,0],[.35,.6,0],[.35,0,0]],.028,C.galv)],90),
    'pole.utility':make([cyl(.17,.11,10.6,C.wood,0,-.5,0,9),box(2.5,.11,.11,C.wood,0,9.25,.08),...[-1.1,-.45,.45,1.1].map(x=>cyl(.04,.03,.16,'#7b8a86',x,9.3,.08,6)),cyl(.2,.2,.75,C.steel,.32,7.5,0,12)],430),
    pylon:make([...[[-2.4,-2.4],[2.4,-2.4],[-2.4,2.4],[2.4,2.4]].map(([x,z])=>bar([x,0,z],[x*.16,27,z*.16],.11,C.galv,5)),
      ...[4,9,14,19].flatMap(y=>{const a=2.4*(1-y/32),b=2.4*(1-(y+5)/32);return [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].map(([p,q,r,s])=>bar([p*a,y,q*a],[r*b,y+5,s*b],.05,C.galv,4));}),
      box(11,.3,.3,C.galv,0,21,0),box(8,.3,.3,C.galv,0,25,0)],1200),
    'signal.mast':make([cyl(.26,.26,.2,C.concrete,0,-.05,0,14),cyl(.15,.12,6,C.galv,0,.1,0,12),
      // Arm runs along -x; heads hang from it separately.
      at(tint(new THREE.CylinderGeometry(.045,.09,1,8),C.galv,9),-.5,5.95,0,0,0,Math.PI/2),
      box(.34,.95,.3,C.dark,.12,2.9,.18),cyl(.05,.05,.1,C.yellow,.05,1.05,.16,8)],420),
    'signal.head':make([box(.4,1.12,.26,C.black,0,0,0),box(.64,1.36,.03,C.black,0,0,-.1),
      ...[[.35,1],[0,2],[-.35,3]].flatMap(([y,k])=>[at(tint(new THREE.CircleGeometry(.14,16),'#222',k),0,y,.135),
        at(tint(new THREE.CylinderGeometry(.165,.165,.2,12,1,true,-Math.PI/2,Math.PI),C.black),0,y,.22,Math.PI/2)]),bar([0,.5,0],[0,.75,0],.03,C.galv,6)],420),
    wire:make(wireGeometry(),300,false,{wire:true}),
    ...lotKinds({THREE,C,cyl,box,bar,curve,face,plate,make,at,signPost}),
  };
  return {kinds,clock};
}
// Three sagging conductors along +z, unit length.
function wireGeometry() {
  const out=[];
  for (const x of [-1.1,-.45,1.1]) {
    const pts=[];
    for (let k=0;k<=8;k++) {const t=k/8;pts.push([x,-.75*4*t*(1-t),t]);}
    for (let k=0;k<8;k++) {
      const a=pts[k],b=pts[k+1],r=.014;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([a[0],a[1]+r,a[2],a[0],a[1]-r,a[2],b[0],b[1]-r,b[2],a[0],a[1]+r,a[2],b[0],b[1]-r,b[2],b[0],b[1]+r,b[2],
        a[0],a[1]+r,a[2],b[0],b[1]-r,b[2],a[0],a[1]-r,a[2],a[0],a[1]+r,a[2],b[0],b[1]+r,b[2],b[0],b[1]-r,b[2]]),3));
      g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(36).map((_,i)=>i%3===1?1:0),3));
      out.push(tint(g,C.black));
    }
  }
  return out;
}
