import * as THREE from 'three';
import {steel,rubber,tyre} from './models-field.js';
const white='#d7d8cf',glass='#536c75',accent={s:1,m:1};
function airplane(m,type) {
  const jet=type==='businessJet' || type==='airliner',big=type==='airliner',span=big?35:jet?15:type==='twin'?13:10,long=big?37:jet?16:type==='twin'?10:8,r=big?1.84:jet?.86:.62,y=big?3.7:jet?1.74:1.2;
  const barrel=[[-1,.04],[-.82,.51],[-.53,.95],[-.25,1],[.57,1],[.81,.83],[.95,.47],[1,.12]];
  const nacelle=[[-1,.48],[-.75,.77],[-.45,1],[.22,1],[.70,.98],[.88,.95],[1,.92]];
  const pod=(x,cy,z,rx,ry,rz,paint,profile)=>{
    const vs=profile?profile.map(([d,rad])=>[rad*rx,d*rz]):Array.from({length:7},(_,i)=>[Math.sin(i/6*Math.PI)*rx,(i/6-.5)*2*rz]);
    // Lathe along +z, with a flattened vertical section.
    const n=jet?8:type==='twin'?7:12;
    const rows=vs.map(([radius,d])=>Array.from({length:n+1},(_,k)=>[x+Math.cos(-k/n*2*Math.PI)*radius,cy+Math.sin(-k/n*2*Math.PI)*radius*ry/rx,z+d]));
    // A closed profile has an outer skin only.
    const p=[],idx=[];
    rows.forEach((row,i)=>row.forEach((v,j)=>{p.push(...v);if (i && j) {const a=i*(n+1)+j;idx.push(a-1,a,a-n-2,a,a-n-1,a-n-2);}}));
    m.add(skin(p,idx),paint);
  };
  const lightHull=[[-1,.06],[-.81,.20],[-.43,.48],[-.08,.87],[.18,1],[.35,.94],[.48,.79],[.82,.72],[.96,.59],[1,.30]];
  pod(0,y,0,r,r,long*.50,white,big?barrel:jet?null:lightHull);
  m.box(r*(jet?1.82:1.66),jet?.16:.085,long*.50,0,y+.05,-long*.03,accent);
  if (big) {
    // Curved windshield and individual cabin windows follow the barrel of the fuselage.
    const panel=(a,b,c,d)=>m.add(skin([...a,...b,...c,...d],[0,1,2,0,2,3]),glass);
    for (const side of [-1,1]) {
      for (let i=0;i<13;i++) {
        const z=long*(-.24+i*.042),a=[side*r*.974,y+r*.20,z-.16],b=[side*r*.974,y+r*.20,z+.16],c=[side*r*.924,y+r*.33,z+.16],d=[side*r*.924,y+r*.33,z-.16];
        if (side>0) panel(d,c,b,a);else panel(a,b,c,d);
      }
      const a=[side*r*.79,y+r*.31,long*.395],b=[side*r*.58,y+r*.48,long*.413],c=[side*r*.10,y+r*.62,long*.432],d=[side*r*.12,y+r*.67,long*.403];
      if (side>0) panel(d,c,b,a);else panel(a,b,c,d);
    }
  } else if (jet) pod(0,y+r*.68,long*.19,r*.79,r*.47,long*.047,glass);
  else {
    pod(0,y+r*.62,long*.096,r*.93,r*.88,long*.165,glass,[[-1,.20],[-.68,.78],[-.24,1],[.43,.97],[1,.27]]);
    for (const side of [-1,1]) m.bar([side*r*.93,y+.40,long*.09],[side*r*.72,y+.87,long*.075],.032,white,4);
  }
  const wy=y+(type==='highWing'?r*.9:-r*.57);
  for (const s of [-1,1]) {
    const x=s*span*.5,root=long*(jet?.16:.12),sweep=jet?-long*.19:-.32;
    const outline=jet?[[0,root],[x*.82,sweep+root*.48],[x,sweep+root*.25],[x,sweep-root*.22],[s*span*.17,-root*.80],[0,-root]]:[[0,.78],[x*.82,.78],[x,.52],[x,-.52],[x*.80,-.75],[0,-.86]];
    m.plate(outline,jet?.22:.13,0,wy,0,white,{rx:Math.PI/2});
    m.plate([[0,-long*.31],[x*.36,-long*.41],[x*.36,-long*.46],[0,-long*.46]],.15,0,y+r*.35,0,white,{rx:Math.PI/2});
    const wheelR=big?.6:jet?.30:.23;
    m.bar([s*r*.60,y-.28,-.15*long],[s*r*1.55,wheelR,-.14*long],big?.13:.055,steel,5);
    tyre(m,s*r*1.55,wheelR,-long*.14,wheelR,wheelR*.68);
    if (jet || type==='twin') {
      const ex=s*(big?span*.22:jet?r*1.36:span*.21),ez=jet && !big?-long*.23:long*.09;
      const ey=big?wy-.78:y,depth=long*(big?.058:.105);
      pod(ex,ey,ez,r*.5,r*.52,depth,'#c8c9c6',big?nacelle:null);
      if (big) m.bar([ex,ey,ez+depth-.04],[ex,ey,ez+depth+.015],r*.425,'#414749',8,true);
      if (!jet) m.box(.09,1.55,.09,ex,y,ez+long*.10,rubber,{rz:.33});
    }
    if (type==='highWing') m.bar([s*.43,y-.35,0],[s*span*.28,wy,-.15],.045,steel,5);
  }
  m.plate([[-long*.04,0],[long*.035,0],[long*.078,long*.145],[long*.045,long*.15],[-long*.064,long*.037]],.18,0,y,-long*.39,accent,{ry:Math.PI/2});
  m.bar([0,y-.28,long*.28],[0,.24,long*.29],.064,steel,6);tyre(m,0,big?.49:.22,long*.29,big?.49:.22,big?.27:.15);
  if (!jet && type!=='twin') m.box(.13,1.75,.10,0,y,long*.495,rubber,{rz:.4});
}
function skin(p,idx) {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;}
export const airModels=Object.fromEntries(['highWing','lowWing','twin','businessJet','airliner'].map(k=>[k,m=>airplane(m,k)]));
for (const [name,c] of Object.entries({edgeBlue:'#315fb4',edgeAmber:'#e6b455',edgeLight:'#ede8c8',thresholdLight:'#47966d'})) airModels[name]=m=>{
  m.post(0,-.09,0,.35,.065,'#cda742',6);m.post(0,.25,0,.12,.092,{c,m:7},8,.06);
};
Object.assign(airModels,{
  papi(m){m.box(.9,.35,.67,0,.48,0,white);m.box(.73,.17,.04,0,.49,.34,{s:1,m:7});for (const x of [-.32,.32]) m.post(x,-.06,0,.46,.05,steel,6);},
  windsock(m){m.post(0,-.15,0,5.6,.075,steel,8);for (let i=0;i<5;i++) {const z=.2+i*.52;m.bar([0,5.44-z*.25,z],[0,5.44-(z+.53)*.25,z+.53],.34-i*.045,i%2?white:accent,8);}},
  airSign(m){m.box(1.65,.62,.27,0,.45,0,'#4e4640');m.box(1.52,.47,.28,0,.46,0,'#ad372c');for (const x of [-.5,.48]) {m.post(x,-.07,0,.29,.054,steel,6);m.box(.19,.28,.29,x,.46,0,white);}},
  locationSign(m){
    m.box(1.65,.62,.27,0,.45,0,'#d4aa43');m.box(1.54,.50,.28,0,.45,0,'#272a29');
    for (const x of [-.5,.48]) m.post(x,-.07,0,.29,.054,steel,6);
    for (const x of [-.11,.11]) m.box(.045,.30,.29,x,.46,0,'#ecc149',{rz:x*2});
    m.box(.20,.045,.30,0,.44,0,'#ecc149');
  },
  tieDown(m){m.disc(0,.018,0,.24,'#9c9789',10);m.torus(0,.034,0,.10,.023,steel,{flat:false,n:4,m:8});},
  beacon(m){m.post(0,-.15,0,9,.13,steel,8);m.box(1.1,.38,.48,0,8.95,0,'#747d73');for (const s of [-1,1]) m.box(.13,.26,.36,s*.54,8.96,0,s<0?'#a3c9aa':white);},
});
