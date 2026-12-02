// Assemble: recipes to packets. Shared by the recreation and yard kits.
import {FINISHES} from './palette.js';
import {Build,Fabric,Paint} from './builder.js';
import {buildFence} from './build-fence.js';
import {buildBorder,buildDock,buildPool} from './build-edges.js';
import {makeFrame} from './geometry.js';

class Rows {
  constructor() {this.kinds=new Map();}
  add(p,y) {
    if (!this.kinds.has(p.kind)) this.kinds.set(p.kind,[]);
    const t=p.tint?tintOf(p.tint):[1,1,1];
    this.kinds.get(p.kind).push(p.x,y,p.z,p.yaw ?? 0,p.sx ?? 1,p.sy ?? 1,p.sz ?? 1,p.variant ?? 0,t[0],t[1],t[2],p.extra ?? 0);
  }
  packets() {return [...this.kinds].map(([kind,d])=>({kind,count:d.length/12,data:new Float32Array(d)}));}
}
const SOIL=FINISHES['infield-tan'].rgb;
const tintOf=t=>typeof t==='string'?FINISHES[t].rgb.map((v,k)=>v/SOIL[k]):t;

/** Pieces that hang in the air or are too small to hit. */
const HOLLOW=/^(play\.(arch|rail|panel|roof|climb|slide|bridge|posts|firePole|shadeSail)|sport\.(net|soccerNet|lacrosseNet|dugoutNet|gateNet|netBand|centreStrap|base|mound|flag|teeMarker)|site\.(poolLadder|handRail|umbrella))/;

export function assemble(recipes,tile) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,rows=new Rows(),build=new Build(),fabric=new Fabric(),paint=new Paint(tile),colliders=[],meshes=[],meta={};
  const level=ring=>ring.reduce((sum,[x,z])=>sum+tile.height(x,z),0)/ring.length;
  const put=p=>{
    if (!own(p.x,p.z)) return;
    const ground=p.y ?? tile.height(p.x,p.z),y=ground+(p.dy ?? 0);
    rows.add(p,y);
    if (p.kind.startsWith('play.') && p.kind!=='play.deck' && HOLLOW.test(p.kind) || HOLLOW.test(p.kind)) return;
    if (p.box && !p.open) {
      const f=makeFrame(p.x,p.z,Math.cos(p.yaw ?? 0),-Math.sin(p.yaw ?? 0));
      colliders.push({type:'prism',kind:p.kind,ring:f.rect(-p.box[0],-p.box[1],p.box[0],p.box[1]),y0:ground-.3,y1:ground+(p.h ?? 1)});
    } else {
      const r=p.r ?? (p.open?0:.15);
      if (r) colliders.push({type:'cylinder',kind:p.kind,x:p.x,z:p.z,r,y0:ground-.3,y1:ground+(p.h ?? 1)});
    }
  };
  for (const recipe of recipes) {
    meta[recipe.kind]=(meta[recipe.kind] ?? 0)+1;
    for (const item of recipe.paint) paint.add(item);
    for (const run of recipe.fences) {
      buildFence(run,{build,fabric,tile,collide:(ring,y0,y1)=>colliders.push({type:'prism',kind:'fence',ring,y0,y1})});
      for (const g of run.gates) {
        const dx=g.b[0]-g.a[0],dz=g.b[1]-g.a[1],l=Math.hypot(dx,dz),open=.5,yaw=Math.atan2(-dz,dx)+open;
        if (run.style==='chain' && l<1.8) for (const kind of ['sport.gate','sport.gateNet']) put({kind,x:g.a[0],z:g.a[1],yaw,variant:run.colour==='black'?kind==='sport.gate'?8:4:kind==='sport.gate'?11:0,r:0});
      }
    }
    for (const b of recipe.borders ?? []) buildBorder(b,{build,tile});
    for (const pool of recipe.pools ?? []) {const packet=buildPool(pool,{build,tile,level:level(pool.ring)});if (packet) meshes.push(packet);}
    if (recipe.dock) buildDock(recipe.dock,{build,tile,pieces:recipe.pieces});
    recipe.build?.({build,fabric,tile,own,put});
    for (const p of recipe.pieces) put(p);
  }
  meshes.push(build.packet(),fabric.packet(),paint.packet());
  return {meshes:meshes.filter(Boolean),instances:rows.packets(),colliders,meta};
}

/** Colour and uv arrays for a recSurface packet: gamma-2 bytes and (pattern, seed) per vertex. */
export function surfaceAttributes(finish,count,seed=0) {
  const {rgb,code}=FINISHES[finish] ?? FINISHES.concrete,color=new Uint8Array(count*3),uv=new Float32Array(count*2);
  for (let i=0;i<count;i++) {
    for (let k=0;k<3;k++) color[i*3+k]=Math.round(Math.sqrt(rgb[k])*255);
    uv[i*2]=code;uv[i*2+1]=seed;
  }
  return {color,uv};
}
