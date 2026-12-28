// Small fitted pieces in the opening's own frame. All heights and widths are metres.
import {box,polygon} from './mesh.js';
import {FINISH,scale} from './style.js';
import {FADE} from './shell.js';

const paint=[FINISH.paint,FADE.fine],metal=[FINISH.metal,FADE.fine];
const bronze=[.15,.105,.059],rubber=[.024,.021,.018],brass=[.43,.32,.17],lock=[FINISH.bare,FADE.fine];
// Two small castings per leaf. Reuse their unit circles across every address.
const circle=n=>Array.from({length:n},(_,j)=>[Math.cos(j*Math.PI*2/n),Math.sin(j*Math.PI*2/n)]);
const roses=[[1.005,.038,.016,.082,circle(6)],[1.14,.03,.025,.042,circle(5)]];

// The generator has already emitted the mapped glyphs when it finishes the
// facade. Fit that owner's text to the clear strip between door and transom.
export function fitDoorNumber(sink) {
  const door=sink.numberDoor;
  if (!door || door.owner!==sink.owner) return;
  const signs=sink.buffers.get('bldgSignallfalse'),part=signs?.parts.at(-1);
  if (!part || part.id!==sink.owner) return;
  const {F,s,y,w,h}=door,head=y+h,proud=(door.headDepth ?? 0)+.008;
  if (door.room!==undefined && head+.15>door.room) return;
  const base=F(s,head,0),right=F(s+1,head,0).map((v,i)=>v-base[i]);
  const first=signs.i[part.start],last=signs.i[part.start+part.count-1];
  let low=Infinity,high=-Infinity,bottom=Infinity;
  const u=k=>(signs.p[k*3]-base[0])*right[0]+(signs.p[k*3+2]-base[2])*right[2];
  for (let k=first;k<=last;k++) {
    const t=u(k);
    low=Math.min(low,t);high=Math.max(high,t);bottom=Math.min(bottom,signs.p[k*3+1]);
  }
  const cell=signs.p[(first+2)*3+1]-signs.p[first*3+1];
  if (!(cell>0)) return;
  const factor=Math.min(.155/cell,(w-.075)/(high-low)),mid=(low+high)/2;
  const half=(high-low)*factor/2+.019;
  const plate=sink.near('bldgTrim',FADE.trim);
  polygon(plate,[F(s-half,head+.001,proud),F(s+half,head+.001,proud),
    F(s+half,head+.131,proud),F(s-half,head+.131,proud)],[.04,.038,.033],null,[FINISH.paint,FADE.trim]);
  for (let k=first;k<=last;k++) {
    const t=(u(k)-mid)*factor,h=(signs.p[k*3+1]-bottom)*factor;
    signs.p.set(F(s+t,head-.021+h,proud+.002),k*3);
    signs.c.set([247,242,226],k*3);
  }
}

export function entryFittings(sink,F,s,y,w,sideLight,recessed=false) {
  if (sink.numberDoor?.owner!==sink.owner) sink.numberDoor={F,s,y,w,h:sink.lastPane?.h ?? 2.08,owner:sink.owner};
  const b=sink.near('bldgTrim',FADE.fine),right=s+w/2;
  box(b,F,s-w/2-.014,right+.014,y-.029,y+.012,0,.11,[.28,.26,.22],metal,'bd');
  // The leaf of a recessed door stands behind the wall, where only the pane draws it.
  if (recessed) return;
  // Measure the lock backset from the leaf, clear of the glass and its
  // divider. Keep the sidelight width in step with shaders/opening.js.
  const edge=right-(sideLight?Math.min(.565,w*.365)+.04:0),latch=edge-.105;
  for (const [height,r,outer,front,points] of roses) {
    const sides=points.length,rim=[],base=[];
    for (const [dx,dy] of points) {
      rim.push(F(latch+dx*outer,y+height+dy*outer,front));
      base.push(F(latch+dx*r,y+height+dy*r,.016));
    }
    polygon(b,rim,brass,null,lock);
    for (let j=0;j<sides;j++) polygon(b,[base[j],base[(j+1)%sides],rim[(j+1)%sides],rim[j]],bronze,null,lock);
  }
  polygon(b,[F(latch-.006,y+1.13,.043),F(latch+.006,y+1.13,.043),F(latch,y+1.153,.043)],rubber,null,metal);
  box(b,F,latch-.112,latch+.015,y+.995,y+1.015,.079,.099,brass,lock,'');
  const bell=right+.049;
  box(b,F,bell-.019,bell+.019,y+1.105,y+1.195,.008,.061,bronze,metal,'b');
  polygon(b,[F(bell-.011,y+1.13,.063),F(bell+.011,y+1.13,.063),
    F(bell+.011,y+1.166,.063),F(bell-.011,y+1.166,.063)],[.76,.64,.41],null,metal);
}

export function transom(sink,F,s,y,w,colour) {
  const b=sink.near('bldgTrim',FADE.fine),a=s-w/2,c=s+w/2,h=.245;
  polygon(b,[F(a,y,.022),F(c,y,.022),F(c,y+h,.022),F(a,y+h,.022)],[.105,.142,.161],null,[FINISH.glass,FADE.fine]);
  for (const edge of [a,c-.043]) box(b,F,edge,edge+.043,y,y+h,0,.049,colour,paint,'bud');
  box(b,F,a-.012,c+.012,y+h,y+h+.045,0,.055,colour,paint,'b');
  box(b,F,a,c,y-.012,y+.025,.019,.042,colour,paint,'b');
  const lights=w>1.35?4:3;
  for (let i=1;i<lights;i++) {
    const t=a+w*i/lights;
    box(b,F,t-.009,t+.009,y+.025,y+h,.021,.034,colour,paint,'bud');
  }
}

export function mat(sink,F,s,top,depth) {
  const b=sink.near('bldgTrim',FADE.fine),d=Math.min(.47,depth-.11);
  if (d<.23) return;
  box(b,F,s-.39,s+.39,top+.001,top+.013,.065,d+.065,rubber,[FINISH.dark,FADE.fine],'d');
  polygon(b,[F(s-.358,top+.014,d+.038),F(s+.358,top+.014,d+.038),
    F(s+.358,top+.014,.092),F(s-.358,top+.014,.092)],[.23,.126,.055],null,[FINISH.dark,FADE.fine]);
}

// The canted returns and the roof of an oriel project from the picture opening.
// The centre light is clear; the original room remains visible through the frame.
export function bay(sink,F,s,y,w,h,trim) {
  const b=sink.near('bldgTrim',FADE.fine),back=w/2,front=w*.29,out=.36;
  const row=(height,extra=0)=>[F(s-back-extra,height,.025),F(s-front-extra,height,out+extra),
    F(s+front+extra,height,out+extra),F(s+back+extra,height,.025)];
  const upper=row(y+h+.045,.035),lower=row(y+h-.03,.035),seat=row(y-.015,.03),sill=row(y+.06,.03);
  upper[0][1]+=.13;upper[3][1]+=.13;
  const roof=scale(trim,.44);
  polygon(b,upper,roof,null,metal);
  for (let i=0;i<3;i++) {
    polygon(b,[lower[i],lower[i+1],upper[i+1],upper[i]],trim,null,paint);
    polygon(b,[seat[i],seat[i+1],sill[i+1],sill[i]],trim,null,paint);
  }
  polygon(b,sill,trim,null,paint);
  polygon(b,seat.slice().reverse(),scale(trim,.76),null,paint);
  for (const k of [-1,1]) {
    const inner=s+k*front,outer=s+k*back;
    const panel=[F(inner,y+.06,out),F(outer,y+.06,.032),F(outer,y+h-.03,.032),F(inner,y+h-.03,out)];
    polygon(b,k===1?panel:panel.reverse(),[.103,.139,.16],null,[FINISH.glass,FADE.fine]);
    box(b,F,inner-.025,inner+.025,y+.06,y+h-.03,out-.027,out+.027,trim,paint,'ud');
  }
}

// A rolled steel well around the already exposed foundation window. Each point
// on the rim follows the local grade. The wall closes the fourth side.
export function well(sink,F,s,w,ground) {
  const b=sink.near('bldgTrim',FADE.fine),t=[FINISH.metal,FADE.fine],c=[.31,.335,.34];
  const a=w/2+.13,reach=.51;
  const stations=[[-a,.012],[-a,reach-.13],[-a+.14,reach],[a-.14,reach],[a,reach-.13],[a,.012]];
  let last;
  for (const [x,z] of stations) {
    const y=ground(s+x,z),inner=x*(1-.018/a),iz=Math.max(.012,z-.018);
    const points=[F(s+x,y-.12,z),F(s+x,y+.102,z),F(s+inner,y+.11,iz),F(s+inner,y-.08,iz)];
    if (last) for (let j=0;j<3;j++) polygon(b,[last[j],points[j],points[j+1],last[j+1]],c,null,t);
    last=points;
  }
}
