// A placed thing broken by a blow: the pieces it is made of (breakup.js) that the blow was too much for fly, what they held up
// comes down, and the rest stands where it stood, open, with what is inside it to be seen, solid, to be hit again.
import * as THREE from 'three';
import {BREAK,RAW,blowAt,breaking,thrownAt} from './breakup.js';
import {contacts,standing} from '../../world/support.js';
import {MATTER} from '../../world/matter.js';
import {boxesOf} from '../core/standins.js';
import {SCHEMES,linear} from '../../gen/recreation/palette.js';
import {clamp} from '../core/math.js';
import {note,noting} from '../../world/undo.js';

const PAINT=SCHEMES.map(s=>s.map(linear));
// How the shader of the kits' pieces (gen/recreation/materials.js) takes its paint down.
const DULL=.74,FEW=.14;

/** hooks: {source,world,wreck,stands,flung (what is left and what flies is drawn with),groundCache(y),groupOf(key),quick(name,generator),ledger,random,dirty} */
export function createBursts({source,world,wreck,stands,flung,groundCache,groupOf,quick,ledger,random:R,dirty}) {
  const made=new Map(),left=[],V=new THREE.Vector3();
  let serial=0;
  const protoOf=kind=>source.instancer?.prototypes?.[kind];

  /** The pieces of a kind, made a little at a time on first need. */
  function* ready(kind,matter) {
    if (made.has(kind)) return made.get(kind);
    const proto=protoOf(kind),got=proto?yield* breaking(kind,proto.parts ?? [proto],matter):null;
    if (!made.has(kind)) made.set(kind,got);
    return made.get(kind);
  }
  function now(kind,matter) {const g=ready(kind,matter);for (;;) {const n=g.next();if (n.done) return n.value;}}

  /** Pieces of one placed row, as support.js and the wreck want them. */
  function place(row,pieces) {
    const [X,Y,Z,yaw,sx,sy,sz]=row,c=Math.cos(yaw),s=Math.sin(yaw),out=[],turn=(x,z)=>[x*c+z*s,-x*s+z*c];
    for (const q of pieces) {
      const b=q.box,[mx,mz]=turn(b.x*sx,b.z*sz),[ax,az]=turn(b.ux*sx,b.uz*sz),l=Math.hypot(ax,az) || 1,wide=Math.hypot(b.uz*sx,b.ux*sz),[cx,cz]=turn(q.c0[0]*sx,q.c0[2]*sz);
      const axes=q.axes.map(a=>{const [x,z]=turn(a[0]*sx,a[2]*sz);return [x,a[1]*sy,z];}),long=axes.map(a=>Math.hypot(...a) || 1);
      out.push({q,x:X+mx,z:Z+mz,ux:ax/l,uz:az/l,hu:b.hu*l,hv:b.hv*wide,r:Math.hypot(b.hu*l,b.hv*wide),y0:Y+b.y0*sy,y1:Y+b.y1*sy,reach:MATTER[q.matter].reach+.4,at:[X+cx,Y+q.c0[1]*sy,Z+cz],axes:axes.map((a,i)=>a.map(v=>v/long[i])),half:q.half.map((h,i)=>h*long[i])});
    }
    return out;
  }
  const gap=(n,x,y,z)=>{const a=Math.max(0,Math.abs((x-n.x)*n.ux+(z-n.z)*n.uz)-n.hu),b=Math.max(0,Math.abs(-(x-n.x)*n.uz+(z-n.z)*n.ux)-n.hv),c=y<n.y0?n.y0-y:y>n.y1?y-n.y1:0;return Math.hypot(a,b,c);};
  /**
   * What a blow does to pieces that stand. blow {x,y,z,power,core}, or null: all of it goes.
   * -> {go:[node with .blow], fall:[...], stay:[...]} or null when nothing gives.
   */
  function decide(nodes,blow) {
    const go=[],gone=new Set();
    nodes.forEach((n,i)=>{
      n.blow=blow?blowAt(blow.power,blow.core,gap(n,blow.x,blow.y,blow.z)):0;
      n.firm??=.78+R()*.44;
      if (!blow || n.blow>BREAK[n.q.matter].hold*n.firm) {go.push(n);gone.add(i);}
    });
    // What held is the weaker for it.
    if (blow) for (const n of nodes) n.firm*=1-.4*Math.min(1,n.blow/(BREAK[n.q.matter].hold*n.firm));
    if (!go.length) return null;
    if (gone.size===nodes.length) return {go,fall:[],stay:[]};
    for (const n of nodes) n.held??=(g=>!g || n.y0<g.y+.3)(world.groundAt(n.x,n.z,n.y0+1));
    const stands=standing(nodes,contacts(nodes,.12),gone),fall=[],stay=[];
    nodes.forEach((n,i)=>{if (!gone.has(i)) (stands[i]?stay:fall).push(n);});
    // Held at one side only, with its weight beyond its feet, it goes over.
    if (stay.length && !balanced(stay)) fall.push(...stay.splice(0));
    // A few sticks left standing are swept down with the rest.
    const size=list=>list.reduce((s,n)=>s+n.q.area,0);
    if (size(stay)<size(nodes)*FEW) {fall.push(...stay);stay.length=0;}
    return {go,fall,stay};
  }
  /** Is the middle of its weight over what holds it to the ground, or near enough? */
  function balanced(stay) {
    let x=0,z=0,all=0;
    const feet=[];
    for (const n of stay) {const m=n.q.area*n.q.kg;x+=n.x*m;z+=n.z*m;all+=m;if (n.held) for (const [u,v] of [[1,1],[-1,1],[1,-1],[-1,-1]]) feet.push([n.x+n.ux*n.hu*u-n.uz*n.hv*v,n.z+n.uz*n.hu*u+n.ux*n.hv*v]);}
    if (!feet.length) return true; // hung or carried by something else
    x/=all;z/=all;
    for (let k=0;k<16;k++) {const c=Math.cos(k*Math.PI/8),s=Math.sin(k*Math.PI/8);if (Math.max(...feet.map(p=>p[0]*c+p[1]*s))+.35<x*c+z*s) return false;}
    return true;
  }
  /** Colours of a piece as its row wore them, darker the nearer the fire. */
  function tones(row,n,burnt,scorch) {
    const {c,s,count}=n.q,paint=PAINT[clamp(Math.round(row[7]),0,PAINT.length-1)],out=new Float32Array(count*3),k0=burnt?.14:scorch*(.9+.2*((n.at[0]*7.3+n.at[2]*3.1)%1+1)%1);
    for (let i=0;i<count;i++) {
      const slot=s[i],from=slot && slot!==RAW?paint[slot-1]:null;
      for (let j=0;j<3;j++) out[i*3+j]=(from?from[j]:c[i*3+j])*(slot===RAW?1:row[8+j]*DULL)*k0;
    }
    return out;
  }
  const mesh=(row,n,burnt,scorch)=>({mesh:{q:n.q,row,colours:tones(row,n,burnt,scorch)},tris:null,c:n.at.slice(),axes:n.axes,half:n.half,n});

  /** Where a piece comes down: thrown by the blow, held up by the air as light broad things are, stopped by the walls round about. */
  function flight(n,how,ground) {
    const {at,dx=0,dz=0,speed=4,weapon}=how,[x,y,z]=n.at,kg=n.q.kg,thrown=n.blow>0?thrownAt(n.blow,kg):0;
    let vx=0,vy=0,vz=0;
    if (thrown && at) {
      const ox=x-at.x,oy=y-at.y,oz=z-at.z,d=Math.hypot(ox,oy,oz) || 1,v=thrown*(.65+.7*R());
      vx=ox/d*v+(R()-.5)*v*.35;vz=oz/d*v+(R()-.5)*v*.35;vy=Math.max(-1,oy/d*v*.7)+v*(.12+.3*R());
      if (weapon==='car') {vx=vx*.35+dx*speed*(.35+.3*R())/(1+kg/90);vz=vz*.35+dz*speed*(.35+.3*R())/(1+kg/90);vy*=.6;}
    } else {const a=R()*6.283,v=.25+R()*.9;vx=Math.cos(a)*v+dx*.6;vz=Math.sin(a)*v+dz*.6;vy=R()*.3;}
    const drop=Math.max(0,y-ground(x,z)),T=(vy+Math.sqrt(vy*vy+19.62*drop))/9.81,far=Math.hypot(vx,vz)*T,slow=1/(1+far*(kg<20?.09:.03));
    let gx=vx*T*slow,gz=vz*T*slow;
    const l=Math.hypot(gx,gz);
    if (l>1.6 && world.raycast) {const w=world.raycast(x,y+.1,z,gx/l,0,gz/l,l,{posts:false,ground:false,sheer:false});if (w && w.t<l) {const k=Math.max(0,w.t-.35)/l*(.7+.3*R());gx*=k;gz*=k;}}
    return {x:x+gx,z:z+gz,vy,spin:thrown?clamp(thrown*.16/(.4+n.half[0]),0,1.6):.1,lean:.7,sink:.05,bulk:n.q.matter==='wood'?.55:.8};
  }

  /** Drawing of it all, over the next frames. show(): takes what stood there out of the picture. */
  function* draw(row,tile,plan,how,show,rem) {
    const burnt=Boolean(how.burnt),ground=groundCache(Math.min(...[...plan.go,...plan.fall,...plan.stay].map(n=>n.y0))+.5),at=how.at,scorch=n=>at && how.weapon!=='car' && how.weapon!=='bullet'?1-.55*Math.exp(-gap(n,at.x,at.y,at.z)/2.2):1;
    // The higher up in it the later: over its own foot, for what stood on the roof of a tower that has gone is hundreds of metres over the ground.
    const loose=[...plan.go,...plan.fall].map(n=>mesh(row,n,burnt,scorch(n))),foot=loose.reduce((y,{n})=>Math.min(y,n.y0),Infinity);
    const once=()=>{show();for (const m of rem?.handle?.meshes ?? []) m.visible=true;return false;};
    // What stays is made first and shown together with what flies, in the frame in which the whole thing goes.
    if (rem) {
      const h=yield* wreck.addIn(plan.stay.map(n=>mesh(row,n,burnt,scorch(n))),{ruin:stands,ground,random:R,parent:groupOf(tile.key),move:()=>({stay:true,start:0})});
      for (const m of h.meshes) m.visible=false;
      if (rem.over) h.remove();else rem.handle=h;
    }
    const parts=how.carry?.sections ?? []; // of the tower it stood on (fall.js)
    const h=yield* wreck.addIn(loose,{ruin:flung,ground,random:R,parent:groupOf(tile.key),hold:once,sections:parts,
      move(c) {const n=c.n,carried=parts.length?how.carry.go(parts,c,R,ground):null;if (carried) return carried;const go=flight(n,how,ground);return {...go,start:n.blow>0?(at?gap(n,at.x,at.y,at.z)/300:0):.06+R()*.3+.05*(n.y0-foot)};}});
    dirty(h.box);
  }
  /** Bodies for what stands: upright boxes read off its triangles, as for any piece. */
  function bodies(rem) {
    const {row,stay}=rem,list=stay.map(n=>n.q),count=list.reduce((s,q)=>s+q.count,0),p=new Float32Array(count*3),box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    let o=0;
    for (const q of list) {p.set(q.p,o);o+=q.count*3;}
    for (let i=0;i<p.length;i++) {box[i%3]=Math.min(box[i%3],p[i]);box[i%3+3]=Math.max(box[i%3+3],p[i]);}
    const [X,Y,Z,yaw,sx,sy,sz]=row,c=Math.cos(yaw),s=Math.sin(yaw),at=(x,z)=>[X+x*sx*c+z*sz*s,Z-x*sx*s+z*sz*c];
    return boxesOf({p,box,count:count/3}).map(([x0,z0,x1,z1,y0,y1])=>({type:'prism',kind:'remains',id:rem.id,material:rem.matter,ring:[at(x0,z0),at(x1,z0),at(x1,z1),at(x0,z1)],y0:Y+y0*sy-.1,y1:Y+y1*sy,unseen:true,remains:rem}));
  }
  /** What is left standing after a blow, and what falls: rem is what stood before (a remainder hit again), or null for a whole thing. */
  function settle(tile,row,matter,plan,how,show) {
    let rem=null;
    if (plan.stay.length) {
      rem={id:'remains:'+ ++serial,tile,row,matter,stay:plan.stay,handle:null,over:false,colliders:[],hp:30,rest:false,held:true};
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity,y0=Infinity,y1=-Infinity;
      for (const n of plan.stay) {x0=Math.min(x0,n.x-n.r);x1=Math.max(x1,n.x+n.r);z0=Math.min(z0,n.z-n.r);z1=Math.max(z1,n.z+n.r);y0=Math.min(y0,n.y0);y1=Math.max(y1,n.y1);}
      Object.assign(rem,{x:(x0+x1)/2,z:(z0+z1)/2,hu:(x1-x0)/2,hv:(z1-z0)/2,y0,y1});
      rem.colliders=bodies(rem);
      tile.colliders.push(...rem.colliders);tile.grid=null;
      ledger.add(tile,rem.colliders);
      left.push(rem);
    }
    quick('burst',draw(row,tile,plan,how,show,rem));
    return rem;
  }
  function clear(rem) {
    rem.over=rem.rest=true;rem.held=false;
    for (const c of rem.colliders) c.gone=true;
    // The tile may have left and come back as another since.
    for (const tile of new Set([rem.tile,source.tileAt?.(rem.x,rem.z)])) if (tile) {for (const c of rem.colliders) {const i=tile.colliders.indexOf(c);if (i>=0) tile.colliders.splice(i,1);}tile.grid=null;}
    const i=left.indexOf(rem);
    if (i>=0) left.splice(i,1);
  }
  return {
    ready,now,left,made:kind=>made.has(kind),
    /** Has this kind pieces to come apart in? */
    can:(kind,matter)=>Boolean(now(kind,matter)?.pieces.length>1),
    /** What a blow would do to a placed thing: a plan for `burst`, or null when it stands. */
    plan(n,matter,blow) {const b=now(n.kind,matter);return b?.pieces.length>1?decide(place(n.packet.data.slice(n.o,n.o+12),b.pieces),blow):null;},
    /** The thing whose row was taken out goes by its plan. Returns where it had panes: [[x,y,z,area]]. */
    burst(n,row,matter,plan,how,show) {
      settle(n.tile,row,matter,plan,how,show);
      const c=Math.cos(row[3]),s=Math.sin(row[3]);
      return (made.get(n.kind)?.glass ?? []).map(([x,y,z,a])=>[row[0]+x*row[4]*c+z*row[6]*s,row[1]+y*row[5],row[2]-x*row[4]*s+z*row[6]*c,a]);
    },
    /** A blow to what was left standing. Returns true when something gave. */
    again(rem,blow,how) {
      if (rem.over) return false;
      const plan=decide(rem.stay,blow);
      if (!plan) return false;
      const old=rem;
      clear(old);
      const shown=on=>{for (const m of old.handle?.meshes ?? []) m.visible=on;};
      // A game that goes back in time wants it again: it is hidden, not thrown away.
      if (noting()) note({run() {old.over=old.rest=false;old.held=true;shown(true);left.push(old);}});
      settle(source.tileAt?.(rem.x,rem.z) ?? rem.tile,rem.row,rem.matter,plan,how,()=>{if (noting()) shown(false);else old.handle?.remove();});
      return true;
    },
    near:(x,z,r)=>left.filter(q=>Math.hypot(Math.max(0,Math.abs(q.x-x)-q.hu),Math.max(0,Math.abs(q.z-z)-q.hv))<r),
    gap:(rem,x,y,z)=>Math.min(...rem.stay.map(n=>gap(n,x,y,z))),
    /** After an undo: only those whose drawing is still there. */
    sift() {for (let i=left.length-1;i>=0;i--) if (!left[i].handle || left[i].handle.gone) {left[i].over=true;left.splice(i,1);}},
    reset() {left.length=0;},
  };
}
