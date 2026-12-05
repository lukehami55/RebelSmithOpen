// What lies loose on open ground where the world stands nearly empty: field stones and dry brush, by one rule for every
// place. Where there are things to break already, and on anything made or mown, there are none. The same spot always has
// the same ones.
import * as THREE from 'three';
import {hashPoint,rng} from '../../core/rng.js';
import {brushSize,stoneSize} from './size.js';

const CELL=16,FAR=270,EACH=9,FEW=6,ABOUT=42,CAP=7200;
// Cover classes of the grass kit that are open country: bare, rough, woodland, desert, crop, dry turf, uncut, edge.
const OPEN=new Set([0,2,3,4,5,6,7,8]);

/** Widths of stones: mostly small, now and then a boulder. Pure. */
export const stoneWidth=u=>Math.min(4.6,.18*Math.pow(Math.max(1e-4,1-u),-.85));
/** What lies in a cell: [{stone,x,z,size,yaw,tone,squat}], before anything is known of the ground. Pure. */
export function cellOf(i,j) {
  const random=rng(hashPoint(i*CELL,j*CELL,41)),out=[],n=Math.floor(EACH*(.5+random()));
  for (let k=0;k<n;k++) {
    const stone=random()<.6;
    out.push({stone,x:(i+random())*CELL,z:(j+random())*CELL,size:stone?stoneWidth(random()):.35+.75*random()**1.6,yaw:random()*6.283,tone:.8+.4*random(),squat:.55+.3*random()});
  }
  return out;
}

function stoneShape() {
  const g=new THREE.IcosahedronGeometry(.5,1),p=g.attributes.position;
  for (let k=0;k<p.count;k++) {
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k),h=Math.sin(Math.round(x*40)*12.9+Math.round(y*40)*78.2+Math.round(z*40)*37.7)*43758.5,f=.82+.3*(h-Math.floor(h));
    p.setXYZ(k,x*f,y*f,z*f);
  }
  g.computeVertexNormals();
  return g;
}
function brushShape() { // twigs curling out of a root
  const at=[],random=rng(77);
  for (let k=0;k<150;k++) {
    const a=random()*6.283,e=Math.acos(1-1.75*random()),r=.5*(.72+.28*random()),w=.011,bend=(random()-.5)*.9;
    let px=0,py=.16,pz=0;
    for (let s=1;s<=3;s++) {
      const t=s/3,b=a+bend*t,x=Math.sin(e)*Math.cos(b)*r*t,z=Math.sin(e)*Math.sin(b)*r*t,y=.16+Math.cos(e)*r*t*.9+.1*Math.sin(t*3.1),nx=-Math.sin(b)*w*(1.25-t),nz=Math.cos(b)*w*(1.25-t);
      at.push(px-nx,py,pz-nz,px+nx,py,pz+nz,x,y,z, px,py-w,pz,px,py+w,pz,x,y,z);
      px=x;py=y;pz=z;
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));
  g.computeVertexNormals();
  return g;
}

/** things(x,z,r): what the world itself has there. crowded(x,z,r,few): are there more than few, trees and buildings aside (the
 *  same answer, sooner)? */
export function createScatter({scene,view,things,crowded=(x,z,r,few)=>things(x,z,r).filter(e=>e.type!=='tree' && e.type!=='building').length>few}) {
  const world=view.source,cells=new Map(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),n=new THREE.Vector3(),t=new THREE.Quaternion(),colour=new THREE.Color();
  const make=(geometry,material,name)=>{
    const mesh=new THREE.InstancedMesh(geometry,material,CAP);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CAP*3).fill(1),3);
    Object.assign(mesh,{frustumCulled:false,castShadow:true,receiveShadow:true,count:0,name});
    scene.add(mesh);
    return {mesh,free:[],top:0};
  };
  const pools=[make(stoneShape(),new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),'loose stones'),make(brushShape(),new THREE.MeshStandardMaterial({roughness:1,side:THREE.DoubleSide}),'loose brush')];
  const spent=new Set();
  function put(o) {
    const pool=pools[o.stone?0:1];
    if (!pool.free.length && pool.top>=CAP) return;
    const k=o.slot=pool.free.length?pool.free.pop():pool.top++,tall=o.size*(o.stone?o.squat:.85);
    q.setFromAxisAngle(up,o.yaw);
    t.setFromUnitVectors(up,n.set(o.nx,o.ny,o.nz));
    m.compose(p.set(o.x,o.y+(o.stone?tall*.28:-.03),o.z),t.multiply(q),s.set(o.size,tall,o.size*(o.stone?.8:1)));
    pool.mesh.setMatrixAt(k,m);
    pool.mesh.setColorAt(k,o.stone?colour.setRGB(.52*o.tone,.46*o.tone,.385*o.tone):colour.setRGB(.36*o.tone,.28*o.tone,.16*o.tone));
    pool.mesh.count=pool.top;
    pool.mesh.instanceMatrix.needsUpdate=pool.mesh.instanceColor.needsUpdate=true;
  }
  function lift(o) {
    if (o.slot===undefined) return;
    const pool=pools[o.stone?0:1];
    m.makeScale(0,0,0);
    pool.mesh.setMatrixAt(o.slot,m);
    pool.mesh.instanceMatrix.needsUpdate=true;
    pool.free.push(o.slot);
    o.slot=undefined;
  }
  function fill(i,j) {
    const key=`${i},${j}`,x=(i+.5)*CELL,z=(j+.5)*CELL;
    if (!world.tileAt(x,z)) return false; // asked again when it stands
    const list=[];
    cells.set(key,list);
    if (crowded(x,z,ABOUT,FEW)) return true;
    cellOf(i,j).forEach((o,k)=>{
      if (spent.has(key+k)) return;
      const g=view.groundAt(o.x,o.z),c=g && !g.provisional && g.surface==='ground'?world.coverAt(o.x,o.z):null;
      if (!c || !OPEN.has(c.class) || g.ny<.8) return;
      const w=view.waterAt(o.x,o.z);
      if (w && w.y>g.y-.1) return;
      if (o.size>.6 && things(o.x,o.z,o.size).length) return;
      Object.assign(o,{y:g.y,nx:g.nx,ny:g.ny,nz:g.nz});
      const tall=o.size*(o.stone?o.squat*.78:.8);
      o.thing={...(o.stone?stoneSize(o.size):brushSize(o.size)),type:'loose',kind:o.stone?'stone':'brush',o,x:o.x,z:o.z,r:o.size*.45,reach:o.size*.5,y0:o.y-.1,y1:o.y+tall,tall,solid:o.stone && tall>.35,spent:false};
      o.key=key+k;
      put(o);
      list.push(o);
    });
    return true;
  }
  let cx=Infinity,cz=0,ring=0;
  return {
    /** Fills outward from a point for some milliseconds. */
    update(x,z,ms=1.2) {
      const i0=Math.floor(x/CELL),j0=Math.floor(z/CELL),most=Math.ceil(FAR/CELL);
      if (i0!==cx || j0!==cz) {
        cx=i0;cz=j0;ring=0;
        for (const [key,list] of cells) {
          const [i,j]=key.split(',').map(Number);
          if (Math.max(Math.abs(i-i0),Math.abs(j-j0))>most+3) {list.forEach(lift);cells.delete(key);}
        }
      }
      const end=performance.now()+ms;
      for (;ring<=most;ring++) {
        let all=true;
        for (let j=-ring;j<=ring;j++) for (let i=-ring;i<=ring;i+=Math.abs(j)===ring?1:Math.max(1,2*ring)) {
          if (cells.has(`${i0+i},${j0+j}`)) continue;
          if (performance.now()>end) {all=false;break;}
          fill(i0+i,j0+j);
        }
        if (!all) return false;
      }
      return true;
    },
    near(x,z,r,out) {
      for (let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++) for (let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)
        for (const o of cells.get(`${i},${j}`) ?? []) if (!o.thing.spent && (o.x-x)**2+(o.z-z)**2<(r+o.size)**2) out.push(o.thing);
    },
    take(thing) {spent.add(thing.o.key);lift(thing.o);},
    reset() {for (const list of cells.values()) list.forEach(lift);cells.clear();spent.clear();cx=Infinity;},
    get count() {let n=0;for (const l of cells.values()) n+=l.length;return n;},
  };
}
