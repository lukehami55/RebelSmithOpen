// Furniture of lots, drive-throughs and forecourts, built from the same parts and atlas as props.js.
// Front of each piece faces +z.
export const LOT_CELLS={accessible:10,corral:11,menu:12,special:13,clearance:14,air:15};

/** Draws the lot signs into the prop atlas. cell(i, f) clips to one 128 px square; ctx is its 2d context. */
export function drawLotCells(ctx,cell) {
  cell(LOT_CELLS.accessible,()=>{
    ctx.fillStyle='#f2f1ec';ctx.fillRect(0,0,128,128);ctx.fillStyle='#14509c';ctx.fillRect(8,6,112,78);
    ctx.strokeStyle='#f6f6f4';ctx.lineWidth=6;ctx.beginPath();ctx.arc(62,58,17,.4,Math.PI*1.75);ctx.stroke();
    ctx.beginPath();ctx.moveTo(60,26);ctx.lineTo(60,50);ctx.lineTo(80,50);ctx.lineTo(90,72);ctx.stroke();
    ctx.fillStyle='#f6f6f4';ctx.beginPath();ctx.arc(60,18,6,0,7);ctx.fill();
    ctx.fillStyle='#12602f';ctx.textAlign='center';ctx.font='bold 17px Arial';ctx.fillText('RESERVED',64,104);ctx.fillText('PARKING',64,122);
  });
  cell(LOT_CELLS.corral,()=>{
    ctx.fillStyle='#1d5fa8';ctx.fillRect(0,0,128,128);ctx.fillStyle='#f4f4f1';ctx.textAlign='center';ctx.font='bold 24px Arial';ctx.fillText('CART',64,52);ctx.fillText('RETURN',64,84);
  });
  cell(LOT_CELLS.menu,()=>{
    ctx.fillStyle='#2a2220';ctx.fillRect(0,0,128,128);ctx.fillStyle='#e9d9b4';ctx.fillRect(4,4,120,16);
    const tones=['#b5702f','#c99a4a','#8f4c2a','#d8b36a','#7f5a36','#c4542f'];
    for (let r=0;r<3;r++) for (let k=0;k<3;k++) {
      const x=6+k*40,y=24+r*34;
      ctx.fillStyle='#f2e8d2';ctx.fillRect(x,y,36,30);ctx.fillStyle=tones[(r*3+k)%6];ctx.beginPath();ctx.ellipse(x+18,y+12,12,8,0,0,7);ctx.fill();
      ctx.fillStyle='#5a4636';ctx.fillRect(x+4,y+22,20,2);ctx.fillRect(x+4,y+26,14,2);ctx.fillStyle='#a3341f';ctx.fillRect(x+27,y+23,6,5);
    }
  });
  cell(LOT_CELLS.special,()=>{
    ctx.fillStyle='#c73a26';ctx.fillRect(0,0,128,128);ctx.fillStyle='#f4e3b8';ctx.beginPath();ctx.ellipse(64,56,42,30,0,0,7);ctx.fill();
    ctx.fillStyle='#9a5a2a';ctx.beginPath();ctx.ellipse(64,54,28,18,0,0,7);ctx.fill();ctx.fillStyle='#f7f1e4';ctx.textAlign='center';ctx.font='bold 20px Arial';ctx.fillText('ORDER HERE',64,112);
  });
  cell(LOT_CELLS.clearance,()=>{
    ctx.fillStyle='#e8bd22';ctx.fillRect(0,0,128,128);ctx.fillStyle='#171717';ctx.fillRect(0,46,128,36);ctx.fillStyle='#f2c62c';ctx.textAlign='center';ctx.font='bold 17px Arial';ctx.fillText('CLEARANCE 9 FT',64,70);
    for (let k=-1;k<9;k++) for (const y of [0,82]) {ctx.fillStyle='#171717';ctx.beginPath();ctx.moveTo(k*28,y+46);ctx.lineTo(k*28+14,y+46);ctx.lineTo(k*28+34,y);ctx.lineTo(k*28+20,y);ctx.fill();}
  });
  cell(LOT_CELLS.air,()=>{
    ctx.fillStyle='#b3202a';ctx.fillRect(0,0,128,128);ctx.fillStyle='#f4f2ec';ctx.textAlign='center';ctx.font='bold 46px Arial';ctx.fillText('AIR',64,58);ctx.font='bold 24px Arial';ctx.fillText('VACUUM',64,96);
  });
}

export function lotKinds({THREE,C,cyl,box,bar,curve,face,plate,make,at,signPost}) {
  const board=(w,h,cell,x,y,z,frame=C.dark)=>[box(w+.12,h+.12,.14,frame,x,y,z-.09),at(face(new THREE.PlaneGeometry(w,h),cell,0,0),x,y,z)];
  const rail=(a,b,r=.024,c=C.galv)=>bar(a,b,r,c,6);
  const corral=[];
  for (const x of [-1.22,1.22]) {
    for (const z of [-2.4,-.8,.8,2.4]) corral.push(rail([x,-.1,z],[x,1.05,z],.03));
    for (const y of [.35,.68,1.03]) corral.push(rail([x,y,-2.4],[x,y,2.4]));
  }
  for (const y of [.35,.68,1.03]) corral.push(rail([-1.22,y,2.4],[1.22,y,2.4]));
  corral.push(rail([-1.22,1,-2.4],[-1.22,2.5,-2.4],.03),rail([1.22,1,-2.4],[1.22,2.5,-2.4],.03),rail([-1.22,2.46,-2.4],[1.22,2.46,-2.4],.03));
  corral.push(...board(1.5,.42,LOT_CELLS.corral,0,2.2,-2.36),at(face(new THREE.PlaneGeometry(1.5,.42),LOT_CELLS.corral,0,0),0,2.2,-2.5,0,Math.PI,0));
  // A nest of carts.
  const cart=z=>[box(.5,.4,.72,'#8e9499',0,.72,z),box(.44,.06,.66,'#6f7478',0,.28,z),rail([-.24,.95,z-.38],[.24,.95,z-.38],.022,'#b5302a'),...[-.2,.2].flatMap(x=>[cyl(.06,.06,.04,C.black,x,.04,z-.28,8),cyl(.06,.06,.04,C.black,x,.04,z+.28,8),rail([x,.1,z-.28],[x,.7,z-.3],.014),rail([x,.1,z+.28],[x,.55,z+.3],.014)])];
  const carts=[];
  for (const [x,n] of [[-.55,5],[.5,3]]) for (let k=0;k<n;k++) carts.push(...cart(0).map(g=>at(g,x,0,1.75-k*.34)));
  return {
    'lot.accessible':make([signPost(2.1),face(new THREE.PlaneGeometry(.31,.46),LOT_CELLS.accessible,1.75,.012),at(plate(new THREE.PlaneGeometry(.31,.46)),0,1.75,-.04,0,Math.PI,0),cyl(.09,.09,.9,'#d7a51c',0,0,-.02,10)],120),
    'lot.stop':make([box(1.83,.13,.17,'#b9b6ad',0,.06,0),box(1.5,.03,.1,'#c4c1b8',0,.14,0)],95,false),
    'lot.corral':make([...corral,...carts],170),
    'lot.menu':make([box(2.5,.14,.5,C.concrete,0,.05,-.1),...[-.95,.95].map(x=>box(.12,1.1,.12,C.dark,x,.6,-.1)),...board(.82,1.35,LOT_CELLS.menu,-.88,1.65,.02),...board(.82,1.35,LOT_CELLS.menu,0,1.65,.02),...board(.82,1.35,LOT_CELLS.special,.88,1.65,.02),box(2.85,.08,.5,C.dark,0,2.42,-.02)],190),
    'lot.speaker':make([box(.5,.1,.4,C.concrete,0,.04,0),box(.3,1.35,.2,C.dark,0,.72,0),box(.24,.3,.03,'#555b60',0,1.12,.11),cyl(.035,.035,.02,'#c9c4b8',0,.9,.11,10),box(.2,.12,.02,'#3d6f86',0,.72,.11)],120),
    'lot.clearance':make([cyl(.12,.12,.3,C.concrete,0,-.1,0,12),cyl(.07,.06,3.05,C.yellow,0,.1,0,10),bar([0,3,0],[2.9,3,0],.045,C.yellow,8),...[.7,2.2].map(x=>bar([x,3,0],[x,2.82,0],.012,C.dark,5)),box(2,.2,.06,'#e8bd22',1.45,2.74,-.04),at(face(new THREE.PlaneGeometry(2,.2),LOT_CELLS.clearance,0,0),1.45,2.74,0)],170),
    'lot.air':make([box(1.1,.14,.7,C.concrete,0,.05,0),box(.62,1.35,.42,'#b9bcbd',0,.8,0),box(.66,.1,.46,'#b3202a',0,1.52,0),at(face(new THREE.PlaneGeometry(.5,.5),LOT_CELLS.air,0,0),0,1.2,.215),curve([[.31,.9,.1],[.5,.6,.2],[.42,.35,.24],[.34,.75,.2]],.022,C.black,6),curve([[-.31,.95,.1],[-.55,.5,.2],[-.45,.2,.3],[-.34,.8,.2]],.034,'#3a3d40',6)],130),
    'lot.bollard':make([cyl(.085,.085,1.02,C.yellow,0,-.02,0,12),cyl(.085,.03,.05,C.yellow,0,1,0,12)],130),
  };
}
