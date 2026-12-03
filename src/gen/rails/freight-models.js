import {axle,body,frame,steel,stripe,vessel,wood} from '../industry/model.js';
import {specs} from '../industry/spec.js';

function under(m,l) {
  m.box(2.84,.26,l-.65,0,1.25,0,frame);
  for (const s of [-1,1]) m.box(.27,.24,.61,0,.9,s*(l/2-.15),frame);
}
function sides(m,l,h,open) {
  for (const s of [-1,1]) {
    m.box(.12,h,l-.62,s*1.48,1.4+h/2,0,body);
    m.box(3.04,h,.13,0,1.4+h/2,s*(l/2-.36),body);
    for (let i=0;i<9;i++) m.box(.10,h,.09,s*1.55,1.4+h/2,(i-4)*(l-.9)/8,steel);
  }
  if (!open) m.box(3.1,.19,l-.56,0,1.4+h,0,steel);
}
function hopper(m,l,covered) {
  under(m,l);
  for (const s of [-1,1]) {
    m.plate([[s*.62,1.24],[s*1.50,2.37],[s*1.48,2.58],[s*.56,1.44]],l-.84,0,0,0,body);
    m.box(.13,1.45,l-.8,s*1.49,3.02,0,body);
    m.box(2.94,2.19,.16,0,2.64,s*(l/2-.46),body);
    for (let k=-3;k<=3;k++) m.box(.14,1.5,.10,s*1.54,3.02,k*l*.127,steel);
  }
  if (covered) {
    m.plate([[-1.55,3.71],[1.55,3.71],[.93,4.42],[-.93,4.42]],l-.83,0,0,0,body);
    m.box(.95,.16,l-2,0,4.48,0,steel);
  }
}
export const freightModels={
  hopperBay(m) {m.plate([[-1.32,.92],[1.32,.92],[.48,.06],[-.48,.06]],3.3,0,0,0,body);
    m.box(1.12,.16,2.69,0,.13,0,frame);},
  bulkLoad(m) {m.plate([[-1.36,0],[1.36,0],[.90,.61],[.13,.84],[-.88,.64]],12,0,0,0,{c:'#555354',m:5});},
  wearPatch(m) {for (const [i,p] of [[0,0],[1,.21],[2,-.16],[3,.24],[4,-.10]]) {
    m.box(.045,.29,.59,0,.29+p,(i-2)*.49,{c:i%2?'#cbac85':'#bdbfb3',m:0},{rx:i%2?.19:-.12});
  }},
  truck(m) {for (const z of [-.92,.92]) axle(m,z,.76,.46,true);
    for (const s of [-1,1]) m.plate([[-1.37,.62],[-.9,.28],[.9,.28],[1.37,.62],[1.05,.91],[-1.05,.91]],.23,s*.92,0,0,frame,{ry:Math.PI/2});
    m.box(1.9,.32,1,0,.92,0,frame);},
  boxcar(m) {const l=specs.boxcar.l;under(m,l);sides(m,l,3,false);
    for (const s of [-1,1]) {m.box(.14,2.69,3.65,s*1.57,2.86,0,body);m.box(.08,.10,6.4,s*1.65,4.22,-1.2,frame);}},
  gondola(m) {under(m,16);sides(m,16,1.66,true);m.box(2.85,.12,15.3,0,1.4,0,wood);},
  openHopper:m=>hopper(m,15,false),coveredHopper:m=>hopper(m,17.7,true),
  tankCar(m) {under(m,17.5);vessel(m,2.78,16.5,1.48);m.post(0,4.17,0,.29,.46,steel,10);
    m.box(.95,.08,2.25,.42,4.12,0,frame);
    for (const z of [-1,1]) m.beam([1.48,1.31,z],[.93,4.28,z],.065,.07,steel);
    for (let i=0;i<8;i++) m.box(.08,.065,2,1.47-i*.071,1.53+i*.35,0,steel);},
  wellCar(m) {under(m,18.3);m.box(2.95,.15,17.5,0,1.46,0,wood);},
  autorack(m) {const l=26.8;under(m,l);m.plate([[-1.53,1.38],[1.53,1.38],[1.53,5.04],[1.08,5.73],[-1.08,5.73],[-1.53,5.04]],l-.75,0,0,0,steel);
    for (const s of [-1,1]) {
      for (let i=-6;i<=6;i++) m.box(.12,3.67,.13,s*1.53,3.2,i*2,body);
      for (const y of [1.55,2.81,4.12,5.04]) m.box(.09,.12,l-.78,s*1.55,y,0,body);
    }},
  locomotive(m) {under(m,21);m.box(3.04,.34,20.25,0,1.55,0,body).box(1.93,2.43,13.5,0,2.91,-2.6,body);
    m.box(2.95,2.77,2.68,0,3.02,5.11,body).box(2.99,.17,3.1,0,4.46,5.11,steel);
    m.box(1.96,1.52,2.52,0,2.48,7.6,body).box(2.66,.67,.05,0,3.84,6.46,frame);
    for (const s of [-1,1]) {
      m.box(.09,.62,12.6,s*.99,2.7,-2.5,stripe);m.box(.04,.70,1.73,s*1.49,3.85,5.01,frame).box(.05,.29,13.2,s*.97,2.07,-2.6,stripe);
      for (let k=0;k<5;k++) m.box(.07,.96,.72,s*.98,3.3,-7.5+k*.93,frame);
      m.bar([s*1.46,2.6,-9.8],[s*1.46,2.6,3.6],.04,steel,5);
      for (const z of [-9.7,-5,-.6,3.5]) m.post(s*1.46,1.68,z,.95,.045,steel,5);
    }
    for (const z of [-6.8,-4.7,-2.6]) m.post(0,4.11,z,.18,.72,frame,10);
  },
};
