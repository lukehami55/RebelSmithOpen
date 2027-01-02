// One shop front on a street wall: the wall is cut open for it. A door set back between splayed display windows, or flush
// glass; a bulkhead and a transom; and one of the ways shops carry their name: a painted board, a lettered awning, a lit
// cabinet, or letters under goose-neck lamps. Shared by main streets and shopping strips.
import {box,polygon} from './mesh.js';
import {OPEN,shopPane} from './openings.js';
import {FADE} from './shell.js';
import {WALL,FINISH,rgb,scale,mix,luminance} from './style.js';
import {against,lettering} from './signs.js';
import {hashString} from '../../core/rng.js';
import {layouts} from '../brands/fit.js';
import {commercialType,recipeById} from '../brands/catalogue.js';
import {hasMark,markLayout,marks,printMark} from '../brands/emblems.js';
import {recordSign} from '../brands/pieces.js';
import {glassWords} from './shop-trades.js';

const PAINT=[FINISH.paint,0],METAL=[FINISH.metal,0],SIGN=[FINISH.sign,0];
const JOINERY=['#2d2f31','#33463c','#2b3b52','#5e2c29','#6d5842','#ded8ca','#767b7c','#43332a','#1f4f55','#7d3a2c','#e7e2d6','#3c3f44'].map(rgb);
const TILE=['#6f6a61','#8a4b3a','#4e5a57','#a59a86','#3b3f42','#5c4336'].map(rgb),FLOOR=['#8d877b','#6c5f54','#a29a8b','#55585a'].map(rgb);
/** What a shop of its own letters its name in: [field, letters]. */
const FIELDS=[['#a8262b','#f6f1e4'],['#1f4a86','#f6f1e4'],['#1f5338','#f3ecd6'],['#efece4','#a8262b'],['#efece4','#1f3f7a'],['#e9bd2b','#1d1d1f'],['#1e1f21','#f0e7cf'],['#58242e','#f3e6c8'],
  ['#efece4','#1d1d1f'],['#2a6476','#f6f1e4'],['#e2d6ba','#43301f'],['#5b356b','#f6f1e4'],['#c65a24','#fbf3e2'],['#2b2d30','#e8c15a']];
const CLOTH=['#7c2329','#23492f','#22365c','#1f2022','#8f2f22','#2b5f63','#6a5232','#b3282c','#31518a','#4a2436'].map(rgb),CREAM=rgb('#efe6d0');

/** Colours a name is lettered in: a chain's own, else ones that stay with the name. */
export function signColours(t,seed=0) {
  const r=t?.brand?recipeById(t.brand):null;
  if (r) {
    const field=hasMark(r.id)?marks[r.id][1]:r.panel ?? r.panel2 ?? (luminance(rgb(r.ink))>.25?'#2a2a2c':'#f1efe8');
    return {field:rgb(field),ink:against(rgb(field),rgb(r.ink)),cloth:rgb(r.awning ?? r.trim)};
  }
  const k=t?.text?hashString(t.text):seed*7919,[a,b]=FIELDS[k%FIELDS.length];
  return {field:rgb(a),ink:against(rgb(a),rgb(b)),cloth:CLOTH[(k>>>5)%CLOTH.length]};
}

/** A face frame along the line from (s,o) a to b, seen from its outer side. */
export function slant(F,a,b) {
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1,x=(b[0]-a[0])/l,z=(b[1]-a[1])/l;
  return {len:l,F:(s,y,o=0)=>F(a[0]+x*s-z*o,y,a[1]+z*s+x*o)};
}
const sheet=(b,F,s0,s1,y0,y1,o,colour,x)=>polygon(b,[F(s0,y0,o),F(s1,y0,o),F(s1,y1,o),F(s0,y1,o)],colour,null,x);

/**
 * How a shop's opening is laid out, before anything is built: the wall leaves [in0,in1] open up to the head.
 * -> null where the front is too narrow for a shop of this kit.
 */
export function shopOpening({s0,s1,s,width},{seed,old}) {
  const in0=s0+.44,in1=s1-.44,iw=in1-in0;
  if (iw<2.1) return null;
  const k=seed+Math.round(s0*13)>>>0,dw=Math.max(.95,Math.min(width,1.2)),back=(old?k%10<8:k%10<4) && iw>dw+1.5;
  // The door keeps the place its walk leads to. Beside a pier only the free side is splayed.
  const depth=back?.85+.12*(k%4):0,m=dw/2+.06,reach=back?m+.42:m,a=Math.min(in0,s-m),b=Math.max(in1,s+m);
  return {in0:a,in1:b,iw:b-a,d:s,dw,depth,k,m0:s-a<reach+.5?Math.min(s-a,m):reach,m1:b-s<reach+.5?Math.min(b-s,m):reach};
}

/** The glazed front itself, from its foot to its head. */
export function shopGlass(sink,F,q,{y0,low=y0,head,old,seed,tenant=null,colour=null,code=WALL.brick,wall=null,primary=true}) {
  const {in0,in1,iw,d,dw,depth,m0,m1,k}=q,l0=d-m0,r0=d+m1,T=sink.buf('bldgTrim'),N=sink.near('bldgTrim',FADE.trim),fine=[FINISH.paint,FADE.trim];
  const wood=colour ?? JOINERY[(k>>>2)%JOINERY.length],frame=old?wood:k%3?[.045,.045,.048]:[.42,.42,.41],H=head-y0;
  const trans=H>3.1 && (old || k%4===0)?.58:0,gh=head-trans-.08,bulk=old?.5+.06*(k%3):[.12,.38,.55][k%3],tile=TILE[(k>>>4)%TILE.length];
  const display=shopPane(sink,F,y0,k&255,tenant?.food,tenant),inner=depth?(s,y,o)=>F(s,y,o-depth):F;
  // Everything of the front that is not glass is one painted sheet behind it.
  const solid=(G,a,b,from=low)=>{if (b-a>.02) sheet(T,G,a,b,from,gh+.02,0,wood,PAINT);};
  const lite=(G,a,b,n)=>{
    if (b-a<.34) return;
    const show=G===F?display:shopPane(sink,G,y0,k&255,tenant?.food,tenant);
    show((a+b)/2,y0+bulk+.06,b-a-.1,gh-y0-bulk-.1,OPEN.store,frame,(seed+n*17)&255,.12);
    // The bulkhead: panelled wood, or tile and brick under a metal sill.
    if (bulk>.2) {
      if (old) for (let i=0,m=Math.max(1,Math.round((b-a)/.95));i<m;i++) {
        const l=a+(b-a)*i/m+.09,r=a+(b-a)*(i+1)/m-.09;
        if (r-l>.12) sheet(N,G,l,r,y0+.11,y0+bulk-.09,.014,scale(wood,.7),fine);
      } else if (k%2) polygon(sink.buf('bldgWall'),[G(a,low,.012),G(b,low,.012),G(b,y0+bulk,.012),G(a,y0+bulk,.012)],wall ?? tile,(_,i)=>[i%3?b-a:0,i<2?0:bulk],[2,code*256+(seed&255)]);
      else sheet(T,G,a,b,low,y0+bulk,.012,tile,PAINT);
    }
    box(T,G,a,b,y0+bulk-.02,y0+bulk+.05,0,.09,old?wood:frame,old?PAINT:METAL,'b');
  };
  solid(F,in0,l0);solid(F,r0,in1);
  lite(F,in0+.02,l0,1);lite(F,r0,in1-.02,2);
  if (depth) {
    const m=dw/2+.06,floor=FLOOR[k%FLOOR.length];
    if (low<y0-.02) sheet(T,F,l0,r0,low,y0,0,floor,[FINISH.concrete,0]);
    polygon(T,[F(l0,y0+.012,0),F(r0,y0+.012,0),F(d+m,y0+.012,-depth),F(d-m,y0+.012,-depth)],floor,null,[FINISH.concrete,0]);
    polygon(T,[F(r0,gh,0),F(l0,gh,0),F(d-m,gh,-depth),F(d+m,gh,-depth)],mix(wood,[.8,.78,.72],.55),null,PAINT);
    for (const [a,b,n] of [[[l0,0],[d-m,-depth],3],[[d+m,-depth],[r0,0],4]]) {
      const {F:G,len}=slant(F,a,b);
      solid(G,0,len,y0);lite(G,.03,len-.03,n);
    }
    sheet(T,inner,d-m,d+m,y0,gh+.02,0,wood,PAINT);
    // A lamp in the soffit, on the shop's own hours.
    box(N,F,d-.16,d+.16,gh-.03,gh-.005,-depth*.62,-depth*.3,[.88,.8,.62],[-513-(k&255),FADE.trim],'u');
  } else if (r0-l0>.02) sheet(T,F,l0,r0,low,gh+.02,0,wood,PAINT);
  // Doors take the grade before them; one set back stands on the shop's own floor.
  const grade=sink.grade;
  if (depth) sink.grade=null;
  if (!q.plain && (primary || depth)) (depth?shopPane(sink,inner,y0,k&255,tenant?.food,tenant):display)(d,y0+.02,dw,Math.min(3,gh-y0-.06),OPEN.entrance,old?scale(wood,.85):frame,k&255,.1);
  sink.grade=grade;
  if (trans) {
    sheet(T,F,in0,in1,gh,head+.01,0,wood,PAINT);
    box(T,F,in0,in1,gh-.03,gh+.05,0,.07,wood,PAINT,'b');
    // Between the corner posts.
    const post=old?.13:0,n=Math.max(1,Math.round(iw/(old?1.15:2.4))),w=(iw-post*2)/n;
    for (let i=0;i<n;i++) display(in0+post+w*(i+.5),gh+.08,w-.1,trans-.1,OPEN.small,frame,(k+i)&255,.07);
  } else sheet(T,F,in0,in1,gh,head+.01,0,wood,PAINT);
  if (old) for (const s of [in0+.05,in1-.05]) box(T,F,s-.09,s+.09,low,head,0,.1,wood,PAINT,'bud');
  stickers(sink,F,q,{y0:y0+bulk,gh,tenant,k,old});
  return {frame,wood,bar:trans?gh:null};
}

/** Words lettered on the glass itself: what the shop does, or its name in gold leaf in an old front. */
function painted(sink,F,runs,{y0,gh,tenant:t,k,old}) {
  const long=runs.filter(([a,b])=>b-a>1.15);
  if (!long.length || gh-y0<1.2) return;
  const put=(run,y,h,text,ink)=>lettering(sink,F,(run[0]+run[1])/2,y,h,text,ink,(run[1]-run[0])*.86,.045,.07);
  if (!t || t.brand) return;
  const ink=[[.86,.84,.78],[.86,.84,.78],[.8,.58,.2],[.82,.12,.08]][(k>>>1)%4],words=glassWords(t);
  if (old && k%5<2 && t.text.length<22) {
    const run=long.toSorted((a,b)=>b[1]-b[0]-a[1]+a[0])[0],gold=[.78,.56,.2];
    put(run,y0+(gh-y0)*.52,.3,t.text,gold);
    if (words[0]) put(run,y0+(gh-y0)*.52-.26,.13,words.join(' - '),gold);
    return;
  }
  if (!words.length || k%3===2) return;
  if (long.length>1) long.forEach((run,i)=>words[i] && put(run,y0+(gh-y0)*(k%2?.16:.56),.17,words[i],ink));
  else words.slice(0,3).forEach((w,i)=>put(long[0],y0+(gh-y0)*.5-i*.3,.17,w,ink));
}

/** A small board hung across a covered walk, read by whoever walks along it. */
export function underSign(sink,F,s,head,o,t,seed) {
  const r=t.brand?recipeById(t.brand):null,{field,ink}=signColours(t,seed),w=1.3,h=.34,y=head-.12-h,N=sink.near('bldgTrim',FADE.trim),x=[FINISH.sign,FADE.trim];
  box(N,F,s-.025,s+.025,y,y+h,o-w/2,o+w/2,field,x,'');
  for (const q of [-.45,.45]) box(N,F,s-.012,s+.012,y+h,head,o+q-.012,o+q+.012,[.08,.08,.08],[FINISH.metal,FADE.trim],'ud');
  for (const q of [1,-1]) lettering(sink,(u,v,d)=>q>0?F(s+.025+d,v,o-u):F(s-.025-d,v,o+u),0,y+.09,.16,r?.text || t.text,ink,w-.16,.012,.05);
}

/** What is stuck or hung inside the glass: a lit OPEN, hours on the door, a few bills. */
function stickers(sink,F,{in0,in1,d,m0,m1,k},{y0,gh,tenant,k:key,old}) {
  const N=sink.near('bldgTrim',FADE.fine),runs=[[in0+.1,d-m0-.1],[d+m1+.1,in1-.1]].filter(([a,b])=>b-a>.9);
  if (!runs.length) return;
  painted(sink,F,runs,{y0,gh,tenant,k:key,old});
  const [a,b]=runs[k%runs.length],kind=tenant?.place?.category ?? '';
  if (k%5<3 && !/bank|credit_union|theater|theatre|cinema|clinic|doctor|dentist|dental|medical|urgent_care|post_office/.test(kind)) {
    const s=a+.5+(b-a-1)*((k>>>3)%8)/8,y=gh-.62;
    box(N,F,s-.33,s+.33,y-.13,y+.15,.03,.045,[.012,.012,.02],[FINISH.dark,FADE.fine],'b');
    lettering(sink,F,s,y-.075,.17,'OPEN',[.95,.09,.06],.56,.05,.05);
  }
  const bills=/grocery|convenience|liquor|discount|market|tobacco|phone|dollar|pawn|furniture|mattress/.test(kind)?6:key%3===0?3:1;
  for (let i=0;i<bills;i++) {
    const [l,r]=runs[(i+k)%runs.length],w=.28+.09*((k>>>i)%4),h=w*(1.1+.2*((k>>>(i+2))%3)),s=l+w/2+(r-l-w)*((k*(i+3)>>>2)%97)/97,y=y0+.25+((k>>>(i+1))%5)*.16;
    if (y+h>gh-.75) continue;
    sheet(N,F,s-w/2,s+w/2,y,y+h,.028,i%3?[.8,.78,.7]:FIELDS[(k+i)%FIELDS.length].map(rgb)[0],[FINISH.paint,FADE.fine]);
    sheet(N,F,s-w*.36,s+w*.36,y+h*.62,y+h*.84,.031,i%3?rgb(FIELDS[(k+i)%3][0]):[.8,.78,.7],[FINISH.paint,FADE.fine]);
  }
}

/** Letters a name on a flat field: one line, or two where that is larger. Returns the cap height used, 0 where it does not fit. */
function name(sink,F,t,s,y0,y1,maxW,ink,o,{h=Infinity,min=.13}={}) {
  const r=t.brand?recipeById(t.brand):null,text=r?.text || t.text;
  if (hasMark(t.brand)) {
    const l=markLayout(t.brand,text),k=Math.min(h*1.25,(y1-y0)/1.62,maxW/l.wide);
    if (k>=min) {printMark(sink,F,t.brand,s,(y0+y1)/2,o,k);return k;}
  }
  let best=null;
  for (const l of layouts(text)) {const k=Math.min(h,(y1-y0)/(l.tall+.62),maxW/(l.wide+.3));if (!best || k>best.k*(l.lines.length>1?1.25:1)) best={l,k};}
  if (!best || best.k<min) return 0;
  const {l,k}=best,mid=(y0+y1)/2;
  l.lines.forEach((line,i)=>lettering(sink,F,s,mid+l.tall*k/2-k-i*1.42*k,k,line,ink,l.wide*k+.01,o,.05));
  return k;
}

/** The shop's name painted large on its bare side wall, as old brick towns do. -> the stretch it takes, or null. */
export function paintedWall(sink,e,t,{y0,top,seed,at}) {
  const w=Math.min(9,e.len*.6),h=Math.min(2.6,(top-y0)*.42,w*.42),s=Math.max(w/2+.6,Math.min(e.len-w/2-.6,at));
  if (h<1.1 || w<4) return null;
  const {field,ink}=signColours(t,seed),y=top-.7-h,dull=c=>mix(c,[.42,.33,.27],.22),T=sink.buf('bldgTrim');
  sheet(T,e.F,s-w/2,s+w/2,y,y+h,.012,dull(field),PAINT);
  const k=name(sink,e.F,t,s,y+.12,y+h-.12,w-.5,against(dull(field),dull(ink)),.03,{h:.95,min:.24});
  if (k) recordSign(sink,e.F,s-w/2,s+w/2,y,y+h,.03,0,t.text);
  return [s-w/2-.6,s+w/2+.6,y-.2];
}

/** A canvas awning over the whole front, its name on the slope. shape: 0 shed, 1 quarter round, 2 deep valance. */
export function letteredAwning(sink,F,s0,s1,y0,y1,depth,cloth,ink,t,{shape=0,stripe=false}={}) {
  const T=sink.buf('bldgTrim'),x=[FINISH.dark,0],val=shape===2?.42:.24,n=shape===1?3:1,H=y1-y0;
  // The round one has a flat middle, so that its name lies on the cloth and not in it.
  const bend=[0,.24,1.33,Math.PI/2],at=i=>shape===1?[depth*Math.cos(bend[i]),y0+H*Math.sin(bend[i])]:i?[.03,y1]:[depth,y0];
  const m=stripe?Math.max(3,Math.round((s1-s0)/.42)|1):1,w=(s1-s0)/m;
  for (let j=0;j<m;j++) {
    const c=j%2?CREAM:cloth,a=s0+w*j,b=a+w;
    for (let i=0;i<n;i++) {const [o,y]=at(i),[p,z]=at(i+1);polygon(T,[F(a,y,o),F(b,y,o),F(b,z,p),F(a,z,p)],c,null,x);}
    sheet(T,F,a,b,y0-val,y0,depth,scale(c,.92),x);
  }
  // Ends, and the shaded inside that is seen from the walk.
  const edge=[...Array(n+1)].map((_,i)=>at(i));
  for (const [s,flip] of [[s0,true],[s1,false]]) {
    const pts=[[.02,y0-val],[depth,y0-val],...edge,[.02,y1]].map(([o,y])=>F(s,y,o));
    polygon(T,flip?pts:pts.reverse(),scale(cloth,.8),null,x);
  }
  polygon(T,[F(s1,y0-val,depth),F(s0,y0-val,depth),F(s0,y1-.05,.02),F(s1,y1-.05,.02)],scale(cloth,.42),null,x);
  if (!t) return 0;
  const [o0,yy0]=at(shape===1?1:0),[o1,yy1]=at(shape===1?2:n),l=Math.hypot(o1-o0,yy1-yy0),uy=(yy1-yy0)/l,uo=(o1-o0)/l;
  const S=(s,y,o=0)=>F(s,yy0+y*uy-o*uo,o0+y*uo+o*uy),mid=(s0+s1)/2;
  const field=stripe && Math.min(s1-s0-.6,Math.max(1.6,(s1-s0)*.62));
  if (field) sheet(T,S,mid-field/2,mid+field/2,l*.12,l*.9,.012,cloth,x);
  ink=against(cloth,ink);
  const k=name(sink,S,t,mid,l*.1,l*.92,field?field-.1:(s1-s0)*.88,ink,.03,{h:.46});
  if (k) recordSign(sink,F,s0,s1,y0-val,y1,depth,depth,t.text,'awning');
  // A plain valance often repeats it small.
  return k || name(sink,F,t,mid,y0-val,y0,(s1-s0)*.9,ink,depth+.02,{h:.17,min:.09});
}

// A wide shop selling goods uses the wall above the display for its
// name.
export function storeAnchor(t,width) {
  return width>=9 && Boolean(t?.text) &&
    /^(big-box|discount|grocery)$/.test(commercialType(t.place) || t.brand);
}

/**
 * The name of the shop and its shade. mix: how many in a hundred have a board, up to an awning, up to a cabinet; the rest
 * letters. size: larger signs on a high wall, hung higher. bare: no empty board where no name is known. room: the wall free above the head, up to y1. Returns what it hangs out over the walk:
 * {cover, y} so that the caller keeps other covers off.
 */
export function shopSign(sink,F,{s0,s1,head,y1,y0,t,seed,k=seed,old,trim,wall,reach=1.1,canopy=false,mix:share=old?[30,58,72]:[16,46,78],bare=false,size:scaleBy=1}) {
  const w=s1-s0,mid=(s0+s1)/2,room=y1-head,{field,ink,cloth}=signColours(t,k),T=sink.buf('bldgTrim','all',false),N=sink.near('bldgTrim',FADE.trim);
  const r=t?.brand?recipeById(t.brand):null,u=t?hashString(t.text)%100:(k*37)%100;
  let kind=r?r.awning && !hasMark(r.id)?'awning':r.panel || hasMark(r.id)?'cabinet':'letters':u<share[0]?'board':u<share[1]?'awning':u<share[2]?'cabinet':'letters';
  const anchor=room>=1.45 && storeAnchor(t,w);
  // A long name over a narrow shop stands in two lines on a taller board.
  const long=t && !r && t.text.length*.62>w/.3?1.4:1,big=anchor?Math.max(scaleBy,Math.min(3,w/5,room/1.1)):scaleBy*long;
  if (anchor && kind==='awning') kind=r?.panel?'cabinet':'letters';
  // Under a high wall the name goes up on the wall.
  if (kind==='awning' && t && !r && bare && room>1.8) kind=k%2 || share[2]>=100?'cabinet':'letters';
  if (kind==='awning' && long>1 && room>.75) kind=bare?'letters':'board';
  if (kind==='awning' && (reach<.6 || canopy || head-y0<2.3)) kind=share[2]>=100?'cabinet':bare?'letters':'board';
  if (!t && kind!=='awning') {if (bare) return {cover:'',y:head};kind='board';}
  const mark=r && hasMark(r.id);
  if (kind==='awning') {
    const top=head+Math.min(room-.12,.55),low=Math.max(y0+2.45,head-.62);
    letteredAwning(sink,F,s0+.12,s1-.12,low+.24,top,Math.min(reach,1.25),cloth,luminance(cloth)>.3?[.06,.05,.05]:[.88,.85,.76],t,{shape:k%3,stripe:!r && k%7===0});
    if (room>1.1) box(T,F,s0+.1,s1-.1,top+.1,top+.2,0,.07,trim,PAINT,'b');
    return {cover:'awning',y:top};
  }
  const spare=room-(kind==='cabinet'?.95:.8)*big,b0=head+.05+(big>1?Math.max(0,spare)*.38:0),bh=Math.min(room-.1,(kind==='cabinet'?.95:.8)*big);
  if (bh<.3) return {cover:'',y:head};
  if (kind==='cabinet') {
    const cw=Math.min(w-.3,Math.max(w*.66,2.2)),d=.24;
    box(T,F,mid-cw/2,mid+cw/2,b0+.03,b0+bh,0,d-.02,[.12,.12,.12],METAL,'b');
    box(T,F,mid-cw/2+.05,mid+cw/2-.05,b0+.08,b0+bh-.05,d-.02,d,field,SIGN,'b');
    name(sink,F,t,mid,b0+.1,b0+bh-.07,cw-.3,ink,d+.02,{h:.62*big});
    recordSign(sink,F,mid-cw/2,mid+cw/2,b0+.03,b0+bh,d,d,t.text);
    return {cover:'',y:b0+bh};
  }
  const painted=kind==='board' || !t,o=painted?.1:.04;
  if (painted) {
    box(T,F,s0+.14,s1-.14,b0,b0+bh,0,.1,t?field:mix(field,wall,.6),PAINT,'bu');
    // A moulded edge above and below the board.
    box(T,F,s0+.08,s1-.08,b0+bh,b0+bh+.12,0,.22,trim,PAINT,'b');
    box(N,F,s0+.12,s1-.12,b0-.02,b0+.05,.02,.14,trim,[FINISH.paint,FADE.trim],'b');
  }
  if (!t) return {cover:'',y:b0+bh+.12};
  const letters=painted?ink:luminance(wall)>.2?[[.03,.03,.032],[.36,.02,.025],[.02,.07,.26],[.03,.16,.07]][k%4]:[.88,.85,.77];
  const size=name(sink,F,t,mid,b0+.02,b0+bh-.02,w*.84,against(painted?field:wall,r && !painted?rgb(r.ink):letters),o+(painted?.02:.06),{h:(mark?.7:.5)*big});
  if (size) recordSign(sink,F,s0+w*.08,s1-w*.08,b0+.08,b0+bh-.03,o+.02,0,t.text);
  // Goose-neck lamps reach over the letters.
  if (!r && k%2 && room>bh+.45) for (let i=0,n=Math.max(2,Math.round(w/2.1));i<n;i++) {
    const s=s0+w*(i+.5)/n,y=b0+bh+.32,black=[.03,.03,.032],x=[FINISH.metal,FADE.trim];
    box(N,F,s-.02,s+.02,y,y+.04,0,.46,black,x,'b');
    box(N,F,s-.11,s+.11,y-.11,y+.02,.36,.58,black,x,'d');
    box(N,F,s-.08,s+.08,y-.125,y-.11,.39,.55,[.9,.8,.58],[-513-(k&255),FADE.trim],'u');
  }
  return {cover:'',y:b0+bh+.12};
}
