// Coming down: some bays of a building and what they carried, or all of it, into a heap of its own stuff; a wing on its
// posts; a leg of a tower, and the tower over when the rest cannot hold it.
import {belongings,boxSolid,findTriangles,inRing,lift,ringGap,partTriangles} from '../../world/destruction.js';
import {buildMound} from './walls.js';
import {panelsIn,skinIn} from './panels.js';
import {bulkOf,CORE as BACKS} from './stuff.js';
import {fallingBays,fallingHouse,fallingTower,leaves} from './sections.js';
import {at,blocks,floorUnder,gridOf,index as cellAt,solidsOf,standing} from './cells.js';
import {rimsOf} from './interior.js';
import {createTopple} from './topple.js';
import {byMaterial} from './buildings.js';
import {hashPoint,rng} from '../../core/rng.js';
import {clamp} from '../core/math.js';
import {createRetention} from './retention.js';

/** Signed distance, capped where the depth stops changing on either side of the wall. */
export function footprint(ring,inner=Infinity,outer=Infinity) {
  const edges=ring.map(([bx,bz],i)=>{
    const [ax,az]=ring[(i+ring.length-1)%ring.length],ux=bx-ax,uz=bz-az;
    return {ax,az,bx,bz,ux,uz,l:ux*ux+uz*uz || 1,
      left:Math.min(ax,bx)-1,right:Math.max(ax,bx)+1,low:Math.min(az,bz)-1,high:Math.max(az,bz)+1};
  });
  // heap.lay walks whole rows. Reuse the ray crossings and omit distant edges
  // from the distance calculation only. Leave a metre of slack for rounding.
  const reach=Math.max(inner,outer),crossings=[],near=[];
  let row;
  return (x,z)=>{
    if (row!==z) {
      row=z;crossings.length=near.length=0;
      for (const e of edges) {
        if ((e.bz>z)!==(e.az>z)) crossings.push((e.ax-e.bx)*(z-e.bz)/(e.az-e.bz)+e.bx);
        if (z>=e.low-reach && z<=e.high+reach) near.push(e);
      }
    }
    let inside=false;
    for (const at of crossings) if (x<at) inside=!inside;
    let best=inside?inner:outer;
    for (let i=0;i<near.length;i++) {
      const e=near[i];
      if (x<e.left-best || x>e.right+best) continue;
      const dx=x-e.ax,dz=z-e.az,t=clamp((dx*e.ux+dz*e.uz)/e.l,0,1),u=dx-e.ux*t,v=dz-e.uz*t;
      // Neither component can exceed the distance. Only closer edges need hypot.
      if (Math.abs(u)<best && Math.abs(v)<best) best=Math.min(best,Math.hypot(u,v));
    }
    return inside?-best:best;
  };
}

/** What boils up from under what falls, by what it was made of. */
export const POWDER={brick:[.4,.31,.25],wood:[.43,.4,.35],metal:[.36,.35,.33],concrete:[.42,.4,.36]};
export function createFall(ctx) {
  const {world,source,effects,events,shells,wreck,heap,ledger,ruin,groupOf,materialFor,dirty,timers,jobs,random:R,detail}=ctx;
  const {fallen,keepFew,afterDraw}=createRetention(wreck,effects);
  const topple=createTopple({...ctx,groundCache:base=>groundCache(base),whole:(b,x,y,z,weapon)=>whole(b,x,y,z,weapon)});
  const groundCache=base=>{ // ground heights on a metre lattice, asked for once
    const memo=new Map(),bare=world.bareGroundAt ?? world.groundAt,at=(i,j)=>{const k=i*65536+j;let v=memo.get(k);if (v===undefined) memo.set(k,v=bare(i,j,base+1)?.y ?? base-.3);return v;};
    return (x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,c=z-j;return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-c)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*c;};
  };
  /**
   * Ground heights as they will be once a building's own triangles are gone (a floor laid into a slope, the hill rising over it where it
   * stood): read with them hidden from the surface index, a few rows a slice, each slice hiding, reading and putting them back before
   * anything else asks (nothing is uploaded: the index is only read). Outside their reach, groundCache.
   */
  function* groundAfterIn(base,packets,box,hush) {
    const later=groundCache(base),bare=world.bareGroundAt ?? world.groundAt,own=packets.filter(q=>!q.packet.patch && q.triangles.length);
    let [x0,,z0,x1,,z1]=box;
    for (const {packet:{position:p,index:ix},triangles} of own) for (const t of triangles) for (let k=0;k<3;k++) {const v=ix[t*3+k]*3;x0=Math.min(x0,p[v]);x1=Math.max(x1,p[v]);z0=Math.min(z0,p[v+2]);z1=Math.max(z1,p[v+2]);}
    if (!(x0<=x1)) return later;
    const i0=Math.floor(x0)-1,i1=Math.ceil(x1)+1,j0=Math.floor(z0)-1,j1=Math.ceil(z1)+1,w=i1-i0+1,h=new Float32Array(w*(j1-j0+1));
    const saved=own.map(({packet:{index:ix},triangles})=>{const s=new Uint32Array(triangles.length*2);triangles.forEach((t,k)=>{s[k*2]=ix[t*3+1];s[k*2+1]=ix[t*3+2];});return s;});
    const hide=on=>{hush(on);own.forEach(({packet:{index:ix},triangles},n)=>{const s=saved[n];triangles.forEach((t,k)=>{ix[t*3+1]=on?ix[t*3]:s[k*2];ix[t*3+2]=on?ix[t*3]:s[k*2+1];});});};
    for (let j=j0;j<=j1;) {
      hide(true);
      try {for (const end=j+Math.max(1,Math.floor(1500/w));j<=j1 && j<end;j++) for (let i=i0;i<=i1;i++) h[(j-j0)*w+i-i0]=bare(i,j,base+1)?.y ?? base-.3;} finally {hide(false);}
      yield;
    }
    return (x,z)=>{
      const i=Math.floor(x),j=Math.floor(z);
      if (i<i0 || i>=i1 || j<j0 || j>=j1) return later(x,z);
      const a=x-i,c=z-j,o=(j-j0)*w+i-i0;
      return (h[o]*(1-a)+h[o+1]*a)*(1-c)+(h[o+w]*(1-a)+h[o+w+1]*a)*c;
    };
  }
  /** The floor a piece falling at (x,z) from y lands on, inside what still stands; -Infinity outside. A hole in a wall took the edge of the floor with it: nothing lies there. */
  const holed=(b,x,y,z)=>b.holes.some(h=>{const dx=x-h.x,dy=y-h.y,dz=z-h.z,s=dx*h.nx+dy*h.ny+dz*h.nz;return s<1 && s>-h.depth-.15 && dx*dx+dy*dy+dz*dz-s*s<Math.max(h.rx,h.ry)**2;});
  const restAt=(b,x,z,y)=>b.S && !b.gone && inRing(b.ring,x,z)?floorUnder(b.S,x,z,y+.1,(px,py,pz)=>holed(b,px,py,pz)):-Infinity;
  const others=b=>(b.tile.meta?.buildings?.structures ?? []).filter(s=>s.id!==b.id && s.box[0]<b.box[3]+3 && s.box[3]>b.box[0]-3 && s.box[2]<b.box[5]+3 && s.box[5]>b.box[2]-3).map(s=>s.ring);
  const tones=b=>({wall:(b.colours?.wall ?? [.45,.43,.4]).map(v=>v*.8),roof:(b.colours?.roof ?? [.16,.15,.15]).map(v=>v*.9),dark:1-(b.scorched ?? 0)});
  /** The heap rises out of the dust as the pieces land. */
  function mound(b,ring,depth,top,when,id) {
    const tile=b.tile,ground=groundCache(b.base),m=buildMound({ring,base:b.base-.3,depth,ground,top,material:b.material,seed:hashPoint(ring[0][0],ring[0][1],2),id,dark:1-(b.scorched ?? 0)},ctx.heaps ?? ruin);
    groupOf(tile.key).add(m.mesh);
    b.mounds.push(m.mesh);
    const box=ring.reduce((o,[x,z])=>[Math.min(o[0],x),Math.min(o[1],z),Math.max(o[2],x),Math.max(o[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
    heap.lay(box[0]-3.2,box[1]-3.2,box[2]+3.2,box[3]+3.2,(x,z)=>depth(x,z)*.92,wreck.clock+when,b.base);
    const sunk=-top-1;
    m.mesh.position.y=sunk;m.mesh.updateMatrix();
    timers.push({t:0,f(t) {const u=clamp((t-when*.4)/(when*.9+.3),0,1);m.mesh.position.y=sunk*(1-u*u*(3-2*u));m.mesh.updateMatrix();if (u>=1) {dirty(b);return true;}return false;}});
  }

  const nearestOf=(sections,[x,y,z])=>{let best=Infinity,at=-1;sections.forEach((s,i)=>{if (s.hinge) return;const d=(s.p[0]-x)**2+(s.p[2]-z)**2+(s.p[1]-y)**2*.6;if (d<best) {best=d;at=i;}});return at;};
  /** A piece goes with its section until that strikes or breaks, and flies on from there with the speed it had. lay: how deep the heap will be. */
  function ride(s,c,k,ground,lay,wood,floorAt=null) {
    const [px,,pz]=c.c,floor=floorAt?floorAt(px,pz):-Infinity,under=Math.max(ground(px,pz)+heap.depth(px,pz)*.7+(lay?lay(px,pz)*.55:0),floor),q=leaves(s,c,under),[x,y,z,ux,vy,uz]=q.at,brisk=Math.min(1,16/Math.max(1,Math.hypot(ux,uz))),vx=ux*brisk,vz=uz*brisk; // the corner of a broad front turns fast: it breaks there, it is not slung away
    // The last of it to strike, and where: that is when the section is heard and throws up its dust (struck, below).
    if (!c.loose && (!s.strike || q.t>s.strike.t)) s.strike={t:q.t,x,y:under,z,n:(s.strike?.n ?? 0)+(c.area ?? 0)};else if (!c.loose) s.strike.n+=c.area ?? 0;
    // It keeps some of what it had: the rest goes into the breaking. What was high up strikes hard and sprays.
    const drop=Math.max(0,y-under),T=(vy*.8+Math.sqrt(Math.max(.01,vy*vy*.64+19.62*drop)))/9.81,hard=Math.min(1,Math.hypot(vx,vy,vz)/14),a=k()*6.2832,spray=(.15+hard*(wood?1.5:1.2)*k())*(c.loose?1.25:1);
    const tx=x+vx*Math.min(.5,T+.12)*.8+Math.cos(a)*spray,tz=z+vz*Math.min(.5,T+.12)*.8+Math.sin(a)*spray;
    return {x:tx,z:tz,start:s.start+q.t,vy:vy*.8+(drop<.4?hard*2.2*k():0),spin:c.loose?.5:0,lean:.8,sink:.32,sec:c.sec,from:q.at.slice(0,3),axis:s.axis,turn:q.turn,...floorAt?{floor:floorAt(tx,tz)}:{}};
  }

  /** The broadest sections raise dust and are heard as they come down, not when they begin to. */
  function struck(b,sections) {
    const list=sections.filter(s=>s.strike?.n>5).sort((p,q)=>q.strike.n-p.strike.n).slice(0,7);
    for (const s of list) {
      const {t,x,y,z,n}=s.strike,size=clamp(Math.sqrt(n)/4,.6,2.6),when=s.start+t;
      timers.push({t:0,f(at) {
        if (at<when) return false;
        // Broad and low, driven out from under it the way it came down; not round puffs.
        const dx=x-s.p[0],dz=z-s.p[2],l=Math.hypot(dx,dz) || 1,c=POWDER[b.material] ?? POWDER.concrete,k=1.7+size*1.2;
        for (const u of s.hinge?[.4,.75,1.05]:[.5,1]) for (let n=0;n<3;n++) effects.knock(s.p[0]+dx*u+(R()-.5)*2.6*size,y+.25+R()*.5,s.p[2]+dz*u+(R()-.5)*2.6*size,k*(.7+.6*R()),c,dx/l*(1+2.4*u)+(R()-.5)*1.6,dz/l*(1+2.4*u)+(R()-.5)*1.6,R()*.12);
        events.emit('crash',{speed:b.material==='metal'?7:clamp(2.6+size,3,5),x,y,z,kind:'wall'});
        return true;
      }});
    }
  }

  // --- some bays ------------------------------------------------------------------------
  function bays(b,waves,how) {
    ctx.keep(b);
    if (!standing(b.S)) {whole(b,how.x,how.y,how.z,how.weapon,how.push,Math.max(.15,waves.flat().length/b.S.total));return;}
    b.coming=(b.coming ?? 0)+1;
    const job=coming(b,waves,how);
    ctx.named?.('bays',job,b);
    if (how.limb?.urgent && ctx.ahead) ctx.ahead(job); else jobs.push(job);
  }
  /** limb: {dx,dz,speed, points [[x,y,z]], detail, dust}: something went through it there and drags along what it broke out (Save the City). */
  function* coming(b,waves,{x,y,z,weapon,push,limb=null}) {
    if (b.gone) return;
    const fine=(limb ?? push)?.detail ?? 1;
    yield* ctx.prepare(b);
    if (b.gone) return;
    const S=b.S,all=waves.flat(),wave=new Map(),tile=b.tile;
    waves.forEach((w,i)=>{for (const c of w) wave.set(c,i);});
    const list=blocks(S,all),solids=list.flatMap(q=>solidsOf(S,q));
    b.cuts.push(solids);
    let cx=0,cz=0;
    for (const c of all) {const r=c%(S.nu*S.nv),[px,pz]=at(S,r%S.nu+.5,Math.floor(r/S.nu)+.5);cx+=px/all.length;cz+=pz/all.length;}
    const reach=Math.sqrt(all.length/S.nk+1)*Math.max(S.du,S.dv),around=yield* ctx.beforeIn(cx,cz,reach+3);
    yield;
    const cut=yield* shells.cutting(tile,b.id,solids);
    if (b.gone) return;
    const wood=b.material==='wood',ground=groundCache(b.base),random=rng(hashPoint(cx,cz,all.length));
    const cell=clamp(Math.sqrt(all.length*(S.du+S.dv)*S.h*2/Math.max(1,all.length*(wood?14:12)*fine)),.9,2.6);
    const clusters=[...yield* panelsIn(byMaterial(cut.fallen),{cell,seed:all.length,limit:12000}),...yield* panelsIn(byMaterial(cut.inner),{cell:1.1/Math.sqrt(fine),seed:3,limit:3000})];
    const cellOf=(px,py,pz)=>{const [u,v]=gridOf(S,px,pz),i=clamp(Math.floor(u),0,S.nu-1),j=clamp(Math.floor(v),0,S.nv-1),k=clamp(Math.floor((py-S.base)/S.h),0,S.nk-1);return cellAt(S,i,j,k);};
    const waveAt=(px,py,pz)=>{let c=cellOf(px,py,pz);for (let k=0;k<S.nk && !wave.has(c);k++) c-=S.nu*S.nv;return wave.get(c) ?? 0;};
    // What lost its footing comes down in one, a section for each block of bays and each wave; what the blow itself reached is thrown.
    const blockAt=c=>{const [u,v]=gridOf(S,c.c[0],c.c[2]),i=clamp(Math.floor(u),0,S.nu-1),j=clamp(Math.floor(v),0,S.nv-1),q=list.findIndex(q=>i>=q.i0 && i<=q.i1 && j>=q.j0 && j<=q.j1);return q;};
    // A high front does not go over in one: it parts every few storeys, the lowest first.
    const storeys=c=>S.nk<6?0:Math.min(63,Math.max(0,Math.floor((c.c[1]-S.base)/(S.h*4)+(hashPoint(Math.round(c.c[0]/3),Math.round(c.c[2]/3),4)%100/100-.5)*.5)));
    const spots=limb?.points ?? [[x,y,z]],off=c=>{let d=Infinity;for (const [px,py,pz] of spots) d=Math.min(d,Math.hypot(c.c[0]-px,c.c[1]-py,c.c[2]-pz));return d;};
    const thrown=c=>weapon==='fire' || weapon==='car'?0:clamp(1-off(c)/9,0,1);
    const sections=push?[]:fallingBays(clusters,c=>thrown(c)>.45?null:waveAt(...c.c)*65536+Math.max(0,blockAt(c))*64+storeys(c),([mx,,mz])=>{const ox=mx-b.x,oz=mz-b.z,l=Math.hypot(ox,oz);return l>.5?[ox/l,oz/l]:[1,0];},random);
    for (const s of sections) s.start=.03+Math.floor(s.group/65536)*.3+s.group%64*.11+random()*.08;
    const handle=yield* wreck.addIn(clusters,{materialFor,ruin,ground,random,sections,owner:b.id,parent:groupOf(tile.key),core:BACKS[b.material] ?? BACKS.concrete,stuff:b.material,tones:tones(b),
      extra:Math.round(clamp(all.length*(wood?20:30),20,500)*Math.min(1.25,detail)*fine),
      where(k) {const c=all[k()*all.length|0],r=c%(S.nu*S.nv),q=Math.floor(c/(S.nu*S.nv)),[px,pz]=at(S,r%S.nu+k(),Math.floor(r/S.nu)+k());return [px,S.base+(q+k())*S.h,pz];},
      move(c,k) {
        if (c.loose && sections.length && thrown(c)<.45) c.sec=nearestOf(sections,c.c);
        if (c.sec>=0) return ride(sections[c.sec],c,k,ground,null,wood,(tx,tz)=>restAt(b,tx,tz,c.c[1]));
        const [px,py,pz]=c.c,w=waveAt(px,py,pz),n=c.face?.n,wall=n && Math.abs(n[1])<.5,dx=px-x,dz=pz-z,d=Math.hypot(dx,py-y,dz) || 1,near=limb?thrown(c):weapon==='fire' || weapon==='car'?0:clamp(1-d/9,0,1);
        let tx=px+(k()-.5)*1.2,tz=pz+(k()-.5)*1.2;
        if (wall) {const out=k()<.6?1:-1,len=Math.min(6,(py-S.base)*(.15+.4*k()))+.2;tx+=n[0]*len*out;tz+=n[2]*len*out;}
        const kick=near*near*(wood?5.5:4)*(.4+.8*k());
        tx+=dx/d*kick;tz+=dz/d*kick;
        // Broken out by a limb it is carried along with that, the farther the higher up it lets go.
        if (limb) {const go=near*limb.speed*Math.min(1.7,Math.sqrt(Math.max(.2,py-S.base)/9))*(.25+.75*k());tx+=limb.dx*go;tz+=limb.dz*go;}
        if (push) {tx+=push.dx*Math.min(6,push.speed*.2)*k();tz+=push.dz*Math.min(6,push.speed*.2)*k();}
        return {x:tx,z:tz,start:w*.34+k()*(near>.3?.04:.14),vy:near*near*(.4+2.2*k()),spin:(wall?.35:.2)+near,lean:wall?1:.8,sink:.3,floor:restAt(b,tx,tz,py)};
      }});
    cut.apply();
    // What was on the walls that went goes with them.
    const went=(px,py,pz)=>py>S.base-1 && px>b.box[0]-1 && px<b.box[3]+1 && pz>b.box[2]-1 && pz<b.box[5]+1 && ringGap(b.ring,px,pz)<.6 && wave.has(cellOf(px,py,pz));
    effects.decals.clear(went);effects.wounds?.bare(went);effects.panes?.clear(went);
    const rims=rimsOf(cut.rims,b.material,R).piece();
    if (rims.count && b.inner) b.inner.append(rims);
    const last=1.2+Math.sqrt(2*S.h*Math.min(S.nk,6)/9.81)+waves.length*.34;
    rebuild(b);
    const ring=list.flatMap(q=>[[q.i0,q.j0],[q.i1+1,q.j1+1]]).map(([i,j])=>at(S,i,j)),rx=ring.map(p=>p[0]),rz=ring.map(p=>p[1]),hull=[[Math.min(...rx),Math.min(...rz)],[Math.max(...rx),Math.min(...rz)],[Math.max(...rx),Math.max(...rz)],[Math.min(...rx),Math.max(...rz)]];
    const top=Math.min(b.roof,b.base+S.h*(Math.max(...list.map(q=>q.k1))+1)),dust=push?.dust,foot=b.base+S.h*Math.min(...list.map(q=>q.k0)); // push.dust: see whole()
    if (limb) {
      // Dust where it is broken, and at the foot of the wall once what fell from there is down.
      const big=clamp(Math.sqrt(reach*S.h*all.length/S.nu/S.nv)/10,.8,2.2)*(limb.dust ?? 1),drop=Math.sqrt(2*Math.max(0,foot-b.base)/9.81);
      ctx.cloud(cx,foot,cz,hull,b.material,1.1,Math.min(top,foot+S.h*3),big);
      ctx.later(drop+.15,()=>ctx.cloud(cx,b.base,cz,hull,b.material,1.6+last*.4,b.base+4,big));
    } else if (dust===undefined) ctx.cloud(cx,b.base,cz,hull,b.material,last+1.5,top,clamp(Math.sqrt(reach*S.h*all.length/S.nu/S.nv)/10,.8,2.6));
    else ctx.cloud(cx,b.base,cz,hull,b.material,(last+1.5)*(.4+.6*dust),b.base+(top-b.base)*dust,clamp(Math.sqrt(reach*S.h*all.length/S.nu/S.nv)/10,.8,2.6)*(.35+.65*dust));
    events.emit('collapse',{x:cx,y:b.base,z:cz,size:reach*1.4,height:S.h*(Math.max(...list.map(q=>q.k1))+1),ring:hull,material:b.material,part:true});
    timers.push({t:0,f:t=>{if (t<.25) return false;ctx.after(around,cx,cz,reach+3,{dx:0,dz:0,speed:1.5,weapon:'fall'});return true;}});
    keepFew(tile.key,handle);struck(b,sections);
    b.coming--;
    dirty(b);
    yield* wreck.dropIn(b.id,{ground,random,floorAt:(px,pz,py)=>restAt(b,px,pz,py)});
    // What reached the ground lies where it stood, deepest in the middle.
    for (const q of list) {
      if (q.k0) continue;
      yield;
      const corners=[[q.i0,q.j0],[q.i1+1,q.j0],[q.i1+1,q.j1+1],[q.i0,q.j1+1]],ring=corners.map(([i,j])=>at(S,i,j)),mid=at(S,(q.i0+q.i1+1)/2,(q.j0+q.j1+1)/2);
      const span=Math.max((q.i1-q.i0+1)*S.du,(q.j1-q.j0+1)*S.dv),storeys=(q.k1-q.k0+1),pile=clamp(storeys*S.h*(bulkOf[b.material] ?? .28)*1.1,.25,5),inner=Math.max(1,span*.3);
      const depth=(px,pz)=>{const g=ringGap(ring,px,pz),e=Math.hypot(px-mid[0],pz-mid[1]);return (g===0?.5+.5*clamp(1-e/(span*.7+inner),0,1):.5*clamp(1-g/(1.2+pile),0,1))*pile*.62*(.75+.4*random());};
      mound(b,ring,depth,pile,last,`${b.id}:rubble${b.mounds.length}`);
    }
    ctx.fireFalls(b,(px,pz)=>ground(px,pz)+heap.depth(px,pz)*.8,f=>inside(S,f.x,f.y,f.z,all));
  }
  const inside=(S,px,py,pz,cells)=>{const [u,v]=gridOf(S,px,pz),i=Math.floor(u),j=Math.floor(v),k=clamp(Math.floor((py-S.base)/S.h),0,S.nk-1);return i>=0 && j>=0 && i<S.nu && j<S.nv && cells.includes(cellAt(S,i,j,k));};
  /** What still stands gets bodies again: one prism for each upright block of standing bays. */
  function rebuild(b) {
    const S=b.S,tile=b.tile,live=[];
    for (let c=0;c<S.count;c++) if (S.occ[c] && !S.down[c]) live.push(c);
    for (const c of b.colliders) if (!c.gone && (c.kind ?? 'building')==='building') {c.gone=true;ledger.collider(tile,c);}
    // Rows of a stand go with the bays under them.
    for (const c of b.colliders) if (c.kind==='step' && !c.gone) {
      const [px,pz]=c.ring.reduce((s,q)=>[s[0]+q[0]/c.ring.length,s[1]+q[1]/c.ring.length],[0,0]),[u,v]=gridOf(S,px,pz),i=clamp(Math.floor(u),0,S.nu-1),j=clamp(Math.floor(v),0,S.nv-1),k=clamp(Math.floor((c.y1-.3-S.base)/S.h),0,S.nk-1);
      let up=true;
      for (let q=0;q<=k && up;q++) {const a=cellAt(S,i,j,q);if (S.occ[a] && S.down[a]) up=false;}
      if (!up) {c.gone=true;ledger.collider(tile,c);}
    }
    const made=[],material=b.colliders[0]?.material;
    for (const q of blocks(S,live)) {
      const ring=[[q.i0,q.j0],[q.i1+1,q.j0],[q.i1+1,q.j1+1],[q.i0,q.j1+1]].map(([i,j])=>at(S,i,j)),crown=crownOf(S,q),top=crown>=S.nk-1?b.roof:b.base+(crown+1)*S.h;
      made.push({type:'prism',ring,y0:q.k0?b.base+q.k0*S.h-.3:b.base-1,y1:top,kind:'building',id:b.id,material,open:true});
    }
    tile.colliders.push(...made);tile.grid=null;
    ledger.add(tile,made);
    b.colliders=[...b.colliders.filter(c=>!c.gone),...made];
  }

  /** The highest storey of a block that stands: blocks() takes in the air over a lower wing, which is no body. */
  const crownOf=(S,q)=>{for (let k=q.k1;k>q.k0;k--) for (let j=q.j0;j<=q.j1;j++) for (let i=q.i0;i<=q.i1;i++) {const c=cellAt(S,i,j,k);if (S.occ[c] && !S.down[c]) return k;}return q.k0;};

  // --- all of it --------------------------------------------------------------------------
  function whole(b,x,y,z,weapon,push=null,left=1) {
    if (b.gone) return;
    ctx.keep(b);
    b.gone=true;
    jobs.push(ctx.named?.('whole',falling(b,x,y,z,weapon,push,left),b) ?? falling(b,x,y,z,weapon,push,left));
  }
  function* falling(b,x,y,z,weapon,push,left) {
    // A collapse asks nothing of the building before its job runs: what still stands of it, if a blow already brought bays down
    // (bays are never worked out for one that was not struck).
    if (left===null) {
      const S=b.S;
      left=S?Math.max(.15,standing(S)/S.total):1;
      if (S) for (let c=0;c<S.count;c++) if (S.occ[c] && !S.down[c]) {S.down[c]=1;S.s[c]=0;}
    }
    const tile=b.tile,reach=Math.hypot(b.box[3]-b.box[0],b.box[5]-b.box[2])/2,own=belongings(tile,b.id,{ring:b.ring,box:[b.box[0]-1.6,b.box[1]-.5,b.box[2]-1.6,b.box[3]+1.6,Math.max(b.box[4],b.roof)+7,b.box[5]+1.6],others:others(b)});
    // push.detail (0..1]: a share of the pieces, for one seen only from far off (a giant disc's eye stands well back); push.far:
    // metres the eye stands off, past which close detail has already dithered away and does not come down. push.hold(): while true it
    // stands, its pieces ready; push.lean (0..1): how far a tall one goes over the way it was struck rather than straight down.
    const pieces=[],random=rng(hashPoint(b.x,b.z,7)),wood=b.material==='wood',w=b.windows,fine=push?.detail ?? 1;
    yield;
    const around=yield* ctx.beforeIn(b.x,b.z,reach+3);
    yield;
    for (const {packet,triangles} of own.packets) {
      if (packet.patch) continue;
      // Panes already out do not come back for the fall.
      const broke=packet.material==='bldgOpening' && b.broken.size?triangles.filter(t=>{const p=packet.position,q=packet.index[t*3]*3;for (const k of b.broken) if (Math.hypot(p[q]-w[k],p[q+1]-w[k+1],p[q+2]-w[k+2])<1.1) return false;return true;}):triangles;
      if (broke.length && (!packet.fade || triangles.length<1500 && !(push?.far>packet.fade[1]))) pieces.push(lift(packet,broke));
      yield;
    }
    // They stay in the picture until the pieces are there: a damaged building was gone for a third of a second before it fell.
    const kept=shells.left(tile,b.id),rooms=kept.filter(p=>p.material==='ruin');
    pieces.push(...kept.filter(p=>p.material!=='ruin'));
    // How it lies: bulk of what it was made of, deepest in the middle, then piece by piece.
    // Where it lies is the ground left when it has gone, not its own floor.
    const ground=yield* groundAfterIn(b.base,own.packets,b.box,on=>shells.hush(tile,b.id,on));
    const span=Math.sqrt(b.area),volume=b.area*b.floors*(bulkOf[b.material] ?? .28)*(b.height/b.floors>4?1.3:1)*Math.min(1,left+.2),pile=clamp(volume/b.area*1.15,.28,5.5),inner=Math.max(1.2,span*.36),salt=random()*100;
    const noise=(px,pz)=>{const s=Math.sin(Math.floor(px*.7)*127.1+Math.floor(pz*.7)*311.7+salt)*43758.5453;return s-Math.floor(s);};
    const outer=1.2+pile*.9,gap=footprint(b.ring,inner,outer);
    const lay=(px,pz)=>{
      const g=gap(px,pz),d=g<=0?.42+.58*clamp(-g/inner,0,1):.42*clamp(1-g/outer,0,1);
      return d*pile*.62*(.72+.5*noise(px,pz));
    };
    // As much of it as there is to be cut: a wall is several skins deep, and of a tower over broad lower storeys the walls of both count.
    const walls=byMaterial(pieces),real=b.height>13?yield* skinIn(walls):null,skin=2*(b.box[3]-b.box[0]+b.box[5]-b.box[2])*b.height+b.area*1.2,most=Math.round((b.height>13?400:wood?300:380)*Math.min(1.3,detail)*fine),limit=16000,
      // Of a very tall one the panels are larger: there are only so many, and what is left over when they are used up would be gone at once.
      cell=Math.max(clamp(Math.sqrt(skin/most),.9,3.4),Math.sqrt(skin*3.4/limit),real?Math.min(9,Math.sqrt(real.area*3/Math.max(limit*.5,limit-real.faces))):0);
    // What stood inside the ground (a wall cut into a slope) stays there, out of sight: it does not lie down in the hill to show through it.
    const sunk=c=>c.tris.every(([,t])=>t.every(v=>v[1]<ground(v[0],v[2])-.3));
    const clusters=[...yield* panelsIn(walls,{cell,seed:Math.round(salt*10),limit}),...yield* panelsIn(byMaterial(rooms),{cell:Math.max(1.3,cell),seed:5,limit:3000})].filter(c=>!sunk(c));
    // It lets go in sections (sections.js): each piece goes the way of its wall, its floor, its side of the roof until that strikes.
    const tall=b.height>13,hitY=clamp(y,b.base+1,b.roof),beside=others(b),calm=weapon==='car' || weapon==='fire',nearness=c=>calm?0:clamp(1-Math.hypot(c.c[0]-x,c.c[1]-y,c.c[2]-z)/(span*.45+4),0,1),lean=push?.lean?{dx:push.dx,dz:push.dz,by:push.lean}:null;
    const extra=Math.round(clamp(b.area*Math.min(3,b.floors)*(wood?1.2:1.8)*Math.min(1,left+.2),60,tall?700:wood?460:620)*Math.min(1.25,detail)*fine);
    // A vehicle or a giant that goes through it throws what stands in its way (below); sections are for what comes down by itself.
    const sections=push && !lean?[]:tall?fallingTower(clusters,b,{x,y:hitY,z},span,random,{lean}):fallingHouse(clusters,b,{x,y,z},nearness,(px,pz)=>beside.some(r=>ringGap(r,px,pz)<.5),random);
    yield;
    const last=tall?Math.sqrt(2*b.height/5.4)+.5:1.1+span*.03;
    const handle=yield* wreck.addIn(clusters,{materialFor,ruin,ground,random,hold:push?.hold,parent:groupOf(tile.key),core:BACKS[b.material] ?? BACKS.concrete,stuff:b.material,tones:tones(b),
      extra,sections,
      where(k) {let px=b.x,pz=b.z;for (let n=0;n<12;n++) {px=b.box[0]+k()*(b.box[3]-b.box[0]);pz=b.box[2]+k()*(b.box[5]-b.box[2]);if (inRing(b.ring,px,pz)) break;}const x=b.x+(px-b.x)*.8,z=b.z+(pz-b.z)*.8;return [x,Math.max(b.base+.3+Math.pow(k(),.8)*b.height*.6,ground(x,z)+.3),z];},
      move(c,k) {
        // The stuff inside goes down with what it lies on; under the blow, in a tall one, it is crushed as the front reaches it.
        if (c.loose && sections.length && (!tall || c.c[1]>=hitY)) c.sec=nearestOf(sections,c.c);
        if (sections.length && c.sec>=0) return ride(sections[c.sec],c,k,ground,lay,wood);
        const [px,py,pz]=c.c,ox=px-b.x,oz=pz-b.z,h01=clamp((py-b.base)/b.height,0,1.4),dx=px-x,dy=py-y,dz=pz-z,d=Math.hypot(dx,dy,dz) || 1,near=weapon==='car' || weapon==='fire'?0:clamp(1-d/(span*.45+4),0,1),n=c.face?.n,wall=n && Math.abs(n[1])<.5;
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
            tx+=push.dx*go-push.dz*side;tz+=push.dz*go+push.dx*side;lift=1.5+3*k();
            // One that leans comes down on what is under it whether the giant has walked there or not.
            start=lean && tall?Math.min(start,Math.max(0,when-.1)):Math.max(0,when-.1);
          } else if (!push.lean) start=Math.min(start,when+.1+.25*k());
          if (push.lean && tall) {const over=push.lean*Math.max(0,py-b.base)*(.35+.45*h01)*(.8+.4*k());tx+=push.dx*over;tz+=push.dz*over;}
        }
        return {x:tx,z:tz,start,vy:lift+near*near*(2.5+4*k())-(tall?.5:0),spin:(wall?.35:.15)+near*1.4+(c.loose?.6:0),lean:wall?1:.8,sink:.32};
      }});
    // Now, all in one frame: the house goes and its pieces stand where it stood, about to fall.
    for (const {packet,triangles} of own.packets) if (!packet.patch) {ledger.triangles(tile,packet,triangles);ctx.erase(tile,packet,triangles);}
    shells.drop(tile,b.id);
    ctx.holes=Math.max(0,ctx.holes-b.holes.length);
    b.holes.length=0;
    for (const c of new Set([...b.colliders,...own.colliders])) {c.gone=true;ledger.collider(tile,c);}
    const near=(px,py,pz)=>py>b.base-2 && px>b.box[0]-1.5 && px<b.box[3]+1.5 && pz>b.box[2]-1.5 && pz<b.box[5]+1.5 && ringGap(b.ring,px,pz)<1.2;
    effects.decals.clear(near);effects.wounds?.bare(near);effects.panes?.clear(near);
    ctx.state.delete(b.id);
    ctx.fireFalls(b,(px,pz)=>ground(px,pz)+heap.depth(px,pz)*.8);
    keepFew(tile.key,handle);struck(b,sections);
    ledger.building(tile,b.id,{ring:b.ring});
    // The bigger the fall, the more of it goes to dust: it boils out at the foot and rolls down the street. push.dust (0..1): only that
    // share of the height, and shorter and thinner, where a game must still see what it fell on (none given: as it always was).
    const dust=push?.dust;
    if (dust===undefined) ctx.cloud(b.x,b.base,b.z,b.ring,b.material,last+2.2+(tall?2.5:0),b.roof,clamp(Math.sqrt(span*b.height)/16,1,3));
    else ctx.cloud(b.x,b.base,b.z,b.ring,b.material,(last+2.2+(tall?2.5:0))*(.4+.6*dust),b.base+(b.roof-b.base)*dust,clamp(Math.sqrt(span*b.height)/16,1,3)*(.35+.65*dust));
    effects.masonry(x,y,z,0,.4,0,Math.min(5,span*.3),b.material,null,Math.round(16*detail));
    // What stands on a tall one that goes over or sinks rides down on the part it stands on: by itself it would fall slower, and hang in the sky when
    // the tower has gone. The part's own path, begun from rest a few frames later: nothing of it jumps.
    const carry=tall && sections.length?{sections:sections.map(s=>({...s})),go(parts,c,k,over) {
      if (c.c[1]<hitY) return null;
      c.sec=nearestOf(parts,c.c);
      return c.sec<0?null:ride(parts[c.sec],c,k,over,lay,wood);
    }}:null;
    timers.push({t:0,f:t=>{if (t<(carry?.03:tall?.5:.22)) return false;ctx.after(around,b.x,b.z,reach+3,{dx:0,dz:0,speed:1.5,weapon:'fall',carry});return true;}});
    if (weapon!=='car' && weapon!=='limb') for (let k=0;k<Math.min(3,1+Math.round(span/12));k++) {
      const a=R()*6.283,d=span*.28*R(),fx=b.x+Math.cos(a)*d,fz=b.z+Math.sin(a)*d;
      timers.push({t:0,f:t=>{if (t<last+.5+k*.6) return false;ctx.rubbleFire(fx,(ground(fx,fz))+heap.depth(fx,fz)*.8,fz,wood);return true;}});
    }
    events.emit('collapse',{x:b.x,y:b.base,z:b.z,size:span,height:b.height,ring:b.ring,material:b.material});
    dirty(b);
    yield;
    // What had fallen onto its floors before falls with them.
    yield* wreck.dropIn(b.id,{ground,random});
    // The rest is not seen yet: the heap comes up out of the dust.
    let top=.3;
    for (let k=0;k<60;k++) {const px=b.box[0]+random()*(b.box[3]-b.box[0]),pz=b.box[2]+random()*(b.box[5]-b.box[2]);top=Math.max(top,heap.depth(px,pz),lay(px,pz));}
    mound(b,b.ring,(px,pz)=>lay(px,pz),Math.min(top,pile*1.1),last,b.id+':rubble');
    yield;
    // What lit the ground beneath it is out.
    for (const t of source.tiles?.values?.() ?? []) {const covers=t.meta?.buildings?.covers;if (!covers?.length) continue;const keep=covers.filter(q=>{const m=q.outer.reduce((s,p)=>[s[0]+p[0]/q.outer.length,s[1]+p[1]/q.outer.length],[0,0]);return ringGap(b.ring,m[0],m[1])>1;});if (keep.length<covers.length) {covers.splice(0,covers.length,...keep);events.emit('dark',{x:b.x,y:b.roof,z:b.z});}}
  }

  // --- wings, posts, legs, drums -------------------------------------------------------------
  /** Whole triangles of a building in a test, from its tile and its patches: lifted and gone (`show`: from the picture, when what stands in for them is there). */
  function* take(b,box,test,show) {
    const pieces=[];
    for (const mesh of b.tile.group.children) {
      const packet=mesh.userData.packet;
      if (!packet?.index || !/^bldg/.test(packet.material)) continue;
      const mine=shells.ownTriangles(packet,b.id),list=mine?.length?findTriangles(packet,box,test,mine):[];
      if (!list.length) continue;
      pieces.push(lift(packet,list));
      if (packet.patch) shells.remove(mesh,packet,list);
      else {ledger.triangles(b.tile,packet,list);ctx.erase(b.tile,packet,list,show);}
      yield;
    }
    return pieces;
  }
  function wing(b,c,{dx=0,dz=0,speed=4,push=null}) {
    const tile=b.tile,fine=push?.detail ?? 1;
    // A roof on posts alone stands while half of them do.
    if (c.kind==='post') {
      const all=b.colliders.filter(q=>q.kind==='post'),walled=b.colliders.some(q=>q.kind==='building' && q.ring && q.y0<b.base+1.2);
      if (!walled && all.length>1) {
        c.gone=true;ledger.collider(tile,c);
        effects.dust(c.x ?? b.x,c.y0+.8,c.z ?? b.z,1.2,b.material,5);
        if (all.filter(q=>!q.gone).length*2<all.length+1) whole(b,c.x ?? b.x,c.y0+1,c.z ?? b.z,'car');
        else column(b,c,dx,dz,speed,fine);
        return 1;
      }
    }
    if (c.gone) return 0;
    c.gone=true;ledger.collider(tile,c);
    effects.dust(c.x ?? b.x,c.y0+.8,c.z ?? b.z,1.2,b.material,4);
    // What one blow takes off goes in one job, however many porches a street has: it was worked out porch by porch in the frame of the blow.
    if (!off || !jobs.includes(off.job)) {const list=off=[];jobs.push(list.job=ctx.named?.('wings',wings(list)) ?? wings(list));}
    off.push({b,c,dx,dz,speed,fine});
    return 1;
  }
  let off=null;
  function* wings(list) {
    off=null;
    const middle=q=>q.type==='cylinder'?[q.x,q.z]:q.ring.reduce((s,p)=>[s[0]+p[0]/q.ring.length,s[1]+p[1]/q.ring.length],[0,0]),box=[Infinity,Infinity,-Infinity,-Infinity],byHouse=new Map();
    for (const q of list) {
      const {b,c}=q,[cx,cz]=middle(c);
      q.cx=cx;q.cz=cz;q.reach=c.kind==='post'?7:0;q.R=Math.max(q.reach,c.type==='cylinder'?c.r+1:Math.max(...c.ring.map(p=>Math.hypot(p[0]-cx,p[1]-cz)))+1);
      box[0]=Math.min(box[0],cx-q.R);box[1]=Math.min(box[1],cz-q.R);box[2]=Math.max(box[2],cx+q.R);box[3]=Math.max(box[3],cz+q.R);
      if (!byHouse.has(b)) byHouse.set(b,[]);
      byHouse.get(b).push(q);
    }
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2,reach=Math.hypot(box[2]-box[0],box[3]-box[1])/2,around=yield* ctx.beforeIn(x,z,reach),show=[];
    for (const [b,mine] of byHouse) {
      yield;
      if (b.gone) continue;
      const tile=b.tile,walls=b.colliders.filter(q=>!q.gone && q.kind==='building' && q.ring),spots=b.colliders.filter(q=>!q.gone && q.kind==='post').map(middle),clusters=[],fine=mine[0].fine;
      const outside=(x,z)=>walls.every(w=>ringGap(w.ring,x,z)>.06);
      for (const q of mine) {
        const {c,cx,cz,reach,R}=q,test=(x,y,z)=>{
          const own=c.type==='cylinder'?Math.hypot(x-c.x,z-c.z)<c.r+.35:ringGap(c.ring,x,z)<(y>c.y1+.6?.75:.3);
          if (own && y>c.y0-.2) return outside(x,z) || c.kind==='post' && y<c.y1;
          if (!reach || y<c.y1-.9) return false;
          const d=Math.hypot(x-cx,z-cz);
          return d<reach && spots.every(([px,pz])=>Math.hypot(x-px,z-pz)>d) && outside(x,z);
        };
        const pieces=yield* take(b,[cx-R,c.y0-.6,cz-R,cx+R,Math.max(c.y1,b.roof)+5,cz+R],test,show);
        if (pieces.length) for (const k of yield* panelsIn(byMaterial(pieces),{cell:1.1/Math.sqrt(fine),seed:Math.round(cx*7),limit:6000})) {k.of=q;clusters.push(k);}
      }
      if (!clusters.length) continue;
      const low=Math.min(...mine.map(q=>q.c.y0));
      yield* wreck.addIn(clusters,{materialFor,ruin,ground:groundCache(low+.6),random:R,parent:groupOf(tile.key),core:BACKS[b.material] ?? BACKS.wood,stuff:b.material,
        move:(q,k)=>{const {c,dx,dz,speed}=q.of;return {x:q.c[0]+dx*speed*.12*(.4+k())+(k()-.5)*.9,z:q.c[2]+dz*speed*.12*(.4+k())+(k()-.5)*.9,start:.02+k()*.16+(q.c[1]>c.y1-.5?.12:0),vy:k()*speed*.12,spin:.4,lean:.7,sink:.15};}});
      for (const f of show.splice(0)) f();
      effects.dust(mine[0].cx,mine[0].c.y0+.8,mine[0].cz,1.6,b.material,7);
      dirty(b);
    }
    for (const f of show) f();
    const {dx,dz,speed}=list[0];
    ctx.after(around,x,z,reach,{dx,dz,speed,weapon:'fall'});
  }
  /** One post of several: only its own shaft goes. */
  function column(b,c,dx,dz,speed,fine=1) {
    const x=c.x ?? c.ring.reduce((s,p)=>s+p[0],0)/c.ring.length,z=c.z ?? c.ring.reduce((s,p)=>s+p[1],0)/c.ring.length,r0=(c.r ?? .4)+.3;
    // Cut through, not picked up: a pipe or a leg is drawn as one long piece, so only a cut takes its middle out.
    const y0=c.y0-.5,y1=c.y1-.2,solid=boxSolid([[1,0,0,x+r0],[-1,0,0,-(x-r0)],[0,1,0,y1],[0,-1,0,-y0],[0,0,1,z+r0],[0,0,-1,-(z-r0)]],[x-r0,y0,z-r0,x+r0,y1,z+r0]);
    b.cuts.push([solid]);
    const job=(function* () {
      const cut=yield* shells.cutting(b.tile,b.id,[solid]);
      if (b.gone) return;
      cut.apply();
      const pieces=[...cut.fallen,...cut.inner];
      if (pieces.length) yield* wreck.addIn(yield* panelsIn(byMaterial(pieces),{cell:1.3/Math.sqrt(fine),seed:7,limit:900}),{materialFor,ruin,ground:groundCache(c.y0+.6),random:R,parent:groupOf(b.tile.key),move:(q,k)=>({x:q.c[0]+dx*speed*.15+(k()-.5),z:q.c[2]+dz*speed*.15+(k()-.5),start:k()*.08,vy:1,spin:.4,sink:0})});
      dirty(b);
    })();
    jobs.push(ctx.named?.('column',job) ?? job);
  }
  /** A leg of a tower: it goes, and the tower over when what is left cannot hold it up. */
  function leg(b,c,how) {
    if (c.gone) return 0;
    c.gone=true;ledger.collider(b.tile,c);
    const legs=b.colliders.filter(q=>q.kind==='post' && Math.hypot(q.x-b.x,q.z-b.z)>.8),live=legs.filter(q=>!q.gone);
    // The shaft, cut through where it was struck, and the bracing round it.
    const at=Math.max(c.y0+1.2,Math.min(c.y1-1,how.y ?? c.y0+3)),y0=at-1.4,y1=at+1.6;
    column(b,{...c,y0,y1},how.dx ?? 0,how.dz ?? 0,how.speed ?? 3,how.push?.detail ?? 1);
    effects.sparks(c.x,at,c.z,0,0,1.2,16);
    events.emit('crash',{speed:8,x:c.x,y:at,z:c.z,kind:'pole'});
    // Over the side that has lost most.
    // Two neighbours gone, a quarter of them gone, or the middle outside what is left: it goes over.
    const hull=live.map(q=>[q.x,q.z]),ring=legs.slice().sort((p,q)=>Math.atan2(p.z-b.z,p.x-b.x)-Math.atan2(q.z-b.z,q.x-b.x)),pair=ring.some((q,i)=>q.gone && ring[(i+1)%ring.length].gone);
    if (pair || live.length<Math.ceil(legs.length*.76) || hull.length<3 || !inRing(convex(hull),b.x,b.z)) {
      let ox=0,oz=0;
      for (const q of legs.filter(q=>q.gone)) {ox+=q.x-b.x;oz+=q.z-b.z;}
      const l=Math.hypot(ox,oz) || 1;
      topple.fall(b,{dx:ox/l,dz:oz/l});
    }
    return 1;
  }
  /** A drum or a tower with nothing more to give: over in the way of the blow, or down where it stands. */
  function drum(b,{x,z,weapon,toward=false}) {
    const r=Math.sqrt(b.area/Math.PI),dx=(b.x-x)*(toward?-1:1),dz=(b.z-z)*(toward?-1:1),l=Math.hypot(dx,dz) || 1;
    if (b.height>r*2.2 || b.kind==='water_tower') topple.fall(b,{dx:dx/l,dz:dz/l});
    else whole(b,x,b.base+b.height*.4,z,weapon);
  }
  const convex=points=>{const p=[...points].sort((a,b)=>a[0]-b[0] || a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{const h=[];for (const q of list) {while (h.length>1 && cross(h[h.length-2],h[h.length-1],q)<=0) h.pop();h.push(q);}h.pop();return h;};return [...half(p),...half(p.reverse())];};
  return {groundCache,restAt,bays,whole,wing,leg,drum,fallen,afterDraw,partTriangles,reapply:tile=>topple.reapply(tile),
    update(dt) {topple.update(dt);},
    reset() {for (const f of fallen) f.handle.remove();fallen.length=0;topple.reset();},
  };
}
