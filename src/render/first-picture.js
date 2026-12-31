// The first picture, made in pieces behind the loading screen. All at once it stopped the page for one to three seconds: the buffers of all
// that stands, the vertex arrays of every mesh for every pass, each program's first use and the shadow maps, all in one frame. Here each
// frame draws only what the card has not had yet, as much as a frame bears, and nobody sees it. What comes after that is a picture like any other.
const LEAST=2e6,MOST=3.2e7,LONG=30,SHORT=14; // bytes a piece; ms of script that were too long, or left room
const SLOW=90,QUICK=50; // ms the card took over a piece, likewise
const TURN=250,DEAR=100,IDLE=20,WALK=12,EASE=.8; // ms of the card a turn of kinds may need; ms for one of weight, until it is known better; ms of card and script any turn takes; how fast cheap ones are believed
const GAIN=.7; // half as much that still takes more than this share of the time: it is not the piece that is slow
const STUCK=3000,ASKED=30; // a card that has said nothing after so many ms and so many questions never will: it is not waited for again

/** How large a piece: half as large after a slow turn, twice as large after a quick one. Where half as much hardly took less, the machine is busy
 *  with something else, and small pieces only make it many slow ones: then four times as much. */
export function createPace(start,least,most) {
  let n=start,before=0;
  return {
    get n() {return n;},
    /** cost: what the last turn took, as a share of what is too much; quick: there was room. */
    after(cost,quick) {
      if (cost>1) {
        const vain=before && cost>before*GAIN;
        before=vain || n<=least?0:cost;
        n=vain?n*4:n/2;
      } else {before=0;if (quick) n*=2;}
      n=Math.max(least,Math.min(most,n));
    },
  };
}
/** How many kinds: as much weight (render/warm.js) as the card is likely to need TURN for. What one of weight costs it is learned. A
 *  machine that is slow over small turns and large ones alike finds one of weight the cheaper the more there is, so they grow; a driver that makes its programs (Metal, on a first visit: a tenth of a second for each long one)
 *  is slow by weight. The dearest seen lately counts, and at first DEAR is taken for granted: after cheap kinds may come dear ones. */
export function createTurns({least=2,most=64}={}) {
  let price=DEAR;
  return {
    get n() {return Math.max(least,Math.min(most,TURN/price));},
    /** weight: what the last turn held; card, script: ms it took of each. */
    after(weight,card,script) {
      price=Math.max(price*EASE,Math.max(card-IDLE,(script-WALK)*TURN/LONG)/Math.max(weight,1));
    },
  };
}

/** gl: the card's context. The driver makes a kind truly ready when it is first drawn, on the card's side, and any question asked meanwhile stops
 *  the page: so each piece waits until the card is through with the one before (busy), and what that one took measures the next: not the whole
 *  frame, which on a slow machine is long whatever the piece. */
export function createFirstPicture(together,gl=null) {
  let most=0,same=0,fence=null,since=0,polls=0,script=0,kind=false;
  const share=createPace(8e6,LEAST,MOST),few=createTurns();
  const mark=()=>{if (!gl) {measure(0);return;} fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();since=performance.now();polls=0;};
  function measure(card) {
    first.stats.slowest=Math.max(first.stats.slowest,Math.round(card));
    first.stats.card+=card;first.stats.script+=script;
    if (kind) few.after(first.weight,card,script);else share.after(Math.max(script/LONG,card/SLOW),script<SHORT && card<QUICK);
  }
  const draw=(f,asKind)=>{const t=performance.now();kind=asKind;try {return f();} finally {script=performance.now()-t;}};
  const first={
    /** What a fresh place starts with. */
    reset() {most=same=0;first.left=Infinity;Object.assign(first.stats,{kinds:0,slices:0,pieces:0,held:0,slowest:0,card:0,script:0});},
    /** Meshes that still wait for the card; Infinity before the first piece. */
    left:Infinity,
    /** For tools: kinds drawn, in how many slices, pieces of buffers, frames held back because the card was still at the last one, ms it was at the longest, ms it and the page's script were at all of them. */
    stats:{kinds:0,slices:0,pieces:0,held:0,slowest:0,card:0,script:0},
    /** How much of it is done, 0..1. */
    get done() {return first.left===Infinity?0:most?1-first.left/most:1;},
    /** Nothing waits for the card any more, or what waits cannot be sent: some pieces in a row took none of it. */
    get over() {return !together.unsent || same>=4;},
    /** Is the card still at the last piece? */
    get busy() {
      if (!fence) return false;
      const took=performance.now()-since,through=gl.getSyncParameter(fence,gl.SYNC_STATUS)===gl.SIGNALED;
      // (A page out of sight asks nothing: time alone says nothing about the card.)
      if (!through && !(took>STUCK && ++polls>ASKED)) {first.stats.held++;return true;}
      gl.deleteSync(fence);fence=null;
      if (through) measure(took);else gl=null;
      return false;
    },
    /** Kinds: draw(met, most) draws some of those not met yet, of no more weight than that, says how many it drew (render/warm.js) and sets `weight`.
     *  True when all have been. */
    weight:1,
    met:new Set(),
    kinds(f) {
      const n=draw(()=>f(first.met,few.n),true);
      if (!n) return true;
      first.stats.kinds+=n;first.stats.slices++;
      mark();
      return false;
    },
    /** One piece. f(): draws the scene, as play will draw it. */
    piece(f) {
      Object.assign(together,{share:share.n,whole:true,only:true});
      try {draw(f,false);} finally {Object.assign(together,{share:Infinity,whole:false,only:false});}
      first.stats.pieces++;
      mark();
      const was=first.left;
      first.left=together.unsent;
      same=first.left===was?same+1:0;
      most=Math.max(most,first.left);
      return first.left;
    },
    get share() {return share.n;},
    /** Weight a turn takes. */
    get turn() {return few.n;},
    /** ms until the next turn of kinds may come, beside the linking. none: nothing was ready for this one; stands: the place does, and waits
     *  for nothing else. The card is waited for in any case (busy); while the place is being made the page has other work too, and gives
     *  the turns a fifth of its time. */
    pause:(none,stands)=>none?stands?200:700:stands?0:4*script,
  };
  return first;
}
