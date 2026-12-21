// The ladder engine: cab, pump body, shutters, hose bed, jacks, a three-part ladder on a turntable and the bucket at its end. Every part
// is built here from turned, bevelled and extruded shapes in a handful of draws; it is seen from the street at the start, at the end
// and in the replay, and its bucket is what the player stands in. Local frame: +z the way it drives, y up from the road.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const RED='#b3120f',DEEP='#7c0b0a',WHITE='#e9e7e0',ALU='#b4b8bb',STEEL='#8b9093',BLACK='#15171a',RUBBER='#17181a',GLASS='#0d141a',YELLOW='#e8c21a',LIME='#c6dc2a',AMBER='#ff9a1f',HOSE='#d9b24a';
export const AXLES=[3.45,-2.75,-4.05],WHEEL=.53,TURNTABLE={x:0,y:3.12,z:-2.6},SECTION=6.1,CAB=3.05;

/** Parts of one finish, merged to one mesh with the colour in the vertices. */
function shop() {
  const bits=[];
  const api={
    add(g,color,x=0,y=0,z=0) {
      const flat=g.index?g.toNonIndexed():g,c=new THREE.Color(color),n=flat.attributes.position.count,tint=new Float32Array(n*3);
      for (let i=0;i<n;i++) tint.set([c.r,c.g,c.b],i*3);
      flat.deleteAttribute('uv');
      flat.setAttribute('color',new THREE.BufferAttribute(tint,3));
      bits.push(flat.translate(x,y,z));
      return api;
    },
    box:(c,x,y,z,w,h,d,r=0)=>api.add(r?new RoundedBoxGeometry(w,h,d,2,r):new THREE.BoxGeometry(w,h,d),c,x,y,z),
    /** A bar from a to b. */
    bar(c,a,b,r,n=8) {
      const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r,r,d.length(),n);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));
      return api.add(g,c,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);
    },
    /** A side view [[z,y]...] drawn out across the width. */
    slab(c,outline,width,bevel=.04,x=0) {
      const s=new THREE.Shape(outline.map(([z,y])=>new THREE.Vector2(z,y))),g=new THREE.ExtrudeGeometry(s,{depth:width-bevel*2,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:8});
      // Shape x is our z, its y ours, its depth across.
      g.translate(0,0,-(width-bevel*2)/2).applyMatrix4(new THREE.Matrix4().set(0,0,-1,0, 0,1,0,0, 1,0,0,0, 0,0,0,1));
      return api.add(g,c,x,0,0);
    },
    done(name,material) {
      const mesh=new THREE.Mesh(mergeGeometries(bits),material);
      Object.assign(mesh,{name,castShadow:true,receiveShadow:true});
      return mesh;
    },
  };
  return api;
}
/** Outline of a wheel arch between two points of a lower edge, going from front to back. */
const arch=(z,r,foot)=>Array.from({length:11},(_,k)=>{const a=k/10*Math.PI;return [z+Math.cos(a)*r,Math.max(foot,WHEEL+Math.sin(a)*r)];});

function lettering(text,{w,h,size,color='#f4efe2',edge='#2a0503',font='italic 900'}) {
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
  const g=c.getContext('2d');
  g.font=`${font} ${Math.round(c.height*size)}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`;
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=c.height*.07;g.strokeStyle=edge;g.strokeText(text,512,c.height*.53,980);
  g.fillStyle=color;g.fillText(text,512,c.height*.53,980);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map,transparent:true,roughness:.4,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false}));
}

function wheel() {
  const s=shop(),R=WHEEL,tyre=new THREE.LatheGeometry([[.3,-.16],[.44,-.17],[.505,-.15],[R,-.11],[R,.11],[.505,.15],[.44,.17],[.3,.16]].map(([r,y])=>new THREE.Vector2(r,y)),36).rotateZ(Math.PI/2);
  s.add(tyre,RUBBER);
  for (let k=0;k<36;k++) {const a=k/36*Math.PI*2;s.add(new THREE.BoxGeometry(.2,.016,.028).translate(0,R,0).rotateX(a),'#0f1011');}
  s.add(new THREE.LatheGeometry([[.31,.15],[.29,.06],[.17,.02],[.15,.12],[.1,.15],[0,.16]].map(([r,y])=>new THREE.Vector2(r,y)),28).rotateZ(-Math.PI/2),ALU);
  s.add(new THREE.LatheGeometry([[0,-.12],[.3,-.12],[.31,-.15]].map(([r,y])=>new THREE.Vector2(r,y)),24).rotateZ(-Math.PI/2),'#2a2c2e');
  for (let k=0;k<10;k++) {const a=k/10*Math.PI*2;s.add(new THREE.CylinderGeometry(.016,.016,.05,6).rotateZ(Math.PI/2),STEEL,.06,Math.cos(a)*.215,Math.sin(a)*.215);}
  return mergeGeometries([s.done('wheel',null).geometry]);
}

function ladderSection(width,first) {
  const s=shop(),w=width/2,h=.42,L=SECTION,c=first?WHITE:ALU;
  for (const x of [-w,w]) {
    s.box(c,x,0,L/2,.07,.1,L,.015).bar(c,[x,h,0],[x,h,L],.032);
    const n=Math.round(L/.62);
    for (let k=0;k<n;k++) {const z=L*k/n,z2=L*(k+1)/n;s.bar(c,[x,.04,z],[x,h,(z+z2)/2],.017,6).bar(c,[x,h,(z+z2)/2],[x,.04,z2],.017,6);}
  }
  for (let z=.18;z<L;z+=.34) s.bar(STEEL,[-w,.03,z],[w,.03,z],.019,8);
  return s;
}

/** Materials are few and shared; env light does the rest. */
export function createEngine(scene) {
  const paint=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.34,metalness:.02,clearcoat:.8,clearcoatRoughness:.12}),metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.82}),
    dull=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.05}),glass=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.06,metalness:.3});
  const root=new THREE.Group(),body=new THREE.Group();
  root.name='Fire engine';root.add(body);
  const P=shop(),M=shop(),D=shop(),G=shop(),W=1.22;

  // --- cab: one outline, raked screen, arch over the front wheel ---
  const foot=.5;
  P.slab(RED,[[.72,foot],[.72,2.62],[4.62,2.62],[4.9,1.5],[4.94,foot],...arch(AXLES[0],.68,foot)],2.46,.07);
  P.slab(WHITE,[[.74,2.6],[.8,2.92],[1.05,3.02],[4.1,3.02],[4.5,2.86],[4.64,2.6]],2.44,.07);
  // A broad reflective band along the whole of it, and a thin one above.
  for (const x of [-1,1]) {
    P.box(WHITE,x*(W+.011),1.28,2.06,.012,.2,2.62).box(LIME,x*(W+.012),1.13,2.06,.012,.06,2.62);
    P.box(WHITE,x*(W+.011),1.28,4.5,.012,.2,.74).box(LIME,x*(W+.012),1.13,4.5,.012,.06,.74);
    // Doors: their gaps, handles and grab rails.
    for (const z of [.95,2.28,2.36,3.72]) D.box('#3a0605',x*(W+.004),1.62,z,.01,1.82,.014);
    for (const z of [1.08,2.5]) M.box(ALU,x*(W+.04),1.5,z,.03,.035,.17,.012);
    for (const z of [.86,3.82]) M.bar(ALU,[x*(W+.07),1.05,z],[x*(W+.07),2.2,z],.017).bar(ALU,[x*W,1.05,z],[x*(W+.07),1.05,z],.013).bar(ALU,[x*W,2.2,z],[x*(W+.07),2.2,z],.013);
    // Side glass with a rubber edge.
    for (const [z,w] of [[1.62,1.08],[3.05,1.1]]) D.box(BLACK,x*(W+.004),2.12,z,.012,.74,w,.005);
    for (const [z,w] of [[1.62,1],[3.05,1.02]]) G.box(GLASS,x*(W+.01),2.12,z,.012,.66,w,.005);
    // Steps under the doors, arch lips, mirrors.
    M.box(STEEL,x*1.08,.46,1.6,.34,.05,1.35,.01).box(STEEL,x*1.08,.46,2.5,.34,.05,.3,.01);
    M.add(new THREE.TorusGeometry(.69,.028,8,28,Math.PI).rotateY(Math.PI/2),ALU,x*(W+.02),WHEEL,AXLES[0]);
    D.bar(BLACK,[x*1.2,2.5,4.45],[x*1.56,2.42,4.72],.02).box(BLACK,x*1.6,2.08,4.74,.09,.62,.24,.04);
    G.box('#39444c',x*1.6,2.08,4.618,.07,.54,.012,.004);
  }
  // Screen: two leaning panes with a dark surround.
  const lean=Math.atan2(.28,1.12);
  const pane=(w,h,d,c,x,y,z,s)=>s.add(new RoundedBoxGeometry(w,h,d,2,.006).rotateX(-lean),c,x,y,z);
  pane(2.26,.98,.03,BLACK,0,2.07,4.79,D);
  for (const x of [-.56,.56]) {pane(1.06,.86,.03,GLASS,x,2.08,4.805,G);D.bar(BLACK,[x-.42,1.66,4.93],[x+.22,2.18,4.8],.012,6);}
  // Face: grille, lamps, bumper with a hose tray, badge-free.
  M.box(ALU,0,1.14,4.96,1.3,.56,.05,.02);
  for (let k=0;k<7;k++) D.box(BLACK,0,.94+k*.07,4.99,1.18,.034,.03,.004);
  for (const x of [-1,1]) {
    M.box(ALU,x*.92,1.1,4.96,.44,.5,.05,.03);
    M.add(new THREE.CylinderGeometry(.1,.1,.04,20).rotateX(Math.PI/2),WHITE,x*.82,1.2,4.985).add(new THREE.CylinderGeometry(.1,.1,.04,20).rotateX(Math.PI/2),WHITE,x*1.03,1.2,4.985);
  }
  M.box(ALU,0,.62,5.16,2.5,.3,.46,.05);
  D.box(BLACK,0,.78,5.15,1.1,.03,.32,.01);
  for (let k=0;k<5;k++) D.add(new THREE.TorusGeometry(.16-.022*k,.022,6,24).rotateX(Math.PI/2),HOSE,.18,.805,5.15);
  P.box(WHITE,0,.62,5.395,2.36,.2,.012);
  for (let k=-6;k<=6;k++) P.add(new THREE.BoxGeometry(.1,.23,.014).rotateZ(.62),RED,k*.185,.62,5.4);

  // Roof, which the bucket looks down on when it is stowed: a tread plate to walk on, a cooler, horns, aerials, the base of the lamps.
  P.box('#d4d2ca',0,3.025,2.3,2.02,.02,2.5,.008);
  for (let k=0;k<9;k++) P.box('#c3c1b9',0,3.038,1.3+k*.25,1.7,.012,.05,.004);
  P.box('#dcdad2',0,3.12,1.62,.96,.2,.72,.06);
  for (let k=0;k<7;k++) D.box(BLACK,0,3.225,1.38+k*.08,.78,.012,.034,.003);
  M.box(STEEL,0,3.045,3.9,2.16,.04,.36,.01);
  for (const x of [-1,1]) {
    M.add(new THREE.LatheGeometry([[.018,0],[.02,.34],[.035,.44],[.07,.5]].map(([r,y])=>new THREE.Vector2(r,y)),18).rotateX(Math.PI/2),ALU,x*.72,3.13,2.72);
    M.box(STEEL,x*.72,3.07,2.86,.05,.1,.1,.01);
    D.bar(BLACK,[x*.98,3.03,1.22],[x*.98,3.72,1.1],.008,6).add(new THREE.CylinderGeometry(.03,.04,.05,12),BLACK,x*.98,3.05,1.22);
    M.bar(ALU,[x*1.12,3.1,1.1],[x*1.12,3.1,3.6],.018);
    for (const z of [1.1,1.95,2.8,3.6]) M.bar(ALU,[x*1.12,3,z],[x*1.12,3.1,z],.013,6);
  }

  // --- pump panel between cab and body ---
  M.box(STEEL,0,1.55,.44,2.36,2,.5,.03);
  for (const x of [-1,1]) {
    for (let i=0;i<4;i++) for (let j=0;j<2;j++) {M.add(new THREE.CylinderGeometry(.07,.07,.03,18).rotateZ(Math.PI/2),ALU,x*1.19,2.1-j*.2,.28+i*.11);D.add(new THREE.CylinderGeometry(.056,.056,.032,18).rotateZ(Math.PI/2),'#e6e6df',x*1.193,2.1-j*.2,.28+i*.11);}
    for (let i=0;i<3;i++) M.add(new THREE.CylinderGeometry(.075,.085,.2,16).rotateZ(Math.PI/2),i===1?'#b08a2c':ALU,x*1.27,1.05,.27+i*.17);
    for (let i=0;i<5;i++) M.bar(i%2?ALU:'#a01410',[x*1.2,1.42,.26+i*.09],[x*1.29,1.5,.26+i*.09],.014);
  }
  D.box(BLACK,0,2.62,.44,2.2,.12,.46,.02);
  for (let k=0;k<3;k++) D.box(k===1?'#c9502b':HOSE,0,2.72+.06*k,.44,1.9,.055,.4,.02);

  // --- body with shutters ---
  P.slab(RED,[[.18,foot],[.18,2.74],[-5.4,2.74],[-5.4,foot+.2],[-4.72,foot+.2],...arch(-3.4,1.3,foot).map(([z,y])=>[z,Math.min(y,WHEEL+.67)]).reverse()],2.46,.05);
  for (const x of [-1,1]) {
    P.box(WHITE,x*(W+.011),1.36,-.63,.012,.14,1.5);
    for (const [z,w,y0,y1] of [[-.63,1.36,.66,2.5],[-2.1,1.3,1.42,2.5],[-3.45,1.3,1.42,2.5],[-4.72,1.1,1.42,2.5]]) {
      M.box(ALU,x*(W+.006),(y0+y1)/2,z,.02,y1-y0+.09,w+.09,.008);
      const n=Math.round((y1-y0)/.062);
      for (let k=0;k<n;k++) M.box(k%2?'#a9adb0':'#b9bdc0',x*(W+.02),y0+(k+.5)*(y1-y0)/n,z,.022,(y1-y0)/n*.82,w,.006);
      M.bar(STEEL,[x*(W+.05),y0+.12,z-w*.4],[x*(W+.05),y0+.12,z+w*.4],.016);
    }
    P.box(WHITE,x*(W+.013),1.24,-3.4,.012,.13,3.95).box(LIME,x*(W+.014),1.14,-3.4,.012,.045,3.95);
    M.box(STEEL,x*1.1,.5,-.62,.3,.05,1.5,.01);
    // Lockers' upper rail, a ladder carried on the side, jack housings.
    M.bar(ALU,[x*1.16,2.86,.1],[x*1.16,2.86,-5.3],.025);
    for (let z=.1;z>-5.4;z-=.9) M.bar(ALU,[x*1.16,2.72,z],[x*1.16,2.86,z],.018,6);
    D.box(BLACK,x*1.02,.62,-1.62,.3,.34,.34,.03).box(BLACK,x*1.02,.62,-5.16,.3,.34,.34,.03);
  }
  // Back: chevrons, steps, rail, rear shutters.
  for (let k=0;k<9;k++) for (const x of [-1,1]) P.add(new THREE.BoxGeometry(.13,1.9,.012).rotateZ(x*.72),k%2?YELLOW:RED,x*(.1+k*.13),1.55,-5.452+(k%2)*.002);
  M.box(ALU,0,1.62,-5.47,.96,1.66,.03,.01);
  for (let k=0;k<24;k++) M.box(k%2?'#a9adb0':'#b9bdc0',0,.84+k*.066,-5.488,.88,.05,.02,.006);
  M.box(STEEL,0,.56,-5.62,2.3,.06,.42,.01);
  for (const x of [-1.1,1.1]) M.bar(ALU,[x,.8,-5.55],[x,2.6,-5.55],.02);
  // Deck: tread plate, hose bed, a deck box, the pedestal of the ladder.
  M.box(STEEL,0,2.77,-2.6,2.34,.05,5.5,.01);
  for (let i=-3;i<=3;i++) for (let k=0;k<2;k++) D.box(i%2?HOSE:'#c7a343',i*.12,2.84+k*.06,-.62,.1,.055,1.4,.02);
  D.box('#22262a',-.82,3,-.55,.5,.4,1.2,.05).box('#22262a',.82,3,-.55,.5,.4,1.2,.05);
  M.add(new THREE.CylinderGeometry(.82,.92,.22,40),STEEL,0,2.9,TURNTABLE.z).add(new THREE.CylinderGeometry(.7,.7,.1,40),ALU,0,3.05,TURNTABLE.z);
  // Under it all.
  D.box('#1a1c1e',0,.72,-.4,1.1,.36,9.6,.03);
  for (const z of AXLES) D.bar('#202224',[-1.05,WHEEL,z],[1.05,WHEEL,z],.09);
  body.add(P.done('Engine paint',paint),M.done('Engine metal',metal),D.done('Engine trim',dull),G.done('Engine glass',glass));

  for (const x of [-1,1]) {
    const number=lettering('LADDER 12',{w:1.62,h:.26,size:.82});
    number.rotation.y=x*Math.PI/2;number.position.set(x*(W+.02),1.54,1.6);body.add(number);
    const big=lettering('FIRE',{w:2.1,h:.5,size:.9,color:'#f6f2e8'});
    big.rotation.y=x*Math.PI/2;big.position.set(x*(W+.02),2.82,2.5);body.add(big);
  }
  const top=lettering('12',{w:1.1,h:.72,size:.95,color:'#1b1d20',edge:'#d4d2ca',font:'900'});
  top.rotation.set(-Math.PI/2,0,Math.PI);top.position.set(0,3.052,3.3);body.add(top);
  const brow=lettering('FIRE',{w:1.3,h:.26,size:.9});
  brow.position.set(0,2.72,4.74);brow.rotation.x=-.32;body.add(brow);

  // --- wheels ---
  const wheelMesh=new THREE.InstancedMesh(wheel(),dull,10),places=[];
  wheelMesh.castShadow=wheelMesh.receiveShadow=true;wheelMesh.frustumCulled=false;wheelMesh.name='Engine wheels';
  for (const z of AXLES) for (const x of [-1,1]) {places.push([x*1.06,z,x,z===AXLES[0]]);if (z!==AXLES[0]) places.push([x*.72,z,x,false]);}
  body.add(wheelMesh);

  // --- warning lamps, head and tail lamps: one draw, colour per lamp ---
  const lampGeo=new RoundedBoxGeometry(1,1,1,2,.16),lampMat=new THREE.MeshBasicMaterial({toneMapped:true}),spots=[];
  const lamp=(x,y,z,w,h,d,kind)=>spots.push({x,y,z,w,h,d,kind});
  for (let k=0;k<8;k++) lamp((k-3.5)*.25,3.13,3.9,.22,.13,.26,k%2?'red':'white');
  for (const x of [-1,1]) {lamp(x*1.02,2.98,-5.32,.2,.2,.2,'red');lamp(x*(W+.02),2.5,.86,.04,.1,.2,'red');lamp(x*(W+.02),2.6,-5.2,.04,.1,.2,'red');lamp(x*.62,.98,5,.14,.08,.04,'red');lamp(x*1.08,.95,-5.46,.2,.12,.04,'tail');lamp(x*1.12,1.2,4.99,.08,.05,.03,'amber');lamp(x*.82,1.2,5.0,.15,.15,.03,'head');lamp(x*1.03,1.2,5.0,.15,.15,.03,'head');}
  const lamps=new THREE.InstancedMesh(lampGeo,lampMat,spots.length),at=new THREE.Matrix4(),tone=new THREE.Color();
  spots.forEach((l,i)=>{lamps.setMatrixAt(i,at.makeScale(l.w,l.h,l.d).setPosition(l.x,l.y,l.z));lamps.setColorAt(i,tone.setRGB(.1,.02,.02));});
  lamps.name='Engine lamps';lamps.frustumCulled=false;body.add(lamps);

  // --- jacks: out and down at a stand ---
  const jack=shop().box(STEEL,0,0,0,.9,.16,.2,.02).box(YELLOW,.36,-.02,0,.14,.2,.22,.02).bar(ALU,[.38,-.05,0],[.38,-.5,0],.05).add(new THREE.CylinderGeometry(.2,.22,.05,18),STEEL,.38,-.5,0),jackGeo=jack.done('Jacks',metal).geometry;
  const jacks=[];
  for (const z of [-1.62,-5.16]) for (const x of [-1,1]) {const m=new THREE.Mesh(jackGeo,metal);m.castShadow=true;if (x<0) m.rotation.y=Math.PI;m.userData={x,z};body.add(m);jacks.push(m);}

  // --- ladder and bucket, in the world: they follow the eye ---
  const boom=new THREE.Group(),sections=[[.92,true],[.76,false],[.6,false]].map(([w,first],i)=>{const m=ladderSection(w,first).done('Ladder '+(i+1),metal);m.frustumCulled=false;boom.add(m);return m;});
  const pedestal=shop().box(STEEL,-.52,.3,0,.14,.7,.7,.04).box(STEEL,.52,.3,0,.14,.7,.7,.04).box(ALU,-.95,.55,-.1,.5,.08,.7,.02).done('Ladder pedestal',metal);
  const bucket=new THREE.Group();
  {
    const b=shop(),m=shop(),w=.98,d=.62,h=.88;
    m.box(STEEL,0,-.03,0,w*2,.06,d*2,.02);
    for (let i=-5;i<=5;i++) m.box(ALU,i*.17,.003,0,.02,.012,d*2-.06);
    // Panels to knee height all round, rounded tube above them, chevrons to the front.
    for (const z of [-d,d]) b.box(RED,0,.3,z,w*2,.5,.035,.012);
    for (const x of [-w,w]) b.box(RED,x,.3,0,.035,.5,d*2,.012);
    for (let k=-4;k<=4;k++) b.add(new THREE.BoxGeometry(.12,.46,.008).rotateZ(.6),k%2?WHITE:YELLOW,k*.2,.3,d+.021);
    for (const y of [.66,h]) { // low enough in front to look down over
      const r=y===h?.024:.016;
      m.bar(ALU,[-w,y,d],[w,y,d],r,12).bar(ALU,[-w,y,-d],[w,y,-d],r,12).bar(ALU,[-w,y,-d],[-w,y,d],r,12).bar(ALU,[w,y,-d],[w,y,d],r,12);
    }
    for (const x of [-w,0,w]) for (const z of [-d,d]) if (x || z<0) m.bar(ALU,[x,0,z],[x,h,z],.02,10);
    for (const x of [-w,w]) for (const z of [-d,d]) m.add(new THREE.SphereGeometry(.034,12,10),ALU,x,h,z);
    const p=b.done('Bucket panels',paint),q=m.done('Bucket rails',metal);
    p.frustumCulled=q.frustumCulled=false;bucket.add(p,q);
  }
  scene.add(root,pedestal,boom,bucket);
  const all=[root,pedestal,boom,bucket],T=new THREE.Vector3(),B=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),Z=new THREE.Vector3(0,0,1),dir=new THREE.Vector3(),O=new THREE.Object3D();
  let spin=0,steerNow=0,clock=0;
  return {
    root,bucket,meshes:all,spots,
    show(on) {for (const g of all) g.visible=on;},
    /**
     * x,y,z,yaw,pitch,roll: the chassis on the road. eye, look (yaw): the bucket is under the eye and faces the way it looks.
     * moved: metres since the last call; steer: radians; jack 0..1 out; siren: lamps flash; night 0..1. low: metres the bucket hangs lower than it would,
     * so that its rail stays out of the picture of whoever stands in it.
     */
    pose({x,y,z,yaw,pitch=0,roll=0,eye,look,moved=0,steer=0,jack=0,alert=true,night=0,brake=0,low=0},dt) {
      clock+=dt;spin+=moved/WHEEL;steerNow+=(steer-steerNow)*Math.min(1,dt*5);
      root.position.set(x,y+.02*jack,z);root.rotation.set(pitch,yaw,roll,'YXZ');
      places.forEach(([px,pz,side,front],i)=>{O.position.set(px,WHEEL-.02*jack,pz);O.rotation.set(0,(side<0?Math.PI:0)+(front?steerNow:0),0,'YXZ');O.rotateX(side<0?-spin:spin);O.updateMatrix();wheelMesh.setMatrixAt(i,O.matrix);});
      wheelMesh.instanceMatrix.needsUpdate=true;
      for (const m of jacks) m.position.set(m.userData.x*(.78+.62*jack),.62-.06*jack,m.userData.z);
      for (const m of jacks) m.visible=jack>.02;
      spots.forEach((l,i)=>{
        const k=l.kind,beat=(clock*2.1+(l.x>0?.5:0)+(i%2)*.12)%1,on=alert && (beat<.13 || beat>.2 && beat<.33);
        if (k==='red') tone.setRGB(on?7:.22,on?.35:.015,on?.2:.012);
        else if (k==='white') tone.setRGB(...(on?[5,5.4,6]:[.3,.32,.36]));
        else if (k==='head') tone.setRGB(...(night>.2?[4.2,3.9,3.2]:[.8,.8,.78]));
        else if (k==='tail') tone.setRGB(.5+brake*3,.02,.015);
        else tone.setRGB(1.2,.45,.05);
        lamps.setColorAt(i,tone);
      });
      lamps.instanceColor.needsUpdate=true;
      // The ladder from its turntable to the bucket's floor.
      root.updateMatrixWorld(true);
      T.set(TURNTABLE.x,TURNTABLE.y,TURNTABLE.z).applyMatrix4(root.matrixWorld);
      const lx=Math.sin(look),lz=Math.cos(look);
      bucket.position.set(eye.x+lx*.24,eye.y-1.6-low,eye.z+lz*.24);bucket.rotation.set(0,look,0);
      B.set(bucket.position.x-lx*.72,bucket.position.y-.02,bucket.position.z-lz*.72);
      dir.copy(B).sub(T);
      const reach=Math.max(1.2,dir.length()),heading=Math.atan2(dir.x,dir.z),rise=Math.atan2(dir.y,Math.hypot(dir.x,dir.z));
      boom.position.copy(T).y+=.42;pedestal.position.copy(T);pedestal.rotation.set(0,heading,0);
      boom.rotation.set(-Math.atan2(B.y-boom.position.y,Math.hypot(dir.x,dir.z)),heading,0,'YXZ');
      const full=Math.max(1,Math.hypot(B.x-boom.position.x,B.y-boom.position.y,B.z-boom.position.z));
      // Nested: each part slides out of the one before; short of one part's length, all of them overlap behind the turntable.
      sections.forEach((m,i)=>{const z=i===0?Math.min(0,full-SECTION):full-SECTION-(full-SECTION)*(2-i)/2;m.position.set(0,i*.055,i===0?z*.5:z);});
      return {heading,rise,reach};
    },
    dispose() {for (const g of all) {scene.remove(g);g.traverse(o=>o.geometry?.dispose());}},
  };
}
