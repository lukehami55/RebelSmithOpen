// Where the glass of a wall drawn by the facade material is (shaders/facade.js paints its windows, there is no geometry of
// them): the same sums in metres, for what has to know a single pane. Pure. A test holds the numbers to the shader's.

/** The glass of one bay: {r:[left,right,sill,head] in metres from the bay's corner, panes across, reveal, room: bays wide, home} or null for a wall without glass. */
export function glassOf(style,bay,floorH) {
  const wide=(a,b)=>Math.max(a,Math.floor(b+.5)),mid=(half,lo,hi,panes,reveal=.14)=>({r:[bay*.5-half,bay*.5+half,lo,hi],panes,reveal,room:1,home:true});
  let o=null;
  if (style===0) o=bay>3.4?mid(.95,.82,2.3,2):mid(.62,.82,2.3,1);
  else if (style===1) o={r:[bay*.14,bay*.86,.86,Math.min(2.65,floorH-.5)],panes:wide(1,bay*.72/1.2),reveal:.18,room:1};
  else if (style===2) o={r:[0,bay,.92,Math.min(2.75,floorH-.55)],panes:wide(1,bay/1.5),reveal:.1,room:2};
  else if (style===3) o={r:[0,bay,1,floorH],panes:1,reveal:0,room:2};
  else if (style===4) o={r:[.2,bay-.2,.85,floorH-.35],panes:wide(1,(bay-.4)/1.4),reveal:.28,room:2};
  else if (style===5) o={r:[bay*.09,bay*.91,.75,floorH-.45],panes:wide(2,bay/1.1),reveal:.2,room:1};
  else if (style===7) o=mid(.85,.62,2.2,2);
  else if (style===8) o=mid(.95,.03,2.25,2);
  // Above the coloured panel: only that part is glass.
  else if (style===11) o={r:[bay*.06,bay*.94,1.02,Math.min(2.95,floorH-.45)],panes:wide(1,bay*.88/1.3),reveal:.12,room:1};
  if (!o) return null;
  o.r[3]=Math.min(o.r[3],floorH-.12);
  return o.r[3]-o.r[2]>.3?o:null;
}
/**
 * Panes of one drawn triangle near a point. pos: its corners [[x,y,z]*3], uv: [[bay,metres up]*3], extra: [floor height, height, bay, style*256+seed].
 * -> [{x,y,z middle, n outward, w,h, room:[left,right,floor,ceiling] from the middle, reveal, seed, d: metres to the point}]
 */
export function panesNear(pos,uv,[floorH,height,bay,code],x,y,z,reach) {
  const style=Math.floor(Math.round(code)/256)%16,g=glassOf(style,bay,floorH),out=[];
  if (!g) return out;
  const [a,b,c]=pos,[p,q,r]=uv.map(([u,v])=>[u*bay,v]),e1=[0,1,2].map(i=>b[i]-a[i]),e2=[0,1,2].map(i=>c[i]-a[i]),s1=q[0]-p[0],t1=q[1]-p[1],s2=r[0]-p[0],t2=r[1]-p[1],det=s1*t2-s2*t1;
  if (Math.abs(det)<1e-5) return out;
  const S=[0,1,2].map(i=>(e1[i]*t2-e2[i]*t1)/det),T=[0,1,2].map(i=>(e2[i]*s1-e1[i]*s2)/det),N=[S[1]*T[2]-S[2]*T[1],S[2]*T[0]-S[0]*T[2],S[0]*T[1]-S[1]*T[0]],nl=Math.hypot(...N);
  if (nl<.5 || Math.abs(N[1])>.3*nl) return out;
  const n=N.map(v=>v/nl),d=[x-a[0],y-a[1],z-a[2]],off=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];
  if (Math.abs(off)>reach) return out;
  const s=p[0]+d[0]*S[0]+d[1]*S[1]+d[2]*S[2],t=p[1]+d[0]*T[0]+d[1]*T[1]+d[2]*T[2],R=Math.sqrt(reach*reach-off*off);
  const lo=[Math.min(p[0],q[0],r[0]),Math.min(p[1],q[1],r[1])],hi=[Math.max(p[0],q[0],r[0]),Math.max(p[1],q[1],r[1])],rows=Math.floor(height/floorH+.02);
  const within=(u,v)=>{const l1=((u-p[0])*t2-(v-p[1])*s2)/det,l2=((v-p[1])*s1-(u-p[0])*t1)/det;return l1>=0 && l2>0 && l1+l2<1;};
  const w=(g.r[1]-g.r[0])/g.panes,h=g.r[3]-g.r[2];
  for (let row=Math.max(0,Math.floor(Math.max(lo[1],t-R)/floorH));row<rows && row*floorH<Math.min(hi[1],t+R);row++) for (let col=Math.floor(Math.max(lo[0],s-R)/bay);col*bay<Math.min(hi[0],s+R);col++) for (let k=0;k<g.panes;k++) {
    const u=col*bay+g.r[0]+(k+.5)*w,v=row*floorH+(g.r[2]+g.r[3])/2;
    if (!within(u,v)) continue;
    const at=[0,1,2].map(i=>a[i]+(u-p[0])*S[i]+(v-p[1])*T[i]),far=Math.hypot(at[0]-x,at[1]-y,at[2]-z);
    if (far>reach) continue;
    const first=g.room>1?Math.floor(col/2)*2*bay:col*bay;
    out.push({x:at[0],y:at[1],z:at[2],n,w,h,room:[first-u,first+g.room*bay-u,row*floorH-v,(row+1)*floorH-.35-v],reveal:g.reveal,home:Boolean(g.home),seed:((col*73+row*151+k*37)%997+997)%997/997,d:far});
  }
  return out;
}
