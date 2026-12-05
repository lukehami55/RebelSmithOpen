// Buildings: windows, holes with ruined rooms behind them, sections that come away, porches and canopies that fall with
// their posts, charring, and the whole thing coming down into a heap of its own stuff.
import {belongings,findTriangles,inRing,keyOf,lift,merge,partTriangles,ringArea,ringGap} from '../../world/destruction.js';
import {cutHole,buildPocket,buildMound} from './walls.js';
import {panels,panelsIn} from './panels.js';
import {bulkOf,CORE as BACKS} from './stuff.js';
import {hashPoint,rng} from '../../core/rng.js';
import {clamp} from '../core/math.js';

const TOUGH={wood:.85,metal:.8,brick:1.25,glass:1.3,concrete:1.7},CUT={wood:1.25,metal:1.15,brick:1,glass:1.1,concrete:.85};
export const CHIP={wood:[.4,.34,.26],brick:[.3,.15,.11],concrete:[.36,.35,.33],metal:[.4,.4,.4],glass:[.33,.33,.34]};
const HOLES=60,FALLEN=10;

export const byMaterial=pieces=>{
  const map=new Map();
  for (const p of pieces) {const key=p.material+p.stride;if (!map.has(key)) map.set(key,[]);map.get(key).push(p);}
  return [...map.values()].map(merge);
};

export function createBuildings(ctx) {
  const {world,source,effects,events,patches,wreck,heap,ledger,ruin,groupOf,materialFor,erase,dirty,tileOf,timers,random:R,detail}=ctx,state=new Map(),dusts=[],r=(a,b)=>a+R()*(b-a);
  const fallen=[];
  let holes=0;

  /** The building a collider belongs to, with its health. */
  function buildingOf(c) {
    if (c.gone) return null;
    const tile=tileOf(c);
    if (!tile) return null;
    const id=keyOf(c);
    let b=state.get(id);
    if (b && b.tile===tile) return b;
    const s=(tile.meta?.buildings?.structures ?? []).find(q=>q.id===id);
    let ring=s?.ring ?? c.ring,base=s?.base ?? c.y0+1,roof=s?.roof ?? c.y1,box=s?.box;
    if (!ring) ring=Array.from({length:10},(_,k)=>[c.x+Math.cos(k/10*6.283)*c.r,c.z+Math.sin(k/10*6.283)*c.r]);
    const mine=tile.colliders.filter(q=>keyOf(q)===id);
    if (!box) box=mine.reduce((o,q)=>{for (const [x,z] of q.ring ?? [[q.x-q.r,q.z-q.r],[q.x+q.r,q.z+q.r]]) {o[0]=Math.min(o[0],x);o[2]=Math.min(o[2],z);o[3]=Math.max(o[3],x);o[5]=Math.max(o[5],z);}o[1]=Math.min(o[1],q.y0);o[4]=Math.max(o[4],q.y1);return o;},[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
    const area=ringArea(ring),height=Math.max(2,roof-base),material=s?.material ?? c.material ?? (area<280 && height<9?'wood':'concrete'),floors=s?.floors ?? Math.max(1,Math.round(height/3.2));
    const hp=560*Math.pow(clamp(area,12,9000)/150,.62)*Math.pow(height/5,.5)*(TOUGH[material] ?? 1),old=b;
    b={id,tile,ring,base,roof,box,area,height,material,floors,hp:old?.hp ?? hp,full:hp,holes:old?.holes ?? [],pockets:old?.pockets ?? [],windows:s?.windows ?? null,broken:old?.broken ?? new Set(),stage:old?.stage ?? 0,burning:old?.burning ?? 0,chars:old?.chars ?? [],colliders:mine,kind:s?.kind ?? 'building',colours:s?.colours ?? null,x:(box[0]+box[3])/2,z:(box[2]+box[5])/2,gone:false};
    state.set(id,b);
    return b;
  }
  const others=b=>(b.tile.meta?.buildings?.structures ?? []).filter(s=>s.id!==b.id && s.box[0]<b.box[3]+3 && s.box[3]>b.box[0]-3 && s.box[2]<b.box[5]+3 && s.box[5]>b.box[2]-3).map(s=>s.ring);
  const storeys=b=>{const out=[],h=b.height/b.floors;for (let k=1;k<b.floors+1;k++) out.push(b.base+h*k-.1);return out;};
  const roomOf=(b,ny)=>Math.min(Math.abs(ny)>.6?1.5:b.height>9?2.2:1.5,Math.sqrt(b.area)*.3);
  function pocketFor(b,hole,seed,quiet) {
    const pocket=buildPocket(hole,b.material,{depth:roomOf(b,hole.n[1]),floors:storeys(b),seed,charred:quiet?.4:.35},ruin);
    groupOf(b.tile.key).add(pocket);
    b.pockets.push(pocket);
  }

  /** Break open a wall or roof at a point. */
  function open(b,x,y,z,nx,ny,nz,size,{seed=hashPoint(x,z,Math.round(y*4)),quiet=false,push=3}={}) {
    if (b.gone || holes>=HOLES) return false;
    for (const h of b.holes) if (Math.hypot(h.x-x,h.y-y,h.z-z)<Math.max(h.rx,size)*.8) return false;
    const wide=size*(CUT[b.material] ?? 1),flat=Math.abs(ny)>.6,rx=wide,ry=flat?wide:wide*.86;
    // Never below the floor line: a hole at the foot of a wall would open the ground.
    if (!flat) y=Math.max(y,b.base+ry*.72);
    const depth=flat?.8:Math.min(.9,.5+size*.12),hole=cutHole({tile:b.tile,id:b.id,patches,x,y,z,nx,ny,nz,rx,ry,depth,seed});
    if (!hole || !hole.solid) return false;
    holes++;
    b.holes.push({x,y,z,nx,ny,nz,rx,ry,depth,seed});
    pocketFor(b,hole,seed,quiet);
    effects.decals.clear((px,py,pz)=>Math.hypot(px-x,py-y,pz-z)<Math.max(rx,ry)*.95);
    if (!quiet) {
      fling(b,hole,nx,ny,nz,push);
      effects.masonry(x,y,z,nx,ny,nz,size,b.material,hole.tone && hole.tone.map((v,k)=>v*.55+(CHIP[b.material] ?? CHIP.concrete)[k]*.45),Math.round((6+size*5)*detail));
      for (let k=0;k<(b.material==='wood'?1:4);k++) {const a=R()*6.283,d=Math.max(rx,ry)*r(1,1.5),u=hole.u,v=hole.v;effects.decals.add('chip',x+u[0]*Math.cos(a)*d+v[0]*Math.sin(a)*d,y+u[1]*Math.cos(a)*d+v[1]*Math.sin(a)*d,z+u[2]*Math.cos(a)*d+v[2]*Math.sin(a)*d,nx,ny,nz,r(.5,1.1)*Math.min(1.6,size*.6),R()*6.3);}
      if (!flat) effects.decals.add('soot',x+nx*.02,y+ry*1.4,z+nz*.02,nx,ny,nz,rx*2.6,0,{upright:true,tall:1.35,lift:.035});
      ctx.release(x,y,z,Math.max(rx,ry));
    }
    dirty();
    return true;
  }
  const groundCache=base=>{ // ground heights on a metre lattice, asked for once
    const memo=new Map(),at=(i,j)=>{const k=i*65536+j;let v=memo.get(k);if (v===undefined) memo.set(k,v=world.groundAt(i,j,base+1)?.y ?? base-.3);return v;};
    return (x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,c=z-j;return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-c)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*c;};
  };
  const tonesOf=b=>({wall:(b.colours?.wall ?? [.45,.43,.4]).map(v=>v*.8),roof:(b.colours?.roof ?? [.16,.15,.15]).map(v=>v*.9)});
  /** The bits cut from a hole fall out of it and lie at its foot. */
  function fling(b,hole,nx,ny,nz,push) {
    const clusters=panels(byMaterial(hole.fallen),{cell:b.material==='brick' || b.material==='concrete'?.55:.8,seed:hole.fallen.length,limit:2600}),ground=groundCache(b.base),flat=Math.abs(ny)>.6,span=Math.max(hole.rx,hole.ry);
    wreck.add(clusters,{materialFor,ruin,ground,random:R,parent:groupOf(b.tile.key),core:BACKS[b.material] ?? BACKS.concrete,stuff:b.material,tones:tonesOf(b),extra:Math.round((5+span*9)*detail),
      where:k=>{const a=k()*6.283,d=Math.sqrt(k())*.9;return [0,1,2].map(i=>[hole.x,hole.y,hole.z][i]+hole.u[i]*Math.cos(a)*hole.rx*d+hole.v[i]*Math.sin(a)*hole.ry*d-hole.n[i]*k()*.3);},
      move(c,k) {
        const fall=Math.sqrt(Math.max(.1,(c.c[1]-b.base)*.2)),out=flat?0:.35+push*fall*.28*(.25+k()),in2=!flat && k()<.22?-1:1,a=k()*6.283,s=flat?k()*span*1.1:k()*.8;
        return {x:c.c[0]+nx*out*in2+Math.cos(a)*s,z:c.c[2]+nz*out*in2+Math.sin(a)*s,start:k()*.09,vy:.6+k()*push*.55,spin:.7+k(),lean:.6,sink:.1};
      }});
  }
  /** Blow out windows near a point. */
  function windows(b,x,y,z,reach) {
    const w=b.windows;
    let heard=0;
    if (!w?.length) return 0;
    for (let k=0;k<w.length;k+=3) {
      if (b.broken.has(k)) continue;
      const d=Math.hypot(w[k]-x,w[k+1]-y,w[k+2]-z);
      if (d>reach || R()>1.25-d/reach) continue;
      b.broken.add(k);
      if (b.broken.size>90) return heard;
      const n=wallNormal(b,w[k],w[k+2]);
      if (b.holes.some(h=>Math.hypot(h.x-w[k],h.y-w[k+1],h.z-w[k+2])<h.rx+.6)) continue;
      effects.decals.add('broken',w[k],w[k+1],w[k+2],n[0],0,n[1],b.height>12?1.5:1.15,0,{upright:true,tall:1.15,lift:.05});
      if (heard++<7) effects.glass(w[k],w[k+1],w[k+2],n[0],0,n[1],1.1,9);
    }
    if (heard) events.emit('glass',{x,y,z,n:heard});
    return heard;
  }
  function wallNormal(b,x,z) {
    let best=Infinity,n=[0,1];
    for (let i=0,j=b.ring.length-1;i<b.ring.length;j=i++) {
      const p=b.ring[j],q=b.ring[i],ux=q[0]-p[0],uz=q[1]-p[1],l=ux*ux+uz*uz || 1,t=clamp(((x-p[0])*ux+(z-p[1])*uz)/l,0,1),d=Math.hypot(x-p[0]-ux*t,z-p[1]-uz*t);
      if (d<best) {
        best=d;
        const s=Math.sqrt(l);
        n=[uz/s,-ux/s];
        if (inRing(b.ring,p[0]+ux*.5+n[0]*.3,p[1]+uz*.5+n[1]*.3)) n=[-n[0],-n[1]];
      }
    }
    return n;
  }
  /** Damage to a building at a point. Returns true when it came down. */
  function hurt(b,amount,{x,y,z,nx=0,ny=0,nz=0,weapon='rocket',size=0,reach=0,direct=false}) {
    if (b.gone) return false;
    b.hp-=amount;
    // One blow that brings it all down does not also cut holes in it first.
    const falls=b.hp<=0 && weapon!=='bullet' && standsTo(b);
    if (falls) {collapse(b,x,y,z,weapon);return true;}
    if (reach) windows(b,x,y,z,reach);
    if (size && direct) open(b,x,y,z,nx,ny,nz,size,{push:weapon==='car'?2:4});
    const left=b.hp/b.full,big=b.area>700 || b.height>11;
    if (direct && size) for (const [k,at] of [[1,.72],[2,.46],[3,.22]]) if (left<at && b.stage<k) { // a section comes away, and the roof over it
      b.stage=k;
      const grow=big?clamp(3.2+b.height*.12+k,3.4,7.5):1.35+k*.45,up=Math.abs(ny)>.6?0:r(1,2.5);
      open(b,x,Math.min(b.roof-.6,y+up+grow*.5),z,nx,ny,nz,grow,{push:2.2});
      if (!big && Math.abs(ny)<.6 && world.raycast) {
        const top=world.raycast(x-nx*1.4,b.roof+9,z-nz*1.4,0,-1,0,12+b.height,{posts:false,ground:false});
        if (top?.triangle && top.ny>.3 && top.y>b.base+2) open(b,top.x,top.y,top.z,top.nx,top.ny,top.nz,grow*.9,{push:.6});
      }
      cloud(b.x,b.base,b.z,[[x-3,z-3],[x+3,z-3],[x+3,z+3],[x-3,z+3]],b.material,1.2,y);
    }
    if (weapon!=='car' && weapon!=='bullet' && weapon!=='fire' && left<.62 && (b.burning ?? 0)<3 && R()<.8) {
      const h=b.holes[b.holes.length-1];
      if (h) ctx.fireInHole(b,h);
    }
    if (b.hp>0) return false;
    if (weapon==='bullet') {b.hp=1;return false;}
    b.hp=b.full*.04; // burns, but stands
    return false;
  }
  /** Is it small enough to be taken apart? */
  const standsTo=b=>b.area*b.height<=90000 && b.tile.packets.reduce((s,p)=>s+(partTriangles(p,b.id)?.length ?? 0),0)<=70000;
  /** Dust that boils up around a footprint for a while. */
  function cloud(x,y,z,ring,material,seconds,top,big=1) {dusts.push({x,y,z,ring,material,left:seconds,seconds,clock:0,top,big});}

  /** Everything of a building comes down. The sums are spread over a few frames; it stands until they are done. */
  // push: something solid goes through it: {x,z} where it enters, {dx,dz,speed} its way, {y,r,h} its middle and half its size.
  function collapse(b,x,y,z,weapon,push=null) {
    if (b.gone) return;
    b.gone=true;
    ctx.jobs.push(falling(b,x,y,z,weapon,push));
  }
  function* falling(b,x,y,z,weapon,push) {
    const tile=b.tile,reach=Math.hypot(b.box[3]-b.box[0],b.box[5]-b.box[2])/2,own=belongings(tile,b.id,{ring:b.ring,box:[b.box[0]-1.6,b.box[1]-.5,b.box[2]-1.6,b.box[3]+1.6,Math.max(b.box[4],b.roof)+7,b.box[5]+1.6],others:others(b)});
    // push.detail (0..1]: a share of the pieces, for one seen only from far off (a giant disc's eye stands well back); push.far:
    // metres the eye stands off, past which close detail has already dithered away and does not come down.
    const pieces=[],random=rng(hashPoint(b.x,b.z,7)),wood=b.material==='wood',w=b.windows,fine=push?.detail ?? 1;
    yield;
    const around=ctx.before(b.x,b.z,reach+3);
    yield;
    for (const {packet,triangles} of own.packets) {
      // Close detail that is only ever seen from near is worth its triangles only on small buildings.
      // Panes already out do not come back for the fall.
      const broke=packet.material==='bldgOpening' && b.broken.size?triangles.filter(t=>{const p=packet.position,q=packet.index[t*3]*3;for (const k of b.broken) if (Math.hypot(p[q]-w[k],p[q+1]-w[k+1],p[q+2]-w[k+2])<1.1) return false;return true;}):triangles;
      if (broke.length && (!packet.fade || triangles.length<1500 && !(push?.far>packet.fade[1]))) pieces.push(lift(packet,broke));
      yield;
    }
    pieces.push(...patches.strip(tile,(px,py,pz)=>py>b.box[1]-1 && ringGap(b.ring,px,pz)<1.4));
    // How it lies: bulk of what it was made of, deepest in the middle, then piece by piece.
    const span=Math.sqrt(b.area),ground=groundCache(b.base),volume=b.area*b.floors*(bulkOf[b.material] ?? .28)*(b.height/b.floors>4?1.3:1),pile=clamp(volume/b.area*1.15,.28,5.5),inner=Math.max(1.2,span*.36),salt=random()*100;
    const noise=(px,pz)=>{const s=Math.sin(Math.floor(px*.7)*127.1+Math.floor(pz*.7)*311.7+salt)*43758.5453;return s-Math.floor(s);};
    const lay=(px,pz)=>{const g=ringGap(b.ring,px,pz);let d=0;if (g===0) {let e=Infinity;for (let i=0,j=b.ring.length-1;i<b.ring.length;j=i++) {const p=b.ring[j],q=b.ring[i],ux=q[0]-p[0],uz=q[1]-p[1],l=ux*ux+uz*uz || 1,t=clamp(((px-p[0])*ux+(pz-p[1])*uz)/l,0,1);e=Math.min(e,Math.hypot(px-p[0]-ux*t,pz-p[1]-uz*t));}d=.42+.58*clamp(e/inner,0,1);} else d=.42*clamp(1-g/(1.2+pile*.9),0,1);return d*pile*.62*(.72+.5*noise(px,pz));};
    heap.lay(b.box[0]-4,b.box[2]-4,b.box[3]+4,b.box[5]+4,lay);
    const skin=2*(b.box[3]-b.box[0]+b.box[5]-b.box[2])*b.height+b.area*1.2,most=Math.round((b.height>13?400:wood?300:380)*Math.min(1.3,detail)*fine),cell=clamp(Math.sqrt(skin/most),.9,3.4);
    const clusters=yield* panelsIn(byMaterial(pieces),{cell,seed:Math.round(salt*10),limit:16000});
    const tall=b.height>13,hitY=clamp(y,b.base+1,b.roof),last=tall?Math.sqrt(2*Math.max(2,hitY-b.base)/5.4)+.6:1.1+span*.03;
    const handle=yield* wreck.addIn(clusters,{materialFor,ruin,ground,random,parent:groupOf(tile.key),core:BACKS[b.material] ?? BACKS.concrete,stuff:b.material,tones:tonesOf(b),
      extra:Math.round(clamp(b.area*Math.min(3,b.floors)*(wood?1.2:1.8),150,tall?700:wood?460:620)*Math.min(1.25,detail)*fine),
      where(k) {let px=b.x,pz=b.z;for (let n=0;n<12;n++) {px=b.box[0]+k()*(b.box[3]-b.box[0]);pz=b.box[2]+k()*(b.box[5]-b.box[2]);if (inRing(b.ring,px,pz)) break;}return [b.x+(px-b.x)*.8,b.base+.3+Math.pow(k(),.8)*b.height*.6,b.z+(pz-b.z)*.8];},
      move(c,k) {
        const [px,py,pz]=c.c,ox=px-b.x,oz=pz-b.z,ol=Math.hypot(ox,oz) || 1,h01=clamp((py-b.base)/b.height,0,1.4),dx=px-x,dy=py-y,dz=pz-z,d=Math.hypot(dx,dy,dz) || 1,near=weapon==='car' || weapon==='fire'?0:clamp(1-d/(span*.45+4),0,1),n=c.face?.n,wall=n && Math.abs(n[1])<.5;
        let tx=px,tz=pz;
        if (wall) { // a wall goes over: out, or in on top of the floors
          const out=k()<.58?1:-1,len=(py-b.base)*(out>0?.2+.5*k():.3+.45*k())*Math.min(1,9/b.height)+.25;
          tx+=n[0]*len*out;tz+=n[2]*len*out;
        } else {const pull=c.loose?.1*k():.16*k();tx-=ox*pull;tz-=oz*pull;}
        const kick=near*near*(wood?5.5:3.8)*(.4+.8*k());
        tx+=dx/d*kick+(k()-.5)*(1.1+h01);tz+=dz/d*kick+(k()-.5)*(1.1+h01);
        let start=tall?(py>=hitY?k()*.22:Math.sqrt(2*(hitY-py)/5.4)+k()*.18):Math.max(0,.05+d*.052+(wall?k()*.3:.2+k()*.16)-near*.2),lift=0;
        if (push) { // what stands in its way is thrown ahead of it and aside; the rest comes down as it passes
          const ax=px-push.x,az=pz-push.z,along=ax*push.dx+az*push.dz,off=-ax*push.dz+az*push.dx,when=Math.max(0,along)/push.speed;
          if (Math.abs(off)<push.r+1 && py<push.y+push.h+1.5) {
            const go=Math.min(9,push.speed*.28)*(.5+.8*k()),side=(off<0?-1:1)*Math.max(.4,push.r-Math.abs(off)+.6)*(.5+.6*k());
            tx+=push.dx*go-push.dz*side;tz+=push.dz*go+push.dx*side;start=Math.max(0,when-.1);lift=1.5+3*k();
          } else start=Math.min(start,when+.1+.25*k());
        }
        return {x:tx,z:tz,start,vy:lift+near*near*(2.5+4*k())-(tall?.5:0),spin:(wall?.35:.15)+near*1.4+(c.loose?.6:0),lean:wall?1:.8,sink:.32};
      }});
    // Now, all in one frame: the house goes and its pieces stand where it stood, about to fall.
    for (const {packet,triangles} of own.packets) {ledger.triangles(tile,packet,triangles);erase(tile,packet,triangles);}
    for (const p of b.pockets) {p.parent?.remove(p);p.geometry.dispose();}
    holes=Math.max(0,holes-b.holes.length);
    b.pockets.length=b.holes.length=0;
    for (const c of new Set([...b.colliders,...own.colliders])) {c.gone=true;ledger.collider(tile,c);}
    effects.decals.clear((px,py,pz)=>py>b.base-2 && px>b.box[0]-1.5 && px<b.box[3]+1.5 && pz>b.box[2]-1.5 && pz<b.box[5]+1.5 && ringGap(b.ring,px,pz)<1.2);
    state.delete(b.id);
    ctx.fireFalls(b,(px,pz)=>ground(px,pz)+heap.depth(px,pz)*.8);
    keepFew(tile.key,handle);
    let top=.3;
    for (let k=0;k<60;k++) {const px=b.box[0]+random()*(b.box[3]-b.box[0]),pz=b.box[2]+random()*(b.box[5]-b.box[2]);top=Math.max(top,heap.depth(px,pz));}
    const mound=buildMound({ring:b.ring,base:b.base-.3,depth:(px,pz)=>lay(px,pz)*.92,ground,top:Math.min(top,pile*1.1),material:b.material,seed:random()*1000,id:b.id+':rubble'},ruin);
    groupOf(tile.key).add(mound.mesh);
    tile.colliders.push(...mound.colliders);tile.grid=null;
    ledger.building(tile,b.id,{ring:b.ring});ledger.add(tile,mound.colliders);
    // The heap rises out of the dust.
    mound.mesh.position.y=-pile-1;mound.mesh.updateMatrix();
    timers.push({t:0,f(t) {const u=clamp((t-last*.4)/(last*.9+.3),0,1);mound.mesh.position.y=(-pile-1)*(1-u*u*(3-2*u));mound.mesh.updateMatrix();if (u>=1) {dirty();return true;}return false;}});
    // The bigger the fall, the more of it goes to dust: it boils out at the foot and rolls down the street.
    cloud(b.x,b.base,b.z,b.ring,b.material,last+2.2+(tall?2.5:0),b.roof,clamp(Math.sqrt(span*b.height)/16,1,3));
    effects.masonry(x,y,z,0,.4,0,Math.min(5,span*.3),b.material,null,Math.round(16*detail));
    // What it carried comes with it.
    timers.push({t:0,f:t=>{if (t<(tall?.5:.22)) return false;ctx.after(around,b.x,b.z,reach+3,{dx:0,dz:0,speed:1.5,weapon:'fall'});return true;}});
    if (weapon!=='car') for (let k=0;k<Math.min(3,1+Math.round(span/12));k++) {
      const a=R()*6.283,d=span*.28*R(),fx=b.x+Math.cos(a)*d,fz=b.z+Math.sin(a)*d;
      timers.push({t:0,f:t=>{if (t<last+.5+k*.6) return false;ctx.rubbleFire(fx,(ground(fx,fz))+heap.depth(fx,fz)*.8,fz,wood);return true;}});
    }
    // What lit the ground beneath it is out.
    for (const t of source.tiles?.values?.() ?? []) {const covers=t.meta?.buildings?.covers;if (!covers?.length) continue;const keep=covers.filter(q=>{const m=q.outer.reduce((s,p)=>[s[0]+p[0]/q.outer.length,s[1]+p[1]/q.outer.length],[0,0]);return ringGap(b.ring,m[0],m[1])>1;});if (keep.length<covers.length) {covers.splice(0,covers.length,...keep);events.emit('dark',{x:b.x,y:b.roof,z:b.z});}}
    events.emit('collapse',{x:b.x,y:b.base,z:b.z,size:span,height:b.height,ring:b.ring,material:b.material});
    dirty();
  }
  /** Oldest falls keep their heap; their thousands of pieces go once nobody is near. */
  function keepFew(key,handle) {
    if (!handle) return;
    fallen.push({key,handle});
    for (let i=0;i<fallen.length && (fallen.length>FALLEN || wreck.vertices>900000);i++) {
      if (effects.eye.distanceTo(fallen[i].handle.centre)<260) continue;
      fallen[i].handle.remove();fallen.splice(i--,1);
    }
  }
  /**
   * Part of a shell comes off: what stands in a collider's ring (a porch, a deck, a bay), or, for a post, what it
   * alone carries: everything outside the walls nearer to it than to any other post still standing.
   */
  function breakWing(c,{dx=0,dz=0,speed=4}) {
    const tile=tileOf(c),b=buildingOf(c);
    if (!tile || !b) return 0;
    // A roof on posts alone stands while half of them do.
    if (c.kind==='post') {
      const all=b.colliders.filter(q=>q.kind==='post'),walled=b.colliders.some(q=>q.kind==='building' && q.ring && q.y0<b.base+1.2);
      if (!walled && all.length>1) {
        c.gone=true;ledger.collider(tile,c);
        effects.dust(c.x ?? b.x,c.y0+.8,c.z ?? b.z,1.2,b.material,5);
        if (all.filter(q=>!q.gone).length*2<all.length+1) collapse(b,c.x ?? b.x,c.y0+1,c.z ?? b.z,'car');
        else dropColumn(tile,b,c,dx,dz,speed);
        return 1;
      }
    }
    const walls=b.colliders.filter(q=>!q.gone && q.kind==='building' && q.ring && q!==c),posts=b.colliders.filter(q=>!q.gone && q.kind==='post' && q!==c);
    const cx=c.type==='cylinder'?c.x:c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length,cz=c.type==='cylinder'?c.z:c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length;
    const at=q=>q.type==='cylinder'?[q.x,q.z]:q.ring.reduce((s,p)=>[s[0]+p[0]/q.ring.length,s[1]+p[1]/q.ring.length],[0,0]),spots=posts.map(at),reach=c.kind==='post'?7:0;
    const outside=(x,z)=>walls.every(w=>ringGap(w.ring,x,z)>.06);
    const test=(x,y,z)=>{
      const own=c.type==='cylinder'?Math.hypot(x-c.x,z-c.z)<c.r+.35:ringGap(c.ring,x,z)<(y>c.y1+.6?.75:.3);
      if (own && y>c.y0-.2) return outside(x,z) || c.kind==='post' && y<c.y1;
      if (!reach || y<c.y1-.9) return false;
      const d=Math.hypot(x-cx,z-cz);
      return d<reach && spots.every(([px,pz])=>Math.hypot(x-px,z-pz)>d) && outside(x,z);
    };
    const R0=Math.max(reach,c.type==='cylinder'?c.r+1:Math.max(...c.ring.map(p=>Math.hypot(p[0]-cx,p[1]-cz)))+1),box=[cx-R0,c.y0-.6,cz-R0,cx+R0,Math.max(c.y1,b.roof)+5,cz+R0],pieces=[],around=ctx.before(cx,cz,R0);
    for (const packet of tile.packets) {
      if (!/^bldg/.test(packet.material)) continue;
      const mine=partTriangles(packet,b.id),list=mine?.length?findTriangles(packet,box,test,mine):[];
      if (!list.length) continue;
      pieces.push(lift(packet,list));
      ledger.triangles(tile,packet,list);
      erase(tile,packet,list);
    }
    c.gone=true;ledger.collider(tile,c);
    if (pieces.length) {
      const ground=groundCache(c.y0+.6);
      wreck.add(panels(byMaterial(pieces),{cell:1.1,seed:Math.round(cx*7),limit:6000}),{materialFor,ruin,ground,random:R,parent:groupOf(tile.key),core:BACKS[b.material] ?? BACKS.wood,stuff:b.material,
        move:(q,k)=>({x:q.c[0]+dx*speed*.12*(.4+k())+(k()-.5)*.9,z:q.c[2]+dz*speed*.12*(.4+k())+(k()-.5)*.9,start:.02+k()*.16+(q.c[1]>c.y1-.5?.12:0),vy:k()*speed*.12,spin:.4,lean:.7,sink:.15})});
      effects.dust(cx,c.y0+.8,cz,1.6,b.material,7);
    }
    ctx.after(around,cx,cz,R0,{dx,dz,speed,weapon:'fall'});
    dirty();
    return pieces.length;
  }

  /** One post of several: only its own shaft goes. */
  function dropColumn(tile,b,c,dx,dz,speed) {
    const x=c.x ?? c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length,z=c.z ?? c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length,r0=(c.r ?? .4)+.3,pieces=[];
    for (const packet of tile.packets) {
      if (!/^bldg/.test(packet.material)) continue;
      const mine=partTriangles(packet,b.id),list=mine?.length?findTriangles(packet,[x-r0,c.y0-.5,z-r0,x+r0,c.y1-.2,z+r0],()=>true,mine):[];
      if (!list.length) continue;
      pieces.push(lift(packet,list));ledger.triangles(tile,packet,list);erase(tile,packet,list);
    }
    if (pieces.length) wreck.add(panels(byMaterial(pieces),{cell:1.3,seed:7,limit:900}),{materialFor,ruin,ground:groundCache(c.y0+.6),random:R,parent:groupOf(tile.key),move:(q,k)=>({x:q.c[0]+dx*speed*.15+(k()-.5),z:q.c[2]+dz*speed*.15+(k()-.5),start:k()*.08,vy:1,spin:.4,sink:0})});
    dirty();
  }
  const spans=new WeakMap();
  /** Vertices of a building in one packet: first and last, for charring. */
  function spanOf(packet,id) {
    let m=spans.get(packet);
    if (!m) spans.set(packet,m=new Map());
    let s=m.get(id);
    if (s) return s;
    s=[Infinity,-1];
    for (const p of packet.parts ?? []) if (p.id===id) for (let k=p.start;k<p.start+p.count;k++) {const v=packet.index[k];if (v<s[0]) s[0]=v;if (v>s[1]) s[1]=v;}
    m.set(id,s);
    return s;
  }
  /** Blacken what is drawn of a building round a point: the shape stays, the paint goes. */
  function char(b,x,y,z,reach,k,keep=true) {
    if (b.gone) return;
    if (keep) {const last=b.chars.find(q=>Math.hypot(q[0]-x,q[1]-y,q[2]-z)<1.2);if (last) {last[3]=Math.max(last[3],reach);last[4]=Math.min(.94,1-(1-last[4])*(1-k));} else if (b.chars.length<24) b.chars.push([x,y,z,reach,k]);}
    for (const mesh of b.tile.group?.children ?? []) {
      const packet=mesh.userData.packet;
      if (!packet?.parts || !/^bldg/.test(packet.material) || !packet.color) continue;
      const [v0,v1]=spanOf(packet,b.id);
      if (v1<0) continue;
      const p=packet.position,c=packet.color,n=packet.colorSize ?? 3,full=c instanceof Uint8Array?255:1;
      let lo=Infinity,hi=-1;
      for (let v=v0;v<=v1;v++) {
        const ddx=p[v*3]-x,dz=p[v*3+2]-z;
        if (ddx>reach || ddx<-reach || dz>reach || dz<-reach) continue;
        let dy=p[v*3+1]-y;
        if (dy>0) dy*=.6; // heat climbs
        const d=Math.hypot(ddx,dy,dz);
        if (d>reach) continue;
        const f=1-k*(1-d/reach)*.9;
        for (let i=0;i<3;i++) c[v*n+i]=Math.max(.1*full,c[v*n+i]*f);
        if (v<lo) lo=v;
        if (v>hi) hi=v;
      }
      if (hi<0) continue;
      const a=mesh.geometry.attributes.color;
      a.addUpdateRange(lo*n,(hi-lo+1)*n);a.needsUpdate=true;
    }
  }
  /** A tile came back: its buildings get their holes and their black again. */
  function reapply(tile) {
    for (const b of [...state.values()]) {
      if (b.tile.key!==tile.key) continue;
      const again=b.holes.slice();
      b.tile=tile;b.holes=[];holes=Math.max(0,holes-again.length);
      b.colliders=tile.colliders.filter(q=>keyOf(q)===b.id);
      for (const p of b.pockets) {p.parent?.remove(p);p.geometry.dispose();}
      b.pockets=[];
      for (const h of again) {
        const hole=cutHole({tile,id:b.id,patches,...h});
        if (!hole) continue;
        holes++;
        b.holes.push(h);
        pocketFor(b,hole,h.seed,true);
      }
      for (const [x,y,z,reach,k] of b.chars) char(b,x,y,z,reach,k,false);
    }
  }
  return {
    buildingOf,open,hurt,windows,collapse,breakWing,char,reapply,cloud,wallNormal,state,groundCache,
    get holes() {return holes;},
    fallen,
    update(dt) {
      for (let i=dusts.length-1;i>=0;i--) {
        const d=dusts[i];
        d.left-=dt;d.clock+=dt;
        if (d.left<=0) {dusts.splice(i,1);continue;}
        const u=1-d.left/d.seconds,every=(.026+.02*(1-Math.min(1,d.ring.length/12)))/(d.big*d.big);
        while (d.clock>every) {
          d.clock-=every;
          const k=R()*d.ring.length|0,a=d.ring[k],b=d.ring[(k+1)%d.ring.length],t=R(),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,ox=x-d.x,oz=z-d.z,l=Math.hypot(ox,oz) || 1,high=R()<(d.big>1.5?.6:.35);
          effects.dust(x,high?d.y+(d.top-d.y)*R()*Math.max(0,1-u*1.6):d.y+.6*d.big,z,(high?1.9:2.5)*d.big,d.material==='wood'?'plaster':d.material,d.big>1.5?4:1,ox/l*(high?.4:1.8)*d.big,oz/l*(high?.4:1.8)*d.big,high?1.2:.8,d.big>1.5?3.2:2.4);
        }
      }
    },
    reset() {state.clear();dusts.length=0;holes=0;for (const f of fallen) f.handle.remove();fallen.length=0;},
  };
}
