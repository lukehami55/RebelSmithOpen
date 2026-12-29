// The arriving bar. Every stage of the way in has its share of the bar (how long it takes, measured), and is told how much of it is done.
// What is shown follows that, but moves in every frame: a stage that says nothing for a while creeps on into what is left of its share
// and never past it. It is full only when all is done, and then the picture opens (full).
const CATCH=3.2,CREEP=.06,LAST=.985; // a second: how fast it follows; how much of what is left of a stage it creeps; the most before the end

/** stages: [[key, share], ...] in the order they end. */
export function createMeter(stages) {
  const parts=stages.map(([key])=>({key,share:0,done:0}));
  const deal=stages=>{const sum=stages.reduce((s,[,share])=>s+share,0);stages.forEach(([,share],i)=>{parts[i].share=share/sum;});};
  deal(stages);
  let shown=0,ended=false;
  return {
    /** other: the same stages with other shares. */
    reset(other=stages) {deal(other);shown=0;ended=false;for (const p of parts) p.done=0;},
    /** fractions: {key: 0..1} of what is known now. No stage goes back. */
    tell(fractions) {
      for (const p of parts) {const v=fractions[p.key];if (Number.isFinite(v)) p.done=Math.max(p.done,Math.min(1,v));}
    },
    /** All stands: the rest of the bar is run through at once. */
    end() {ended=true;},
    /** dt: seconds since the last frame. Returns what to show, 0..1. */
    step(dt) {
      dt=Math.min(.1,Math.max(0,dt));
      if (ended) return shown=Math.min(1,shown+Math.max(dt*1.6,(1-shown)*(1-Math.exp(-dt*9))));
      let known=0,room=0;
      for (const p of parts) {known+=p.share*p.done;if (p.done<1) room ||= p.share*(1-p.done);}
      // As far as the first stage still under way could be, were it as good as done; less for what it has not told.
      const goal=Math.min(LAST,known),most=Math.min(LAST,known+room*.8);
      if (shown<goal) shown+=(goal-shown)*(1-Math.exp(-dt*CATCH));
      shown=Math.max(shown,Math.min(most,shown+(most-shown)*(1-Math.exp(-dt*CREEP))));
      return shown;
    },
    get shown() {return shown;},
    get full() {return ended && shown>=.9995;},
  };
}
