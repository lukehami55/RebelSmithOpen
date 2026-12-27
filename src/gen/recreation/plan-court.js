// Plan: hard and sand courts. Observations in, plain recipe out.
import {boxCorners,cut,meet,yawX,yawZ,arc} from './geometry.js';
import {courtFinish} from './palette.js';
import {runFence} from './fence.js';

/** Playing size and clear space, metres: long x wide, end and side run-off, spacing between neighbours. */
export const COURTS={
  tennis:{long:23.77,wide:10.97,end:5.5,side:3.2,gap:3.66,fence:3.05},
  pickleball:{long:13.41,wide:6.1,end:2.4,side:1.6,gap:1.8,fence:1.83},
  basketball:{long:25.6,wide:15.24,end:1.6,side:1.5,gap:3,fence:0},
  futsal:{long:40,wide:20,end:2,side:1.5,gap:3,fence:0},
  volleyball:{long:18,wide:9,end:3,side:3,gap:4,fence:0},
  beachvolleyball:{long:16,wide:8,end:3,side:3,gap:4,fence:0},
  badminton:{long:13.4,wide:6.1,end:1.5,side:1.2,gap:1.8,fence:0},
};
export const COURT_SPORTS=Object.keys(COURTS);

/**
 * Layouts that fit a pad 2hu x 2hv: [{sport, along:'u'|'v', rows, count, fit}], best prior first.
 * `along` is the pad axis the courts' long side follows; `count` sit side by side, `rows` end to end.
 */
export function courtLayouts(sport,hu,hv) {
  const c=COURTS[sport],out=[];
  for (const along of ['u','v']) {
    const L=along==='u'?hu*2:hv*2,W=along==='u'?hv*2:hu*2;
    for (let rows=1;rows<=3;rows++) {
      if (rows*c.long+(rows+1)*.6>L) break;
      const max=Math.min(12,Math.floor((W+c.gap*.4-1)/(c.wide+c.gap*.55)));
      for (let count=Math.max(1,max-2);count<=Math.max(1,max);count++) {
        if (count*c.wide>W-.6) continue;
        const wantL=rows*c.long+(rows-1)*c.end*1.4+2*c.end,wantW=count*c.wide+(count-1)*c.gap+2*c.side;
        const fit=Math.abs(Math.log(L/wantL))*1.2+Math.abs(Math.log(W/wantW));
        out.push({sport,along,rows,count,fit});
      }
    }
  }
  if (!out.length) out.push({sport,along:'u',rows:1,count:1,fit:9,scale:Math.min((hu*2-.8)/c.long,(hv*2-.8)/c.wide)});
  return out.sort((a,b)=>a.fit-b.fit);
}

/** Court frames (u = long side) of a layout within a pad frame. */
export function courtFrames(pad,layout) {
  const c=COURTS[layout.sport],scale=Math.min(1,layout.scale ?? 1),hl=c.long/2*scale,hw=c.wide/2*scale,out=[];
  const f=layout.along==='u'?pad:pad.turn(1);
  const W=f.hv*2,L=f.hu*2,n=layout.count;
  // Evenly spread: the same gap between neighbours as at the sides, never more than generous run-off.
  const gap=Math.min(c.gap*1.7,(W-n*c.wide*scale)/(n+1)),pitch=c.wide*scale+gap,rowGap=L/layout.rows;
  for (let r=0;r<layout.rows;r++) for (let k=0;k<n;k++) out.push(f.shift((r-(layout.rows-1)/2)*rowGap,(k-(n-1)/2)*pitch,hl,hw));
  return out;
}

const line=(points,width=.05,color='white',wear=0)=>({points,width,color,wear});
const box=(f,u0,v0,u1,v1,w,color)=>[...f.rect(u0,v0,u1,v1),f.at(u0,v0)].map((p,i,a)=>i?line([a[i-1],p],w,color):null).filter(Boolean);
const seg=(f,u0,v0,u1,v1,w=.05,color='white')=>line([f.at(u0,v0),f.at(u1,v1)],w,color);
const sweep=(f,u,v,r,a,b,w=.05,color='white')=>{
  const base=Math.atan2(f.uz,f.ux),[x,z]=f.at(u,v);
  return line(arc(x,z,r,a+base,b+base,.5),w,color);
};

export const PAINTERS={
  tennis(f) {
    const L=11.885,S=4.115,D=5.485,T=6.4;
    return [...box(f,-L,-D,L,D,.07),seg(f,-L,-S,L,-S),seg(f,-L,S,L,S),seg(f,-T,-S,-T,S),seg(f,T,-S,T,S),seg(f,-T,0,T,0),seg(f,-L,0,-L+.3,0,.06),seg(f,L-.3,0,L,0,.06)];
  },
  pickleball(f,color='white') {
    const L=6.705,W=3.05,K=2.134;
    return [...box(f,-L,-W,L,W,.05,color),seg(f,-K,-W,-K,W,.05,color),seg(f,K,-W,K,W,.05,color),seg(f,-L,0,-K,0,.05,color),seg(f,K,0,L,0,.05,color)];
  },
  basketball(f) {
    const L=f.hu,W=f.hv,k=Math.min(1,W/7.62),key=1.83*k,ft=5.8*k,three=6.02*Math.min(1,(W-.5)/6.5),ends=f.half?[1]:[-1,1],out=[...box(f,-L,-W,L,W,.05)];
    if (!f.half) out.push(seg(f,0,-W,0,W),sweep(f,0,0,1.83*k,0,Math.PI*2));
    for (const s of ends) {
      const rim=s*(L-1.6),turn=s>0?Math.PI:0,base=s*L;
      out.push(seg(f,base,-key,s*(L-ft),-key),seg(f,base,key,s*(L-ft),key),seg(f,s*(L-ft),-key,s*(L-ft),key));
      out.push(sweep(f,s*(L-ft),0,1.83*k,turn-Math.PI/2,turn+Math.PI/2));
      out.push(sweep(f,rim,0,three,turn-Math.PI/2,turn+Math.PI/2),seg(f,base,-three,rim,-three),seg(f,base,three,rim,three));
    }
    return out;
  },
  futsal(f) {
    const L=f.hu,W=f.hv,r=Math.min(6,W-1.6,L*.55),circle=Math.min(3,L*.3,W*.6);
    const out=[...box(f,-L,-W,L,W,.08),seg(f,0,-W,0,W,.08),sweep(f,0,0,circle,0,Math.PI*2,.08)];
    for (const s of [-1,1]) {
      // The arcs are centred on the posts, joined by a straight segment.
      const base=s*L,front=s*(L-r),angle=s>0?Math.PI:0;
      out.push(seg(f,front,-1.5,front,1.5,.08));
      for (const t of [-1,1]) {
        const end=angle-t*s*Math.PI/2;
        out.push(sweep(f,base,t*1.5,r,Math.min(angle,end),Math.max(angle,end),.08));
      }
      if (L>11) out.push(seg(f,s*(L-10),-.12,s*(L-10),.12,.18));
    }
    return out;
  },
  volleyball(f) {const {hu:L,hv:W}=f;return [...box(f,-L,-W,L,W),seg(f,0,-W,0,W),seg(f,-3,-W,-3,W),seg(f,3,-W,3,W)];},
  beachvolleyball(f) {return box(f,-f.hu,-f.hv,f.hu,f.hv,.06,'blue');},
  badminton(f) {const {hu:L,hv:W}=f;return [...box(f,-L,-W,L,W),seg(f,-L,0,-1.98,0),seg(f,1.98,0,L,0),seg(f,-1.98,-W,-1.98,W),seg(f,1.98,-W,1.98,W)];},
};

/** Net across a court at its centre line: posts, mesh, band. */
function net(pieces,f,half,height,{tall=false,tennis=false,drop=0,bottom=.05,scheme=9}={}) {
  const yaw=yawX(-f.uz,f.ux);
  for (const s of [-1,1]) {
    const [x,z]=f.at(0,s*half);
    pieces.push({kind:tall?'sport.netPostTall':'sport.netPost',x,z,yaw,sy:tall?1:height/1.07,variant:scheme,r:.12,h:height});
  }
  const [x,z]=f.at(0,0),sx=half*2;
  if (tennis) {
    pieces.push({kind:'sport.net',x,z,yaw,sx,variant:1},{kind:'sport.netBand',x,z,yaw,sx});
  } else {
    pieces.push({kind:'sport.flatNet',x,z,yaw,dy:bottom,sx,sy:height-drop*.5-bottom,variant:1});
    pieces.push({kind:'sport.flatBand',x,z,yaw,dy:height-drop*.5,sx});
  }
  if (!tall) pieces.push({kind:'sport.centreStrap',x,z,yaw,sy:(tennis?.914:height-drop*.5)/.9});
}

/** Equipment of one court. */
export function equip(pieces,sport,f,{scheme=8}={}) {
  if (sport==='tennis') net(pieces,f,6.4,1.07,{tennis:true,scheme});
  else if (sport==='pickleball') net(pieces,f,3.35,.91,{drop:.05,scheme});
  else if (sport==='volleyball' || sport==='beachvolleyball') net(pieces,f,f.hv+.6,2.4,{tall:true,drop:0,bottom:1.4,scheme:sport==='beachvolleyball'?10:scheme});
  else if (sport==='badminton') net(pieces,f,f.hv,1.5,{drop:0,bottom:.75,scheme});
  else if (sport==='basketball') for (const s of f.half?[1]:[-1,1]) {
    const [x,z]=f.at(s*(f.hu-1.22),0);
    pieces.push({kind:'sport.hoop',x,z,yaw:yawZ(-s*f.ux,-s*f.uz),variant:scheme});
  }
  else if (sport==='futsal') for (const s of [-1,1]) {
    const [x,z]=f.at(s*f.hu,0),yaw=yawZ(-s*f.ux,-s*f.uz),size={x,z,yaw,sx:3/7.32,sy:2/2.44,sz:.55};
    pieces.push({kind:'sport.soccerGoal',...size,box:[1.5,.1],h:2,hu:1.5,frame:true,open:true},
      {kind:'sport.soccerNet',...size,variant:2,follows:true});
  }
}

/**
 * pad: {id, sport, frame (hu,hv half sizes), courts:[{frame,sport,half}], inner, outer (tones|null), fenced, surface, overlay,
 *       blocked:[shapes], open:[{x,z}] other pads' boxes whose edge needs no second fence}
 */
export function planCourt(pad) {
  const {frame,courts,sport}=pad,spec=COURTS[sport],pieces=[],paint=[],regions=[],fences=[];
  const outline={outer:pad.outline ?? boxCorners(frame),holes:[]};
  const sand=sport==='beachvolleyball' || pad.surface==='sand';
  const clay=/clay/.test(pad.surface ?? '');
  const outer=sand?'beach-court':clay?(pad.outer?.cls==='green'?'clay-green':'clay-red'):pad.outer?courtFinish(pad.outer.cls,pad.outer.l,undefined,pad.outer.rgb):pad.surface==='asphalt' || pad.surface==='concrete'?pad.surface:'acrylic-green';
  let inner=sand || clay?outer:pad.inner?courtFinish(pad.inner.cls,pad.inner.l,outer,pad.inner.rgb):outer;
  if (pad.plain) inner=outer;
  const pads=pad.blocked?.length?cut(outline,...pad.blocked):[outline];
  if (inner!==outer) {
    for (const p of pads) for (const q of cut(p,...courts.map(c=>({outer:c.frame.rect(-c.frame.hu,-c.frame.hv,c.frame.hu,c.frame.hv)})))) regions.push({kind:'court',...q,finish:outer});
    for (const c of courts) regions.push({kind:'court',outer:c.frame.rect(-c.frame.hu,-c.frame.hv,c.frame.hu,c.frame.hv),holes:[],finish:inner});
  } else for (const p of pads) regions.push({kind:'court',...p,finish:outer});
  // Keys and three-point areas in their own paint, where the picture shows them so.
  if (pad.keys && sport==='basketball') {
    const keyFinish=courtFinish(pad.keys.cls,pad.keys.l,inner,pad.keys.rgb);
    if (keyFinish!==inner) for (const c of courts) for (const s of c.half?[1]:[-1,1]) {
      const f=c.frame,k=Math.min(1,f.hv/7.62),three=6.02*Math.min(1,(f.hv-.5)/6.5),rim=s*(f.hu-1.6),base=Math.atan2(f.uz,f.ux)+(s>0?Math.PI:0);
      const [cx,cz]=f.at(rim,0),a=Math.asin(Math.min(1,(three-.05)/three));
      const outer=[f.at(s*f.hu,-three),...arc(cx,cz,three,base-Math.PI/2,base+Math.PI/2,.5),f.at(s*f.hu,three)];
      void k;void a;
      const zone={outer,holes:[]},under=regions.filter(g=>meet(g,zone).length);
      for (const g of under) {const i=regions.indexOf(g);regions.splice(i,1,...cut(g,zone).map(q=>({...g,...q})));}
      for (const q of meet(zone,{outer:f.rect(-f.hu,-f.hv,f.hu,f.hv),holes:[]})) regions.push({kind:'court',...q,finish:keyFinish});
    }
  }
  const scheme=pad.scheme ?? 8;
  for (const c of courts) {
    paint.push(...(PAINTERS[c.sport] ?? PAINTERS.tennis)(Object.assign(c.frame,{half:c.half})));
    equip(pieces,c.sport,c.frame,{scheme:c.sport==='basketball'?11:scheme});
    if (pad.overlay==='pickleball' && c.sport==='tennis') for (const u of [-6.4,6.4]) paint.push(...PAINTERS.pickleball(c.frame.shift(u,0),'lime'));
  }
  if (!sand && (sport==='basketball' || sport==='tennis')) {
    const wear=pad.plain || /asphalt|concrete/.test(pad.surface ?? '')?.34:.16;
    for (const stroke of paint) if (!stroke.wear) stroke.wear=-wear;
  }
  if (pad.fenced && spec.fence) {
    const f=frame,inset=.35,ring=f.rect(-f.hu+inset,-f.hv+inset,f.hu-inset,f.hv-inset);
    // Gate in the middle of the side nearest a path, else the first long side.
    const gates=[(pad.gateSide ?? 0)];
    for (let k=0;k<4;k++) fences.push(runFence({points:[ring[k],ring[(k+1)%4]],style:'chain',height:spec.fence,colour:pad.fenceColour ?? 'black',
      gate:gates.includes(k)?{at:.5,width:1.3}:null,skip:pad.skip}));
  }
  if (pad.lit) for (const s of [-1,1]) for (const u of frame.hu>13?[-.6,.6]:[0]) {
    const [x,z]=frame.at(u*frame.hu,s*(frame.hv+.6));
    pieces.push({kind:'sport.courtLight',x,z,yaw:yawZ(frame.uz*s,-frame.ux*s),box:[.15,.15],h:7,loose:true});
  }
  return {kind:'court',id:pad.id,sport,regions,paint,pieces,fences:fences.filter(Boolean),level:true};
}
