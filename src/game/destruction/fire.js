// What burns, and what catches from it. A fire belongs to one thing (a tree, a wall, a bench, a patch of grass) and
// stands on it until its fuel is gone; heat reaches neighbours by distance, wind and matter; water stops it.
import {fuelOf,heatOn,kindling,soak,strength} from '../../world/fire-rules.js';
import {MATTER} from '../../world/matter.js';
import {keyOf} from '../../world/destruction.js';
import {clamp} from '../core/math.js';
import {env} from '../../render/environment.js';

const GRASS=1.7;

/**
 * hooks: {nodes(x,z,r) -> burnable pieces, buildingOf(c), breakNodes(list,how), burnTree(c,fire), treeDone(c,fire),
 * shrubs(x,z,r), takeShrub(s), tintNode(node,k), char(b,x,y,z,r,k), hurtBuilding(b,amount,hit), vehicles(x,z,r), jets}
 * homes:false leaves buildings to the caller, who stands fires on them with hold(); they still heat what grows round them.
 */
export function createFire({world,effects,events,hooks,random,detail=1,max=16,homes=true}) {
  const wets=[],fires=[],heats=new Map(),done=new Set(),R=random,r=(a,b)=>a+R()*(b-a),LIMIT=Math.round(max*Math.min(1.3,detail)),PATCHES=Math.round(14*detail);
  let turn=0,clock=0;
  const wind=()=>effects.particles.wind;
  const wetAt=(x,y,z)=>{const w=world.waterAt?.(x,z);return Boolean(w && y<w.y+.12);};
  const count=type=>fires.reduce((s,f)=>s+(f.type===type?1:0),0);
  // The season: snow and melt wet what stands outside; a dormant summer or autumn dries grass and leaves.
  const season=()=>({wet:clamp((env.uSnow?.value ?? 0)*1.6+(env.uWet?.value ?? 0)*.8,0,1),dry:clamp((env.uAutumn?.value ?? 0)*(1-(env.uSnow?.value ?? 0)),0,1),leaf:env.uLeaf?.value ?? 1});
  const outside=q=>q.type==='tree' || q.type==='shrub' || q.type==='grass' || q.type==='panel' || q.type==='node';

  const crowns=[];
  /** A crown reaches further than its trunk, above the lowest limbs. */
  function crownOf(c,high) {
    if (high===null || high<c.y0+2.4 || !world.solids?.crowns) return .6;
    for (const t of world.solids.crowns(c.x,c.z,.5,crowns)) if (Math.hypot(t.x-c.x,t.z-c.z)<.4) return Math.min(4,t.r*.8);
    return 1.2;
  }
  // --- what could burn here -----------------------------------------------------------
  function candidates(x,z,reach,high=null) {
    const out=[],sky=season();
    for (const c of world.colliders(x,z,reach+2.5) ?? []) {
      if (c.gone || c.kind==='car' || c.kind==='rubble' || c.kind==='remains') continue;
      const kind=c.kind ?? 'building';
      if (kind==='tree') {if (!done.has(keyOf(c))) out.push({id:keyOf(c),type:'tree',c,x:c.x,y:high===null?c.y0+1.4:clamp(high,c.y0+1,c.y1),z:c.z,r:crownOf(c,high),size:Math.min(3.2,1.1+c.r*4),burn:.5+.12*sky.leaf+.14*sky.dry,fuel:(30+c.r*40)*(.7+.3*sky.leaf)});continue;}
      if (kind==='building') {
        if (!homes) continue;
        const b=hooks.buildingOf(c);
        if (!b || b.gone || done.has(b.id) || !/wood/.test(b.material) && !(b.material==='brick' && b.area<500)) continue;
        // The wall nearest the heat is what would light.
        let best=Infinity,px=0,pz=0,nx=0,nz=1;
        for (let i=0,j=b.ring.length-1;i<b.ring.length;j=i++) {
          const p=b.ring[j],q=b.ring[i],ux=q[0]-p[0],uz=q[1]-p[1],l=ux*ux+uz*uz || 1,t=clamp(((x-p[0])*ux+(z-p[1])*uz)/l,.06,.94),ex=p[0]+ux*t,ez=p[1]+uz*t,d=Math.hypot(x-ex,z-ez);
          if (d<best) {best=d;px=ex;pz=ez;}
        }
        [nx,nz]=hooks.wallNormal(b,px,pz);
        out.push({id:`${b.id}/${Math.round(px/3)},${Math.round(pz/3)}`,type:'building',b,x:px,y:b.base+.6,z:pz,nx,nz,r:.4,size:1.8,burn:b.material==='wood'?.6:.3,fuel:80});
        continue;
      }
      if (/^(fence|dock|porch|deck)$/.test(kind) && c.material==='wood') {
        const n=c.ring.length,cx=c.ring.reduce((s,p)=>s+p[0],0)/n,cz=c.ring.reduce((s,p)=>s+p[1],0)/n,a=c.ring[0],b2=c.ring[1],l=Math.hypot(b2[0]-a[0],b2[1]-a[1]);
        if (l>14) continue;
        out.push({id:'p:'+keyOf(c)+cx.toFixed(1)+cz.toFixed(1),type:'panel',c,x:cx,y:kind==='dock'?c.y1-.3:c.y0+.5,z:cz,r:Math.min(1.6,l*.4),size:1.1,length:Math.min(3.5,l*.8),fx:(b2[0]-a[0])/(l || 1),fz:(b2[1]-a[1])/(l || 1),burn:kind==='dock'?.4:.75,fuel:38});
      }
    }
    for (const n of hooks.nodes(x,z,reach)) {
      const m=MATTER[n.rule.matter],size=Math.max(.45,Math.cbrt(n.w*n.d*n.h)*1.25);
      if (m.burn<=0 || n.key && done.has(n.key) || size<.3) continue;
      out.push({id:n.key,type:'node',node:n,x:n.x,y:n.y0+n.h*.2,z:n.z,r:Math.min(1.2,n.r*.6),size:Math.min(2.6,size),length:Math.min(3,n.hu*1.7),width:Math.min(2,n.hv*1.7),fx:n.ux,fz:n.uz,burn:m.burn,fuel:fuelOf(m.fuel,size)});
    }
    for (const s of hooks.shrubs(x,z,reach)) {
      const id=`s:${s.x.toFixed(1)},${s.z.toFixed(1)}`;
      if (!done.has(id) && s.height>.3) out.push({id,type:'shrub',shrub:s,x:s.x,y:s.y+.15,z:s.z,r:s.radius*.6,size:Math.max(.5,s.radius*1.3),burn:.5+.25*sky.dry,fuel:9+s.height*7});
    }
    for (const v of hooks.vehicles(x,z,reach)) out.push({id:v,type:'vehicle',v,x:v.x,y:v.y+.5,z:v.z,r:1,size:2,burn:.35,fuel:40});
    // Dry grass: the lattice cells round about, sparse.
    if (fires.length<LIMIT+PATCHES && count('grass')<PATCHES) for (let k=0;k<3;k++) {
      const a=R()*6.283,d=reach*.35*(.5+R()*.5),i=Math.round((x+Math.cos(a)*d)/GRASS),j=Math.round((z+Math.sin(a)*d)/GRASS),id=`g:${i},${j}`;
      if (done.has(id)) continue;
      const gx=i*GRASS,gz=j*GRASS,g=world.groundAt(gx,gz);
      if (g && /^(ground|grass)$/.test(g.surface) && !wetAt(gx,g.y,gz) && sky.wet<.6) out.push({id,type:'grass',x:gx,y:g.y,z:gz,r:.3,size:.8,length:1.9,width:1.5,burn:.3+.35*sky.dry,fuel:r(8,14),low:true});
    }
    return out;
  }

  // --- water ------------------------------------------------------------------------
  const DRIES=45;
  /** How wet a place still is from water thrown on it, 0..1. */
  function damp(x,y,z) {
    let most=0;
    for (const w of wets) {const d=Math.hypot(w.x-x,w.y-y,w.z-z)/w.r;if (d<1) most=Math.max(most,w.k*Math.min(1,1.4*(1-d*d))*(1-(clock-w.t)/DRIES));}
    return most;
  }
  /** Water comes down: fires in reach are knocked back or out by the share that reaches them, and for a while nothing there lights
   *  easily. Returns how many went out and how many it reached. */
  function douse(x,y,z,radius,amount=1) {
    const got={out:0,hit:0};
    for (let i=wets.length-1;i>=0;i--) if (clock-wets[i].t>DRIES) wets.splice(i,1);
    wets.push({x,y,z,r:radius,k:Math.min(1,amount),t:clock});
    if (wets.length>60) wets.shift();
    for (const f of fires) {
      if (f.held || f.ended) continue;
      const d=Math.max(0,Math.hypot(f.x-x,(f.y+f.size*.4-y)*.7,f.z-z)-f.size*.4);
      if (d>=radius) continue;
      const was=f.out ?? 0;
      f.out=was+amount*Math.min(1,1.4*(1-(d/radius)**2))/Math.max(.8,f.size*.35);
      got.hit++;
      if (was<1 && f.out>=1) got.out++;
    }
    for (const [id,h] of heats) if (h.at && Math.hypot(h.at.x-x,h.at.y-y,h.at.z-z)<radius) heats.delete(id);
    return got;
  }
  /** A fire the caller keeps: where it stands, how it is shaped and how strong it is are theirs to set (want 0..1), until it is released. */
  function hold(o) {
    const f={id:Symbol('held'),type:'held',held:true,key:Symbol('fire'),fx:1,fz:0,length:2,width:1,height:.3,tall:1,size:2,t:0,k:0,want:0,age:0,beat:R()*.8,sound:R(),r:1,smoke:1,...o};
    fires.push(f);
    return f;
  }
  function release(f) {const i=fires.indexOf(f);if (i>=0) fires.splice(i,1);}
  function burnHeld(f,dt) {
    f.t+=dt;
    f.k=f.want;
    if (f.k<=.015) return;
    effects.blaze(f.key,{x:f.x,y:f.y,z:f.z,fx:f.fx,fz:f.fz,length:f.length,width:f.width,height:f.height,k:f.k,tall:f.tall,smoke:f.smoke,foot:f.foot,wall:f.face ?? null,sheets:f.sheets},dt);
    f.sound-=dt;
    if (f.sound<0) {f.sound=1.1+R()*.6;events.emit('crackle',{x:f.x,y:f.y,z:f.z,k:f.k});}
    f.beat+=dt;
    if (f.beat>.8) {f.beat=0;if (f.k>.35) spread(f);}
  }

  function light(q,{k=1,by=null}={}) {
    if (fires.some(f=>f.id===q.id)) return null;
    if (wets.length && damp(q.x,q.y,q.z)>.25) return null;
    if (q.type==='vehicle') {q.v.ignite?.();return q;}
    if (wetAt(q.x,q.y+.2,q.z)) return null;
    const things=fires.length-count('grass')-count('held');
    if (q.type==='grass'?count('grass')>=PATCHES:things>=LIMIT) return null;
    const f={length:q.size,width:q.size*.8,height:.25,fx:1,fz:0,...q,key:Symbol('fire'),t:0,k:0,peak:k,age:(by?.age ?? -1)+1,beat:R(),sound:R(),extra:0};
    done.add(q.id);heats.delete(q.id);
    if (q.type==='tree') {
      const t=hooks.burnTree(q.c,f);
      if (!t) return null;
      Object.assign(f,{tree:t,base:t.y,tall:1.15,length:Math.min(6,t.radius*1.7),width:Math.min(6,t.radius*1.7),height:t.height*.3});
    }
    if (q.type==='building') {
      f.b.burning=(f.b.burning ?? 0)+1;
      // It starts at the foot of the wall, where the ground is.
      const g=f.up?null:world.groundAt(f.x+f.nx*.3,f.z+f.nz*.3,f.b.base+1);
      if (g) f.y=clamp(g.y+.06,f.b.base-1.6,f.b.base+.6);
      Object.assign(f,{fx:-f.nz,fz:f.nx,length:f.wide ?? 2.4,width:f.wide?.3:.5,height:f.wide?.25:.5,tall:1.35,x:f.x+f.nx*.18,z:f.z+f.nz*.18});
    }
    fires.push(f);
    return f;
  }
  /** Set light to what is at a point. force: light the nearest burnable thing at once. */
  function ignite(x,y,z,{heat=1.5,reach=2.4,force=false}={}) {
    const list=candidates(x,z,reach).map(q=>({q,d:Math.max(0,Math.hypot(q.x-x,q.z-z)-q.r)+Math.max(0,Math.abs(y-q.y)-2)*.5+(q.type==='grass'?2:0)})).filter(o=>o.d<reach).sort((a,b)=>a.d-b.d);
    if (!force) {for (const {q,d} of list.slice(0,14)) {const gain=heat*(1-d/reach)*kindling(1)/1.2,h=(heats.get(q.id)?.h ?? 0)+gain;heats.set(q.id,{h,t:clock,at:q});if (h>kindling(q.burn)) light(q);}return null;}
    for (const {q} of list) {const f=light(q);if (f) return f;}
    return null;
  }
  /** Fuel on the ground or a heap that burns by itself. */
  function bed(o) {
    if (fires.length>=LIMIT+PATCHES) return null;
    const f={id:Symbol('bed'),type:'bed',key:Symbol('fire'),fx:1,fz:0,length:2,width:2,height:.3,size:2,t:0,k:0,peak:1,age:0,beat:R(),sound:0,fuel:60,r:1,...o};
    fires.push(f);
    return f;
  }
  /** What burns but is not ours, vehicles above all, heats its surroundings too. */
  function radiate(list) {
    for (const o of list) spread({id:o.id,age:0,size:o.size ?? 2.4,...o});
  }
  let beat=0;
  function spread(f) {
    const wet=season().wet,w=wind(),reach=2.2+f.size*1.4,src={x:f.x,y:f.y,z:f.z,size:f.size,k:f.k};
    for (const q of candidates(f.x+w.x*.25,f.z+w.z*.25,reach,f.y+f.size*.5)) {
      if (q.id===f.id || fires.some(o=>o.id===q.id)) continue;
      // The same house: fire runs along its wall by itself.
      // A crown to a crown takes a while: green leaves must dry before they light.
      const own=f.b && q.b===f.b?1.6:1,gain=heatOn(src,q,w)*own*(q.type==='grass'?.8:q.type==='tree'?.4:1)*Math.pow(.93,f.age);
      if (gain<=.01) continue;
      if (wets.length && damp(q.x,q.y,q.z)>.25) continue;
      const old=heats.get(q.id),h=soak(old?.h ?? 0,gain,old?Math.min(3,clock-old.t):.8);
      heats.set(q.id,{h,t:clock,at:q});
      if (h>kindling(q.burn,outside(q)?wet:0)*(.8+.4*R())) light(q,{by:f});
    }
    for (const n of hooks.nodes(f.x,f.z,.6+f.size*.4)) if (MATTER[n.rule.matter].burn<=0) hooks.sooted(n);
    if (heats.size>400) for (const [k,v] of heats) if (clock-v.t>20) heats.delete(k);
  }
  function end(f) {
    if (f.type==='node' && f.node.type==='inst') hooks.burntNode(f.node);
    else if (f.type==='panel') hooks.burntPanel(f.c);
    else if (f.type==='tree') hooks.treeDone(f.c,f);
    else if (f.type==='building') f.b.burning=Math.max(0,f.b.burning-1);
  }
  /** What it stood on is gone: it comes down with the rest, and burns on where that lies. rest(x,z): how high. */
  function drop(f,rest,fuel) {
    const run=f.type!=='building';
    Object.assign(f,{type:'bed',rest,sink:0,foot:null,face:null,b:null,up:false,tall:1,height:.25,length:clamp(f.length,1.5,2.8),width:run?f.width:1.6,fuel:fuel(f)});
    if (!run) {f.x-=f.nx*1.1;f.z-=f.nz*1.1;}
  }
  /** Every frame. */
  function update(dt) {
    clock+=dt;
    if ((beat+=dt)>1) {beat=0;radiate(hooks.alight());}
    for (const f of fires.slice()) {
      if (f.dropped) continue; // its house fell this very frame
      if (f.held) {burnHeld(f,dt);continue;}
      f.t+=dt;
      // A broken main, or a fall into water, puts it out.
      let out=f.out ?? 0;
      for (const j of hooks.jets) if (Math.hypot(j.x-f.x,j.z-f.z)<5.5+f.size) out+=dt*.28;
      if (f.out!==undefined || out) f.out=out;
      const k=f.k=strength(f.t,f.fuel)*f.peak*Math.max(0,1-out);
      if (f.t>=f.fuel || out>=1) {
        if (!f.ended) {f.ended=true;f.smoulder=14+f.size*8;if (out<1) end(f);}
        f.smoulder-=dt;
        if (f.tree) f.tree.burn.value.y=Math.max(0,f.tree.burn.value.y-dt*.05); // the last embers in the limbs go dark
        if (f.smoulder>0 && f.type!=='grass') effects.column(f.key,{x:f.x,y:f.y+.4,z:f.z,size:.6+f.size*.35,k:.28*Math.min(1,f.smoulder/10),shade:.22},dt);
        else fires.splice(fires.indexOf(f),1);
        continue;
      }
      if (f.type==='tree' && f.tree) { // climbs the crown, and stands where the tree stands or lies
        const t=f.tree,u=clamp(f.t/f.fuel*1.5,0,1);
        t.burn.value.x=Math.max(t.burn.value.x,clamp((f.t-3)/(f.fuel*.85),0,1));t.burn.value.y=k;
        // While the crown burns, the fire is as wide as the crown; before and after, it is the trunk's.
        const crown=t.burn.value.x>.06 && t.burn.value.x<.85 && season().leaf>.15;
        f.size=crown?clamp(t.radius*1.15,f.trunk ??=f.size,6):f.trunk ?? f.size;
        // Burning leaves and bark fall: what lies under the crown takes heat from below.
        if (crown && k>.3 && R()<dt*.35) {const a=R()*6.283,d=R()*t.radius*.8,gx=t.x+Math.cos(a)*d,gz=t.z+Math.sin(a)*d,g=world.groundAt(gx,gz,t.y+2);if (g) ignite(gx,g.y+.2,gz,{heat:1.1,reach:1.8});}
        const along=t.angle>.3?.5:.12+.36*Math.sin(Math.min(1,u)*Math.PI*.5),s=Math.sin(t.angle),c=Math.cos(t.angle);
        f.x=t.x+t.dx*s*t.height*along;f.z=t.z+t.dz*s*t.height*along;
        f.y=(t.angle>1?world.groundAt(f.x,f.z,t.y+3)?.y ?? t.y:t.y+c*t.height*along-.5)+.1;
        // The crown goes as the front climbs through it: leaves curl and drop, burning, then black; embers ride up.
        const front=t.burn.value.x,eye=effects.eye,near=Math.hypot(eye.x-t.x,eye.z-t.z)<140;
        if (near && front>.03 && front<.97 && season().leaf>.15) {
          f.shed=(f.shed ?? 0)+dt*(.6+2.2*k)*Math.min(1.6,t.radius*.35);
          while (f.shed>1) {
            f.shed--;
            const h=Math.min(1,front*1.1+.1)*t.height*(.45+.5*R()),a=R()*6.283,d=R()*t.radius*.75,lx=t.x+t.dx*s*h+Math.cos(a)*d,lz=t.z+t.dz*s*h+Math.sin(a)*d,ly=t.y+c*h;
            const lit=R()<.45,tone=lit?[.5,.16,.03]:R()<.5?[.05,.035,.02]:[.22,.14,.06];
            effects.leaves(lx,ly,lz,.25,tone,.5);
            if (lit) effects.particles.fire({x:lx,y:ly,z:lz,vx:(R()-.5)*.8,vy:1+R()*2.2,vz:(R()-.5)*.8,size:.03,sizeEnd:.01,r:3.2,g:1.2,b:.2,r2:1.5,g2:.2,b2:.03,life:1.2+R()*2,lift:.3,drag:.6,wind:1,stretch:.1,weak:true});
          }
        }
      }
      if (f.rest) {
        const want=f.rest(f.x,f.z);
        f.sink+=9*dt;
        f.y=f.y>want+.02?Math.max(want,f.y-f.sink*dt):want;
        if (f.y<=want) f.sink=0;
      }
      if (k>.02) {
        effects.blaze(f.key,{x:f.x,y:f.y,z:f.z,fx:f.fx,fz:f.fz,length:f.length,width:f.width,height:f.height,k,tall:f.tall ?? (f.low?.75:1),smoke:f.low?.35:1,foot:f.foot,wall:f.type==='building'?f:f.face ?? null},dt);
        f.sound-=dt;
        if (f.sound<0) {f.sound=1.1+R()*.6;if (!f.low) events.emit('crackle',{x:f.x,y:f.y,z:f.z,k});}
      }
      if (!f.low) effects.column(f.key,{x:f.x,y:f.y+f.size*1.1,z:f.z,size:.8+f.size*.55,k:Math.max(k*.95,.12)},dt);
      f.beat+=dt;
      if (f.beat>.8) {
        f.beat=0;
        // Knocked out from under it.
        if (!f.rest && (f.type==='node' && !hooks.alive(f.node) || f.type==='panel' && f.c.gone)) drop(f,(x,z)=>(world.groundAt(x,z,f.y+.5)?.y ?? f.y)+.04,q=>Math.min(q.fuel,q.t+14));
        else scorch(f);
        if (k>.25 && (turn++&1 || fires.length<8)) spread(f);
      }
    }
  }
  /** What fire does to the thing it stands on, step by step. */
  function scorch(f) {
    const u=clamp(f.t/f.fuel,0,1);
    if (f.type==='node' && f.node.type==='inst') hooks.tintNode(f.node,1-.86*clamp(u*1.5,0,1));
    else if (f.type==='grass') {if (!f.marked && u>.18) {f.marked=true;const g=world.groundAt(f.x,f.z);if (g) effects.decals.add('scorch',f.x,g.y,f.z,g.nx ?? 0,g.ny ?? 1,g.nz ?? 0,2.5+R(),R()*6.3,{lift:.025});}}
    else if (f.type==='shrub') {if (!f.taken && u>.45) {f.taken=true;hooks.takeShrub(f.shrub);}}
    else if (f.type==='building' && !f.b.gone) {
      hooks.char(f.b,f.x,f.y+1.2,f.z,1.6+4.5*u,.3);
      if (u>.1 && !f.sooted) {f.sooted=true;effects.decals.add('soot',f.x+f.nx*.04,f.y+2.2,f.z+f.nz*.04,f.nx,0,f.nz,3.4,0,{upright:true,tall:1.7,lift:.05});}
      hooks.fireInBuilding(f,u);
    } else if (f.type==='panel' && u>.15 && !f.sooted) {f.sooted=true;hooks.charPanel(f.c);}
  }
  return {
    fires,ignite,light,bed,update,candidates,radiate,douse,damp,hold,release,
    get burning() {return fires.reduce((s,f)=>s+(f.ended?0:1),0);},
    /** A building falls: its fires go down with it. rest(x,z): the top of what it leaves. */
    fallWith(b,rest,test=null) {for (const f of fires) if (f.b===b && (!test || test(f))) drop(f,rest,q=>Math.max(q.t+18+R()*22,Math.min(q.fuel,q.t+60)));},
    dropFor(test) {for (let i=fires.length-1;i>=0;i--) if (test(fires[i])) {fires[i].dropped=true;fires.splice(i,1);}},
    reset() {fires.length=wets.length=0;heats.clear();done.clear();},
  };
}
