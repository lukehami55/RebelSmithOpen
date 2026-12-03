import {axle,body,frame,glass,hut,steel,stone,tyre,wood} from './model.js';

function heap(m,linear) {
  // Uneven toe and shoulder, with a short ridge where a loader windrows material.
  const rows=[];
  for (let i=0;i<=18;i++) {
    const a=2*Math.PI*(i%18)/18,c=Math.cos(a),s=Math.sin(a),r=5.55+.28*Math.sin(3*a)+.14*Math.cos(7*a);
    const end=linear?Math.sign(s)*5:0,h=linear?3.3:4;
    rows.push([[c*r,-.45,s*r+end],[c*r*.72,h*.25,s*r*.71+end],[c*r*.33-.27,h*.68,s*r*.33+end*.92],[c*.22-.47,h+.09*Math.cos(a),s*.26+end*.77]]);
  }
  m.sheet(rows,.02,{c:'#eee9db',m:5});
  if (linear) m.box(.45,.095,7.9,-.46,3.26,0,body);
}
function cab(m,x,y,z,w=1.36) {
  m.box(w,1.49,1.65,x,y,z,body).box(w+.035,.85,1.47,x,y+.14,z,glass).box(w+.12,.13,1.83,x,y+.80,z,body);
}
export const worksModels={
  pile:m=>heap(m,false),windrow:m=>heap(m,true),
  conveyor(m) {
    for (const x of [-.72,.72]) {
      m.beam([x,.76,-7.4],[x,4.6,7.4],.13,.22,steel);
      for (const z of [-4,1,6]) {const h=.8+(z+7.4)*.26;m.beam([x,-.17,z-.91],[x,h,z],.11,.13,frame);m.beam([x,-.17,z+.91],[x,h,z],.11,.13,frame);}
    }
    m.beam([0,.81,-7.4],[0,4.65,7.4],1.19,.17,tyre);
    m.plate([[-.89,1.79],[.89,1.79],[.49,.89],[-.49,.89]],1.44,0,0,-6.3,body);
  },
  bin(m) {
    const cross=[[-.40,-.18],[.40,-.18],[.40,.4],[.19,.78],[.14,1.48],[-.14,1.48],[-.19,.78],[-.40,.4]];
    for (const s of [-1,1]) m.plate(cross,7,s*2.35,0,0,stone);
    m.plate(cross,4.52,0,0,-3.15,stone,{ry:Math.PI/2});
  },
  excavator(m) {
    for (const x of [-.99,.99]) m.plate([[-1.65,.04],[1.66,.04],[2,.37],[1.62,.86],[-1.62,.86],[-2,.37]],.58,x,0,-.73,tyre,{ry:Math.PI/2});
    m.post(0,.79,-.7,.45,.97,frame,10).box(2.75,1.04,2.82,0,1.69,-1.25,body);
    cab(m,-.63,2.42,-.39,1.12);
    m.beam([.57,1.68,-.35],[.57,4.23,1.53],.45,.53,body).beam([.57,4.23,1.53],[.57,1.2,3.1],.34,.44,body);
    m.bar([.57,1.84,.33],[.57,3.81,1.66],.105,steel,7);
    m.plate([[-.71,1.11],[.30,1.31],[.77,.31],[.25,.15],[-.59,.43]],1.16,.57,0,3.11,frame,{ry:Math.PI/2});
  },
  loader(m) {
    for (const z of [-1.73,1.43]) axle(m,z,1.32,.73);
    m.box(1.97,1.26,3.63,0,1.3,-.38,body);cab(m,0,2.56,-.91);
    for (const x of [-.77,.77]) m.beam([x,1.96,.32],[x,1.01,2.51],.19,.28,body);
    m.plate([[-.52,1.44],[.03,1.23],[.83,.16],[-.57,.34]],2.77,0,0,2.74,steel,{ry:Math.PI/2});
  },
  dumpTruck(m) {
    for (const z of [-2.71,-1.42,2.61]) axle(m,z,1.19,.49);
    m.box(1.65,.37,7.76,0,1.02,0,frame);cab(m,0,1.99,2.57,2.32);
    m.box(2.34,.61,1.24,0,1.52,3.44,body).box(2.58,.21,4.91,0,1.42,-1.35,steel);
    for (const s of [-1,1]) {m.box(.13,1.45,5.01,s*1.23,2.15,-1.35,body);
      m.box(2.48,1.49,.13,0,2.15,-1.35+s*2.44,body);}
  },
  siteTrailer(m) {hut(m,2.94,2.44,9.84,.68);axle(m,-1.82,1.25,.40);for (const s of [-1,1]) m.post(s*1.1,-.13,3.5,.83,.095,steel,6);},
  toilet(m) {m.box(1.12,2.06,1.12,0,1.03,0,body).post(0,2.03,0,.19,.78,steel,4,.68);
    m.box(.79,1.77,.046,0,.99,.568,body).box(.10,.12,.06,.27,1.07,.603,frame);},
  siltFence(m) {m.box(.035,.71,6,0,.31,0,tyre);for (const z of [-2.95,0,2.95]) m.box(.065,1.02,.07,.045,.36,z,wood);},
  lumber(m) {for (let i=0;i<5;i++) m.box(2.12,.233,5,0,.19+i*.27,0,wood);
    for (const z of [-1.65,1.65]) m.box(2.14,1.38,.065,0,.7,z,frame);},
  pipes(m) {for (let row=0;row<3;row++) for (let i=0;i<3-row;i++) {
    const x=(i-(2-row)/2)*.79,y=.42+row*.65;m.bar([x,y,-3],[x,y,3],.40,steel,10);
    m.bar([x,y,-2.95],[x,y,2.95],.358,frame,10,true);
  }},
  crane(m) {
    for (const x of [-.83,.83]) for (const z of [-.83,.83]) m.box(.14,29,.14,x,14.38,z,body);
    for (let i=0;i<6;i++) for (const s of [-1,1]) {
      m.beam([-.83,i*4.76,s*.83],[.83,(i+1)*4.76,s*.83],.12,.12,body);
      m.beam([s*.83,i*4.76,.83],[s*.83,(i+1)*4.76,-.83],.12,.12,body);
    }
    for (const x of [-.87,.87]) m.box(.12,.18,38,x,29.1,9.5,body);
    m.box(.13,.17,38,0,30.4,9.5,body);
    for (let z=-9;z<28;z+=4.5) for (const s of [-1,1]) m.beam([s*.87,29.1,z],[0,30.4,z+1.5],.09,.09,body);
    m.box(2.44,2.1,3.14,0,28.82,-7.4,stone).box(1.15,1.62,1.51,-1.05,28.39,1.15,glass);
    for (const z of [-8,21]) m.bar([0,33.6,0],[0,30.5,z],.065,frame,5);
    m.post(0,29.3,0,4.3,.16,steel,6).post(0,15,18,14,.045,frame,5);
  },
};
