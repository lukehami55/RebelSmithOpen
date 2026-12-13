import {Model,METAL,PLASTIC,STONE,DARK} from '../recreation/model.js';
import {panel as face} from '../buildings/panels.js';
import {TABLES,tableName} from './recipe.js';

const alloy={c:'#959c9c',m:METAL},frame={s:1,m:METAL},rubber={c:'#343a3c',m:DARK},white='#eceee6';
const shell={c:'#bdc8bf',m:PLASTIC},lens={c:'#c3d4d4',m:PLASTIC},curb={c:'#7f8581',m:METAL};
function panel(m,rows,cols,blue) {
  const cell={c:blue?'#263f62':'#242e39',m:PLASTIC};
  // Plane through y=0 with unit fall. Instance vertical scale sets the actual pitch.
  m.sheet([-.5,.5].map(z=>[.5,-.5].map(x=>[x,-z,z])),.012,frame);
  for (const x of [-.46,.46]) m.beam([x,.485,-.5],[x,-.515,.5],.013,.04,alloy);
  // Only the glass side is exposed. The continuous backing above
  // already covers the underside of every module.
  const glass=[],p=(x,z)=>[x,.018-z,z];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const left=-.5+(i+.012)/cols,right=-.5+(i+.985)/cols;
    const top=-.5+(j+.017)/rows,bottom=-.5+(j+.975)/rows;
    glass.push([p(right,top),p(left,top),p(left,bottom),p(right,bottom)]);
  }
  m.faces(glass,cell);
}
function bent(m,car) {
  // Sizes of the post and the cantilever are independent. The post is vertical.
  m.box(1,1.08,car?.037:.028,0,.46,0,alloy);
  m.box(car?1.55:1.25,.075,.07,0,.015,0,curb);
  m.box(1.35,.033,.055,0,.986,0,alloy);
  m.beam([0,.99,car?-.77:-.47],[0,.91,car?.20:.47],.55,.045,alloy);
  m.beam([0,.44,0],[0,.96,car?-.54:.39],.48,.035,alloy);
}
function intake(m,x,y,z,w,h,n) {
  face(m,w,h,x,y,z,rubber);
  for (let i=0;i<n;i++) face(m,w*.96,h*.61/n,x,y+h*((i+.5)/n-.5),z+.014,curb,{rx:-.42});
}
function housing(m,tower,twin=tower) {
  m.box(.94,.13,.92,0,.065,0,curb);
  m.box(1,.76,1,0,.49,0,{s:1,m:METAL});
  m.box(1.025,.065,1.025,0,.9,0,alloy);
  if (tower) {
    intake(m,0,.47,.504,.9,.52,7);
    face(m,.018,.54,0,.47,.534,alloy);
  } else {
    intake(m,-.15,.48,.504,.6,.51,6);
    face(m,.258,.56,.318,.48,.505,rubber);
    face(m,.235,.525,.318,.48,.509,alloy);
    face(m,.023,.088,.244,.48,.514,rubber);
  }
  for (const x of (twin?[-.24,.24]:[0])) {
    const rad=twin?.22:.34;
    // The lathe starts at +z and the disc at +x. A multiple of four
    // segments aligns their corners all the way round the rolled rim.
    m.lathe([[rad,.925],[rad,1.005],[rad*.88,1.015]],alloy,16,x);
    m.disc(x,1.015,0,rad*.88,rubber,16);
    m.disc(x,1.019,0,rad*.23,curb,8);
    for (let k=0;k<4;k++) face(m,rad*1.8,.012,x,1.023,0,alloy,{rx:-Math.PI/2,rz:k*Math.PI/4});
  }
}
function house(m,form) {
  const profile=form==='gable'?[[-.5,0],[-.5,.62],[0,1],[.5,.62],[.5,0]]:
    form==='gothic'?[[-.5,0],[-.49,.39],[-.37,.69],[-.17,.9],[0,1],[.17,.9],[.37,.69],[.49,.39],[.5,0]]:
    Array.from({length:11},(_,i)=>[-Math.cos(i*Math.PI/10)*.5,Math.sin(i*Math.PI/10)]);
  m.plate(profile,1,0,-.012,0,{s:1,m:PLASTIC});
  for (const z of [-.5,-.25,0,.25,.5]) for (let i=1;i<profile.length;i++) {
    const [a,b]=profile[i-1],[c,d]=profile[i];m.beam([a,b,z],[c,d,z],.009,.009,frame);
  }
  for (const [x,y] of [profile[1],profile[Math.floor(profile.length/2)],profile.at(-2)]) m.box(.012,.016,1.003,x,y,0,alloy);
  for (const x of [-.496,.496]) m.box(.016,.1,1,x,.035,0,curb);
}
const builds={
  rackBent:m=>bent(m,false),carportBent:m=>bent(m,true),
  inverter(m) {m.box(1,.12,1,0,.06,0,'#b2aba0');m.box(.82,.8,.8,0,.52,0,shell);m.box(.87,.08,.87,0,.95,0,alloy);
    intake(m,0,.36,.405,.64,.28,5);face(m,.26,.125,0,.72,.405,rubber);face(m,.17,.053,-.015,.73,.41,lens);},
  fence(m) {for (const x of [-.49,0]) m.box(.012,1.06,.5,x,.47,0,alloy);for (const y of [.12,.51,.92]) m.box(1,.018,.16,0,y,0,alloy);
    for (let i=0;i<8;i++) {const x=-.5+i/8; m.beam([x,.12,0],[x+.125,.51,0],.003,.009,alloy);m.beam([x,.51,0],[x+.125,.12,0],.003,.009,alloy);}},
  hvac:m=>housing(m,false),hvacTwin:m=>housing(m,false,true),coolingCell:m=>housing(m,true),coolingSingle:m=>housing(m,true,false),
  duct(m) {m.box(1,.68,.84,0,.61,0,alloy);for (const x of [-.43,0,.43]) {m.box(.023,.73,.91,x,.61,0,curb);m.box(.063,.23,1,x,.115,0,rubber);}},
  walkway(m) {for (const x of [-.375,-.125,.125,.375]) m.box(.236,.98,1,x,.5,0,'#a29f93');},
  stack(m) {m.box(1,.08,1,0,.04,0,curb);m.post(0,.06,0,.8,.24,alloy,10);m.post(0,.87,0,.11,.4,curb,10,.25);m.disc(0,.985,0,.2,rubber,10);},
  curb(m) {m.box(1,1,1,0,.5,0,curb);m.box(1.05,.15,1.05,0,.08,0,rubber);},
  hoodStack(m) {m.box(1,.08,1,0,.04,0,curb);m.post(-.16,.06,0,.72,.23,alloy,10);m.box(.75,.3,.54,.02,.81,0,alloy);m.box(.37,.38,.56,.23,.68,0,curb);},
  dome(m) {m.box(1,.27,1,0,.135,0,curb);m.box(.96,.1,.96,0,.31,0,alloy);m.ball(0,.34,0,.47,lens,10,5,1.3);},
  flatLight(m) {m.box(1,.66,1,0,.33,0,curb);m.box(.91,.25,.91,0,.77,0,lens);m.box(.024,.05,.93,0,.91,0,alloy);},
  ridgeLight(m) {m.box(1,.23,1,0,.115,0,curb);m.plate([[-.48,.23],[0,1],[.48,.23]],.94,0,0,0,lens);m.box(.026,.05,1,0,.985,0,alloy);},
  planting(m) {m.box(1,.4,1,0,.2,0,'#635e4e');m.box(.985,.48,.985,0,.63,0,'#68804f');
    for (let k=0;k<7;k++) m.ball(Math.sin(k*41)*.39,.82,Math.cos(k*69)*.35,.082,k%2?'#7e8b55':'#597249',5,3,1.1);},
  terrace(m) {m.box(1,.16,1,0,.08,0,'#b9b0a1');for (const x of [-.36,.34]) {m.box(.17,.46,.25,x,.38,-.33,'#8e8272');m.ball(x,.69,-.33,.098,'#61724e',7,4,2.6);}
    m.post(0,.16,.15,.52,.018,alloy,6);m.post(0,.68,.15,.05,.105,'#897461',10);
    for (const x of [-.16,.16]) {m.box(.083,.09,.15,x,.49,.15,curb);m.box(.02,.38,.15,x*1.23,.62,.15,curb);m.box(.045,.3,.085,x,.31,.15,alloy);}},
  pool(m) {m.box(1,.8,1,0,.4,0,'#d0c7ae');m.box(.94,.05,.90,0,.81,0,'#3c9ca9');for (const z of [-.44,.44]) m.box(.94,.07,.013,0,.85,z,'#6dafa9');},
  helipad(m) {m.post(0,0,0,.5,.5,'#747979',36);m.torus(0,.58,0,.431,.009,'#e3c75c',{m:36,n:3});
    for (const x of [-.095,.095]) m.box(.045,.08,.32,x,.63,0,white);m.box(.17,.08,.045,0,.63,0,white);},
  gable:m=>house(m,'gable'),gothic:m=>house(m,'gothic'),tunnel:m=>house(m,'tunnel'),
  endDoor(m) {m.box(1,1,1,0,.5,0,curb);for (const x of [-.24,.24]) {
    face(m,.454,.946,x,.487,.521,rubber);
    face(m,.419,.397,x,.73,.54,'#58787a');face(m,.419,.415,x,.267,.54,'#476569');
    m.box(.019,.15,.14,x*.22,.486,.596,alloy);
  }},
  ridgeVent(m) {m.box(1,.55,1,0,.275,0,rubber);m.box(1.14,.19,1.03,0,.8,0,alloy,{rz:.24});},
};
for (const [r,c] of TABLES) for (const blue of [false,true]) builds[tableName(r,c,blue)]=m=>panel(m,r,c,blue);
// Low fittings seen from above or not at all: no shadow worth three maps.
const SMALL=/^(dome|flatLight|stack|hoodStack|duct|walkway|curb|endDoor|ridgeVent|helipad|inverter)$/;
export function createRooftopPrototypes({make}) {
  const out={};
  for (const [name,build] of Object.entries(builds)) {const m=new Model();build(m);const small=SMALL.test(name);out['roof.'+name]=make(m.build(),name.startsWith('table') || ['gable','gothic','tunnel'].includes(name)?850:small?280:400,!small);}
  return out;
}
