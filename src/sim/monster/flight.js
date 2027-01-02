// The ways the eye flies, worked out before they are flown: round the building and out to where the monster will come from while the
// player chooses, down to the helicopter, and with it to the first stand. One unbroken line each, never through a roof, never a jerk. Pure.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
export const ease=k=>{const t=clamp(k,0,1);return t*t*t*(t*(t*6-15)+10);};
/** From 0 to 1 with an even pace between: gathers it over the first share a, loses it over the last. */
export const cruise=(k,a=.3)=>{const t=clamp(k,0,1),q=x=>a*(x**3-x**4/2),s=t<a?q(t/a):t>1-a?1-a-q((1-t)/a):a/2+t-a;return s/(1-a);};
export const turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/** Yaw and pitch from one place to another; yaw as the monster's: atan2(x,z), and more of it is to the left. */
export const bearing=(a,b)=>({yaw:Math.atan2(b.x-a.x,b.z-a.z),pitch:Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))});
/** Two ways to look, k of the way from one to the other, the short way round. */
export const between=(a,b,k)=>({yaw:a.yaw+turnTo(a.yaw,b.yaw)*k,pitch:lerp(a.pitch,b.pitch,k)});

/**
 * Heights that keep off what stands below: list of {x,z,y} at even times, need(x,z) the least height there. Every one is at least what is
 * needed at it, and they change as slowly as reach (in samples) allows. ring: the last is followed by the first.
 */
export function lift(list,need,{reach=4,ring=false}={}) {
  const n=list.length,at=i=>ring?(i%n+n)%n:clamp(i,0,n-1),least=list.map(p=>Math.max(p.y,need(p.x,p.z)));
  const high=least.map((_,i)=>{let m=-Infinity;for (let k=-reach;k<=reach;k++) m=Math.max(m,least[at(i+k)]);return m;});
  // The mean of the highest about each, and again of those, over half the reach each time: no lower than what each needs, for all of them have it in reach.
  const mean=(v,r)=>v.map((_,i)=>{let s=0,w=0;for (let k=-r;k<=r;k++) {const q=1+Math.cos(k/(r+1)*Math.PI);s+=v[at(i+k)]*q;w+=q;}return s/w;}),half=Math.floor(reach/2),y=mean(mean(high,reach-half),half);
  return list.map((p,i)=>({...p,y:y[i]}));
}
/** Smooth values between even samples: Catmull and Rom's curve through a list of numbers. */
function through(list,i,k,ring) {
  const n=list.length,at=j=>list[ring?(j%n+n)%n:clamp(j,0,n-1)],a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
  return b+.5*k*(c-a+k*(2*a-5*b+4*c-d+k*(3*(b-c)+d-a)));
}
/** A flight worked out as samples every `step` seconds: at(t) gives any moment of it. yaw runs on without a jump. */
export function film(samples,step,{ring=false}={}) {
  let last=samples[0].yaw;
  const yaw=samples.map(p=>last+=turnTo(last,p.yaw)),whole=ring?last+turnTo(last,samples[0].yaw)-yaw[0]:0,keys=Object.keys(samples[0]).filter(k=>k!=='yaw' && typeof samples[0][k]==='number'),lists=Object.fromEntries(keys.map(k=>[k,samples.map(p=>p[k])]));
  const n=samples.length,seconds=(ring?n:n-1)*step;
  return {seconds,at(t) {
    const u=ring?((t/step)%n+n)%n:clamp(t/step,0,n-1),i=Math.min(Math.floor(u),ring?n-1:n-2),k=u-i,out={};
    for (const key of keys) out[key]=through(lists[key],i,k,ring);
    const y=j=>ring?yaw[(j%n+n)%n]+whole*Math.floor(j/n):yaw[clamp(j,0,n-1)],a=y(i-1),b=y(i),c=y(i+1),d=y(i+2);
    out.yaw=b+.5*k*(c-a+k*(2*a-5*b+4*c-d+k*(3*(b-c)+d-a)));
    return out;
  }};
}
/** The heights and looks of a list evened out over a second or two, so that nothing starts or stops at once. */
function evened(list,keys,reach,ring) {
  const n=list.length,at=i=>ring?(i%n+n)%n:clamp(i,0,n-1);
  let last=list[0].yaw;
  const yaw=list.map(p=>last+=turnTo(last,p.yaw)),whole=ring?last+turnTo(last,yaw[0])-yaw[0]:0;
  return list.map((p,i)=>{
    const out={...p};let w=0,y=0;const sum=Object.fromEntries(keys.map(k=>[k,0]));
    for (let k=-reach;k<=reach;k++) {const q=1+Math.cos(k/(reach+1)*Math.PI),j=i+k;w+=q;y+=q*(yaw[at(j)]+(ring?whole*Math.floor(j/n):0));for (const key of keys) sum[key]+=q*list[at(j)][key];}
    for (const key of keys) out[key]=sum[key]/w;
    out.yaw=y/w;
    return out;
  });
}

/** A closed line through places, at a pace of its own everywhere: list of {x,y,z,near,pace m/s}, taken off the roofs, one sample a step. */
function circuit(list,need,step) {
  const fine=[],n=list.length;
  for (let i=0;i<n;i++) for (let k=0;k<24;k++) {const o={};for (const key of ['x','y','z','near','pace']) o[key]=through(list.map(p=>p[key]),i,k/24,true);o.near=clamp(o.near,0,1);fine.push(o);}
  const gap=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),even=(points,every)=>{ // one sample every so many metres
    const run=[0];for (let i=1;i<=points.length;i++) run.push(run[i-1]+gap(points[i-1],points[i%points.length]));
    const count=Math.round(run.at(-1)/every),out=[];let j=0;
    for (let i=0;i<count;i++) {const s=i/count*run.at(-1);while (run[j+1]<=s) j++;const k=(s-run[j])/(run[j+1]-run[j] || 1),a=points[j],b=points[(j+1)%points.length],o={};for (const key in a) o[key]=lerp(a[key],b[key],k);out.push(o);}
    return out;
  };
  let path=even(fine,6).map(p=>({...p,yaw:0}));
  path=evened(path,['x','z','near'],5,true);
  path=evened(even(path,4),['x','y','z','near','pace'],14,true);
  // Off the roofs last: evened out after, it cut the corners and came down between them.
  path=lift(path,need,{reach:38,ring:true});
  // As long over each stretch as its pace asks for, and then one sample a step.
  const time=[0];for (let i=1;i<=path.length;i++) time.push(time[i-1]+gap(path[i-1],path[i%path.length])/Math.max(6,path[i-1].pace));
  const total=time.at(-1),count=Math.round(total/step),out=[];let j=0;
  for (let i=0;i<count;i++) {const t=i/count*total;while (time[j+1]<=t) j++;const k=(t-time[j])/(time[j+1]-time[j]),o={};for (const key of ['x','y','z','near']) o[key]=through(path.map(p=>p[key]),j,k,true);o.near=clamp(o.near,0,1);o.yaw=0;out.push(o);}
  return {path:out,step:total/count};
}

/**
 * While the player chooses: once round the building they are to protect, away over the roofs to where the ground will open or the water
 * boils, about that, and back, for as long as it takes. building {x,z,r,base,height}, spot {x,y,z}, need(x,z): the least height there.
 * at(t) -> {x,y,z,yaw,pitch,near: 0 the building … 1 the spot}. The looks are at the thing itself: where in the picture it stands is the caller's.
 */
export function createTour({building:b,spot,need,step=.25}) {
  const out=Math.atan2(spot.x-b.x,spot.z-b.z),far=Math.hypot(spot.x-b.x,spot.z-b.z),R=clamp(b.r*1.25+b.height*.95,62,470),low=b.base+Math.max(20,b.height*.62+12),Q=92,list=[];
  const middle={x:b.x,y:b.base+b.height*.46,z:b.z},there={x:spot.x,y:spot.y+5,z:spot.z},put=(x,y,z,near,pace)=>list.push({x,y,z,near,pace}),slow=clamp(R*.23,14,62),fast=50;
  // The turn round the building begins and ends on the side the monster comes from, so that it leaves without crossing over it.
  const ROUND=9;
  for (let k=0;k<ROUND;k++) {const a=out+.75+k/ROUND*(Math.PI*2-.55);put(b.x+Math.sin(a)*R,low+Math.sin(k/ROUND*Math.PI*2)*b.height*.08,b.z+Math.cos(a)*R,0,slow);}
  const s=Math.sin(out),c=Math.cos(out),along=(d,side,y,near)=>put(b.x+s*d-c*side,y,b.z+c*d+s*side,near,fast),legs=Math.max(2,Math.round((far-R-Q)/170));
  // Out on one side of its road, back on the other.
  for (let k=1;k<=legs;k++) {const u=k/(legs+1);along(lerp(R,far-Q,u),lerp(R*.35,Q*.55,u)+22,lerp(low,spot.y+52,u)+18*Math.sin(u*Math.PI),ease((u-.12)/.7));}
  for (const [a,h] of [[2.5,44],[1.6,34],[.7,30],[-.2,33],[-1.1,40],[-2,50]]) put(spot.x+Math.sin(out+a)*Q,spot.y+h,spot.z+Math.cos(out+a)*Q,1,20);
  for (let k=legs;k>=1;k--) {const u=k/(legs+1);along(lerp(R,far-Q,u),-lerp(R*.35,Q*.55,u)-22,lerp(low,spot.y+52,u)+22*Math.sin(u*Math.PI),ease((u-.18)/.7));}
  const {path,step:each}=circuit(list,need,step),looks=path.map(p=>({...p,...between(bearing(p,middle),bearing(p,there),p.near)}));
  return film(evened(looks,['pitch'],7,true),each,{ring:true});
}

/** Seconds for so many metres at no more than so fast and no harder a pull: an even gathering and losing of speed over .3 of it each. */
const takes=(metres,most,hard)=>Math.max(1.43*Math.abs(metres)/most,Math.sqrt(7.15*Math.abs(metres)/hard));
/**
 * Over the roofs from one height to another along line(k) -> [x,z], k 0…1, metres long: up, across and down, each begun as early as what
 * stands there lets it. clear(x,z): the least height there; close(x,z): the same within `near` metres of either end, where none is asked for
 * in the first and last third of that but the end's own height (no roof's edge is cut on the way up to a place over it); seconds: at the least; most, hard: no faster and no harder than this.
 * Returns {list,whole,top}: samples a step apart, u from 0 to 1; how long it takes; how high it goes.
 */
export function over({line,metres,y0,y1,clear,close=null,seconds,most,hard,step,above=0,near=5}) {
  const N=clamp(Math.round(metres/4),40,220),[x0,z0]=line(0),[x1,z1]=line(1),least=(x,z)=>{const a=Math.hypot(x-x0,z-z0),b=Math.hypot(x-x1,z-z1),d=Math.min(a,b);return d>=near?clear(x,z):!close?-Infinity:d>near*.45?close(x,z):Math.min(close(x,z),a<b?y0:y1);};
  // Asked once along the way, and then only looked up: a flight is tried in many ways.
  const floor=Array.from({length:N+1},(_,i)=>least(...line(i/N))),under=k=>{const u=clamp(k,0,1)*N,i=Math.floor(u);return Math.max(floor[i],floor[Math.min(N,i+1)]);};
  let top=Math.max(y0,y1)+above;for (const y of floor) top=Math.max(top,y);
  const up=Math.max(.1,takes(top-y0,most,hard)),along=Math.max(.1,takes(metres,most,hard)),down=Math.max(.1,takes(top-y1,most,hard));
  const high=(t,fall)=>y0+(top-y0)*cruise(t/up)-(top-y1)*cruise((t-fall)/down),place=(t,go,fall)=>{const k=cruise((t-go)/along),[x,z]=line(k);return {x,z,k,y:high(t,fall)};};
  const free=(go,fall,from,to)=>{for (let i=0;i<=N;i++) {const t=lerp(from,to,i/N);if (high(t,fall)<under(cruise((t-go)/along))) return false;}return true;},steps=Array.from({length:13},(_,i)=>i/12);
  // Straight up first and straight down last only as long as they must be.
  const go=up*(steps.find(k=>free(up*k,Infinity,0,up*k+along)) ?? 1),end=go+along,first=Math.max(0,end-down),fall=lerp(first,end,steps.find(k=>free(go,lerp(first,end,k),0,Math.max(end,lerp(first,end,k)+down))) ?? 1);
  const whole=Math.max(up,end,fall+down),slower=Math.max(1,seconds/whole),n=Math.max(2,Math.round(whole*slower/step));
  return {list:Array.from({length:n+1},(_,i)=>({...place(i/n*whole,go,fall),u:i/n})),whole:whole*slower,top};
}
/**
 * From wherever the eye is down to where it stands before the helicopter: over the roofs first, then down into the open. from {x,y,z,yaw,pitch},
 * to {x,y,z} the eyes of someone standing there, face {x,y,z} what they look at.
 */
export function createDescent({from,to,face,need,step=.1}) {
  const flat=Math.hypot(to.x-from.x,to.z-from.z),{list}=over({line:k=>[lerp(from.x,to.x,k),lerp(from.z,to.z,k)],metres:flat,y0:from.y,y1:to.y,clear:need,seconds:4,most:74,hard:38,step});
  const looks=evened(list.map(p=>({...p,...between(from,Math.hypot(face.x-p.x,face.z-p.z)<.5?from:bearing(p,face),ease(p.u/.7))})),['pitch'],4,false);
  looks[0]={...looks[0],yaw:from.yaw,pitch:from.pitch};Object.assign(looks.at(-1),bearing(to,face));
  // The turn is a head's: no faster at any moment than it can be followed.
  return film(paced(looks,1.15,step),step);
}

/** The looks of a list turned no faster than rate a second, begun early enough to be there at its end. */
function paced(list,rate,step) {
  const out=list.map(p=>({...p})),most=rate*step;
  for (let i=out.length-2;i>=0;i--) {const d=turnTo(out[i+1].yaw,out[i].yaw);if (Math.abs(d)>most) out[i].yaw=out[i+1].yaw+Math.sign(d)*most;}
  // And from the look it has now, for the start is not to be chosen.
  out[0].yaw=list[0].yaw;
  for (let i=1;i<out.length;i++) {const d=turnTo(out[i-1].yaw,out[i].yaw);if (Math.abs(d)>most) out[i].yaw=out[i-1].yaw+Math.sign(d)*most;}
  return out;
}

/** Where a place in the helicopter is in the world: its own left, up and ahead. */
export const aboard=(h,[l,u,f])=>({x:h.x+Math.cos(h.yaw)*l+Math.sin(h.yaw)*f,y:h.y+u,z:h.z-Math.sin(h.yaw)*l+Math.cos(h.yaw)*f});
/** How far round from its own way ahead someone looks who sits in it and sees out of its left door. */
export const SITS=1.16;
/** Out of its open left door: no further ahead or behind than this, so that the door's edge stays in the picture and the cabin does not fill it. */
const AHEAD=1,OUT=1.75;
/**
 * From the pad to the first stand. pad {x,y,z,yaw}; stand {x,y,z}: where the player's eye ends; spot {x,y,z}: what it is to see there;
 * seat, lean: the eye in the cabin and leaning out of it at the end, [left,up,ahead]. Returns a film of the helicopter with the look out of
 * it: {x,y,z,yaw,bank,nose, look, pitch, out 0…1}.
 */
export function createFlight({pad,stand,spot,seat,lean,need,protect=null,step=.1}) {
  // It arrives with its open left side to the spot.
  const goal={yaw:Math.atan2(spot.x-stand.x,spot.z-stand.z)-Math.PI/2},o=aboard({x:0,y:0,z:0,yaw:goal.yaw},lean);
  Object.assign(goal,{x:stand.x-o.x,y:stand.y-o.y,z:stand.z-o.z});
  const d=Math.hypot(goal.x-pad.x,goal.z-pad.z),pull=clamp(d*.75,30,420),dir=Math.atan2(goal.x-pad.x,goal.z-pad.z),off=pad.yaw+clamp(turnTo(pad.yaw,dir),-1.2,1.2),bend=clamp(d*.55,20,260);
  // Its way over the ground is a bow that leaves the way the pad faces and comes in along its own side; it is flown at an even pace.
  const bow=k=>{const h00=(1+2*k)*(1-k)**2,h10=k*(1-k)**2,h01=k*k*(3-2*k),h11=k*k*(k-1);return [h00*pad.x+h10*Math.sin(off)*pull+h01*goal.x+h11*Math.sin(goal.yaw)*bend,h00*pad.z+h10*Math.cos(off)*pull+h01*goal.z+h11*Math.cos(goal.yaw)*bend];};
  const run=[0];for (let i=1;i<=80;i++) {const [a,b]=bow((i-1)/80),[x,z]=bow(i/80);run.push(run[i-1]+Math.hypot(x-a,z-b));}
  const line=k=>{const s=clamp(k,0,1)*run[80];let i=1;while (i<80 && run[i]<s) i++;return bow((i-1+(s-run[i-1])/(run[i]-run[i-1] || 1))/80);};
  const {list:safe}=over({line,y0:pad.y,y1:goal.y,metres:run[80],clear:need,seconds:9,most:62,hard:20,step,above:Math.min(20,d*.05),near:6}),n=safe.length-1;
  let heading=pad.yaw;
  // From its own roof there is no looking back at it.
  if (protect && Math.hypot(protect.x-pad.x,protect.z-pad.z)<25) protect=null;
  const list=safe.map((p,i)=>{
    const u=i/n,a=safe[Math.max(0,i-1)],b=safe[Math.min(n,i+1)],vx=(b.x-a.x)/(2*step),vz=(b.z-a.z)/(2*step),v=Math.hypot(vx,vz);
    // It turns its nose along its way as it gathers speed, and its side to the spot as it loses it.
    const way=v>2?Math.atan2(vx,vz):heading,want=u>.6?way+turnTo(way,goal.yaw)*ease((u-.6)/.34):way;
    heading+=turnTo(heading,want)*(1-Math.exp(-step*(.25+Math.min(1.5,v*.06))));
    return {x:p.x,y:p.y,z:p.z,yaw:heading+turnTo(heading,goal.yaw)*ease((u-.66)/.33),v,bank:0,nose:0,look:0,pitch:0,out:ease((u-.72)/.26)};
  });
  const steady=evened(list,['v'],8,false).map((p,i)=>({...p,yaw:i>n-3?goal.yaw:p.yaw}));
  steady.forEach((p,i)=>{
    const a=steady[Math.max(0,i-4)],b=steady[Math.min(n,i+4)],rate=turnTo(a.yaw,b.yaw)/(8*step);
    p.bank=clamp(rate*p.v*.045,-.16,.16);p.nose=clamp((b.v-a.v)/(8*step)*.012,-.09,.09);
    // First the building it leaves behind, then ahead, then the spot; always through the door.
    const eye=aboard(p,seat.map((s,k)=>lerp(s,lean[k],p.out))),u=i/n,ahead={yaw:p.yaw+SITS,pitch:-.12},first=protect && u<.5?between(bearing(eye,protect),ahead,ease((u-.16)/.3)):ahead,at=between(first,bearing(eye,spot),ease((u-.46)/.34));
    p.look=p.yaw+clamp(turnTo(p.yaw,at.yaw),lerp(AHEAD,.9,p.out),OUT);p.pitch=clamp(at.pitch,-.55,.35);
  });
  // The look is a head's: it turns slowly.
  const turned=evened(steady.map(p=>({...p,heading:p.yaw,yaw:p.look})),['pitch','bank','nose'],9,false),end=bearing(stand,spot);
  return film(turned.map((p,i)=>{const k=ease((i/n-.9)/.1),q=between({yaw:p.yaw,pitch:p.pitch},end,k),h=steady[i].yaw,g=ease(i*step/2);return {x:p.x,y:p.y,z:p.z,yaw:h,off:turnTo(h,q.yaw),bank:p.bank*(1-k)*g,nose:p.nose*(1-k)*g,pitch:q.pitch,out:p.out,v:p.v};}),step);
}
