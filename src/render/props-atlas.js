import * as THREE from 'three';
import {clipped} from './props-shapes.js';

export const cols=4,rows=9;
export const LOT_CELLS={accessible:10,corral:11,menu:12,special:13,clearance:14,air:15,leasing:35};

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
  cell(LOT_CELLS.leasing,()=>{
    ctx.fillStyle='#2f4a3f';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#d8cfae';ctx.lineWidth=3;ctx.strokeRect(7,7,114,114);ctx.fillStyle='#f0ead6';ctx.textAlign='center';ctx.font='bold 19px Georgia';ctx.fillText('APARTMENT',64,42);ctx.fillText('HOMES',64,63);
    ctx.fillStyle='#b8432f';ctx.fillRect(14,76,100,30);ctx.fillStyle='#fff8ea';ctx.font='bold 15px Arial';ctx.fillText('NOW LEASING',64,96);
  });
  cell(LOT_CELLS.air,()=>{
    ctx.fillStyle='#b3202a';ctx.fillRect(0,0,128,128);ctx.fillStyle='#f4f2ec';ctx.textAlign='center';ctx.font='bold 46px Arial';ctx.fillText('AIR',64,58);ctx.font='bold 24px Arial';ctx.fillText('VACUUM',64,96);
  });
}

export function signAtlas() {
  const canvas=document.createElement('canvas');canvas.width=128*cols;canvas.height=128*rows;
  const ctx=canvas.getContext('2d');
  const cell=(i,f)=>{ctx.save();ctx.translate(i%cols*128,Math.floor(i/cols)*128);ctx.beginPath();ctx.rect(0,0,128,128);ctx.clip();f();ctx.restore();};
  const fill=c=>{ctx.fillStyle=c;ctx.fillRect(0,0,128,128);};
  const polygon=(pts,c,stroke,w=2)=>{ctx.beginPath();pts.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();}};
  const text=(s,y,sz,c='#202323',max=116,x=64)=>{ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.font='bold '+sz+'px Arial';ctx.fillText(s,x,y,max);};
  const border=(c,w=3)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.strokeRect(5,5,118,118);};
  cell(0,()=>{fill('#b41f26');polygon(clipped(.762,.762,.762/(2+Math.sqrt(2))).map(([x,y])=>[64+x*151,64-y*151]),'#cb2028','#fffaf0',5);text('STOP',66,50,'#fffdf5',106);});
  const speeds=[25,30,35,40,45,50,55,10,15,20,60,65,70,75,80,85];
  speeds.forEach((speed,i)=>cell(i<7?i+1:i+15,()=>{fill('#f4f3ec');border('#232629');text('SPEED',24,24);text('LIMIT',48,24);text(String(speed),91,65);}));
  cell(8,()=>{fill('#176244');border('#edf2de',3);});
  cell(9,()=>{fill('#164e88');border('#f2f4ed');text('BUS',28,31,'#fff');ctx.fillStyle='#fff';ctx.fillRect(30,49,68,45);ctx.fillRect(35,91,10,11);ctx.fillRect(83,91,10,11);ctx.fillStyle='#164e88';ctx.fillRect(36,54,56,22);text('STOP',114,17,'#fff');});
  drawLotCells(ctx,cell);
  cell(16,()=>{fill('#c62b30');polygon([[10,8],[118,8],[64,115]],'#c62b30','#fffaeb',2);polygon([[19,19],[109,19],[64,99]],'#fff7e5');text('YIELD',45,19,'#be242c',66);});
  cell(17,()=>{fill('#edb52c');polygon([[64,5],[123,64],[64,123],[5,64]],'#edb52c','#252a28',3);
    ctx.lineCap='round';ctx.strokeStyle='#232624';ctx.lineWidth=7;
    for(const points of [[[63,44],[56,61],[60,71],[51,84]],[[57,64],[68,72],[75,81]],[[62,48],[69,58],[78,61]],[[61,48],[51,55],[46,64]]]){
      ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();}
    ctx.beginPath();ctx.arc(66,37,5,0,2*Math.PI);ctx.fillStyle='#232624';ctx.fill();ctx.fillRect(45,90,38,3);});
  cell(18,()=>{fill('#202425');border('#f6f5e9',3);polygon([[10,30],[87,30],[87,12],[119,64],[87,116],[87,96],[10,96]],'#f5f5eb');text('ONE WAY',66,39,'#202425',79,52);});
  cell(19,()=>{fill('#f1f2e8');border('#27644d');text('2 HR',28,26,'#27644d');text('PARKING',58,23,'#27644d');text('8 AM Ã¢â‚¬â€œ 6 PM',94,14,'#27644d');});
  cell(20,()=>{fill('#ebe6d5');ctx.fillStyle='#245e62';ctx.fillRect(0,0,128,22);text('TRANSIT',12,13,'#fff');ctx.strokeStyle='#cac5b6';ctx.lineWidth=2;
    for(let k=0;k<8;k++){ctx.beginPath();ctx.moveTo(k*23,22);ctx.lineTo(k*23-45,128);ctx.stroke();ctx.fillRect(0,38+k*14,128,1);}
    for(const [c,points] of [['#bb563b',[[16,110],[35,82],[57,82],[94,32]]],['#3c7f94',[[10,64],[54,64],[87,96],[119,96]]]]){
      ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=4;points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();for(const [x,y] of points){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();}}});
  cell(21,()=>{fill('#202928');ctx.fillStyle='#d18a46';const hand=new Path2D();
    hand.moveTo(48,93);hand.lineTo(29,62);hand.quadraticCurveTo(25,51,35,54);hand.lineTo(46,67);hand.lineTo(43,33);
    hand.quadraticCurveTo(44,24,50,30);hand.lineTo(54,55);hand.lineTo(52,22);hand.quadraticCurveTo(55,15,60,22);
    hand.lineTo(62,54);hand.lineTo(63,21);hand.quadraticCurveTo(67,15,71,23);hand.lineTo(71,55);
    hand.lineTo(75,31);hand.quadraticCurveTo(81,24,82,33);hand.lineTo(80,71);hand.lineTo(73,94);hand.closePath();ctx.fill(hand);});
  // Warning plates: black on yellow. The bend and the chevron point to the right; their left-hand twins turn the face over.
  cell(32,()=>{fill('#edb52c');polygon([[64,5],[123,64],[64,123],[5,64]],'#edb52c','#252a28',3);
    ctx.strokeStyle='#232624';ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(50,98);ctx.lineTo(50,82);ctx.quadraticCurveTo(50,62,70,49);ctx.stroke();
    polygon([[61,37],[90,34],[78,61]],'#232624');});
  cell(33,()=>{fill('#edb52c');polygon([[22,4],[70,4],[110,64],[70,124],[22,124],[62,64]],'#202321');});
  cell(34,()=>{fill('#edb52c');border('#252a28',3);polygon([[8,64],[34,28],[34,50],[94,50],[94,28],[120,64],[94,100],[94,78],[34,78],[34,100]],'#202321');});
  // Galvanized basket mesh. The adjacent clear texels give the grid a filtered edge at street distance.
  cell(31,()=>{ctx.clearRect(0,0,128,128);ctx.fillStyle='#99a7a6';
    for(let i=0;i<128;i+=16){ctx.fillRect(i,0,3,128);ctx.fillRect(0,i,128,3);}
    ctx.strokeStyle='#aab6b4';ctx.lineWidth=9;ctx.strokeRect(1,1,126,126);});
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.flipY=false;return t;
}
