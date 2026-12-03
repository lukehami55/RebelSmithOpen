import * as THREE from 'three';
import {C,at,box,cyl,disc,rod,tube,turned,slab,clipped,tint} from './props-shapes.js';
import {panel} from './props-signs.js';

function hydrant() {
  const paint='#ad362b',cap='#9d392d';
  const pieces=[turned([[.147,-.18],[.147,.054],[.113,.074],[.106,.483],[.143,.505],[.143,.538],[.109,.563],[.085,.637],[.044,.661]],paint,6,0,'top'),
    turned([[.034,.662],[.034,.709]],C.iron,5,0,'top')];
  for(const [dx,dz,r,height] of [[1,0,.058,.39],[-1,0,.058,.39],[0,1,.083,.335]]) {
    const port=turned([[r*.84,.073],[r*1.08,.159],[r*1.08,.189]],cap,5,0,'top');
    const nut=turned([[r*.43,.188],[r*.43,.22]],C.iron,5,0,'top');
    for(const g of [port,nut]) pieces.push(at(g.rotateX(Math.PI/2).rotateY(Math.atan2(dx,dz)),0,height,0));
  }
  return pieces;
}
function bench() {
  const pieces=[];
  for(const x of [-.63,.63]) {
    pieces.push(box(.115,.19,.53,C.dark,x,-.062,-.045),rod([x,.03,.13],[x,.44,.095],.034,C.dark,5),
      rod([x,.035,-.24],[x,.90,-.345],.034,C.dark,5),box(.07,.055,.46,C.dark,x,.415,-.055),
      tube([[x,.39,.13],[x,.64,.13],[x,.65,-.15],[x,.63,-.30]],.023,C.dark,4,4));
  }
  for(const [i,z] of [-.20,-.074,.052,.178].entries()) pieces.push(box(1.65,.04,.114,i%2?'#855e40':'#98714e',0,.46,z));
  for(const [i,y] of [.625,.76,.895].entries()) pieces.push(at(box(1.65,.111,.04,i===1?'#936949':'#866145'),0,y,-.278-(y-.62)*.16,-.16));
  return pieces;
}
function bin() {
  const pieces=[turned([[.244,-.14],[.258,.07],[.231,.10],[.261,.86],[.285,.879],[.282,.94],[.175,.975],[.16,.95],[.145,.85]],C.dark,8,0,'top'),
    disc(.15,'#171d1d',0,0,0,8).rotateX(-Math.PI/2).translate(0,.887,0)];
  for(let k=0;k<8;k++){const a=k*Math.PI/4;pieces.push(box(.023,.68,.029,'#596361',Math.sin(a)*.253,.48,Math.cos(a)*.253,a));}
  return pieces;
}
// A common mailbox topology changes its crown, door and bracket for the three published slots.
function mailbox() {
  const outline=[[-.113,0],[.113,0],[.113,.139],[.099,.184],[.063,.217],[0,.232],[-.063,.217],[-.099,.184],[-.113,.139]];
  const body=slab(outline,.48,'#414b4f',0,1.025,.052);
  const door=slab(outline.map(([x,y])=>[x*.94,y*.961]),.012,'#525d60',0,1.029,.299);
  function materialSlot(g,tag){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,tag);return g;}
  const ribs=[];
  for(const z of [-.065,.165]) {
    const crown=outline.slice(2),band=new THREE.PlaneGeometry(1,1,crown.length-1,1),p=band.attributes.position;
    for(let i=0;i<p.count;i++) {
      const [x,y]=crown[i%crown.length];
      p.setXYZ(i,x*1.041,1.032+y,z+(i<crown.length?.009:-.009));
    }
    band.computeVertexNormals();ribs.push(materialSlot(tint(band,'#969f9e'),-9));
  }
  return [...ribs,materialSlot(box(.092,1.25,.092,C.wood,0,.403,-.069),-6),
    materialSlot(box(.115,.065,.49,C.wood,0,.997,.052),-6),
    materialSlot(rod([0,.79,-.07],[0,.984,.176],.034,C.wood,4),-6),
    materialSlot(box(.198,.025,.017,C.black,0,1.241,.342),-8),
    materialSlot(disc(.014,C.edge,.087,1.179,.342,6),-8),materialSlot(body,-7),materialSlot(door,-7),materialSlot(box(.069,.018,.024,C.edge,0,1.188,.312),-7),
    materialSlot(box(.012,.08,.018,'#ad4033',.119,1.151,.133),-10),
    materialSlot(box(.014,.034,.068,'#bf4132',.120,1.18,.155),-10)];
}
function shelter() {
  const pieces=[];
  for(const x of [-1.6,1.6]) for(const z of [-.60,.60])
    pieces.push(box(.16,.59,.16,C.steel,x,-.255,z),box(.066,2.41,.066,C.dark,x,1.226,z));
  // Gaskets and two ceramic safety bands remain visible edge-on to the panes.
  for(const x of [-1.59,1.59]) {
    pieces.push(box(.021,.026,1.12,C.glass,x,2.21,0),box(.021,.035,1.12,C.glass,x,.31,0),
      box(.016,.045,1.12,'#a2bdba',x,1.36,0),box(.012,.017,1.12,C.glass,x,1.43,0));
  }
  for(const y of [.31,1.36,1.43,2.21]) pieces.push(box(3.13,y===1.36?.047:.027,.017,C.glass,0,y,-.6));
  pieces.push(box(.05,2.13,.05,C.dark,.51,1.25,-.60),box(.71,1.06,.09,C.steel,1.04,1.47,-.575),
    panel(.637,.97,20,1.04,1.47,-.527));
  for(const x of [-1.02,.26]) pieces.push(box(.09,.71,.11,C.dark,x,.16,-.30),box(.1,.045,.44,C.dark,x,.44,-.30));
  for(const z of [-.44,-.295,-.15]) pieces.push(box(2.12,.045,.125,'#a58a69',-.37,.49,z));
  pieces.push(box(2.12,.13,.04,'#9e8264',-.37,.79,-.50),...[-1.02,.26].map(x=>box(.048,.36,.05,C.dark,x,.63,-.512)));
  const roof=[[-.80,0],[.80,0],[.80,.073],[.46,.153],[0,.184],[-.46,.153],[-.80,.073]];
  pieces.push(at(slab(roof,3.5,'#586666'),0,2.40,0,0,Math.PI/2),
    box(3.55,.067,.074,C.dark,0,2.426,.8),box(3.55,.067,.074,C.dark,0,2.426,-.8));
  return pieces;
}
function cluster() {
  const p=[box(.44,.32,.46,C.concrete,0,-.10,0),box(.16,.78,.21,C.steel,0,.43,0),
    box(1.13,.87,.43,'#9d9d8b',0,1.17,0),box(1.19,.056,.48,'#777e71',0,1.631,0)];
  for(const x of [-.361,0,.361]) for(const y of [.90,1.17,1.44]) p.push(box(.349,.253,.014,'#b9b9a7',x,y,.219),disc(.014,C.dark,x+.12,y,.229,5));
  return p;
}
function vending() {
  return [box(.42,.30,.36,C.iron,0,-.1,0),box(.355,.52,.32,'#a94f32',0,.31,0),
    box(.48,.54,.37,'#b15434',0,.82,0),at(box(.52,.048,.43,'#933d27'),0,1.106,0,-.07),
    box(.381,.386,.034,'#514c43',0,.847,.185),box(.313,.324,.013,'#d9d3b9',0,.847,.209),
    box(.26,.046,.008,C.iron,0,.951,.219),...[-.075,.065].map(x=>box(.113,.127,.009,'#8c9085',x,.831,.219)),
    box(.247,.027,.037,C.edge,0,.607,.202)];
}
function cart() {
  const body=slab([[-.19,.12],[.19,.12],[.24,.81],[-.24,.81]],.47,'#3d584c');
  return [body,at(box(.51,.065,.53,'#374b42'),0,.83,0,-.05),box(.32,.035,.07,C.black,0,.811,-.27),
    ...[-.195,.195].map(x=>rod([x-.037,.115,-.165],[x+.037,.115,-.165],.115,C.rubber,9,.115,false)),
    ...[-.13,0,.13].map(x=>box(.015,.45,.018,'#50695a',x,.48,.239)),box(.34,.33,.085,'#384e43',0,-.020,.17)];
}
function meter() {
  return [cyl(.10,.09,.25,C.concrete,0,-.22,0,8),cyl(.052,.042,1.16,C.galv,0,.027,0,8),
    slab(clipped(.235,.38,.058),.166,C.dark,0,1.31,0),slab(clipped(.222,.16,.049),.177,C.steel,0,1.445,0),
    box(.143,.064,.012,'#9baea0',0,1.447,.093),box(.078,.012,.01,C.black,0,1.333,.086),
    disc(.036,C.steel,.039,1.242,.087,8),box(.035,.012,.009,C.dark,.039,1.242,.09)];
}
function cabinet(w,h,d,color) {
  const p=[box(w+.14,.34,d+.15,C.concrete,0,-.09,0),box(w,h,d,color,0,h/2+.065,0),box(w+.036,.042,d+.044,color,0,h+.082,0)];
  for(const s of [-1,1]) p.push(box(w*.474,h*.90,.018,color,s*w*.243,h*.54,d/2+.01),box(.022,h*.105,.024,C.iron,s*w*.054,h*.54,d/2+.025));
  for(let i=0;i<4;i++) p.push(box(w*.27,.015,.023,C.iron,-w*.24,h*.32+i*.037,d/2+.025));
  return p;
}
function planter() {
  const p=[turned([[.45,-.22],[.45,.06],[.54,.51],[.56,.54],[.56,.60],[.485,.60],[.484,.526]],'#a79c89',8),
    cyl(.48,.48,.012,'#534d40',0,.522,0,8)];
  // A few blades mark the soil line, leaving room for a separate planting instance.
  for(let i=0;i<7;i++){const a=i*2.40;p.push(at(slab([[-.027,0],[.029,0],[.047,.15],[0,.25]],.008,'#687551'),Math.sin(a)*.20,.53,Math.cos(a)*.20,.43,a));}
  return p;
}
function grate() {
  const p=[];
  for(const s of [-1,1]) p.push(box(1.28,.16,.095,C.iron,0,-.069,s*.59),box(.095,.16,1.09,C.iron,s*.59,-.069,0));
  for(const x of [-.46,-.32,-.18,0,.18,.32,.46]) {
    if(Math.abs(x)>.25) p.push(box(.075,.052,1.09,C.iron,x,-.014,0));
    else for(const z of [-.388,.388]) p.push(box(.075,.052,.31,C.iron,x,-.014,z));
  }
  return p;
}
export function furnitureKinds(make) {
  const frame=make(shelter(),220);
  const panes=[tint(new THREE.PlaneGeometry(3.13,1.90),C.glass).translate(0,1.26,-.60)];
  for(const x of [-1.59,1.59]) panes.push(at(tint(new THREE.PlaneGeometry(1.13,1.90),C.glass),x,1.26,0,0,Math.PI/2));
  const glazing=make(panes,220,false,{},true);
  return {hydrant:make(hydrant(),130),bench:make(bench(),140),bin:make(bin(),110),mailbox:make(mailbox(),110),shelter:{...frame,parts:[frame,glazing]},
    bikerack:make([tube([[-.35,-.14,0],[-.35,.53,0],[-.31,.74,0],[-.18,.81,0],[.18,.81,0],[.31,.74,0],[.35,.53,0],[.35,-.14,0]],.035,C.steel,12,6),
      ...[-.35,.35].map(x=>cyl(.092,.083,.17,C.galv,x,-.143,0,8))],90),
    'mailbox.cluster':make(cluster(),120),newspaper:make(vending(),95),'bin.cart':make(cart(),105),
    'parking.meter':make(meter(),115),planter:make(planter(),120),'tree.grate':make(grate(),80,false),
    'utility.cabinet':make(cabinet(.73,1.23,.46,'#a7ada7'),140),'utility.transformer':make([...cabinet(1.32,.97,1.04,'#647563'),
      ...[-.31,-.19,-.07,.05,.17].map(z=>box(.068,.48,.043,'#586b57',.684,.41,z)),box(.11,.115,.051,C.iron,.046,.62,.554)],160),
    'utility.cover':make([cyl(.325,.325,.11,C.iron,0,-.105,0,16),cyl(.295,.291,.009,'#686960',0,.005,0,16),
      ...[-.15,-.075,0,.075,.15].map(x=>box(.016,.004,.45-Math.abs(x)*.72,C.iron,x,.016,0))],80,false)};
}
