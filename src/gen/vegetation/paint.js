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
  birch:[[0,0],[.06,.5],[.22,.95],[.38,1],[.5,.86],[.62,.7],[.8,.36],[1,0]],
  maple:[[0,0],[.05,.3],[.0,.62],[.14,.6],[.16,.98],[.32,.72],[.4,.98],[.5,.66],[.56,.42],[.68,.6],[.76,.34],[.86,.28],[1,0]],
  oak:[[0,0],[.08,.2],[.18,.5],[.24,.3],[.36,.82],[.44,.46],[.56,1],[.64,.54],[.76,.82],[.86,.42],[.94,.3],[1,0]],
};

function outline(ctx,shape,length,width,side) {
  const pts=OUTLINES[shape];
  ctx.beginPath();
  ctx.moveTo(0,0);
  if (shape==='maple' || shape==='oak') for (const [t,w] of pts) ctx.lineTo(t*length,w*width*side);
  else {
    ctx.moveTo(0,0);
    for (let i=1;i<pts.length-1;i++) {
      const [t,w]=pts[i],[u,v]=pts[i+1];
      ctx.quadraticCurveTo(t*length,w*width*side,(t+u)/2*length,(w+v)/2*width*side);
    }
    ctx.lineTo(length,0);
  }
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

// Leafy spray: a stem with side shoots, leaves at every node and the tips.
function twig({shape,length,width,colour,shoots=7,per=6,wood=[92,78,58],spread=1}) {
  return p=>{
    const {size:S,random}=p,u=S/512,leaves=[];
    const spine=[];
    for (let i=0;i<=8;i++) spine.push([S*.5+Math.sin(i*.9)*7*u,S*(.985-i*.07)]);
    const lines=[[spine,6*u,2.4*u]];
    for (let i=0;i<shoots;i++) {
      const t=.12+.86*i/(shoots-1),base=spine[Math.min(8,Math.round(t*8))],side=i%2?1:-1;
      const ang=-Math.PI/2+side*(1.25-.75*t)*spread+(random()-.5)*.25,len=S*(.43-.1*t)*(.85+.25*random());
      const line=[];
      for (let k=0;k<=4;k++) line.push([base[0]+Math.cos(ang+side*k*.04)*len*k/4,base[1]+Math.sin(ang)*len*k/4+k*k*1.2*u]);
      lines.push([line,3*u,1.2*u]);
      for (let k=0;k<per;k++) {
        const s=(k+.7)/per,q=line[Math.min(4,Math.round(s*4))],dir=ang+(k%2?1:-1)*(.5+.6*random())*(1-s*.6);
        leaves.push([q[0]+(random()-.5)*14*u,q[1]+(random()-.5)*14*u,dir]);
      }
    }
    for (let k=0;k<4;k++) leaves.push([spine[8][0],spine[8][1]+k*10*u,-Math.PI/2+(k-1.5)*.5]);
    leaves.sort(()=>random()-.5);
    const back=Math.floor(leaves.length*.4);
    const draw=(l,depth)=>leaf(p,random,l[0],l[1],l[2],length*u*(.75+.4*random()),width*u*(.8+.35*random()),shape,colour,depth);
    leaves.slice(0,back).forEach(l=>draw([l[0],l[1],l[2]+(random()-.5)*.8],.15+.35*random()));
    for (const [line,w0,w1] of lines) stem({a:p.a,n:p.n},line,w0,w1,wood);
    bareSpray(p,random,'twig');
    leaves.slice(back).forEach((l,i)=>draw(l,.5+.5*i/(leaves.length-back)));
  };
}

// Whole-branch mass seen from a little distance: many leaves, dark behind, lit in front, ragged rim.
function clump({shape,length,width,colour,count=170,fill=.8}) {
  return p=>{
    const {size:S,random}=p,u=S/512,lobes=[];
    for (let i=0;i<7;i++) {const a=i/7*TAU+random()*.5,r=S*(.2+.07*random());lobes.push([S*.5+Math.cos(a)*r,S*.5+Math.sin(a)*r*.92,S*(.17+.05*random())]);}
    lobes.push([S*.5,S*.5,S*.2]);
    for (let i=0;i<count;i++) {
      const t=i/count,[lx,ly,lr]=lobes[Math.floor(random()*lobes.length)],a=random()*TAU,r=lr*Math.sqrt(random())*(t<.4?fill:1.04);
      const x=lx+Math.cos(a)*r,y=ly+Math.sin(a)*r,out=Math.atan2(y-S*.52,x-S*.5);
      leaf(p,random,x,y,out+(random()-.5)*1.9,length*u*(.7+.5*random()),width*u*(.75+.45*random()),shape,colour,t**1.2);
    }
    bareSpray(p,random,'clump');
  };
}
/**
 * What is left of a card when its leaves are down, for the stem mask: branchlets that fork to twigs a few millimetres thick, side shoots
 * alternating along each at a narrow angle, their tips making the ragged round edge of a bare crown. A twig card is one branchlet, a
 * clump card (drawn for several, and from further off) a fan of them.
 */
export function bareSpray({w:ctx,size:S},random,kind) {
  if (!ctx) return;
  const u=S/512,least=2.1*u,out=(x,y)=>Math.hypot(x-S*.5,y-S*.5)>S*.495;
  ctx.strokeStyle='#fff';ctx.lineCap='round';
  const shoot=(x,y,angle,length,thick,left)=>{
    const n=left>1?5:left?4:2,step=length/n;
    let a=angle,side=random()<.5?1:-1;
    for (let k=0;k<n;k++) {
      // Every shoot wanders, and turns a little to the light at its tip.
      a+=(random()-.5)*.3+Math.cos(a)*-.04;
      const px=x+Math.cos(a)*step,py=y+Math.sin(a)*step;
      if (out(px,py) && py<S*.9) return;
      ctx.lineWidth=Math.max(least,thick*(1-.6*(k+.5)/n));
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px,py);ctx.stroke();
      x=px;y=py;
      if (left && k<n-1) {shoot(x,y,a+side*(.42+.38*random()),length*(1-(k+1)/n)*(.62+.4*random()),thick*(1-.6*(k+1)/n)*.62,left-1);side=-side;}
    }
  };
  if (kind==='twig') shoot(S*.5,S*.99,-Math.PI/2+(random()-.5)*.12,S*.95,7*u,2);
  else for (const a of [-.62,-.2,.2,.62]) shoot(S*.5,S*.99,-Math.PI/2+a+(random()-.5)*.14,S*(.95-.2*Math.abs(a))*(.88+.2*random()),5*u,2);
}

function needles({a,n},random,x,y,angle,length,count,reach,colour,depth,width) {
  for (let i=0;i<count;i++) {
    const t=i/count,px=x+Math.cos(angle)*length*t,py=y+Math.sin(angle)*length*t,side=i%2?1:-1,d=angle+side*(.55+.45*random());
    const l=reach*(.75+.4*random())*(1-.35*t),k=mix(.62,1.08,depth)*(.82+.34*random());
    for (const [ctx,style] of [[a,css(colour,k)],[n,tilt(Math.cos(d)*.5+(random()-.5)*.5,Math.sin(d)*.5+(random()-.5)*.5,150)]]) {
      ctx.strokeStyle=style;ctx.lineWidth=width;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(d)*l,py+Math.sin(d)*l);ctx.stroke();
    }
  }
}

// A flat conifer bough: branchlets taper to the tip, needles along all of them.
function bough({colour,reach,width,pairs=13,angle=.95,wood=[84,66,50],density=1,droop=.1}) {
  return p=>{
    const {size:S,random}=p,u=S/512,spine=[];
    for (let i=0;i<=10;i++) spine.push([S*.5+Math.sin(i*.7)*4*u,S*(.99-i*.094)]);
    for (const pass of [0,1]) {
      for (let i=0;i<pairs;i++) for (const side of [-1,1]) {
        if (pass===0 && random()<.35) continue;
        const t=(i+.4+.4*random())/pairs,q=spine[Math.min(10,Math.floor(t*10))],y=mix(S*.97,S*.1,t);
        const len=S*.47*Math.min(1,(1-t)*1.25+.1)*(.85+.25*random())*(t<.12?.75:1),d=-Math.PI/2+side*(angle+(random()-.5)*.25-.25*t);
        const mid=[q[0]+Math.cos(d)*len*.5,y+Math.sin(d)*len*.5],end=d+side*droop;
        if (pass) stem(p,[[q[0],y],mid],2.2*u,1.2*u,wood);
        needles(p,random,q[0],y,d,len*.55,Math.round(len*.2/u*density),reach*u,colour,pass?.5+.5*random():.1+.2*random(),width*u);
        needles(p,random,mid[0],mid[1],end,len*.5,Math.round(len*.2/u*density),reach*u*.95,colour,pass?.6+.4*random():.15,width*u);
        for (const s2 of [-1,1]) needles(p,random,mid[0],mid[1],end+s2*.7,len*.3,Math.round(len*.1/u*density),reach*u*.85,colour,pass?.5+.5*random():.2,width*u);
      }
      if (!pass) stem(p,spine,5*u,2*u,wood);
    }
    needles(p,random,spine[8][0],spine[8][1],-Math.PI/2,S*.17,34,reach*u,colour,.9,width*u);
  };
}

// A pine's spray: shoots that spread from the bough like fingers, each a brush of long needles swept forward to a point. Between the
// brushes the sky shows, and the outline stays spiky when the needles themselves are too fine to see.
function brushes({colour,shoots,length,reach,width,rows=30}) {
  return p=>{
    const {size:S,random}=p,u=S/512,list=[];
    for (let i=0;i<shoots;i++) {
      const a=-Math.PI/2+((i+random())/shoots-.5)*TAU*.86,r=S*(.03+.24*random());
      list.push([S*.5+Math.cos(a)*r,S*.56+Math.sin(a)*r,a+(random()-.5)*.5]);
    }
    for (let i=list.length-1;i>0;i--) {const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
    list.forEach(([x,y],i)=>{if (i%4===0) stem(p,[[S*.5,S*.97],[mix(S*.5,x,.45),mix(S*.8,y,.55)],[x,y]],4*u,1.8*u,[96,72,52]);});
    list.forEach(([x,y,a],i)=>{
      const depth=i/shoots,l=length*u*(.8+.4*random());
      stem(p,[[x,y],[x+Math.cos(a)*l*.8,y+Math.sin(a)*l*.8]],2.4*u,1.4*u,[104,82,54]);
      for (let k=0;k<rows;k++) for (const side of [-1,1]) {
        // Longest behind the middle of the shoot, closing on its tip.
        const t=(k+random())/rows,d=a+side*(.62-.36*t+.2*random()),n=reach*u*(.62+.5*random())*(1-.45*t),c=mix(.58,1.1,depth)*(.8+.34*random());
        const bx=x+Math.cos(a)*l*t,by=y+Math.sin(a)*l*t;
        for (const [ctx,style] of [[p.a,css(colour,c)],[p.n,tilt(Math.cos(d)*.6,Math.sin(d)*.6,150)]]) {
          ctx.strokeStyle=style;ctx.lineWidth=width*u;ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+Math.cos(d)*n,by+Math.sin(d)*n);ctx.stroke();
        }
      }
    });
  };
}

// Compound leaves with paired leaflets (mesquite, palo verde, fern).
function pinnate({colour,fronds,leaflets,length,width,spread=1.5,wood=[96,88,58]}) {
  return p=>{
    const {size:S,random}=p,u=S/512;
    for (let f=0;f<fronds;f++) {
      const depth=f/fronds,ang=-Math.PI/2+(random()-.5)*2*spread,len=S*(.3+.16*random()),x=S*.5+(random()-.5)*S*.3*Math.min(1,spread),y=S*(.93-.36*random()),curve=(random()-.5)*.6;
      const at=t=>[x+Math.cos(ang+curve*t)*len*t,y+Math.sin(ang+curve*t)*len*t];
      stem(p,[[S*.5,S*.97],[x,y]],3*u,1.6*u,wood);
      stem(p,[at(0),at(.35),at(.7),at(1)],2*u,1*u,wood);
      for (let k=0;k<leaflets;k++) for (const s of [-1,1]) {
        const t=.12+.88*k/leaflets,[px,py]=at(t);
        leaf(p,random,px,py,ang+curve*t+s*1.1,length*u*(1-.35*t),width*u,'narrow',colour,.3+.7*depth);
      }
    }
  };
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

function grass(p) {
  const {size:S,random}=p,u=S/512;
  for (let i=0;i<120;i++) {
    const x=S*(.5+(random()-.5)*.34),a=-Math.PI/2+(x/S-.5)*2.6+(random()-.5)*.5,l=S*(.5+.4*random()),c=mix(.6,1.1,i/120);
    for (const [ctx,style] of [[p.a,css([134,134,76],c*(.85+.3*random()))],[p.n,tilt(Math.cos(a)*.6,-.3,200)]]) {
      ctx.strokeStyle=style;ctx.lineWidth=(2.4+1.6*random())*u;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x,S*.995);
      ctx.quadraticCurveTo(x+Math.cos(a)*l*.45,S-l*.62,x+Math.cos(a)*l*.95,S*.99+Math.sin(a)*l);
      ctx.stroke();
    }
  }
}

function flower(p) {
  const {size:S,random}=p,u=S/512;
  for (let i=0;i<70;i++) leaf(p,random,S*(.5+(random()-.5)*.5),S*(.95-.4*random()),-Math.PI/2+(random()-.5)*2,60*u,12*u,'oval',[84,112,50],i/70);
  const tones=[[206,92,104],[222,188,84],[226,222,214],[162,110,178]];
  for (let i=0;i<44;i++) {
    const x=S*(.5+(random()-.5)*.74),y=S*(.12+.55*random()),c=tones[Math.floor(random()*4)],r=(15+9*random())*u;
    for (let k=0;k<6;k++) {
      const a=k/6*TAU;
      for (const [ctx,style] of [[p.a,css(c,.85+.25*random())],[p.n,tilt(Math.cos(a)*.4,Math.sin(a)*.4,190)]]) {
        ctx.fillStyle=style;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,r*.55,r*.34,a,0,TAU);ctx.fill();
      }
    }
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
    im.data.set([128-Math.max(-1,Math.min(1,dx))*100,128-Math.max(-1,Math.min(1,dy))*100,0,255],o);
  }
  a.putImageData(ia,0,0);n.putImageData(im,0,0);
}

function barkRough(p) {
  const {a,n,size:S,random,bark,barkNormal}=p;
  if (bark && barkNormal) {
    a.drawImage(bark,0,0,S,S);
    n.drawImage(barkNormal,0,0,S,S);
    // Keep the photo's normal, clear its transmission.
    n.globalCompositeOperation='multiply';n.fillStyle='rgb(255,255,0)';n.fillRect(0,0,S,S);n.globalCompositeOperation='source-over';
    return;
  }
  const f=noise(random,16),g=noise(random,64);
  field(p,(u,v)=>.6*Math.abs(f(u*16,v*4)-.5)*2+.4*g(u*64,v*32),v=>[78+v*70,68+v*62,56+v*52]);
}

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

// Needles give back a half to two thirds of the light broad leaves do: pines and spruces are the dark trees of any wood.
const G={maple:[90,114,56],oak:[86,106,56],oval:[88,112,58],fine:[100,122,60],birch:[104,126,62],narrow:[100,120,82],spruce:[69,94,64],pine:[76,96,58],
  cedar:[68,91,50],pinnate:[116,134,74],shrub:[84,114,50]};

import {cropPainters} from './crop-paint.js';
export const PAINTERS={
  ...cropPainters,
  twigMaple:twig({shape:'maple',length:40,width:23,colour:G.maple,shoots:13,per:13}),
  twigOak:twig({shape:'oak',length:40,width:17,colour:G.oak,shoots:13,per:14}),
  twigOval:twig({shape:'oval',length:36,width:14,colour:G.oval,shoots:13,per:14}),
  twigFine:twig({shape:'oval',length:32,width:10,colour:G.fine,shoots:13,per:15}),
  twigBirch:twig({shape:'birch',length:36,width:17,colour:G.birch,shoots:12,per:13,wood:[84,62,48]}),
  twigNarrow:twig({shape:'narrow',length:98,width:9,colour:G.narrow,shoots:9,per:8,spread:.9}),
  twigSpruce:bough({colour:G.spruce,reach:19,width:2.5,pairs:15,angle:.92}),
  twigPine:brushes({colour:G.pine,shoots:34,length:118,reach:42,width:2.6,rows:26}),
  twigCedar:bough({colour:G.cedar,reach:13,width:4,pairs:16,angle:.74,droop:-.15,wood:[88,74,52],density:1.15}),
  frond,fan,
  twigPinnate:pinnate({colour:G.pinnate,fronds:24,leaflets:15,length:24,width:5}),
  clumpMaple:clump({shape:'maple',length:28,width:16,colour:G.maple,count:780}),
  clumpOak:clump({shape:'oak',length:29,width:13,colour:G.oak,count:860}),
  clumpOval:clump({shape:'oval',length:26,width:10,colour:G.oval,count:900}),
  clumpFine:clump({shape:'oval',length:28,width:8.5,colour:G.fine,count:620}),
  clumpBirch:clump({shape:'birch',length:23,width:11,colour:G.birch,count:900}),
  clumpNarrow:clump({shape:'narrow',length:60,width:6,colour:G.narrow,count:430}),
  clumpSpruce:bough({colour:G.spruce,reach:24,width:3.6,pairs:13,angle:.85,density:1.1}),
  clumpPine:brushes({colour:G.pine,shoots:64,length:88,reach:30,width:3,rows:18}),
  clumpCedar:bough({colour:G.cedar,reach:18,width:5,pairs:14,angle:.7,droop:-.15,wood:[88,74,52],density:1.15}),
  clumpPinnate:pinnate({colour:G.pinnate,fronds:52,leaflets:13,length:24,width:5.5,spread:2.6}),
  shrub:clump({shape:'oval',length:30,width:11,colour:G.shrub,count:560,fill:.95}),
  grass,flower,blade,barkRough,barkBirch,barkSmooth,barkPalm,barkPine,solid,
};
