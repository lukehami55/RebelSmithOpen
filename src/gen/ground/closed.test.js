// The ground is closed: no piece of it runs straight past a corner of what lies beside it where the ground bends there. (A walker saw
// the sky through such a slit between a road and its verge.)
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateGround} from './index.js';
import {meshRegion,shareCorners} from './mesh.js';
import {rectRegion,subtract,polygonRegion,areaOf} from './clip.js';
import {latticeSampler,TILE,HALO,DEM_STEP} from '../../data/tile-source.js';

const PIECES=new Set(['ground','street','gutter','lot','apron','driveAsphalt','driveConcrete','sidewalk','trail','gravelYard','dirtYard','ballast','recSurface']);
/** Metres of open edge with a corner of another piece inside it, further than `least` from the edge's own line; and the worst. */
function slits(meshes,bounds,least=.004) {
  const id=(x,z)=>Math.round(x*1000)*1e7+Math.round(z*1000),bins=new Map(),edges=new Map(),out={metres:0,worst:0,at:null};
  meshes.forEach((m,k)=>{
    const p=m.position,q=m.index;
    for (let t=0;t<q.length;t+=3) {
      const [a,b,c]=[q[t]*3,q[t+1]*3,q[t+2]*3];
      // Faces that stand upright close steps: they are no floor.
      if (Math.abs((p[b]-p[a])*(p[c+2]-p[a+2])-(p[b+2]-p[a+2])*(p[c]-p[a]))<1e-6) continue;
      for (const [u,v] of [[a,b],[b,c],[c,a]]) {
        const U=id(p[u],p[u+2]),V=id(p[v],p[v+2]),back=k+':'+V+','+U;
        if (!edges.delete(back)) edges.set(k+':'+U+','+V,[p[u],p[u+1],p[u+2],p[v],p[v+1],p[v+2],k]);
        const key=Math.floor(p[u]/2)*4096+Math.floor(p[u+2]/2);
        if (!bins.has(key)) bins.set(key,new Map());
        bins.get(key).set(k+':'+U,[p[u],p[u+1],p[u+2],k]);
      }
    }
  });
  for (const [ax,ay,az,bx,by,bz,k] of edges.values()) {
    const l=Math.hypot(bx-ax,bz-az),rim=(v,w)=>Math.abs(v-bounds[0])<.01 || Math.abs(v-bounds[2])<.01 || Math.abs(w-bounds[1])<.01 || Math.abs(w-bounds[3])<.01;
    if (l<.02 || rim((ax+bx)/2,(az+bz)/2)) continue;
    const on=[];
    for (let i=Math.floor(Math.min(ax,bx)/2)-1;i<=Math.max(ax,bx)/2+1;i++) for (let j=Math.floor(Math.min(az,bz)/2)-1;j<=Math.max(az,bz)/2+1;j++) for (const [x,y,z,o] of bins.get(i*4096+j)?.values() ?? []) {
      if (o===k) continue;
      const t=((x-ax)*(bx-ax)+(z-az)*(bz-az))/l;
      if (t>-.002 && t<l+.002 && Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/l<.003) on.push([t,y-ay-(by-ay)*t/l,o]);
    }
    // The same neighbour at both ends says how much higher or lower it lies (a kerb): what matters is what it does between.
    for (const o of new Set(on.map(v=>v[2]))) {
      const own=on.filter(v=>v[2]===o).sort((p,q)=>p[0]-q[0]);
      if (own.length<3 || own[0][0]>.01 || own.at(-1)[0]<l-.01) continue;
      const [s,e]=[own[0][1],own.at(-1)[1]],off=Math.max(...own.map(([t,d])=>Math.abs(d-s-(e-s)*t/l)));
      if (off>least) out.metres+=l;
      if (off>out.worst) Object.assign(out,{worst:off,at:[+ax.toFixed(2),+az.toFixed(2),meshes[k].material,meshes[o].material]});
    }
  }
  return out;
}
const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const road=(id,points,extra={})=>({id,points,cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',box:box(points),...extra});
const shape=(id,outer,extra={})=>({id,outer,holes:[],box:box(outer),...extra});

/** A town on broken ground: streets askew, a track, lots, walks, houses. */
function town(seed) {
  const bounds=[0,0,TILE,TILE],padded=[-HALO,-HALO,TILE+HALO,TILE+HALO],side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {const x=padded[0]+i*DEM_STEP,z=padded[1]+j*DEM_STEP;heights[j*side+i]=100+x*.03+Math.sin(z/23+seed)*2.2+Math.sin(x/11)*.9+Math.sin((x+z)/7+seed)*.35;}
  const dem={bounds:padded,side,step:DEM_STEP,heights},houses=[];
  for (let i=0;i<11;i++) for (const z of [92,168]) houses.push(shape(`h${i},${z}`,[[8+i*22,z],[20+i*22,z+1],[19+i*22,z+10],[7+i*22,z+9]],{area:108,height:5,minHeight:0}));
  const empty=['streams','woods','land','zones','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','rails','water'];
  return {key:'0,0',tx:0,tz:0,bounds,padded,seed,region:{biome:'midwest',arid:false},dem,rawHeight:latticeSampler(dem),imagery:null,vectors:{
    roads:[road('a',[[-300,118],[90,131],[180,122],[600,150]],{cls:'secondary',name:'Main'}),road('b',[[131,-300],[142,125],[118,600]],{name:'Elm'}),road('c',[[-300,37],[131,30]],{name:'Oak',surface:'gravel'}),
      road('d',[[142,60],[190,66],[230,40]],{cls:'service'}),road('e',[[-60,220],[118,214]],{cls:'track',surface:'dirt'})],
    paths:[{id:'w',kind:'footway',points:[[150,125],[172,200],[256,222]],box:[150,125,256,222]}],
    parking:[shape('p',[[176,50],[236,57],[229,98],[171,91]],{kind:'parking'})],buildings:houses,nearBuildings:houses,built:houses.map(b=>({box:b.box,area:b.area})),...Object.fromEntries(empty.map(k=>[k,[]]))}};
}

test('no piece of ground runs straight where its neighbour bends: nothing to see the sky through',()=>{
  let edges=0;
  for (const seed of [1,2]) {
    const t=town(seed),floor=generateGround(t).meshes.filter(m=>PIECES.has(m.material)),found=slits(floor,t.bounds);
    edges+=floor.reduce((n,m)=>n+m.index.length,0);
    assert.ok(new Set(floor.map(m=>m.material)).size>=5,'a town of many surfaces');
    assert.ok(found.metres<1.5 && found.worst<.02,`${found.metres.toFixed(1)} m of slits, the widest ${(found.worst*100).toFixed(1)} cm at ${found.at}`);
  }
  assert.ok(edges>10000);
});

test('a corner where three pieces meet is known to all three, and each keeps its area',()=>{
  const all=rectRegion([0,0,40,40]),strip=polygonRegion([{outer:[[0,11.3],[40,17.9],[40,23.1],[0,16.2]]}]),post=polygonRegion([{outer:[[19.37,0],[23.91,0],[23.91,30],[19.37,30]]}]),a=subtract(strip,post),rest=subtract(all,strip,post);
  const out=shareCorners([a,post,rest]);
  out.forEach((r,k)=>assert.ok(Math.abs(areaOf(r)-areaOf([a,post,rest][k]))<.02));
  const bounds=[0,0,40,40],bend=(x,z)=>Math.sin(x*.9)+Math.cos(z*.8),meshes=out.map((r,k)=>{
    const s=meshRegion(r,bounds,k===2?4:2),position=new Float32Array(s.p.length/2*3);
    for (let v=0;v<s.p.length/2;v++) position.set([s.p[v*2],bend(s.p[v*2],s.p[v*2+1]),s.p[v*2+1]],v*3);
    return {material:'ground',position,index:s.i};
  });
  assert.deepEqual([slits(meshes,bounds).metres],[0]);
});

test('an outline that runs along a line of the grid bends the ground on both sides of it',()=>{
  // A floor whose edge lies on x=20, a line the ground is cut on, and ends between two rows of it.
  const all=rectRegion([0,0,40,40]),floor=rectRegion([8,9.3,20,22.7]),parts=shareCorners([floor,subtract(all,floor)]),bounds=[0,0,40,40],bend=(x,z)=>Math.sin(x*.9)+Math.cos(z*.8);
  const meshes=parts.map(r=>{
    const s=meshRegion(r,bounds,4),position=new Float32Array(s.p.length/2*3);
    for (let v=0;v<s.p.length/2;v++) position.set([s.p[v*2],bend(s.p[v*2],s.p[v*2+1]),s.p[v*2+1]],v*3);
    return {material:'ground',position,index:s.i};
  });
  assert.equal(slits(meshes,bounds).metres,0);
  // Within the ground itself every side is shared by two triangles, or it lies on the floor's outline or the tile's.
  const {position:p,index:q}=meshes[1],sides=new Set(),name=v=>`${p[v*3].toFixed(3)},${p[v*3+2].toFixed(3)}`;
  for (let t=0;t<q.length;t++) sides.add(name(q[t])+' '+name(q[t%3===2?t-2:t+1]));
  for (const side of sides) {
    const [a,b]=side.split(' ');
    if (sides.has(b+' '+a)) continue;
    const [[ax,az],[bx,bz]]=[a,b].map(v=>v.split(',').map(Number)),x=(ax+bx)/2,z=(az+bz)/2;
    assert.ok(x%40===0 || z%40===0 || x>=8 && x<=20 && z>=9.3 && z<=22.7,side);
  }
});
