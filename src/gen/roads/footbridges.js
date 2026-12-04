// Bridges for feet and bicycles, in the shape the structure planner takes. A walk mapped along a
// road bridge is that bridge's own sidewalk, not a second deck.
import {lengthOf,project,samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';

const HALF={footway:1.5,path:1.4,cycleway:1.9,pedestrian:2.4,bridleway:1.6};

const onDeck=(d,x,z)=>d.outer?insideRing(d.outer,x,z):d.points.length>1 && project(d.points,x,z).distance<4;
function insideRing(ring,x,z) {
  let odd=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) if ((ring[i][1]>z)!==(ring[j][1]>z) && x<(ring[j][0]-ring[i][0])*(z-ring[i][1])/(ring[j][1]-ring[i][1])+ring[i][0]) odd=!odd;
  return odd;
}
/** {edges}: bridge edges with their own nodes. roadEdges: the street network's edges. */
export function footbridges(paths,roadEdges,box,decks=[]) {
  const spans=roadEdges.filter(e=>e.bridge),nodes=new Map(),edges=[];
  const node=([x,z])=>{
    const key=`f${Math.round(x*2)},${Math.round(z*2)}`;
    if (!nodes.has(key)) nodes.set(key,{key,x,z,edges:[]});
    return nodes.get(key);
  };
  for (const p of paths) {
    if (!p.bridge || p.skyway || p.crosswalk || p.cls==='steps' || !overlaps(p.box,box,60)) continue;
    const length=lengthOf(p.points);
    if (length<6) continue;
    const list=samples(p.points,5),beside=list.filter(s=>spans.some(e=>overlaps(e.box,[s.x,s.z,s.x,s.z],e.half+6) && project(e.points,s.x,s.z).distance<e.half+4)).length;
    if (beside>list.length*.5) continue;
    // A pier also mapped as a walk is the pier: water/docks.js builds it.
    if (list.filter(s=>decks.some(d=>onDeck(d,s.x,s.z))).length>list.length*.5) continue;
    const half=p.width?Math.max(1.2,Math.min(3,p.width/2)):HALF[p.cls] ?? 1.5,a=node(p.points[0]),b=node(p.points.at(-1));
    const edge={id:`foot:${p.id}`,foot:true,bridge:true,points:p.points,length,half,box:p.box,level:p.level || 1,a,b,rank:0,cls:p.cls,service:'',link:false,freeway:false,oneway:false,minor:true};
    a.edges.push({edge,out:true});b.edges.push({edge,out:false});
    edges.push(edge);
  }
  return edges;
}
