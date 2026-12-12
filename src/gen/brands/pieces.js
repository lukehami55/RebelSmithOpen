// The pieces brand recipes are assembled from: roof skirts, entrances, stripes, cabinets, site signs.
// Face frames as elsewhere in the buildings kit: F(s,y,o) -> world, s right, o outward, y absolute.
import {box,polygon} from '../buildings/mesh.js';
import {cap} from '../buildings/flat.js';
import {lettering} from '../buildings/signs.js';
import {layoutText} from '../buildings/glyphs.js';
import {offset} from '../buildings/poly.js';
import {layouts,plateOf} from './fit.js';
import {prices} from '../buildings/fuel.js';
import {FINISH,ROOF,WALL,rgb,scale,luminance} from '../buildings/style.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0];
export const hex=c=>Array.isArray(c)?c:rgb(c);

/** Sloped roof skirt around a flat deck. y0 eave (absolute), y1 top, roofY the deck behind it. */
export function mansard(sink,{ring,holes=[],y0,y1,roofY,over=.55,inset=1.7,tint,trim,deck,seed,frame,code=ROOF.seam}) {
  const outer=offset(ring,over),inner=offset(ring,-inset),roof=sink.buf('bldgRoof'),t=sink.buf('bldgTrim'),x=[code*256+seed],n=ring.length;
  for (let i=0;i<n;i++) {
    const j=(i+1)%n,a=outer[i],b=outer[j],c=inner[j],d=inner[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (len<.05) continue;
    const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,along=p=>(p[0]-a[0])*ux+(p[1]-a[1])*uz,run=Math.hypot(y1-y0,over+inset);
    polygon(roof,[[b[0],y0,b[1]],[a[0],y0,a[1]],[d[0],y1,d[1]],[c[0],y1,c[1]]],tint,(_,k)=>[along([b,a,d,c][k]),k<2?0:run],x);
    polygon(t,[[b[0],y0-.22,b[1]],[a[0],y0-.22,a[1]],[a[0],y0,a[1]],[b[0],y0,b[1]]],trim,null,METAL);
    const p=ring[i],q=ring[j];
    polygon(t,[[a[0],y0-.22,a[1]],[b[0],y0-.22,b[1]],[q[0],y0-.22,q[1]],[p[0],y0-.22,p[1]]],scale(trim,.8),null,PAINT);
    polygon(sink.buf('bldgWall'),[[d[0],roofY,d[1]],[c[0],roofY,c[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]],scale(deck,.8),(_,k)=>[k%3?len:0,k<2?0:y1-roofY],[2,WALL.metal*256+seed]);
  }
  cap(roof,inner,holes,roofY,deck,[ROOF.membrane*256+seed],true,frame);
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

/** Gabled porch over the door: two slopes, a pediment and posts. */
export function gableEntry(sink,e,s,w,o) {
  const {floor,eave,rise,depth,tint,wall,code,trim,seed,ground,roofCode=ROOF.seam,back=1.2}=o,G=e.F,h=w/2,R=sink.buf('bldgRoof'),B=sink.buf('bldgWall'),T=sink.buf('bldgTrim');
  const over=.3,sl=rise/h,y=eave-over*sl,x=[roofCode*256+seed],len=depth+.3+back,run=Math.hypot(h+over,(h+over)*sl);
  polygon(R,[G(s-h-over,y,depth+.3),G(s,eave+rise,depth+.3),G(s,eave+rise,-back),G(s-h-over,y,-back)],tint,(_,k)=>[k<2?0:len,k%3?run:0],x);
  polygon(R,[G(s,eave+rise,depth+.3),G(s+h+over,y,depth+.3),G(s+h+over,y,-back),G(s,eave+rise,-back)],tint,(_,k)=>[k<2?0:len,k%3?0:run],x);
  polygon(B,[G(s-h,eave-.05,depth),G(s+h,eave-.05,depth),G(s,eave+rise-.04,depth)],wall,(_,k)=>[[0,0],[w,0],[h,rise]][k],[.5,code*256+seed]);
  polygon(B,[G(s+h,eave-.05,depth-.25),G(s-h,eave-.05,depth-.25),G(s,eave+rise-.04,depth-.25)],scale(wall,.8),null,[.5,code*256+seed]);
  // Rake boards and a beam.
  for (const k of [-1,1]) polygon(T,k<0?[G(s-h-over,y-.2,depth+.3),G(s,eave+rise-.2,depth+.3),G(s,eave+rise,depth+.3),G(s-h-over,y,depth+.3)]:
    [G(s,eave+rise-.2,depth+.3),G(s+h+over,y-.2,depth+.3),G(s+h+over,y,depth+.3),G(s,eave+rise,depth+.3)],trim,null,PAINT);
  box(T,G,s-h,s+h,eave-.3,eave,depth-.3,depth+.04,trim,PAINT,'');
  for (const k of [-1,1]) {
    const c=s+k*(h-.22);
    box(T,G,c-.16,c+.16,ground-.3,eave-.25,depth-.32,depth,trim,PAINT,'ud');
    box(B,G,c-.26,c+.26,ground-.3,floor+.9,depth-.42,depth+.1,o.base ?? wall,[.5,(o.baseCode ?? code)*256+seed],'d');
  }
  return {colliders:[-1,1].map(k=>{const [x2,z2]=e.at(s+k*(h-.22),depth-.16);return {type:'cylinder',x:x2,z:z2,r:.22,y0:ground-.4,y1:eave,kind:'post'};})};
}

/** Coloured bands along the top of a wall. */
export function stripes(sink,e,s0,s1,y,colours,h=.2) {
  const b=sink.buf('bldgTrim','all',false);
  colours.forEach((c,i)=>box(b,e.F,s0,s1,y-(i+1)*h,y-i*h-.02,0,.05,hex(c),METAL,'bd'));
}
/** Accent slab through the parapet. */
export function blade(sink,e,s,w,floor,up,colour,seed) {
  box(sink.buf('bldgWall'),e.F,s-w/2,s+w/2,floor-.3,up,-.5,.42,colour,[.6,WALL.panel*256+seed],'d');
}

/**
 * A sign as fitted by fit.js, on a lit cabinet when it has one. back: how far behind the face the cabinet's back stands
 * (on a sloped skirt). Every sign is recorded in sink.signs: its plate, which way it looks, and how thick it is.
 */
export function drawSign(sink,F,q,{ink,depth=.16,back=0}) {
  const {s,y,k,lines,layout,panel,plate}=q,o=q.region?.o ?? .07,colour=hex(ink),face=panel?o+depth:o;
  if (panel) box(sink.buf('bldgTrim','all',false),F,s-plate.hw,s+plate.hw,y-plate.lo,y+plate.hi,o-.06-back,face,hex(panel),[FINISH.sign,0],back?'':'b');
  const n=lines.length;
  lines.forEach((t,i)=>lettering(sink,F,s,y+layout.tall*k/2-k-i*1.42*k,k,t,colour,layout.wide*k+.01,panel?face+.02:o));
  recordSign(sink,F,s-plate.hw,s+plate.hw,y-plate.lo,y+plate.hi,panel?face+.02:o,panel?depth+.08+back:0,lines.join(' '));
  void n;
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
  const T=sink.buf('bldgTrim','all',false),back=hex(panel ?? '#26272a'),ink2=panel?hex(ink):[.86,.85,.81];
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
export function signSize(form,lines,fit=1,price=false) {
  const monument=form==='monument',rows=lines.slice(1,monument?4:6).length,long=layoutText(lines[0].text).width;
  const w=(monument?Math.min(4.2,Math.max(2.4,1.1+long*.42)):Math.min(4.4,Math.max(2.7,1.2+long*.4)))*fit;
  const mainH=(monument?1.05:1.7)*(.4+.6*fit),rowH=.62,priceH=price?1.32:0;
  const base=monument?.75:form==='pole'?5.4:rows>2?3:4.3;
  const top=base+mainH+rows*rowH+priceH+(monument?.14:.08);
  return {w,hu:w/2+(monument?.27:.1),hv:.36,foot:monument?w/2+.27:w>3?w*.36+.2:.25,top,base,mainH,rowH,priceH};
}

/**
 * Sign by the road. at:{x,z,ground,dir:[dx,dz] (along the road)}, form 'pylon'|'monument'|'pole'.
 * lines: [{text,ink,panel}] the top one largest.
 */
export function siteSign(sink,at,form,lines,{stone=rgb('#8f877a'),trim=[.05,.05,.05],price=false,seed=0,fit=1}={}) {
  const [dx,dz]=at.dir,nx=-dz,nz=dx,g=at.ground,T=sink.buf('bldgTrim');
  // Two faces back to back; each is a face frame of its own.
  const face=sgn=>(s,y,o=0)=>[at.x+dx*s*sgn+nx*(o)*sgn,y,at.z+dz*s*sgn+nz*(o)*sgn],F=face(1),B=face(-1);
  const main=lines[0],rest=lines.slice(1,form==='monument'?4:6),{w,base,mainH,rowH,priceH,top}=signSize(form,lines,fit,price);
  const y0=g+base,y1=y0+mainH+rest.length*rowH+priceH;
  const extra=[FINISH.sign,0];
  if (form==='monument') {
    box(sink.buf('bldgWall'),F,-w/2-.25,w/2+.25,g-.4,y0,-.34,.34,stone,[.3,WALL.stone*256+seed],'d');
    box(T,F,-w/2-.12,w/2+.12,y0,y1+.14,-.2,.2,trim,METAL,'d');
  } else {
    const legs=w>3?[-w*.36,w*.36]:[0],t=w>3?.14:.2;
    for (const c of legs) {
      box(T,F,c-t,c+t,g-.4,y0+.05,-t,t,trim,METAL,'ud');
      const [x,,z]=F(c,g);
      sink.colliders.push({type:'cylinder',x,z,r:t*1.3,y0:g-.4,y1:y0,kind:'post'});
    }
    box(T,F,-w/2-.08,w/2+.08,y0-.08,y1+.08,-.22,.22,trim,METAL,'');
  }
  const y=y1-mainH,grades=price===true?prices(null,seed):price;
  for (const q of [F,B]) {
    const b=sink.buf('bldgTrim','all',false);
    box(b,q,-w/2,w/2,y,y1,.2,.26,hex(main.panel ?? '#e8e6e0'),extra,'b');
    lettering(sink,q,0,y+mainH*.22,mainH*.56,main.text,hex(main.ink),w*.86,.28);
    rest.forEach((l,i)=>{
      const yy=y-(i+1)*rowH;
      box(b,q,-w/2,w/2,yy+.03,yy+rowH-.02,.2,.25,hex(l.panel ?? '#e2dfd7'),extra,'b');
      lettering(sink,q,0,yy+.15,.32,l.text,hex(l.ink),w*.88,.27);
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
