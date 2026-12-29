// Sample synthesis for the game's sounds. Pure: returns Float32Arrays.
const TAU=Math.PI*2;
export function noiseSource(seed=1) {let s=seed|0 || 1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/2147483648-1;};}

function finish(d,peak=.8,fade=240) {
  let m=0,mean=0;
  for (const v of d) mean+=v;
  mean/=d.length;
  for (let i=0;i<d.length;i++) {d[i]-=mean;m=Math.max(m,Math.abs(d[i]));}
  const k=peak/Math.max(m,1e-6);
  for (let i=0;i<d.length;i++) d[i]*=k*Math.min(1,i/24)*Math.min(1,(d.length-1-i)/fade);
  return d;
}

/** Seamless pink noise loop. */
export function pink(rate,seconds,seed=3) {
  const n=Math.round(rate*seconds),x=Math.round(rate*.25),r=noiseSource(seed),raw=new Float32Array(n+x);
  let a=0,b=0,c=0;
  for (let i=0;i<n+x;i++) {const w=r();a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;raw[i]=(a+b+c+w*.1848)*.16;}
  const out=raw.slice(0,n);
  for (let i=0;i<x;i++) {const t=i/x;out[i]=raw[i]*Math.sqrt(t)+raw[n+i]*Math.sqrt(1-t);}
  return out;
}

/** Firings a second each engine recording is made at. Between them the two nearest are blended, so the pipes keep their own pitch as the revs climb. */
export const FIRES=[58,122,240,430];
// What pipes, box and block ring at: [Hz, sharpness, share on a closed throttle, share under load].
const PIPES=[[92,2.6,1,1],[178,3.2,.62,.95],[335,3.4,.26,.85],[640,3.2,.09,1.05],[1180,2.8,.03,.55],[2150,2.2,.008,.2]];
/**
 * An eight running steadily at `fire` firings a second. load 0: throttle shut, soft pulses through long pipes; 1: open, hard
 * pulses with a rasp; pops: fuel that lights in the pipes when the throttle is let go.
 */
export function engineLoop(rate,load,fire=80,{seconds=2,pops=0}={}) {
  const cycles=Math.max(6,Math.round(seconds*fire/8)),n=Math.round(cycles*8/fire*rate),d=new Float32Array(n),r=noiseSource(91-54*load+pops*13+fire);
  // Firing strengths repeat each engine cycle; the odd ones give the burble. At idle no two are alike.
  const bank=[1,.66,.96,.55,1.08,.76,.7,.98],late=[0,.09,-.05,.1,.02,-.08,.06,-.03],loose=.05+.22*Math.max(0,1-fire/150),strength=Array.from({length:cycles*8},(_,k)=>bank[k%8]*(1+r()*loose));
  const bang=Array.from({length:cycles*8},()=>pops && (r()*.5+.5)<pops?1.5+1.5*Math.abs(r()):0);
  const x=new Float32Array(n),fall=(1/(.0032-.0016*load))/rate,open=(1/.0085)/rate;
  let u=0,k=0,age=0,hiss=0;
  for (let i=0;i<n;i++) {
    u=i/rate*fire;
    let at=Math.floor(u);
    const from=u-at;
    if (from<late[at%8]) at--; else if (from>=1+late[(at+1)%8]) at++; // pipes of unequal length
    if (at>k) {k=at;age=0;}
    const j=k%(cycles*8),push=strength[j]*(Math.exp(-age*fall)-.55*Math.exp(-age*open)*Math.min(1,age*open));
    hiss+=(r()-hiss)*(.25+.4*load);
    x[i]=push*(1+hiss*(.25+.6*load))+hiss*(.012+.05*load)+(bang[j]?bang[j]*r()*Math.exp(-age*220/rate):0);
    age++;
  }
  let mean=0;
  for (const v of x) mean+=v;
  mean/=n;
  // Twice round, so that the end rings into the beginning.
  for (const [hz,q,shut,wide] of PIPES) {
    const w=TAU*hz/rate,a=Math.sin(w)/(2*q),b0=a/(1+a),a1=-2*Math.cos(w)/(1+a),a2=(1-a)/(1+a),g=shut+(wide-shut)*load+pops*.5;
    let x1=0,x2=0,y1=0,y2=0;
    for (let pass=0;pass<2;pass++) for (let i=0;i<n;i++) {
      const v=x[i]-mean,y=b0*(v-x2)-a1*y1-a2*y2;
      x2=x1;x1=v;y2=y1;y1=y;
      if (pass) d[i]+=y*g*q;
    }
  }
  let m=0;
  for (const v of d) m=Math.max(m,Math.abs(v));
  const drive=1.1+1.7*load;
  for (let i=0;i<n;i++) d[i]=.7*Math.tanh(d[i]/m*drive)/Math.tanh(drive);
  return d;
}
/** The whole set, by key: every firing rate shut and under load, and the overrun. */
export function* engineSet(rate) {
  for (const [i,fire] of FIRES.entries()) for (const load of [0,1]) yield [`engine${i}${load}`,engineLoop(rate,load,fire)];
  yield ['enginePops',engineLoop(rate,.35,FIRES[2],{pops:.16,seconds:3})];
}
/** Shares of the recordings for a firing rate: equal power, never more than two at once. */
export function engineBlend(fire,out=[]) {
  const last=FIRES.length-1;
  for (let i=0;i<=last;i++) {
    const up=i<last?Math.log(fire/FIRES[i])/Math.log(FIRES[i+1]/FIRES[i]):-1,down=i?Math.log(FIRES[i]/fire)/Math.log(FIRES[i]/FIRES[i-1]):-1;
    out[i]=Math.sqrt(Math.max(0,1-Math.max(0,up,down)));
  }
  return out;
}
/** Another car's engine as one hears it from the road; the locomotive idles on it too. */
export function motorLoop(rate,fire=80,seconds=3) {
  const cycles=Math.round(seconds*fire/8),n=Math.round(cycles*8/fire*rate),d=new Float32Array(n),r=noiseSource(91);
  // Firing strengths repeat each engine cycle; the odd ones give the burble.
  const bank=[1,.82,.95,.74,1.04,.88,.8,.97],jitter=Array.from({length:cycles*8},()=>1+r()*.07);
  let lp=0,lp2=0;
  for (let i=0;i<n;i++) {
    const t=i/rate*fire,k=Math.floor(t)%(cycles*8),u=t-Math.floor(t),amp=bank[k%8]*jitter[k];
    const pulse=Math.exp(-u*5.2)*Math.sin(u*TAU*1.15);
    const crackle=Math.exp(-u*11)*(1-Math.exp(-u*90))*(Math.sin(u*TAU*4.1)*.5+Math.sin(u*TAU*6.7+k)*.3+r()*.35);
    lp+=(r()-lp)*.18;
    const v=amp*(pulse+crackle*.62)+lp*.1;
    lp2+=(v-lp2)*.75;
    d[i]=Math.tanh(lp2*1.9);
  }
  let m=0,mean=0;
  for (const v of d) mean+=v;
  mean/=n;
  for (let i=0;i<n;i++) {d[i]-=mean;m=Math.max(m,Math.abs(d[i]));}
  for (let i=0;i<n;i++) d[i]*=.7/m;
  const seam=128;
  for (let i=0;i<seam;i++) {const t=i/seam;d[n-seam+i]=d[n-seam+i]*(1-t)+d[0]*t;}
  return d;
}
/** Four slightly detuned rotors with blade harmonics; loops every second. */
export function rotorLoop(rate) {
  const n=rate,d=new Float32Array(n),parts=[];
  for (const f of [168,171,173,177]) for (let h=1;h<9;h++) parts.push([f*h,[.5,.8,.62,.4,.3,.2,.14,.1][h-1],f*h*1.7]);
  for (let i=0;i<n;i++) {let v=0;for (const [f,a,p] of parts) v+=a*Math.sin(TAU*f*i/rate+p);d[i]=v;}
  let m=0;
  for (const v of d) m=Math.max(m,Math.abs(v));
  for (let i=0;i<n;i++) d[i]*=.7/m;
  return d;
}
/** Two-tone car horn, loops. */
export function hornLoop(rate) {
  const n=rate,d=new Float32Array(n);
  for (let i=0;i<n;i++) {const t=i/rate;let v=0;for (const f of [400,500]) for (let h=1;h<7;h++) v+=Math.sin(TAU*f*h*t)/h*(h%2?1:.6);d[i]=Math.tanh(v*.6)*.5;}
  return d;
}

/** What the graph of audio.js is built on. */
export const LOOPS={pink:rate=>pink(rate,7.3),rotor:rotorLoop,horn:hornLoop,on:rate=>motorLoop(rate)};

const E=Math.exp,S=(f,t)=>Math.sin(TAU*f*t);
// kind: [seconds, (t, noise, low, high, variantPitch) => sample, (t) => Hz above which it is dull by then]. Measured against recordings of real
// blasts: nearly all of one lies below 500 Hz, and what is bright is over in a few hundredths of a second.
const SHOTS={
  shot:[.5,(t,n,l,h,p)=>n*1.2*E(-t*85)+l*4.5*E(-t*24)+S(95*p,t)*.9*E(-t*30)+h*.5*E(-t*38)+l*1.1*E(-t*7)],
  dry:[.07,(t,n,l,h)=>h*E(-t*130)+S(2600,t)*.2*E(-t*90)],
  magOut:[.28,(t,n,l,h)=>{const c=(a,k,g)=>t>a?E(-(t-a)*k)*g:0;return h*(c(0,150,.5)+c(.05,34,.28))+S(1750,t)*c(0,60,.14)+l*c(.06,26,1.4)+S(310,t)*c(.06,40,.2);}],
  magIn:[.3,(t,n,l,h)=>{const c=(a,k,g)=>t>a?E(-(t-a)*k)*g:0;return h*(c(0,26,.14)+c(.075,120,.9)+c(.1,60,.4))+S(1450,t)*c(.075,42,.22)+S(420,t)*c(.075,48,.45)+l*c(.075,34,2.4);}],
  tap:[.14,(t,n,l,h)=>h*E(-t*110)*.45+l*E(-t*50)*2.2+S(380,t)*E(-t*60)*.3],
  bolt:[.4,(t,n,l,h)=>{const c=(a,k,g)=>t>a?E(-(t-a)*k)*g:0;return h*(c(0,130,.4)+c(.03,28,.25)+c(.085,75,1))+S(2250,t)*c(.085,26,.22)+S(980,t)*c(.085,34,.28)+S(3400,t)*c(0,70,.1)+l*c(.085,38,1.6);}],
  draw:[.36,(t,n,l,h)=>{const c=(a,k,g)=>t>a?E(-(t-a)*k)*g:0;return h*(.1*(1-E(-t*60))*E(-t*12)+c(.16,80,.4))+S(1250,t)*c(.16,50,.12)+l*c(.16,40,.9);}],
  holster:[.34,(t,n,l,h)=>h*.12*(1-E(-t*50))*E(-t*10)+l*(t>.14?E(-(t-.14)*36)*1.3:0)],
  door_open:[.42,(t,n,l,h)=>{const c=(a,k,g)=>t>a?E(-(t-a)*k)*g:0;return h*(c(0,110,.5)+c(.02,60,.3))+S(260,t)*c(0,38,.35)+l*(c(.02,20,1.4)+.4*(1-E(-t*20))*E(-t*9))+S(720,t)*c(.12,18,.04);}],
  glass:[1.1,(t,n,l,h,p)=>{let v=h*.9*E(-t*36);for (let k=0;k<9;k++) {const a=.02+k*.07+((k*37)%11)*.012;if (t>a) v+=S((2600+((k*731)%9)*460)*p,t)*E(-(t-a)*(14+k%4*6))*.16+h*E(-(t-a)*70)*.35;}return v;}],
  crumble:[5.5,(t,n,l,h)=>{const env=(1-E(-t*5))*E(-t*.72);return l*7*env*(.7+.3*Math.sin(t*9.7)*Math.sin(t*23.1))+h*.5*env*(Math.sin(t*51)*Math.sin(t*37.3)>.35?1:.25)+S(41+4*Math.sin(t*3),t)*.3*(1-E(-t*8))*E(-t*1.1)+n*.5*E(-t*9)*(t<.6?1:0);},t=>900+3200*E(-t*.9)],
  crackle:[1.4,(t,n,l,h)=>{const g=Math.sin(Math.PI*Math.min(1,t/1.4));let v=l*1.6*g*(.6+.4*Math.sin(t*13)*Math.sin(t*5.3));const q=Math.sin(t*91)*Math.sin(t*143.7)*Math.sin(t*37.1);return v+h*.7*g*(q>.55?1:0)+h*.07*g;}],
  thump:[.7,(t,n,l,h,p)=>S(54*p,t)*E(-t*9)+l*5*E(-t*11)+h*.16*E(-t*18)*(1-E(-t*30))],
  timber:[1.6,(t,n,l,h,p)=>{let v=0;for (let k=0;k<7;k++) {const a=.04+k*.13+((k*29)%7)*.02;if (t>a) v+=(h*.5+S((300+k*70)*p,t)*.3)*E(-(t-a)*46);}return v+S((92-18*t)*p,t)*.35*(1-E(-t*6))*E(-t*2.4)*Math.sign(Math.sin(t*61));}],
  zap:[.5,(t,n,l,h)=>h*.8*E(-t*7)*(Math.sin(t*377)*Math.sin(t*61)>0?1:.1)+S(118,t)*.3*E(-t*8)],
  rustle:[.5,(t,n,l,h)=>h*.4*(1-E(-t*18))*E(-t*7)*(.6+.4*Math.sin(t*83)*Math.sin(t*47))],
  splash:[1.3,(t,n,l,h)=>h*.55*(1-E(-t*60))*E(-t*4.2)+l*4*E(-t*9)+h*.25*(t>.18?E(-(t-.18)*5):0)*(Math.sin(t*71)>0?1:.5)],
  stroke:[.6,(t,n,l,h)=>h*.28*Math.sin(Math.PI*Math.min(1,t/.6))*(.6+.4*Math.sin(t*57))+l*1.4*Math.sin(Math.PI*Math.min(1,t/.6))],
  gasp:[.8,(t,n,l,h)=>h*.5*Math.sin(Math.PI*Math.min(1,t/.42))*(t<.42?1:0)+h*.16*Math.sin(Math.PI*Math.min(1,Math.max(0,t-.46)/.34))],
  reload:[2,(t,n,l,h)=>{const c=(a,k,g)=>t>a?E(-(t-a)*k)*g:0;return h*(c(.18,60,.6)+c(.22,90,.4)+c(1.05,50,.9)+c(1.08,120,.5)+c(1.55,45,.7)+c(1.66,60,.9))+S(1900,t)*(c(.18,50,.1)+c(1.05,45,.16)+c(1.66,50,.16))+l*(c(1.05,30,1.2)+c(.3,12,.2));}],
  rocket:[1.4,(t,n,l,h)=>n*.6*E(-t*14)+l*4*E(-t*2.6)+h*.25*E(-t*3.2)+S(70,t)*.5*E(-t*9)],
  boom:[3.2,(t,n,l,h,p)=>{
    // A short pressure pulse drops from the high fifties into rumble.
    const body=S(58*p-9*Math.min(1,t),t)*1.54*(1-E(-t*85))*E(-t*3.9);
    return body+(l*5.6+n*.29)*E(-t*1.85)+n*.34*E(-t*22)+l*1.2*E(-t*.9);
  },t=>330+3100*E(-t*6)],
  // A blast in parts: the front of the wave, sharp only near by; the long roll that is all one hears from far; what comes back off walls; what falls after.
  crack:[.55,(t,n,l,h,p)=>(t<.02?2.6*(1-t/.006)*E(-t*190):0)+n*1.5*E(-t*60)+l*3*E(-t*30)+h*.4*E(-t*15)+S(120*p,t)*.4*E(-t*24),t=>2200+11000*E(-t*24)],
  roll:[8.6,(t,n,l,h,p)=>{
    // Overlapping low returns, with different travel times for each take.
    const swell=(at,width)=>{const x=(t-at*p)/width;return 1/(1+x*x);};
    const g=(1-E(-t*10))*(.19+.79*swell(.53,.48)+.65*swell(2.16,.54)+.72*swell(3.86,.61)+.6*swell(5.84,.75));
    const fade=Math.min(1,(8.6-t)/1.9);
    return (l*6.5+n*.09+S(42*p+1.3*Math.sin(t*1.4),t)*.16)*g*fade*fade;
  },t=>175+590*E(-t*1.1)],
  // The channel is miles long: its nearest part is heard first, as a tearing crackle and a crash, and the rest for many seconds after it.
  thunder:[9,(t,n,l,h,p)=>{
    const from=(at,k)=>t>at*p?E(-(t-at*p)*k)*Math.min(1,(t-at*p)*22):0,rip=t<.42?Math.max(0,Math.sin(t*83*p)*Math.sin(t*47.3)*Math.sin(t*131)):0;
    const g=1.25*from(.3,2.6)+.8*from(1.05,1.5)+.75*from(1.9*p,1.1)+.55*from(3.3,.9)+.42*from(4.9*p,.8);
    return h*2.1*rip*(1-t)+(l*8.5*(.72+.28*Math.sin(t*11.3)*Math.sin(t*6.1*p))+n*.5*E(-Math.max(0,t-.3)*4)+S(38*p+1.7*Math.sin(t*1.1),t)*.22)*g*Math.min(1,(9-t)/2.4);
  },t=>220+5200*E(-t*2.1)],
  patter:[4.5,(t,n,l,h,p)=>{const g=Math.min(1,t*1.6)*E(-Math.max(0,t-.9)*.95),q=Math.sin(t*311*p)*Math.sin(t*177.3)*Math.sin(t*83.1*p)*Math.sin(t*29.7);return (h*1.1*(q>.34?1:0)+S(900*p,t)*.12*(q>.5?1:0)+l*2.2*(Math.sin(t*41)*Math.sin(t*17.3)*Math.sin(t*9.1)>.6?1:0))*g+h*.03*g;},()=>3600],
  // Car alarms, one maker's or another's: horn in beats, a siren that climbs, two notes in turn.
  alarm:[4,(t,n,l,h,p)=>{const beat=(t%.5)<.27,sq=(f,k=5)=>{let v=0;for (let i=1;i<=k;i+=2) v+=S(f*i,t)/i;return v;};if (p<.98) {let v=0;for (const f of [420,520]) for (let i=1;i<6;i++) v+=S(f*i,t)/i;return v*.28*(beat?1:0);}if (p>1.02) return sq((t%.5)<.25?1450:1050)*.4;const u=(t%.8)/.8;return Math.sin(TAU*(900*.8*(u+.72*u*u)+Math.floor(t/.8)*1238))*.6;}],
  incoming:[1.3,(t,n,l,h)=>{const u=t/1.3;return (h*.3+S(900-520*u,t)*.22)*u*u*(1-Math.max(0,u-.92)/.08);}],
  crash:[.8,(t,n,l,h,p)=>S(62*p,t)*E(-t*14)+l*4*E(-t*12)+h*.45*E(-t*18)+(S(1130*p,t)*.1+S(1760*p,t)*.08+S(2890,t)*.05)*E(-t*9)+h*.25*(t>.12?E(-(t-.12)*16):0)],
  wood:[.6,(t,n,l,h,p)=>n*.7*E(-t*60)+S(230*p,t)*.4*E(-t*17)+S(540*p,t)*.25*E(-t*26)+l*2*E(-t*18)],
  pole:[1.2,(t,n,l,h,p)=>(S(510*p,t)*.4*E(-t*5)+S(1420*p,t)*.25*E(-t*7)+S(2730*p,t)*.13*E(-t*9))+n*.4*E(-t*50)+S(70,t)*.6*E(-t*16)],
  wall:[.8,(t,n,l)=>S(52,t)*E(-t*9)+l*5*E(-t*10)+n*.3*E(-t*40)+l*2*(t>.1?E(-(t-.1)*9):0)],
  land:[.4,(t,n,l,h)=>S(68,t)*E(-t*15)+l*4*E(-t*18)+h*.08*E(-t*30)],
  ping:[.22,(t,n,l,h,p)=>h*.7*E(-t*70)+S(2300*p,t)*.3*E(-t*26)+S(3500*p,t)*.16*E(-t*36)],
  thud:[.22,(t,n,l,h,p)=>l*5*E(-t*34)+h*.35*E(-t*55)+S(150*p,t)*.3*E(-t*34)],
  stone:[.24,(t,n,l,h,p)=>h*.75*E(-t*55)+l*3*E(-t*40)+S(820*p,t)*.15*E(-t*48)],
  hard:[.2,(t,n,l,h,p)=>l*4*E(-t*40)+h*.3*E(-t*75)+S(170*p,t)*.22*E(-t*42)+(t>.055?h*.16*E(-(t-.055)*80):0)],
  grass:[.26,(t,n,l,h)=>h*.34*(1-E(-t*70))*E(-t*16)+l*1.8*E(-t*28)],
  gravel:[.26,(t,n,l,h)=>h*.4*E(-t*14)*(Math.sin(t*410)*Math.sin(t*977)>.15?1:.15)+l*2*E(-t*30)],
  step_wood:[.26,(t,n,l,h,p)=>S(190*p,t)*.4*E(-t*21)+S(420*p,t)*.22*E(-t*30)+h*.25*E(-t*100)+l*2*E(-t*40)],
  step_dirt:[.24,(t,n,l,h,p)=>l*3*E(-t*32)+S(125*p,t)*.16*E(-t*38)+h*.18*E(-t*20)],
  step_sand:[.32,(t,n,l,h)=>l*2*E(-t*24)+h*.24*(1-E(-t*48))*E(-t*11)],
  step_ice:[.24,(t,n,l,h,p)=>l*2.2*E(-t*45)+h*.38*E(-t*50)+S(1480*p,t)*.14*E(-t*32)+(t>.045?h*.1*E(-(t-.045)*24):0)],
  water:[.4,(t,n,l,h)=>h*.5*(E(-t*11)+(t>.09?.6*E(-(t-.09)*9):0))+l*1.6*E(-t*12)],
  door:[.5,(t,n,l,h)=>h*.4*E(-t*120)+(t>.13?(S(82,t)*.9*E(-(t-.13)*16)+l*3*E(-(t-.13)*22)+h*.4*E(-(t-.13)*140)):0)],
  ignition:[1,(t,n,l,h)=>{const c=t<.55?1:E(-(t-.55)*14);return (S(150+20*Math.sin(t*40),t)*.35+l*2*(.6+.4*Math.sin(t*66)))*c+(t>.5?l*4*E(-(t-.5)*6)+S(64,t)*.5*E(-(t-.5)*5):0)+h*.06*c;}],
  honk:[.7,(t)=>{let v=0;for (const f of [400,500]) for (let h=1;h<6;h++) v+=S(f*h,t)/h;return v*.3*Math.min(1,t*40)*(t<.55?1:E(-(t-.55)*40));}],
  body:[.3,(t,n,l,h)=>l*6*E(-t*24)+S(95,t)*.5*E(-t*26)+h*.06*E(-t*60)],
  bump:[.18,(t,n,l,h,p)=>h*.5*E(-t*100)+S(1500*p,t)*.3*E(-t*55)+l*1.5*E(-t*40)],
  hiss:[.6,(t,n,l,h)=>h*.5*E(-t*5)],
  tick:[.05,(t)=>S(1600,t)*.4*E(-t*90)],
  confirm:[.3,(t)=>S(880,t)*.3*E(-t*16)+(t>.09?S(1320,t)*.3*E(-(t-.09)*14):0)],
  chirp1:[.5,(t,n,l,h,p)=>{const u=(t*7)%1;return t<.43?S((3300+900*Math.sin(u*9))*p,t)*.4*Math.sin(Math.PI*u)**2:0;}],
  chirp2:[.8,(t,n,l,h,p)=>{const u=(t*3)%1;return t<.67?Math.sin(TAU*(2500*p*t+90*Math.sin(t*60)))*.4*Math.sin(Math.PI*u)**3:0;}],
  chirp3:[.7,(t,n,l,h,p)=>t<.3?Math.sin(TAU*(4200*p*t-2400*t*t))*.35*Math.sin(Math.PI*t/.3):t>.4 && t<.62?Math.sin(TAU*3000*p*t)*.3*Math.sin(Math.PI*(t-.4)/.22):0],
};
export const KINDS=Object.keys(SHOTS);
export const stepKind=kind=>/^(hard|grass|water|gravel|step_.*)$/.test(kind);

export function oneShot(kind,rate,variant=0) {
  const [seconds,f,cut]=SHOTS[kind],n=Math.round(rate*seconds),d=new Float32Array(n),r=noiseSource(kind.length*7919+variant*104729+11),p=1+(variant-1)*.07;
  let low=0;
  for (let i=0;i<n;i++) {const w=r();low+=(w-low)*.07;d[i]=Math.tanh(f(i/rate,w,low,w-low,p));}
  // Keep offline shoes in the same band as the recorded soles.
  if (stepKind(kind)) {
    const k=1-E(-TAU*2250/rate);
    let a=0,b=0,c=0;
    for (let i=0;i<n;i++) {
      a+=(d[i]-a)*k;b+=(a-b)*k;c+=(b-c)*k;d[i]=c;
    }
  }
  if (cut) { // two poles that close as it goes
    let a=0,b=0,k=0;
    for (let i=0;i<n;i++) {if (!(i&31)) k=1-E(-TAU*cut(i/rate)/rate);a+=(d[i]-a)*k;b+=(a-b)*k;d[i]=b;}
  }
  return finish(d,.85);
}
