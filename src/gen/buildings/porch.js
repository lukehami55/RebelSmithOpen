// Porches, stoops, steps, decks and railings.
import {box,polygon} from './mesh.js';
import {FADE} from './shell.js';
import {FINISH,WALL,scale,mix,rgb} from './style.js';
import {neighbourClearance} from './site.js';

const RISE=.175,TREAD=.29;

/** Straight flight from a landing down to the ground in front of it. */
export function steps(sink,{F,s,half,from,to,start,colour,rail=false,finish=FINISH.concrete}) {
  const b=sink.buf('bldgTrim'),x=[finish,0];
  let n=Math.ceil((from-to(start+.3))/RISE);
  for (let k=0;k<3;k++) n=Math.max(0,Math.ceil((from-to(start+n*TREAD))/RISE));
  n=Math.min(n-1,16);
  let y=from;
  for (let i=0;i<n;i++) {
    const top=from-(i+1)*RISE,o=start+i*TREAD;
    box(b,F,s-half,s+half,Math.min(top-.2,to(o+TREAD)-.35),top,o,o+TREAD,colour,x,'bd');
    y=top;
  }
  if (rail && n>1) {
    const r=sink.near('bldgTrim',FADE.fine),m=[FINISH.metal,FADE.fine],c=[.03,.03,.032],end=start+n*TREAD;
    for (const k of [-1,1]) {
      const p=s+k*(half-.05);
      bar(r,F,p,from+.9,start-.3,p,from+.9,start,c,m);
      bar(r,F,p,from+.9,start,p,y+.9,end-.1,c,m);
      for (let i=0;i<=n;i+=2) {
        const o=start+Math.min(end-start-.1,i*TREAD),h=from+(y-from)*(o-start)/(end-start);
        box(r,F,p-.015,p+.015,h-.25,h+.9,o-.015,o+.015,c,m,'ud');
      }
    }
  }
  return {end:start+n*TREAD,bottom:y};
}

/** Thin bar between two points in face coordinates. */
export function bar(b,F,s0,y0,o0,s1,y1,o1,c,x,t=.022) {
  polygon(b,[F(s0+t,y0,o0),F(s1+t,y1,o1),F(s1+t,y1+t*2,o1),F(s0+t,y0+t*2,o0)].reverse(),c,null,x);
  polygon(b,[F(s0-t,y0,o0),F(s1-t,y1,o1),F(s1-t,y1+t*2,o1),F(s0-t,y0+t*2,o0)],c,null,x);
  polygon(b,[F(s0-t,y0+t*2,o0),F(s1-t,y1+t*2,o1),F(s1+t,y1+t*2,o1),F(s0+t,y0+t*2,o0)],c,null,x);
}

/** Guard rail along a straight line in face coordinates: posts, rails, balusters. */
export function railing(sink,F,s0,o0,s1,o1,y,{colour,height=.95,finish=FINISH.paint,fade=FADE.eave,posts=true}) {
  const b=sink.near('bldgTrim',fade),x=[finish,fade],xb=[FINISH.balusters,fade];
  const ds=s1-s0,d0=o1-o0,len=Math.hypot(ds,d0);
  if (len<.3) return;
  const us=ds/len,uo=d0/len;
  const G=(a,h,c)=>F(s0+us*a-uo*c,h,o0+uo*a+us*c);
  box(b,G,0,len,y+height-.07,y+height,-.045,.045,colour,x,'');
  box(b,G,0,len,y+.08,y+.14,-.025,.025,colour,x,'lr');
  const n=Math.max(1,Math.round(len/1.9));
  if (posts) for (let i=0;i<=n;i++) box(b,G,len*i/n-.05,len*i/n+.05,y-.1,y+height+.06,-.05,.05,colour,x,'d');
  // Balusters are cut out of one panel per face in the shader.
  polygon(b,[G(0,y+.13,.016),G(len,y+.13,.016),G(len,y+height-.06,.016),G(0,y+height-.06,.016)],colour,null,xb);
  polygon(b,[G(len,y+.13,-.016),G(0,y+.13,-.016),G(0,y+height-.06,-.016),G(len,y+height-.06,-.016)],colour,null,xb);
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
  const wooden=old && !['brick'].includes(q.style) && y-g>.45;
  if (wooden) {
    box(buf,F,a,b,top-.16,top,0,depth,rgb('#9a958c'),[FINISH.wood,0],'b');
    // Skirt of lattice or boards under the deck.
    box(buf,F,a+.06,b-.06,lo,top-.16,.02,depth-.08,scale(style.trim,.55),[FINISH.wood,0],'bud');
  } else box(buf,F,a,b,lo,top,0,depth,slab,concrete,'bd');
  if (q.arch) archPorch(sink,o,{a,b,depth,top,lo});
  else if (q.roofed) {
    const roof=d.solids.find(r=>r.porch),beam=roof.eave-.02;
    const n=Math.max(2,Math.min(5,Math.round((b-a)/2.6)+1)),w=q.style==='square'?.16:q.style==='brick'?.34:q.style==='craftsman'?.2:.13;
    for (let i=0;i<n;i++) {
      const c=a+w/2+.06+(b-a-w-.12)*i/(n-1),oc=depth-w/2-.06;
      if (q.style==='craftsman') {
        box(buf,F,c-.24,c+.24,top,top+.85,oc-.24,oc+.24,style.wainscot?style.wainscot.colour:rgb('#7d5a48'),concrete,'bd');
        box(buf,F,c-.11,c+.11,top+.85,beam-.2,oc-.11,oc+.11,style.trim,[FINISH.paint,0],'ud');
      } else if (q.style==='brick') {
        const wall=sink.buf('bldgWall');
        pier(wall,F,c,oc,w/2,top,top+.95,style.wainscot?.colour ?? style.wall,style.wainscot?.code ?? (style.code===WALL.brick?WALL.brick:WALL.stone),p.seed);
        box(buf,F,c-.1,c+.1,top+.95,beam-.2,oc-.1,oc+.1,style.trim,[FINISH.paint,0],'ud');
      } else {
        box(buf,F,c-w/2,c+w/2,top,beam-.2,oc-w/2,oc+w/2,style.trim,[FINISH.paint,0],'ud');
        const t=sink.near('bldgTrim',FADE.trim),x=[FINISH.paint,FADE.trim];
        box(t,F,c-w/2-.03,c+w/2+.03,top,top+.16,oc-w/2-.03,oc+w/2+.03,style.trim,x,'bd');
        box(t,F,c-w/2-.03,c+w/2+.03,beam-.3,beam-.2,oc-w/2-.03,oc+w/2+.03,style.trim,x,'');
      }
    }
    // Beam and ceiling.
    box(buf,F,a,b,beam-.22,beam-.02,depth-.16,depth-.02,style.trim,[FINISH.paint,0],'');
    for (const c of [a+.02,b-.14]) box(buf,F,c,c+.12,beam-.22,beam-.02,0,depth-.1,style.trim,[FINISH.paint,0],'b');
    polygon(buf,[F(a,beam-.03,0),F(b,beam-.03,0),F(b,beam-.03,depth),F(a,beam-.03,depth)],mix(style.trim,rgb('#b9c3c2'),.5),null,[FINISH.paint,0]);
    if (q.gable) {
      // The little pediment above the beam.
      const m=(a+b)/2,rise=roof.slope*(b-a)/2;
      polygon(sink.buf('bldgWall'),[F(a,roof.eave-.03,depth),F(b,roof.eave-.03,depth),F(m,roof.eave+rise-.03,depth)],style.gable?.colour ?? style.wall,
        (_,i)=>[[a,0],[b,0],[m,rise]][i],[.3,(style.gable?.code ?? style.code)*256+p.seed]);
    } else if (!roof.hipEnds) {
      // Close the ends of the shed.
      const wall=sink.buf('bldgWall'),h0=roof.eave,h1=roof.eave+roof.slope*depth,e=[.3,style.code*256+p.seed];
      polygon(wall,[F(a,h0-.03,depth),F(a,h1-.03,0),F(a,h0-.03,0)].reverse(),style.wall,(_,i)=>[i,i*.3],e);
      polygon(wall,[F(b,h0-.03,depth),F(b,h0-.03,0),F(b,h1-.03,0)],style.wall,(_,i)=>[i,i*.3],e);
    }
    if (y-g>.55 || q.railed) {
      const R={colour:style.trim},e=depth-.12,half=.75;
      railing(sink,F,a+.1,e,Math.max(a+.12,s-half),e,top,R);
      railing(sink,F,Math.min(b-.12,s+half),e,b-.1,e,top,R);
      railing(sink,F,a+.1,.06,a+.1,e,top,R);railing(sink,F,b-.1,e,b-.1,.06,top,R);
    }
  }
  steps(sink,{F,s:Math.max(a+.8,Math.min(b-.8,s)),half:Math.min(.85,(b-a)/2),from:top,to:t=>grade(face,s,t),start:depth,colour:wooden?rgb('#9a958c'):slab,rail:y-g>.7,
    finish:wooden?FINISH.wood:FINISH.concrete});
  sink.colliders.push({type:'prism',ring:[[a,0],[b,0],[b,depth],[a,depth]].map(([c,t])=>{const w=F(c,0,t);return [w[0],w[2]];}),y0:place.floorY+lo,y1:place.floorY+top,kind:'porch'});
  return {f};
}
// Stucco portal: two thick piers, a header and the roof the plan put over it.
function archPorch(sink,o,{a,b,depth,top}) {
  const {p,F,style}=o,q=p.design.porch,roof=p.design.solids.find(r=>r.porch),W=sink.buf('bldgWall'),e=h=>(_,i)=>[i<2?h:0,style.code*256+p.seed];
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
  void q;
}
export function pier(b,F,s,o,half,y0,y1,colour,code,seed) {
  const e=(_,i)=>[i<2?y1-y0:0,code*256+seed];
  const side=(p,q)=>polygon(b,[F(p[0],y0,p[1]),F(q[0],y0,q[1]),F(q[0],y1,q[1]),F(p[0],y1,p[1])],colour,(_,i)=>[(i===0||i===3?0:half*2),i<2?y0:y1],e);
  side([s-half,o+half],[s+half,o+half]);side([s+half,o+half],[s+half,o-half]);
  side([s+half,o-half],[s-half,o-half]);side([s-half,o-half],[s-half,o+half]);
  polygon(b,[F(s-half,y1,o+half),F(s+half,y1,o+half),F(s+half,y1,o-half),F(s-half,y1,o-half)],[.45,.43,.4],(_,i)=>[i,i],[1,WALL.concrete*256+seed]);
}

/** Deck where the floor stands above the yard, patio slab where it does not. */
export function rearDeck(sink,{place,face,s,y,floor,grade,style,random,region,q,id,ctx}) {
  const F=place.face(face.line),l=face.line,w=3+random()*2.2;
  let a=Math.max(q.s0+.1,s-w*(.35+random()*.3)),b=Math.min(q.s1-.05,a+w);
  a=Math.max(q.s0+.1,Math.min(a,b-2));
  const depth=2.6+random()*1.1,g=Math.min(grade(face,a,depth),grade(face,b,depth)),gn=grade(face,s,.6);
  const [wx,wz]=place.frame.world(l.u+l.ru*s,l.v+l.rv*s),[dx,dz]=place.frame.dir(l.nu,l.nv);
  if (neighbourClearance(ctx,id,wx,wz,dx,dz,depth+1)<depth+.6) return;
  const drop=y-Math.max(gn,g);
  if (drop<.38 && y<.5) {
    const top=Math.max(gn,grade(face,a,depth),grade(face,b,depth),y-.12)+.03;
    if (top>y+.05) return;
    box(sink.buf('bldgTrim'),F,a,b,g-.4,Math.min(top,y-.02),0,depth,rgb('#a39e95'),[FINISH.concrete,0],'bd');
    return;
  }
  if (drop<.25) return;
  const tone=[rgb('#8c7a64'),rgb('#9b8f7f'),rgb('#7a6a58'),rgb('#8b8580')][Math.floor(random()*4)],buf=sink.buf('bldgTrim'),top=y-.06;
  box(buf,F,a,b,top-.05,top,.02,depth,tone,[FINISH.wood,0],'b');
  box(buf,F,a+.03,b-.03,top-.27,top-.05,.04,depth-.03,scale(tone,.85),[FINISH.wood,0],'bu');
  const n=Math.max(2,Math.round((b-a)/2.2)+1);
  for (let i=0;i<n;i++) {
    const c=a+.15+(b-a-.3)*i/(n-1);
    box(buf,F,c-.07,c+.07,grade(face,c,depth-.3)-.3,top-.25,depth-.37,depth-.23,scale(tone,.8),[FINISH.wood,0],'ud');
  }
  const R={colour:random()<.3?style.trim:tone,finish:FINISH.wood},gate=drop<2.2,left=random()<.5;
  const sc=left?a+.75:b-.75;
  if (gate) {
    railing(sink,F,left?a+1.4:a+.05,depth-.06,left?b-.05:b-1.4,depth-.06,top,R);
    steps(sink,{F,s:sc,half:.6,from:top,to:t=>grade(face,sc,t),start:depth,colour:tone,finish:FINISH.wood,rail:drop>.6});
  } else railing(sink,F,a+.05,depth-.06,b-.05,depth-.06,top,R);
  railing(sink,F,a+.06,.1,a+.06,depth-.06,top,R);railing(sink,F,b-.06,depth-.06,b-.06,.1,top,R);
  sink.colliders.push({type:'prism',ring:[[a,0],[b,0],[b,depth],[a,depth]].map(([c,t])=>{const w2=F(c,0,t);return [w2[0],w2[2]];}),y0:floor+g-.5,y1:floor+top,kind:'deck'});
}
