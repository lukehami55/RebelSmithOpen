// Porches, stoops, steps, decks and railings.
import {box,polygon} from './mesh.js';
import {FADE,wallPolygon} from './shell.js';
import {wallFaces} from './faces.js';
import {FINISH,WALL,scale,mix,rgb} from './style.js';
import {clip} from './poly.js';
import {mat,transom} from './house-joinery.js';
import {neighbourClearance} from './site.js';
import {flight} from './stairs.js';

/** Straight flight from a landing down to the ground in front of it (stairs.js). */
export const steps=(sink,o)=>flight(sink,o);

/** Thin bar between two points in face coordinates. */
export function bar(b,F,s0,y0,o0,s1,y1,o1,c,x,t=.022) {
  polygon(b,[F(s0+t,y0,o0),F(s1+t,y1,o1),F(s1+t,y1+t*2,o1),F(s0+t,y0+t*2,o0)].reverse(),c,null,x);
  polygon(b,[F(s0-t,y0,o0),F(s1-t,y1,o1),F(s1-t,y1+t*2,o1),F(s0-t,y0+t*2,o0)],c,null,x);
  polygon(b,[F(s0-t,y0+t*2,o0),F(s1-t,y1+t*2,o1),F(s1+t,y1+t*2,o1),F(s0+t,y0+t*2,o0)],c,null,x);
}

/** Guard rail along a straight line in face coordinates: posts, rails, balusters. */
export function railing(sink,F,s0,o0,s1,o1,y,{colour,height=.95,finish=FINISH.paint,fade=FADE.eave,posts=true,startPost=posts,endPost=posts}) {
  const b=sink.near('bldgTrim',fade),x=[finish,fade],xb=[FINISH.balusters,fade];
  const ds=s1-s0,d0=o1-o0,len=Math.hypot(ds,d0);
  if (len<.3) return;
  const us=ds/len,uo=d0/len;
  const G=(a,h,c)=>F(s0+us*a-uo*c,h,o0+uo*a+us*c);
  // A moulded handrail over a slimmer, darker shoe. End grain hidden
  // inside a newel doesn't need its own cap.
  const cap=(s,h,o)=>G(s,h,o*(h<y+height?.71:1)),shade=scale(colour,.72);
  box(b,cap,0,len,y+height-.07,y+height,-.045,.045,colour,x,(startPost?'l':'')+(endPost?'r':''));
  box(b,G,0,len,y+.08,y+.14,-.025,.025,shade,x,'lr');
  const n=Math.max(1,Math.round(len/1.9));
  if (posts) for (let i=startPost?0:1;i<=(endPost?n:n-1);i++) box(b,G,len*i/n-.05,len*i/n+.05,y-.1,y+height+.06,-.05,.05,colour,x,'d');
  // Balusters are cut out of one panel per face in the shader.
  polygon(b,[G(0,y+.13,.016),G(len,y+.13,.016),G(len,y+height-.06,.016),G(0,y+height-.06,.016)],colour,null,xb);
  polygon(b,[G(len,y+.13,-.016),G(0,y+.13,-.016),G(0,y+height-.06,-.016),G(len,y+height-.06,-.016)],colour,null,xb);
}

/** Under side of a porch's roof over the floor: the main eave where the porch lies under it. */
export function porchBeam(d) {
  const q=d.porch;
  if (!q?.roofed) return null;
  if (q.deck) return q.deck-.02;
  if (q.inset) return Math.max(2.24,Math.min(...d.solids.filter(s=>s.inset).map(s=>s.eave))-.04);
  return d.solids.find(r=>r.porch).eave-.02;
}
// A post from the porch floor to its beam. The tapered ones and the columns over masonry piers are what a bungalow is known by.
function post(sink,F,c,o,foot,head,kind,style,seed) {
  const buf=sink.buf('bldgTrim'),wall=sink.buf('bldgWall'),paint=[FINISH.paint,0],cap=(h,r)=>box(buf,F,c-r,c+r,h,h+.07,o-r,o+r,scale(style.foundation,1.15),[FINISH.concrete,0],'d');
  const own=style.code===WALL.brick || style.code===WALL.stone,stone=style.wainscot ?? (own?{code:style.code,colour:style.wall}:{code:WALL.brick,colour:rgb(['#84624c','#7b4a3a','#8d5b48','#70645a'][seed%4])});
  if (kind==='craftsman') {
    pier(wall,F,c,o,.235,foot,foot+.8,stone.colour,stone.code,seed);cap(foot+.8,.25);
    // Four battered faces meet one square cap and the beam above it.
    const tapered=(ds,h,off)=>{const r=.17-.065*(h-foot-.87)/(head-foot-.87);return F(c+ds*r,h,o+off*r);};
    box(buf,tapered,-1,1,foot+.87,head,-1,1,style.trim,paint,'ud');
  } else if (kind==='stucco') pier(wall,F,c,o,.2,foot,head+.02,style.wall,style.code,seed);
  else if (kind==='pier') pier(wall,F,c,o,.22,foot,head+.02,stone.colour,stone.code,seed);
  else if (kind==='brick' || kind==='boxstone') {
    const r=kind==='brick'?.17:.21,m=kind==='brick'?stone:style.wainscot?.code===WALL.stone?style.wainscot:own?stone:{code:WALL.stone,colour:style.stone ?? stone.colour};
    pier(wall,F,c,o,r,foot,foot+.92,m.colour,m.code,seed);cap(foot+.92,r+.03);
    box(buf,F,c-.11,c+.11,foot+.99,head,o-.11,o+.11,style.trim,paint,'ud');
  } else if (kind==='iron') {
    // Wrought iron: two thin bars and what is twisted between them.
    const t=sink.near('bldgTrim',FADE.trim),x=[FINISH.metal,FADE.trim];
    for (const k of [-1,1]) box(buf,F,c+k*.12-.018,c+k*.12+.018,foot,head,o-.018,o+.018,style.trim,[FINISH.metal,0],'ud');
    const m=Math.max(3,Math.round((head-foot)/.42));
    for (let i=0;i<m;i++) {const y0=foot+(head-foot)*i/m,y1=foot+(head-foot)*(i+1)/m;bar(t,F,c-.11,y0,o,c+.11,y1-.03,o,style.trim,x,.011);bar(t,F,c+.11,y0,o,c-.11,y1-.03,o,style.trim,x,.011);}
  } else if (kind==='round') {
    let prev;
    for (const [h,r] of [[foot+.12,.115],[head-.12,.095]]) {
      const ring=Array.from({length:8},(_,j)=>F(c+r*Math.cos(-j*Math.PI/4),h,o+r*Math.sin(-j*Math.PI/4)));
      if (prev) for (let j=0;j<8;j++) polygon(buf,[prev[j],prev[(j+1)%8],ring[(j+1)%8],ring[j]],style.trim,null,paint);
      prev=ring;
    }
    box(buf,F,c-.14,c+.14,foot,foot+.12,o-.14,o+.14,style.trim,paint,'d');box(buf,F,c-.13,c+.13,head-.12,head,o-.13,o+.13,style.trim,paint,'u');
  } else {
    const w=kind==='box'?.1:.065,t=sink.near('bldgTrim',FADE.trim),x=[FINISH.paint,FADE.trim];
    box(buf,F,c-w,c+w,foot,head,o-w,o+w,style.trim,paint,'ud');
    if (kind==='turned') turnedColumn(t,F,c,o,foot,head,style.trim,x);
    box(t,F,c-w-.03,c+w+.03,foot,foot+.16,o-w-.03,o+w+.03,scale(style.trim,.82),x,'d');
    const capital=(ds,h,dz)=>{const r=w+(h<head-.05?.03:.064);return F(c+ds*r,h,o+dz*r);};
    box(t,capital,-1,1,head-.1,head,-1,1,style.trim,x,'u');
  }
}
/** The bent roof of a round portico: its skin, the moulded rim that follows the arc, and what shows of it from below. */
function roundRoof(sink,F,a,b,depth,roof,style) {
  const buf=sink.buf('bldgTrim'),paint=[FINISH.paint,0],m=(a+b)/2,H=(b-a)/2+LIP,crown=crownOf(a,b,roof),d=depth+LIP,n=10,at=i=>{const t=-H*Math.cos(Math.PI*i/n);return [m+t,roof.eave+crown(t)];};
  for (let i=0;i<n;i++) {
    const [s0,y0]=at(i),[s1,y1]=at(i+1);
    polygon(buf,[F(s0,y0,d),F(s1,y1,d),F(s1,y1,0),F(s0,y0,0)],style.roof,null,[FINISH.metal,0]);
    polygon(buf,[F(s0,y0-.15,d),F(s1,y1-.15,d),F(s1,y1,d),F(s0,y0,d)],style.trim,null,paint);
    polygon(buf,[F(s0,y0-.15,0),F(s1,y1-.15,0),F(s1,y1-.15,d),F(s0,y0-.15,d)],scale(style.trim,.82),null,paint);
  }
  const [l,y]=at(0),[r]=at(n);
  polygon(buf,[F(l,y-.15,0),F(l,y-.15,d),F(l,y,d),F(l,y,0)],style.trim,null,paint);
  polygon(buf,[F(r,y-.15,d),F(r,y-.15,0),F(r,y,0),F(r,y,d)],style.trim,null,paint);
}
/** The walls a roof on posts still has over its beam: gable triangles and the ends of a shed. But not on the house's own wall. */
function closeRoof(sink,place,roof,beam,style,seed,own) {
  const band=style.gable ?? {code:style.code,colour:style.wall};
  for (const face of wallFaces([{...roof,walls:true}])) {
    const m=face.line,F=place.face(m);
    if (m.nu*own.nu+m.nv*own.nv<-.9) continue;
    for (const v of face.spans) {
      const top=t=>v.t0+(v.t1-v.t0)*(t-v.s0)/Math.max(1e-6,v.s1-v.s0),pts=[[v.s0,beam],[v.s1,beam],[v.s1,Math.max(beam,v.t1-.015)],[v.s0,Math.max(beam,v.t0-.015)]].filter((p,i,a)=>Math.hypot(p[0]-a[(i+3)%4][0],p[1]-a[(i+3)%4][1])>1e-4);
      if (pts.length>2 && Math.max(v.t0,v.t1)>beam+.05) wallPolygon(sink,F,pts,top,[band],seed,0);
    }
  }
}

const ROUND=.44,LIP=.14; // the rise of a round portico over half its width, and how far its roof stands out, m
/** Height of a portico's roof over its eave, t from its middle: a gable, or the flat arc of a round one. */
function crownOf(a,b,roof) {
  const half=(b-a)/2;
  if (!roof.round) return t=>roof.slope*Math.max(0,half-Math.abs(t));
  const H=half+LIP,rise=H*ROUND,R=(H*H+rise*rise)/(2*rise);
  return t=>Math.sqrt(Math.max(0,R*R-t*t))-R+rise;
}
/** The round ceiling of an arched portico between its beams: how wide it is, and its points from 0 to 1. */
function vaultOf(a,b,beam,roof) {
  const m=(a+b)/2,r=(b-a)/2-.34,y=beam-.24,rise=Math.min(r,roof.eave+crownOf(a,b,roof)(0)-.2-y);
  return {m,r,at:t=>{const g=Math.PI*(1-t);return [m+Math.cos(g)*r,y+Math.sin(g)*rise];}};
}
export function frontPorch(sink,o) {
  const {p,place,face,F,s,y,style,grade,g,random=p.random}=o,d=p.design,q=d.porch,l=face.line;
  const [u0,v0,u1,v1]=q.rect,f=q.side;
  // Porch extent in this face's coordinates.
  const along=l.ru?[(u0-l.u)*l.ru,(u1-l.u)*l.ru]:[(v0-l.v)*l.rv,(v1-l.v)*l.rv];
  const a=Math.min(...along),b=Math.max(...along),depth=q.depth;
  const buf=sink.buf('bldgTrim'),concrete=[FINISH.concrete,0],old=p.era==='old';
  const lo=Math.min(grade(face,a,depth),grade(face,b,depth),grade(face,(a+b)/2,depth),grade(face,(a+b)/2,.2))-.5;
  const top=y-.04,slab=scale(style.foundation,1.1);
  const stair=Math.max(a+.8,Math.min(b-.8,s));
  const wooden=old && !['brick','pier'].includes(q.style) && y-g>.45;
  if (wooden) {
    box(buf,F,a,b,top-.16,top,0,depth,rgb('#9a958c'),[FINISH.wood,0],'b');
    // Skirt of lattice or boards under the deck.
    box(buf,F,a+.06,b-.06,lo,top-.16,.02,depth-.08,scale(style.trim,.55),[FINISH.wood,0],'bud');
    const foot=Math.max(top-1.15,lo+.3);
    lattice(sink,F,a+.07,b-.07,foot,top-.17,depth-.068,style.trim);
  } else box(buf,F,a,b,lo,top,0,depth,slab,concrete,'bd');
  const under=porchBeam(d);
  if (q.roofed && under>y+2.59 && !q.deck && (old || q.style==='craftsman' || q.arch))
    transom(sink,F,s,y+2.195,o.w,style.frame);
  if (q.arch) archPorch(sink,o,{a,b,depth,top,lo});
  else if (q.roofed) {
    const roof=d.solids.find(r=>r.porch),paint=[FINISH.paint,0],wide={craftsman:.47,pier:.44,boxstone:.42,stucco:.4,brick:.34,box:.2,round:.24,iron:.08}[q.style] ?? .13;
    const n=Math.max(2,Math.min(5,Math.round((b-a)/(wide>.3?3.4:2.7))+1)),inset=wide/2+(q.style==='craftsman'?.02:.06),oc=depth-inset,spacing=(b-a-2*inset)/(n-1);
    const cols=[],beamed=q.style==='stucco'?style.wall:style.trim;
    for (let i=0;i<n;i++) {
      let c=a+inset+spacing*i;
      // Retain the stair centre shared with the walkway. An intermediate pier
      // can shift along its beam to clear the gate and the concrete nosing.
      if (i>0 && i<n-1) {
        const clear=.86+wide/2;
        if (Math.abs(c-stair)<clear) c=stair+(c<stair?-clear:clear);
        if (c<a+inset+wide+.3 || c>b-inset-wide-.3 || cols.some(t=>Math.abs(t-c)<wide+.4)) continue;
      }
      cols.push(c);
    }
    // One storey of the porch: its posts, the beam they carry, the boards of its ceiling and its rail.
    const storey=(foot,beam,style2,gate)=>{
      for (const c of cols) post(sink,F,c,oc,foot,beam-.2,style2,style,p.seed);
      const thick=wide>.3?.3:.19;
      // An arched portico: the beam stops either side of the door and a round ceiling springs from it.
      const vault=p.look?.vault && q.gable && roof && !q.deck && b-a>1.9?vaultOf(a,b,beam,roof):null;
      if (vault) {
        for (const [c0,c1] of [[a,vault.m-vault.r],[vault.m+vault.r,b]]) box(buf,F,c0,c1,beam-.24,beam+.003,depth-thick,depth-.02,beamed,paint,'');
      } else box(buf,F,a,b,beam-.24,beam+.003,depth-thick,depth-.02,beamed,paint,'');
      for (const c of [a+.02,b-.14]) box(sink.near('bldgTrim',FADE.eave),F,c,c+.12,beam-.22,beam-.02,0,depth-.1,beamed,[FINISH.paint,FADE.eave],'b');
      const ceiling=mix(style.trim,rgb('#b9c3c2'),.5);
      if (vault) for (let i=0;i<8;i++) {
        const [s0,y0]=vault.at(i/8),[s1,y1]=vault.at((i+1)/8);
        polygon(buf,[F(s0,y0,0),F(s1,y1,0),F(s1,y1,depth-.02),F(s0,y0,depth-.02)],ceiling,null,paint);
      } else polygon(buf,[F(a,beam-.03,0),F(b,beam-.03,0),F(b,beam-.03,depth),F(a,beam-.03,depth)],ceiling,null,paint);
      if (!(q.railed || gate===null || y-g>.55)) return;
      const R={colour:q.style==='iron'?mix(style.trim,rgb('#2c2d2e'),.6):style.trim},half=.75;
      if (gate===null) railing(sink,F,a+inset,oc,b-inset,oc,foot,R);
      else {
        railing(sink,F,a+inset,oc,Math.max(a+inset,stair-half),oc,foot,{...R,startPost:false});
        railing(sink,F,Math.min(b-inset,stair+half),oc,b-inset,oc,foot,{...R,endPost:false});
      }
      railing(sink,F,a+inset,0,a+inset,oc,foot,{...R,endPost:false});railing(sink,F,b-inset,oc,b-inset,0,foot,{...R,startPost:false});
    };
    const light={craftsman:'box',pier:'box',brick:'box',boxstone:'box'}[q.style] ?? q.style;
    storey(top,under,q.style,stair);
    if (q.deck) {
      box(buf,F,a-.04,b+.04,q.deck-.02,q.deck+.12,0,depth+.05,scale(style.trim,.93),paint,'b');
      sink.claims?.stand(F,a-.04,b+.04,depth+.05,q.deck+.12);
      if (q.double) storey(q.deck+.12,roof.eave-.02,light,null);
      else {
        const R={colour:style.trim},y1=q.deck+.12;
        railing(sink,F,a+.1,depth-.1,b-.1,depth-.1,y1,R);railing(sink,F,a+.1,0,a+.1,depth-.1,y1,{...R,endPost:false});railing(sink,F,b-.1,depth-.1,b-.1,0,y1,{...R,startPost:false});
      }
    }
    if (roof && !q.deck || q.double) {
      if (q.found) closeRoof(sink,place,roof,roof.eave-.03,style,p.seed,l);
      else if (q.gable) {
        // The little pediment above the beam.
        const m=(a+b)/2,rise=roof.slope*(b-a)/2;
        if (p.look?.vault && b-a>1.9) {
          // The gable or the round field over the arch, in slices from the arch up to the roof.
          const v=vaultOf(a,b,under,roof),y0=roof.eave-.03,crown=crownOf(a,b,roof),top=t=>y0+crown(t-m);
          if (roof.round) roundRoof(sink,F,a,b,depth,roof,style);
          for (const k of [0,1]) {const c0=k?m+v.r:a,c1=k?b:m-v.r;polygon(buf,roof.round?[F(c0,y0,depth),F(c1,y0,depth),F(c1,top(c1),depth),F(c0,top(c0),depth)]:k?[F(c0,y0,depth),F(c1,y0,depth),F(c0,top(c0),depth)]:[F(c0,y0,depth),F(c1,y0,depth),F(c1,top(c1),depth)],style.trim,null,paint);}
          for (let i=0;i<8;i++) {const [s0,h0]=v.at(i/8),[s1,h1]=v.at((i+1)/8);polygon(buf,[F(s0,h0,depth),F(s1,h1,depth),F(s1,top(s1),depth),F(s0,top(s0),depth)],style.trim,null,paint);}
        } else polygon(sink.buf('bldgWall'),[F(a,roof.eave-.03,depth),F(b,roof.eave-.03,depth),F(m,roof.eave+rise-.03,depth)],style.gable?.colour ?? style.wall,
          (_,i)=>[[a,0],[b,0],[m,rise]][i],[.3,(style.gable?.code ?? style.code)*256+p.seed]);
      } else if (!roof.hipEnds) {
        // Close the ends of the shed.
        const wall=sink.buf('bldgWall'),h0=roof.eave,h1=roof.eave+roof.slope*depth,e=[.3,style.code*256+p.seed];
        polygon(wall,[F(a,h0-.03,depth),F(a,h1-.03,0),F(a,h0-.03,0)].reverse(),style.wall,(_,i)=>[i,i*.3],e);
        polygon(wall,[F(b,h0-.03,depth),F(b,h0-.03,0),F(b,h1-.03,0)],style.wall,(_,i)=>[i,i*.3],e);
      }
    }
  }
  steps(sink,{F,s:stair,matAt:s,half:Math.min(.85,(b-a)/2),from:top,to:t=>grade(face,stair,t),start:depth,colour:wooden?rgb('#9a958c'):slab,rail:y-g>.7,
    finish:wooden?FINISH.wood:FINISH.concrete});
  sink.colliders.push({type:'prism',ring:[[a,0],[b,0],[b,depth],[a,depth]].map(([c,t])=>{const w=F(c,0,t);return [w[0],w[2]];}),y0:place.floorY+lo,y1:place.floorY+top,kind:'porch',...(q.roofed && {under:place.floorY+under-.24})});
  return {a,b,depth,top,stair,arch:Boolean(q.arch),beam:q.roofed?under-(q.arch?.28:.22):null};
}
// A ventilated timber skirt. The existing backing reads as shade behind the slats.
function lattice(sink,F,a,b,bottom,top,depth,colour) {
  if (top-bottom<.2) return;
  const buf=sink.near('bldgTrim',FADE.fine),extra=[FINISH.paint,FADE.fine],H=top-bottom,W=b-a;
  const panel=[[0,0],[W,0],[W,H],[0,H]];
  for (const direction of [-1,1]) {
    const z=depth+(direction>0?.008:0);
    for (let x=-H;x<W+H;x+=.195) {
      const strip=clip(clip(panel,1,direction,-x),-1,-direction,x+.036);
      if (strip.length>=3) polygon(buf,strip.map(([u,v])=>F(a+u,bottom+v,z)),colour,null,extra);
    }
  }
}
// A turned sleeve between the square post's bottom block and capital.
function turnedColumn(buf,F,c,o,lo,hi,colour,extra) {
  const H=hi-lo,profile=[[.16,.095],[.19,.11],[.23,.097],[H*.48,.11],[H-.35,.094],[H-.28,.111],[H-.10,.095]];
  let prev;
  for (const [y,r] of profile) {
    const ring=[];
    for (let j=0;j<8;j++) {
      const angle=-j*Math.PI/4;
      ring.push(F(c+r*Math.cos(angle),lo+y,o+r*Math.sin(angle)));
    }
    if (prev) for (let j=0;j<8;j++) polygon(buf,[prev[j],prev[(j+1)%8],ring[(j+1)%8],ring[j]],colour,null,extra);
    prev=ring;
  }
}
// Shallow arch under the existing lintel. The two plaster haunches
// dissolve with the casing, leaving the continuous header in place.
function archReturns(sink,F,left,right,head,top,depth,colour) {
  const span=right-left,rise=Math.min(.44,span*.28,head-top-2.06);
  if (rise<.12) return;
  const b=sink.near('bldgTrim',FADE.trim),finish=[FINISH.concrete,FADE.trim],soffit=scale(colour,.76);
  for (const sign of [1,-1]) {
    const x=sign===1?left:right,mid=(left+right)/2;
    const curve=d=>[F(x,head,d),F(x,head-rise,d),F(x+sign*span*.14,head-rise*.29,d),F(mid,head,d)];
    const front=curve(depth),back=curve(depth-.4);
    const face=(p,c)=>polygon(b,sign===1?p:[p[0],p[3],p[2],p[1]],c,null,finish);
    // Triangulate from the top corner, outside the concave opening.
    face([front[0],front[1],front[2],front[3]],colour);
    face([back[0],back[3],back[2],back[1]],colour);
    for (let i=1;i<3;i++) face([back[i],back[i+1],front[i+1],front[i]],soffit);
  }
}

// Stucco portal: two thick piers, a header and the roof the plan put over it.
function archPorch(sink,o,{a,b,depth,top}) {
  const {p,F,style}=o,roof=p.design.solids.find(r=>r.porch),W=sink.buf('bldgWall'),e=h=>(_,i)=>[i<2?h:0,style.code*256+p.seed];
  const wide=Math.min(.5,(b-a)*.2),head=Math.min(roof.eave-.32,2.6);
  const quad=(pts,h=2)=>polygon(W,pts,style.wall,(_,i)=>[[0,0],[1,0],[1,h],[0,h]][i],e(h));
  for (const [c0,c1] of [[a,a+wide],[b-wide,b]]) {
    quad([F(c0,top-.3,depth),F(c1,top-.3,depth),F(c1,roof.eave-.03,depth),F(c0,roof.eave-.03,depth)],2.6);
    quad([F(c1,top-.3,depth),F(c1,top-.3,depth-.4),F(c1,head,depth-.4),F(c1,head,depth)]);
    quad([F(c0,top-.3,depth-.4),F(c0,top-.3,depth),F(c0,head,depth),F(c0,head,depth-.4)]);
    quad([F(c1,top-.3,depth-.4),F(c0,top-.3,depth-.4),F(c0,head,depth-.4),F(c1,head,depth-.4)]);
  }
  // Side walls stand back to the house above the openings.
  quad([F(a,head,0),F(a,head,depth),F(a,roof.eave-.03,depth),F(a,roof.eave-.03,0)],.5);
  quad([F(b,head,depth),F(b,head,0),F(b,roof.eave-.03,0),F(b,roof.eave-.03,depth)],.5);
  quad([F(a+wide,head,depth),F(b-wide,head,depth),F(b-wide,roof.eave-.03,depth),F(a+wide,roof.eave-.03,depth)],.5);
  quad([F(b-wide,head,depth-.4),F(a+wide,head,depth-.4),F(a+wide,roof.eave-.03,depth-.4),F(b-wide,roof.eave-.03,depth-.4)],.5);
  const t=sink.buf('bldgTrim'),x=[FINISH.paint,0];
  polygon(t,[F(a,head,0),F(b,head,0),F(b,head,depth),F(a,head,depth)],mix(style.wall,[1,1,1],.2),null,x);
  if (!roof.hip?.[0] && !roof.hip?.[1]) {
    const m=(a+b)/2,rise=roof.slope*(b-a)/2;
    polygon(W,[F(a,roof.eave-.03,depth),F(b,roof.eave-.03,depth),F(m,roof.eave+rise-.03,depth)],style.wall,(_,i)=>[[a,0],[b,0],[m,rise]][i],[.3,style.code*256+p.seed]);
  }
  for (const c of [a+wide/2,b-wide/2]) sink.colliders.push({type:'prism',ring:[[c-wide/2,depth-.4],[c+wide/2,depth-.4],[c+wide/2,depth],[c-wide/2,depth]].map(([s,k])=>{const w=F(s,0,k);return [w[0],w[2]];}),y0:o.place.floorY-1,y1:o.place.floorY+head,kind:'post'});
  archReturns(sink,F,a+wide,b-wide,head,top,depth,style.wall);
}
export function pier(b,F,s,o,half,y0,y1,colour,code,seed) {
  const e=(_,i)=>[i<2?y1-y0:0,code*256+seed];
  const side=(p,q)=>polygon(b,[F(p[0],y0,p[1]),F(q[0],y0,q[1]),F(q[0],y1,q[1]),F(p[0],y1,p[1])],colour,(_,i)=>[(i===0||i===3?0:half*2),i<2?y0:y1],e);
  side([s-half,o+half],[s+half,o+half]);side([s+half,o+half],[s+half,o-half]);
  side([s+half,o-half],[s-half,o-half]);side([s-half,o-half],[s-half,o+half]);
  polygon(b,[F(s-half,y1,o+half),F(s+half,y1,o+half),F(s+half,y1,o-half),F(s-half,y1,o-half)],[.45,.43,.4],(_,i)=>[i,i],[1,WALL.concrete*256+seed]);
}

/** Deck where the floor stands above the yard, patio slab where it does not. False where neither has room and a stair would be too long. */
export function rearDeck(sink,{place,tile,face,s,y,floor,grade,style,random,region,q,id,ctx}) {
  const F=place.face(face.line),l=face.line,w=3+random()*2.2;
  let a=Math.max(q.s0+.1,s-w*(.35+random()*.3)),b=Math.min(q.s1-.05,a+w);
  a=Math.max(q.s0+.1,Math.min(a,b-2));
  const depth=2.6+random()*1.1;
  // Off the way of a garage beside it.
  while (a<s-1 && sink.claims?.way(F,a,s,depth,y,s)) a+=.1;
  while (b>s+1 && sink.claims?.way(F,s,b,depth,y,s)) b-=.1;
  const g=Math.min(grade(face,a,depth),grade(face,b,depth)),gn=grade(face,s,.6);
  const [wx,wz]=place.frame.world(l.u+l.ru*s,l.v+l.rv*s),[dx,dz]=place.frame.dir(l.nu,l.nv);
  const drop=y-Math.max(gn,g),room=neighbourClearance(ctx,id,wx,wz,dx,dz,depth+1);
  if (room<depth+.6) return drop<.25 || room>1.5 && drop<1.7;
  if (drop<.38 && y<.5) {
    const top=Math.max(gn,grade(face,a,depth),grade(face,b,depth),y-.12)+.03;
    if (top>y+.05) return gn<y+.1;
    box(sink.buf('bldgTrim'),F,a,b,g-.4,Math.min(top,y-.02),0,depth,rgb('#a39e95'),[FINISH.concrete,0],'bd');
    sink.claims?.stand(F,a,b,depth,Math.min(top,y-.02));
    return true;
  }
  if (drop<.25) return true;
  const tone=[rgb('#8c7a64'),rgb('#9b8f7f'),rgb('#7a6a58'),rgb('#8b8580')][Math.floor(random()*4)],buf=sink.buf('bldgTrim'),top=y-.06;
  box(buf,F,a,b,top-.05,top,.02,depth,tone,[FINISH.wood,0],'b');
  const joists=sink.near('bldgTrim',FADE.eave),wood=[FINISH.wood,FADE.eave];
  box(joists,F,a+.03,b-.03,top-.27,top-.05,.04,depth-.03,scale(tone,.85),wood,'bu');
  const n=Math.max(2,Math.round((b-a)/2.2)+1);
  for (let i=0;i<n;i++) {
    const c=a+.15+(b-a-.3)*i/(n-1);
    box(joists,F,c-.07,c+.07,grade(face,c,depth-.3)-.3,top-.25,depth-.37,depth-.23,scale(tone,.8),wood,'ud');
  }
  const R={colour:random()<.3?style.trim:tone,finish:FINISH.wood},rolled=random()<.5;
  // The flight comes down on lawn: the side whose foot would land on a drive, a walk or a street gives way to the other.
  const footOn=k=>{const c=k?a+.75:b-.75,[x,z]=place.frame.world(l.u+l.ru*c+l.nu*(depth+drop*1.5),l.v+l.rv*c+l.nv*(depth+drop*1.5));return tile?.surfaceAt?.(x,z) ?? 'ground';};
  const left=footOn(rolled)!=='ground' && footOn(!rolled)==='ground'?!rolled:rolled;
  const sc=left?a+.75:b-.75,[sx,sz]=place.frame.world(l.u+l.ru*sc,l.v+l.rv*sc);
  // A straight flight to the yard needs about one and a half times the drop of clear ground beyond the deck.
  const gate=drop<3.6 && neighbourClearance(ctx,id,sx,sz,dx,dz,depth+drop*1.6+1.2)>depth+drop*1.5+.8;
  if (gate) {
    railing(sink,F,left?a+1.4:a+.05,depth-.06,left?b-.05:b-1.4,depth-.06,top,R);
    steps(sink,{F,s:sc,matAt:s,half:.6,from:top,to:t=>grade(face,sc,t),start:depth,colour:tone,finish:FINISH.wood,rail:drop>.6,open:true,railColour:R.colour});
  } else railing(sink,F,a+.05,depth-.06,b-.05,depth-.06,top,R);
  railing(sink,F,a+.06,.1,a+.06,depth-.06,top,R);railing(sink,F,b-.06,depth-.06,b-.06,.1,top,R);
  sink.colliders.push({type:'prism',ring:[[a,0],[b,0],[b,depth],[a,depth]].map(([c,t])=>{const w2=F(c,0,t);return [w2[0],w2[2]];}),y0:floor+g-.5,y1:floor+top,kind:'deck'});
  return true;
}
