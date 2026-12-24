// What one rocket at 1 m does to every piece the kits can make: the game's own destruction, run without a picture on flat
// ground. Not by eye: gone apart, thrown whole, over, leaning, stands.
//   node tools/look/what-breaks.mjs [out.json]     (--src DIR: another checkout's src)
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';

const pen=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:10}):k==='createImageData' || k==='getImageData'?(w,h)=>({data:new Uint8ClampedArray(4*(w || 1)*(h || 1))}):()=>pen,set:()=>true});
function pretend() { // enough of a page for the sign atlas
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:1,height:1}),createElementNS:()=>({})};
  globalThis.Path2D??=class {constructor() {return pen;}};
  globalThis.OffscreenCanvas??=class {constructor(width,height) {Object.assign(this,{width,height});}getContext() {return pen;}};
}

/** Not things a blast breaks: plants, lines between posts, vehicles (the fleet has its own damage), what floats or lies flat. */
export const LEFT_OUT=/^(veg:|car\.|wire|rail\.|water\.(lily|reeds|cordgrass|far|deep)|light|glow|halo|shadow|decal)|wire|dropLine|pivotSpan|veteranRow/i;
/** Vehicles by the kits that park them: machines, trailers, craft. */
export const VEHICLE=/^boat\.|^industry\.(schoolBus|transitBus|rv|cargoVan|boat|dryVan|reefer(?!Unit)|siteTrailer|excavator|loader|dumpTruck|locomotive|tanker|tankCar|boxcar|hopper|flatcar|gondola|autorack)|^rural\.(airliner|businessJet|twin|highWing|lowWing|tractor|planter|motorhome|trailer|wagon|combine)/;

/** src: a checkout's src folder as a URL. -> {kinds, height(kind), shoot(kind)} */
export async function provingGround(src=new URL('../../src/',import.meta.url)) {
  pretend();
  const at=p=>import(new URL(p,src).href),THREE=await at('../node_modules/three/build/three.module.js').catch(()=>import('three'));
  const [{worldLook},{createDestruction},{worldView},{ROCKET},{matterOf}]=await Promise.all([at('render/world-look.js'),at('game/destruction/index.js'),at('game/core/world-view.js'),at('game/combat/weapon.js'),at('world/matter.js')]);
  const {materials,kinds}=worldLook({value:0},false);
  const box=kind=>{const b=new THREE.Box3();for (const p of kinds[kind].parts ?? [kinds[kind]]) {p.geometry.computeBoundingBox();b.union(p.geometry.boundingBox);}return b;};
  /** Where the foot of a thing stands out furthest: the blast is a metre from that, not from the reach of its arms. */
  const foot=(kind,b)=>{let at=null;const v=new THREE.Vector3();for (const p of kinds[kind].parts ?? [kinds[kind]]) {const q=p.geometry.attributes.position;for (let i=0;i<q.count;i++) {v.fromBufferAttribute(q,i);if (v.y<b.min.y+2 && (!at || v.x>at.x+1e-3)) at=v.clone();}}return at;};
  const noop=()=>{},effects=new Proxy({particles:{map:null,drop:noop,wind:{x:0,z:0}},debris:{},decals:{add:noop,clear:noop},wounds:null},{get:(o,k)=>k in o?o[k]:noop});
  /** weapon: 'rocket' at `gap` metres from the piece's side, low down; shots of them, seconds after. */
  function shoot(kind,{gap=1,shots=1,seconds=10,matter=null,back=false}={}) {
    const b=box(kind),size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),f=foot(kind,b),data=new Float32Array([100-c.x,-b.min.y,100-c.z,0,1,1,1,0,1,1,1,0]);
    const tile={key:'0,0',bounds:[0,0,256,256],packets:[],meshes:[],instances:[{kind,count:1,data}],colliders:[],meta:{},group:{children:[]}},scene=new THREE.Scene();
    const flat={y:0,nx:0,ny:1,nz:0,surface:'ground'},source={epoch:1,materials,tiles:new Map([['0,0',tile]]),instancer:{prototypes:kinds,dirty:new Set(),fresh:new Set()},tileAt:()=>tile,groundAt:()=>flat,waterAt:()=>null,colliders:()=>tile.colliders.filter(q=>!q.gone)};
    const world=worldView(source);
    world.solids.update(100,100,true);
    if (matter) for (const q of tile.colliders) q.material=matter;
    const destruct=createDestruction({scene,world,effects,events:{emit:noop,on:noop},renderer:null,camera:{position:new THREE.Vector3(100,2,90)},undo:back}),stood=tile.colliders.length;
    const run=s=>{for (let k=0;k<s*30;k++) destruct.update(1/30);};
    run(.2);
    let mark=back?destruct.mark():null,torn=0;
    for (let k=0;k<shots;k++) {destruct.blast(100-c.x+f.x+gap,Math.min(1.2,size.y*.5),100-c.z+f.z,ROCKET,'rocket');run(k===shots-1?seconds:2);if (back && !k && shots>1) {mark=destruct.mark();torn=destruct.bursts.left[0]?.stay.length ?? 0;}}
    if (back) {destruct.back(mark);run(.5);}
    const whole=Math.hypot(size.x,size.y,size.z),shown=Boolean(data[4]),list=destruct.bodies.list.map(o=>{const a=[0,1,2].map(i=>Math.abs(new THREE.Vector3(i===0?o.half.x:0,i===1?o.half.y:0,i===2?o.half.z:0).applyQuaternion(o.q).y));
      return {share:o.half.length()*2/whole,moved:o.p.distanceTo(o.from),low:o.mode==='hinge'?0:o.p.y-a[0]-a[1]-a[2],held:Boolean(o.held),rest:o.rest,mode:o.mode,angle:o.angle ?? 0,name:o.pool.name};});
    const most=Math.max(0,...list.map(o=>o.share)),big=list.filter(o=>o.share>.75),stay=big.filter(o=>o.mode!=='hinge' && o.moved<Math.max(.6,whole*.25)),hinge=list.find(o=>o.mode==='hinge'),fallen=[...destruct.wreck.handles].reduce((s,h)=>s+h.count,0);
    const rest=destruct.bursts?.left ?? [],area=list=>list.reduce((s,q)=>s+q.area,0),all=area(destruct.bursts?.now(kind,matterOf(kind,matter))?.pieces ?? []),left=rest.length?area(rest.flatMap(q=>q.stay.map(n=>n.q)))/all:0;
    let what=shown?'stands':left>.7?'broken near the blast':left?'half left':!list.length?(fallen?'apart':'gone'):hinge && list.length<4?(hinge.angle>.9?'over':'leaning'):list.length===1 && !fallen?'thrown whole':stay.length?'in parts but stands':list.some(o=>o.held)?'half left':'apart';
    const out={kind,size:[size.x,size.y,size.z].map(v=>+v.toFixed(2)),matter:matterOf(kind,matter),what,pieces:list.length+fallen,left:+left.toFixed(2),largest:+most.toFixed(2),hanging:list.filter(o=>o.rest && !o.held && o.low>.35).length,far:+Math.max(0,...list.map(o=>o.moved)).toFixed(1),bodies:tile.colliders.filter(q=>!q.gone && q.kind!=='rubble').length+'/'+stood,...back && {again:(destruct.bursts.left[0]?.stay.length ?? 0)===torn,seen:destruct.bursts.left.every(q=>q.handle.meshes.every(m=>m.visible))}};
    destruct.dispose();
    return out;
  }
  return {kinds,box,shoot,height:kind=>box(kind).max.y-Math.min(0,box(kind).min.y)};
}
export const counted=(ground,{vehicles=false}={})=>Object.keys(ground.kinds).filter(k=>!LEFT_OUT.test(k) && (vehicles || !VEHICLE.test(k)) && ground.height(k)>.5);

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const args=process.argv.slice(2),k=args.indexOf('--src'),src=k>=0?pathToFileURL(resolve(args.splice(k,2)[1])+'/'):undefined;
  const ground=await provingGround(src),list=[];
  for (const kind of counted(ground)) try {list.push(ground.shoot(kind));} catch (e) {list.push({kind,what:'error '+e.message});if (list.filter(o=>/^error/.test(o.what)).length<3) console.log(kind,e.stack);}
  const by={};
  for (const o of list) (by[o.what]??=[]).push(o.kind);
  for (const [w,l] of Object.entries(by)) console.log(`${w} (${l.length}): ${l.join(' ')}`);
  console.log('hanging:',list.filter(o=>o.hanging).map(o=>o.kind+':'+o.hanging).join(' ') || 'none');
  if (args[0]) writeFileSync(args[0],JSON.stringify(list,null,1).replace(/\n {2}/g,' ').replace(/\n }/g,' }'));
}
