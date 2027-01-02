// The monster's own sounds, worked out sample by sample (nothing recorded): throat, weight and fire. Pure.
import {noiseSource} from '../../game/audio/synth.js';

const TAU=Math.PI*2,E=Math.exp,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** A resonance that can be moved as it rings. */
function band(rate) {let a=0,b=0;return (x,f,q)=>{const w=2*Math.sin(Math.PI*Math.min(f,rate*.22)/rate);a+=w*b;const h=x-a-b/q;b+=w*h;return b;};}
const shape=(t,points)=>{for (let i=1;i<points.length;i++) if (t<points[i][0]) {const [a,u]=points[i-1],[b,v]=points[i],k=(t-a)/(b-a);return u+(v-u)*k*k*(3-2*k);}return points.at(-1)[1];};

/** A throat: pitch, loudness, openness and roughness over time, each [[seconds,value],...]. */
function throat(rate,seconds,{pitch,loud,open,rough,seed=5}) {
  const n=Math.round(rate*seconds),d=new Float32Array(n),r=noiseSource(seed),f1=band(rate),f2=band(rate),f3=band(rate),low=band(rate);
  let phase=0,sub=0,wander=0,growl=0,breath=0;
  for (let i=0;i<n;i++) {
    const t=i/rate,w=r();
    wander+=(w-wander)*.0011;growl+=(r()-growl)*.012;breath+=(w-breath)*.35;
    const f=shape(t,pitch)*(1+wander*1.5+growl*.35),o=shape(t,open),k=shape(t,rough);
    phase+=f/rate;sub+=f*.5/rate;
    // Folds that slam shut: every second and third beat stronger, which is what makes it a growl and not a horn.
    const p=phase%1,q=sub%1,pulse=E(-p*7)*1.5-.35+(E(-q*9)-.2)*k*1.3,tear=1-k*.55+k*.75*Math.sin(TAU*phase/3)*Math.sin(TAU*27*t+wander*40);
    const x=Math.tanh(pulse*1.8*tear)+breath*(.22+.5*k);
    const v=f1(x,210+430*o,3.2)*1.1+f2(x,720+700*o,4.5)*.62+f3(x,2100+700*o,5)*.17+low(x,f*1.02,5)*.8;
    d[i]=Math.tanh(v*1.5)*shape(t,loud);
  }
  return d;
}
/** The same again off the houses. */
function echo(d,rate,list) {
  const out=new Float32Array(d.length+Math.round(rate*list.at(-1)[0]));
  out.set(d);
  for (const [delay,gain,dull] of list) {let l=0;const o=Math.round(delay*rate);for (let i=0;i<d.length;i++) {l+=(d[i]-l)*dull;out[i+o]+=l*gain;}}
  return out;
}
function noise(rate,seconds,f,seed=9) {const n=Math.round(rate*seconds),d=new Float32Array(n),r=noiseSource(seed);let low=0,deep=0;for (let i=0;i<n;i++) {const w=r();low+=(w-low)*.08;deep+=(w-deep)*.012;d[i]=Math.tanh(f(i/rate,w,low,deep));}return d;}

const KINDS={
  roar:rate=>echo(throat(rate,3.5,{pitch:[[0,58],[.35,88],[1.1,104],[2.2,78],[3.5,40]],loud:[[0,0],[.12,.75],[.6,1],[2.1,.9],[3.1,.3],[3.5,0]],open:[[0,.1],[.5,.9],[1.6,1],[2.6,.45],[3.5,.05]],rough:[[0,.4],[.8,.9],[2,1],[3.5,.5]]}),rate,[[.31,.26,.12],[.57,.17,.08],[.98,.1,.05]]),
  call:rate=>echo(throat(rate,4.4,{pitch:[[0,42],[.9,61],[2.2,70],[3.3,52],[4.4,30]],loud:[[0,0],[.5,.8],[2,1],[3.4,.6],[4.4,0]],open:[[0,0],[1.4,.5],[2.4,.6],[4.4,0]],rough:[[0,.2],[2,.5],[4.4,.3]],seed:71}),rate,[[.6,.4,.07],[1.15,.28,.05],[1.9,.17,.04]]),
  pain:rate=>echo(throat(rate,1.5,{pitch:[[0,118],[.18,150],[.6,105],[1.5,58]],loud:[[0,0],[.04,1],[.5,.85],[1.1,.3],[1.5,0]],open:[[0,.8],[.3,1],[1.5,.2]],rough:[[0,1],[.8,.7],[1.5,.4]],seed:23}),rate,[[.29,.22,.1],[.55,.13,.06]]),
  grunt:rate=>throat(rate,.75,{pitch:[[0,82],[.2,92],[.75,50]],loud:[[0,0],[.03,.9],[.35,.6],[.75,0]],open:[[0,.4],[.75,.1]],rough:[[0,.9],[.75,.5]],seed:37}),
  // A great bird of prey's cry over the growl of a chest as large as a bus.
  shriek:rate=>{
    const high=throat(rate,2.6,{pitch:[[0,190],[.16,410],[.7,500],[1.5,380],[2.6,150]],loud:[[0,0],[.07,.9],[.6,1],[1.5,.75],[2.2,.25],[2.6,0]],open:[[0,.5],[.4,1],[1.6,.8],[2.6,.2]],rough:[[0,.5],[.4,.95],[1.6,1],[2.6,.7]],seed:83}),deep=throat(rate,2.6,{pitch:[[0,50],[.4,86],[1.4,70],[2.6,36]],loud:[[0,0],[.2,.8],[1.4,1],[2.6,0]],open:[[0,.1],[.6,.7],[2.6,.1]],rough:[[0,.7],[2.6,.7]],seed:89});
    return echo(high.map((v,i)=>v*.72+deep[i]*.6),rate,[[.33,.27,.14],[.62,.17,.09],[1.02,.1,.05]]);
  },
  // One stroke of its wings, and three seconds of all they have.
  beat:rate=>noise(rate,1,(t,w,l,d)=>{const u=t,k=Math.sin(Math.PI*u**.62)**2;return k*(d*17+l*2.6*(.7+.3*Math.sin(t*47)));},97),
  gale:rate=>{const a=band(rate),b=band(rate);return noise(rate,3.4,(t,w,l,d)=>{const env=Math.min(1,t*2.6)*Math.min(1,(3.4-t)*1.5),g=.6+.4*Math.sin(TAU*.92*t-1);return env*g*(d*15+l*2.4+a(w,310+170*Math.sin(t*2.3),2.2)*.55+b(w,760+240*Math.sin(t*3.1+1),5)*.2);},101);},
  // Air drawn in past the teeth, rising: what says the fire is coming.
  inhale:rate=>{const a=band(rate),b=band(rate);let l=0;return noise(rate,3,(t,w)=>{l+=(w-l)*.4;const u=t/3,k=Math.sin(Math.PI*Math.min(1,u*1.03))**.8;return (a(l,260+900*u*u,2.4)*.9+b(l,90+60*u,3)*1.3)*k*(.8+.2*Math.sin(TAU*(9+14*u)*t));},41);},
  fire:rate=>{const a=band(rate);return noise(rate,3.2,(t,w,l,d)=>{const env=(1-E(-t*9))*Math.min(1,(3.2-t)*2.2);return env*(l*3.2*(.75+.25*Math.sin(t*61)*Math.sin(t*23.7))+d*11+a(w,420+80*Math.sin(t*7),1.4)*.5);},43);},
  // Four thousand tonnes on one foot: felt more than heard, then the street's own rattle.
  step:rate=>echo(noise(rate,1.5,(t,w,l,d)=>{const f=34-9*Math.min(1,t*3);return Math.sin(TAU*f*t)*1.15*E(-t*4.6)+Math.sin(TAU*f*2.02*t)*.5*E(-t*9)+d*13*E(-t*3.6)+l*2.3*E(-t*15)+(w-l)*.07*E(-t*5)*(Math.sin(t*163)*Math.sin(t*91)>.2?1:.1);},47),rate,[[.34,.2,.03]]),
  fall:rate=>echo(noise(rate,4.2,(t,w,l,d)=>{const f=27-6*Math.min(1,t);return Math.sin(TAU*f*t)*1.4*E(-t*1.7)+Math.sin(TAU*f*2.3*t)*.6*E(-t*4)+d*20*E(-t*1.15)+l*4.5*E(-t*3.2)+(w-l)*.16*E(-t*1.3)*(Math.sin(t*57)*Math.sin(t*31)>.15?1:.2);},53),rate,[[.42,.3,.05],[.86,.2,.03]]),
  // The gun beneath the player's feet.
  gun:rate=>noise(rate,1.3,(t,w,l,d)=>w*.9*E(-t*70)+l*6*E(-t*13)+d*16*E(-t*5.5)+Math.sin(TAU*(62-25*Math.min(1,t*5))*t)*.9*E(-t*10)+(w-l)*.09*E(-t*4),59),
  hit:rate=>echo(noise(rate,2,(t,w,l,d)=>w*.7*E(-t*45)+l*6.5*E(-t*6)+d*18*E(-t*3.2)+Math.sin(TAU*(48-12*Math.min(1,t*2))*t)*1.1*E(-t*5)+(w-l)*.12*E(-t*3.4)*(Math.sin(t*83)>.1?1:.3),61),rate,[[.27,.22,.1]]),
  // A plate of its armour letting go.
  crack:rate=>noise(rate,1.2,(t,w,l)=>w*.9*E(-t*55)+Math.sin(TAU*186*t)*.5*E(-t*13)+Math.sin(TAU*431*t)*.3*E(-t*19)+l*4*E(-t*9)+(t>.09?(w-l)*.45*E(-(t-.09)*21):0)+(t>.21?(w-l)*.28*E(-(t-.21)*17):0),67),
  slow:rate=>noise(rate,1.7,(t,w,l,d)=>{const u=t/1.7;return Math.sin(TAU*(88*t-21*t*t))*.5*Math.sin(Math.PI*u)+d*8*Math.sin(Math.PI*u)**2;},73),
};
export const VOICES=Object.keys(KINDS);
/** One of them at a sample rate, at full but not over. */
export function voice(kind,rate) {
  const d=KINDS[kind](rate);
  let top=0;
  for (const v of d) top=Math.max(top,Math.abs(v));
  const k=.9/(top || 1),end=Math.round(rate*.03);
  for (let i=0;i<d.length;i++) d[i]*=k*clamp((d.length-i)/end,0,1);
  return d;
}
