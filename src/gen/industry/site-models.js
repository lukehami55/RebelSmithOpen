import {body,frame,glass,hut,light,steel,stone,stripe,water,wood} from './model.js';
import {panel} from '../buildings/panels.js';

const zinc={c:'#dce1e2',m:1};
const porcelain={c:'#b3ada2',m:2};
function bushing(m,x,y,z,h) {
  m.post(x,y,z,h,.15,porcelain,6);
  for (const t of [.32,.77]) m.post(x,y+t*h,z,.09,.25,porcelain,6);
}
export const utilityModels={
  mast(m) {m.post(0,-.35,0,15.35,.25,zinc,8,.055);},
  dropLine(m) {for (const x of [-3,0,3]) {
    const points=Array.from({length:7},(_,i)=>{const t=i/6;return [x,-1.5*4*t*(1-t),(t-.5)*36];});
    for (let i=1;i<points.length;i++) m.bar(points[i-1],points[i],.065,frame,5);
  }},
  switchBank(m) {m.box(5.8,.20,1.4,0,.04,0,stone);
    for (const x of [-2,0,2]) {
      m.post(x,.1,0,1.65,.13,zinc,6);m.box(.28,.22,1.4,x,1.8,0,zinc);
      for (const z of [-.54,.54]) bushing(m,x,1.91,z,1.1);
      m.beam([x,3,-.54],[x,3.68,.39],.11,.12,zinc);
    }
  },
  portal(m) {
    for (const x of [-5,5]) {
      for (const d of [-.47,.47]) m.beam([x+d,-.21,0],[x+d*.51,7.9,0],.12,.15,zinc);
      for (let i=0;i<5;i++) m.beam([x+(i%2?.36:-.36),i*1.52,0],[x+(i%2?-.36:.36),(i+1)*1.52,0],.08,.09,zinc);
    }
    for (const y of [7.15,7.95]) m.box(10.9,.15,.39,0,y,0,zinc);
    for (const x of [-3.1,0,3.1]) bushing(m,x,6.14,0,1);
  },
  busBay(m) {
    for (const z of [-3,3]) {
      for (const x of [-4.5,4.5]) m.box(.18,3.9,.21,x,1.84,z,zinc);
      m.box(9.55,.22,.30,0,3.8,z,zinc);
      for (const side of [-1,1]) m.beam([side*4.5,2.52,z],[side*3.05,3.76,z],.09,.12,zinc);
      for (const x of [-3,0,3]) bushing(m,x,3.89,z,1.22);
    }
    for (const x of [-3,0,3]) m.bar([x,5.16,-3.47],[x,5.16,3.47],.086,zinc,8,true);
  },
  transformer(m) {
    m.box(5.4,.33,5.75,0,.06,0,stone).box(3.3,2.9,4.3,0,1.7,0,body);
    for (const s of [-1,1]) {
      for (let i=-3;i<=3;i++) m.box(.79,2.1,.145,s*1.9,1.67,i*.49,steel);
      for (const y of [.72,2.62]) m.bar([s*1.94,y,-1.47],[s*1.94,y,1.47],.107,frame,5);
    }
    m.bar([-1.63,3.54,-1.36],[1.63,3.54,-1.36],.42,body,12,true);
    for (const x of [-1,0,1]) bushing(m,x,3.11,1.04,1.56);
  },
  breaker(m) {
    m.box(4.8,.25,1.9,0,.025,0,stone).box(4.4,.23,.68,0,1.27,0,steel);
    m.box(.98,.82,.62,-.69,.91,.30,body);
    for (const x of [-1.7,1.7]) m.box(.17,1.23,.23,x,.68,0,steel);
    for (const x of [-1.46,0,1.46]) {m.post(x,1.34,0,.64,.32,body,8);bushing(m,x,1.97,0,1.16);}
  },
  controlHouse:m=>hut(m,4.9,3.18,8.85),padGear(m) {
    m.box(1.6,.19,1.25,0,.04,0,stone).box(1.47,1.36,1.12,0,.8,0,body);
    panel(m,.022,1.24,.05,.81,.566,frame);panel(m,.044,.18,.12,.81,.57,steel);
    for (let i=0;i<3;i++) panel(m,.42,.023,-.335,.35+i*.068,.57,frame);
    panel(m,.17,.09,.48,1.19,.57,{c:'#e7b553'});
  },
  basinDeck(m) {m.box(24,2.8,32,0,-.99,0,stone);},
  clarifier(m) {
    m.lathe([[12,-2.5],[12,.38],[11.58,.38],[11.58,.2]],stone,40);
    // Water stands near the rim: pavement laid up to a tank's foot never shows through it.
    m.disc(0,.29,0,11.65,water,40).post(0,.10,0,1.40,.9,steel,12);
    m.box(1.02,.18,11.95,0,1.53,5.77,steel);
    for (const x of [-.46,.46]) {m.bar([x,2.36,-.2],[x,2.36,11.8],.034,steel,5);for (let i=0;i<=4;i++) m.post(x,1.61,2.89*i,.76,.038,steel,5);}
  },
  aeration(m) {
    m.box(12.52,.13,27.51,0,.2,0,water);
    for (const s of [-1,1]) {
      m.box(.32,2.76,28,s*6.34,-1.00,0,stone);
      m.box(12.45,2.76,.32,0,-1.00,s*13.84,stone);
    }
    for (const z of [-7,0,7]) m.box(12.62,.26,.44,0,.40,z,stone);
    for (const x of [-4,0,4]) m.box(.16,.07,26.7,x,.21,0,steel);
  },
  digester(m) {
    m.bar([0,-.55,0],[0,5,0],9,stone,32);
    m.lathe([[9,5],[8.6,5.5],[5.5,6.51],[1.2,7],[.24,7.05]],body,32);
    m.lathe([[.24,7.05],[.24,7.39],[.45,7.39],[.32,7.52]],steel,8);
    m.disc(0,7.52,0,.32,frame,8);
  },
  pipeRack(m) {
    for (const z of [-5,0,5]) {for (const x of [-1.58,1.58]) m.box(.15,3.63,.2,x,1.7,z,frame);m.box(3.51,.18,.24,0,3.46,z,steel);}
    for (const x of [-1.05,-.36,.4,1.04]) m.bar([x,3.78,-6],[x,3.78,6],.22,steel,9,true);
  },
};
function platform(m,w,island) {
  m.box(w,1.01,12,0,.145,0,body);
  for (const s of island?[-1,1]:[-1]) m.box(.53,.018,11.996,s*(w/2-.3),.658,0,{c:'#f1be51'});
}
export const stationModels={
  platform:m=>platform(m,4,false),island:m=>platform(m,6,true),
  ramp(m) {m.plate([[-3.9,-.28],[3.9,-.28],[3.9,.65],[-3.9,.03]],4,0,0,0,stone,{ry:-Math.PI/2});},
  canopy(m) {
    for (const z of [-4,4]) {m.box(.19,3.3,.22,0,1.65,z,steel);for (const s of [-1,1]) m.beam([0,2.67,z],[s*1.79,3.69,z],.11,.14,steel);}
    for (const s of [-1,1]) m.box(2.17,.13,12,s*1.04,3.69,0,body,{rz:s*.075});
  },
  bench(m) {for (const z of [-.69,.69]) m.box(.46,.49,.12,0,.235,z,frame);
    for (const x of [-.18,0,.18]) m.box(.15,.085,2.08,x,.49,0,x===0?{...wood,c:'#9b7651'}:wood);
    m.box(.085,.36,2.08,.265,.696,0,wood,{rz:-.105});},
  stationSign(m) {for (const z of [-.94,.94]) m.box(.075,2.24,.075,0,1.08,z,steel);
    m.box(.16,.53,2.5,0,2.085,0,frame);
    for(const s of [-1,1]) {
      panel(m,2.49,.064,s*.084,1.858,0,stripe,{ry:s*Math.PI/2});
      panel(m,.36,.36,s*.084,2.11,s*.997,'#255879',{ry:s*Math.PI/2});
      panel(m,.24,.066,s*.088,2.11,s*.997,'#f4f1e2',{ry:s*Math.PI/2});
    }},
  lamp(m) {m.post(0,-.21,0,5.46,.092,steel,8,.060);m.box(1.13,.13,.31,.46,5.25,0,frame);
    for(const x of [.46,.81]) panel(m,.30,.24,x,5.18,0,light,{rx:Math.PI/2});},
  shelter(m) {
    // Four open channels terminate in the roof. The seat is bolted to the
    // back rail, which spans both rear posts instead of floating in the bay.
    for (const x of [-.69,.69]) for (const z of [-1.62,1.62]) m.bar([x,-.025,z],[x,2.34,z],.05,steel,4);
    m.box(.044,1.58,3.18,.69,1.27,0,glass).box(1.62,.16,3.57,0,2.41,0,body);
    m.box(.47,.11,2.8,.3,.53,0,wood).box(.24,.13,3.26,.597,.49,0,frame);
    panel(m,3.14,.06,.662,1.38,0,steel,{ry:-Math.PI/2});
    panel(m,1.64,.13,-.22,2.325,0,light,{rx:Math.PI/2});
  },
};
