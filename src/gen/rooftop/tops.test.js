// Whatever kit puts a building up, the surfaces the roof plant is set on are its real roof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateBuildings,planBuildings} from '../buildings/index.js';
import {hydrate} from '../buildings/plan.js';
import {tradeStands} from '../buildings/trades.js';
import {inside,edgeDistance} from '../buildings/poly.js';
import {claimedByRanges} from '../ranges/read.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {decksOf,level} from './decks.js';

function lot({kind='',name='',category='',w=40,d=24,levels=0,height=0,slope=0}) {
  const t=site(),b={...rectangle(w,d),id:'one',kind,name,height,minHeight:0,levels,part:false};
  t.vectors.buildings=[b];t.vectors.nearBuildings=[b];
  if (category) t.vectors.places=[{id:'pin',name:name || 'Somebody',brand:'',category,kinds:[category],confidence:.99,x:0,z:0}];
  t.vectors.roads=[road([[-80,d/2+25],[80,d/2+25]],{cls:'secondary'})];
  t.height=t.rawHeight=(x,z)=>100+z*slope;
  t.buildingPlan=planBuildings(t);
  return t;
}
/** Heights of everything drawn over a spot. */
function over(meshes,x,z) {
  const out=[];
  for (const m of meshes) if (m?.index) for (let i=0;i<m.index.length;i+=3) {
    const [a,b,c]=[0,1,2].map(k=>m.index[i+k]*3),P=m.position,ax=P[a],az=P[a+2],bx=P[b],bz=P[b+2],cx=P[c],cz=P[c+2],D=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
    if (Math.abs(D)<1e-5) continue;
    const s=((x-ax)*(cz-az)-(cx-ax)*(z-az))/D,q=((bx-ax)*(z-az)-(x-ax)*(bz-az))/D;
    if (s>=0 && q>=0 && s+q<=1) out.push(P[a+1]+(P[b+1]-P[a+1])*s+(P[c+1]-P[a+1])*q);
  }
  return out;
}
function onRoof(o) {
  const t=lot(o),g=generateBuildings(t),p=hydrate(t.buildingPlan.byId.get('one')),said=`${JSON.stringify(o)} as ${p.kind}/${p.trade || '-'}`;
  assert.deepEqual(g.meta.errors,[],said);
  if (p.kind==='parking') return p;
  for (const d of decksOf(p,t)) {
    let n=0,off=0;
    for (let i=1;i<9;i++) for (let j=1;j<9;j++) {
      const [x0,z0,x1,z1]=t.vectors.buildings[0].box,x=x0+(x1-x0)*i/9,z=z0+(z1-z0)*j/9;
      if (!inside(x,z,d.outer) || edgeDistance(x,z,d.outer)<1 || d.holes.some(h=>inside(x,z,h) || edgeDistance(x,z,h)<.6)) continue;
      const y=level(d,x,z);
      n++;off+=!over(g.meshes,x,z).some(v=>Math.abs(v-y)<.5);
    }
    assert.ok(off<=n*.25,`${said}: ${off} of ${n} spots of a deck at ${d.y.toFixed(1)} have no roof`);
  }
  return p;
}

test('the decks handed to the roof plant lie on the roof that is drawn, for every kind, level, uphill or downhill',()=>{
  const seen=new Set();
  for (const slope of [0,.16,-.16]) for (const [kind,w,d,levels] of [['university',40,24,3],['school',60,40,1],['hotel',50,20,4],['office',40,24,3],['office',40,30,14],['retail',40,24,1],['commercial',30,20,2],
    ['warehouse',60,40,1],['apartments',40,18,3],['house',14,10,2],['civic',30,20,2],['church',30,15,1],['supermarket',80,60,1]]) seen.add(onRoof({kind,w,d,levels,slope}).kind);
  assert.ok(seen.size>=8,[...seen].join());
});

test('a trade has its deck on its own low roof, and a footprint or height that does not suit it has the roof of the kit that stands there',()=>{
  const trades=new Set();
  for (const category of ['car_dealer','car_wash','auto_repair','bank','motel','self_storage_facility']) for (const [w,d,levels] of [[36,20,1],[16,12,1],[9,30,1],[44,30,6]]) trades.add(onRoof({kind:'retail',category,w,d,levels}).trade || '');
  trades.add(onRoof({kind:'fire_station',name:'Fire Station 4',w:30,d:20,levels:1}).trade);
  assert.ok(trades.size>=6,[...trades].join());
  assert.equal(onRoof({kind:'retail',category:'car_dealer',w:44,d:30,levels:6}).trade || '','','six storeys over a showroom are not a showroom');
  const e=len=>({len,nx:0,nz:1,role:'front',side:2});
  assert.ok(tradeStands({trade:'storage'},[],e(12)) && !tradeStands({trade:'storage'},[],e(10)) && !tradeStands({trade:'bank'},[],null));
});

test('a bell tower is as tall as the map says and has no deck',()=>{
  const t=lot({kind:'university',w:10,d:10,height:92}),p=t.buildingPlan.byId.get('one');
  p.campus={...p.campus,use:'bell'};p.parts=null;
  const g=generateBuildings(t),top=g.meshes.reduce((m,q)=>{for (let i=1;i<(q.position?.length ?? 0);i+=3) m=Math.max(m,q.position[i]);return m;},0);
  assert.ok(Math.abs(top-192)<1.5,String(top));
  assert.deepEqual(decksOf(hydrate(p),t),[]);
});

test('a room of golf simulators in a hotel does not turn the hotel into a driving range',()=>{
  const t=lot({kind:'hotel',w:70,d:50,levels:5}),b=t.vectors.buildings[0],venue=(name,category,kind)=>({...t,vectors:{...t.vectors,nearBuildings:[{...b,kind}],built:null,parking:[],golfPlaces:[{id:'g',name,brand:'',category,kinds:[category],x:0,z:0}]}});
  assert.equal(claimedByRanges(venue('Topgolf Swing Suite','hotel','hotel'),'one'),false);
  assert.equal(claimedByRanges(venue('Topgolf','golf_entertainment','hotel'),'one'),false);
  assert.equal(claimedByRanges(venue('Topgolf','golf_entertainment','commercial'),'one'),true);
});
