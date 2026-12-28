import * as THREE from 'three';
import {moves} from '../../render/moving.js';
import {Model} from '../../gen/recreation/model.js';
import {freightModels} from '../../gen/rails/freight-models.js';
import {specs} from '../../gen/industry/spec.js';
import {onTrack} from '../../gen/rails/read-stock.js';
import {cars} from './routes.js';

// One set of reusable meshes. Truck centres follow the rails independently,
// while each car rides the chord between its two bolsters.
export function trainModels(scene) {
  const root=new THREE.Group(),stock=new THREE.Group(),gates=new Map(),geometries=new Map();
  scene.add(root);root.add(stock);
  const standing=moves(stock,push=>{if (fleet) for (const {body:{position:p},l} of fleet) push(p.x,p.y+2,p.z,l/2+2.5);},{wide:true});
  const metal=new THREE.MeshLambertMaterial({vertexColors:true});
  const red=new THREE.MeshBasicMaterial({color:0xff2010,toneMapped:false});
  const glass=new THREE.CircleGeometry(.106,14);
  const arm=new Model();
  for (let k=0;k<11;k++) arm.box(.11,1/11,.06,0,(k+.5)/11,0,k%2?'#f7f6ed':'#bf2327');
  const stripe=arm.build();
  function mesh(key,paint) {
    const id=key+paint;
    if (!geometries.has(id)) {
      const m=new Model();freightModels[key](m);
      const g=m.build(),{color,uv}=g.attributes,c=new THREE.Color(paint);
      for (let i=0;i<color.count;i++) {
        if (uv.getX(i)) color.setXYZ(i,.96,.56,.09);
        else if (color.getX(i)>.85) color.setXYZ(i,c.r,c.g,c.b);
      }
      geometries.set(id,g);
    }
    const o=new THREE.Mesh(geometries.get(id),rolling);
    o.castShadow=o.receiveShadow=true;
    stock.add(o);
    return o;
  }
  let fleet;
  function place(trip) {
    stock.visible=!!trip;
    if (!trip) return;
    fleet??=cars.map((key,i)=>({body:mesh(key,['#31678a','#9c4430','#383735','#a89f83','#7e5347'][i]),
      trucks:[mesh('truck','#424141'),mesh('truck','#424141')],l:specs[key].l}));
    const fade=Math.min(1,(trip.head-trip.start)/25,(trip.end-trip.head)/25);
    rolling.opacity=fade;
    let nose=trip.head;
    for (const {body,trucks,l} of fleet) {
      const at=nose-l*.5,a=onTrack(trip.list,at-.34*l),b=onTrack(trip.list,at+.34*l);
      const pitch=-Math.atan2(b.y-a.y,.68*l);
      body.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
      if (nose===trip.head) {trip.x=body.position.x;trip.y=body.position.y;trip.z=body.position.z;}
      body.rotation.set(pitch,Math.atan2(b.x-a.x,b.z-a.z),0,'YXZ');
      for (const [i,p] of [a,b].entries()) {
        trucks[i].position.set(p.x,p.y,p.z);trucks[i].rotation.set(pitch,p.yaw,0,'YXZ');
      }
      nose-=l+.28;
    }
  }
  const rolling=metal.clone();rolling.alphaHash=true;
  function sync(items) {
    const present=new Set(items);
    for (const [g,o] of gates) if (!present.has(g)) {root.remove(o.group);gates.delete(g);}
    for (const g of items) if (!gates.has(g)) {
      const group=new THREE.Group(),bar=new THREE.Mesh(stripe,metal);
      group.position.set(g.x,g.y,g.z);group.rotation.y=g.yaw;
      bar.position.set(.29,1.12,-.18);bar.scale.y=g.length;bar.castShadow=true;
      const lamp=new THREE.Mesh(glass,red);
      group.add(bar,lamp);root.add(group);gates.set(g,{group,bar,lamp});
    }
  }
  return {sync,draw(trip,crossings,time,focus) {
    place(trip);
    for (const [g,{group,bar,lamp}] of gates) {
      group.visible=Math.hypot(focus.x-g.x,focus.z-g.z)<300;
      const c=crossings.get(g.id),t=c?.arm ?? 0;
      // Local +Z faces the approaching driver, so the pavement is on -X.
      bar.rotation.z=.025+(Math.PI/2-.025)*t*t*(3-2*t);
      lamp.visible=!!c?.closed;
      lamp.position.set(Math.floor(time*2)%2?.42:-.42,2.35,.166);
    }
  },dispose() {
    standing();scene.remove(root);
    for (const g of [stripe,glass,metal,rolling,red,...geometries.values()]) g.dispose();
  }};
}
