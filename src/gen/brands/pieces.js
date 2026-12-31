// The pieces brand recipes are assembled from: roof skirts, entrances, stripes, cabinets, site signs.
// Face frames as elsewhere in the buildings kit: F(s,y,o) -> world, s right, o outward, y absolute.
import {box,polygon} from '../buildings/mesh.js';
import {cap} from '../buildings/flat.js';
import {against,lettering} from '../buildings/signs.js';
import {offset} from '../buildings/poly.js';
import {emblem,hasMark,marks,printMark} from './emblems.js';
import {layouts,plateOf} from './fit.js';
import {prices} from '../buildings/fuel.js';
import {hashString} from '../../core/rng.js';
import {FINISH,ROOF,WALL,rgb,scale,luminance} from '../buildings/style.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0];
export const hex=c=>Array.isArray(c)?c:rgb(c);

/** Sloped roof skirt around a flat deck. y0 eave (absolute), y1 top, roofY the deck behind it. */
export function mansard(sink,{ring,holes=[],y0,y1,roofY,over=.55,inset=1.7,tint,trim,deck,seed,frame,code=ROOF.seam,far=false,crown=false}) {
  const outer=offset(ring,over),inner=offset(ring,-inset),n=ring.length;
  const shell=far?sink.buf('bldgFar','far',false):null,roof=shell ?? sink.buf('bldgRoof'),t=shell ?? sink.buf('bldgTrim');
  const x=far?[0,0,0,2]:[code*256+seed],plain=[0,0,0,0];
  for (let i=0;i<n;i++) {
    const j=(i+1)%n,a=outer[i],b=outer[j],c=inner[j],d=inner[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (len<.05) continue;
    const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,along=p=>(p[0]-a[0])*ux+(p[1]-a[1])*uz,run=Math.hypot(y1-y0,over+inset);
    polygon(roof,[[b[0],y0,b[1]],[a[0],y0,a[1]],[d[0],y1,d[1]],[c[0],y1,c[1]]],tint,(_,k)=>[along([b,a,d,c][k]),k<2?0:run],x);
    polygon(t,[[b[0],y0-.22,b[1]],[a[0],y0-.22,a[1]],[a[0],y0,a[1]],[b[0],y0,b[1]]],trim,null,far?plain:METAL);
    const p=ring[i],q=ring[j];
    polygon(t,[[a[0],y0-.22,a[1]],[b[0],y0-.22,b[1]],[q[0],y0-.22,q[1]],[p[0],y0-.22,p[1]]],scale(trim,.8),null,far?plain:PAINT);
    if (!crown) polygon(shell ?? sink.buf('bldgWall'),[[d[0],roofY,d[1]],[c[0],roofY,c[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]],scale(deck,.8),(_,k)=>[k%3?len:0,k<2?0:y1-roofY],far?plain:[2,WALL.metal*256+seed]);
  }
  if (crown) {
    // The classic hat has a second, steeper course above its broad
    // apron. Only used on compact rectangular pads with no courtyard.
    const ridge=offset(inner,-.64);
    for (let i=0;i<n;i++) {
      const j=(i+1)%n,a=inner[i],b=inner[j],c=ridge[j],d=ridge[i];
      const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
      polygon(roof,[[b[0],y1,b[1]],[a[0],y1,a[1]],[d[0],y1+.86,d[1]],[c[0],y1+.86,c[1]]],
        tint,(_,k)=>[k%3?len:0,k<2?0:1.08],x);
    }
    cap(roof,ridge,[],y1+.86,tint,x,true,frame);
  } else cap(roof,inner,holes,roofY,deck,far?x:[ROOF.membrane*256+seed],true,frame);
}

/** Box standing proud of a wall and above it: entrance towers and portals. Opening {w,h} is cut in its face. */
export function raised(sink,e,s0,s1,o) {
  const {y0,top,up,d,code,colour,coping,seed,open=null}=o,B=sink.buf('bldgWall'),G=e.F,x=[.6,code*256+seed];
  const quad=(pts,us)=>polygon(B,pts,colour,(_,i)=>us[i],x),uv=(a,b,c,f)=>[[a,b],[c,b],[c,f],[a,f]];
  if (open) {
    const a=open.s-open.w/2,b=open.s+open.w/2,h=open.y;
    if (a>s0+.05) quad([G(s0,y0,d),G(a,y0,d),G(a,h,d),G(s0,h,d)],uv(0,y0,a-s0,h));
    if (b<s1-.05) quad([G(b,y0,d),G(s1,y0,d),G(s1,h,d),G(b,h,d)],uv(b-s0,y0,s1-s0,h));
    quad([G(s0,h,d),G(s1,h,d),G(s1,up,d),G(s0,up,d)],uv(0,h,s1-s0,up));
    if (d>.3) {
      polygon(sink.buf('bldgTrim'),[G(a,h,0),G(b,h,0),G(b,h,d),G(a,h,d)],scale(colour,.85),null,PAINT);
      quad([G(a,y0,d),G(a,y0,0),G(a,h,0),G(a,h,d)],uv(0,y0,d,h));
      quad([G(b,y0,0),G(b,y0,d),G(b,h,d),G(b,h,0)],uv(0,y0,d,h));
    }
  } else quad([G(s0,y0,d),G(s1,y0,d),G(s1,up,d),G(s0,up,d)],uv(0,y0,s1-s0,up));
  quad([G(s0,y0,0),G(s0,y0,d),G(s0,up,d),G(s0,up,0)],uv(0,y0,d,up));
  quad([G(s1,y0,d),G(s1,y0,0),G(s1,up,0),G(s1,up,d)],uv(0,y0,d,up));
  const back=-.6;
  quad([G(s1,top-.6,back),G(s0,top-.6,back),G(s0,up,back),G(s1,up,back)],uv(0,0,s1-s0,up-top+.6));
  quad([G(s0,top-.6,back),G(s0,top-.6,0),G(s0,up,0),G(s0,up,back)],uv(0,0,.6,up-top+.6));
  quad([G(s1,top-.6,0),G(s1,top-.6,back),G(s1,up,back),G(s1,up,0)],uv(0,0,.6,up-top+.6));
  polygon(sink.buf('bldgTrim'),[G(s0,up,d),G(s1,up,d),G(s1,up,back),G(s0,up,back)],coping,null,METAL);
  box(sink.buf('bldgTrim','all',false),G,s0-.05,s1+.05,up-.24,up+.02,d,d+.06,coping,METAL,'b');
}

// The wall shader needs metres on every face. A plain box would give every
// stone pier and panel the same (0,0) texel, exactly on a mortar joint.
export function cladPier(B,F,a,b,lo,hi,back,front,colour,code,seed) {
  const p=F(a,lo,front),q=F(b,lo,front),r=F(b,lo,back),s=F(a,lo,back);
  const u=F(a,hi,front),v=F(b,hi,front),w=F(b,hi,back),x=F(a,hi,back);
  const extras=[.5,code*256+seed],d=front-back;
  const side=(points,length,height=hi-lo)=>polygon(B,points,colour,(_,k)=>[k%3?length:0,k<2?0:height],extras);
  side([p,q,v,u],b-a);
  side([q,r,w,v],d);
  side([r,s,x,w],b-a);
  side([s,p,u,x],d);
  side([u,v,w,x],b-a,d);
}

/** Gabled porch over the door: two slopes, a pediment and posts. */
export function gableEntry(sink,e,s,w,o) {
  const {floor,eave,rise,depth,tint,wall,code,trim,seed,ground,roofCode=ROOF.seam,back=1.2}=o,G=e.F,h=w/2,R=sink.buf('bldgRoof'),B=sink.buf('bldgWall'),T=sink.buf('bldgTrim');
  const over=.3,sl=rise/h,y=eave-over*sl,x=[roofCode*256+seed],len=depth+.3+back,run=Math.hypot(h+over,(h+over)*sl);
  polygon(R,[G(s-h-over,y,depth+.3),G(s,eave+rise,depth+.3),G(s,eave+rise,-back),G(s-h-over,y,-back)],tint,(_,k)=>[k<2?0:len,k%3?run:0],x);
  polygon(R,[G(s,eave+rise,depth+.3),G(s+h+over,y,depth+.3),G(s+h+over,y,-back),G(s,eave+rise,-back)],tint,(_,k)=>[k<2?0:len,k%3?0:run],x);
  polygon(B,[G(s-h,eave-.05,depth),G(s+h,eave-.05,depth),G(s,eave+rise-.04,depth)],wall,(_,k)=>[[0,0],[w,0],[h,rise]][k],[.5,code*256+seed]);
  polygon(B,[G(s+h,eave-.05,depth-.25),G(s-h,eave-.05,depth-.25),G(s,eave+rise-.04,depth-.25)],scale(wall,.8),(_,k)=>[[w,0],[0,0],[h,rise]][k],[.5,code*256+seed]);
  // Rake boards and a beam.
  const lodge=o.profile==='lodge',timber=lodge?CEDAR:trim,finish=lodge?SOFFIT:PAINT;
  for (const k of [-1,1]) polygon(T,k<0?[G(s-h-over,y-.2,depth+.3),G(s,eave+rise-.2,depth+.3),G(s,eave+rise,depth+.3),G(s-h-over,y,depth+.3)]:
    [G(s,eave+rise-.2,depth+.3),G(s+h+over,y-.2,depth+.3),G(s+h+over,y,depth+.3),G(s,eave+rise,depth+.3)],lodge?PINE:trim,null,PAINT);
  box(T,G,s-h,s+h,eave-.3,eave,depth-.3,depth+.04,timber,finish,'');
  for (const k of [-1,1]) {
    const c=s+k*(h-.22);
    box(T,G,c-.16,c+.16,floor+.88,eave-.25,depth-.32,depth,timber,finish,'ud');
    cladPier(B,G,c-.26,c+.26,ground-.3,floor+.9,depth-.42,depth+.1,o.base ?? wall,o.baseCode ?? code,seed);
    // Knee braces below the sign, outside the clear opening.
    if (lodge && h>1.75 && eave-floor>2.95) {
      const a=c-k*.16,b=c-k*Math.min(h-1,.76),top=eave-.3;
      const section=d=>[G(a,top-.59,d),G(b,top,d),G(b+k*.18,top,d),G(a,top-.41,d)];
      const f=section(depth-.04),r=section(depth-.28);
      const brace=pts=>polygon(T,k<0?pts:pts.reverse(),timber,null,finish);
      brace([r[0],r[1],f[1],f[0]]);
      brace([f[3],f[2],r[2],r[3]]);
      brace(f);brace(r.reverse());
    }
  }
  return {colliders:[-1,1].map(k=>{const [x2,z2]=e.at(s+k*(h-.22),depth-.16);return {type:'cylinder',x:x2,z:z2,r:.22,y0:ground-.4,y1:eave,kind:'post'};})};
}

/** Coloured bands along the top of a wall. */
export function stripes(sink,e,s0,s1,y,colours,h=.2) {
  const b=sink.buf('bldgTrim','all',false);
  // Hem folded down over a narrow contrasting underside. Flush ends.
  colours.forEach((c,i)=>{
    const low=y-(i+1)*h+.02,high=y-i*h-.02,F=e.F,colour=hex(c),l=F(s0,low,.032),r=F(s1,low,.032);
    polygon(b,[l,r,F(s1,high,.032),F(s0,high,.032)],colour,null,METAL);
    polygon(b,[F(s0,low-.02,0),F(s1,low-.02,0),r,l],scale(colour,.46),null,METAL);
  });
}
/** Folded metal shades, within the same sign clearance and projection as the plain slab.
 * A swept leading edge, a tapered fin or a squared valance, each with its own soffit. */
export function entryShade(sink,e,c,head,depth,pal,profile) {
  const T=sink.buf('bldgTrim'),F=e.F;
  if (!profile) return box(T,F,c-1.8,c+1.8,head+.02,head+.2,0,depth,pal.coping,METAL,'b');
  const wing=profile==='wing',fin=profile==='fin';
  const a=Math.max(.04,c-1.8),b=Math.min(e.len-.04,c+1.8);
  const left=fin?depth*.63:depth,right=wing?depth*.72:depth;
  const hiL=head+(fin?.09:.2),hiR=head+(wing?.105:.2);
  const l=F(a,head+.02,0),r=F(b,head+.02,0),u=F(a,hiL,0),v=F(b,hiR,0);
  const p=F(a,head+.02,left),q=F(b,head+.02,right);
  const x=F(a,hiL,left),y=F(b,hiR,right);
  polygon(T,[p,q,y,x],pal.accent,null,PAINT);
  polygon(T,[l,p,x,u],pal.coping,null,METAL);
  polygon(T,[q,r,v,y],pal.coping,null,METAL);
  polygon(T,[l,r,q,p],profile==='striped'?pal.coping:CEDAR,null,SOFFIT);
  polygon(T,[x,y,v,u],pal.coping,null,METAL);
}
const CEDAR=rgb('#ab7b52'),PINE=rgb('#245567'),SOFFIT=[FINISH.wood,0];
const RED=rgb('#ad202a'),WHITE=rgb('#f6f2eb'),SIGN=[FINISH.sign,0];

/** A folded parapet blade occupies the same narrow pier as the plain slab.
 * The slant cuts the skyline, the return carries a second material. */
export function blade(sink,e,s,w,floor,up,colour,seed,profile) {
  const F=e.F,a=s-w/2,b=s+w/2,lo=floor-.3;
  if (!profile) return cladPier(sink.buf('bldgWall'),F,a,b,lo,up,-.5,.42,colour,WALL.panel,seed);
  const T=sink.buf('bldgTrim'),fin=profile==='fin',wing=profile==='wing';
  const x=fin?up-.68:up,y=wing?up-.18:up,d=fin?.34:.42;
  const l=F(a,lo,d),r=F(b,lo,d),u=F(a,x,d),v=F(b,y,d);
  const p=F(a,lo,-.5),q=F(b,lo,-.5),m=F(a,x,-.5),n=F(b,y,-.5);
  const side=wing?RED:fin?CEDAR:colour;
  polygon(T,[p,l,u,m],side,null,fin?SOFFIT:METAL);
  polygon(T,[r,q,n,v],side,null,fin?SOFFIT:METAL);
  polygon(T,[q,p,m,n],side,null,METAL);
  polygon(T,[u,v,n,m],colour,null,METAL);
  if (profile==='striped') {
    for (let k=0;k<5;k++) {
      const z=a+w*k/5,t=a+w*(k+1)/5;
      polygon(T,[F(z,lo,d),F(t,lo,d),F(t,up,d),F(z,up,d)],k%2?WHITE:colour,null,PAINT);
    }
  } else {
    // A slender lit reveal against the darker metal, not an entire glowing column.
    const edge=wing?a+w*.25:b-w*.13,h=x+(y-x)*(edge-a)/w;
    const bottom=F(edge,lo,d),top=F(edge,h,d);
    polygon(T,[l,bottom,top,u],colour,null,wing?SIGN:PAINT);
    polygon(T,[bottom,r,v,top],wing?RED:WHITE,null,wing?PAINT:SIGN);
  }
}

/**
 * A sign as fitted by fit.js, on a lit cabinet when it has one. back: how far behind the face the cabinet's back stands
 * (on a sloped skirt). Every sign is recorded in sink.signs: its plate, which way it looks, and how thick it is.
 */
export function drawSign(sink,F,q,{ink,depth=.16,back=0}) {
  const {s,y,k,lines,layout,panel,plate}=q,o=q.region?.o ?? .07,colour=against(panel?hex(panel):q.region?.wall,hex(ink)),face=panel?o+depth:o;
  if (panel) box(sink.buf('bldgTrim','all',false),F,s-plate.hw,s+plate.hw,y-plate.lo,y+plate.hi,o-.06-back,face,hex(panel),[FINISH.sign,0],back?'':'b');
  if (layout.mark) printMark(sink,F,layout.mark,s,y,face+.02,k,layout.wordOnly);
  else lines.forEach((t,i)=>lettering(sink,F,s,y+layout.tall*k/2-k-i*1.42*k,k,t,colour,layout.wide*k+.01,panel?face+.02:o));
  recordSign(sink,F,s-plate.hw,s+plate.hw,y-plate.lo,y+plate.hi,panel?face+.02:o,panel?depth+.08+back:0,lines.join(' '));
  return plate.hw*2;
}
/** Keeps what the clash rules (tools/look/sign-rules.js) need to know of a sign. */
export function recordSign(sink,F,s0,s1,y0,y1,o,thick,text,kind='wall') {
  (sink.signs ??=[]).push({id:sink.owner,kind,text,c:[F(s0,y0,o),F(s1,y0,o),F(s1,y1,o),F(s0,y1,o)],thick});
}
/** A small cabinet hung out over the walk, where no part of the wall holds the name. at: {s,y,top} its pier, foot and limit. */
export function hangingSign(sink,face,at,{ink,panel},text) {
  const l=layouts(text).at(-1),e=face.e,w=1.15,k=Math.min(.26,(w-.16)/l.wide),h=l.tall*k+.3;
  if (k<.12 || at.y+h>at.top || !face.clear(at.s-.1,at.s+.1,at.y,at.y+h)) return false;
  const T=sink.buf('bldgTrim','all',false),back=hex(panel ?? '#26272a'),ink2=against(back,panel?hex(ink):[.86,.85,.81]);
  box(T,e.F,at.s-.06,at.s+.06,at.y,at.y+h,.16,.16+w,back,[FINISH.sign,0],'');
  box(T,e.F,at.s-.03,at.s+.03,at.y+h-.12,at.y+h-.05,0,.16,[.05,.05,.05],METAL,'fb');
  for (const q of [1,-1]) {
    const Q=(s,y,o)=>q>0?e.F(at.s+.06+o,y,.16+w/2-s):e.F(at.s-.06-o,y,.16+w/2+s);
    l.lines.forEach((t,i)=>lettering(sink,Q,0,at.y+h/2+l.tall*k/2-k-i*1.42*k,k,t,ink2,w-.1,.02,.08));
  }
  recordSign(sink,e.F,at.s-.06,at.s+.06,at.y,at.y+h,.16+w,0,text,'blade');
  face.block(at.s-.2,at.s+.2,at.y,at.y+h);
  return true;
}
/** Letters resting on y, at most maxW wide, where the caller knows the place is clear. */
export function sign(sink,F,s,y,h,text,{ink,panel=null,maxW=9,o=.06,depth=.16,min=.2}) {
  if (!text) return 0;
  const l=layouts(text)[0],k=Math.min(h,maxW/(l.wide+(panel?.8:.04)));
  if (k<min) return 0;
  return drawSign(sink,F,{s,y:y+h/2,k,lines:l.lines,layout:l,panel,plate:plateOf(l,k,panel),region:{o}},{ink,depth});
}

/** How wide and tall a site sign is: {w, hu, hv, foot, top} with hu, hv half extents in plan of all of it. */
/** A centre with several shops mostly shows them in a clad frame that stands on the ground, not in a cabinet on two legs. */
/** How a name is lettered on a cabinet w wide: in the one or two lines that make it largest. -> {lines, tall, k (cap height)} */
export function cabinetName(text,w,most) {
  let best=null;
  for (const l of layouts(text)) {const k=Math.min(most,w*.86/l.wide);if (!best || k>best.k*1.15) best={...l,k};}
  return best;
}
const framedSign=(form,lines)=>form==='pylon' && lines.length>2 && hashString(lines[0].text)%4<3;
export function signSize(form,lines,fit=1,price=false) {
  const monument=form==='monument',rows=lines.slice(1,monument?4:6).length,long=layouts(lines[0].text)[0].wide;
  const framed=framedSign(form,lines),w=(monument?Math.min(4.2,Math.max(2.4,1.1+long*.42)):Math.min(framed?4.9:4.4,Math.max(framed?3.5:2.7,1.2+long*.4)))*fit;
  const branded=hasMark(lines[0].brand);
  const name=cabinetName(lines[0].text,w,monument?.44:.62);
  const mainH=Math.max((monument?1.05:branded?2.45:framed?1.9:1.7)*(.4+.6*fit),branded?0:name.tall*name.k+.4),rowH=framed?.4+.5*fit:.62,priceH=price?1.32:0;
  const base=monument?.75:framed?1.7:form==='pole'?5.4:rows>2?3:branded?5.6:4.3;
  const top=base+mainH+rows*rowH+priceH+(monument?.14:.08);
  if (framed) return {w,hu:w/2+.72,hv:.5,foot:w/2+.72,top:top+1.1,base,mainH,rowH,priceH,framed};
  return {w,hu:w/2+(monument?.27:.1),hv:.36,foot:monument?w/2+.27:w>3?w*.36+.2:.25,top,base,mainH,rowH,priceH};
}

/**
 * Sign by the road. at:{x,z,ground,dir:[dx,dz] (along the road)}, form 'pylon'|'monument'|'pole'.
 * lines: [{text,ink,panel}] the top one largest.
 */
export function siteSign(sink,at,form,lines,{stone=rgb('#8f877a'),trim=[.05,.05,.05],price=false,seed=0,fit=1,block=false}={}) {
  const [dx,dz]=at.dir,nx=-dz,nz=dx,g=at.ground,T=sink.buf('bldgTrim');
  // Two faces back to back; each is a face frame of its own.
  const face=sgn=>(s,y,o=0)=>[at.x+dx*s*sgn+nx*(o)*sgn,y,at.z+dz*s*sgn+nz*(o)*sgn],F=face(1),B=face(-1);
  const main=lines[0],rest=lines.slice(1,form==='monument'?4:6),{w,base,mainH,rowH,priceH,top,framed}=signSize(form,lines,fit,price);
  const y0=g+base,y1=y0+mainH+rest.length*rowH+priceH;
  const extra=[FINISH.sign,0];
  if (framed) {
    // Two clad piers on a stone foot, a cap across them, and the cabinets let in between.
    const W=sink.buf('bldgWall'),k=hashString(main.text)>>>3,body=[[.72,.66,.56],[.55,.36,.27],[.62,.6,.56],[.76,.7,.6]][k%4],code=k%4===1?WALL.brick:k%4===2?WALL.stone:WALL.eifs,cap=y1+.35,b=w/2+.05;
    cladPier(W,F,-b-.67,b+.67,g-.4,g+.75,-.48,.48,stone,WALL.stone,seed);
    for (const [l,r] of [[-b-.55,-b],[b,b+.55]]) cladPier(W,F,l,r,g+.7,cap,-.36,.36,body,code,seed);
    box(T,F,-b,b,y0-.12,y1+.05,-.2,.2,trim,METAL,'');
    if (k%3) box(T,F,-b-.72,b+.72,cap,cap+.3,-.5,.5,scale(body,.62),[FINISH.concrete,0],'');
    else {
      const p=(s,y,o)=>F(s,y,o),x=[FINISH.concrete,0],dark=scale(body,.5);
      for (const [o,flip] of [[.46,false],[-.46,true]]) {const tri=[p(-b-.72,cap,o),p(b+.72,cap,o),p(0,cap+.95,o)];polygon(T,flip?tri.reverse():tri,body,null,x);}
      polygon(T,[p(b+.72,cap,.46),p(b+.72,cap,-.46),p(0,cap+.95,-.46),p(0,cap+.95,.46)],dark,null,x);
      polygon(T,[p(-b-.72,cap,-.46),p(-b-.72,cap,.46),p(0,cap+.95,.46),p(0,cap+.95,-.46)],dark,null,x);
      polygon(T,[p(-b-.72,cap,.46),p(-b-.72,cap,-.46),p(b+.72,cap,-.46),p(b+.72,cap,.46)],dark,null,x);
    }
    for (const c of [-b-.27,b+.27]) {const [x,,z]=F(c,g);sink.colliders.push({type:'cylinder',x,z,r:.42,y0:g-.4,y1:cap,kind:'post'});}
  } else if (form==='monument') {
    cladPier(sink.buf('bldgWall'),F,-w/2-.25,w/2+.25,g-.4,y0,-.34,.34,stone,WALL.stone,seed);
    box(T,F,-w/2-.12,w/2+.12,y0,y1+.14,-.2,.2,trim,METAL,'d');
  } else {
    const legs=w>3?[-w*.36,w*.36]:[0],t=w>3?.14:.2;
    for (const c of legs) {
      box(T,F,c-t,c+t,g-.4,y0+.05,-t,t,trim,METAL,'ud');
      if (block) box(T,F,c-t-.24,c+t+.24,g-.3,g+.8,-t-.24,t+.24,[.52,.5,.46],[FINISH.concrete,0],'d');
      const [x,,z]=F(c,g);
      sink.colliders.push({type:'cylinder',x,z,r:block?t+.24:t*1.3,y0:g-.4,y1:y0,kind:'post'});
    }
    box(T,F,-w/2-.08,w/2+.08,y0-.08,y1+.08,-.22,.22,trim,METAL,'');
  }
  const y=y1-mainH,grades=price===true?prices(null,seed):price;
  for (const q of [F,B]) {
    const b=sink.buf('bldgTrim','all',false);
    const id=main.brand,branded=hasMark(id);
    box(b,q,-w/2,w/2,y,y1,.2,.26,hex(branded?marks[id][1]:main.panel ?? '#e8e6e0'),extra,'b');
    if (branded) {
      const [width]=marks[id],k=Math.min(w*.91/width,mainH*.26);
      if (id==='culvers') emblem(sink,q,id,0,y+mainH*.5,.28,w*.96,Math.min(w*.42,mainH*.94),true);
      else if (form==='monument') printMark(sink,q,id,0,y+mainH*.5,.28,Math.min(w*.95/(width+1.68),mainH*.58));
      else {
        emblem(sink,q,id,0,y+mainH*.66,.28,Math.min(w*.91,mainH*.66));
        emblem(sink,q,id,0,y+mainH*.17,.28,k*width,k*1.45,true);
      }
    } else {
      const l=cabinetName(main.text,w,Math.max(form==='monument'?.44:.62,mainH*.45)),k=Math.min(l.k,(mainH-.2)/l.tall),ink=against(hex(main.panel ?? '#e8e6e0'),hex(main.ink));
      l.lines.forEach((text,i)=>lettering(sink,q,0,y+mainH/2+l.tall*k/2-k-i*1.42*k,k,text,ink,w*.88,.28));
    }
    rest.forEach((l,i)=>{
      const yy=y-(i+1)*rowH;
      box(b,q,-w/2,w/2,yy+.03,yy+rowH-.02,.2,.25,hex(l.panel ?? '#e2dfd7'),extra,'b');
      lettering(sink,q,0,yy+.15,.32,l.text,against(hex(l.panel ?? '#e2dfd7'),hex(l.ink)),w*.88,.27);
    });
    // Stacked labels leave the full cell width for each simulated price,
    // even on a narrow pylon. Grade and amount used to overprint one another.
    if (price) {
      const white=[.85,.84,.8];
      box(b,q,-w/2,w/2,y0,y0+priceH,.2,.25,[.02,.02,.022],[FINISH.glass,0],'b');
      lettering(sink,q,0,y0+1.15,.105,'SIMULATED PRICES',white,w*.88,.27,.06);
      grades.slice(0,4).forEach(([grade,cost],k)=>{
        const cx=(k%2?.25:-.25)*w,cy=y0+(k<2?.61:.065),ink=grade==='Diesel'?[.1,.75,.25]:[.95,.18,.1];
        lettering(sink,q,cx,cy+.33,.105,grade.toUpperCase(),white,w*.42,.27,.06);
        lettering(sink,q,cx-w*.035,cy,.27,cost,ink,w*.32,.27,.1);
        lettering(sink,q,cx+w*.175,cy+.16,.085,'9/10',ink,w*.09,.27,.05);
      });
    }
  }
  const low=form==='monument',hw=w/2+(low?.25:.08),hd=low?.34:.26;
  sink.colliders.push({type:'prism',ring:[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([s,o])=>[at.x+dx*s+nx*o,at.z+dz*s+nz*o]),y0:low?g-.4:y0-.08,y1:g+top,kind:'sign'});
  return {y1,w};
}
/** Letter colour that reads on a wall. */
export const readable=(wall,seed)=>luminance(wall)>.22?[[.02,.02,.024],[.16,.02,.02],[.02,.06,.2],[.03,.1,.05]][seed%4]:[.86,.85,.81];
