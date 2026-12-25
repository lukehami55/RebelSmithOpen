import {numberParam} from '../src/core/query.js';
// Vehicle line-up for looking at the bodies: game.html?fleet
import {createFleet,TYPES,PAINTS} from '../src/game/vehicles/fleet.js';
import {createAssets} from '../src/game/assets.js';

export function showFleet({scene,camera,renderer,stage}) {
  const q=new URLSearchParams(location.search),fleet=createFleet(scene,{scale:numberParam(q,'scale',1,0.1,8)});
  if (q.has('people')) return showPeople({scene,camera,renderer,stage});
  const only=q.get('type'),types=only?[only]:TYPES;
  types.forEach((type,i)=>{
    const car=fleet.add({type,x:(i-(types.length-1)/2)*3.6,y:20,z:0,yaw:numberParam(q,'yaw',.6,-360,360),paint:PAINTS[(i*3+5)%PAINTS.length][0]});
    if (q.has('lights')) Object.assign(car.lights,{head:1,brake:1,turn:2,reverse:1});
    car.steer=.3;
  });
  const d=numberParam(q,'d',(only?7:17),0.1,1000),a=numberParam(q,'a',0,-360,360),h=numberParam(q,'h',2.2,-1000,1000);
  camera.fov=numberParam(q,'fov',32,1,150);camera.updateProjectionMatrix();
  camera.position.set(Math.sin(a)*d,20+h,Math.cos(a)*d);camera.lookAt(0,20.7,0);
  return t=>{fleet.update(camera,.016,t);stage.frame({x:0,y:20,z:0});renderer.render(scene,camera);};
}

/** Every person at every tier, bind pose: game.html?fleet&people */
function showPeople({scene,camera,renderer,stage}) {
  createAssets(renderer,{base:'../assets/game/'}).load('people-2.glb').then(g=>{
    let i=0;
    for (const n of ['man1','man2','man3','woman1','woman2']) {
      const root=g.scene.getObjectByName(n);
      root.position.set((i-2)*3.0,20,0);
      for (const c of [...root.children]) if (c.isSkinnedMesh) {c.frustumCulled=false;const k=Number(c.name.at(-1));c.position.x=0;c.visible=false;const m=c.clone();m.visible=true;m.bindMode='detached';m.isSkinnedMesh=false;m.isMesh=true;m.position.set((i-2)*3.0+k*.95-.95,20,0);scene.add(m);}
      i++;
    }
  });
  camera.fov=40;camera.updateProjectionMatrix();camera.position.set(0,21.2,11);camera.lookAt(0,21,0);
  return ()=>{stage.frame({x:0,y:20,z:0});renderer.render(scene,camera);};
}
