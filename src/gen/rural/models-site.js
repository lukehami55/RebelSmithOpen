import * as THREE from 'three';
import {steel,wood,rubber,straw,tyre} from './models-field.js';
const slab={c:'#ddd9cd',m:5},granite={c:'#bcb8ae',m:5},roof='#6f786e',paint={s:1,m:1};
const base=(m,w=.78,d=.42)=>m.box(w,.20,d,0,.06,0,granite);
const tablet=(m)=>{m.plate([[-.29,-.13],[.29,-.13],[.29,.78],[.25,.87],[.14,.92],[-.14,.92],[-.25,.87],[-.29,.78]],.17,0,0,0,slab);};
const veteranTablet=m=>m.plate([[-.165,-.25],[.165,-.25],[.165,.54],[.13,.595],[0,.61],[-.13,.595],[-.165,.54]],.10,0,0,0,{c:'#f4f2e9',m:5});
const wagonWheel=(m,x,y,z,r)=>{tyre(m,x,y,z,r,r*.46);m.bar([x-r*.25,y,z],[x+r*.25,y,z],r*.48,'#b8ab7d',8,true);};
function bale(m,wrap) {
  const c=wrap?'#e3e1d7':straw;
  m.bar([-.66,.69,0],[.66,.69,0],.72,c,14,true);
  for (const x of [-.47,.47]) m.bar([x-.018,.69,0],[x+.018,.69,0],.728,wrap?'#c7c6ba':'#91794b',14);
  if (!wrap) for (const s of [-1,1]) for (const r of [.28,.52]) m.bar([s*.664,.69,0],[s*.672,.69,0],r,r>.3?'#bc9d5b':'#a5864b',12,true);
}
function trailer(m,rv) {
  const l=rv?7.8:6.2;
  m.box(2.34,1.94,l,0,1.47,0,'#d7d4c7');m.box(2.22,.20,l-.12,0,2.51,0,'#e4e0d6');
  m.box(2.36,.13,l-.12,0,1.24,0,paint);m.box(.84,.19,1.15,0,2.67,.3,'#aaa99b');
  for (const s of [-1,1]) {
    for (const z of [-l*.27,l*.12]) m.box(.03,.57,1.28,s*1.18,1.94,z,'#536065');
    for (const z of rv?[-2.3,2.5]:[-.90,-.12]) tyre(m,s*1.04,.38,z,.39,.23);
  }
  if (rv) m.box(1.99,.74,.04,0,1.94,l*.50,'#45565c');
  else for (const s of [-1,1]) m.beam([s*.84,.48,l*.47],[0,.44,l*.71],.07,.09,steel);
}
// Angular boulders with broken shoulders and different exposed faces.
function boulder(m,x,y,z,w,h,d,seed) {
  const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position,turn=seed*2.4,cs=Math.cos(turn),sn=Math.sin(turn);
  for (let i=0;i<p.count;i++) {
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i),rough=1+.19*Math.sin(8*a-11*c+seed);
    p.setXYZ(i,x+(cs*a+sn*c)*w*rough,y+b*h+.16*a*h,z+(cs*c-sn*a)*d*rough);
  }
  g.computeVertexNormals();m.add(g,{c:['#afb3af','#d0cdc1','#929b99','#c1c1b8'][Math.abs(seed)%4],m:5});
}
function armour(m,n) {
  m.plate([[-.45,-.66],[.45,-.66],[.45,-.31],[-.45,.57]],1,0,0,0,'#757a73');
  for (let j=0;j<n;j++) for (let k=0;k<3;k++) {
    const u=(k-1)*.33,v=(j+.5+(k%2-.5)*.24)/n-.5,seed=j*13+k*7;
    boulder(m,u+.039*Math.sin(seed),.43-u+.12*Math.sin(seed+1),v,.23,.38,(.58+.09*Math.sin(seed))/n,seed);
  }
}
export const siteModels={
  veteranTablet,tablet,slant(m){base(m);m.plate([[-.23,.14],[.23,.14],[.23,.60],[-.11,.72]],.67,0,0,0,slab,{ry:Math.PI/2});},
  marker(m){m.box(.65,.15,.39,0,.045,0,granite);m.box(.50,.024,.29,0,.131,0,'#89826b');},
  cross(m){base(m);m.box(.16,1.08,.16,0,.62,0,slab);m.box(.60,.15,.17,0,.89,0,slab);},
  obelisk(m){base(m,.84,.78);m.box(.58,.38,.55,0,.29,0,slab);m.post(0,.46,0,1.5,.32,slab,4,.19);m.post(0,1.96,0,.25,.19,slab,4,0);},
  family(m){base(m,1.5,.56);m.plate([[-.64,.15],[.64,.15],[.64,.82],[.41,.96],[.19,.94],[0,1.02],[-.35,.93],[-.64,.85]],.26,0,0,0,slab);},
  columbarium(m){base(m,3.25,.91);m.box(3.1,1.67,.76,0,.94,0,granite);for (let j=0;j<3;j++) for (let i=0;i<6;i++) m.box(.47,.46,.78,(i-2.5)*.51,.45+j*.51,0,slab);m.box(3.3,.14,.94,0,1.85,0,granite);},
  mausoleum(m){m.box(3.4,2.72,4.2,0,1.28,0,granite);m.plate([[-1.9,2.62],[1.9,2.62],[0,3.38]],4.6,0,0,0,slab);m.box(.97,1.97,.08,0,.96,2.13,'#59615a');for (const x of [-1.37,1.37]) m.post(x,-.03,2.14,2.70,.17,slab,8);},
  flag(m){m.post(0,-.12,0,6.2,.066,steel,7);m.box(1.32,.74,.025,.69,5.55,0,'#d8d3c5');for (let i=0;i<6;i++) m.box(1.32,.064,.032,.69,5.23+i*.12,0,'#9b4a43');m.box(.57,.4,.04,.31,5.71,0,'#445873');},
  bollard(m){m.post(0,-.11,0,.92,.11,'#aaa386',10);m.post(0,.56,0,.10,.115,'#d5b457',10);},
  launchSign(m){m.post(0,-.08,0,1.94,.048,steel,6);m.box(.64,.55,.045,0,1.60,0,'#436174');m.box(.36,.13,.05,0,1.58,0,'#dedccd',{rz:-.17});},
  cap(m){m.box(1,1,1,0,.5,0,'#a4a196');},
  jettyLight(m){m.post(0,-.12,0,2.15,.13,steel,8);m.post(0,1.88,0,.52,.22,'#c8c5ac',8);m.post(0,2.4,0,.12,.25,'#8f5043',8,.12);},
  rubble(m){
    m.box(.8,1.16,1,0,-.12,0,'#797d76');
    for (let j=0;j<3;j++) for (const s of [-1,1]) {
      const seed=j*7+s;
      boulder(m,s*.23+.035*Math.sin(seed),.76+.12*Math.sin(seed*2),(j-1+s*.13)/3,.34,.40,.208,seed);
    }
  },
  armour:m=>armour(m,3),armourFine:m=>armour(m,5),
  roundBale:m=>bale(m,false),wrappedBale:m=>bale(m,true),
  squareStack(m){for (let j=0;j<3;j++) for (let i=0;i<3-j;i++) {const x=(i-(2-j)/2)*1.04,y=.34+j*.72;m.box(1.01,.69,2.1,x,y,0,straw);for (const z of [-.67,.67]) m.box(1.02,.70,.025,x,y,z,'#867443');}},
  binFittings(m){
    // The building kit supplies the shell and collider. Only its exposed fittings are added.
    m.lathe([[1.025,.999],[.078,1.354]],steel,28);
    m.post(0,1.35,0,.04,.087,'#737d7c',8,.066);
    for (let i=1;i<9;i++) m.bar([0,i/9,0],[0,i/9+.009,0],1.006,'#939a96',28);
    for (const x of [-.055,.055]) m.bar([x,.025,1.028],[x,1.06,1.028],.007,steel,4);
    for (let j=0;j<12;j++) m.bar([-.055,.06+j*.083,1.028],[.055,.06+j*.083,1.028],.005,steel,4);
  },
  grainBin(m){
    for (let i=0;i<6;i++) {
      const a=i*Math.PI/3,x=2.1*Math.cos(a),z=2.1*Math.sin(a);
      m.bar([x,-.15,z],[x,1.35,z],.13,steel,5);
    }
    // Matching radial segments keep every hoop outside the cladding.
    // A bottom discharge, rolled eave and capped fill hatch close both ends.
    m.lathe([[.35,.19],[.35,.38],[2.68,1.37]],steel,20);
    m.bar([0,1.37,0],[0,5.9,0],2.68,steel,20);
    m.lathe([[2.68,5.9],[2.81,5.94],[.24,7.23]],'#9b9d98',20);
    m.post(0,7.21,0,.12,.27,'#717c7e',10,.23);
    for (let i=0;i<6;i++) m.bar([0,1.71+i*.75,0],[0,1.76+i*.75,0],2.70,'#89908d',20);
    for (const x of [-.23,.23]) m.bar([x,.28,2.73],[x,6.12,2.73],.033,steel,5);
    for (let i=0;i<14;i++) m.bar([-.23,.53+i*.37,2.73],[.23,.53+i*.37,2.73],.025,steel,4);
  },
  trough(m){m.lathe([[.64,0],[.77,.57],[.72,.63],[.66,.56],[.55,.14]],steel,12);m.disc(0,.50,0,.65,'#697773',12);},
  feedBunk(m){for (const z of [-1.6,1.6]) m.box(.86,.48,.18,0,.19,z,'#99968b');m.box(.84,.14,4.2,0,.46,0,'#968d73');for (const x of [-.43,.43]) m.box(.12,.42,4.2,x,.62,0,'#aaa291',{rz:x*.65});},
  panel(m){for (const z of [-1.65,1.65]) m.post(0,-.12,z,1.64,.055,steel,6);for (let j=0;j<5;j++) m.bar([0,.29+j*.28,-1.65],[0,.29+j*.28,1.65],.035,steel,5);},
  windmill(m){for (const x of [-1,1]) for (const z of [-1,1]) m.bar([x,-.12,z],[x*.18,6.85,z*.18],.06,steel,5);for (let i=0;i<12;i++){const a=i*Math.PI/6;m.box(.29,1.32,.05,-Math.sin(a)*.93,7.05+Math.cos(a)*.93,.34,steel,{rz:a});}m.beam([0,6.98,0],[0,6.98,-2.38],.07,.09,steel);m.box(.08,.81,.95,0,7,-2.07,'#989b92');},
  silage(m){for (const x of [-3.2,3.2]) m.box(.24,1.86,11,x,.84,0,'#aaa698');m.box(6.4,1.86,.24,0,.84,-5.42,'#aaa698');m.plate([[-3,.02],[3,.02],[2.6,1.28],[.7,1.73],[-2.4,1.5]],8.3,0,0,-1.12,'#80816b');},
  tractor(m){m.box(1.35,.82,2.8,0,.98,0,paint);m.box(1.25,.73,1.44,0,1.53,.73,paint);m.box(1.44,1.06,1.38,0,2.06,-.67,'#63777a');m.box(1.57,.13,1.51,0,2.66,-.67,paint);for (const s of [-1,1]) {wagonWheel(m,s*.86,.80,-.80,.81);wagonWheel(m,s*.76,.51,.98,.52);}m.post(.40,1.77,.45,.78,.068,rubber,6);},
  wagon(m){m.box(2.36,.21,5.0,0,1.03,0,wood);for (const x of [-1.13,1.13]) m.box(.13,.69,4.95,x,1.47,0,wood);for (const s of [-1,1]) for (const z of [-1.56,1.55]) wagonWheel(m,s*1.01,.50,z,.51);},
  planter(m){m.box(5.8,.22,.29,0,.91,0,steel);for (let i=0;i<6;i++){const x=(i-2.5)*.91;m.post(x,.82,0,.62,.19,paint,6,.32);tyre(m,x,.31,-.35,.32,.16);}m.beam([0,.87,0],[0,.55,1.65],.18,.17,steel);},
  tent(m){m.plate([[-1.42,-.04],[1.42,-.04],[.27,1.52],[-.24,1.52]],2.92,0,0,0,paint);m.plate([[-.72,0],[.72,0],[0,1.03]],.022,0,0,1.47,'#4e5246');},
  trailer:m=>trailer(m,false),motorhome:m=>trailer(m,true),
  hookup(m){m.post(0,-.1,0,.74,.09,steel,6);m.box(.36,.46,.25,0,.76,0,'#9eaa94');m.box(.16,.15,.04,0,.77,.14,'#626962');},
  lifeguard(m){for (const x of [-1,1]) for (const z of [-.82,.82]) m.box(.14,2.36,.14,x,1.07,z,wood);m.box(2.75,.19,2.46,0,2.21,0,wood);m.box(2.28,1.37,1.86,0,2.93,0,'#babca4');m.box(2.31,.53,1.9,0,3.44,0,'#617779');m.box(2.92,.18,2.54,0,3.87,0,'#b6a792',{rz:.09});for (let i=0;i<7;i++) m.box(.81,.09,.15,0,.25+i*.30,1.78-i*.085,wood);},
  duneFence(m){for (let i=0;i<13;i++) m.box(.055,.89,.036,(i-6)*.12,.39,0,wood,{rz:.014*Math.sin(i)});for (const h of [.23,.64]) m.bar([-.8,h,0],[.8,h,0],.012,steel,4);},
};

for (const kind of ['tablet','slant','marker','cross','family','obelisk']) siteModels[kind+'Row']=m=>{
  for (const x of [-2.35,0,2.35]) {
    const start=m.parts.length;siteModels[kind](m);
    for (const part of m.parts.slice(start)) part.translate(x,0,0);
  }
};

siteModels.veteranRow=m=>{
  for (let i=0;i<6;i++) {const start=m.parts.length;veteranTablet(m);m.parts[start].rotateY(Math.PI/2).translate(0,0,(i-2.5)*2.35);}
};
