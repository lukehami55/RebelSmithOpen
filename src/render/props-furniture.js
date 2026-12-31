import * as THREE from 'three';
import {C,at,box,cyl,disc,inset,rod,section,tube,turned,slab,clipped,tint} from './props-shapes.js';
import {panel} from './props-signs.js';

export function hydrant() {
  const paint='#b53a2c',cap='#a33023';
  // Iron shoe, enamel barrel, dark flange joint and bonnet. The pentagonal
  // operating nuts have flat faces, unlike the round castings behind them.
  function nut(r,y,h) {
    const g=turned([[r,y],[r,y+h]],C.iron,5,0,'top');
    g.computeVertexNormals();
    return g;
  }
  const pieces=[turned([[.135,-.18],[.13,.058,'#593932'],[.107,.084,cap],[.107,.49],[.141,.505,'#6a2822'],[.141,.547],[.065,.65]],paint,8,0,'top'),
    nut(.033,.65,.059)];
  for(const [dx,dz,r,height] of [[1,0,.058,.39],[-1,0,.058,.39],[0,1,.083,.335]]) {
    const port=turned(dz?[[r*.84,.058],[r*1.08,.14,'#642720'],[r*1.08,.189]]:[[r*.82,.061],[r*1.08,.189]],cap,dz?7:6,0,'top');
    const head=nut(r*.43,.188,.032);
    for(const g of [port,head]) pieces.push(at(g.rotateX(Math.PI/2).rotateY(Math.atan2(dx,dz)),0,height,0));
  }
  return pieces;
}
// A single instanced two-top, with a rolled pedestal foot and two
// opposing slat chairs. Space under the table stays open at eye level.
function cafe() {
  const pieces=[turned([[.25,-.085],[.25,.035],[.047,.082],[.047,.704]],C.dark,8),
    turned([[.346,.701],[.366,.718],[.366,.753,'#c6a474'],[.349,.769]],'#816048',12,0,'top')];
  for (const k of [-1,1]) {
    const x=.681*k;
    pieces.push(box(.441,.048,.442,'#a27253',x,.451,0));
    for (const z of [-.18,.18]) {
      pieces.push(rod([x-k*.2,-.068,z],[x-k*.15,.44,z],.019,C.dark,4),
        rod([x+k*.132,-.068,z],[x+k*.257,.86,z],.019,C.dark,4));
    }
    for (const y of [.683,.798]) pieces.push(box(.041,.083,.443,'#986848',x+k*(.14+.135*y),y,0));
  }
  return pieces;
}
function bench() {
  const pieces=[];
  for(const x of [-.63,.63]) {
    pieces.push(section(.115,.19,.53,C.dark,x,-.062,-.045,'rlufb'),rod([x,.03,.13],[x,.44,.095],.034,C.dark,5),
      rod([x,.03,-.24],[x,.90,-.345],.034,C.dark,5),section(.07,.055,.46,C.dark,x,.415,-.055,'rldfb'),
      tube([[x,.42,.13],[x,.64,.13],[x,.65,-.15],[x,.63,-.31]],.023,C.dark,4,4));
  }
  for(const [i,z] of [-.20,-.074,.052,.178].entries()) pieces.push(box(1.65,.04,.114,['#89634a','#936849','#9e7554','#936f4d'][i],0,.46,z));
  for(const [i,y] of [.625,.76,.895].entries()) pieces.push(at(box(1.65,.111,.04,['#805a3c','#936949','#9e7856'][i]),0,y,-.278-(y-.62)*.16,-.16));
  return pieces;
}
function bin() {
  // Recessed dark liner inside a rolled rim, with open-backed vertical slats.
  const pieces=[turned([[.244,-.14],[.258,.10],[.255,.857,'#212a2b'],[.285,.879],[.282,.94],[.175,.975,'#586565'],[.145,.85,'#151a1a']],C.dark,12,0,'top')];
  for(let k=0;k<12;k++) {
    const a=k*Math.PI/6;
    pieces.push(section(.068,.777,.023,'#465556',Math.sin(a)*.257,.478,Math.cos(a)*.257,'rlf',a));
  }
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
/**
 * The brick pier a builder puts up at every drive of a brick suburb: running bond over a mortar core, a rowlock course and a stone cap, the
 * box let into it with its door to the street, a number stone below.
 */
function brickBox(tones,cap,joint) {
  const W=.53,H=.071,N=17,pieces=[section(W-.016,N*H+.2,W-.016,joint,0,N*H/2-.1,0,'rlfb')];
  let n=0;
  const tone=()=>tones[(n=(n*7+3)%101)%tones.length];
  for (let k=0;k<N;k++) for (const side of [0,1,2,3]) {
    // Whole bricks and the half ones that turn the corner, course by course; beside the door of the box, on the street side, half ones only.
    const door=side===0 && k>11 && k<15,cuts=door?[[-.198,.115],[.198,.115]]:(k+side)&1?[[-.198,.115],[0,.24],[.198,.115]]:[[-.131,.24],[.131,.24]];
    for (const [c,w] of cuts) {
      const y=(k+.5)*H,o=W/2;
      pieces.push(inset(w,H-.012,tone(),[c,o,-c,-o][side],y,[o,-c,-o,c][side],side*Math.PI/2));
    }
  }
  pieces.push(section(W+.05,.075,W+.05,tones[0],0,N*H+.037,0,'rlfbd'),section(W+.1,.06,W+.1,cap,0,N*H+.105,0,'rlufbd'),
    section(.25,.235,.03,C.dark,0,13.5*H,W/2-.002,'rludf'),inset(.215,.2,'#5b6467',0,13.5*H,W/2+.016),section(.05,.02,.02,C.edge,0,14.55*H,W/2+.02,'rludf'),
    section(.3,.13,.02,cap,0,9.5*H,W/2,'rludf'));
  return pieces;
}
/** The post a developer sets the length of a street: cast metal with a scroll under the box, or a white sleeve with a ball on top. */
function postBox(white) {
  const POST=white?'#e4e4de':'#23272a',BOX=white?'#e2e2dc':'#1d2123',outline=[[-.105,0],[.105,0],[.105,.13],[.09,.18],[.055,.21],[0,.222],[-.055,.21],[-.09,.18],[-.105,.13]];
  const w=white?.1:.075,pieces=[section(w,1.42,w,POST,0,.53,-.2,'rlufb'),section(w+.05,.13,w+.05,POST,0,.1,-.2,'rlufb'),section(w*.8,w*.8,.52,POST,0,.985,.03,'rludf'),
    slab(outline,.47,BOX,0,1.02,.06),slab(outline.map(([x,y])=>[x*.93,y*.95]),.012,white?'#cfd0cb':'#2f3538',0,1.025,.3),box(.06,.018,.024,C.edge,0,1.19,.312),
    box(.012,.08,.018,'#ad4033',.112,1.14,.13)];
  if (white) pieces.push(turned([[.03,1.24],[.055,1.27],[.05,1.31],[.012,1.335]],POST,8),rod([0,.78,-.19],[0,.96,.1],.03,POST,4));
  else pieces.push(turned([[.028,1.24],[.05,1.265],[.028,1.29],[.008,1.36]],POST,6),tube([[0,.62,-.17],[0,.68,-.03],[0,.79,.02],[0,.84,-.05],[0,.79,-.09],[0,.75,-.05]],.013,POST,9,4),tube([[0,.8,.0],[0,.88,.11],[0,.95,.17]],.013,POST,4,4));
  return pieces;
}
function shelter() {
  const pieces=[];
  for(const x of [-1.6,1.6]) for(const z of [-.60,.60])
    pieces.push(section(.16,.59,.16,C.steel,x,-.255,z,'rlufb'),section(.066,2.41,.066,C.dark,x,1.226,z));
  // Gaskets and two ceramic safety bands remain visible edge-on to the panes.
  for(const x of [-1.59,1.59]) {
    pieces.push(section(.021,.026,1.14,C.dark,x,2.21,0,'rlud'),section(.021,.035,1.14,C.dark,x,.31,0,'rlud'),
      section(.016,.045,1.14,'#cdd8d3',x,1.36,0,'rl'),section(.012,.017,1.14,C.glass,x,1.43,0,'rl'));
  }
  for(const y of [.31,1.36,1.43,2.21]) {
    const band=y===1.36 || y===1.43;
    pieces.push(section(3.14,y===1.36?.047:.027,.017,band?'#cdd8d3':C.dark,0,y,-.6,band?'fb':'udfb'));
  }
  pieces.push(box(.05,2.13,.05,C.dark,.51,1.25,-.60),box(.71,1.06,.09,C.steel,1.04,1.47,-.575),
    panel(.637,.97,20,1.04,1.47,-.527),
    box(.68,.081,.11,'#1e656e',1.04,2.039,-.575),
    inset(.50,.023,'#e9e9d7',1.04,2.039,-.518));
  for(const x of [-1.02,.26]) pieces.push(box(.09,.71,.11,C.dark,x,.16,-.30),box(.1,.045,.44,C.dark,x,.44,-.30));
  for(const [i,z] of [-.44,-.295,-.15].entries()) pieces.push(box(2.12,.045,.125,['#866246','#a5815c','#977653'][i],-.37,.49,z));
  pieces.push(box(2.12,.13,.04,'#9e8264',-.37,.79,-.50),...[-1.02,.26].map(x=>box(.048,.36,.05,C.dark,x,.63,-.512)));
  const roof=[[-.80,0],[.80,0],[.80,.073],[.46,.153],[0,.184],[-.46,.153],[-.80,.073]];
  pieces.push(at(slab(roof,3.5,'#586666'),0,2.40,0,0,Math.PI/2),
    box(3.55,.067,.074,C.dark,0,2.426,.8),box(3.55,.067,.074,C.dark,0,2.426,-.8),
    box(3.49,.096,.016,'#296d75',0,2.46,.842),box(1.65,.04,.15,C.dark,0,2.384,.18),
    inset(1.56,.098,C.lens,0,0,0,0,5).rotateX(Math.PI/2).translate(0,2.362,.18));
  return pieces;
}
function cluster() {
  const p=[box(.44,.32,.46,C.concrete,0,-.10,0),box(.16,.78,.21,C.steel,0,.43,0),
    box(1.13,.87,.43,'#9d9d8b',0,1.17,0),box(1.19,.056,.48,'#777e71',0,1.631,0)];
  for(const x of [-.361,0,.361]) for(const y of [.90,1.17,1.44]) p.push(
    section(.349,.253,.014,'#b9b9a7',x,y,.219,'rludf'),disc(.014,C.dark,x+.12,y,.229,5),
    inset(.097,.028,'#ecebdd',x-.091,y+.069,.228));
  return p;
}
function vending() {
  return [box(.42,.30,.36,C.iron,0,-.1,0),box(.355,.52,.32,'#a94f32',0,.31,0),
    box(.48,.54,.37,'#b15434',0,.82,0),at(box(.52,.048,.43,'#933d27'),0,1.106,0,-.07),
    box(.381,.386,.034,'#514c43',0,.847,.185),box(.313,.324,.013,'#d9d3b9',0,.847,.209),
    box(.26,.046,.008,C.iron,0,.951,.219),...[-.075,.065].map(x=>box(.113,.127,.009,'#8c9085',x,.831,.219)),
    box(.247,.027,.037,C.edge,0,.607,.202)];
}
/** A folding board on the walk: two chalked faces in a wooden frame, leaning on each other. */
function board() {
  return [-1,1].flatMap(k=>{
    const lean=(g,y,z)=>at(g,0,y,z*k,-.2*k);
    return [lean(box(.62,1.02,.028,'#8a6a48'),.5,.13),lean(box(.52,.8,.012,'#23282a'),.55,.137),lean(box(.36,.035,.006,'#d9d6c9'),.84,.09),
      ...[.74,.66,.58,.5].map((y,i)=>lean(box([.34,.27,.4,.3][i],.016,.006,['#d9d6c9','#d9c56b','#d9d6c9','#c9d6d9'][i]),y,.107+(.74-y)*.2))];
  });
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
function cabinet(w,h,d,color,service=false) {
  const p=[box(w+.14,.34,d+.15,C.concrete,0,-.09,0),section(w,h,d,color,0,h/2+.065,0),box(w+.036,.042,d+.044,color,0,h+.082,0)];
  // The signal controller's disconnect and meter fit inside the same
  // reserved 1.2 x .9 m setback, on the back corner away from the doors.
  if (service) p.push(section(.082,1.37,.082,C.steel,.49,.55,-.15),
    box(.18,.30,.15,C.galv,.49,1.32,-.15),disc(.063,C.dark,.49,1.37,-.073,7),
    inset(.132,.04,C.yellow,.49,1.22,-.072));
  for(const s of [-1,1]) p.push(box(w*.474,h*.90,.018,color,s*w*.243,h*.54,d/2+.01),box(.022,h*.105,.024,C.iron,s*w*.054,h*.54,d/2+.025));
  for(let i=0;i<4;i++) p.push(inset(w*.27,.016,C.iron,-w*.24,h*.32+i*.037,d/2+.022),
    inset(w*.27,.008,C.edge,-w*.24,h*.32+i*.037+.012,d/2+.022));
  p.push(inset(.115,.082,'#dac285',w*.29,h*.81,d/2+.023),
    inset(.088,.015,C.iron,w*.29,h*.82,d/2+.025),inset(.055,.008,C.iron,w*.29,h*.799,d/2+.025));
  return p;
}
function planter() {
  const p=[turned([[.45,-.22],[.45,.06,'#776c5b'],[.54,.51],[.56,.54,'#817461'],[.56,.60],[.485,.60,'#beb19a'],[.484,.526,'#534d40']],'#a79c89',10,0,'top')];
  // A low rosette keeps the centre free for a mapped tree. Back-to-back
  // folded leaves spend their triangles on the profile instead of thickness.
  const leaf=new THREE.BufferGeometry();
  leaf.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.076,.62,.07,0,1,.21,.076,.62,.07,0,.60,.11],3));
  leaf.setIndex([0,3,4,4,3,2,0,4,1,1,4,2,0,4,3,4,2,3,0,1,4,1,2,4]);
  const blades=['#536949','#76884d','#657a43'].map(c=>tint(leaf,c));
  for(const g of blades) g.computeVertexNormals();
  for(let i=0;i<12;i++) {
    const a=i*2.4,h=.23+(i%4)*.052,r=.16+(i%3)*.054,g=blades[i%3].clone();
    g.scale(1,h,1);
    p.push(at(g,Math.sin(a)*r,.521,Math.cos(a)*r,0,a));
  }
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
    cafe:make(cafe(),85),
    bikerack:make([tube([[-.35,-.14,0],[-.35,.53,0],[-.31,.74,0],[-.18,.81,0],[.18,.81,0],[.31,.74,0],[.35,.53,0],[.35,-.14,0]],.035,C.steel,12,6),
      ...[-.35,.35].map(x=>cyl(.092,.083,.17,C.galv,x,-.143,0,8))],90),
    'mailbox.brick':make(brickBox(['#8a4a38','#7c4233','#965342','#6f3b30','#8f5a47'],'#b9b2a4','#a39a8c'),110),'mailbox.tan':make(brickBox(['#9c8169','#92775f','#a48a72','#8a705b','#99796a'],'#b9b2a4','#c3bbad'),110),
    'mailbox.iron':make(postBox(false),110),'mailbox.white':make(postBox(true),110),
    'mailbox.cluster':make(cluster(),120),newspaper:make(vending(),95),'bin.cart':make(cart(),105),'board.menu':make(board(),90),
    'parking.meter':make(meter(),115),planter:make(planter(),120),'tree.grate':make(grate(),80,false),
    'utility.cabinet':make(cabinet(.73,1.23,.46,'#a7ada7',true),140),'utility.transformer':make([...cabinet(1.32,.97,1.04,'#647563'),
      ...[-.31,-.19,-.07,.05,.17].map(z=>box(.068,.48,.043,'#586b57',.684,.41,z)),box(.11,.115,.051,C.iron,.046,.62,.554)],160),
    // Code 12: flush with the road, cleared of snow with it (props.js).
    'utility.cover':make([cyl(.325,.325,.11,C.iron,0,-.107,0,16,12),cyl(.295,.293,.004,'#686960',0,.002,0,16,12),
      ...[-.15,-.075,0,.075,.15].map(x=>box(.016,.002,.45-Math.abs(x)*.72,C.iron,x,.007,0,0,12))],80,false)};
}
