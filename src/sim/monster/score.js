// The music under the fight, played on the audio clock: low brass and drums that tighten with its temper, a held breath while a
// spot is open, and one long falling figure when it is beaten. Two bars of five notes; the drums carry it.
const E=Math.exp,TAU=Math.PI*2,S=Math.sin,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Semitones above D, a chord a bar: D minor, B flat, G minor, A.
const BARS=[[0,7,12,15],[-4,3,8,12],[-7,0,5,8],[-5,2,7,11]],TUNE=[[12,0],[15,3],[14,5],[8,0],[12,3],[11,5],[10,0],[7,4],[8,0],[11,4]];

function instruments(ctx) {
  const rate=24000,make=(seconds,f)=>{const b=ctx.createBuffer(1,Math.round(rate*seconds),rate),a=b.getChannelData(0);for (let i=0;i<a.length;i++) {const t=i/rate;a[i]=f(t)*Math.min(1,t*300,(seconds-t)*60);}return b;};
  let n=0,m=0;
  return {
    taiko:make(1.3,t=>{n+=((Math.random()-.5)-n)*.3;return Math.tanh(1.6*S(TAU*(46*t+1.9*(1-E(-38*t))))*E(-4.6*t)+n*2.2*E(-26*t));}),
    rim:make(.3,t=>{m+=((Math.random()-.5)-m)*.75;return m*1.6*E(-30*t)+S(TAU*310*t)*.35*E(-48*t);}),
    brass:make(2.5,t=>{const p=TAU*73.42*t+.05*S(TAU*5.1*t),bright=.25+.75*Math.min(1,t*3.4)*E(-t*.7);let v=0;for (let k=1;k<10;k++) v+=S(p*k+k*k*.3)/k*Math.min(1,bright*10/k**1.15)*(1+.15*S(p*.003*k));return v*.4*Math.min(1,t*13)*E(-.95*t);}),
    string:make(.42,t=>{const p=TAU*146.8*t;let v=0;for (let k=1;k<8;k++) v+=S(p*k*(1+.0006*k*k))/k;return Math.tanh(v*1.3)*E(-7.5*t)*.6;}),
    choir:make(4.4,t=>{let v=0;for (const [f,g] of [[146.8,1],[147.6,.8],[146.1,.8],[293.4,.35],[294.9,.3],[440.6,.12]]) v+=S(TAU*f*t+.3*S(TAU*4.7*t+f))*g;return v*.28*Math.min(1,t*.9)*Math.min(1,(4.4-t)*.8);}),
  };
}

export function createScore(bus) {
  const ctx=bus.context,kit=instruments(ctx),out=ctx.createGain(),live=new Set();
  out.gain.value=0;out.connect(bus);
  let next=0,step=0,ending=0;
  function play(b,when,gain,semi=0,pan=0) {
    const s=ctx.createBufferSource(),g=ctx.createGain();
    s.buffer=b;s.playbackRate.value=2**(semi/12);g.gain.value=gain;s.connect(g);
    if (pan) {const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(out);} else g.connect(out);
    live.add(s);s.onended=()=>live.delete(s);s.start(when);
  }
  /** heat 0..1: its temper and how near it is; open: a spot is open; last: it reels. */
  function beat(t,{heat,open,last}) {
    const i=step%8,bar=Math.floor(step/8),chord=BARS[bar%4],long=Math.floor(bar/2);
    if (last) {if (!i) {play(kit.choir,t,.15,chord[0]);play(kit.choir,t,.1,chord[1]);play(kit.taiko,t,.4);}if (i===4) play(kit.taiko,t,.2,2);step++;return;}
    if (!i) {play(kit.brass,t,.12+.15*heat,chord[0]-12);if (heat>.3) play(kit.brass,t,.1*heat,chord[1]-12,.3);if (bar%2===0) play(kit.choir,t,.05+.05*heat,chord[2]-12);}
    if (heat>.55 && bar%4>1) for (const [n,at] of TUNE.slice((long%2)*5,(long%2)*5+5)) if (at===i) play(kit.brass,t,.1*heat,n,-.25);
    const drum=[1,0,0,.55,0,.4*heat,.75,heat>.6?.5:0][i];
    if (drum) play(kit.taiko,t,drum*(.2+.32*heat),i===6?3:0);
    if (heat>.2) play(kit.string,t,(i%2?.045:.075)*(.4+heat),chord[i%4===3?1:i%4===1?1:0],i%2?.35:-.35);
    if (heat>.45 && i%2) play(kit.rim,t,.07*heat,0,.2);
    if (open && i%2===0) play(kit.string,t,.1,chord[2]+12);
    step++;
  }
  return {
    /** on: while play runs. tempo quickens with its temper. */
    update(mix) {
      const now=ctx.currentTime;
      if (ending>now) return;
      out.gain.setTargetAtTime(mix.on?.8:0,now,mix.on?.3:.5);
      if (!mix.on) {next=0;return;}
      if (next<now) next=now+.02;
      while (next<now+.3) {beat(next,mix);next+=60/clamp(96+34*mix.heat,90,132)/2;}
    },
    /** The end, either way: what was queued stops, and a few chords say it. */
    finish(won) {
      const now=ctx.currentTime;
      this.stop();
      out.gain.cancelScheduledValues(now);out.gain.setTargetAtTime(.85,now+.05,.05);
      const t=now+.12;
      ending=t+6;
      if (won) for (const [k,n] of [[0,[0,7]],[.62,[-4,3]],[1.24,[3,10]],[1.9,[0,7,12,16]]]) {for (const s of n) play(kit.brass,t+k,.17,s,(s-5)/22);play(kit.taiko,t+k,.42);}
      else for (const [k,n] of [[0,[0,3]],[.95,[-1,2]],[1.9,[-5,-2]],[2.9,[-12,-5,-9]]]) {for (const s of n) play(kit.brass,t+k,.16,s-5);play(kit.taiko,t+k,.3);}
      if (won) play(kit.choir,t+1.9,.2,0);
    },
    stop() {const now=ctx.currentTime;out.gain.cancelScheduledValues(now);out.gain.setTargetAtTime(0,now,.02);for (const s of live) s.stop(now+.1);live.clear();next=0;step=0;ending=0;},
  };
}
