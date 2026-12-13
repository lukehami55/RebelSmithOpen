import * as T from 'three';
import {TUNE_TIME} from './radio.js';

// One painted glass plate shared by both sides. Move the needle in world
// space so tuning doesn't upload a new texture each frame.
function dialGlass() {
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=384;
  const ctx=canvas.getContext('2d');
  const light=ctx.createRadialGradient(512,120,36,512,212,555);
  light.addColorStop(0,'#fff5b7');light.addColorStop(.67,'#eda755');light.addColorStop(1,'#904522');
  ctx.fillStyle=light;ctx.fillRect(0,0,1024,384);
  const ink='#401f17';
  ctx.fillStyle=ink;ctx.textAlign='center';
  ctx.font='900 96px Georgia';
  ctx.fillText('D E A D   A I R',512,108);
  for (let i=0;i<3;i++) for (const side of [-1,1])
    ctx.fillRect(512+side*363,43+18*i,side*(82+16*i),7);
  ctx.fillRect(30,143,964,6);
  ctx.fillRect(30,340,964,6);
  ctx.font='bold 40px Georgia';
  for(let i=0;i<=100;i++) {
    const x=62+i*9;
    ctx.fillRect(x-2,154,i%5?2:5,i%10?i%5?30:56:83);
    if (!(i%10)) ctx.fillText(55+i,x,300);
  }
  // Small pits, old print flecks and oil streaks, identical on both peers.
  for(let i=1;i<9500;i++) {
    ctx.fillStyle=i%4?'#54200c22':'#fff9ca55';
    ctx.fillRect((i*701)%1021,(i*i*67)%383,i%3+1,i%317?2:41);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function receiver(parent,{box,tube},glow) {
  const brass=0xc19250,wood=0x562b20,rim=0x301911,cloth=0x161514;
  box(wood,0,.84,0,1.13,1.25,.79,.078);
  for (const y of [.25,.3,1.388,1.436]) box(brass,0,y,0,1.15,.022,.815,.01);
  const glass=new T.MeshBasicMaterial({map:dialGlass()});
  const needles=[],bulbs=[];
  for(const s of [-1,1]) {
    box(rim,0,1.119,.4*s,1.047,.438,.05,.024);
    box(brass,0,1.119,.425*s,1,.396,.032,.016);
    const plate=new T.Mesh(new T.PlaneGeometry(.954,.358),glass);
    plate.rotation.y=s>0?0:Math.PI;
    plate.position.set(0,1.119,.443*s);parent.add(plate);
    const needle=new T.Mesh(new T.BoxGeometry(.012,.181,.006),new T.MeshBasicMaterial({color:0xc21a10}));
    needle.position.set(0,1.067,.449*s);parent.add(needle);needles.push(needle);
    box(cloth,0,.59,.403*s,.927,.47,.048,.022);
    for(let j=-10;j<=10;j++) box(j%3?wood:brass,j*.041,.59,.433*s,.014,.458,.014);
    for(let j=-2;j<=2;j++) box(wood,0,.59+j*.083,.439*s,.942,.024,.015);
    for (const t of [-1,1]) {
      tube(brass,t*.369,.826,s*.447,.079,.065,Math.PI/2);
      tube(cloth,t*.369,.826,s*.485,.062,.046,Math.PI/2);
      box(brass,t*.369,.858,s*.51,.007,.035,.004);
    }
    box(brass,0,.826,s*.441,.47,.079,.033,.012);
    bulbs.push(glow(parent,0,.83,.477*s,.62,0xff8d32));
    box(rim,.564*s,.8,0,.03,.87,.538,.014);
    for(let j=0;j<12;j++) box(j%4?wood:brass,.584*s,.421+j*.069,0,.037,.039,.527,.009);
    bulbs.push(glow(parent,.61*s,1.02,0,.7,0xffac55));
  }
  return {
    update(on,tuning,time) {
      const t=tuning/TUNE_TIME;
      const position=t?.398*Math.sin(t*14):-.27;
      needles[0].position.x=-position;needles[1].position.x=position;
      const power=on?.93+.07*Math.sin(time*13):.28;
      glass.color.setScalar(power);
      for(const bulb of bulbs) bulb.material.opacity=on?.46+t*.54:0;
    },
    dispose(){glass.map.dispose();},
  };
}
