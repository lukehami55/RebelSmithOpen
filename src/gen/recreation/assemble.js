// Assemble: recipes to packets. Shared by the recreation and yard kits.
import {stripeCoordinates} from '../golf/mowing.js';
import {asphaltTone} from '../roads/pavement.js';
import {FINISHES,finishOf} from './palette.js';
import {playWear} from './play-wear.js';
import {Build,Fabric,Paint} from './builder.js';
import {buildFence} from './build-fence.js';
import {buildBorder,buildDock,buildPool} from './build-edges.js';
import {circleRing,makeFrame} from './geometry.js';
import {buildLip} from '../golf/lip.js';
import {poolShell} from '../water/pools.js';

class Rows {
  constructor() {this.kinds=new Map();}
  add(p,y) {
    if (!this.kinds.has(p.kind)) this.kinds.set(p.kind,[]);
    const t=p.tint?tintOf(p.tint):[1,1,1];
    this.kinds.get(p.kind).push(p.x,y,p.z,p.yaw ?? 0,p.sx ?? 1,p.sy ?? 1,p.sz ?? 1,p.variant ?? 0,t[0],t[1],t[2],p.extra ?? 0);
  }
  packets() {return [...this.kinds].map(([kind,d])=>({kind,count:d.length/12,data:new Float32Array(d)}));}
}
const FENCE_STUFF={wood:'wood',picket:'wood',rail:'wood',vinyl:'wood',block:'brick'};
const SOIL=FINISHES['infield-tan'].rgb;
const tintOf=t=>typeof t==='string'?finishOf(t).rgb.map((v,k)=>v/SOIL[k]):t;

/** Pieces that hang in the air or are too small to hit. */
const HOLLOW=/^(play\.(arch|rail|panel|roof|climb|slide|bridge|posts|firePole|shadeSail)|sport\.(net|flatNet|flatBand|soccerNet|lacrosseNet|hockeyNet|dugoutNet|gateNet|netBand|centreStrap|base|mound|flag|cornerFlag|pylon|stake)|golf\.(teeMarker|rake|puttFlag|discTee)|site\.(poolLadder|handRail|umbrella))/;

/** What a piece is made of, for destruction. */
const STUFF=[[/^yard\.(shed|playset|gardenBed)|^site\.(picnicTable|bench|shelter|parkSign)|sandbox|balanceBeam/,'wood'],[/grill|firePit|fountain|skate|tableTennis/,'concrete']];
const stuffOf=kind=>STUFF.find(([r])=>r.test(kind))?.[1] ?? 'metal';

export function assemble(recipes,tile) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,rows=new Rows(),build=new Build(),fabric=new Fabric(),paint=new Paint(tile),colliders=[],meshes=[],meta={};
  const level=ring=>ring.reduce((sum,[x,z])=>sum+tile.height(x,z),0)/ring.length;
  let owner='',count=0,home=null;
  const put=p=>{
    count++;
    if (!(home ?? own(...(p.home ?? [p.x,p.z])))) return;
    const ground=p.y ?? tile.height(p.x,p.z),y=ground+(p.dy ?? 0);
    rows.add(p,y);
    // One id for everything that falls together: a whole play structure, a goal and its net, a bench.
    const id=p.follows?null:`${owner}:${p.id ?? count}`,material=stuffOf(p.kind);
    if (p.frame) {
      // A goal is two posts and a bar, open in between.
      const f=makeFrame(p.x,p.z,Math.cos(p.yaw),-Math.sin(p.yaw));
      for (const [u0,u1,y0,y1] of [[-p.hu-.07,-p.hu+.07,-.3,p.h],[p.hu-.07,p.hu+.07,-.3,p.h],[-p.hu,p.hu,p.h-.14,p.h+.06]]) colliders.push({type:'prism',kind:p.kind,id,material,ring:f.rect(u0,-.07,u1,.07),y0:ground+y0,y1:ground+y1});
      return;
    }
    if (HOLLOW.test(p.kind)) return;
    if (p.colliderRing) {
      colliders.push({type:'prism',kind:p.kind,id,material,ring:p.colliderRing,y0:y+p.clearBelow,y1:y+p.h});
    } else if (p.box && !p.open) {
      const f=makeFrame(p.x,p.z,Math.cos(p.yaw ?? 0),-Math.sin(p.yaw ?? 0));
      colliders.push({type:'prism',kind:p.kind,id,material,ring:f.rect(-p.box[0],-p.box[1],p.box[0],p.box[1]),y0:ground-.3,y1:ground+(p.h ?? 1)});
    } else {
      const r=p.r ?? (p.open?0:.15);
      // Round things a blast can take need an outline to find their instances by.
      if (r) colliders.push(r<1.2?{type:'prism',kind:p.kind,id,material,ring:circleRing(p.x,p.z,r*1.05,8),y0:ground-.3,y1:ground+(p.h ?? 1)}:{type:'cylinder',kind:p.kind,id,material,x:p.x,z:p.z,r,y0:ground-.3,y1:ground+(p.h ?? 1)});
    }
  };
  for (const recipe of recipes) {
    meta[recipe.kind]=(meta[recipe.kind] ?? 0)+1;
    owner=`r:${recipe.kind}:${recipe.id}`;count=0;
    // A thing planned from what one tile alone has read is built by that tile alone, wherever its pieces lie.
    home=recipe.home?own(...recipe.home):null;
    for (const item of recipe.paint) paint.add(item);
    if (recipe.kind==='playground') playWear(recipe,paint);
    for (const run of home===false?[]:recipe.fences) {
      const runId=`f:${recipe.kind}:${recipe.id}:${recipe.fences.indexOf(run)}`;
      buildFence(run,{build,fabric,tile,whole:home,id:runId,collide:(ring,y0,y1,id)=>colliders.push({type:'prism',kind:'fence',id,material:FENCE_STUFF[run.style] ?? 'metal',ring,y0,y1})});
      for (const g of run.gates) {
        const dx=g.b[0]-g.a[0],dz=g.b[1]-g.a[1],l=Math.hypot(dx,dz),open=.5,yaw=Math.atan2(-dz,dx)+open;
        if (run.style==='chain' && l<1.8) for (const kind of ['sport.gate','sport.gateNet']) put({kind,x:g.a[0],z:g.a[1],yaw,variant:run.colour==='black'?kind==='sport.gate'?8:4:kind==='sport.gate'?11:0,r:0});
      }
    }
    for (const ring of recipe.lips ?? []) buildLip(ring,{build,tile,own});
    for (const b of recipe.borders ?? []) buildBorder(b,{build,tile});
    for (const pool of recipe.pools ?? []) {
      const water=level(pool.ring),packet=buildPool(pool,{build,tile,level:water});
      if (packet) {const solid=poolShell(pool,tile,water);meshes.push(packet,solid.mesh);colliders.push(...solid.colliders);}
    }
    if (recipe.dock) buildDock(recipe.dock,{build,tile,pieces:recipe.pieces});
    // A build may hand back packets of its own (things that must not cast shadows, say).
    const extra=recipe.build?.({build,fabric,tile,own,put,meta,collide:(q,id)=>colliders.push({...q,id:`${owner}:${id}`})});
    if (extra) meshes.push(...[extra].flat().filter(Boolean));
    for (const q of recipe.solids ?? []) {const c=q.ring[0];if (own(...c)) colliders.push({type:'prism',kind:q.material==='net'?'net':recipe.kind,id:`${owner}:${q.id}`,material:q.material,ring:q.ring,y0:tile.height(...c)+(q.lift ?? -.4),y1:tile.height(...c)+q.h});}
    for (const p of recipe.pieces) put(p);
  }
  meshes.push(build.packet(),fabric.packet(),paint.packet());
  return {meshes:meshes.filter(Boolean),instances:rows.packets(),colliders,meta};
}

/** Colour and uv arrays for a recSurface packet: gamma-2 bytes and (pattern, seed) per vertex. */
export function surfaceAttributes(finish,count,seed=0,position=null) {
  // 'fairway@45' is a fairway mown along 45 degrees.
  const [name,turn,...profile]=String(finish).split('@'),{rgb,code}=finishOf(name==='soil'?finish:name) ?? FINISHES.concrete;
  if (turn!==undefined && name!=='soil') seed=Number(turn)*Math.PI/180;
  const tone=name==='recess'?asphaltTone(Number(turn)/100):0;
  const albedo=tone?[tone,tone*.963,tone*.873]:rgb;
  const color=new Uint8Array(count*3),uv=new Float32Array(count*2);
  for (let i=0;i<count;i++) {
    for (let k=0;k<3;k++) color[i*3+k]=Math.round(Math.sqrt(albedo[k])*255);
    uv[i*2]=tone?20:code;uv[i*2+1]=seed;
  }
  if (name==='fairway' && position && profile.length>=8) stripeCoordinates([turn,...profile],position,uv,color,FINISHES['golf-rough'].rgb);
  return {color,uv};
}
