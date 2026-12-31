// The first picture, made in pieces behind the loading screen. All at once it stopped the page for one to three seconds: the buffers of all
// that stands, the vertex arrays of every mesh for every pass, each program's first use and the shadow maps, all in one frame. Here each
// frame draws only what the card has not had yet, as much as a frame bears, and nobody sees it. What comes after that is a picture like any other.
const LEAST=2e6,MOST=3.2e7,LONG=30,SHORT=14; // bytes a piece; ms of script that were too long, or left room
const SLOW=90,QUICK=50; // ms the card took over a piece, likewise
const EASY=16,PAUSE=120; // kinds a turn, as far as quick ones alone lead; ms
const SURE=2;
const GAIN=.7; // half as much that still takes more than this share of the time: it is not the piece that is slow
const STUCK=3000,ASKED=30; // a card that has said nothing after so many ms and so many questions never will: it is not waited for again

/** How much to do at a time: half as much after a slow turn, twice as much after a quick one. Where half as much hardly took less, the machine
 *  is busy with something else, and small pieces only make it many slow ones: then four times as much. A first start, for which the driver makes
 *  every shader, comes down to one or two kinds a turn; a busy evening goes up to dozens. easy: how far quick turns alone lead: after some cheap
 *  kinds may come dear ones. Where no turn was ever slow and SURE of that size were quick, all was made before: then on to the most. */
export function createPace(start,least,most,easy=most) {
  const whole=easy;
  let n=start,before=0,sure=0; // sure: quick turns of the easy size in a row; none any more once one was slow
  return {
    get n() {return n;},
    /** On quick turns alone never more than half the easy size. */
    hold() {sure=-Infinity;easy=Math.max(least,whole/2);n=Math.min(n,easy);},
    /** cost: what the last turn took, as a share of what is too much; quick: there was room. */
    after(cost,quick) {
      if (cost>1) {
        const vain=before && cost>before*GAIN;
        before=vain || n<=least?0:cost;
        n=vain?n*4:n/2;sure=-Infinity;
      } else {before=0;if (quick) {if (n>=easy) sure++;n=Math.min(sure>=SURE?most:easy,n*2);}}
      n=Math.max(least,Math.min(most,n));
    },
  };
}

/** gl: the card's context. The driver makes a kind truly ready when it is first drawn, on the card's side, and any question asked meanwhile stops
 *  the page: so each piece waits until the card is through with the one before (busy), and what that one took measures the next: not the whole
 *  frame, which on a slow machine is long whatever the piece. */
export function createFirstPicture(together,gl=null) {
  let most=0,same=0,fence=null,since=0,polls=0,script=0,kind=false;
  const share=createPace(8e6,LEAST,MOST),few=createPace(4,1,64,EASY);
  const mark=()=>{if (!gl) {measure(0);return;} fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();since=performance.now();polls=0;};
  function measure(card) {
    first.stats.slowest=Math.max(first.stats.slowest,Math.round(card));
    first.stats.card+=card;first.stats.script+=script;
    (kind?few:share).after(Math.max(script/LONG,card/SLOW),script<SHORT && card<QUICK);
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
    /** Kinds: draw(met, most) draws that many of those not met yet, and says how many it drew (render/warm.js). True when all have been. */
    met:new Set(),
    kinds(f) {
      const n=draw(()=>f(first.met,Math.max(1,Math.round(few.n))),true);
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
    /** The driver is making its programs, not fetching them from an earlier visit: quick turns tell nothing of the next. */
    hold() {few.hold();},
    /** Kinds a turn takes. */
    get turn() {return few.n;},
    /** ms until the next turn of kinds, beside the linking. none: nothing was ready for this one; stands: the place does, and waits for nothing
     *  else. While it is being made a turn of the easy size has PAUSE to itself, or the turns cost more than they bring; one held smaller
     *  has less, or half as many kinds are met until the place stands and the rest is waited for. */
    pause(none,stands) {
      if (none) return stands?200:700;
      return stands && few.n<EASY?0:PAUSE*Math.max(.5,Math.min(1,few.n/EASY));
    },
  };
  return first;
}
