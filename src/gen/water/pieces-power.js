import * as THREE from 'three';
import {hull,hullPaint,gel,rubber,alloy,steel,teak,sole,vinyl,welt,glass,blue,canvas,lamp,
  mould,rod,path,cleat,helm,seat,outboard,pane,topside} from './pieces-hull.js';

function nav(m,x,y,z) {
  for (const s of [-1,1]) {
    m.box(.09,.04,.15,s*x,y,z,steel);
    m.box(.073,.05,.1,s*x,y+.034,z,lamp(s<0?'#337b65':'#bb4737'));
  }
}
function bowRail(m,points,height) {
  for (const s of [-1,1]) {
    const top=points.map(([x,y,z])=>[s*x,y+height,z]);
    path(m,top,.019);
    points.forEach(([x,y,z],i)=>{if (i%2===0) rod(m,[s*x,y,z],top[i],.016);});
  }
}
function swimStep(m,z,w,y) {
  mould(m,[[z-.2,w*.44,y-.09,y],[z-.12,w*.5,y-.11,y],[z+.24,w*.5,y-.13,y]],gel);
  for (let i=-2;i<=2;i++) m.box(w*.165,.018,.32,i*w*.175,y+.01,z+.025,teak);
}
function rubMark(m,s,a,b) {
  const at=t=>a.map((p,i)=>(i===0?s:1)*(p+(b[i]-p)*t));
  for (const [start,end] of [[.12,.30],[.40,.79]]) m.beam(at(start),at(end),.012,.027,alloy);
}
export function runabout(m) {
  const rings=hull(m,[[-2.67,.92,.48,.3,.83,.53,.43],[-2.47,1.07,.56,.34,.94,.58,.28],[-2.23,1.12,.59,.35,.98,.85,.14],
    [-1.3,1.17,.63,.36,1.02,.88,.14],[-.12,1.17,.72,.37,.99,.88,.14],[.68,1.1,.79,.35,.9,.74,.24],
    [1.2,.99,.84,.29,.76,.7,.28],[1.56,.896,.856,.243,.65,.70,.31],[1.85,.79,.86,.19,.54,.67,.35],
    [2.12,.651,.859,.134,.407,.58,.43],[2.35,.51,.85,.07,.29,.46,.54],
    [2.68,.31,.84,-.03,.16,.3,.83],[2.88,.17,.832,-.108,.075,.3,.83],[3.08,.018,.82,-.22,.008,.3,.82]],hullPaint,{inner:sole});
  for (const s of [-1,1]) {
    seat(m,s*.5,.83,-.35,.55);
    m.post(s*.5,.14,-.35,.57,.09,alloy,5);
    m.box(.55,.061,.215,s*.5,.394,.12,sole);
    mould(m,[[.45,.31,.17,.67],[.74,.32,.23,.84],[.99,.27,.36,.76]],gel,{x:s*.59});
    pane(m,[s*1.08,.74,-.5],[s*1.02,.79,.63],[s*.91,1.15,.43],[s*.99,.82,-.42]);
    pane(m,[s*1.02,.79,.63],[s*.24,.83,.91],[s*.23,1.23,.61],[s*.91,1.15,.43]);
    mould(m,[[1,.145,.38,.52],[1.5,.155,.39,.53],[1.89,.106,.45,.56]],vinyl,{x:s*.45,side:welt});
    path(m,rings.slice(1,-3).map(row=>topside(row,s,.18,.009)),.018,gel,4);
    const a=topside(rings[6],1,.67,.013),b=topside(rings[7],1,.68,.013);
    rubMark(m,s,a,b);
    cleat(m,s*.98,.59,-2.22,.85);
  }
  m.box(1.48,.10,.30,0,.35,-1.53,gel);
  seat(m,0,.81,-2,1.74);
  m.box(1.59,.57,.4,0,.425,-2,gel);
  m.beam([.5,.76,.62],[.5,1.10,.21],.12,.12,rubber);
  helm(m,.5,1.10,.20);
  bowRail(m,[[.93,.84,1.2],[.68,.86,1.96],[.37,.85,2.55]],.12);
  nav(m,.27,.85,2.62);
  for (const s of [-1,1]) m.box(.53,.1,.37,s*.68,.245,-2.8,teak);
  outboard(m,0,-2.82,.29,.9);
}

export function fishing(m) {
  const rings=hull(m,[[-2.22,.82,.4,.21,.78,.66,.35],[-1.93,.91,.43,.25,.84,.83,.25],[-1.47,.96,.46,.27,.87,.86,.12],
    [-.45,.975,.46,.28,.87,.86,.12],[.48,.94,.48,.26,.81,.84,.12],[.78,.91,.50,.23,.75,.80,.47],
    [1.37,.76,.55,.17,.56,.76,.48],[1.70,.626,.58,.122,.42,.75,.51],[2.02,.44,.61,.06,.27,.72,.55],
    [2.25,.278,.631,-.006,.159,.63,.595],[2.44,.135,.644,-.086,.07,.54,.626],[2.59,.016,.65,-.19,.008,.42,.65]],
    {c:'#a6ada4',s:7,m:1},{inner:sole,rail:alloy,stripe:alloy,liner:alloy});
  // Pressed longitudinal strakes stand proud of the aluminium topsides.
  for (const s of [-1,1]) for (const fraction of [.29,.61]) {
    path(m,rings.slice(0,-1).map(row=>topside(row,s,fraction)),.016,alloy,5);
  }
  m.box(.83,.18,.27,0,.57,-1.27,sole);
  m.post(0,.27,-1.75,.46,.07,alloy,8);
  seat(m,.06,.86,-1.75,.48);
  mould(m,[[-1.22,.24,.13,.87],[-1.04,.29,.13,1.00],[-.73,.24,.14,.83]],hullPaint,{x:.16});
  pane(m,[-.09,.86,-.79],[.41,.86,-.79],[.37,1.14,-.94],[-.06,1.14,-.94]);
  m.beam([.16,.91,-1.11],[.16,1.23,-1.26],.09,.10,rubber);
  helm(m,.16,1.23,-1.26,.135);
  m.box(.42,.36,1.42,-.64,.306,-.34,alloy);
  mould(m,[[-1.08,.17,.476,.51],[-.92,.215,.476,.516],[.32,.21,.476,.516],[.4,.16,.476,.508]],sole,{x:-.64});
  m.box(.82,.024,.57,0,.496,1.29,sole).box(.12,.015,.034,0,.52,1.12,alloy);
  // Folded bow motor, gunwale sockets and a closed livewell behind the driver.
  rod(m,[-.35,.58,1.23],[-.35,.64,2.06],.026,rubber);
  m.box(.14,.12,.29,-.35,.64,1.27,rubber);
  for (const s of [-1,1]) {
    cleat(m,s*.79,.426,-2,.75);
    m.post(s*.86,.43,-1.48,.07,.044,rubber,7);
  }
  outboard(m,0,-2.33,.24,.82);
}

export function pontoon(m) {
  for (const x of [-.91,.91]) {
    // Spun logs with an ogival entry and load-bearing saddles under the deck.
    const profile=[[0,-3.38],[.313,-3.38],[.328,2.57],[.27,2.97],[.14,3.31],[0,3.54]];
    const g=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),12);
    g.rotateX(Math.PI/2).translate(x,.008,0);m.add(g,alloy);
    for (const z of [-2,-.2,1.68]) {
      m.box(.31,.28,.16,x,.407,z,alloy);
    }
  }
  mould(m,[[-3.34,1.13,.51,.61],[-3.23,1.265,.49,.61],[2.76,1.265,.49,.61],[3.06,1.12,.51,.61]],sole,{side:alloy});
  const fence=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const at=(v,y,offset=0)=>[a[0]+dx*v+offset*dz/len,y,a[1]+dz*v-offset*dx/len];
    const count=Math.ceil(len/1.4);
    m.beam(at(0,.735),at(1,.735),.032,.028,alloy);
    m.beam(at(0,1.26),at(1,1.26),.041,.04,alloy);
    for (let i=0;i<count;i++) {
      const gap=Math.min(.09/len,.10),l=i/count+gap,r=(i+1)/count-gap;
      const verts=[at(l,.717,.018),at(r,.717,.018),at(l,.99,.018),at(r,.99,.018),
        at(l,1.025,.026),at(r,1.025,.026),at(l,1.055,.018),at(r,1.055,.018)];
      const panel=new THREE.BufferGeometry();
      panel.setAttribute('position',new THREE.Float32BufferAttribute(verts.flat(),3));
      panel.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7]);panel.computeVertexNormals();
      m.add(panel,hullPaint);
      m.beam(at(i/count,.615),at(i/count,1.26),.04,.042,alloy);
    }
  };
  for (const s of [-1,1]) {
    const x=s*1.17;
    fence([x,-2.65],[x,-.24]);fence([x,.43],[x,2.13]);
    fence([x,2.13],[s*1.01,2.53]);fence([s*1.01,2.53],[s*.32,2.6]);
    fence([x,-2.65],[s*.92,-2.83]);fence([s*.92,-2.83],[s*.36,-2.83]);
    for (const [gx,gz] of [[x,-.24],[s*.32,2.6]]) m.box(.043,.65,.043,gx,.945,gz,alloy);
    if (s<0) {
      // Port boarding gate folded in against the aft panel; hinge and latch face the opening.
      for (const y of [.71,1.20]) m.beam([x+.07,y,-.25],[x+.13,y,-.84],.031,.034,alloy);
      m.box(.031,.51,.034,x+.13,.955,-.84,alloy);
      m.box(.065,.053,.075,x+.03,1.16,.43,rubber);
    }
    const start=s<0?.63:.94;
    m.box(.48,.48,1.64,s*.83,.850,start+.72,gel);
    mould(m,[[start-.11,.18,1.08,1.15],[start,.26,1.06,1.17],[start+1.37,.26,1.06,1.17],[start+1.48,.19,1.09,1.17]],vinyl,{x:s*.84,side:welt});
    mould(m,[[start,.045,1.09,1.36],[start+.11,.082,1.08,1.43],
      [start+1.28,.082,1.08,1.43],[start+1.43,.049,1.10,1.37]],vinyl,{x:s*1.04});
    for (const [za,zb,y] of [[-1.54,-2.49,2.34],[-1.54,-.62,2.43],[-1.54,.3,2.32]]) m.bar([s*1.16,1.23,za],[s*1.17,y,zb],.023,alloy,5);
  }
  mould(m,[[-2.56,1.05,2.30,2.36],[-2.43,1.2,2.31,2.42],[-1.6,1.21,2.39,2.51],[-.66,1.21,2.35,2.49],[.39,1.14,2.27,2.37]],canvas);
  mould(m,[[-.68,.32,.61,1.35],[-.4,.37,.61,1.46],[-.15,.28,.61,1.29]],gel,{x:.69});
  helm(m,.7,1.38,-.70);
  seat(m,.7,1.19,-1.05,.52);m.post(.7,.61,-1.05,.47,.08,alloy,6);
  seat(m,-.39,1.10,-2.29,1.1);m.box(.98,.39,.47,-.39,.804,-2.29,gel);
  outboard(m,0,-3.32,.31,.87);
  nav(m,.98,.63,2.69);
}

export function cruiser(m) {
  hull(m,[[-4.48,1.29,.92,.46,1.16,.79,.88],[-4.22,1.5,.99,.53,1.34,.84,.98],[-3.66,1.62,1.05,.65,1.44,.83,1.01],
    [-1.57,1.69,1.16,.68,1.43,.83,1.01],[.12,1.67,1.36,.62,1.32,.78,1.02],[1.62,1.51,1.47,.53,1.13,.64,1.39],
    [2.85,1.19,1.53,.39,.82,.73,1.55],[3.40,.986,1.573,.286,.64,.72,1.59],[3.92,.76,1.6,.17,.45,.67,1.62],
    [4.36,.53,1.613,.055,.277,.59,1.626],[4.74,.31,1.61,-.07,.14,.48,1.62],[4.96,.17,1.599,-.188,.072,.42,1.603],[5.16,.027,1.58,-.32,.011,.35,1.58]],hullPaint,{inner:sole});
  swimStep(m,-4.96,2.54,.41);
  m.box(2.41,.35,.52,0,.67,-4.64,gel);
  seat(m,-.15,1.83,-4.18,1.98);m.box(1.86,.72,.48,-.15,1.36,-4.1,gel);
  // The coachroof grows directly out of the foredeck and tapers to the anchor locker.
  mould(m,[[.51,1.19,1.18,1.71],[.58,1.41,1.11,1.96],[1.45,1.29,1.3,1.92],[2.37,.99,1.44,1.79],[3.44,.54,1.52,1.68]],gel);
  for (const s of [-1,1]) {
    mould(m,[[-2.05,.09,1.13,1.43,s*1.41],[-1.62,.15,1.13,1.61,s*1.38],[-.42,.15,1.18,1.83,s*1.35],[.63,.15,1.24,1.93,s*1.28]],gel);
    pane(m,[s*1.37,1.85,.56],[s*.62,1.98,1.23],[s*.56,3.37,.40],[s*1.27,3.30,-.25]);
    pane(m,[s*1.42,1.48,-1.91],[s*1.37,1.85,.56],[s*1.27,3.30,-.25],[s*1.29,3.24,-1.36]);
    m.beam([s*1.4,1.14,-2.67],[s*1.25,3.31,-1.91],.13,.16,gel);
    // Continuous inset smoked side light above the waterline.
    m.beam([s*1.641,.91,-.11],[s*1.536,1.03,1.18],.035,.14,glass);
    m.beam([s*1.528,1.04,1.27],[s*1.419,1.1,1.88],.035,.11,glass);
    cleat(m,s*1.38,1.01,-4);
  }
  pane(m,[-.62,1.98,1.23],[.62,1.98,1.23],[.56,3.37,.40],[-.56,3.37,.40]);
  mould(m,[[-2.54,1.11,3.31,3.37],[-2.29,1.36,3.27,3.43],[-.36,1.37,3.31,3.51],[.6,1.09,3.35,3.46]],gel,{side:blue});
  mould(m,[[-.9,.27,3.43,3.58],[-.62,.39,3.44,3.65],[-.24,.27,3.45,3.56]],gel);
  seat(m,.6,2.28,.1,.6);m.box(.55,1.15,.46,.6,1.595,.1,gel);
  mould(m,[[.44,.27,1.69,2.43],[.64,.31,1.78,2.51],[.82,.24,1.89,2.31]],rubber,{x:.61});
  m.box(1.32,.13,.85,.50,1.805,.46,sole);
  m.box(.74,.18,.32,-.39,1.33,-3.74,gel);
  helm(m,.6,2.55,.58);
  bowRail(m,[[1.62,1.34,-.05],[1.4,1.49,1.96],[.91,1.57,3.47],[.43,1.61,4.46],[.06,1.59,4.99]],.44);
  nav(m,.38,1.63,4.51);
  mould(m,[[2.47,.36,1.76,1.8],[2.83,.33,1.73,1.78]],glass);
}
