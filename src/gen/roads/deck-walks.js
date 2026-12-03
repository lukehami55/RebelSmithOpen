// Sidewalks carried by road bridges: a walk mapped along a deck is a raised strip outside its curb, as wide as a walk.
import {MeshBuilder} from '../../core/packets.js';
import {offsetLine,pointAt,project,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {corridor} from '../ground/clip.js';

export const WALK=1.9,STEP=.15;

/** Marks bridge edges: edge.walks={left,right}. */
export function markDeckWalks(paths,edges) {
  const along=paths.filter(p=>p.bridge && !p.crosswalk && p.cls!=='steps');
  for (const edge of edges) {
    if (!edge.bridge || edge.foot || edge.rank<2 || edge.freeway || edge.length<6) continue;
    const near=along.filter(p=>overlaps(p.box,edge.box,edge.half+7));
    if (!near.length) continue;
    const list=samples(edge.points,6),hit=[0,0];
    for (const s of list) for (const p of near) {
      const q=project(p.points,s.x,s.z);
      if (!q || q.distance<edge.half*.5 || q.distance>edge.half+6 || Math.abs(q.dx*s.dx+q.dz*s.dz)<.9) continue;
      hit[-(q.x-s.x)*s.dz+(q.z-s.z)*s.dx>0?1:0]++;
    }
    const left=hit[0]>list.length*.6 && !edge.middle,right=hit[1]>list.length*.6;
    if (left || right) edge.walks={left,right};
  }
}

/** What they add to a deck's plan. */
export function walkStrips(edge,points) {
  const out=[];
  for (const [side,on] of [[-1,edge.walks?.left],[1,edge.walks?.right]]) if (on) out.push(...corridor(offsetLine(points,side*(edge.half+WALK/2-.05)),WALK/2+.05));
  return out;
}

/** Slab and curb, along the deck. */
export function deckWalks(structures,joints,past,own) {
  const top=new MeshBuilder('sidewalk'),curb=new MeshBuilder('curb',{lod:'near',uv:true});
  for (const edge of structures.edges) {
    if (!edge.walks) continue;
    const {a,b}=joints.get(edge),station=s=>{
      const q=pointAt(edge.points,Math.max(.001,Math.min(edge.length-.001,s))),over=s<0?s:s>edge.length?s-edge.length:0;
      return {...q,x:q.x+q.dx*over,z:q.z+q.dz*over,s};
    };
    for (const [side,on] of [[-1,edge.walks.left],[1,edge.walks.right]]) if (on) {
      // From joint line to joint line, whichever way they lean.
      const beyond=(j,s)=>{const q=station(s),o=side*(edge.half+WALK/2);return past(j,q.x-q.dz*o,q.z+q.dx*o);};
      let s0=0,s1=edge.length;
      if (a) {s0=-12;while (s0<edge.length/2 && beyond(a,s0)<0) s0+=.1;}
      if (b) {s1=edge.length+12;while (s1>edge.length/2 && beyond(b,s1)<0) s1-=.1;}
      const n=Math.max(1,Math.ceil((s1-s0)/2.5)),list=Array.from({length:n+1},(_,k)=>station(s0+(s1-s0)*k/n));
      for (let i=1;i<list.length;i++) {
      const p=list[i-1],q=list[i];
      if (!own((p.x+q.x)/2,(p.z+q.z)/2)) continue;
      const at=(v,o,h)=>{
        const x=v.x-v.dz*side*o,z=v.z+v.dx*side*o;
        return [x,structures.height(edge,x,z)+h,z];
      };
      const i0=edge.half-.02,o1=edge.half+WALK+.02,face=(b_,A,B,C,D)=>side>0?b_.quad(A,B,C,D,b_.t?[[p.s,0],[p.s,.1],[q.s,.1],[q.s,0]]:null):b_.quad(D,C,B,A,b_.t?[[q.s,0],[q.s,.1],[p.s,.1],[p.s,0]]:null);
      face(top,at(p,i0+.12,STEP),at(p,o1,STEP),at(q,o1,STEP),at(q,i0+.12,STEP));
      face(curb,at(p,i0,-.02),at(p,i0+.03,STEP),at(q,i0+.03,STEP),at(q,i0,-.02));
      face(curb,at(p,i0+.03,STEP),at(p,i0+.14,STEP+.004),at(q,i0+.14,STEP+.004),at(q,i0+.03,STEP));
      }
    }
  }
  // Carried by a deck: what runs beneath must not take it for the ground.
  return [top,curb].map(m=>m.packet()).filter(Boolean).map(m=>Object.assign(m,{onDeck:true}));
}
