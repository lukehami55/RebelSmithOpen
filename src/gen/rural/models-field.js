import * as THREE from 'three';
import {ROWS} from './read-field.js';
export const steel={c:'#a6aaa7',m:1},wood={c:'#807052',m:3},rubber={c:'#302e29',m:6},straw='#b69852';
export const tyre=(m,x,y,z,r,w)=>m.bar([x-w/2,y,z],[x+w/2,y,z],r,rubber,10,true);
const greens={corn:['#486835','#789249'],soybean:['#4f7035','#819143'],grain:['#bca25d','#ccb976'],cotton:['#596d3e','#e7dfcb'],vegetable:['#4a743e','#7d954d'],sorghum:['#5e753a','#927141'],plasticulture:['#44423b','#687447'],bare:['#81684c','#906b49'],hay:['#b4a15e','#c0a65c']};
export const fieldModels={};
for (const [kind,[leaf,top]] of Object.entries(greens)) fieldModels[kind]=m=>{
  const p=[],colors=[],normals=[],rows=ROWS[kind] ?? 12;
  const base=new THREE.Color(leaf),tip=new THREE.Color(top);
  const vert=(v,k,tone)=>{
    p.push(...v);normals.push(.12,.96,.04);
    const col=base.clone().lerp(tip,k);colors.push(col.r*tone,col.g*tone,col.b*tone);
  };
  const tri=(a,b,c,ka,kb,kc,shade)=>{vert(a,ka,shade);vert(b,kb,shade);vert(c,kc,shade);};
  for (let i=0;i<rows;i++) {
    const x=i-(rows-1)/2,raised=['bare','hay','plasticulture'].includes(kind);
    if (raised) {
      let last=null;
      for (let j=0;j<=5;j++) {
        const z=j/5-.5,h=.84+.16*Math.sin(i*11+j*2),w=kind==='hay'?.12:.39;
        const row=[[x-w,-.16,z],[x-w*.27,h,z],[x+w*.28,h*.91,z],[x+w,-.16,z]];
        if (last) for (let k=0;k<3;k++) {
          tri(last[k],row[k],last[k+1],.03,.06,.25,.86);tri(last[k+1],row[k],row[k+1],.25,.06,.32,.96);
        }
        last=row;
      }
      continue;
    }
    const tall=kind==='corn' || kind==='sorghum',grain=kind==='grain',groups=tall?6:grain?4:10;
    if (tall || grain) {
      let previous=null;
      for (let j=0;j<=4;j++) {
        const z=j/4-.5,drift=Math.sin(i*11+j)*.06,h=.39+.08*Math.sin(i*3-j*4),w=tall?.47:.33;
        const mid=[x+drift,h,z],left=[x-w,.07,z],right=[x+w,.07,z];
        if (previous) {
          const [a,b,c]=previous;
          tri(a,left,b,.06,.09,.33,.84);tri(b,left,mid,.33,.09,.39,.89);
          tri(b,mid,c,.35,.4,.11,.97);tri(c,mid,right,.11,.40,.14,.94);
        }
        previous=[left,mid,right];
      }
    }
    for (let j=0;j<groups;j++) {
      const seed=Math.sin(i*17.1+j*64),z=(j+.5+seed*.16)/groups-.5,w=.39+.07*seed,h=.84+.15*Math.cos(i*9+j*4);
      const shade=.88+.10*seed;
      if (tall || grain) {
        // An open stalk and arching blades. Their narrow roots let the soil show through.
        const joint=[x+.06,h*.58,z+.002],head=[x+.04,h,z+.002];
        tri([x-.065,-.06,z],joint,[x+.065,-.06,z+.002],.03,.40,.02,shade);
        tri([x-.052,h*.48,z],head,[x+.075,h*.49,z+.001],.2,grain?.96:.71,.38,shade);
        const sides=grain?1:2;
        for (let n=0;n<sides;n++) {
          const sign=(i+j+n)%2?1:-1,d=sign*.021;
          const peak=[x+sign*w*.64,h*.84,z+d*.7],end=[x+sign*w,h*.64,z+d];
          const fold=[x+sign*w*.49,h*.62,z+d*.58+.011];
          if (sign>0) {tri(joint,fold,peak,.20,.39,.65,shade);tri(peak,fold,end,.65,.39,.35,shade);}
          else {tri(joint,peak,fold,.20,.65,.39,shade);tri(peak,end,fold,.65,.35,.39,shade);}
        }
        if (kind==='sorghum') tri([x-.11,h*.94,z], [x+.04,h*1.11,z+.001],[x+.14,h*.94,z+.004],1,1,1,shade);
      } else {
        // Overlapping rounded plants with distinct heads, instead of a continuous vertical sheet.
        const reach=.48/groups,peak=[x+seed*.09,h,z+.01],a=[x-w,.04,z],b=[x,.12,z+reach],c=[x+w,.04,z],d=[x,.10,z-reach];
        tri(a,b,peak,.05,.17,.59,shade);tri(b,c,peak,.17,.05,.53,shade);tri(c,d,peak,.05,.14,.47,shade);tri(d,a,peak,.14,.05,.56,shade);
        if (kind==='cotton' && j%2===0) tri([x-.09,h,z+.009],[x+.06,h+.07,z+.014],[x+.15,h,z+.008],1,1,1,.95);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  m.add(g,'#ffffff');g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
};
function vine(m,double) {
  for (const z of [-.49,0,.49]) m.box(.10,1.05,.009,0,.48,z,wood);
  for (const x of double?[-.22,.22]:[0]) {
    for (const h of [.43,.83]) m.beam([x,h,-.5],[x,h,.5],.018,.014,steel);
    for (let i=0;i<4;i++) {
      const z=-.375+i*.25;
      m.box(.09,.58,.008,x,.24,z,wood);
      m.box(double?.26:.53,.57,.238,x,.71,z,i%2?'#536737':'#64794a',{rz:i%2?.06:-.04});
    }
  }
}
function vineBlock(m,double) {
  for (const x of [-4.5,-1.5,1.5,4.5]) {
    for (const z of [-.493,-.166,.166,.493]) m.box(.11,1.06,.006,x,.46,z,wood);
    for (const u of double?[-.24,.24]:[0]) {
      for (const h of [.41,.82]) m.beam([x+u,h,-.5],[x+u,h,.5],.02,.014,steel);
      for (let k=0;k<3;k++) {
        const z=(k-1)/3;m.box(double?.33:.63,.54,.326,x+u,.69,z,k===1?'#627749':'#53693b',{rz:k*.025-.025});
      }
    }
  }
}
Object.assign(fieldModels,{
  vine:m=>vine(m,false),vineDouble:m=>vine(m,true),
  vineBlock:m=>vineBlock(m,false),vineDoubleBlock:m=>vineBlock(m,true),
  pivotHead(m) {
    m.box(2.4,.32,2.4,0,.08,0,'#a39e8d');m.post(0,.15,0,3.65,.14,steel,10);
    for (const a of [-1,1]) for (const b of [-1,1]) m.bar([a,.18,b],[0,3.5,0],.065,steel,5);
    m.box(.55,.74,.29,.48,1.43,.24,'#757a6e');
  },
  pivotSpan(m) {
    m.bar([0,3.8,-24],[0,3.8,24],.11,steel,8);
    for (const s of [-1,1]) for (let j=0;j<6;j++) {
      const z=-24+j*8,low=i=>3.8-Math.sin(Math.PI*i/6)*1.05;
      m.bar([s*.46,low(j),z],[s*.46,low(j+1),z+8],.038,steel,4);
      m.bar([s*.46,low(j),z],[0,3.8,z+4],.03,steel,4);
      m.bar([0,3.8,z+4],[s*.46,low(j+1),z+8],.03,steel,4);
    }
    for (let i=0;i<8;i++) {const z=-21+i*6;m.bar([0,3.8,z],[.12,.87,z+.1],.025,rubber,4);m.post(.12,.76,z+.1,.12,.10,'#434c47',5);}
  },
  pivotTower(m) {
    for (const s of [-1,1]) {
      m.bar([s*1.65,.61,0],[0,3.8,0],.11,steel,6);
      m.bar([s*1.58,.62,-.20],[s*1.58,.62,.20],.66,rubber,12,true);
      m.bar([s*1.58,.62,-.215],[s*1.58,.62,.215],.28,steel,10,true);
    }
    m.bar([-1.65,.61,0],[1.65,.61,0],.15,steel,6);
  },
  endGun(m) {m.bar([0,0,-.2],[0,.31,.18],.10,steel,6);m.bar([0,.31,.18],[0,.58,1.13],.07,'#947658',7,true);},
});
