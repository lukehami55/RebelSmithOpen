import {insidePolygon} from './geography.js';
import {triangles} from './polygon-geometry.js';
import {roofSplit} from './roof-geometry.js';
import {acceptUnionRoof,partRoofGroups,roofParts,unionHeight} from './reference-roof-massing.js';

function difference(a,b,center) {
  return ([x,z])=>(a.a-b.a)*(x-center[0])+(a.b-b.b)*(z-center[1])+a.c-b.c;
}

const equivalent=(a,b)=>Math.abs(a.a-b.a)+Math.abs(a.b-b.b)+Math.abs(a.c-b.c)<1e-7;
const polygonArea=ring=>ring.reduce((sum,[x,z],i)=>{
  const [a,b]=ring[(i+1)%ring.length];
  return sum+x*b-z*a;
},0)*.5;
const solid=ring=>ring.length>=3 && Math.abs(polygonArea(ring))>1e-6;

// Each part is the lower envelope of its own planes. Trim that facet where
// an adjacent part is higher, producing exact ridges and valleys.
function visibleFacets(footprint,groups,center) {
  const result=[];
  for (const triangle of triangles(footprint)) for (const [i,group] of groups.entries()) {
    for (const [j,plane] of group.entries()) {
      if (group.slice(0,j).some(other=>equivalent(plane,other))) continue;
      let region=triangle;
      for (const other of group) if (other!==plane && !equivalent(other,plane)) {
        region=roofSplit(region,difference(other,plane,center),1);
        if (!solid(region)) break;
      }
      if (!solid(region)) continue;
      let regions=[region];
      for (const [k,other] of groups.entries()) {
        if (k===i) continue;
        regions=regions.flatMap(piece=>{
          const outside=[];
          for (const bound of other) {
            if (equivalent(bound,plane)) return k>i ? [...outside,piece] : outside;
            const gap=difference(bound,plane,center);
            const kept=roofSplit(piece,gap,-1);
            if (solid(kept)) outside.push(kept);
            piece=roofSplit(piece,gap,1);
            if (!solid(piece)) break;
          }
          return outside;
        });
        if (!regions.length) break;
      }
      for (const polygon of regions) result.push(polygon.map(([x,z])=>[
        x,plane.a*(x-center[0])+plane.b*(z-center[1])+plane.c,z,
      ]));
    }
  }
  return result;
}

export function planCompoundRoof(footprint,area,height,peak,context) {
  const {outer,holes,box,part,hasParts,roofShape,roofHeight}=footprint;
  if (part || hasParts || roofHeight && !roofShape || outer.length<6 || outer.length>26 || holes.length || area<52 || area>680 ||
      height<3.25 || height>14 || !['gabled','hipped',undefined,null,''].includes(roofShape) || !roofShape && !context) return null;
  const [west,north,east,south]=box,center=[(west+east)/2,(north+south)/2];
  const ring=outer.map(([x,z])=>({x,z}));
  const plan=roofParts(ring,{maxParts:3,minCoverage:.91});
  if (!plan || plan.parts.length<2) return null;
  const eave=peak-Math.min(roofHeight || plan.parts[0].halfWidth*.34,height-2.45,3.7);
  const [cx,cz]=center;
  const {groups}=partRoofGroups(plan.parts,{cx,cz,eave,peak,minSlope:.12,maxSlope:.74,
    hip:()=>roofShape!=='gabled',inside:(x,z)=>insidePolygon(x,z,footprint)});
  if (!acceptUnionRoof(groups,ring,{cx,cz,floor:peak-height,eave,peak})) return null;
  const facets=visibleFacets(footprint,groups,center);
  const covered=facets.reduce((sum,facet)=>sum+Math.abs(polygonArea(facet.map(([x,,z])=>[x,z]))),0);
  const footprintArea=Math.abs(polygonArea(outer));
  if (Math.abs(covered-footprintArea)>.006*footprintArea || !facets.length) return null;
  const heightAt=([x,z])=>unionHeight(groups,cx,cz,{x,z});
  const planes=groups.flat();
  function outline(a,b) {
    const cuts=[0,1];
    for (const [i,one] of planes.entries()) for (const two of planes.slice(i+1)) {
      const gap=difference(one,two,center),first=gap(a),last=gap(b);
      if (first*last<0) cuts.push(first/(first-last));
    }
    return cuts.sort((x,y)=>x-y).filter((t,i,all)=>!i || t-all[i-1]>1e-5)
      .map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
      .map(([x,z])=>[x,heightAt([x,z]),z]);
  }
  return {facets,eaves:eave-.25,outline,coverage:plan.coverage,parts:plan.parts.length};
}

export function appendCompoundRoof(roofs,walls,plan,footprint,roofColor,wallColor) {
  const fascia=roofColor.clone().multiplyScalar(.75);
  for (const [i,facet] of plan.facets.entries()) {
    const color=roofColor.clone().multiplyScalar(1-i%3*.019);
    const [a,...edge]=facet;
    for (let j=1;j<edge.length;j++) roofs.triangle(a,edge[j],edge[j-1],color);
  }
  for (const [i,p] of footprint.outer.entries()) {
    const edge=plan.outline(p,footprint.outer[(i+1)%footprint.outer.length]);
    for (let j=1;j<edge.length;j++) {
      const a=edge[j-1],b=edge[j],lo=[a[0],a[1]-.09,a[2]],hi=[b[0],b[1]-.09,b[2]];
      walls.quad([a[0],plan.eaves-.1,a[2]],[b[0],plan.eaves-.1,b[2]],hi,lo,wallColor);
      walls.quad(lo,hi,b,a,fascia);
    }
  }
}
