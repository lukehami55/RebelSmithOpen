// Court and field equipment prototypes, true size. +z faces play (the way a hoop, goal or bench looks).
import * as THREE from 'three';
import {backboard} from './backboard.js';
import {Model,METAL,PLASTIC,WOOD,CLOTH,STONE,MATTE,LAMP,FLAG} from './model.js';

const FRAME={s:1,m:METAL},GALV={c:'#a5abae',m:METAL},DARK={c:'#25282b',m:METAL},WHITE={c:'#e8e8e4',m:PLASTIC},ORANGE={c:'#d2541c',m:METAL},ALU={c:'#b9bec1',m:METAL};
const GREEN={c:'#1f3a2c',m:METAL},CONC={c:'#a29d93',m:STONE},SOIL={c:'#a98a64',m:STONE},YELLOW={c:'#e0b01c',m:METAL},WOODEN={c:'#7d6146',m:WOOD};

// Regulation tennis tape stands 1.07 m at the posts, .914 m at the
// strap. Both cloth and mesh follow the same shallow cable curve.
const tape=x=>.914+.156*(2*x)**2;
const pieces={
  // Post at x=0, unit tall; scaled for tennis, pickleball and volleyball.
  netPost(m) {m.post(0,0,0,1.07,.045,GREEN,9);m.ball(0,1.07,0,.047,GREEN,8,5);m.box(.09,.14,.07,.0,.62,.05,DARK);},
  netPostTall(m) {m.post(0,0,0,2.5,.05,FRAME,9);m.ball(0,2.5,0,.052,FRAME,8,5);m.post(0,0,0,1.7,.09,{c:'#26456b',m:CLOTH},10);},
  // White band across a net, one metre long along x.
  flatBand(m) {m.box(1,.065,.012,0,0,0,WHITE);},
  netBand(m) {
    const faces=[];
    for (let i=0;i<8;i++) {
      const a=i/8-.5,b=a+.125;
      for (const s of [-1,1]) {
        const z=s*.009,q=[[a,tape(a)-.062,z],[b,tape(b)-.062,z],[b,tape(b),z],[a,tape(a),z]];
        faces.push(s>0?q:q.reverse());
      }
    }
    m.faces(faces,WHITE);
  },
  centreStrap(m) {m.box(.05,.9,.014,0,.45,0,WHITE);},
  hoop(m) {
    m.tube([[0,0,-1.25],[0,2.1,-1.25],[0,2.9,-1.1],[0,3.2,-.5],[0,3.2,-.025]],.07,FRAME,{n:9,steps:14});
    for (const s of [-1,1]) m.bar([0,2.75,-1.14],[s*.46,3.5,-.015],.03,FRAME,6);
    m.box(.23,.38,.045,0,3.2,-.035,FRAME);
    backboard(m);
  },
  soccerGoal(m) {
    const w=3.66,h=2.44,r=.047;
    for (const s of [-1,1]) {m.post(s*w,0,0,h+r,r,WHITE,9);m.bar([s*w,h,0],[s*w,h,-.9],.03,WHITE,6);m.bar([s*w,h,-.9],[s*w,.03,-2],.03,WHITE,6);m.bar([s*w,.03,0],[s*w,.03,-2],.03,WHITE,6);}
    m.bar([-w,h,0],[w,h,0],r,WHITE,9);m.bar([-w,.03,-2],[w,.03,-2],.03,WHITE,6);
  },
  footballGoal(m) {
    // High-school posts: 7.1 m between uprights, crossbar at 3.05 m, gooseneck.
    m.tube([[0,0,-1.9],[0,1.7,-1.9],[0,2.6,-1.6],[0,3.0,-.8],[0,3.05,0]],.09,YELLOW,{n:9,steps:16});
    m.bar([-3.55,3.05,0],[3.55,3.05,0],.07,YELLOW,9,true);
    for (const s of [-1,1]) m.post(s*3.55,3.0,0,6.1,.05,YELLOW,8);
    m.post(0,0,-1.9,1.8,.26,{c:'#2a4a7a',m:CLOTH},12);
  },
  lacrosseGoal(m) {
    const w=.915;
    for (const s of [-1,1]) {m.post(s*w,0,0,1.83,.025,ORANGE,7);m.bar([s*w,1.83,0],[0,.03,-2.1],.012,WHITE,5);m.bar([s*w,.03,0],[0,.03,-2.1],.02,ORANGE,6);}
    m.bar([-w,1.83,0],[w,1.83,0],.025,ORANGE,7,true);
  },
  // Ice hockey: 1.83 x 1.22 m, red pipe, the base bowed back.
  hockeyGoal(m) {
    const w=.915,h=1.22,RED={c:'#b3211f',m:METAL};
    for (const s of [-1,1]) {m.post(s*w,0,0,h,.03,RED,8);m.tube([[s*w,h,0],[s*w*.9,h-.02,-.5],[s*w*.8,.03,-1.05]],.018,WHITE,{n:5,steps:6});m.tube([[s*w,.03,0],[s*w,.03,-.7],[s*w*.55,.03,-1.1],[0,.03,-1.12]],.025,RED,{n:6,steps:8});}
    m.bar([-w,h,0],[w,h,0],.03,RED,8,true);m.bar([-w*.9,h-.02,-.5],[w*.9,h-.02,-.5],.018,WHITE,5);
  },
  teamBench(m) {
    m.box(4.5,.045,.28,0,.46,0,ALU);m.box(4.5,.22,.04,0,.78,-.2,ALU);
    for (const x of [-2,-.67,.67,2]) {m.bar([x,0,.12],[x,.46,.02],.025,GALV,6);m.bar([x,0,-.2],[x,.9,-.22],.025,GALV,6);m.bar([x,.44,-.2],[x,.44,.13],.02,GALV,5);}
  },
  // Covered bench for a diamond: 7 m long, open toward +z.
  dugout(m) {
    const L=3.5;
    m.box(7,.1,2.3,0,.03,0,CONC);
    for (const x of [-L,0,L]) {m.post(x,0,-1.05,2.35,.04,FRAME,8);m.post(x,0,1.05,2.6,.04,FRAME,8);m.bar([x,2.35,-1.05],[x,2.6,1.05],.03,FRAME,6);}
    m.add(m.place(new THREE.BoxGeometry(7.5,.06,2.75),0,2.53,0,-.118),{s:4,m:METAL});
    m.box(7.5,.18,.05,0,2.68,1.36,{s:4,m:METAL});
    m.box(6.8,.05,.32,0,.5,-.75,ALU);m.box(6.8,.24,.04,0,.82,-.98,ALU);
    for (const x of [-3.1,-1,1,3.1]) m.box(.06,.48,.3,x,.26,-.75,GALV);
    m.box(7,.95,.05,0,.55,-1.09,{s:1,m:METAL});
    for (const s of [-1,1]) {m.box(.05,.95,2.1,s*L,.55,0,{s:1,m:METAL});m.bar([s*L,1.6,-1.05],[s*L,1.6,1.05],.02,FRAME,5);}
    m.bar([-L,1.15,1.05],[-.7,1.15,1.05],.025,FRAME,6);m.bar([.7,1.15,1.05],[L,1.15,1.05],.025,FRAME,6);
  },
  // Five rows, 4.5 m long.
  bleacher(m) {
    for (let k=0;k<5;k++) {
      const y=.42+k*.3,z=-k*.62;
      m.box(4.5,.05,.25,0,y,z,ALU);
      if (k) m.box(4.5,.045,.28,0,y-.3,z+.32,ALU);
    }
    for (const x of [-2,0,2]) {
      m.bar([x,.04,.2],[x,.04,-2.75],.03,GALV,5);m.bar([x,.06,.1],[x,1.6,-2.6],.03,GALV,5);m.bar([x,.04,-2.6],[x,2.55,-2.75],.03,GALV,5);m.bar([x,.04,-1.3],[x,1.02,-1.3],.025,GALV,5);
      m.bar([x,.04,-2.4],[x,1.0,-1.25],.02,GALV,4);
    }
    for (const y of [1.95,2.25,2.55]) m.bar([-2.25,y,-2.72],[2.25,y,-2.72],.022,GALV,5);
    for (const s of [-1,1]) {m.bar([s*2.25,2.55,-2.72],[s*2.25,1.5,-.9],.022,GALV,5);m.bar([s*2.25,1.5,-.9],[s*2.25,.6,-.9],.022,GALV,5);}
  },
  base(m) {m.box(.38,.07,.38,0,.035,0,{c:'#f0efe9',m:CLOTH});},
  mound(m) {m.lathe([[2.75,-.05],[2.6,.015],[1.9,.08],[1.1,.17],[.5,.245],[0,.25]],SOIL,22);m.box(.61,.03,.15,0,.262,0,{c:'#f0efe9',m:PLASTIC});},
  foulPole(m) {m.post(0,0,0,6.1,.06,YELLOW,8);m.box(.45,3.4,.02,.24,4.2,0,YELLOW);},
  scoreboard(m) {
    for (const x of [-2.2,2.2]) m.box(.2,4.6,.2,x,2.3,-.12,FRAME);
    m.box(5.6,2.3,.22,0,3.9,0,{s:4,m:MATTE});
    // Permanent lettering remains legible when the displays are off between games.
    const type={G:[7,4,5,5,7],U:[5,5,5,5,7],E:[7,4,7,4,7],S:[7,4,7,1,7],T:[7,2,2,2,2],
      H:[5,5,7,5,5],O:[7,5,5,5,7],M:[5,7,7,5,5],R:[7,5,7,6,5],
      1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],4:[5,5,7,1,1],5:[7,4,7,1,7],
      6:[7,4,7,5,7],7:[7,1,2,2,2],8:[7,5,7,5,7],9:[7,5,7,1,7]};
    const ink=[],sockets=[],segments=[];
    const rect=(x,y,w,h,z)=>[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]];
    const label=(word,x,y,u)=>{
      for (let i=0;i<word.length;i++) type[word[i]].forEach((bits,j)=>{
        const cx=x+(i-(word.length-1)/2)*4*u,cy=y+(2-j)*u;
        if (bits===7) ink.push(rect(cx,cy,3*u,u,.119));
        else for (let k=0;k<3;k++) if (bits&(4>>k)) ink.push(rect(cx+(k-1)*u,cy,u,u,.119));
      });
    };
    m.box(5.36,1.94,.03,0,3.9,.1,{c:'#1d3038',m:MATTE});
    label('GUEST',-2.16,4.1,.044);label('HOME',-2.16,3.42,.044);
    for (let k=0;k<12;k++) {
      const x=-1.48+k*.35+(k>=9?.17:0);
      label('123456789RHE'[k],x,4.63,.048);
      for (const y of [4.1,3.42]) {
        sockets.push(rect(x,y,.314,.51,.12));
        for (const dy of [-.18,0,.18]) segments.push(rect(x,y+dy,.15,.033,.124));
        for (const s of [-1,1]) for (const t of [-1,1]) segments.push(rect(x+s*.09,y+t*.09,.033,.134,.124));
      }
    }
    m.faces(ink,WHITE).faces(sockets,{c:'#101315',m:PLASTIC}).faces(segments,{c:'#482c21',m:MATTE});
    for (const y of [3.06,4.39,4.8]) m.box(5.32,.025,.075,0,y,.142,ALU);
  },
  // The room over the back row of a home stand: twelve metres of sliding windows under a flat roof, on legs behind the seats.
  pressBox(m) {
    m.box(12,1.02,2.5,0,.51,0,{s:4,m:METAL});m.box(12,.72,2.5,0,2.36,0,{s:4,m:METAL});m.box(11.9,1,2.4,0,1.5,0,DARK);
    for (let i=0;i<=8;i++) m.box(.09,1.02,.06,-5.96+i*1.49,1.51,1.24,ALU);
    for (const s of [-1,1]) m.box(.06,1.02,2.5,s*5.98,1.51,0,{s:4,m:METAL});
    m.box(12.7,.13,3.5,0,2.79,.35,ALU);m.box(12.1,.09,.42,0,.99,1.42,ALU);
    m.box(7.2,.44,.03,0,2.36,1.27,{c:'#ecebe4',m:PLASTIC});
    for (const x of [-5.4,-1.8,1.8,5.4]) {m.box(.16,5.4,.16,x,-2.7,-.95,GALV);m.bar([x,-.1,-.95],[x,-1.5,.9],.05,GALV,5);}
    // Stairs up the back.
    m.beam([6.3,-5,-1.6],[1.2,0,-1.6],.9,.12,GALV);m.bar([6.3,-4,-2],[1.2,1,-2],.03,GALV,5);
  },
  // A football board nine metres wide: the score, the clock and the downs, a name plate over it.
  gridBoard(m) {
    for (const x of [-3.2,3.2]) m.box(.3,7.2,.3,x,3.4,-.2,GALV);
    m.box(9.1,3.3,.3,0,4.75,0,{s:4,m:MATTE});m.box(8.8,3.02,.03,0,4.75,.16,{c:'#17191c',m:MATTE});
    m.box(9.1,1.15,.26,0,7.05,0,{s:6,m:MATTE});m.box(9.1,.75,.22,0,2.68,0,{c:'#e9e6dc',m:PLASTIC});
    const ink=[],lit=[],dark=[],rect=(x,y,w,h,z)=>[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]];
    const type={A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,7,4,7],G:[7,4,5,5,7],H:[5,5,7,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[7,5,5,5,5],O:[7,5,5,5,7],Q:[7,5,5,7,1],R:[7,5,7,6,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],W:[5,5,7,7,5],' ':[0,0,0,0,0]};
    const label=(word,x,y,u,z=.18,to=ink)=>[...word].forEach((ch,i)=>type[ch].forEach((bits,j)=>{for (let k=0;k<3;k++) if (bits&(4>>k)) to.push(rect(x+(i-(word.length-1)/2)*4*u+(k-1)*u,y+(2-j)*u,u,u,z));}));
    const digit=(x,y,h,on)=>{dark.push(rect(x,y,h*.62,h*1.12,.178));const w=h*.44;for (const [i,q] of [[0,[0,h/2,w,h*.1]],[1,[w/2,h/4,h*.1,h*.42]],[2,[w/2,-h/4,h*.1,h*.42]],[3,[0,-h/2,w,h*.1]],[4,[-w/2,-h/4,h*.1,h*.42]],[5,[-w/2,h/4,h*.1,h*.42]],[6,[0,0,w,h*.1]]]) if (on.includes(i)) lit.push(rect(x+q[0],y+q[1],q[2],q[3],.184));};
    label('HOME',-3,5.88,.085);label('GUEST',3,5.88,.085);
    for (const s of [-1,1]) for (const d of [-.36,.36]) digit(s*3+d,5.08,.95,[0,1,2,3,4,5]);
    for (const x of [-1.12,-.5,.5,1.12]) digit(x,5.35,.82,[0,1,2,3,4,5]);
    for (const y of [5.2,5.5]) lit.push(rect(0,y,.09,.09,.184));
    for (const [word,x,n] of [['DOWN',-3.3,1],['TO GO',-1.15,2],['BALL ON',1.2,2],['QTR',3.4,1]]) {label(word,x,4.1,.055);for (let i=0;i<n;i++) digit(x+(i-(n-1)/2)*.42,3.62,.55,n>1?[0,1,2,3,4,5]:[1,2]);}
    m.faces(ink,WHITE).faces(dark,{c:'#0b0c0d',m:MATTE}).faces(lit,{c:'#c9862c',m:PLASTIC});
  },
  umpireChair(m) {
    for (const x of [-.4,.4]) for (const z of [-.55,.45]) m.bar([x,0,z],[x*.6,1.85,z*.35],.028,GREEN,6);
    for (const y of [.4,.8,1.2,1.6]) m.bar([-.36+y*.06,y,.45-y*.15],[.36-y*.06,y,.45-y*.15],.02,GREEN,5);
    m.box(.55,.05,.45,0,1.88,-.05,WHITE);m.box(.55,.5,.04,0,2.16,-.27,WHITE);m.box(.6,.04,.4,0,1.7,.12,GREEN);
  },
  gate(m) {
    // Swing gate leaf, 1.2 m, standing ajar from its hinge at x=0.
    for (const [a,b] of [[[0,.1,0],[0,1.9,0]],[[0,1.9,0],[1.12,1.9,0]],[[1.12,1.9,0],[1.12,.1,0]],[[1.12,.1,0],[0,.1,0]]]) m.bar(a,b,.022,FRAME,6,true);
    m.bar([0,1.05,0],[1.12,1.05,0],.018,FRAME,6);
    m.box(.05,.14,.06,1.08,1.1,0,DARK);
  },
  flag(m) {
    m.post(0,0,0,2.15,.012,{c:'#e9e6da',m:PLASTIC},6);
    const rows=[];
    for (let i=0;i<=4;i++) {const t=i/4;rows.push([[t*.5,2.1-t*.05,Math.sin(t*5)*.05],[t*.5,1.78+t*.04,Math.sin(t*5+.4)*.05]]);}
    m.sheet(rows,.004,{s:6,m:FLAG});
    m.disc(0,.012,0,.055,{c:'#101010',m:MATTE},12);
  },
  cornerFlag(m) {
    m.post(0,0,0,1.5,.014,{c:'#e6c32a',m:PLASTIC},7);
    const rows=[];
    for (let i=0;i<=3;i++) {const t=i/3;rows.push([[t*.36,1.49-t*.02,Math.sin(t*4)*.035],[t*.34,1.2+t*.03,Math.sin(t*4+.5)*.035]]);}
    m.sheet(rows,.004,{s:3,m:FLAG});
  },
  pylon(m) {m.box(.1,.46,.1,0,.23,0,{c:'#e2571c',m:PLASTIC});},
  rugbyGoal(m) {
    for (const s of [-1,1]) {m.post(s*2.8,0,0,7.5,.055,WHITE,9);m.post(s*2.8,0,0,1.8,.2,{c:'#24508a',m:CLOTH},12);}
    m.bar([-2.8,3,0],[2.8,3,0],.05,WHITE,9);
  },
  wicket(m) {for (const x of [-.1,0,.1]) m.post(x,0,0,.71,.018,WOODEN,7);m.box(.24,.02,.025,0,.72,0,WOODEN);},
  // L screen a pitcher stands behind.
  pitchScreen(m) {for (const [a,b] of [[[-1,0,0],[-1,2.1,0]],[[-1,2.1,0],[.1,2.1,0]],[[.1,2.1,0],[.1,1.2,0]],[[.1,1.2,0],[1,1.2,0]],[[1,1.2,0],[1,0,0]],[[-1,.02,0],[1,.02,0]]]) m.bar(a,b,.024,GALV,7,true);for (const x of [-1,1]) m.bar([x,.02,-.5],[x,.02,.5],.024,GALV,6);},
  stake(m) {m.post(0,0,0,.38,.014,GALV,7);m.box(1.1,.06,.06,0,.03,-.6,WOODEN);},
  archeryTarget(m) {
    for (const s of [-1,1]) m.bar([s*.55,0,.1],[s*.2,1.75,-.1],.03,WOODEN,6);
    m.bar([0,0,-.7],[0,1.6,-.12],.03,WOODEN,6);
    const tilt=-.12,rings=[['#e8e6df',.61],['#1d1f22',.49],['#2f78b8',.37],['#c2302a',.25],['#e2c02c',.13]];
    m.box(1.3,1.3,.2,0,1.12,0,{c:'#b89a5c',m:WOOD},{rx:tilt});
    rings.forEach(([c,r],k)=>m.add(m.place(new THREE.CircleGeometry(r,24),0,1.12+.012*k*0,.104+k*.003,tilt),{c,m:MATTE}));
  },
  tableTennis(m) {
    m.box(2.74,.06,1.525,0,.73,0,{c:'#1f5a86',m:PLASTIC});m.box(2.74,.064,.02,0,.732,0,WHITE);
    for (const s of [-1,1]) {m.box(.03,.066,1.525,s*1.355,.731,0,WHITE);m.box(2.74,.066,.02,0,.731,s*.752,WHITE);m.box(.16,.7,1.1,s*.85,.35,0,CONC);}
    m.box(.02,.15,1.6,0,.83,0,{c:'#70767a',m:METAL});
  },
  // Eighteen metre mast with a rack of lamps looking along +z.
  lightPole(m) {
    m.post(0,0,0,1.1,.34,CONC,12,.32);m.post(0,1.0,0,17,.2,GALV,10,.11);
    for (const y of [17.2,18]) {
      m.box(3.4,.12,.12,0,y,0,GALV);
      for (const x of [-1.4,-.47,.47,1.4]) {m.box(.56,.46,.3,x,y+.06,.2,DARK,{rx:.42});m.add(m.place(new THREE.PlaneGeometry(.48,.38),x,y,.37,.42),{c:'#f4f0e2',m:LAMP});}
    }
    m.box(.5,.8,.3,0,2.2,-.3,DARK);
  },
  courtLight(m) {
    m.post(0,0,0,.6,.22,CONC,10);m.post(0,.5,0,6.6,.09,DARK,9,.06);m.bar([0,7,0],[0,7.15,1.1],.04,DARK,6);
    m.box(.62,.12,.5,0,7.12,1.25,DARK);m.add(m.place(new THREE.PlaneGeometry(.54,.42),0,7.055,1.25,Math.PI/2),{c:'#f4f0e2',m:LAMP});
  },
  skateQuarter(m) {
    // Quarter pipe 3.6 m wide, 1.2 m tall, riding face toward +z.
    const rows=[];
    for (let i=0;i<=7;i++) {const a=i/7*1.2,R=1.95;rows.push([[1.8,R-Math.cos(a)*R,1.82-Math.sin(a)*R],[-1.8,R-Math.cos(a)*R,1.82-Math.sin(a)*R]]);}
    m.sheet(rows.reverse(),.03,CONC);
    m.box(3.6,.06,.9,0,1.22,-.45,CONC);m.bar([-1.8,1.25,.0],[1.8,1.25,.0],.03,GALV,7,true);
    m.box(3.6,1.2,.06,0,.6,-.9,CONC);
    for (const s of [-1,1]) {m.plate([[-.9,0],[1.82,0],[1.2,.1],[.6,.42],[.2,.85],[0,1.22],[-.9,1.22]],.05,s*1.8,0,0,CONC,{ry:-Math.PI/2});m.bar([s*1.75,1.25,-.88],[s*1.75,2.2,-.88],.02,GALV,5);}
    m.bar([-1.75,2.2,-.88],[1.75,2.2,-.88],.02,GALV,5);
  },
  skateBox(m) {m.box(3.2,.42,1.1,0,.21,0,CONC);for (const s of [-1,1]) m.bar([-1.6,.42,s*.55],[1.6,.42,s*.55],.028,GALV,6,true);},
  skateRail(m) {m.bar([-1.6,.42,0],[1.6,.42,0],.03,GALV,8,true);for (const x of [-1.3,1.3]) {m.bar([x,0,0],[x,.42,0],.025,GALV,6);m.box(.2,.01,.2,x,.006,0,GALV);}},
};

const RANGE={netPost:150,netPostTall:180,netBand:260,flatBand:170,centreStrap:90,hoop:230,soccerGoal:280,footballGoal:420,lacrosseGoal:200,hockeyGoal:230,teamBench:170,dugout:320,bleacher:280,base:110,mound:160,
  foulPole:320,scoreboard:420,pressBox:600,gridBoard:600,umpireChair:150,gate:110,flag:220,cornerFlag:140,pylon:120,rugbyGoal:420,wicket:100,pitchScreen:140,stake:80,archeryTarget:170,tableTennis:150,lightPole:700,courtLight:340,skateQuarter:240,skateBox:170,skateRail:130};
const NOSHADOW=new Set(['netBand','flatBand','centreStrap','base','mound','pylon','stake','gate']);

/** Netting, drawn with the fabric material. uv in metres before instance scale; the third axis is unused. */
const nets={
  // One metre square standing in the xy plane, base at y=0. Scale x and y to size.
  net(add) {
    for (let i=0;i<8;i++) {
      const a=i/8-.5,b=a+.125;
      add([[a,.035,0],[b,.035,0],[b,tape(b)-.035,0],[a,tape(a)-.035,0]],
        [[a,0],[b,0],[b,tape(b)-.07],[a,tape(a)-.07]]);
    }
  },
  flatNet(add) {add([[-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0]],[[0,0],[1,0],[1,1],[0,1]]);},
  soccerNet(add) {
    const w=3.66,h=2.44;
    // The roof stays tied to the crossbar. The hanging back bows behind
    // the side struts and gathers slightly along the ground.
    const point=(t,j)=>{
      const sag=4*t*(1-t),x=(2*t-1)*w;
      return [[x,.02,-2],[x,1.06-.13*sag,-1.525-.31*sag],[x,h-.20*sag,-.9-.12*sag],[x,h,0]][j];
    };
    const v=[0,1.25,2.7,3.6];
    for (let i=0;i<6;i++) for (let j=0;j<3;j++) {
      const a=i/6,b=(i+1)/6;
      add([point(a,j),point(b,j),point(b,j+1),point(a,j+1)],[[a*7.32,v[j]],[b*7.32,v[j]],[b*7.32,v[j+1]],[a*7.32,v[j+1]]]);
    }
    for (const s of [-1,1]) {add([[s*w,0,0],[s*w,0,-2],[s*w,h,-.9],[s*w,h,0]],[[0,0],[2,0],[.9,2.44],[0,2.44]]);}
  },
  hockeyNet(add) {
    const w=.9,h=1.2;
    add([[-w*.9,.02,-1.08],[w*.9,.02,-1.08],[w*.9,h,-.5],[-w*.9,h,-.5]],[[0,0],[1.6,0],[1.6,1.3],[0,1.3]]);
    add([[-w*.9,h,-.5],[w*.9,h,-.5],[w,h,0],[-w,h,0]],[[0,0],[1.6,0],[1.8,.5],[0,.5]]);
    for (const s of [-1,1]) add([[s*w,.02,0],[s*w*.9,.02,-1.08],[s*w*.9,h,-.5],[s*w,h,0]],[[0,0],[1.1,0],[.5,1.2],[0,1.2]]);
  },
  lacrosseNet(add) {
    const w=.915;
    for (const s of [-1,1]) add([[s*w,0,0],[0,0,-2.1],[0,.01,-2.1],[s*w,1.83,0]],[[0,0],[2.2,0],[2.2,.01],[0,1.83]]);
    add([[-w,1.83,0],[w,1.83,0],[0,.02,-2.1],[0,.02,-2.1]],[[0,0],[1.8,0],[.9,2.7],[.9,2.7]]);
  },
  dugoutNet(add) {
    const L=3.5;
    for (const [a,b] of [[-L,-.7],[.7,L]]) add([[a,1.15,1.05],[b,1.15,1.05],[b,2.55,1.05],[a,2.55,1.05]],[[0,0],[2.8,0],[2.8,1.4],[0,1.4]]);
    for (const s of [-1,1]) add([[s*L,1.0,-1.05],[s*L,1.0,1.05],[s*L,2.55,1.05],[s*L,2.35,-1.05]],[[0,0],[2.1,0],[2.1,1.5],[0,1.3]]);
    for (const [a,b] of [[-L,-.7],[.7,L]]) add([[a,.1,1.05],[b,.1,1.05],[b,1.15,1.05],[a,1.15,1.05]],[[0,0],[2.8,0],[2.8,1.05],[0,1.05]]);
  },
  gateNet(add) {add([[.02,.1,0],[1.1,.1,0],[1.1,1.9,0],[.02,1.9,0]],[[0,0],[1.08,0],[1.08,1.8],[0,1.8]]);},
};
const NET_RANGE={net:260,flatNet:260,soccerNet:230,lacrosseNet:150,hockeyNet:180,dugoutNet:220,gateNet:100};

function sheetGeometry(build) {
  const p=[],n=[],uv=[],idx=[];
  build((c,t)=>{
    const a=new THREE.Vector3(...c[0]),b=new THREE.Vector3(...c[1]),d=new THREE.Vector3(...c[3]),q=new THREE.Vector3().crossVectors(b.sub(a),d.sub(a)).normalize(),o=p.length/3;
    c.forEach((v,k)=>{p.push(...v);n.push(q.x,q.y,q.z);uv.push(...t[k]);});
    idx.push(o,o+1,o+2,o,o+2,o+3);
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1),3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export function sportPieces(make,makeNet) {
  const out={};
  for (const [name,build] of Object.entries(pieces)) {
    const m=new Model();
    build(m);
    out['sport.'+name]=make(m.build(),RANGE[name],!NOSHADOW.has(name));
  }
  for (const [name,build] of Object.entries(nets)) out['sport.'+name]=makeNet(sheetGeometry(build),NET_RANGE[name]);
  return out;
}
