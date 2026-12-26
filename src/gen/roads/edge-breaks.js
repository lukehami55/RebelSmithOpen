// Where an old street without a kerb meets the verge its asphalt has no more support: wheels break bites out of it, a hand deep and a stride
// long, and the dust of the shoulder lies in them. A kit of a few shapes laid by the street's own numbers, so that every tile lays the same.
import {pointAt} from '../../core/line.js';
import {hashString} from '../../core/rng.js';
import {sidesAt} from './gores.js';
import {roadFinish} from './surface.js';

const CELL=8,DUST=[.33,.285,.22],RIM=[.07,.068,.064];
// How deep a bite is along its length (0..1 -> 0..1): one long and shallow, one with two lobes, one that ends abruptly, a mere notch.
const SHAPES=[[.35,.7,.85,1,.6,.3],[.5,1,.55,.6,.9,.4],[.2,.45,.6,.8,1,.75],[.6,1,.9,.4]];
const mix=(a,b)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};

/** The bites of a street: [{s, side, long, deep, shape, turned}]. None beside a kerb, on a bridge, on what is not asphalt or on a sound street that is not old. */
export function edgeBreaks(edge) {
  if (edge.curbed || edge.kerb || edge.bridge || edge.tunnel || edge.link || edge.roundabout || edge.freeway || roadFinish(edge)) return [];
  const often=Math.max(0,Math.min(1,((edge.worn ?? 0)-.45)*1.3))*.6+[0,.1,.45,.3][edge.cracked ?? 0];
  if (often<.05) return [];
  const seed=hashString(`${edge.osm ?? edge.id}|edge`)>>>0,out=[];
  for (let i=0;(i+1)*CELL<edge.length;i++) for (const side of [-1,1]) {
    const k=i*2+(side>0?1:0),r=n=>mix(seed+k*131,n);
    // They come in rows, where trucks cut the corner of a bend or the water runs off; elsewhere the edge is whole.
    if (r(1)>=often*(mix(seed+(i>>2)*977+side,2)<.45?1.6:.35)) continue;
    const long=.5+2.4*r(3)*r(4);
    out.push({s:i*CELL+long/2+(CELL-long)*r(5),side,long,deep:.07+.2*r(6)*Math.min(1,long),shape:SHAPES[Math.floor(r(7)*SHAPES.length)],turned:r(8)<.5});
  }
  return out;
}

/** Lays them with the street's paint. surfaceAt says where pavement still meets open ground: not at drives, side streets and walks. */
export function layEdgeBreaks(paint,edge,s0,s1,surfaceAt) {
  for (const {s,side,long,deep,shape,turned} of edgeBreaks(edge)) {
    if (s-long/2<s0 || s+long/2>s1) continue;
    const p=pointAt(edge.points,s),rim=sidesAt(edge,s)[side<0?0:1]*side,at=o=>[p.x-p.dz*o,p.z+p.dx*o];
    if (!paint.inside(...at(rim)) || surfaceAt(...at(rim-side*.6))!=='road' || !/^(ground|dirt|gravel)$/.test(surfaceAt(...at(rim+side*.7)))) continue;
    const list=turned?shape.toReversed():shape;
    for (const [grow,color] of [[.035,RIM],[0,DUST]]) {
      const L=long/2+grow,ring=[[-L,side*.04],...list.map((d,i)=>[-L+2*L*(i+.7)/(list.length+.4),-side*(d*deep+grow)]),[L,side*.04]];
      paint.polygon(at(rim),p.dx,p.dz,ring,color);
    }
  }
}
