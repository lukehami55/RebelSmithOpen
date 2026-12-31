import test from 'node:test';
import assert from 'node:assert/strict';
import {area,inside,edgeDistance,offset,orientedBox} from './poly.js';
import {regularize,LIMIT} from './regularize.js';
import {decompose} from './wings.js';
import {solid,envelope,weld,planeAt,heightAt,topAt,polygonRoof,roofAlong,joined} from './roof.js';
import {wallFaces} from './faces.js';
import {Sink} from './mesh.js';
import {emitRoof,placement} from './shell.js';
import {classify,massing} from './classify.js';
import {ringRoof} from './residential.js';
import {generateBuildings,generateFarBuildings,planBuildings} from './index.js';
import {regionAt} from '../../core/region.js';
import {rng} from '../../core/rng.js';
import {STRIDE} from '../../core/packets.js';
import earcut from 'earcut';

const turn=(ring,a,x=0,z=0)=>ring.map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]);
const noisy=(ring,amount,seed)=>{const r=rng(seed);return ring.map(([x,z])=>[x+(r()-.5)*amount,z+(r()-.5)*amount]);};
const L=[[0,0],[16,0],[16,9],[10,9],[10,14],[0,14]];

test('regularisation squares noisy rings without moving walls far',()=>{
  for (let k=0;k<40;k++) {
    const true_=turn(L,k*.07,300,-200),r=regularize(noisy(true_,.5,k));
    assert.ok(r.orthogonal,'ring '+k);
    assert.ok(area(r.ring)>0);
    for (let i=0;i<r.local.length;i++) {
      const a=r.local[i],b=r.local[(i+1)%r.local.length];
      assert.ok(Math.min(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))<1e-6);
    }
    for (const p of r.ring) assert.ok(edgeDistance(p[0],p[1],true_)<LIMIT*1.45+.4);
    assert.ok(Math.abs(area(r.ring)-area(L))<area(L)*.12);
  }
});

test('a genuinely slanted plan is not forced square',()=>{
  const r=regularize([[0,0],[20,0],[26,9],[14,20],[-5,12]]);
  assert.equal(r.orthogonal,false);
  assert.ok(Math.abs(area(r.ring)-area([[0,0],[20,0],[26,9],[14,20],[-5,12]]))<2);
});

test('regularisation drops slivers and survives degenerate input',()=>{
  const r=regularize([[0,0],[12,0],[12,4],[12.15,4],[12.15,4.2],[12,4.2],[12,8],[0,8],[0,8],[0,0]]);
  assert.equal(r.local.length,4);
  for (const bad of [[[0,0],[1,0],[2,0]],[[0,0],[0,0],[0,0]],[[0,0],[5,0],[5,.01]]]) assert.ok(regularize(bad).ring.length>=1);
});

test('wings cover the plan',()=>{
  const d=decompose(L);
  assert.ok(d.coverage>.99);
  assert.ok(d.wings.length>=2);
  for (const w of d.wings) assert.ok(inside((w.rect[0]+w.rect[2])/2,(w.rect[1]+w.rect[3])/2,L));
});

function houses() {
  const over=[.4,.4,.4,.4];
  return {
    gable:[solid({rect:[0,0,14,8],eave:3,slope:.5,axis:'u',type:'gable',over})],
    hip:[solid({rect:[0,0,14,8],eave:3,slope:.5,axis:'u',type:'hip',over})],
    ell:[solid({rect:[0,0,16,9],eave:3,slope:.5,axis:'u',type:'gable',over}),
      solid({rect:[0,4.5,6,14],eave:3,slope:.5,axis:'v',type:'gable',over:[.4,.4,.4,0]})],
    step:[solid({rect:[0,0,10,9],eave:5.5,slope:.5,axis:'u',type:'gable',over}),
      solid({rect:[10,1,16,9],eave:2.7,slope:.4,axis:'u',type:'hip',hip:[false,true],over:[.4,.4,0,.4]})],
    tee:[solid({rect:[0,0,18,9],eave:3,slope:.45,axis:'u',type:'hip',over}),
      solid({rect:[6,4.5,12,13],eave:3,slope:.45,axis:'v',type:'gable',hip:[false,true],over:[.4,.4,.4,0]})],
  };
}

test('roofs are exact upper envelopes with paired edges',()=>{
  for (const [name,solids] of Object.entries(houses())) {
    const pieces=envelope(solids),{facets,edges}=weld(pieces,solids);
    assert.ok(facets.length,name);
    for (const f of facets) for (const p of f.points) assert.ok(p.every(Number.isFinite),name);
    // Inside every wall rectangle exactly one facet is on top, at the envelope height.
    const r=rng(5);
    for (let k=0;k<500;k++) {
      const s=solids[Math.floor(r()*solids.length)],u=s.rect[0]+.01+(s.rect[2]-s.rect[0]-.02)*r(),v=s.rect[1]+.01+(s.rect[3]-s.rect[1]-.02)*r();
      const want=topAt(solids,u,v),here=pieces.filter(p=>inside(u,v,p.poly)).map(p=>planeAt(p.plane,u,v));
      assert.ok(here.length,`${name} hole at ${u},${v}`);
      // A taller wing's eave may also hang over this point.
      assert.ok(here.some(y=>Math.abs(y-want)<.02),`${name} height`);
      assert.ok(Math.max(...here)>want-.02);
    }
    // Open edges may only be eaves and rakes, or where a lower roof meets a taller wall.
    for (const e of edges) {
      if (e.side>=0) continue;
      const mu=(e.a[0]+e.b[0])/2,mv=(e.a[2]+e.b[2])/2,y=(e.a[1]+e.b[1])/2;
      const under=solids.some((s,j)=>j!==e.solid && mu>=s.domain[0]-.02 && mu<=s.domain[2]+.02 && mv>=s.domain[1]-.02 && mv<=s.domain[3]+.02 && heightAt(s,mu,mv)>=y-.03);
      assert.ok(under,`${name} open edge at ${mu.toFixed(2)},${mv.toFixed(2)},${y.toFixed(2)}`);
    }
  }
});

test('a simple roof is watertight but for its perimeter',()=>{
  for (const k of ['gable','hip','ell','tee']) {
    const solids=houses()[k],{edges}=weld(envelope(solids),solids);
    assert.ok(edges.filter(e=>e.side>=0).length>=4,k);
    if (k==='gable' || k==='hip') assert.ok(edges.every(e=>e.side>=0),k);
    else {
      // Equal eaves: no open edge over the house itself, so valleys and ridges are all sewn.
      const open=edges.filter(e=>e.side<0 && solids.some(s=>{
        const u=(e.a[0]+e.b[0])/2,v=(e.a[2]+e.b[2])/2;
        return u>s.rect[0]+.05 && u<s.rect[2]-.05 && v>s.rect[1]+.05 && v<s.rect[3]-.05;
      }));
      assert.deepEqual(open.map(e=>[e.a,e.b]),[],k);
    }
  }
});

const cutUp=q=>{const t=earcut(q.flat(),null,2),o=[];for (let i=0;i<t.length;i+=3) o.push([q[t[i]],q[t[i+1]],q[t[i+2]]]);return o;};
// Outlines nobody would draw: ragged rounds of up to 60 corners, small and large, combs with teeth of .6 to 2.5 m, a finely drawn circle.
const ragged=(count,seed=17)=>{
  const r=rng(seed),out=[];
  for (let k=0;k<count;k++) {const n=5+Math.floor(r()*56),R=4+r()*22;out.push(Array.from({length:n},(_,i)=>{const a=(i+r()*.7)/n*2*Math.PI,d=R*(.45+.55*r());return [Math.cos(a)*d*1.4,Math.sin(a)*d];}));}
  for (let t=2;t<15;t+=3) for (const w of [.6,1.2,2.5]) {const c=[[0,0],[t*w*2,0]];for (let i=t-1;i>=0;i--) c.push([(2*i+2)*w,6],[(2*i+1)*w,6],[(2*i+1)*w,12],[2*i*w,12]);out.push(c);}
  for (const n of [60,120,400]) out.push(Array.from({length:n},(_,i)=>[14*Math.cos(i/n*2*Math.PI),9*Math.sin(i/n*2*Math.PI)]));
  return out.filter(q=>area(q)>20);
};
test('the work of a roof over any outline is bounded, counted in cuts, and so are its pieces',()=>{
  for (const ring of ragged(400)) {const {cuts,pieces}=polygonRoof(ring,3,.5,.4,cutUp);assert.ok(cuts<9000,`${ring.length} corners: ${cuts} cuts`);assert.ok(pieces.length<=90,`${ring.length} corners: ${pieces.length} pieces`);}
});
test('a roof over any outline has no hole and never lies below the head of a wall',()=>{
  const r=rng(23);
  for (const [k,ring] of ragged(130,29).entries()) {
    const roof=polygonRoof(ring,3,.5,.4,cutUp),flat=roof.pieces.map(({plane,poly})=>({plane,poly:area(poly)<0?poly.slice().reverse():poly})),xs=ring.map(q=>q[0]),ys=ring.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,d=Math.max(...ys)-y;
    const at=(u,v)=>{let h=-9;for (const {plane,poly} of flat) if (poly.every((p,i)=>{const q=poly[(i+1)%poly.length];return (q[0]-p[0])*(v-p[1])-(q[1]-p[1])*(u-p[0])>=-1e-3;})) h=Math.max(h,planeAt(plane,u,v));return h;};
    for (let i=0;i<60;i++) {const u=x+r()*w,v=y+r()*d;if (inside(u,v,ring)) assert.ok(at(u,v)>2.88,`${k}: ${at(u,v)} at ${u},${v}`);}
    ring.forEach((p,i)=>{
      if (ring.length>60 && i%31) return;
      const q=ring[(i+1)%ring.length],row=roofAlong(roof,p,q);
      assert.ok(row[0][0]<1e-2 && row.at(-1)[1]>.99 && row.every((s,j)=>!j || Math.abs(s[0]-row[j-1][1])<1e-2),`${k}: wall ${i} is roofed from end to end`);
      for (const [a,b,h0,h1] of row) {const t=(a+b)/2;assert.ok(Math.abs(at(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)-(h0+h1)/2)<.02);assert.ok(Math.min(h0,h1)>2.88);}
    });
  }
});
test('an eave runs on over a small step of the wall, and over no large one',()=>{
  const ring=d=>[[0,0],[14,0],[14,8],[8,8],[8,8+d],[0,8+d]],top=(d,u,v)=>{const roof=polygonRoof(ring(d),3,.5,.4,cutUp),row=roofAlong(roof,[u,v],[u-1,v]);return row[0][2];};
  assert.ok(Math.abs(top(.8,12,8)-3.4)<.02);assert.ok(Math.abs(top(.8,7,8.8)-3)<.02);assert.ok(Math.abs(top(2.5,12,8)-3)<.02);
  assert.equal(new Set(polygonRoof(ring(.8),3,.5,.4,cutUp).pieces.map(q=>String(q.plane))).size,4);
});

test('polygon roofs cover odd outlines',()=>{
  const ring=[[0,0],[12,0],[16,6],[12,12],[0,12],[-3,6]];
  const roof=polygonRoof(ring,3,.4,0,cutUp);
  const total=roof.pieces.reduce((s,p)=>s+Math.abs(area(p.poly)),0);
  assert.ok(Math.abs(total-Math.abs(area(ring)))<.05);
  const {edges}=weld(roof.pieces,[roof],true);
  for (const e of edges) assert.ok(edgeDistance((e.a[0]+e.b[0])/2,(e.a[2]+e.b[2])/2,ring)<.02);
});

test('a roof over any outline is whole, and its eaves are level along every wall',()=>{
  const r=rng(5);
  for (let k=0;k<60;k++) {
    const w=()=>3+r()*8,[a,b,c,d]=[w(),w(),w(),w()],t=r()*2,n=5+Math.floor(r()*8);
    // Slanted Ls and stars.
    const ring=k%2?[[0,0],[a+c,0],[a+c+t,b],[a,b+t/3],[a,b+d],[0,b+d]]:Array.from({length:n},(_,i)=>{const q=(i+r()*.7)/n*2*Math.PI,m=4+r()*7;return [Math.cos(q)*m*1.4,Math.sin(q)*m];});
    if (Math.abs(area(ring))<20) continue;
    if (area(ring)<0) ring.reverse();
    const pieces=polygonRoof(ring,3,.5,.4,cutUp).pieces.map(p=>({...p,poly:area(p.poly)<0?p.poly.slice().reverse():p.poly}));
    const at=(u,v)=>Math.max(-9,...pieces.filter(({poly})=>poly.every((p,i)=>{const q=poly[(i+1)%poly.length];return (q[0]-p[0])*(v-p[1])-(q[1]-p[1])*(u-p[0])>=-1e-4;})).map(p=>planeAt(p.plane,u,v)));
    for (let i=0;i<120;i++) {const u=-16+r()*40,v=-16+r()*40;if (inside(u,v,ring)) assert.ok(at(u,v)>2.9,`${k}: ${at(u,v)} at ${u},${v}`);}
    ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length];for (const s of [.2,.5,.8]) assert.ok(Math.abs(at(p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s)-3)<.12,`${k}: wall ${i}`);});
  }
});

test('joined facets are the same roof in fewer triangles',()=>{
  const r=rng(11),size=l=>l.reduce((n,q)=>n+Math.abs(area(q.poly)),0),triangles=l=>l.reduce((n,q)=>n+q.poly.length-2,0);let was=0,now=0;
  for (let k=0;k<60;k++) {
    const e=envelope(Array.from({length:3},()=>{const u=r()*8,v=r()*8;return solid({rect:[u,v,u+3+r()*8,v+3+r()*8],eave:2.4+Math.round(r()*2),slope:.5,axis:r()<.5?'u':'v',type:'gable',over:[.3,.3,.3,.3]});})),j=joined(e);
    assert.ok(Math.abs(size(e)-size(j))<.02);was+=triangles(e);now+=triangles(j);
  }
  // Slanted outlines meet in corners a hair apart.
  const ring=[[-8,-8],[6,-10],[12,2],[0,12],[-10,3]],cut=polygonRoof(ring,3,.5,.4,cutUp).pieces;
  assert.ok(Math.abs(size(cut)-size(joined(cut)))<.02);
  assert.ok(now<was);
});

test('a row of an odd outline is flat, unless the survey shows its slopes',()=>{
  assert.equal(ringRoof({kind:'townhouse'}),'flat');assert.equal(ringRoof({kind:'townhouse',obs:{good:true,flat:true}}),'flat');
  assert.equal(ringRoof({kind:'townhouse',obs:{good:true,flat:false}}),'poly');assert.equal(ringRoof({kind:'house'}),'poly');assert.equal(ringRoof({kind:'house',flat:true}),'flat');
});

test('garages, barns and houses of odd outline have one roof from near and from afar',()=>{
  const t=tile();t.buildingPlan=planBuildings(t);
  const near=generateBuildings(t).meshes,far=generateFarBuildings(t).meshes,of=(list,re)=>list.filter(m=>re.test(m.material)).flatMap(m=>Array.from({length:m.index.length/3},(_,i)=>[0,1,2].map(k=>{const j=m.index[i*3+k]*3;return [m.position[j],m.position[j+1],m.position[j+2]];})));
  const N=of(near,/bldgRoof/),F=of(far,/bldgFar/),top=(l,x,z)=>{let h=-1e3;for (const [a,b,c] of l) {
    const A=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);if (Math.abs(A)<1e-3) continue;
    const p=((x-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/A,q=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/A;
    if (p>=0 && q>=0 && p+q<=1) h=Math.max(h,a[1]+p*(b[1]-a[1])+q*(c[1]-a[1]));}return h;};
  let seen=0;
  for (const id of ['k1','k10','slanted']) {
    const b=t.buildingPlan.buildings.find(b=>b.id===id),[x0,z0,x1,z1]=b.b.box;
    for (let x=x0+.4;x<x1;x+=1.1) for (let z=z0+.4;z<z1;z+=1.1) if (inside(x,z,b.reg.ring) && edgeDistance(x,z,b.reg.ring)>.3) {seen++;assert.ok(Math.abs(top(N,x,z)-top(F,x,z))<.35,`${id} ${b.kind} ${top(N,x,z)} ${top(F,x,z)}`);}
  }
  assert.ok(seen>100);
});

test('walls close the gap between roofs and ground',()=>{
  const faces=wallFaces(houses().step);
  assert.ok(faces.some(f=>f.spans.some(s=>!s.ground)),'the taller wing shows above the lower roof');
  for (const f of faces) for (const s of f.spans) {
    assert.ok(s.s1>s.s0);
    if (!s.ground) assert.ok(Math.max(s.t0-s.b0,s.t1-s.b1)>0);
  }
});

const base={area:180,len:16,wid:11.5,fill:.95,verts:6,height:5,levels:0,kind:'',part:false,round:false,
  zone:{residential:false,commercial:false,retail:false,industrial:false,education:false,religious:false,medical:false},
  near:{count:10,medianArea:180,bigger:false,gap:5,touching:0},lot:{parking:0,aisles:0},road:{cls:'residential',dist:20},dense:false,downtown:false,
  region:regionAt(45,-93),seed:1};
const f=o=>({...base,...o,zone:{...base.zone,...o.zone},near:{...base.near,...o.near},lot:{...base.lot,...o.lot},road:{...base.road,...o.road}});

test('unlabelled footprints are classified from context',()=>{
  const res={zone:{residential:true}};
  assert.equal(classify(f(res)),'house');
  assert.equal(classify(f({...res,area:40,len:7,wid:5.8,near:{bigger:true}})),'garage');
  assert.equal(classify(f({...res,area:10,len:3.4,wid:3})),'shed');
  assert.equal(classify(f({...res,area:640,len:52,wid:12.5,height:6})),'townhouse');
  assert.equal(classify(f({...res,area:1150,len:64,wid:18,height:9.5,lot:{parking:.3}})),'apartment');
  assert.equal(classify(f({...res,area:70,len:14,wid:5,height:8,dense:true,near:{touching:2,medianArea:75}})),'rowhouse');
  assert.equal(classify(f({...res,area:95,len:13,wid:7.4,height:9.6,dense:true,region:regionAt(42.3,-71.06),near:{medianArea:100}})),'tripledecker');
  assert.equal(classify(f({zone:{retail:true},area:2400,len:95,wid:25,height:5.5,road:{cls:'service'},lot:{aisles:2}})),'strip');
  assert.equal(classify(f({zone:{retail:true},area:11000,len:120,wid:92,height:9,road:{cls:'service'},lot:{parking:.6,aisles:5}})),'bigbox');
  assert.equal(classify(f({zone:{commercial:true},area:380,len:22,wid:17,height:5,road:{cls:'secondary'},lot:{parking:.5}})),'pad');
  assert.equal(classify(f({zone:{industrial:true},area:5200,len:90,wid:58,height:9,road:{cls:'service'}})),'warehouse');
  assert.equal(classify(f({zone:{education:true},area:5200,len:90,wid:58,height:7})),'school');
  assert.equal(classify(f({zone:{commercial:true},area:1800,len:50,wid:36,height:120,road:{cls:'secondary'}})),'tower');
  assert.equal(classify(f({kind:'roof',area:160})),'canopy');
  assert.equal(classify(f({kind:'church',area:600})),'church');
});

test('house heights stay plausible whatever the source says',()=>{
  for (const height of [0,1.2,3.4,5,7,15,40]) {
    const m=massing('house',f({height}),rng(3));
    assert.ok(m.storeys>=1 && m.storeys<=2.5,`${height} -> ${m.storeys}`);
  }
});

function tile(slope=0) {
  const origin={},ring=(x,z,w,d,a=0)=>turn([[0,0],[w,0],[w,d],[0,d]],a,x,z);
  const B=(id,outer,extra={})=>{
    const xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]);
    return {id,outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],area:Math.abs(area(outer)),part:false,height:5,minHeight:0,levels:0,kind:'',...extra};
  };
  const kinds=['','garage','apartments','office','retail','industrial','school','church','parking','roof','barn','supermarket','hotel','storage_tank','civic','terrace'];
  const buildings=[];
  kinds.forEach((kind,i)=>buildings.push(B('k'+i,ring(10+(i%4)*60,10+Math.floor(i/4)*58,14+(i%5)*6,10+(i%3)*9,i*.13),{kind,height:i===3?60:6+i%4})));
  for (let i=0;i<5;i++) buildings.push(B('h'+i,turn(L,.2*i,12+i*48,232),{height:3.5+i}));
  buildings.push(B('slanted',[[200,120],[214,118],[220,130],[208,140],[198,131]]));
  buildings.push(B('p',ring(150,60,20,20),{part:true,parentId:'k3',minHeight:20,height:45}));
  const zero={};
  for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
  const line=(z)=>({id:'r'+z,cls:'residential',service:'',points:[[-64,z],[320,z]],box:[-64,z,320,z],bridge:false,level:0});
  const height=(x,z)=>100+x*slope+z*slope*.6;
  return {key:'0,0',tx:0,tz:0,bounds:[0,0,256,256],padded:[-64,-64,320,320],origin,seed:1,region:regionAt(45,-93),
    vectors:{...zero,buildings,nearBuildings:buildings,roads:[line(0),line(64),line(128),line(192),line(225)]},imagery:null,rawHeight:height,height,surfaceAt:()=>'ground',clearance:()=>12,lidar:null};
}

for (const slope of [0,.12]) test(`every triangle agrees with its normal and nothing is NaN (slope ${slope})`,()=>{
  const t=tile(slope),out=generateBuildings(t);
  assert.deepEqual(out.meta.errors,[]);
  assert.ok(out.meshes.length>3);
  for (const m of out.meshes) {
    let bad=0;
    const P=m.position,N=m.normal;
    for (const v of P) assert.ok(Number.isFinite(v));
    for (const v of m.uv ?? []) assert.ok(Number.isFinite(v));
    for (const x of Object.values(m.extra ?? {})) for (const v of x.array) assert.ok(Number.isFinite(v));
    for (let i=0;i<m.index.length;i+=3) {
      const [a,b,c]=[m.index[i]*3,m.index[i+1]*3,m.index[i+2]*3];
      const u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],v=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]];
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
      if (l<1e-4) continue;
      const d=(n[0]*N[a]+n[1]*N[a+1]+n[2]*N[a+2])/(l*32767);
      if (d<.4) bad++;
    }
    assert.equal(bad,0,`${m.material} ${m.lod} inverted triangles`);
    if (m.material==='bldgRoof') for (let i=1;i<N.length;i+=3) assert.ok(N[i]>0,'roofs face up');
    if (m.lod==='near') assert.ok(m.fade[0]<m.fade[1]);
  }
  for (const p of out.instances) assert.equal(p.data.length,p.count*STRIDE);
  for (const c of out.colliders) assert.ok(c.y1>c.y0);
  // Nothing floats: at every footprint corner some wall vertex is below grade (an open garage's walls are its spandrels: trim).
  const wall=out.meshes.filter(m=>m.material==='bldgWall' || m.material==='bldgTrim').flatMap(m=>[...m.position]);
  for (const p of planBuildings(t).buildings) {
    if (p.b.part || p.kind==='canopy' || p.kind==='tank') continue;
    for (const [x,z] of p.reg.ring) {
      let low=Infinity;
      for (let i=0;i<wall.length;i+=3) if (Math.abs(wall[i]-x)<.6 && Math.abs(wall[i+2]-z)<.6) low=Math.min(low,wall[i+1]);
      assert.ok(low<t.height(x,z),`${p.id} ${p.kind} floats at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  }
});

test('plans need no heights, are reused, and are deterministic',()=>{
  const t=tile();
  delete t.height;delete t.rawHeight;
  const plan=planBuildings(t);
  assert.ok(plan.buildings.length>10);
  for (const p of plan.frontage) {
    if (p.door) assert.ok(Math.abs(Math.hypot(p.door.dirX,p.door.dirZ)-1)<1e-6);
    if (p.garage) assert.ok(p.garage.width>2);
  }
  const a=tile(.05),b=tile(.05);
  a.buildingPlan=planBuildings(a);
  const x=generateBuildings(a),y=generateBuildings(b);
  assert.equal(x.meta.frontage,a.buildingPlan.frontage);
  assert.equal(x.meshes.length,y.meshes.length);
  x.meshes.forEach((m,i)=>assert.deepEqual(m.position,y.meshes[i].position));
});

test('frontage sits on the wall it names',()=>{
  const t=tile(),plan=planBuildings(t);
  for (const p of plan.buildings) for (const a of [p.door,p.garage]) if (a) {
    const d=edgeDistance(a.x,a.z,p.reg.ring);
    assert.ok(d<.8,`${p.id} ${p.kind} ${d}`);
    assert.ok(!inside(a.x+a.dirX*.9,a.z+a.dirZ*.9,p.reg.ring),`${p.id} faces out`);
  }
});

test('oriented box is never larger than the axis box',()=>{
  const o=orientedBox(turn([[0,0],[10,0],[10,4],[0,4]],.4));
  assert.ok(Math.abs(o.w-10)<1e-6 && Math.abs(o.d-4)<1e-6);
});
test('a round portico leaves the ordinary roofs, and the eaves of the others stay on their own house',()=>{
  const main=solid({rect:[0,0,10,8],eave:5.4,slope:.6,axis:'u',type:'gable',walls:true,over:[.3,.3,.3,.3],side:0,joins:[]});
  const porch=o=>({...solid({rect:[4,7.98,6.4,9.4],eave:2.55,slope:.5,axis:'v',type:'gable',walls:false,porch:true,over:[.25,.25,.25,0],side:1,joins:[]}),...o}),wing=solid({rect:[10,1,14,6],eave:2.7,slope:.5,axis:'u',type:'gable',walls:true,over:[.3,.3,.3,.3],side:0,joins:[]});
  const run=solids=>{const sink=new Sink(),place=placement({world:(u,v)=>[u,v],dir:(u,v)=>[u,v]},0);return {edges:emitRoof(sink,{place,solids,style:{roof:[.2,.2,.2],roofCode:2,trim:[1,1,1],metalGutter:[1,1,1]},seed:3,gutters:false}),tris:sink.output().meshes.filter(m=>m.material==='bldgRoof').reduce((t,m)=>t+m.index.length/3,0)};};
  const plain=run([main,porch({}),wing]),round=run([main,porch({round:true}),wing]);
  assert.ok(plain.edges.some(e=>e.solid===1) && !round.edges.some(e=>e.solid===1));
  assert.equal(round.edges.filter(e=>e.solid===2).length,plain.edges.filter(e=>e.solid===2).length);
  assert.ok(round.tris>0 && round.tris<plain.tris);
});
