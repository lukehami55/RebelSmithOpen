import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {postCover} from './checkpoints.js';

const messages=[
  ['QUARANTINE','CIVIL DEFENCE   /   OUTER LIMIT','NO ENTRY AFTER DARK'],
  ['SECTOR  01','SIGNAL RELAY   /   CHANNEL  09','RESTORE THE UPLINK'],
  ['TRIAGE','FIELD HOSPITAL   /   STATION  02','RECEIVING CLOSED'],
  ['MEDICAL','RESERVE CACHE   /   STATION  02','SUPPLY POINT AHEAD'],
  ['EVACUATION','LAST LIGHT   /   CORRIDOR  03','KEEP LANDING ZONE CLEAR'],
  ['AIRLIFT','LAST LIGHT   /   CORRIDOR  03','PROCEED TO GREEN SMOKE'],
];
const palette=['#be4424','#efa849','#c85435','#e9e4cc','#73ad94','#d8cf99'];
const steel=0x636466,iron=0x262627,rust=0x783922,black=0x151717;
const gold=0xda8435,sides=[-1,1];

// One local print sheet for all six signs. Sun-bleached paint, rivet runs,
// worn print and a reflective stripe are drawn at physical sign scale.
export function signAtlas() {
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=1152;
  const c=canvas.getContext('2d');
  let seed=31;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  messages.forEach(([name,top,foot],i)=>{
    c.save();c.translate((i%2)*768,Math.floor(i/2)*384);
    c.beginPath();c.rect(0,0,768,384);c.clip();
    const trim=palette[i],paper='#e6dfca',ink='#1d2322';
    c.fillStyle=ink;c.fillRect(0,0,768,384);
    c.strokeStyle=paper;c.lineWidth=5;c.strokeRect(13,13,742,358);
    c.fillStyle=trim;c.fillRect(23,24,722,73);
    c.textAlign='center';c.fillStyle=ink;
    c.font='900 34px Arial';c.fillText(top,384,73,669);
    c.fillStyle=paper;c.font='900 120px Arial';c.fillText(name,384,215,683);
    c.font='bold 35px Arial';c.fillText(foot,384,273,674);
    for(let j=0;j<17;j++) {
      c.fillStyle=trim;c.beginPath();
      const x=30+41*j;
      c.moveTo(x,345);c.lineTo(x+20,345);c.lineTo(x+49,303);c.lineTo(x+29,303);c.fill();
    }
    for(let j=0;j<80;j++) {
      const x=rand()*768,y=rand()*384;
      c.fillStyle=j%3?'#411b0c1c':'#cac5b514';
      for(let k=0;k<55;k++) c.fillRect(x+rand()*32,y+rand()*27,rand()*6,rand()*5);
    }
    for(let j=0;j<3900;j++) {
      c.fillStyle=j%5?'#0e141739':'#e4dbc86e';
      c.fillRect(rand()*768,rand()*384,1+rand()*4,1+rand()**30*42);
    }
    for(const x of [33,735]) for(const y of [34,348]) {
      c.fillStyle='#431e1275';c.fillRect(x-5,y,9,52+rand()*67);
      c.beginPath();c.arc(x,y,10,0,7);c.fill();
      c.fillStyle='#9a8f79';c.beginPath();c.arc(x-1,y-2,6,0,7);c.fill();
    }
    c.restore();
  });
  const atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  return atlas;
}

export function sandbag(i) {
  const g=new RoundedBoxGeometry(.748,.218,.373,2,.091),p=g.attributes.position;
  for(let j=0;j<p.count;j++) {
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    const seam=1.-.38*Math.pow(Math.abs(x)/.38,4);
    const wrinkle=.012*Math.sin(42*x+23*z+i)*Math.cos(22*y+11*z);
    p.setXYZ(j,x+.018*Math.sin(z*8+i),y*seam+wrinkle,z*seam+wrinkle*.6);
  }
  g.computeVertexNormals();return g;
}

function barrier(kit,index) {
  const {add,box,tube}=kit;
  const slab=new T.Shape();
  slab.moveTo(-.43,-.09);slab.lineTo(.43,-.09);slab.lineTo(.43,.19);
  slab.lineTo(.2,.54);slab.lineTo(.16,.93);slab.lineTo(-.16,.93);slab.lineTo(-.2,.54);
  slab.lineTo(-.43,.19);slab.closePath();
  const g=new T.ExtrudeGeometry(slab,{depth:3.12,bevelThickness:.026,bevelSize:.018,bevelSegments:1});
  add(g,0x827f73,-1.56,0,0,0,Math.PI/2);
  for (const s of sides) {
    box(iron,0,.72,s*.19,3.07,.226,.041,0,-s*.095);
    for(let j=-6;j<=6;j++) box(j%4?gold:0xc6b48d,j*.227,.724,s*.216,.116,.222,.013,0,-s*.087,0,-.43);
    box(black,s*1.19,.036,0,.36,.115,.886);
    box(steel,s*.974,1.673,0,.067,1.81,.093,.008);
    box(rust,s*.974,1.03,0,.119,.155,.135,.008);
    box(iron,s*1.48,.89,0,.077,1.86,.077,.009);
    padLamp(s*1.48,1.87);
    if(index===0 || index===3 || index===4) {
      for(let j=0;j<3;j++) add(sandbag(j),j===1?0x5c5740:0x847355,
        s*(.775+.2*j),1.049+.156*j,.173,.04,j*.13,s*.063);
    }
  }
  function padLamp(x,y) {
    tube(iron,x,y,0,.11,.075);
    tube(gold,x,y+.125,0,.083,.18,0,0,.075);
    tube(black,x,y+.216,0,.082,.018);
    for(const h of [.055,.103,.149]) tube(0xf8c25e,x,y+h,0,.086,.011);
  }
  box(iron,0,1.918,0,2.37,1.185,.093,.03);
  for(const y of [1.44,2.39]) box(steel,0,y,-.075,2.36,.061,.041);
  for(const s of sides) {
    box(black,s*.75,2.578,0,.46,.114,.12,.016);
    box(0xd6c78c,s*.75,2.553,.071,.395,.059,.018);
  }
}

// All rigid scenery is merged per checkpoint. A second draw handles the
// atlas for the entire route, independently of the pulsing guide lamps.
export function buildCordon(root,posts,colliders,assembly,glow) {
  if(!posts.length) return null;
  const signs=[],beacons=[],atlas=signAtlas();
  for(const p of posts) {
    const index=2*p.stage+Number(p.side>0);
    const group=new T.Group();group.name='Cordon '+(index+1);
    group.position.copy(p);group.rotation.set(p.pitch,p.yaw,p.roll,'YXZ');
    group.updateMatrix();root.add(group);
    const kit=assembly(group);
    barrier(kit,index);
    const body=kit.finish();
    body.material.roughness=.83;
    body.material.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCast;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvCast=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCast;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          float pits=fract(sin(dot(floor(vCast*159.),vec3(42.13,18.71,98.23)))*43758.54);
          float stain=sin(vCast.x*14.+sin(vCast.y*3.))*sin(vCast.z*18.-vCast.y*3.);
          float marks=smoothstep(.49,.91,stain+pits*.25);
          diffuseColor.rgb*=.71+.36*pits-.35*marks;
          diffuseColor.rgb*=.61+.39*smoothstep(-.06,.39,vCast.y);`);
    };
    const plate=new T.PlaneGeometry(2.31,1.129);
    plate.translate(0,1.918,.049).applyMatrix4(group.matrix);
    const uv=plate.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,(index%2+uv.getX(i))/2,1-(Math.floor(index/2)+1-uv.getY(i))/3);
    signs.push(plate);
    for(const side of sides) beacons.push(glow(group,side*1.48,1.99,.088,.88,0xff7916));
    colliders.push(postCover(p));
  }
  const mesh=new T.Mesh(mergeGeometries(signs),new T.MeshStandardMaterial({
    map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.36,metalness:.18,roughness:.59,
  }));
  mesh.name='Evacuation signage';root.add(mesh);
  return {
    update(t){beacons.forEach((p,i)=>p.material.opacity=.15+.8*Math.max(0,Math.cos(t*5.5+i*.72))**4);},
    dispose(){atlas.dispose();},
  };
}
