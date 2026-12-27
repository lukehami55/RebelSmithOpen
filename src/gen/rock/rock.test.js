import test from 'node:test';
import assert from 'node:assert/strict';
import {findRock} from './find.js';
import {bedrockAt,rockAt} from '../../core/bedrock.js';
import {ROCKS,SCANS} from './kinds.js';
import {planRock,standUp,buildRock} from './index.js';
import {splineSampler} from '../ground/field.js';
import {meshRegion,stepped} from '../ground/mesh.js';
import {rectRegion} from '../ground/clip.js';

// A road cut: flat, then 9 m up over 5 m, then flat, running north and south through the tiles about x = 128.
const origin={centerLat:44.1,centerLon:-71.68,mPerDegLat:111130,mPerDegLon:80100};
const cut=(x,z)=>300+9*Math.max(0,Math.min(1,(x-126-4*Math.sin(z/40))/5));
function tile(w,n,height=cut,v=-.05) {
  const step=2,side=193,bounds=[w-64,n-64,w+320,n+320],heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=height(bounds[0]+i*step,bounds[1]+j*step);
  const imagery={color:(x,z,c)=>{c[0]=150;c[1]=146;c[2]=140;return true;},ndvi:()=>v,nir:()=>90};
  return {bounds:[w,n,w+256,n+256],padded:bounds,origin,dem:{bounds,side,step,heights},imagery,region:{arid:false},surfaceAt:()=>'ground',network:{edges:[]},vectors:{}};
}
const made=t=>{
  const ground=splineSampler(t.dem),plan=planRock(t);
  if (plan) standUp(plan,t,ground);
  return {plan,ground,...buildRock(t,plan,ground)};
};

/** The height of the ground as it is meshed beneath the rock (ground/index.js): flat pieces four metres wide, finer where they go down. */
function soilOf({plan,ground},box) {
  const under=(x,z)=>ground(x,z)-plan.drop(x,z),{p,i,y}=stepped(meshRegion(rectRegion(box),box,4),(x,z)=>plan.drop(x,z)>.05,under),cells=new Map();
  const h=Array.from({length:p.length/2},(_,k)=>y.get(k) ?? under(p[k*2],p[k*2+1]));
  for (let t=0;t<i.length;t+=3) {
    const q=[0,1,2].map(k=>i[t+k]),key=q.reduce((n,k)=>n+p[k*2],0)/12<<12|q.reduce((n,k)=>n+p[k*2+1],0)/12;
    if (!cells.has(key)) cells.set(key,[]);
    cells.get(key).push(q);
  }
  return (x,z)=>{
    for (const [a,b,c] of cells.get(x/4<<12|z/4) ?? []) {
      const ax=p[a*2],az=p[a*2+1],d=(p[b*2]-ax)*(p[c*2+1]-az)-(p[b*2+1]-az)*(p[c*2]-ax),u=((x-ax)*(p[c*2+1]-az)-(z-az)*(p[c*2]-ax))/d,v=((p[b*2]-ax)*(z-az)-(p[b*2+1]-az)*(x-ax))/d;
      if (u>=-1e-6 && v>=-1e-6 && u+v<=1+1e-6) return h[a]+u*(h[b]-h[a])+v*(h[c]-h[a]);
    }
    return NaN;
  };
}

test('the bedrock map names what is known of well known country',()=>{
  assert.equal(rockAt(37.26,-112.95),'sandstone'); // Utah's red cliffs
  assert.equal(rockAt(44.1,-71.68),'granite'); // the White Mountains
  assert.equal(rockAt(45.6,-122),'basalt'); // the Columbia
  assert.equal(rockAt(36.65,-93.25),'limestone'); // the Ozarks
  assert.equal(bedrockAt(20,-60),'none');
  assert.ok(Object.values(ROCKS).every(r=>r.scan<SCANS.length && r.tones.length));
});
test('flat land and gentle hills get nothing at all',()=>{
  for (const h of [()=>200,(x,z)=>200+12*Math.sin(x/60)*Math.cos(z/70),x=>200+.4*x]) {
    const r=made(tile(0,0,h));
    assert.equal(r.plan,null);
    assert.equal(r.meshes.length+r.instances.length+r.colliders.length,0);
  }
});
test('a cut in rock stands as a closed face, up out of the ground and solid',()=>{
  const {plan,ground,meshes:[m],colliders,instances}=made(tile(0,0));
  assert.ok(plan.area>800);
  assert.equal(m.material,'rock');
  const triangles=m.index.length/3;
  assert.ok(triangles>1500 && triangles<30000,`${triangles}`);
  let proud=0,steep=0,up=0;
  for (let t=0;t<m.index.length;t+=3) {
    const [a,b,c]=[0,1,2].map(k=>[...m.position.subarray(m.index[t+k]*3,m.index[t+k]*3+3)]);
    const u=b.map((v,k)=>v-a[k]),q=c.map((v,k)=>v-a[k]),nx=u[1]*q[2]-u[2]*q[1],ny=u[2]*q[0]-u[0]*q[2],l=Math.hypot(nx,ny,u[0]*q[1]-u[1]*q[0]);
    if (l<1e-6) continue;
    if (nx/l<-.5) steep++; // looks west, off the high side
    if (nx/l>.5) up++;
    if (a[1]>ground(a[0],a[2])-.3) proud++;
  }
  assert.ok(steep>up*2,'faces look out of the slope');
  assert.ok(proud>triangles*.4);
  assert.ok(colliders.some(c=>c.kind==='wall' && c.material==='stone'));
  assert.ok(instances.every(i=>/^rock\.boulder\d$/.test(i.kind)));
});
test('leaves over a bank hide no rock unless it is a wall',()=>{
  const bank=x=>300+9*Math.max(0,Math.min(1,(x-126)/10));
  assert.equal(made(tile(0,0,bank,.5)).plan,null);
});
test('from the road a tall face is rock all the way up: the ground behind it never shows',()=>{
  for (const [rise,run] of [[9,5],[26,9],[60,16],[40,40]]) {
    const r=made(tile(0,0,x=>300+rise*Math.max(0,Math.min(1,(x-126)/run)))),{meshes:[{position:p,index}]}=r;
    const soil=soilOf(r,[100,72,208,184]);
    let shown=0,all=0;
    for (let z=80.3;z<176;z+=3.1) {
      const near=[];
      for (let t=0;t<index.length;t+=3) {const [a,b,c]=[0,1,2].map(k=>p[index[t+k]*3+2]-z);if (Math.min(a,b,c)<=0 && Math.max(a,b,c)>=0) near.push([0,1,2].flatMap(k=>[...p.subarray(index[t+k]*3,index[t+k]*3+3)]));}
      for (let y=301;y<300+rise-1.5;y+=.7) {
        let rock=Infinity;
        for (const [ax,ay,az,bx,by,bz,cx,cy,cz] of near) {
          const d=(by-ay)*(cz-az)-(bz-az)*(cy-ay);
          if (Math.abs(d)<1e-9) continue;
          const u=((y-ay)*(cz-az)-(z-az)*(cy-ay))/d,v=((by-ay)*(z-az)-(bz-az)*(y-ay))/d;
          if (u>=0 && v>=0 && u+v<=1) rock=Math.min(rock,ax+u*(bx-ax)+v*(cx-ax));
        }
        let x=110;
        while (x<200 && soil(x,z)<y) x+=.1;
        all++;
        if (x<rock-.05) shown++;
      }
    }
    assert.ok(shown<=all*.01,`${rise} m over ${run}: ${shown} of ${all}`);
  }
});
test('where the ground is let down beneath a face, rock lies over it, out to where it stays up',()=>{
  // A knob, steep all round, level on top.
  const r=made(tile(0,0,(x,z)=>300+14*Math.max(0,Math.min(1,(46-Math.hypot(x-128,z-128))/9)))),{ground,meshes:[{position:p,index}]}=r,soil=soilOf(r,[64,64,192,192]),top=new Map();
  for (let t=0;t<index.length;t+=3) {
    const [a,b,c]=[0,1,2].map(k=>p.subarray(index[t+k]*3,index[t+k]*3+3)),d=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
    if (Math.abs(d)<1e-6) continue;
    for (let x=Math.ceil(Math.min(a[0],b[0],c[0]));x<=Math.max(a[0],b[0],c[0]);x++) for (let z=Math.ceil(Math.min(a[2],b[2],c[2]));z<=Math.max(a[2],b[2],c[2]);z++) {
      const u=((x-a[0])*(c[2]-a[2])-(z-a[2])*(c[0]-a[0]))/d,v=((b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]))/d;
      if (u>=-1e-6 && v>=-1e-6 && u+v<=1+1e-6) top.set(x*1000+z,Math.max(top.get(x*1000+z) ?? -Infinity,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1])));
    }
  }
  let down=0,open=0;
  for (let x=70;x<186;x++) for (let z=70;z<186;z++) {
    const y=soil(x,z);
    if (!(ground(x,z)-y>2)) continue;
    down++;
    if (!(top.get(x*1000+z)>y)) open++;
  }
  assert.ok(down>500 && open<=down*.005,`${open} of ${down}`);
});
test('two tiles lay the same blocks along their edge',()=>{
  const all=r=>{const p=r.meshes[0].position,out=[];for (let k=0;k<p.length;k+=3) out.push([p[k],p[k+1],p[k+2]].map(v=>v.toFixed(2)).join());return out;};
  // The open rim of a mesh: corners of edges only one triangle has. Along the seam the neighbour must have every one of them.
  const rim=(r,z)=>{
    const {index}=r.meshes[0],name=all(r),count=new Map(),out=new Set();
    for (let t=0;t<index.length;t+=3) for (let e=0;e<3;e++) {const k=[name[index[t+e]],name[index[t+(e+1)%3]]].sort().join('|');count.set(k,(count.get(k) ?? 0)+1);}
    for (const [k,n] of count) if (n===1) for (const v of k.split('|')) {const past=+v.split(',')[2]-z;if (past>-.9 && past<3) out.add(v);}
    return out;
  };
  const a=made(tile(0,0)),b=made(tile(0,256)),has=new Set(all(b)),edge=[...rim(a,256)];
  const shared=edge.filter(v=>has.has(v)).length;
  assert.ok(edge.length>=5 && shared===edge.length,`${shared} of ${edge.length}`);
});

test('a wall mapped as dry stone is laid in stones along its line, open at a road, the same from both tiles',()=>{
  const flat=()=>100,wall={points:[[60,250],[60,262]]},at=(n,surfaceAt=()=>'ground')=>made({...tile(0,n,flat),surfaceAt,vectors:{stoneWalls:[wall]}});
  const stones=r=>r.instances.filter(p=>p.kind.startsWith('rock.laid')).flatMap(p=>Array.from({length:p.count},(_,k)=>[...p.data.slice(k*12,k*12+7)]));
  const all=[...stones(at(0)),...stones(at(256))];
  assert.ok(all.length>50 && all.every(([x,y])=>Math.abs(x-60)<2.2 && y>99.8 && y<101.2));
  const longer=made({...tile(0,100,flat),vectors:{stoneWalls:[wall]}});
  assert.deepEqual(stones(longer).map(String).sort(),all.map(String).sort());
  assert.ok(at(0).colliders.length && !stones(at(0,(x,z)=>z>252?'road':'ground')).some(p=>p[2]>253));
  const {position,index}=at(0).meshes[0],[a,b,c]=[...index.slice(6,9)].map(i=>[...position.slice(i*3,i*3+3)]);
  assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0,'the top faces up');
  assert.equal(made({...tile(0,0,flat),vectors:{stoneWalls:[]}}).instances.length,0);
});
test('between houses a bank a floor or two high behind the walk is no rock, the side of a gorge is',()=>{
  const S=97,step=2,o=-96,make=(high,houses)=>{
    const heights=Float32Array.from({length:S*S},(_,k)=>{const x=o+k%S*step;return Math.max(0,Math.min(high,(x+4)*2));});
    return {dem:{heights,side:S,step,bounds:[o,o,96,96]},region:{},origin:{mPerDegLat:111000,mPerDegLon:80000,centerLat:46.79,centerLon:-92.1},
      vectors:{nearBuildings:houses?[-60,-30,0,30,60].map(z=>({box:[14,z-6,26,z+6]})):[]}};
  };
  const near=find=>find && Array.from(find.bare).filter((v,k)=>v>.5 && Math.abs(o+Math.floor(k/S)*step)<60).length;
  assert.ok(near(findRock(make(5.5,false)))>20,'the same bank out in the country');
  assert.ok(!near(findRock(make(5.5,true))));
  assert.ok(near(findRock(make(16,true)))>20);
});
