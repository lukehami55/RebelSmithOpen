// Playground prototypes. Deck modules are 1.2 m between post centres; pieces that hang on a
// deck edge are built for a 1.2 m deck, start at z=0 (that edge) and run out along +z.
// Proportions follow catalogue equipment: 127 mm posts, 45 mm walls on moulded plastic, 32 mm rungs, coated decks.
import {observedPlayPieces} from './pieces-play-observed.js';
import * as THREE from 'three';
import {Model,METAL,PLASTIC,WOOD,CLOTH,DARK,MATTE,STONE} from './model.js';

const POST={s:1,m:METAL},DECK={s:2,m:MATTE},SLIDE={s:3,m:PLASTIC},ROOF={s:4,m:PLASTIC},PANEL={s:5,m:PLASTIC},ACCENT={s:6,m:PLASTIC},PIPE={s:6,m:METAL};
const STEEL={c:'#a9afb3',m:METAL},CHAIN={c:'#878d91',m:METAL},BLACK={c:'#1b1c1e',m:CLOTH},ROPE={c:'#1f3a5c',m:CLOTH},SAND={c:'#c9b58f',m:MATTE},TIMBER={c:'#8a6b48',m:WOOD},CONC={c:'#a8a298',m:STONE};
const ZINC={c:'#d6d5ce',m:1.3},BRIGHT={c:'#e3e1db',m:1.35},TUBE={c:'#d6d5ce',m:1.31},GRIP={s:6,m:1.2};
const H=1.2,HALF=.6,TAU=Math.PI*2;

const round=(w,h,r,n=3)=>{
  const out=[];
  for (const [cx,cy,a] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,1],[-w/2+r,-h/2+r,2],[w/2-r,-h/2+r,3]])
    for (let k=0;k<=n;k++) {const t=(a+k/n)*Math.PI/2;out.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}
  return out;
};
const ringOf=(cx,cy,r,n=12)=>Array.from({length:n},(_,i)=>[cx+Math.cos(i/n*TAU)*r,cy+Math.sin(i/n*TAU)*r]);
const move=(points,x,y)=>points.map(([a,b])=>[a+x,b+y]);

/** A moulded panel: thick rounded sheet with a raised frame, `holes` cut through. */
function moulded(m,w,h,x,y,z,paint,{holes=[],r=.08,depth=.045,ry=0,frame=paint}={}) {
  m.plate(round(w,h,r),depth,x,y,z,paint,{holes,ry});
  const n=round(w-.05,h-.05,r),c=n.map(([a,b])=>ry?[x+Math.sin(ry)*0,y+b,z-a]:[x+a,y+b,z]);
  m.tube(c,.032,frame,{n:5,steps:24,closed:true});
}
/** Clamp collar round a post. */
const clamp=(m,x,y,z,paint=STEEL)=>m.post(x,y-.035,z,.07,.078,paint,8);

const pieces={...observedPlayPieces,
  // Four posts one metre tall: scaled in y to deck height + 1.1, or to the eave of a roof.
  posts(m) {for (const x of [-HALF,HALF]) for (const z of [-HALF,HALF]) {
    m.bar([x,0,z],[x,.985,z],.0635,POST,10);
    m.bar([x,.965,z],[x,.985,z],.07,ACCENT,10);
    m.add(m.place(dome(.07),x,.985,z),ACCENT);
    m.bar([x,0,z],[x,.06,z],.079,DECK,9);
  }},
  deck(m) {
    m.plate(round(1.22,1.22,.05,2),.05,0,-.03,0,DECK,{rx:-Math.PI/2});
    for (const s of [-1,1]) {m.box(1.1,.12,.05,0,-.085,s*.585,DECK);m.box(.05,.12,1.1,s*.585,-.085,0,DECK);}
    // Vent slots read as perforated, coated steel from a child's height.
    const slots=[];
    for (let k=-5;k<=5;k++) for (let i=0;i<5;i++) {
      const x=(i-2)*.188+(k%2)*.026,z=k*.092;
      slots.push([[x-.067,-.003,z+.014],[x+.067,-.003,z+.014],[x+.067,-.003,z-.014],[x-.067,-.003,z-.014]]);
    }
    m.faces(slots,{c:'#26292c',m:DARK});
    for (const x of [-.5,.5]) for (const z of [-.5,.5]) m.disc(x,-.002,z,.023,STEEL,8);
    for (const x of [-HALF,HALF]) for (const z of [-HALF,HALF]) clamp(m,x,-.07,z,DECK);
  },
  rail(m) {
    m.bar([-.56,.98,0],[.56,.98,0],.03,POST,8);m.bar([-.56,.1,0],[.56,.1,0],.03,POST,8);
    for (let k=-4;k<=4;k++) m.bar([k*.115,.1,0],[k*.115,.98,0],.0155,PIPE,6);
    for (const s of [-1,1]) for (const y of [.1,.98]) clamp(m,s*.6,y,0);
  },
  panel(m) {
    const star=Array.from({length:10},(_,k)=>{const a=k/10*TAU+Math.PI/2,r=k%2?.085:.19;return [-.26+Math.cos(a)*r,.06+Math.sin(a)*r];});
    moulded(m,1.06,.92,0,.53,0,PANEL,{holes:[ringOf(.24,.08,.19,16),star]});
    // Bubble window and a turning gear.
    m.add(m.place(new THREE.SphereGeometry(.2,14,8,0,TAU,0,Math.PI/2),.24,.61,.0,Math.PI/2),{c:'#93a7ad',m:PLASTIC});
    m.plate(Array.from({length:16},(_,k)=>{const a=k/16*TAU,r=k%2?.085:.11;return [Math.cos(a)*r,Math.sin(a)*r];}),.05,-.02,.24,.02,ACCENT);
    m.plate(Array.from({length:16},(_,k)=>{const a=k/16*TAU,r=k%2?.06:.08;return [Math.cos(a)*r,Math.sin(a)*r];}),.05,.15,.2,.02,SLIDE);
    for (const s of [-1,1]) for (const y of [.2,.86]) clamp(m,s*.6,y,0);
  },
  // Counting beads on rods.
  beadPanel(m) {
    m.bar([-.56,.98,0],[.56,.98,0],.032,POST,8);m.bar([-.56,.1,0],[.56,.1,0],.032,POST,8);
    for (const y of [.3,.54,.78]) {m.bar([-.56,y,0],[.56,y,0],.014,STEEL,6);for (let k=0;k<6;k++) m.add(m.place(new THREE.CylinderGeometry(.075,.075,.1,10),-.44+k*.12+(k>2?.2:0),y,0,0,0,Math.PI/2),[ACCENT,SLIDE,PANEL][(k+Math.round(y*10))%3]);}
    for (const s of [-1,1]) for (const y of [.1,.98]) clamp(m,s*.6,y,0);
  },
  // Nine moulded tumblers on three vertical axles. Both sides carry the same game.
  panelTicTacToe(m) {
    for (const y of [.1,.98]) {
      m.bar([-.56,y,0],[.56,y,0],.032,POST,8);
      for (const s of [-1,1]) clamp(m,s*.6,y,0);
    }
    const ink=[];
    for (let i=0;i<3;i++) {
      const x=(i-1)*.326;
      m.bar([x,.1,0],[x,.98,0],.016,STEEL,6);
      for (let j=0;j<3;j++) {
        const y=.54+(1-j)*.27,mark=['XO ',' OX','X O'][j][i];
        m.plate(round(.27,.19,.045,1),.23,x,y,0,mark==='X'?SLIDE:mark==='O'?PANEL:ACCENT,{rx:-Math.PI/2});
        for (const s of [-1,1]) {
          const at=(u,v,d=.097)=>[x+s*u,y+v,s*d];
          if (mark==='X') for (const a of [-1,1]) {
            ink.push([[-.087,-.014],[.087,-.014],[.087,.014],[-.087,.014]].map(([u,v])=>at((u-a*v)*.707,(v+a*u)*.707,.098+a*.001)));
          }
          if (mark==='O') {
            const p=(k,r)=>at(Math.cos(k*TAU/10)*r,Math.sin(k*TAU/10)*r);
            for (let k=0;k<10;k++) ink.push([p(k,.074),p(k+1,.074),p(k+1,.046),p(k,.046)]);
          }
        }
      }
    }
    m.faces(ink,{c:'#22292d',m:MATTE});
  },
  // Entry hoop either side of an opening.
  arch(m) {
    const p=[];
    for (let k=0;k<=8;k++) {const t=k/8*Math.PI;p.push([Math.cos(t)*.43,.86+Math.sin(t)*.38,0]);}
    m.tube([[.43,.02,0],...p,[-.43,.02,0]],.03,PIPE,{n:7,steps:20});
    for (const s of [-1,1]) for (const y of [.15,.62]) m.bar([s*.43,y,0],[s*.56,y,0],.022,PIPE,6);
  },
  roofPeak(m) {
    const top=[0,.72,0],e=.9,c=[[-e,0,-e],[e,0,-e],[e,0,e],[-e,0,e]];
    for (let k=0;k<4;k++) {
      const a=c[k],b=c[(k+1)%4],rows=[];
      for (let i=0;i<=5;i++) {
        const t=i/5,y=.72*Math.pow(t,.78),row=[];
        for (let j=0;j<=4;j++) {const s=j/4,sag=.035*Math.sin(s*Math.PI)*(1-t);row.push([(a[0]+(b[0]-a[0])*s)*(1-t),y-sag,(a[2]+(b[2]-a[2])*s)*(1-t)]);}
        rows.push(row);
      }
      m.sheet(rows,.045,ROOF);
      // Rolled eave and a rib on each hip.
      m.bar(a,b,.036,ROOF,7);
      m.tube(rows.map(r=>[r[0][0]*1.01,r[0][1]+.015,r[0][2]*1.01]),.03,ACCENT,{n:6,steps:10});
    }
    m.lathe([[.16,.66],[.17,.7],[.09,.76],[.1,.84],[.05,.92],[0,.93]],ACCENT,14);
    for (const s of [-1,1]) {m.bar([-.6,-.02,s*.6],[.6,-.02,s*.6],.032,POST,7);m.bar([s*.6,-.02,-.6],[s*.6,-.02,.6],.032,POST,7);}
  },
  roofBarrel(m) {
    const rows=[];
    for (let i=0;i<=12;i++) {const t=Math.PI*(i/12);rows.push([.88,.44,0,-.44,-.88].map(x=>[x,Math.sin(t)*.56,Math.cos(t)*.84]));}
    m.sheet(rows,.045,ROOF);
    for (const x of [-.88,-.3,.3,.88]) m.tube(Array.from({length:11},(_,i)=>{const t=Math.PI*(i/10);return [x,Math.sin(t)*.58,Math.cos(t)*.86];}),.032,x*x>.5?ACCENT:ROOF,{n:6,steps:18});
    for (const s of [-1,1]) m.plate([[-.78,0],...Array.from({length:9},(_,i)=>{const t=Math.PI*(1-(i+1)/10);return [Math.cos(t)*.78,Math.sin(t)*.52];}),[.78,0]],.04,s*.74,0,0,PANEL,{ry:Math.PI/2,holes:[ringOf(0,.24,.12,12)]});
    for (const s of [-1,1]) m.bar([-.6,-.02,s*.6],[.6,-.02,s*.6],.032,POST,7);
  },
  // Flat leaf of perforated sheet on one mast: what newer sets carry.
  roofLeaf(m) {
    const n=9,rows=[];
    for (let i=0;i<=n;i++) {const t=i/n*2-1,w=.92*Math.sqrt(Math.max(.02,1-t*t*.72));rows.push([1,.5,0,-.5,-1].map(q=>[q*w,.28+.16*t-.1*q*q,t*1.02]));}
    m.sheet(rows,.04,ROOF);
    m.tube(rows.map(r=>[r[2][0],r[2][1]-.06,r[2][2]]),.04,POST,{n:7,steps:12});
    for (const [x,z] of [[-.6,-.6],[.6,.6],[-.6,.6],[.6,-.6]]) m.bar([x,-.02,z],[x*.12,.22+z*.12,z*.75],.03,POST,6);
  },
  slideStraight(m) {slide(m,0);hood(m,0,.58);},
  slideDouble(m) {slide(m,-.31);slide(m,.31);hood(m,0,1.1);},
  // Rolling bed with waves.
  slideWave(m) {slide(m,0,[[0,H],[.22,H-.01],[.42,H-.13],[.75,.86],[1.0,.8],[1.35,.58],[1.75,.31],[2.1,.27],[2.45,.25]]);hood(m,0,.58);},
  slideSpiral(m) {
    const rows=[],R=.74,turns=1.18;
    for (let i=0;i<=30;i++) {
      const t=i/30,a=-Math.PI/2+t*turns*TAU,y=H-.02-(H-.36)*Math.min(1,t*1.04),row=[];
      for (const [r,h] of [[R+.4,.27],[R+.41,.2],[R+.35,.05],[R+.14,0],[R-.14,0],[R-.33,.05],[R-.38,.18],[R-.37,.23]]) row.push([r*Math.cos(a),y+h,.97+r*Math.sin(a)*.98]);
      rows.push(row);
    }
    m.sheet(rows,.04,SLIDE);
    for (const r of [[R+.405,.27],[R-.375,.23]]) m.tube(rows.map((_,i)=>{const t=i/30,a=-Math.PI/2+t*turns*TAU,y=H-.02-(H-.36)*Math.min(1,t*1.04);return [r[0]*Math.cos(a),y+r[1],.97+r[0]*Math.sin(a)*.98];}),.03,SLIDE,{n:6,steps:40});
    m.post(0,0,.97,H+.95,.0635,POST,10);m.add(m.place(dome(.07),0,H+.95,.97),ACCENT);
    for (const t of [.2,.45,.7,.92]) {const a=-Math.PI/2+t*turns*TAU,y=H-.08-(H-.36)*t;m.bar([0,y,.97],[Math.cos(a)*R,y,.97+Math.sin(a)*R],.028,STEEL,6);clamp(m,0,y,.97);}
    const a=-Math.PI/2+turns*TAU;
    m.post(Math.cos(a)*(R+.1),0,.97+Math.sin(a)*(R+.1),.33,.05,POST,8);
    hood(m,0,.6);
  },
  slideTube(m) {
    const ring=(x,y,z,tilt,r=.4)=>Array.from({length:15},(_,k)=>{const a=-k/14*TAU;return [x+Math.cos(a)*r,y+Math.sin(a)*r*Math.cos(tilt),z+Math.sin(a)*r*Math.sin(tilt)];});
    const path=[[0,H+.4,0,0],[0,H+.38,.28,.15],[0,H+.2,.62,.5],[0,.97,1.15,.62],[0,.64,1.75,.5],[0,.52,2.2,.12],[0,.52,2.55,0]];
    m.sheet(path.map(([x,y,z,t])=>ring(x,y,z,t)),.035,SLIDE);
    // Bolted flanges between sections, a flared mouth.
    for (const i of [1,2,3,4,5]) {
      const [,y,z,t]=path[i];
      m.add(m.place(new THREE.TorusGeometry(.425,.035,5,16),0,y,z,t),ACCENT);
      for (let k=0;k<8;k++) {
        const a=k*TAU/8,u=.452*Math.sin(a);
        m.add(m.place(new THREE.OctahedronGeometry(.021),.452*Math.cos(a),y+u*Math.cos(t),z+u*Math.sin(t),t),STEEL);
      }
    }
    m.add(m.place(new THREE.TorusGeometry(.43,.045,7,22),0,.52,2.55),SLIDE);
    moulded(m,1.08,1.0,0,.58+H-.06,-.02,PANEL,{holes:[ringOf(0,.0,.4,18)]});
    m.post(0,0,1.5,.36,.055,POST,8);m.post(0,0,2.3,.16,.05,POST,8);
  },
  stairs(m) {
    for (let k=0;k<5;k++) {m.plate(round(.94,.29,.03,1),.05,0,H-.2-k*.2,.15+k*.26,DECK,{rx:-Math.PI/2});m.box(.9,.15,.012,0,H-.29-k*.2,.03+k*.26,{c:'#26292c',m:DARK});}
    for (const s of [-1,1]) {
      m.beam([s*.48,H-.12,.02],[s*.48,.1,1.4],.035,.2,POST);
      m.tube([[s*.5,H+.9,0],[s*.5,H+.78,.14],[s*.5,1.02,1.26],[s*.5,.74,1.44],[s*.5,0,1.46]],.03,GRIP,{n:7,steps:16});
      for (const z of [.42,.9]) m.bar([s*.5,H+.05-z*.82,z],[s*.5,H+.86-z*.82,z],.02,PIPE,6);
      m.bar([s*.5,H+.42,.05],[s*.5,.48,1.44],.022,PIPE,6);
    }
  },
  // Moulded rock wall with holds.
  climbWall(m) {
    const rows=[],bump=(x,y)=>.035*Math.sin(x*9+y*5)+.03*Math.sin(y*11-x*4);
    for (let i=0;i<=8;i++) {const y=i/8*1.3,half=y>1?.54-(y-1)*.35:.54;rows.push([1,.5,0,-.5,-1].map(q=>[q*half,y*.945,.44-y*.343+(q*q<1?bump(q,y):0)]));}
    m.sheet(rows,.07,PANEL);
    const spots=[[-.34,.2],[.06,.14],[.36,.3],[-.16,.42],[.2,.52],[-.38,.62],[.02,.72],[.38,.8],[-.2,.92],[.16,1.04]];
    spots.forEach(([x,y],i)=>m.add(m.place(new THREE.IcosahedronGeometry(.075,0),x,y*.944,.44-y*.343+.05),[ACCENT,ROOF,SLIDE][i%3]));
    for (const s of [-1,1]) m.tube([[s*.4,1.1,.1],[s*.4,1.5,.14],[s*.4,1.62,.02]],.026,PIPE,{n:6,steps:8});
  },
  climbNet(m) {
    for (const s of [-1,1]) m.tube([[s*.5,0,1.02],[s*.5,.6,.62],[s*.5,H+.02,.06],[s*.5,H+.7,.0]],.045,POST,{n:8,steps:14});
    const at=(x,t)=>[x,t*H,1-.93*t];
    for (let k=1;k<=6;k++) m.bar(at(-.5,k/6.5),at(.5,k/6.5),.018,ROPE,5);
    for (let k=-2;k<=2;k++) m.bar(at(k*.17,.0),at(k*.17,1),.018,ROPE,5);
    for (let k=1;k<=6;k++) for (let q=-2;q<=2;q++) {const p=at(q*.17,k/6.5);m.ball(p[0],p[1],p[2],.03,{c:'#12161b',m:PLASTIC},6,4);}
  },
  climbArch(m) {
    const side=s=>[[s*.38,0,1.25],[s*.38,.7,1.12],[s*.38,1.12,.72],[s*.38,H+.12,.3],[s*.38,H+.02,.02]];
    for (const s of [-1,1]) {m.tube(side(s),.036,PIPE,{n:8,steps:18});m.tube([[s*.42,.5,1.28],[s*.42,1.2,1.05],[s*.42,1.78,.4],[s*.42,1.9,.02]],.024,PIPE,{n:6,steps:12});}
    for (const [y,z] of [[.22,1.22],[.46,1.17],[.7,1.1],[.92,.97],[1.1,.76],[1.22,.5],[1.28,.26]]) m.bar([-.38,y,z],[.38,y,z],.028,PIPE,7);
  },
  // Balance pods stepping up to the deck.
  podSteps(m) {
    for (const [x,h,z] of [[.2,.25,1.55],[-.2,.5,1.15],[.18,.75,.75],[-.1,1.0,.36]]) {m.post(x,0,z,h-.06,.055,POST,9);m.lathe([[.05,h-.09],[.2,h-.06],[.21,h-.02],[.17,h],[0,h]],ACCENT,14,x,0,z);}
    for (const s of [-1,1]) m.tube([[s*.52,0,1.6],[s*.52,1.0,1.5],[s*.52,H+.75,.5],[s*.52,H+.7,.0]],.03,PIPE,{n:7,steps:14});
  },
  firePole(m) {
    m.bar([0,0,.6],[0,H+1.12,.6],.03,STEEL,9,true);
    m.tube([[0,H+1.1,.6],[0,H+1.05,.22],[0,H+1.0,0]],.03,STEEL,{n:8,steps:9});
    // Spiral of rungs round it.
    const coil=[];
    for (let k=0;k<=26;k++) {const a=k/26*TAU*2.2;coil.push([Math.cos(a)*.26,.15+k/26*(H+.3),.6+Math.sin(a)*.26]);}
    m.tube(coil,.022,PIPE,{n:6,steps:46});
  },
  // Deck to deck, 1.2 m clear span between post lines.
  bridge(m) {
    for (let k=0;k<8;k++) {const z=-.525+k*.15,d=-.1*(1-(z/.6)**2);m.box(.9,.05,.125,0,d-.025,z,DECK);}
    for (const s of [-1,1]) {
      const y=z=>.95-.1*(1-(z/.6)**2);
      m.tube([[s*.5,y(-.6),-.6],[s*.5,y(0),0],[s*.5,y(.6),.6]],.03,POST,{n:7,steps:9});
      m.tube([[s*.47,-.03,-.6],[s*.47,-.14,0],[s*.47,-.03,.6]],.026,POST,{n:7,steps:9});
      for (let k=-4;k<=4;k++) {const z=k*.13;m.bar([s*.48,-.1*(1-(z/.6)**2),z],[s*.5,y(z),z],.0145,POST,5);}
    }
  },
  // Crawl tunnel between decks.
  tunnel(m) {
    const ring=z=>Array.from({length:17},(_,k)=>{const a=-k/16*TAU;return [Math.cos(a)*.42,.46+Math.sin(a)*.42,z];});
    m.sheet([ring(-.6),ring(-.2),ring(.2),ring(.6)],.035,SLIDE);
    for (const z of [-.58,0,.58]) m.add(m.place(new THREE.TorusGeometry(.44,.032,6,22),0,.46,z),ACCENT);
    for (const s of [-1,1]) m.add(m.place(new THREE.CircleGeometry(.14,14),s*.43,.5,-.3,0,s*Math.PI/2),{c:'#1c2226',m:DARK});
    m.box(.5,.06,1.2,0,-.02,0,DECK);
  },
  monkeyBars(m) {
    for (const z of [-1.5,1.5]) for (const s of [-1,1]) {m.post(s*.5,0,z,2.28,.0635,POST,10);m.add(m.place(dome(.07),s*.5,2.28,z),ACCENT);}
    for (const z of [-1.5,1.5]) for (const y of [.35,.75,1.15]) m.bar([-.5,y,z],[.5,y,z],.026,GRIP,7);
    for (const s of [-1,1]) m.tube([[s*.5,2.12,-1.56],[s*.5,2.22,-.75],[s*.5,2.25,0],[s*.5,2.22,.75],[s*.5,2.12,1.56]],.036,PIPE,{n:8,steps:16});
    for (let k=-4;k<=4;k++) m.bar([-.5,2.25-.008*k*k,k*.3],[.5,2.25-.008*k*k,k*.3],.022,STEEL,7);
  },
  // Two belt seats under a 3.4 m beam along x; neighbouring bays share the end frame position.
  swingPipe(m) {pipeSwings(m,false);},
  swingPipeEnd(m) {pipeSwings(m,true);},
  steelSlide,
  swingBay(m) {swing(m,false);},
  swingToddler(m) {swing(m,true);},
  // Basket swing on an arch.
  basketSwing(m) {
    for (const s of [-1,1]) m.tube([[s*1.7,0,-1.0],[s*1.62,1.5,-.4],[s*1.5,2.5,0],[s*1.62,1.5,.4],[s*1.7,0,1.0]],.055,POST,{n:8,steps:20});
    m.bar([-1.5,2.5,0],[1.5,2.5,0],.06,POST,10,true);
    m.torus(0,.55,.06,.56,.06,BLACK,{n:7,m:26});
    for (let k=0;k<7;k++) {const x=-.48+k*.16,h=Math.sqrt(.31-x*x);m.bar([x,.54,.06-h],[x,.54,.06+h],.011,ROPE,4);m.bar([-h,.53,.06+x],[h,.53,.06+x],.011,ROPE,4);}
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) m.bar([a*.39,.58,.06+b*.39],[a*.62,2.44,0],.014,CHAIN,5);
  },
  dome(m) {
    const R=1.75,rings=[0,.42,.78,1.12,1.42],pts=[];
    const at=(phi,k,n,o)=>[R*Math.sin(phi)*Math.cos((k+o)/n*TAU),Math.max(0,R*Math.cos(phi)-.2),R*Math.sin(phi)*Math.sin((k+o)/n*TAU)];
    rings.forEach((phi,i)=>{pts.push(i===0?[[0,R-.2,0]]:Array.from({length:8},(_,k)=>at(phi,k,8,i%2*.5)));});
    const bar=(a,b)=>m.bar(a,b,.024,PIPE,6);
    for (let i=1;i<pts.length;i++) for (let k=0;k<8;k++) {
      if (i<pts.length-1) bar(pts[i][k],pts[i][(k+1)%8]);
      if (i===1) {if (k%2===0) bar(pts[0][0],pts[1][k]);} else {bar(pts[i][k],pts[i-1][k]);bar(pts[i][k],pts[i-1][(k+(i%2?1:7))%8]);}
    }
    for (let k=0;k<8;k++) {const p=pts[4][k];m.bar(p,[p[0]*1.01,0,p[2]*1.01],.026,PIPE,6);m.ball(...pts[2][k],.05,POST,7,5);}
    m.ball(0,R-.2,0,.075,ACCENT,9,6);
  },
  netTower(m) {
    const top=[0,3.9,0],n=6,foot=2.0;
    m.post(0,0,0,3.95,.085,POST,12);m.lathe([[.13,3.92],[.14,3.98],[.06,4.1],[0,4.12]],ACCENT,14);
    const at=(t,k)=>{const a=k/n*TAU,r=foot*(1-t)+.1*t;return [r*Math.cos(a),.05+t*3.75,r*Math.sin(a)];};
    for (let k=0;k<n;k++) {
      m.bar(at(0,k),top,.022,ROPE,6);
      for (const t of [.1,.22,.34,.46,.58,.7,.82]) {m.bar(at(t,k),at(t,k+1),.016,ROPE,4);if (t<.6) m.ball(...at(t,k),.035,{c:'#12161b',m:PLASTIC},6,4);}
      for (const t of [.1,.34,.58]) m.bar(at(t,k),[0,.2+t*3.4,0],.015,ROPE,4);
      const p=at(0,k);
      m.post(p[0],-.05,p[2],.22,.075,POST,9);
    }
  },
  spinner(m) {
    m.lathe([[0,.18],[1.0,.18],[1.07,.21],[1.1,.26],[1.07,.31],[1.0,.33],[0,.33]],SLIDE,28);
    m.lathe([[.32,0],[.32,.18]],POST,14);
    for (let k=0;k<6;k++) m.box(.5,.006,.02,Math.cos(k*1.047)*.66,.333,Math.sin(k*1.047)*.66,{c:'#26292c',m:DARK},{ry:-k*1.047});
    for (let k=0;k<4;k++) {
      const a=k/4*TAU,c=Math.cos(a),s=Math.sin(a);
      m.tube([[c*.2,.33,s*.2],[c*.24,1.0,s*.24],[c*.6,1.07,s*.6],[c*.93,.84,s*.93],[c*.97,.33,s*.97]],.03,PIPE,{n:7,steps:14});
    }
    m.post(0,.33,0,.68,.07,POST,10);m.add(m.place(dome(.075),0,1.01,0),ACCENT);
  },
  springRider(m) {
    const coil=[];
    for (let k=0;k<=30;k++) {const a=k/30*Math.PI*8;coil.push([Math.cos(a)*.12,.03+k/30*.34,Math.sin(a)*.12]);}
    m.tube(coil,.026,{c:'#2a2c2f',m:METAL},{n:5,steps:52});
    m.post(0,0,0,.03,.22,STEEL,12);
    m.box(.26,.05,.72,0,.39,0,PANEL);
    const body=[[-.5,.38],[.28,.38],[.42,.5],[.55,.55],[.64,.7],[.57,.93],[.4,1.02],[.22,.9],[.1,.68],[-.2,.62],[-.38,.75],[-.57,.74],[-.53,.52]];
    for (const s of [-1,1]) m.plate(body,.05,s*.13,0,0,SLIDE,{ry:-Math.PI/2});
    for (const s of [-1,1]) {
      m.plate([[.26,.9],[.26,1.08],[.4,.985]],.038,s*.13,0,0,SLIDE,{ry:-Math.PI/2});
      for (const [x,y,z,r,paint] of [[.158,.859,.46,.058,'#f7f4da'],[.162,.86,.473,.032,'#171b23'],[.158,.725,.565,.019,'#784331']]) {
        m.add(m.place(new THREE.CircleGeometry(r,8),s*x,y,z,0,s*Math.PI/2),paint);
      }
    }
    m.plate(round(.3,.34,.08),.06,0,.66,-.1,ACCENT,{rx:-Math.PI/2});
    m.plate([[-.5,.5],[-.32,.5],[-.4,.72],[-.55,.7]],.2,0,.14,0,SLIDE,{ry:-Math.PI/2});
    m.bar([-.28,.84,.24],[.28,.84,.24],.024,PIPE,8,true);m.bar([-.26,.47,.14],[.26,.47,.14],.024,PIPE,8,true);
  },
  seesaw(m) {
    for (const s of [-1,1]) m.bar([s*.26,0,0],[s*.07,.62,0],.05,POST,9);
    m.bar([-.18,.62,0],[.18,.62,0],.065,POST,10,true);
    const y=z=>.66+z*.1;
    m.beam([0,y(-1.6),-1.6],[0,y(1.6),1.6],.12,.1,ACCENT);
    for (const s of [-1,1]) {
      m.plate(round(.34,.36,.09),.06,0,y(s*1.44)+.08,s*1.44,SLIDE,{rx:-Math.PI/2});
      m.tube([[-.2,y(s*1.16)+.02,s*1.14],[-.2,y(s*1.16)+.34,s*1.14],[.2,y(s*1.16)+.34,s*1.14],[.2,y(s*1.16)+.02,s*1.14]],.024,PIPE,{n:7,steps:14});
      m.bar([0,y(s*1.5)-.05,s*1.5],[0,y(s*1.5)-.24,s*1.5],.07,BLACK,8,true);
    }
  },
  balanceBeam(m) {
    for (const z of [-1.15,0,1.15]) m.post(0,0,z,.28,.0635,POST,9);
    m.tube([[-.12,.32,-1.3],[.16,.32,-.5],[-.16,.32,.5],[.12,.32,1.3]],.085,ACCENT,{n:8,steps:20});
  },
  // Boulder to climb on.
  boulder(m) {
    const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;
    for (let k=0;k<p.count;k++) {const x=p.getX(k),y=p.getY(k),z=p.getZ(k),d=1+.13*Math.sin(x*3.1+y*2.3)+.1*Math.sin(z*4.2-y*3.7)+.06*Math.sin(x*7.1+z*6.3);p.setXYZ(k,x*d*.95,Math.max(-.1,y*d*.72+.42),z*d*.78);}
    // Blend the original rounded normals with the mould's facets. Each
    // climbing hold is centred on a face of the deformed rock.
    const radial=g.attributes.normal;
    g.deleteAttribute('normal');g.computeVertexNormals();
    const n=g.attributes.normal,v=new THREE.Vector3(),a=new THREE.Vector3();
    for (let k=0;k<p.count;k++) {
      v.fromBufferAttribute(radial,k).multiplyScalar(.68).addScaledVector(a.fromBufferAttribute(n,k),.32).normalize();
      n.setXYZ(k,v.x,v.y,v.z);
    }
    m.add(g,{c:'#8d867a',m:STONE});
    for (const target of [[.5,.55,.66],[.1,.85,.72],[-.35,.5,.74],[-.75,.75,.35],[.82,.8,.12]]) {
      const aim=new THREE.Vector3(...target),seat=new THREE.Vector3();
      let best=Infinity;
      for (let k=0;k<p.count;k+=3) {
        v.fromBufferAttribute(p,k).add(a.fromBufferAttribute(p,k+1)).add(a.fromBufferAttribute(p,k+2)).multiplyScalar(1/3);
        const d=v.distanceToSquared(aim);
        if (d<best) {best=d;seat.copy(v);}
      }
      m.add(m.place(new THREE.IcosahedronGeometry(.09,0),seat.x,seat.y,seat.z),ACCENT);
    }
  },
  // 1 m unit, scaled to its plan size.
  sandbox(m) {
    for (const s of [-1,1]) {m.box(1.06,.3,.07,0,.13,s*.5,TIMBER);m.box(.07,.3,1,s*.5,.13,0,TIMBER);}
    m.box(1.1,.03,.12,0,.29,.49,TIMBER).box(1.1,.03,.12,0,.29,-.49,TIMBER).box(.12,.03,1,.49,.288,0,TIMBER).box(.12,.03,1,-.49,.288,0,TIMBER);
    m.box(.96,.02,.96,0,.16,0,SAND);
  },
  playHouse(m) {
    for (const x of [-.8,.8]) for (const z of [-.64,.64]) m.post(x,0,z,1.5,.0635,POST,9);
    moulded(m,1.5,.82,0,.5,-.64,PANEL,{holes:[ringOf(-.35,.06,.18,14),move(round(.36,.36,.05),.35,.06)]});
    for (const s of [-1,1]) m.plate(round(1.18,.82,.06,2),.045,s*.8,.5,0,PANEL,{ry:Math.PI/2,holes:[ringOf(0,.08,.2,14)]});
    m.plate(round(1.5,.34,.05,2),.05,0,.68,.6,ACCENT,{rx:-Math.PI/2});
    const roof=(a,b)=>m.sheet([[[a,1.42,-.88],[b,2.08,-.88]],[[a,1.42,0],[b,2.06,0]],[[a,1.42,.88],[b,2.08,.88]]],.05,ROOF);
    roof(1.04,0);m.sheet([[[0,2.08,-.88],[-1.04,1.42,-.88]],[[0,2.06,0],[-1.04,1.42,0]],[[0,2.08,.88],[-1.04,1.42,.88]]],.05,ROOF);
    m.bar([0,2.09,-.9],[0,2.09,.9],.045,ACCENT,8,true);
    m.plate([[-.8,1.5],[.8,1.5],[0,2.02]],.04,0,0,-.62,PANEL,{holes:[ringOf(0,1.68,.11,12)]});
  },
  // Talk tube, chimes and drums on a post.
  music(m) {
    for (const s of [-1,1]) m.post(s*.62,0,0,1.35,.055,POST,9);
    m.bar([-.62,1.3,0],[.62,1.3,0],.04,POST,8,true);m.bar([-.62,.45,0],[.62,.45,0],.03,POST,8);
    for (let k=0;k<7;k++) m.bar([-.48+k*.16,1.24,0],[-.48+k*.16,1.1-.07*k,0],.045,[ACCENT,SLIDE,ROOF][k%3],9,true);
  },
  // Tensioned square sail on four posts, 6 m across.
  shadeSail(m) {
    const e=3,hi=3.7,lo=3.0,rows=[];
    for (const [x,z,h] of [[-e,-e,hi],[e,-e,lo],[e,e,hi],[-e,e,lo]]) {m.bar([x*1.06,0,z*1.06],[x,h+.1,z],.1,POST,11,true);m.post(x*1.06,0,z*1.06,.12,.2,CONC,12);}
    for (let i=0;i<=10;i++) {
      const row=[],v=i/10;
      for (let j=0;j<=10;j++) {
        const u=1-j/10,pull=.42*(4*u*(1-u))*((v-.5)*2)**2*Math.sign(.5-v),pulU=.42*(4*v*(1-v))*((u-.5)*2)**2*Math.sign(.5-u);
        const h=(1-u)*(1-v)*hi+u*(1-v)*lo+u*v*hi+(1-u)*v*lo;
        row.push([-e+2*e*u+pulU,h-.16*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),-e+2*e*v+pull]);
      }
      rows.push(row);
    }
    m.sheet(rows,.014,{s:4,m:CLOTH});
  },
  ruleSign(m) {
    for (const s of [-1,1]) {m.post(s*.46,0,0,1.8,.0635,POST,9);m.add(m.place(dome(.07),s*.46,1.8,0),ACCENT);}
    m.plate(round(.98,.78,.06,2),.04,0,1.32,0,PANEL);
    m.plate(round(.84,.52,.03,1),.048,0,1.25,0,{c:'#ece8dc',m:MATTE});
    m.box(.74,.08,.049,0,1.6,0,ACCENT);
    for (let k=0;k<5;k++) m.box(.64-k%2*.12,.018,.052,-.04+k%2*-.05,1.44-k*.085,0,{c:'#4b5358',m:MATTE});
  },
  // Half ramp over the border: 1.5 m wide, falls along +z.
  ramp(m) {
    m.plate([[-.9,-.02],[.9,-.02],[-.75,.17],[-.9,.17]],1.5,0,0,0,CONC,{ry:-Math.PI/2});
    for (const s of [-1,1]) m.box(.07,.12,1.7,s*.76,.1,0,{c:'#3c4044',m:MATTE});
  },
  // Splash pad sprays; the water itself is thin translucent-looking strands of pale plastic.
  sprayArch(m) {
    const p=[];
    for (let k=0;k<=12;k++) {const t=k/12*Math.PI;p.push([Math.cos(t)*1.1,1.25+Math.sin(t)*1.0,0]);}
    m.tube([[1.1,0,0],...p,[-1.1,0,0]],.075,PIPE,{n:9,steps:34});
    for (let k=1;k<8;k++) {const t=k/8*Math.PI,x=Math.cos(t)*1.04,y=1.25+Math.sin(t)*.94;m.bar([x,y,0],[x*.96,.03,.12],.006,{c:'#cfe2ea',m:PLASTIC},3);}
  },
  sprayPost(m) {m.lathe([[.14,0],[.12,.1],[.08,.3],[.075,1.5],[.13,1.58],[.12,1.68],[0,1.72]],PIPE,12);for (let k=0;k<6;k++) {const a=k/6*TAU,c=Math.cos(a),s=Math.sin(a);m.tube([[c*.12,1.62,s*.12],[c*.5,1.75,s*.5],[c*.85,1.1,s*.85],[c*1.0,.02,s*1.0]],.006,{c:'#cfe2ea',m:PLASTIC},{n:3,steps:8});}},
  sprayFlower(m) {
    m.tube([[0,0,0],[.06,.9,0],[-.05,1.7,0],[.05,2.15,0]],.06,{c:'#3f8d4b',m:PLASTIC},{n:8,steps:14});
    for (let k=0;k<6;k++) {const a=k/6*TAU;m.add(m.place(new THREE.SphereGeometry(.26,9,6),.05+Math.cos(a)*.34,2.22,Math.sin(a)*.34),k%2?SLIDE:ACCENT);}
    m.ball(.05,2.28,0,.2,{c:'#e9c126',m:PLASTIC},10,6,.7);
    for (let k=0;k<5;k++) {const a=k/5*TAU;m.bar([.05+Math.cos(a)*.3,2.1,Math.sin(a)*.3],[.05+Math.cos(a)*.42,.02,Math.sin(a)*.42],.006,{c:'#cfe2ea',m:PLASTIC},3);}
  },
  sprayBucket(m) {
    m.post(-.9,0,0,3.6,.1,POST,11);m.tube([[-.9,3.4,0],[-.6,3.7,0],[0,3.75,0],[.5,3.6,0]],.07,PIPE,{n:8,steps:12});
    m.lathe([[.0,2.5],[.36,2.5],[.5,3.1],[.52,3.14],[.47,3.14],[.36,2.62],[0,2.6]],SLIDE,18,.35,0,0);
    m.torus(.35,3.12,0,.51,.03,ACCENT,{n:5,m:22});
    for (const s of [-1,1]) m.bar([.35,3.1,s*.5],[.35,3.62,s*.12],.02,STEEL,6);
  },
};

// Two crossed ribbons per chain. uv.x is signed distance from the centre,
// in metres. The two orientations show alternate links to the piece shader.
function chain(m,x,top,bottom,sway) {
  for (const front of [true,false]) {
    const point=(t,d)=>[x+(front?d:0),t?bottom:top,sway*t+(front?0:d)];
    const q=[point(0,-.013),point(1,-.013),point(1,.013),point(0,.013)];
    m.faces([q,q.slice().reverse()],{c:'#737a7d',m:front?1.4:1.45});
    const uv=m.parts.at(-1).attributes.uv;
    for (let i=0;i<8;i++) uv.setX(i,i<2 || i>5?-.013:.013);
  }
}

function seat(m,x,sway,toddler,T) {
  const w=toddler?.21:.25,h=toddler?.77:.65;
  for (const s of [-1,1]) {
    const X=x+s*w;
    m.post(X,T-.14,0,.1,.03,STEEL,7);
    chain(m,X,T-.13,h+.105,sway);
    const turn=[[.009,.092],[.017,.112],[0,.127],[-.019,.115],[-.014,.088],[.016,.046],[.018,.018],[0,.004],[-.017,.021],[-.011,.044]];
    m.tube(turn.map(([dx,dy])=>[X+s*dx,h+dy,sway]),.006,STEEL,{n:3,steps:12});
    m.bar([X,h+.02,sway-.036],[X,h+.02,sway+.036],.013,CHAIN,6,true);
  }
  if (toddler) {
    // A rolled top, wraparound back and a centre strap leave two open leg holes.
    const arc=(y,r,n,start=0,turn=TAU)=>Array.from({length:n+1},(_,k)=>{
      const a=start-k/n*turn;
      return [x+Math.cos(a)*r,y,sway+Math.sin(a)*r*.86];
    });
    m.sheet([arc(.83,.21,16),arc(.81,.225,16),arc(.71,.217,16)],.018,BLACK);
    m.sheet([arc(.72,.217,12,.45,Math.PI+.9),arc(.55,.198,12,.45,Math.PI+.9),arc(.48,.175,12,.45,Math.PI+.9)],.018,BLACK);
    m.plate(round(.36,.30,.13,3),.035,x,.485,sway,BLACK,{rx:-Math.PI/2});
    m.beam([x,.48,sway+.13],[x,.74,sway+.18],.06,.024,BLACK);
    for (const s of [-1,1]) m.bar([x+s*.21,.76,sway],[x+s*.23,.76,sway],.024,STEEL,7,true);
  } else {
    // The rolled belt curls up under the pin. Its sunward side is polished by use.
    const rows=[];
    for (let i=-5;i<=5;i++) {
      const a=i*Math.PI/10,u=x+.25*Math.sin(a),y=h+.021-.193*Math.cos(a);
      rows.push([[u,y,sway-.079],[u,y-.008,sway],[u,y,sway+.079]]);
    }
    m.sheet(rows,.014,BLACK,{inner:{c:'#41474a',m:4.3},ends:true});
  }
}

function swing(m,toddler) {
  const L=1.7,T=2.45;
  m.bar([-L,T,0],[L,T,0],.06,POST,11,true);
  for (const s of [-1,1]) {
    for (const z of [-1,1]) {m.bar([s*L,T,0],[s*(L+.02),0,z*1.08],.052,POST,9);m.post(s*(L+.02),0,z*1.08,.05,.11,CONC,9);}
    m.ball(s*L,T,0,.1,ACCENT,10,7);
    seat(m,s*.8,s===1?-.06:.1,toddler,T);
  }
}

// Bent galvanized tubing, one pair of stays between bays. Both lengths use
// the same 3.4 m bay centres and clearances as the coloured A frames.
function pipeSwings(m,last) {
  const T=2.51,L=1.7;
  m.bar([-L,T,0],[L,T,0],.031,TUBE,8,true);
  for (let i=0;i<=(last?1:0);i++) {
    const x=i*3.4-L;
    for (const s of [-1,1]) {
      const foot=x+(i===0?-.047:.047);
      m.tube([[x,T,0],[x,T-.12,s*.16],[x,T-.32,s*.27],[foot,.04,s*1.04]],.03,TUBE,{n:6,steps:7});
      m.post(foot,0,s*1.04,.07,.063,CONC,6);
    }
    m.bar([x-.056,T,0],[x+.056,T,0],.047,CHAIN,6,true);
    if (!i) for (const s of [-1,1]) seat(m,s*.8,.076*Math.sin((last?2.1:0)+s),false,T);
  }
}

// A folded sheet chute with a level runout, rolled edges, joint strips,
// a landing reached by an open rung ladder and two splayed pairs of stays.
function steelSlide(m) {
  const path=[[0,2.16],[.35,2.16],[.63,2.07],[2.89,.59],[3.34,.36],[3.76,.28],[4.18,.27]];
  const rows=path.map(([z,y])=>[[.325,y+.117,z],[.3,y+.02,z],[.27,y,z],[-.27,y,z],[-.3,y+.02,z],[-.325,y+.117,z]]);
  m.sheet(rows,.012,ZINC,{inner:BRIGHT,ends:true});
  m.box(.65,.045,.61,0,2.135,-.3,ZINC);
  for (const k of [1,5]) m.bar(rows[k][2],rows[k][3],.007,CHAIN,5);
  for (const s of [-1,1]) {
    const x=s*.315;
    m.tube(rows.map(r=>r[s===1?0:5]),.016,BRIGHT,{n:5,steps:12});
    m.tube([[x,0,-1.59],[x,2.16,-.6],[x,2.77,-.29],[x,2.86,.03],[x,2.66,.28],[x,2.24,.32]],.026,TUBE,{n:6,steps:16});
    m.bar([x,0,-.13],[x,2.16,-.13],.032,TUBE,7);
    m.bar([x,0,.83],[x,1.95,-.13],.019,TUBE,6);
    m.bar([x,.12,-.13],[x,1.57,1.35],.018,TUBE,5);
    m.bar([x,0,3.54],[x,.32,3.54],.024,TUBE,6);
  }
  for (let k=1;k<9;k++) {
    const z=-1.59+.99*k/9;
    m.bar([-.32,k*.24,z],[.32,k*.24,z],.022,TUBE,6);
  }
}
function slide(m,x,path=[[0,H],[.22,H-.01],[.38,H-.1],[.8,.94],[1.3,.62],[1.8,.34],[2.06,.265],[2.45,.24]]) {
  // [z,y] along the chute for a 1.2 m deck: bed, cove and a rolled wall either side.
  const w=.24;
  const rows=path.map(([z,y],i)=>{const lip=i===0?.17:i===path.length-1?.1:.23;return [[x+w+.055,y+lip-.02,z],[x+w+.04,y+lip,z],[x+w+.005,y+lip*.6,z],[x+w-.06,y,z],[x-w+.06,y,z],[x-w-.005,y+lip*.6,z],[x-w-.04,y+lip,z],[x-w-.055,y+lip-.02,z]];});
  m.sheet(rows,.035,SLIDE,{ends:true});
  for (const s of [1,6]) m.tube(rows.map(r=>r[s]),.03,SLIDE,{n:6,steps:16});
  for (const s of [-1,1]) {m.post(x+s*.17,0,2.2,.25,.045,POST,8);m.bar([x+s*.22,path[4][1]-.02,path[4][0]],[x+s*.22,0,path[4][0]+.06],.036,POST,7);}
}
/** Moulded hood over a slide entry. */
function hood(m,x,w) {
  const out=round(w+.34,1.0,.16),inner=move(round(w-.02,.74,.2),0,-.13);
  m.plate(move(out,x,H+.52),.05,0,0,.02,PANEL,{holes:[move(inner,x,H+.52)]});
  m.tube([[x-w/2-.06,H+.78,.1],[x-w/2+.02,H+.86,.16],[x+w/2-.02,H+.86,.16],[x+w/2+.06,H+.78,.1]],.026,GRIP,{n:6,steps:10});
}
function dome(r) {return new THREE.SphereGeometry(r,10,3,0,TAU,0,Math.PI/2);}

const RANGE={measuredTower:240,measuredTwin:240,swingPipe:220,swingPipeEnd:220,steelSlide:220,slideBanked:220,climbRungs:180,posts:240,deck:240,rail:140,panel:180,beadPanel:170,panelTicTacToe:170,arch:130,roofPeak:260,roofBarrel:260,roofLeaf:260,slideStraight:220,slideDouble:220,slideWave:220,slideSpiral:220,slideTube:220,stairs:180,
  climbWall:190,climbNet:140,climbArch:150,podSteps:140,firePole:130,bridge:180,tunnel:200,monkeyBars:190,swingBay:220,swingToddler:220,basketSwing:200,dome:200,netTower:240,spinner:160,springRider:120,seesaw:140,
  balanceBeam:120,boulder:200,sandbox:160,playHouse:200,music:140,shadeSail:340,ruleSign:140,ramp:120,sprayArch:200,sprayPost:160,sprayFlower:200,sprayBucket:240};
const NOSHADOW=new Set(['arch','ruleSign','ramp']);

// Assemble the standard moulded modules once. A measured pad is a single
// instance, including its bridge, so all the parts fade and fall together.
// Local +x follows the measured chute direction, +z runs along the bridge.
function measuredDeck(parts,pair) {
  const m=new Model(),h=1.25,eave=2.65,side=pair?1.85:0;
  const fit=(name,x,y,z,yaw,sx,sy,sz)=>{
    m.parts.push(parts[name].clone().scale(sx,sy,sz).rotateY(yaw).translate(x,y,z));
  };
  for (const z of pair?[-side,side]:[0]) {
    fit('posts',0,0,z,0,.8/HALF,eave,.74/HALF);
    fit('deck',0,h,z,0,.85/.61,1,.8/.61);
    fit('roofPeak',0,eave,z,0,1.04/.9,(3.22-eave)/.93,1/.9);
    fit('slideStraight',.8,0,z,Math.PI/2,1.44,h/H,2.3/2.45);
    fit('stairs',-.8,0,z,-Math.PI/2,1.36,h/H,1.64/1.46);
  }
  // Open landings face one another. Only the outside edges need guards.
  fit('panel',0,h,side+.74,0,.8/HALF,1,1);
  fit('rail',0,h,-side-.74,Math.PI,.8/HALF,1,1);
  if (pair) fit('bridge',0,h,0,0,1.6,1,(side-.74)/HALF);
  return m.build();
}

export function playPieces(make) {
  const parts={},out={};
  for (const [name,build] of Object.entries(pieces)) {
    const m=new Model();
    build(m);
    parts[name]=m.build();
  }
  parts.measuredTower=measuredDeck(parts,false);
  parts.measuredTwin=measuredDeck(parts,true);
  for (const [name,g] of Object.entries(parts)) out['play.'+name]=make(g,RANGE[name],!NOSHADOW.has(name));
  return out;
}
