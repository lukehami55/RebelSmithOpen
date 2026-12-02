// Drivable lanes with connections. Points are [x,z]; World adds heights.
import {offsetLine,slice,lengthOf,pointAt} from '../../core/line.js';
import {isMinor} from './network.js';

/** Lateral offsets (metres right of the centreline) of forward and backward lanes. */
export function laneOffsets(edge) {
  const [f,b]=edge.lanes;
  if (edge.oneway) {
    const inner=edge.half*2-(edge.freeway?3.4:1.1),w=Math.min(edge.laneWidth+.15,inner/f);
    return {width:w,forward:Array.from({length:f},(_,i)=>(i-(f-1)/2)*w+(edge.freeway?-.5:0)),backward:[]};
  }
  const n=Math.max(f,b),w=Math.min(edge.laneWidth+.3,(edge.half-.35)/n);
  const at=count=>Array.from({length:count},(_,i)=>(i+.5)*w+.12);
  return {width:w,forward:at(f),backward:at(b)};
}

export function buildLanes(network,controls,bounds) {
  const lanes=[],links=[];
  const inside=(x,z)=>x>=bounds[0] && x<bounds[2] && z>=bounds[1] && z<bounds[3];
  const ends=new Map(); // node.key -> {in:[lane], out:[lane]}
  const register=(node,kind,lane)=>{
    if (!ends.has(node.key)) ends.set(node.key,{node,in:[],out:[]});
    ends.get(node.key)[kind].push(lane);
  };
  for (const edge of network.edges) {
    if (edge.service==='driveway' || edge.cls==='track' || edge.cls==='unknown' || edge.length<4) continue;
    const {forward,backward,width}=laneOffsets(edge);
    for (const [dir,list] of [['f',forward],['b',backward]]) {
      const base=dir==='f'?edge.points:edge.points.toReversed();
      const [from,to]=dir==='f'?[edge.a,edge.b]:[edge.b,edge.a];
      const [t0,t1]=dir==='f'?[edge.trimA,edge.trimB]:[edge.trimB,edge.trimA];
      const trimmed=slice(base,t0,edge.length-t1);
      if (trimmed.length<2 || lengthOf(trimmed)<1.5) continue;
      const group=list.map((offset,i)=>({id:`${edge.id}/${dir}${i}`,points:offsetLine(trimmed,offset),speed:edge.speed,width,cls:edge.cls,
        edge:edge.id,name:edge.name,index:i,count:list.length,level:edge.bridge?1:0,left:null,right:null,next:[],control:'none',stopAt:0,signal:null,
        rank:edge.rank,minor:isMinor(edge)}));
      group.forEach((lane,i)=>{
        lane.left=group[i-1]?.id ?? null;
        lane.right=group[i+1]?.id ?? null;
        lane.length=lengthOf(lane.points);
        const arm=controls.get(to.key)?.arms.find(a=>a.edge===edge && a.end===(dir==='f'?'b':'a'));
        if (arm?.control==='stop' || arm?.control==='signal') {
          lane.control=arm.control;
          lane.stopAt=Math.max(1,lane.length-(arm.crosswalk?4.6:1.4));
          if (arm.control==='signal') lane.signal={node:controls.get(to.key).cluster,phase:arm.phase,x:to.x,z:to.z};
        }
        register(from,'out',lane);
        register(to,'in',lane);
      });
      const mid=pointAt(edge.points,edge.length/2);
      if (inside(mid.x,mid.z)) lanes.push(...group);
    }
  }
  for (const {node,in:incoming,out} of ends.values()) {
    if (!inside(node.x,node.z)) continue;
    for (const a of incoming) {
      const end=a.points.at(-1),prev=a.points.at(-2),l=Math.hypot(end[0]-prev[0],end[1]-prev[1]) || 1;
      const dx=(end[0]-prev[0])/l,dz=(end[1]-prev[1])/l;
      const options=[];
      for (const b of out) {
        const reverse=b.edge===a.edge;
        if (reverse && out.some(o=>o.edge!==a.edge)) continue;
        const s=b.points[0],n=b.points[1],m=Math.hypot(n[0]-s[0],n[1]-s[1]) || 1,ex=(n[0]-s[0])/m,ez=(n[1]-s[1])/m;
        const cross=dx*ez-dz*ex,dot=dx*ex+dz*ez;
        const turn=reverse?'u':dot>.75?'s':cross>0?'r':'l';
        options.push({b,turn,ex,ez});
      }
      const edges=new Set(options.map(o=>o.b.edge));
      for (const target of edges) {
        const group=options.filter(o=>o.b.edge===target).sort((p,q)=>p.b.index-q.b.index);
        const {turn}=group[0];
        // Lane 0 is nearest the centreline.
        if (turn==='l' && a.index!==0) continue;
        if (turn==='r' && a.index!==a.count-1) continue;
        const pickOne=turn==='l' || turn==='u'?group[0]:turn==='r'?group.at(-1):group[Math.min(group.length-1,a.index)];
        const s=pickOne.b.points[0],gap=Math.hypot(s[0]-end[0],s[1]-end[1]);
        const points=[],k=turn==='u'?Math.max(4,gap):gap*.42,steps=Math.max(2,Math.ceil(gap/1.8));
        for (let i=0;i<=steps;i++) {
          const t=i/steps,q=1-t;
          const c1=[end[0]+dx*k,end[1]+dz*k],c2=[s[0]-pickOne.ex*k,s[1]-pickOne.ez*k];
          points.push([0,1].map(j=>end[j]*q*q*q+3*c1[j]*q*q*t+3*c2[j]*q*t*t+s[j]*t*t*t));
        }
        links.push({id:`${a.id}=>${pickOne.b.id}`,from:a.id,to:pickOne.b.id,turn,points,length:Math.max(.5,lengthOf(points)),
          speed:turn==='s'?Math.min(a.speed,pickOne.b.speed):turn==='u'?3:turn==='r'?5.5:6.5,width:a.width,cls:a.cls,junction:node.key,name:a.name});
      }
    }
  }
  return {lanes,links};
}
