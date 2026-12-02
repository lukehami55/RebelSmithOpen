// Playground prototypes. Deck modules are 1.2 m between post centres; pieces that hang on a
// deck edge are built for a 1.2 m deck, start at z=0 (that edge) and run out along +z.
import {Model,METAL,PLASTIC,WOOD,CLOTH,DARK,MATTE} from './model.js';

const POST={s:1,m:METAL},DECK={s:2,m:MATTE},SLIDE={s:3,m:PLASTIC},ROOF={s:4,m:PLASTIC},PANEL={s:5,m:PLASTIC},ACCENT={s:6,m:PLASTIC};
const STEEL={c:'#a9afb3',m:METAL},CHAIN={c:'#8d9397',m:METAL},BLACK={c:'#1b1c1e',m:CLOTH},ROPE={c:'#26425f',m:CLOTH},SAND={c:'#c9b58f',m:MATTE},TIMBER={c:'#8a6b48',m:WOOD};
const H=1.2,HALF=.6;

const round=(w,h,r,n=3)=>{
  const out=[];
  for (const [cx,cy,a] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,1],[-w/2+r,-h/2+r,2],[w/2-r,-h/2+r,3]])
    for (let k=0;k<=n;k++) {const t=(a+k/n)*Math.PI/2;out.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}
  return out;
};
const ringOf=(cx,cy,r,n=10)=>Array.from({length:n},(_,i)=>[cx+Math.cos(i/n*Math.PI*2)*r,cy+Math.sin(i/n*Math.PI*2)*r]);

const pieces={
  // Four posts one metre tall: scaled in y to deck height + 1.1, or to the eave of a roof.
  posts(m) {
    for (const x of [-HALF,HALF]) for (const z of [-HALF,HALF]) {m.post(x,0,z,1,.06,POST,8);m.add(m.place(dome(.062),x,1,z),POST);}
  },
  deck(m) {
    m.box(1.2,.05,1.2,0,-.025,0,DECK);
    for (const s of [-1,1]) {m.box(1.2,.11,.045,0,-.055,s*.6,DECK);m.box(.045,.11,1.2,s*.6,-.055,0,DECK);}
    // Vent slots read as perforated steel from a child's height.
    for (let k=-4;k<=4;k++) m.box(1.0,.004,.028,0,.002,k*.115,{c:'#2b2e31',m:DARK});
  },
  rail(m) {
    m.bar([-.54,.95,0],[.54,.95,0],.022,POST,6);
    m.bar([-.54,.12,0],[.54,.12,0],.022,POST,6);
    for (let k=-4;k<=4;k++) m.bar([k*.118,.12,0],[k*.118,.95,0],.011,POST,5);
  },
  panel(m) {
    m.plate(round(1.06,.84,.09),.022,0,.52,0,PANEL,{holes:[ringOf(.22,.1,.17,12),[[-.4,-.12],[-.12,-.12],[-.12,.16],[-.4,.16]]]});
    m.plate(round(.3,.2,.06,2),.03,.22,.24,0,ACCENT);
    for (const s of [-1,1]) {m.bar([s*.56,.2,0],[s*.5,.2,0],.02,STEEL,5);m.bar([s*.56,.84,0],[s*.5,.84,0],.02,STEEL,5);}
  },
  // Entry hoop either side of an opening.
  arch(m) {
    const p=[];
    for (let k=0;k<=8;k++) {const t=k/8*Math.PI;p.push([Math.cos(t)*.42,.85+Math.sin(t)*.36,0]);}
    m.tube([[.42,.02,0],...p,[-.42,.02,0]],.022,ACCENT,{n:6,steps:18});
    for (const s of [-1,1]) {m.bar([s*.44,.6,0],[s*.56,.6,0],.016,ACCENT,5);m.bar([s*.44,.15,0],[s*.56,.15,0],.016,ACCENT,5);}
  },
  roofPeak(m) {
    const top=[0,.62,0],e=.84,c=[[-e,0,-e],[e,0,-e],[e,0,e],[-e,0,e]];
    for (let k=0;k<4;k++) {
      const a=c[k],b=c[(k+1)%4],rows=[];
      for (let i=0;i<=3;i++) {
        const t=i/3,y=.62*Math.pow(t,.82),row=[];
        for (let j=0;j<=2;j++) {const s=j/2;row.push([(a[0]+(b[0]-a[0])*s)*(1-t),y,(a[2]+(b[2]-a[2])*s)*(1-t)]);}
        rows.push(row);
      }
      m.sheet(rows,.025,ROOF);
    }
    m.ball(...top,.07,ACCENT,8,6);
    for (const s of [-1,1]) {m.bar([-.6,-.02,s*.6],[.6,-.02,s*.6],.025,POST,6);m.bar([s*.6,-.02,-.6],[s*.6,-.02,.6],.025,POST,6);}
  },
  roofBarrel(m) {
    const rows=[];
    for (let i=0;i<=9;i++) {const t=Math.PI*(i/9);rows.push([[-.82,0,0],[0,0,0],[.82,0,0]].map(([x])=>[x,Math.sin(t)*.5,Math.cos(t)*.78]));}
    m.sheet(rows,.025,ROOF);
    for (const s of [-1,1]) m.plate([[-.72,0],...Array.from({length:9},(_,i)=>{const t=Math.PI*(1-(i+1)/10);return [Math.cos(t)*.72,Math.sin(t)*.46];}),[.72,0]],.02,s*.74,0,0,PANEL,{ry:Math.PI/2});
    for (const s of [-1,1]) m.bar([-.6,-.02,s*.6],[.6,-.02,s*.6],.025,POST,6);
  },
  slideStraight(m) {slide(m,0);},
  slideDouble(m) {slide(m,-.29);slide(m,.29);},
  slideSpiral(m) {
    const rows=[],R=.72,turns=1.18;
    for (let i=0;i<=24;i++) {
      const t=i/24,a=-Math.PI/2+t*turns*Math.PI*2,y=H-.02-(H-.36)*Math.min(1,t*1.04),row=[];
      for (const [r,h] of [[R+.34,.24],[R+.31,.06],[R+.12,0],[R-.12,0],[R-.31,.06],[R-.34,.2]]) row.push([r*Math.cos(a),y+h,.95+r*Math.sin(a)*.98]);
      rows.push(i===0?row.map(p=>[p[0],p[1],p[2]]):row);
    }
    m.sheet(rows,.02,SLIDE);
    m.post(0,0,.95,H+.95,.055,POST,9);
    for (const t of [.25,.55,.85]) {const a=-Math.PI/2+t*turns*Math.PI*2,y=H-.08-(H-.36)*t;m.bar([0,y,.95],[Math.cos(a)*R,y,.95+Math.sin(a)*R],.02,STEEL,5);}
    const a=-Math.PI/2+turns*Math.PI*2;
    m.post(Math.cos(a)*(R+.1),0,.95+Math.sin(a)*(R+.1),.33,.04,POST,7);
  },
  slideTube(m) {
    const ring=(x,y,z,tilt,r=.38)=>Array.from({length:11},(_,k)=>{const a=-k/10*Math.PI*2;return [x+Math.cos(a)*r,y+Math.sin(a)*r*Math.cos(tilt),z+Math.sin(a)*r*Math.sin(tilt)];});
    const path=[[0,H+.36,0,0],[0,H+.34,.28,.15],[0,H+.18,.6,.5],[0,.95,1.15,.62],[0,.62,1.75,.5],[0,.5,2.2,.12],[0,.5,2.5,0]];
    m.sheet(path.map(([x,y,z,t])=>ring(x,y,z,t)),.02,SLIDE);
    for (const i of [2,4]) {const [,y,z]=path[i];m.add(m.place(torus(.39,.03),0,y,z,-.5),ACCENT);}
    m.post(.0,0,1.5,.36,.045,POST,7);
  },
  stairs(m) {
    for (let k=0;k<5;k++) m.box(.92,.045,.27,0,H-.2-k*.2,.15+k*.26,DECK);
    for (const s of [-1,1]) {
      m.beam([s*.47,H-.12,.02],[s*.47,.12,1.38],.03,.16,POST);
      m.tube([[s*.47,H+.82,0],[s*.47,H+.72,.12],[s*.47,.98,1.26],[s*.47,.7,1.42],[s*.47,0,1.44]],.022,ACCENT,{n:6,steps:14});
      m.bar([s*.47,H*.55,.66],[s*.47,H*.55+.82,.66],.016,POST,5);
    }
  },
  climbWall(m) {
    m.plate([[-.5,0],[.5,0],[.5,1],[.38,1.28],[-.38,1.28],[-.5,1]],.05,0,0,0,PANEL);
    lean(m,-.33,.42);
    const spots=[[-.32,.2],[.06,.14],[.34,.3],[-.16,.42],[.2,.52],[-.36,.62],[.02,.72],[.36,.8],[-.2,.92],[.16,1.04]];
    spots.forEach(([x,y],i)=>{
      const z=.42-y*.343+.06;
      m.add(m.place(blob(.06),x,y*.944,z),i%3===0?ACCENT:i%3===1?ROOF:SLIDE);
    });
  },
  climbNet(m) {
    for (const s of [-1,1]) m.tube([[s*.48,0,1.0],[s*.48,.6,.6],[s*.48,H+.02,.06],[s*.48,H+.6,.0]],.03,POST,{n:7,steps:12});
    const at=(x,t)=>[x,t*H,1-.93*t];
    for (let k=1;k<=6;k++) m.bar(at(-.48,k/6.5),at(.48,k/6.5),.013,ROPE,5);
    for (let k=-2;k<=2;k++) m.bar(at(k*.16,.0),at(k*.16,1),.013,ROPE,5);
  },
  climbArch(m) {
    const side=s=>[[s*.36,0,1.25],[s*.36,.7,1.12],[s*.36,1.12,.72],[s*.36,H+.12,.3],[s*.36,H+.02,.02]];
    for (const s of [-1,1]) m.tube(side(s),.026,ACCENT,{n:7,steps:16});
    for (const [y,z] of [[.22,1.22],[.46,1.17],[.7,1.1],[.92,.97],[1.1,.76],[1.22,.5],[1.28,.26]]) m.bar([-.36,y,z],[.36,y,z],.02,ACCENT,6);
  },
  firePole(m) {
    m.bar([0,0,.55],[0,H+1.05,.55],.025,STEEL,8,true);
    m.tube([[0,H+1.05,.55],[0,H+1.0,.2],[0,H+.95,0]],.025,STEEL,{n:7,steps:8});
  },
  // Deck to deck, 1.2 m clear span between post lines.
  bridge(m) {
    for (let k=0;k<9;k++) {const z=-.54+k*.135,d=-.1*(1-(z/.6)**2);m.box(.86,.04,.115,0,d-.02,z,DECK);}
    for (const s of [-1,1]) {
      const y=z=>.92-.1*(1-(z/.6)**2);
      m.tube([[s*.48,y(-.6),-.6],[s*.48,y(0),0],[s*.48,y(.6),.6]],.022,POST,{n:6,steps:8});
      m.tube([[s*.45,-.02,-.6],[s*.45,-.13,0],[s*.45,-.02,.6]],.018,POST,{n:6,steps:8});
      for (let k=-4;k<=4;k++) {const z=k*.13;m.bar([s*.46,-.1*(1-(z/.6)**2),z],[s*.48,y(z),z],.01,POST,4);}
    }
  },
  monkeyBars(m) {
    for (const z of [-1.5,1.5]) for (const s of [-1,1]) {m.post(s*.46,0,z,2.2,.05,POST,9);m.bar([s*.46,.35,z],[-s*.46,.35,z],.018,ACCENT,5);}
    for (const z of [-1.5,1.5]) for (const y of [.35,.75,1.15]) m.bar([-.46,y,z],[.46,y,z],.018,ACCENT,6);
    for (const s of [-1,1]) m.bar([s*.46,2.15,-1.55],[s*.46,2.15,1.55],.03,ACCENT,8,true);
    for (let k=-4;k<=4;k++) m.bar([-.46,2.15,k*.3],[.46,2.15,k*.3],.017,STEEL,6);
  },
  // Two seats under a 3.4 m beam along x; neighbouring bays share the end frame position.
  swingBay(m) {
    const L=1.7,T=2.45;
    m.bar([-L,T,0],[L,T,0],.05,POST,9,true);
    for (const s of [-1,1]) for (const z of [-1,1]) m.bar([s*L,T,0],[s*L,0,z*1.05],.042,POST,8);
    for (const s of [-1,1]) m.ball(s*L,T,0,.085,ACCENT,8,6);
    for (const [x,sway] of [[-.78,.1],[.78,-.06]]) {
      for (const s of [-1,1]) {m.bar([x+s*.24,T-.05,0],[x+s*.23,.58,sway],.011,CHAIN,4);m.ball(x+s*.24,T-.05,0,.035,STEEL,6,4);}
      const rows=[];
      for (let i=0;i<=4;i++) {const t=i/4*2-1;rows.push([[x+t*.23,.58-.1*(1-t*t),sway-.075],[x+t*.23,.58-.1*(1-t*t),sway+.075]]);}
      m.sheet(rows,.018,BLACK);
    }
  },
  dome(m) {
    const R=1.75,rings=[[0,1],[.42,10],[.78,10],[1.12,10],[1.42,10]],pts=[];
    const at=(phi,k,n,o)=>[R*Math.sin(phi)*Math.cos((k+o)/n*Math.PI*2),Math.max(0,R*Math.cos(phi)-.2),R*Math.sin(phi)*Math.sin((k+o)/n*Math.PI*2)];
    rings.forEach(([phi],i)=>{pts.push(i===0?[[0,R-.2,0]]:Array.from({length:8},(_,k)=>at(phi,k,8,i%2*.5)));});
    const bar=(a,b)=>m.bar(a,b,.021,POST,4);
    for (let i=1;i<pts.length;i++) for (let k=0;k<8;k++) {
      if (i<pts.length-1) bar(pts[i][k],pts[i][(k+1)%8]);
      if (i===1) {if (k%2===0) bar(pts[0][0],pts[1][k]);}
      else {const o=i%2?0:1;bar(pts[i][k],pts[i-1][(k+(i%2?0:0))%8]);bar(pts[i][k],pts[i-1][(k+(i%2?1:7))%8]);void o;}
    }
    for (let k=0;k<8;k++) {const p=pts[4][k];m.bar(p,[p[0]*1.01,0,p[2]*1.01],.021,POST,5);}
    m.ball(0,R-.2,0,.06,ACCENT,8,5);
  },
  netTower(m) {
    const top=[0,3.7,0],n=6,foot=2.0;
    m.post(0,0,0,3.75,.08,POST,10);
    m.ball(0,3.8,0,.13,ACCENT,10,7);
    const at=(t,k)=>{const a=k/n*Math.PI*2,r=foot*(1-t)+.1*t;return [r*Math.cos(a),.05+t*3.55,r*Math.sin(a)];};
    for (let k=0;k<n;k++) {
      m.bar(at(0,k),top,.018,ROPE,5);
      for (const t of [.12,.26,.4,.54,.68,.82]) m.bar(at(t,k),at(t,k+1),.013,ROPE,3);
      for (const t of [.12,.4,.68]) {m.bar(at(t,k),[0,.2+t*3.2,0],.012,ROPE,4);}
      m.post(at(0,k)[0],0,at(0,k)[2],.1,.06,STEEL,7);
    }
  },
  spinner(m) {
    m.lathe([[0,.2],[1.02,.2],[1.06,.23],[1.06,.28],[1.02,.3],[0,.3]],DECK,22);
    m.lathe([[.3,0],[.3,.2]],POST,12);
    m.torus(0,.29,0,1.05,.03,ACCENT,{n:4,m:20});
    for (let k=0;k<4;k++) {
      const a=k/4*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      m.tube([[c*.16,.3,s*.16],[c*.2,.95,s*.2],[c*.6,1.0,s*.6],[c*.92,.78,s*.92],[c*.96,.3,s*.96]],.021,ACCENT,{n:5,steps:10});
    }
    m.post(0,.3,0,.6,.05,POST,8);
  },
  springRider(m) {
    const coil=[];
    for (let k=0;k<=30;k++) {const a=k/30*Math.PI*8;coil.push([Math.cos(a)*.1,.02+k/30*.34,Math.sin(a)*.1]);}
    m.tube(coil,.018,{c:'#2a2c2f',m:METAL},{n:3,steps:44});
    m.post(0,0,0,.02,.2,STEEL,10);
    m.box(.22,.04,.7,0,.38,0,PANEL);
    const body=[[-.46,.38],[.28,.38],[.4,.5],[.52,.56],[.58,.72],[.5,.92],[.36,.98],[.2,.86],[.1,.66],[-.2,.6],[-.36,.72],[-.52,.7],[-.48,.52]];
    m.plate(body,.035,.1,0,0,SLIDE,{ry:-Math.PI/2}).plate(body,.035,-.1,0,0,SLIDE,{ry:-Math.PI/2});
    m.box(.26,.04,.3,0,.63,-.1,ACCENT);
    m.bar([-.22,.8,.22],[.22,.8,.22],.018,POST,6,true);
    m.bar([-.22,.46,.12],[.22,.46,.12],.018,POST,6,true);
  },
  seesaw(m) {
    for (const s of [-1,1]) m.bar([s*.22,0,0],[s*.06,.62,0],.04,POST,7);
    m.bar([-.14,.62,0],[.14,.62,0],.05,POST,8,true);
    const y=z=>.64+z*.1;
    m.beam([0,y(-1.55),-1.55],[0,y(1.55),1.55],.1,.09,ACCENT);
    for (const s of [-1,1]) {
      m.box(.3,.04,.32,0,y(s*1.42)+.07,s*1.42,SLIDE);
      m.tube([[-.17,y(s*1.16)+.02,s*1.14],[-.17,y(s*1.16)+.3,s*1.14],[.17,y(s*1.16)+.3,s*1.14],[.17,y(s*1.16)+.02,s*1.14]],.018,POST,{n:5,steps:10});
    }
  },
  balanceBeam(m) {
    for (const z of [-1.1,0,1.1]) m.box(.12,.3,.12,0,.15,z,POST);
    m.box(.16,.09,2.5,0,.34,0,TIMBER);
  },
  // 1 m unit, scaled to its plan size.
  sandbox(m) {
    for (const s of [-1,1]) {m.box(1.06,.3,.07,0,.13,s*.5,TIMBER);m.box(.07,.3,1,s*.5,.13,0,TIMBER);}
    m.box(1.1,.03,.12,0,.29,.49,TIMBER).box(1.1,.03,.12,0,.29,-.49,TIMBER).box(.12,.03,1,.49,.288,0,TIMBER).box(.12,.03,1,-.49,.288,0,TIMBER);
    m.box(.96,.02,.96,0,.16,0,SAND);
  },
  playHouse(m) {
    for (const x of [-.75,.75]) for (const z of [-.6,.6]) m.box(.09,1.5,.09,x,.75,z,POST);
    m.plate(round(1.42,.7,.05,1),.02,0,.42,-.6,PANEL,{holes:[ringOf(0,.06,.16,10)]});
    for (const s of [-1,1]) m.plate(round(1.12,.7,.05,1),.02,s*.75,.42,0,PANEL,{ry:Math.PI/2});
    m.box(1.4,.05,.3,0,.62,.55,ACCENT);
    for (const s of [-1,1]) m.beam([s*.44,1.47,0],[s*.441,1.471,.001],.01,.01,ROOF);
    m.sheet([[[.98,1.4,-.82],[0,2.0,-.82]],[[.98,1.4,.82],[0,2.0,.82]]],.03,ROOF).sheet([[[0,2.0,-.82],[-.98,1.4,-.82]],[[0,2.0,.82],[-.98,1.4,.82]]],.03,ROOF);
  },
  // Tensioned square sail on four posts, 6 m across.
  shadeSail(m) {
    const e=3,hi=3.6,lo=2.9,rows=[];
    for (const [x,z,h] of [[-e,-e,hi],[e,-e,lo],[e,e,hi],[-e,e,lo]]) m.bar([x*1.04,0,z*1.04],[x,h,z],.075,POST,9,true);
    for (let i=0;i<=8;i++) {
      const row=[],v=i/8;
      for (let j=0;j<=8;j++) {
        const u=1-j/8,pull=.42*(4*u*(1-u))*((v-.5)*2)**2*Math.sign(.5-v),pulU=.42*(4*v*(1-v))*((u-.5)*2)**2*Math.sign(.5-u);
        const h=(1-u)*(1-v)*hi+u*(1-v)*lo+u*v*hi+(1-u)*v*lo;
        row.push([-e+2*e*u+pulU,h-.16*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),-e+2*e*v+pull]);
      }
      rows.push(row);
    }
    m.sheet(rows,.012,{s:4,m:CLOTH});
  },
  ruleSign(m) {
    for (const s of [-1,1]) m.box(.07,1.7,.07,s*.42,.85,0,POST);
    m.plate(round(.92,.72,.05,2),.03,0,1.28,0,PANEL);
    m.plate(round(.8,.5,.03,1),.036,0,1.22,0,{c:'#ece8dc',m:MATTE});
    m.box(.7,.07,.037,0,1.53,0,ACCENT);
    for (let k=0;k<5;k++) m.box(.62-k%2*.12,.018,.04,-.04+k%2*-.05,1.4-k*.085,0,{c:'#4b5358',m:MATTE});
  },
};

function slide(m,x) {
  // [z,y] along the chute for a 1.2 m deck.
  const p=[[0,H],[.22,H-.01],[.38,H-.1],[.8,.94],[1.3,.62],[1.8,.34],[2.06,.265],[2.45,.24]];
  const w=.23;
  m.sheet(p.map(([z,y],i)=>{const lip=i===0?.16:i===p.length-1?.1:.2;return [[x+w+.03,y+lip,z],[x+w,y+lip*.55,z],[x+w-.05,y,z],[x-w+.05,y,z],[x-w,y+lip*.55,z],[x-w-.03,y+lip,z]];}),.022,SLIDE);
  m.post(x-.16,0,2.2,.25,.03,POST,6);m.post(x+.16,0,2.2,.25,.03,POST,6);
  m.bar([x-.2,.6,1.3],[x-.2,0,1.36],.025,POST,6);m.bar([x+.2,.6,1.3],[x+.2,0,1.36],.025,POST,6);
}
function lean(m,angle,z) {
  // The last part becomes an inclined panel.
  const g=m.parts.at(-1);
  g.rotateX(angle);g.translate(0,0,z);
}
import * as THREE from 'three';
function dome(r) {return new THREE.SphereGeometry(r,8,2,0,Math.PI*2,0,Math.PI/2);}
function torus(R,r) {return new THREE.TorusGeometry(R,r,6,16);}
function blob(r) {return new THREE.IcosahedronGeometry(r,0);}

const RANGE={posts:240,deck:240,rail:130,panel:170,arch:120,roofPeak:260,roofBarrel:260,slideStraight:210,slideDouble:210,slideSpiral:220,slideTube:220,stairs:170,
  climbWall:190,climbNet:130,climbArch:140,firePole:110,bridge:170,monkeyBars:180,swingBay:210,dome:190,netTower:230,spinner:150,springRider:110,seesaw:130,
  balanceBeam:100,sandbox:160,playHouse:180,shadeSail:340,ruleSign:130};
const NOSHADOW=new Set(['arch','deck','ruleSign']);

export function playPieces(make) {
  const out={};
  for (const [name,build] of Object.entries(pieces)) {
    const m=new Model();
    build(m);
    out['play.'+name]=make(m.build(),RANGE[name],!NOSHADOW.has(name));
  }
  return out;
}
