// 2D painters for the vegetation texture arrays. `a` receives colour, `n` the
// surface: red/green tilt of each leaf, blue transmission (leaf 1, wood 0).
// Sprites grow from the bottom centre; y is down, as in a canvas.
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const css=([r,g,b],k=1)=>`rgb(${Math.round(Math.max(0,Math.min(255,r*k)))},${Math.round(Math.max(0,Math.min(255,g*k)))},${Math.round(Math.max(0,Math.min(255,b*k)))})`;
const tilt=(x,y,t=230)=>`rgb(${Math.round(128+x*110)},${Math.round(128+y*110)},${t})`;

// Outline of half a leaf: points [along 0..1, half width 0..1].
const OUTLINES={
  oval:[[0,0],[.12,.42],[.3,.84],[.48,1],[.66,.86],[.84,.45],[1,0]],
  narrow:[[0,0],[.1,.5],[.28,.95],[.5,1],[.75,.6],[1,0]],
};

function outline(ctx,shape,length,width,side) {
  const pts=OUTLINES[shape];
  ctx.beginPath();
  ctx.moveTo(0,0);
  for (let i=1;i<pts.length-1;i++) {
    const [t,w]=pts[i],[u,v]=pts[i+1];
    ctx.quadraticCurveTo(t*length,w*width*side,(t+u)/2*length,(w+v)/2*width*side);
  }
  ctx.lineTo(length,0);
  ctx.lineTo(0,0);
  ctx.closePath();
}

/** One folded leaf pointing along `angle`. depth 0 (back, shaded) .. 1 (front, lit). */
function leaf({a,n},random,x,y,angle,length,width,shape,colour,depth) {
  const k=mix(.6,1.04,depth)*(.9+.2*random()),hue=(random()-.5)*16,c=[colour[0]+hue,colour[1]+hue*.35,colour[2]-hue*.4];
  // A leaf rarely faces the viewer squarely: foreshorten it and give it a tilt.
  const turn=.55+.45*random(),tx=(random()-.5)*1.5,ty=(random()-.5)*1.5,w=width*turn;
  for (const side of [-1,1]) {
    const lit=side*Math.sin(angle)>0?1.06:.9;
    for (const [ctx,style] of [[a,css(c,k*lit)],[n,tilt(tx*.6-Math.sin(angle)*side*.35,ty*.6+Math.cos(angle)*side*.35)]]) {
      ctx.save();
      ctx.translate(x,y);ctx.rotate(angle);
      ctx.fillStyle=style;
      outline(ctx,shape,length,w,side);
      ctx.fill();
      ctx.restore();
    }
  }
  a.save();
  a.translate(x,y);a.rotate(angle);
  a.strokeStyle=css([c[0]*1.2+18,c[1]*1.12+14,c[2]*1.1+10],k);
  a.lineWidth=Math.max(.8,length*.028);
  a.beginPath();a.moveTo(0,0);a.lineTo(length*.92,0);
  if (length>44) for (const s of [-1,1]) for (const t of [.25,.45,.65]) {a.moveTo(t*length,0);a.lineTo((t+.2)*length,s*w*.6);}
  a.globalAlpha=.32;
  a.stroke();
  a.restore();
}

function stem({a,n,w},points,w0,w1,colour) {
  // The stem mask (w) is what stays when the leaves are down.
  for (const [ctx,style,k] of [[a,css(colour),1],[n,tilt(0,0,30),1],...(w?[[w,'#fff',1]]:[])]) {
    ctx.strokeStyle=style;ctx.lineCap='round';
    for (let i=1;i<points.length;i++) {
      ctx.lineWidth=mix(w0,w1,i/points.length)*k;
      ctx.beginPath();ctx.moveTo(...points[i-1]);ctx.lineTo(...points[i]);ctx.stroke();
    }
  }
}

function frond(p) {
  // A whole feather frond laid along v; geometry bends it.
  const {size:S,random}=p,u=S/512,colour=[86,108,58];
  // Leaflets of uneven length and lie, with sky between them: set close they close up into a banana leaf a few metres off.
  for (const pass of [0,1]) for (let i=0;i<42;i++) for (const side of [-1,1]) {
    const t=(i+random()*.7)/42,y=S*(.97-.93*t),l=S*.46*Math.sin(Math.PI*Math.min(1,.2+t*.78))**.7*(.74+.32*random()),d=-Math.PI/2+side*(1.12-.5*t+(random()-.5)*.3);
    leaf(p,random,S*.5,y,d,l,(pass?5.6:4.4)*u,'narrow',colour,pass?.6+.4*random():.2);
  }
  stem(p,[[S*.5,S],[S*.5,S*.5],[S*.5,S*.05]],7*u,2*u,[142,146,86]);
}

function fan(p) {
  const {size:S,random}=p,u=S/512,cx=S*.5,cy=S*.62;
  stem(p,[[cx,S],[cx,cy]],9*u,7*u,[132,140,78]);
  for (let i=0;i<46;i++) {
    const t=i/45,a=-Math.PI/2+(t-.5)*4.6,l=S*(.36+.09*Math.cos((t-.5)*3))*(.92+.12*random());
    leaf(p,random,cx,cy,a,l,11*u,'narrow',[94,114,68],i%2?.95:.6);
  }
}

function blade(p) {
  // One succulent blade: agave and yucca leaves share it.
  const {a,n,size:S}=p,g=a.createLinearGradient(S*.2,0,S*.8,0);
  g.addColorStop(0,'rgb(96,120,96)');g.addColorStop(.5,'rgb(142,164,134)');g.addColorStop(1,'rgb(90,112,92)');
  const h=n.createLinearGradient(S*.2,0,S*.8,0);
  h.addColorStop(0,tilt(-.8,0,60));h.addColorStop(.5,tilt(0,0,60));h.addColorStop(1,tilt(.8,0,60));
  for (const [ctx,style] of [[a,g],[n,h]]) {
    ctx.fillStyle=style;ctx.beginPath();ctx.moveTo(S*.3,S);ctx.quadraticCurveTo(S*.1,S*.5,S*.5,S*.01);ctx.quadraticCurveTo(S*.9,S*.5,S*.7,S);ctx.fill();
  }
  a.strokeStyle='rgb(112,104,70)';a.lineWidth=S*.012;a.beginPath();a.moveTo(S*.3,S);a.quadraticCurveTo(S*.1,S*.5,S*.5,S*.01);a.quadraticCurveTo(S*.9,S*.5,S*.7,S);a.stroke();
}

// Tileable smooth noise for barks without a photo.
function noise(random,period) {
  const g=new Float32Array(period*period).map(()=>random());
  const at=(i,j)=>g[((j%period)+period)%period*period+((i%period)+period)%period];
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,s=a*a*(3-2*a),t=b*b*(3-2*b);
    return mix(mix(at(i,j),at(i+1,j),s),mix(at(i,j+1),at(i+1,j+1),s),t);
  };
}

function field(p,height,colour) {
  const {a,n,size:S}=p,ia=a.createImageData(S,S),im=n.createImageData(S,S),h=new Float32Array(S*S);
  for (let y=0;y<S;y++) for (let x=0;x<S;x++) h[y*S+x]=height(x/S,y/S);
  for (let y=0;y<S;y++) for (let x=0;x<S;x++) {
    const k=y*S+x,o=k*4,v=h[k],dx=(h[y*S+(x+1)%S]-h[y*S+(x+S-1)%S])*S/90,dy=(h[((y+1)%S)*S+x]-h[((y+S-1)%S)*S+x])*S/90,c=colour(v,x/S,y/S);
    ia.data.set([c[0],c[1],c[2],255],o);
    im.data.set([128-Math.max(-1,Math.min(1,dx))*100,128-Math.max(-1,Math.min(1,dy))*100,Math.max(0,Math.min(1,v))*255,255],o);
  }
  a.putImageData(ia,0,0);n.putImageData(im,0,0);
}

/** A photographed bark; were its photograph missing, ridges drawn by noise. */
const photographed=name=>p=>{
  const {a,n,size:S,random,photos}=p,[bark,barkNormal]=photos[name] ?? [];
  if (bark && barkNormal) {
    a.drawImage(bark,0,0,S,S);
    n.drawImage(barkNormal,0,0,S,S);
    // (Its blue is how high the bark stands there, 0 the bottom of a crack: materials.js RELIEF. The one of branches has none.)
    if (name==='rough') {n.globalCompositeOperation='multiply';n.fillStyle='rgb(255,255,0)';n.fillRect(0,0,S,S);n.globalCompositeOperation='source-over';}
    return;
  }
  const f=noise(random,16),g=noise(random,64);
  field(p,(u,v)=>.6*Math.abs(f(u*16,v*4)-.5)*2+.4*g(u*64,v*32),v=>[78+v*70,68+v*62,56+v*52]);
};

function barkBirch(p) {
  const f=noise(p.random,16),g=noise(p.random,64),h=noise(p.random,32);
  field(p,(u,v)=>g(u*64,v*64)*.2+(f(u*4,v*64)>.8?0:.5),(v,u,w)=>{
    const scar=h(u*8,w*32)*.6+f(u*4,w*64)*.4,mark=scar>.64?.3:scar>.58?.7:1,patch=f(u*4+3,w*4),k=(.78+.2*g(u*64,w*64))*mark*(.74+.34*patch);
    return [184*k,173*k,156*k-10*patch];
  });
}

function barkSmooth(p) {
  const f=noise(p.random,16),g=noise(p.random,64);
  field(p,(u,v)=>.5*f(u*16,v*8)+.3*g(u*64,v*64),(v,u,w)=>{const m=f(u*8,w*4);return [96+m*38-v*34,89+m*32-v*32,78+m*24-v*28];});
}

function barkPalm(p) {
  const f=noise(p.random,32);
  field(p,(u,v)=>{const ring=(v*14+f(u*8,v*8)*.35)%1;return Math.min(1,ring*1.6)*.6+f(u*32,v*32)*.4;},v=>[90+v*61,83+v*57,73+v*52]);
}

function barkPine(p) {
  const f=noise(p.random,16),g=noise(p.random,64);
  field(p,(u,v)=>{
    const e=Math.abs(f(u*16+f(u*8,v*4)*1.4,v*5.333)-.5)*2;
    return Math.min(1,e*2.4)*.75+g(u*64,v*64)*.25;
  },v=>[72+v*66,60+v*50,50+v*42]);
}

function solid(p) {
  const f=noise(p.random,16),g=noise(p.random,64);
  field(p,(u,v)=>f(u*16,v*16)*.6+g(u*64,v*64)*.4,v=>{const k=150+v*80;return [k,k,k];});
}

import {cropPainters} from './crop-paint.js';
export const PAINTERS={
  ...cropPainters,
  frond,fan,
  blade,barkRough:photographed('rough'),barkFurrow:photographed('furrow'),barkRidge:photographed('ridge'),barkPlate:photographed('plate'),barkPlane:photographed('plane'),barkSkin:photographed('skin'),barkBirch,barkSmooth,barkPalm,barkPine,solid,
};
